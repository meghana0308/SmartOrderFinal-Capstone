using Xunit;
using Moq;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Identity;
using SmartOrder.API.Controllers;
using SmartOrder.API.Helpers;
using SmartOrder.API.Models.DTOs.Auth;
using SmartOrder.API.Models.Entities;
using Microsoft.Extensions.Configuration;
using System.Threading.Tasks;
using System.Collections.Generic;

namespace SmartOrder.API.Tests.Controllers
{
    public class AuthControllerTests
    {
        private readonly Mock<UserManager<ApplicationUser>> _mockUserManager;
        private readonly JwtTokenGenerator _jwtTokenGenerator;
        private readonly AuthController _controller;

        public AuthControllerTests()
        {
            var store = new Mock<IUserStore<ApplicationUser>>();
            _mockUserManager = new Mock<UserManager<ApplicationUser>>(store.Object, null, null, null, null, null, null, null, null);

            var configData = new Dictionary<string, string?>
            {
                {"Jwt:Key", "ThisIsAVerySecretKeyForTestingPurposes12345"},
                {"Jwt:Issuer", "TestIssuer"},
                {"Jwt:Audience", "TestAudience"},
                {"Jwt:DurationInMinutes", "60"}
            };
            var configuration = new ConfigurationBuilder().AddInMemoryCollection(configData).Build();

            _jwtTokenGenerator = new JwtTokenGenerator(configuration);
            _controller = new AuthController(_mockUserManager.Object, _jwtTokenGenerator);
        }

        // ❌ CRITICAL: Duplicate email registration blocked
        [Fact]
        public async Task Register_FailsIfDuplicate()
        {
            var dto = new RegisterRequestDto { Email = "existing@test.com", Password = "Pass123!", FullName = "Test" };
            _mockUserManager.Setup(m => m.FindByEmailAsync(dto.Email)).ReturnsAsync(new ApplicationUser { Email = dto.Email });

            var result = await _controller.Register(dto);
            Assert.IsType<BadRequestObjectResult>(result);
        }

        // ✅ CRITICAL: Valid login returns JWT token
        [Fact]
        public async Task Login_Success()
        {
            var dto = new LoginRequestDto { Email = "user@test.com", Password = "Password123!" };
            var user = new ApplicationUser { Id = "user1", Email = dto.Email, UserName = dto.Email };

            _mockUserManager.Setup(m => m.FindByEmailAsync(dto.Email)).ReturnsAsync(user);
            _mockUserManager.Setup(m => m.CheckPasswordAsync(user, dto.Password)).ReturnsAsync(true);
            _mockUserManager.Setup(m => m.GetRolesAsync(user)).ReturnsAsync(new List<string> { "Customer" });

            var result = await _controller.Login(dto);

            var okResult = Assert.IsType<OkObjectResult>(result);
            var response = Assert.IsType<AuthResponseDto>(okResult.Value);
            Assert.NotEmpty(response.Token);
        }

        // ❌ CRITICAL: Invalid credentials rejected
        [Fact]
        public async Task Login_FailsIfInvalid()
        {
            var dto = new LoginRequestDto { Email = "user@test.com", Password = "WrongPassword" };
            var user = new ApplicationUser { Id = "user1", Email = dto.Email };

            _mockUserManager.Setup(m => m.FindByEmailAsync(dto.Email)).ReturnsAsync(user);
            _mockUserManager.Setup(m => m.CheckPasswordAsync(user, dto.Password)).ReturnsAsync(false);

            var result = await _controller.Login(dto);
            Assert.IsType<UnauthorizedObjectResult>(result);
        }
    }
}
