using Xunit;
using Microsoft.EntityFrameworkCore;
using SmartOrder.API.Data;
using SmartOrder.API.Models.Entities;
using SmartOrder.API.Enums;
using System;
using System.Threading.Tasks;
using System.Linq;

namespace SmartOrder.API.Tests.Services
{
    public class NotificationServiceTests : IDisposable
    {
        private readonly NotificationService _notificationService;
        private readonly ApplicationDbContext _context;

        public NotificationServiceTests()
        {
            var options = new DbContextOptionsBuilder<ApplicationDbContext>()
                .UseInMemoryDatabase(databaseName: Guid.NewGuid().ToString())
                .Options;
            _context = new ApplicationDbContext(options);
            _notificationService = new NotificationService(_context);
        }

        public void Dispose() => _context.Dispose();

        // ✅ CRITICAL: Low stock triggers notification to warehouse manager
        [Fact]
        public async Task LowStock_CreatesNotification()
        {
            var warehouseId = 1;
            var managerId = "wm1";

            _context.Warehouses.Add(new Warehouse { Id = warehouseId, Name = "Warehouse 1" });
            _context.Roles.Add(new Microsoft.AspNetCore.Identity.IdentityRole { Id = "wmRole", Name = "WarehouseManager" });
            _context.Users.Add(new ApplicationUser { Id = managerId, UserName = "wm@test.com", WarehouseId = warehouseId });
            _context.UserRoles.Add(new Microsoft.AspNetCore.Identity.IdentityUserRole<string> { UserId = managerId, RoleId = "wmRole" });
            await _context.SaveChangesAsync();

            var product = new Product { Id = 1, Name = "Low Stock Product", StockQuantity = 5, ReorderLevel = 10, WarehouseId = warehouseId };

            await _notificationService.NotifyWarehouseManagersLowStockAsync(product);

            var notifications = await _context.Notifications.Where(n => n.UserId == managerId).ToListAsync();
            Assert.Single(notifications);
            Assert.Contains("Low Stock Alert", notifications.First().Title);
        }

        // ✅ CRITICAL: Order status change notifies customer and sales
        [Fact]
        public async Task StatusChange_CreatesNotifications()
        {
            var customerId = "cust1";
            var salesId = "sales1";

            _context.Users.Add(new ApplicationUser { Id = customerId, UserName = "customer@test.com" });
            _context.Users.Add(new ApplicationUser { Id = salesId, UserName = "sales@test.com" });
            await _context.SaveChangesAsync();

            var order = new Order { Id = 1, CustomerId = customerId, CreatedByUserId = salesId, Status = OrderStatus.Approved };

            await _notificationService.NotifyOrderStatusChangedAsync(order, OrderStatus.Created);

            var notifications = await _context.Notifications.ToListAsync();
            Assert.Equal(2, notifications.Count); // One for customer, one for sales
        }
    }
}
