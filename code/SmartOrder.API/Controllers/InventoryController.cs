using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using SmartOrder.API.Models.DTOs.Inventory;
using SmartOrder.API.Models.Entities;
using SmartOrder.API.Services;
using SmartOrder.API.Services.Interfaces;
using System.Security.Claims;

[ApiController]
[Route("api/inventory")]
[Authorize(Roles = "WarehouseManager")]
public class InventoryController : ControllerBase
{
    private readonly IInventoryService _inventoryService;
    private readonly UserManager<ApplicationUser> _userManager;

    public InventoryController(
        IInventoryService inventoryService,
        UserManager<ApplicationUser> userManager)
    {
        _inventoryService = inventoryService;
        _userManager = userManager;
    }

    private async Task<int?> GetUserWarehouseIdAsync()
    {
        var userId = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (string.IsNullOrEmpty(userId)) return null;

        var user = await _userManager.FindByIdAsync(userId);
        return user?.WarehouseId;
    }

    [HttpGet("products")]
    public async Task<IActionResult> GetAllInventoryProducts()
    {
        var warehouseId = await GetUserWarehouseIdAsync();
        if (!warehouseId.HasValue)
            return BadRequest("User is not assigned to a warehouse");

        return Ok(await _inventoryService.GetInventoryProductsByWarehouseAsync(warehouseId.Value));
    }

    [HttpGet("lowstock")]
    public async Task<IActionResult> GetLowStockProducts()
    {
        var warehouseId = await GetUserWarehouseIdAsync();
        if (!warehouseId.HasValue)
            return BadRequest("User is not assigned to a warehouse");

        return Ok(await _inventoryService.GetLowStockProductsByWarehouseAsync(warehouseId.Value));
    }

    [HttpPut("{productId}/stock")]
    public async Task<IActionResult> UpdateStock(int productId, [FromBody] UpdateStockDto dto)
    {
        var userId = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (string.IsNullOrEmpty(userId))
            return Unauthorized("User not authenticated");

        await _inventoryService.UpdateStockAsync(userId, productId, dto);
        return NoContent();
    }

    [HttpPut("{productId}/reorder-level")]
    public async Task<IActionResult> UpdateReorderLevel(int productId, [FromBody] UpdateReorderLevelDto dto)
    {
        var userId = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (string.IsNullOrEmpty(userId))
            return Unauthorized("User not authenticated");

        await _inventoryService.UpdateReorderLevelAsync(userId, productId, dto);
        return NoContent();
    }
}
