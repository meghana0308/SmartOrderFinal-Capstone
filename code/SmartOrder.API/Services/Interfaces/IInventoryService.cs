using SmartOrder.API.Models.DTOs.Inventory;

namespace SmartOrder.API.Services.Interfaces;

public interface IInventoryService
{
    Task<List<InventoryProductDto>> GetAllInventoryProductsAsync();
    Task<List<InventoryProductDto>> GetInventoryProductsByWarehouseAsync(int warehouseId);
    Task<List<InventoryProductDto>> GetLowStockProductsAsync();
    Task<List<InventoryProductDto>> GetLowStockProductsByWarehouseAsync(int warehouseId);
    Task UpdateStockAsync(string userId, int productId, UpdateStockDto dto);
    Task UpdateReorderLevelAsync(string userId, int productId, UpdateReorderLevelDto dto);
}
