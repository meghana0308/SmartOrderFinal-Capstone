using Xunit;
using Moq;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Http;
using SmartOrder.API.Controllers;
using SmartOrder.API.Data;
using SmartOrder.API.Models.DTOs.Admin;
using SmartOrder.API.Models.Entities;
using SmartOrder.API.Services;
using Microsoft.EntityFrameworkCore;
using System.Security.Claims;
using System.Threading.Tasks;

namespace SmartOrder.API.Tests.Controllers
{
    public class AdminControllerTests
    {
        private readonly Mock<IProductService> _mockProductService;
        private readonly Mock<UserManager<ApplicationUser>> _mockUserManager;
        private readonly ApplicationDbContext _context;
        private readonly AdminController _controller;

        public AdminControllerTests()
        {
            _mockProductService = new Mock<IProductService>();
            var store = new Mock<IUserStore<ApplicationUser>>();
            _mockUserManager = new Mock<UserManager<ApplicationUser>>(store.Object, null, null, null, null, null, null, null, null);

            var options = new DbContextOptionsBuilder<ApplicationDbContext>()
                .UseInMemoryDatabase(databaseName: System.Guid.NewGuid().ToString())
                .Options;
            _context = new ApplicationDbContext(options);

            _controller = new AdminController(_mockProductService.Object, _mockUserManager.Object, _context);

            var user = new ClaimsPrincipal(new ClaimsIdentity(new Claim[]
            {
                new Claim(ClaimTypes.NameIdentifier, "admin1"),
                new Claim(ClaimTypes.Role, "Admin")
            }, "mock"));

            _controller.ControllerContext = new ControllerContext { HttpContext = new DefaultHttpContext { User = user } };
        }

        // ❌ CRITICAL: Admin cannot change their own role
        [Fact]
        public async Task ChangeRole_FailsIfSelf()
        {
            var result = await _controller.ChangeUserRole("admin1", new ChangeUserRoleDto { Role = "Customer" });
            Assert.IsType<BadRequestObjectResult>(result);
        }

        // ❌ CRITICAL: Cannot assign invalid role
        [Fact]
        public async Task ChangeRole_FailsIfInvalid()
        {
            var targetUser = new ApplicationUser { Id = "user2", UserName = "user2@test.com" };
            _mockUserManager.Setup(m => m.FindByIdAsync("user2")).ReturnsAsync(targetUser);

            var result = await _controller.ChangeUserRole("user2", new ChangeUserRoleDto { Role = "SuperAdmin" });
            Assert.IsType<BadRequestObjectResult>(result);
        }
    }
}
