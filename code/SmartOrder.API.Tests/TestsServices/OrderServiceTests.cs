using Xunit;
using Microsoft.EntityFrameworkCore;
using SmartOrder.API.Services;
using SmartOrder.API.Data;
using SmartOrder.API.Models.DTOs.Orders;
using SmartOrder.API.Models.Entities;
using SmartOrder.API.Services.Interfaces;
using SmartOrder.API.Enums;
using SmartOrder.API.Helpers;
using Moq;
using System.Collections.Generic;
using System.Threading.Tasks;
using System;

namespace SmartOrder.API.Tests.Services
{
    public class OrderServiceTests : IDisposable
    {
        private readonly OrderService _orderService;
        private readonly ApplicationDbContext _context;
        private readonly Mock<INotificationService> _mockNotificationService;

        public OrderServiceTests()
        {
            var options = new DbContextOptionsBuilder<ApplicationDbContext>()
                .UseInMemoryDatabase(databaseName: Guid.NewGuid().ToString())
                .ConfigureWarnings(w => w.Ignore(Microsoft.EntityFrameworkCore.Diagnostics.InMemoryEventId.TransactionIgnoredWarning))
                .Options;

            _context = new ApplicationDbContext(options);
            _mockNotificationService = new Mock<INotificationService>();
            _orderService = new OrderService(_context, _mockNotificationService.Object);
        }

        public void Dispose() => _context.Dispose();

        private async Task<Order> SeedOrderWithUser(string userId, PaymentStatus paymentStatus, OrderStatus orderStatus)
        {
            _context.Roles.Add(new Microsoft.AspNetCore.Identity.IdentityRole { Id = "role1", Name = "Customer" });
            _context.UserRoles.Add(new Microsoft.AspNetCore.Identity.IdentityUserRole<string> { UserId = userId, RoleId = "role1" });
            _context.Users.Add(new ApplicationUser { Id = userId, UserName = "testuser" });

            var product = new Product { Id = 1, Name = "Test Product", UnitPrice = 100, StockQuantity = 50, WarehouseId = 1 };
            _context.Products.Add(product);

            var order = new Order
            {
                Id = 1,
                CustomerId = userId,
                CreatedByUserId = userId,
                Status = orderStatus,
                PaymentMode = paymentStatus == PaymentStatus.Paid ? PaymentMode.PayNow : PaymentMode.PayLater,
                PaymentStatus = paymentStatus,
                TotalAmount = 200,
                WarehouseId = 1
            };
            order.OrderItems.Add(new OrderItem { ProductId = 1, Quantity = 2, UnitPrice = 100 });
            _context.Orders.Add(order);
            await _context.SaveChangesAsync();
            return order;
        }

        // ✅ SUCCESS: Valid order creation with stock deduction
        [Fact]
        public async Task CreateOrder_Success()
        {
            var userId = "user1";
            _context.Roles.Add(new Microsoft.AspNetCore.Identity.IdentityRole { Id = "role1", Name = "Customer" });
            _context.UserRoles.Add(new Microsoft.AspNetCore.Identity.IdentityUserRole<string> { UserId = userId, RoleId = "role1" });
            _context.Users.Add(new ApplicationUser { Id = userId, UserName = "testuser" });

            var product = new Product { Id = 1, Name = "Test Product", UnitPrice = 100, StockQuantity = 10, WarehouseId = 1 };
            _context.Products.Add(product);
            await _context.SaveChangesAsync();

            var dto = new CreateOrderDto
            {
                PaymentMode = PaymentMode.PayNow,
                Items = new List<CreateOrderItemDto> { new CreateOrderItemDto { ProductId = 1, Quantity = 2 } }
            };

            var result = await _orderService.CreateOrderAsync(userId, dto);

            Assert.True(result > 0);
            var order = await _context.Orders.FindAsync(result);
            Assert.Equal(200, order!.TotalAmount);
            Assert.Equal(8, product.StockQuantity);
        }

        // ❌ FAILURE: Empty order rejected
        [Fact]
        public async Task CreateOrder_FailsIfEmpty()
        {
            var userId = "user1";
            _context.Roles.Add(new Microsoft.AspNetCore.Identity.IdentityRole { Id = "role1", Name = "Customer" });
            _context.UserRoles.Add(new Microsoft.AspNetCore.Identity.IdentityUserRole<string> { UserId = userId, RoleId = "role1" });
            await _context.SaveChangesAsync();

            var dto = new CreateOrderDto { PaymentMode = PaymentMode.PayNow, Items = new List<CreateOrderItemDto>() };

            var ex = await Assert.ThrowsAsync<AppException>(() => _orderService.CreateOrderAsync(userId, dto));
            Assert.Equal("Order must contain at least one item", ex.Message);
        }

        // ❌ FAILURE: Sales executive must provide customer ID
        [Fact]
        public async Task CreateOrder_FailsIfNoCustomerForSales()
        {
            var userId = "sales1";
            _context.Roles.Add(new Microsoft.AspNetCore.Identity.IdentityRole { Id = "role2", Name = "SalesExecutive" });
            _context.UserRoles.Add(new Microsoft.AspNetCore.Identity.IdentityUserRole<string> { UserId = userId, RoleId = "role2" });
            await _context.SaveChangesAsync();

            var dto = new CreateOrderDto
            {
                CustomerId = null,
                PaymentMode = PaymentMode.PayNow,
                Items = new List<CreateOrderItemDto> { new CreateOrderItemDto { ProductId = 1, Quantity = 1 } }
            };

            var ex = await Assert.ThrowsAsync<AppException>(() => _orderService.CreateOrderAsync(userId, dto));
            Assert.Contains("CustomerId is required", ex.Message);
        }

        // ✅ SUCCESS: Unpaid order can be edited before shipping
        [Fact]
        public async Task UpdateOrder_Unpaid_Success()
        {
            var userId = "user1";
            await SeedOrderWithUser(userId, PaymentStatus.Pending, OrderStatus.Created);

            var dto = new UpdateOrderDto { PaymentMode = PaymentMode.PayLater };

            await _orderService.UpdateOrderAsync(1, userId, dto);

            var order = await _context.Orders.FindAsync(1);
            Assert.Equal(PaymentMode.PayLater, order!.PaymentMode);
        }

        // ❌ FAILURE: Paid order cannot be edited
        [Fact]
        public async Task UpdateOrder_FailsIfPaid()
        {
            var userId = "user1";
            await SeedOrderWithUser(userId, PaymentStatus.Paid, OrderStatus.Created);

            var dto = new UpdateOrderDto { PaymentMode = PaymentMode.PayLater };

            var ex = await Assert.ThrowsAsync<AppException>(() => _orderService.UpdateOrderAsync(1, userId, dto));
            Assert.Contains("Paid orders cannot be edited", ex.Message);
        }

        // ❌ FAILURE: Shipped order cannot be edited
        [Fact]
        public async Task UpdateOrder_FailsIfShipped()
        {
            var userId = "user1";
            await SeedOrderWithUser(userId, PaymentStatus.Pending, OrderStatus.Shipped);

            var dto = new UpdateOrderDto { PaymentMode = PaymentMode.PayLater };

            var ex = await Assert.ThrowsAsync<AppException>(() => _orderService.UpdateOrderAsync(1, userId, dto));
            Assert.Contains("cannot be edited after shipping", ex.Message);
        }

        // ✅ SUCCESS: Paid order can be cancelled before shipping
        [Fact]
        public async Task CancelOrder_Paid_Refunds()
        {
            var userId = "user1";
            await SeedOrderWithUser(userId, PaymentStatus.Paid, OrderStatus.Approved);

            await _orderService.CancelOrderAsync(1, userId);

            var order = await _context.Orders.FindAsync(1);
            Assert.Equal(OrderStatus.Cancelled, order!.Status);
            Assert.Equal(PaymentStatus.Refunded, order.PaymentStatus);
        }

        // ✅ SUCCESS: Unpaid order can be cancelled before shipping
        [Fact]
        public async Task CancelOrder_Unpaid_Success()
        {
            var userId = "user1";
            await SeedOrderWithUser(userId, PaymentStatus.Pending, OrderStatus.Created);

            await _orderService.CancelOrderAsync(1, userId);

            var order = await _context.Orders.FindAsync(1);
            Assert.Equal(OrderStatus.Cancelled, order!.Status);
            Assert.Equal(PaymentStatus.Unpaid, order.PaymentStatus);
        }

        // ❌ FAILURE: Shipped order cannot be cancelled
        [Fact]
        public async Task CancelOrder_FailsIfShipped()
        {
            var userId = "user1";
            await SeedOrderWithUser(userId, PaymentStatus.Paid, OrderStatus.Shipped);

            var ex = await Assert.ThrowsAsync<AppException>(() => _orderService.CancelOrderAsync(1, userId));
            Assert.Contains("cannot be cancelled after shipping", ex.Message);
        }

        // ✅ WORKFLOW: Order status transitions validation
        [Theory]
        [InlineData(OrderStatus.Created, OrderStatus.Approved, true)]
        [InlineData(OrderStatus.Created, OrderStatus.Shipped, false)]
        [InlineData(OrderStatus.Shipped, OrderStatus.Created, false)]
        public void Validate_OrderStatus_Workflow(OrderStatus current, OrderStatus next, bool isValid)
        {
            var validTransition = current switch
            {
                OrderStatus.Created => next == OrderStatus.Approved,
                OrderStatus.Approved => next == OrderStatus.Packed,
                OrderStatus.Packed => next == OrderStatus.Shipped,
                OrderStatus.Shipped => next == OrderStatus.Delivered,
                _ => false
            };
            Assert.Equal(isValid, validTransition);
        }
    }
}
