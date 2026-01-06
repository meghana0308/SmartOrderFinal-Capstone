using Xunit;
using Microsoft.EntityFrameworkCore;
using SmartOrder.API.Services;
using SmartOrder.API.Data;
using SmartOrder.API.Models.DTOs.Product;
using SmartOrder.API.Models.Entities;
using SmartOrder.API.Helpers;
using System;
using System.Threading.Tasks;

namespace SmartOrder.API.Tests.Services
{
    public class ProductServiceTests : IDisposable
    {
        private readonly ProductService _productService;
        private readonly ApplicationDbContext _context;

        public ProductServiceTests()
        {
            var options = new DbContextOptionsBuilder<ApplicationDbContext>()
                .UseInMemoryDatabase(databaseName: Guid.NewGuid().ToString())
                .Options;
            _context = new ApplicationDbContext(options);
            _productService = new ProductService(_context);
        }

        public void Dispose() => _context.Dispose();

        private async Task SeedAdminUser(string userId)
        {
            _context.Roles.Add(new Microsoft.AspNetCore.Identity.IdentityRole { Id = "adminRole", Name = "Admin" });
            _context.UserRoles.Add(new Microsoft.AspNetCore.Identity.IdentityUserRole<string> { UserId = userId, RoleId = "adminRole" });
            _context.Users.Add(new ApplicationUser { Id = userId, UserName = "admin@test.com" });
            await _context.SaveChangesAsync();
        }

        // ❌ CRITICAL: Cannot delete category with products (data integrity)
        [Fact]
        public async Task DeleteCategory_FailsIfHasProducts()
        {
            await SeedAdminUser("admin1");
            _context.Categories.Add(new Category { Id = 1, Name = "HasProducts", IsDeleted = false });
            _context.Products.Add(new Product { Id = 1, Name = "Product1", CategoryId = 1, IsDeleted = false, WarehouseId = 1 });
            await _context.SaveChangesAsync();

            var ex = await Assert.ThrowsAsync<AppException>(() => _productService.DeleteCategoryAsync("admin1", 1));
            Assert.Contains("existing products", ex.Message);
        }
    }
}
