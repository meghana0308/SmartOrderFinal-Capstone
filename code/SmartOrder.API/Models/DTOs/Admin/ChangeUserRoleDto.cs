namespace SmartOrder.API.Models.DTOs.Admin;

public class ChangeUserRoleDto
{
    public string Role { get; set; } = null!;
    public int? WarehouseId { get; set; }  // Required when Role = "WarehouseManager"
}
