using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using SmartOrder.API.Data;
using SmartOrder.API.Models.DTOs.Admin;
using SmartOrder.API.Models.DTOs.Product;
using SmartOrder.API.Models.Entities;
using SmartOrder.API.Services;
using System.Security.Claims;
using SmartOrder.API.Helpers;

namespace SmartOrder.API.Controllers;

[ApiController]
[Route("api/admin")]
[Authorize(Roles = "Admin")]
public class AdminController : ControllerBase
{
    private readonly IProductService _productService;
    private readonly UserManager<ApplicationUser> _userManager;
    private readonly ApplicationDbContext _context;

    public AdminController(
        IProductService productService,
        UserManager<ApplicationUser> userManager,
        ApplicationDbContext context)
    {
        _productService = productService;
        _userManager = userManager;
        _context = context;
    }

    [HttpPost("categories")]
    public async Task<IActionResult> CreateCategory([FromBody] CategoryCreateDto dto)
    {
        var userId = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (string.IsNullOrEmpty(userId)) return Unauthorized("User not authenticated");

        try
        {
            var id = await _productService.CreateCategoryAsync(userId, dto);
            return Ok(new { CategoryId = id });
        }
        catch (AppException ex)
        {
            return StatusCode(ex.StatusCode, ex.Message);
        }
    }

    [HttpGet("categories")]
    public async Task<IActionResult> GetCategories()
    {
        return Ok(await _productService.GetAllCategoriesAsync());
    }


    [HttpPut("categories/{id}")]
    public async Task<IActionResult> UpdateCategory(int id, [FromBody] CategoryUpdateDto dto)
    {
        var userId = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (string.IsNullOrEmpty(userId)) return Unauthorized("User not authenticated");

        try
        {
            await _productService.UpdateCategoryAsync(userId, id, dto);
            return NoContent();
        }
        catch (AppException ex)
        {
            return StatusCode(ex.StatusCode, ex.Message);
        }
    }

    [HttpDelete("categories/{id}")]
    public async Task<IActionResult> DeleteCategory(int id)
    {
        var userId = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (string.IsNullOrEmpty(userId)) return Unauthorized("User not authenticated");

        try
        {
            await _productService.DeleteCategoryAsync(userId, id);
            return NoContent();
        }
        catch (AppException ex)
        {
            return StatusCode(ex.StatusCode, ex.Message);
        }
    }

    [HttpGet("users")]
    public async Task<IActionResult> GetAllUsers()
    {
        var users = await _userManager.Users
            .Include(u => u.Warehouse)
            .ToListAsync();

        var result = new List<AdminUserListDto>();

        foreach (var user in users)
        {
            var roles = await _userManager.GetRolesAsync(user);

            result.Add(new AdminUserListDto
            {
                UserId = user.Id,
                Email = user.Email!,
                FullName = user.FullName,
                Role = roles.FirstOrDefault() ?? "Customer",
                WarehouseId = user.WarehouseId,
                WarehouseName = user.Warehouse?.Name
            });
        }

        return Ok(result);
    }

    [HttpPut("users/{userId}/role")]
    public async Task<IActionResult> ChangeUserRole(
        string userId,
        [FromBody] ChangeUserRoleDto dto)
    {
        var adminId = User.FindFirstValue(ClaimTypes.NameIdentifier);

        if (adminId == userId)
            return BadRequest("Admin cannot change own role");

        var user = await _userManager.FindByIdAsync(userId);
        if (user == null)
            return NotFound("User not found");

        var validRoles = new[]
        {
            "Customer",
            "SalesExecutive",
            "WarehouseManager",
            "FinanceOfficer"
        };

        if (!validRoles.Contains(dto.Role))
            return BadRequest("Invalid role");

        // Handle WarehouseManager role assignment
        if (dto.Role == "WarehouseManager")
        {
            if (!dto.WarehouseId.HasValue)
                return BadRequest("WarehouseId is required when assigning WarehouseManager role");

            // Validate warehouse exists
            var warehouse = await _context.Warehouses.FirstOrDefaultAsync(w => w.Id == dto.WarehouseId);
            if (warehouse == null)
                return BadRequest("Invalid WarehouseId");

            // Check if warehouse already has a manager (other than this user)
            var existingManager = await _userManager.Users
                .Where(u => u.WarehouseId == dto.WarehouseId && u.Id != userId)
                .FirstOrDefaultAsync();

            if (existingManager != null)
            {
                var existingManagerRoles = await _userManager.GetRolesAsync(existingManager);
                if (existingManagerRoles.Contains("WarehouseManager"))
                {
                    return BadRequest($"Warehouse '{warehouse.Name}' already has a manager assigned");
                }
            }

            user.WarehouseId = dto.WarehouseId;
        }
        else
        {
            // Clear warehouse assignment if not WarehouseManager
            user.WarehouseId = null;
        }

        var currentRoles = await _userManager.GetRolesAsync(user);

        if (currentRoles.Any())
            await _userManager.RemoveFromRolesAsync(user, currentRoles);

        await _userManager.AddToRoleAsync(user, dto.Role);
        await _userManager.UpdateAsync(user);

        return NoContent();
    }
}
