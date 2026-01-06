using Xunit;
using Microsoft.EntityFrameworkCore;
using SmartOrder.API.Services;
using SmartOrder.API.Data;
using SmartOrder.API.Models.DTOs.Inventory;
using SmartOrder.API.Models.Entities;
using SmartOrder.API.Services.Interfaces;
using Moq;
using System;
using System.Threading.Tasks;

namespace SmartOrder.API.Tests.Services
{
    public class InventoryServiceTests : IDisposable
    {
        private readonly InventoryService _inventoryService;
        private readonly ApplicationDbContext _context;
        private readonly Mock<INotificationService> _mockNotificationService;

        public InventoryServiceTests()
        {
            var options = new DbContextOptionsBuilder<ApplicationDbContext>()
                .UseInMemoryDatabase(databaseName: Guid.NewGuid().ToString())
                .Options;
            _context = new ApplicationDbContext(options);
            _mockNotificationService = new Mock<INotificationService>();
            _inventoryService = new InventoryService(_context, _mockNotificationService.Object);
        }

        public void Dispose() => _context.Dispose();

        private async Task SeedWarehouseManager(string userId, int warehouseId)
        {
            _context.Roles.Add(new Microsoft.AspNetCore.Identity.IdentityRole { Id = "wmRole", Name = "WarehouseManager" });
            _context.UserRoles.Add(new Microsoft.AspNetCore.Identity.IdentityUserRole<string> { UserId = userId, RoleId = "wmRole" });
            _context.Users.Add(new ApplicationUser { Id = userId, UserName = "wm@test.com", WarehouseId = warehouseId });
            _context.Warehouses.Add(new Warehouse { Id = warehouseId, Name = "Warehouse 1" });
            await _context.SaveChangesAsync();
        }

        // ❌ CRITICAL: Only WarehouseManager can update stock
        [Fact]
        public async Task UpdateStock_FailsIfNonManager()
        {
            var userId = "customer1";
            _context.Roles.Add(new Microsoft.AspNetCore.Identity.IdentityRole { Id = "customerRole", Name = "Customer" });
            _context.UserRoles.Add(new Microsoft.AspNetCore.Identity.IdentityUserRole<string> { UserId = userId, RoleId = "customerRole" });
            await _context.SaveChangesAsync();

            await Assert.ThrowsAsync<UnauthorizedAccessException>(() => 
                _inventoryService.UpdateStockAsync(userId, 1, new UpdateStockDto { StockQuantity = 50 }));
        }

        // ❌ CRITICAL: Manager can only update stock in their warehouse
        [Fact]
        public async Task UpdateStock_FailsIfWrongWarehouse()
        {
            await SeedWarehouseManager("wm1", 1);
            _context.Warehouses.Add(new Warehouse { Id = 2, Name = "Warehouse 2" });
            _context.Products.Add(new Product { Id = 1, Name = "Product1", StockQuantity = 10, WarehouseId = 2, IsDeleted = false });
            await _context.SaveChangesAsync();

            await Assert.ThrowsAsync<UnauthorizedAccessException>(() => 
                _inventoryService.UpdateStockAsync("wm1", 1, new UpdateStockDto { StockQuantity = 50 }));
        }

        // ❌ CRITICAL: Stock cannot be negative
        [Fact]
        public async Task UpdateStock_FailsIfNegative()
        {
            await SeedWarehouseManager("wm1", 1);
            _context.Products.Add(new Product { Id = 1, Name = "Product1", StockQuantity = 10, WarehouseId = 1, IsDeleted = false });
            await _context.SaveChangesAsync();

            await Assert.ThrowsAsync<ArgumentException>(() => 
                _inventoryService.UpdateStockAsync("wm1", 1, new UpdateStockDto { StockQuantity = -5 }));
        }
    }
}
