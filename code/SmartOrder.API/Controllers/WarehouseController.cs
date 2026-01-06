using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using SmartOrder.API.Data;
using SmartOrder.API.Models.DTOs.Warehouse;
using SmartOrder.API.Models.Entities;
using System.Linq;

namespace SmartOrder.API.Controllers;

[ApiController]
[Route("api/warehouses")]
[Authorize(Roles = "Admin")]
public class WarehouseController : ControllerBase
{
    private readonly ApplicationDbContext _context;

    public WarehouseController(ApplicationDbContext context)
    {
        _context = context;
    }

    [HttpGet]
    public async Task<IActionResult> GetAll()
    {
        var warehouses = await _context.Warehouses
            .Select(w => new WarehouseDto
            {
                Id = w.Id,
                Name = w.Name,
                Location = w.Location
            })
            .ToListAsync();

        return Ok(warehouses);
    }

    [HttpPost]
    public async Task<IActionResult> Create([FromBody] CreateWarehouseDto dto)
    {
        if (await _context.Warehouses.AnyAsync(w => w.Name == dto.Name))
            return BadRequest("Warehouse with this name already exists");

        var warehouse = new SmartOrder.API.Models.Entities.Warehouse
        {
            Name = dto.Name,
            Location = dto.Location
        };

        _context.Warehouses.Add(warehouse);
        await _context.SaveChangesAsync();

        return Ok(new WarehouseDto { Id = warehouse.Id, Name = warehouse.Name, Location = warehouse.Location });
    }

    [HttpPut("{id}")]
    public async Task<IActionResult> Update(int id, [FromBody] UpdateWarehouseDto dto)
    {
        var warehouse = await _context.Warehouses.FindAsync(id);
        if (warehouse == null) return NotFound("Warehouse not found");

        if (await _context.Warehouses.AnyAsync(w => w.Name == dto.Name && w.Id != id))
            return BadRequest("Warehouse name already taken");

        warehouse.Name = dto.Name;
        warehouse.Location = dto.Location;

        await _context.SaveChangesAsync();
        return Ok(new WarehouseDto { Id = warehouse.Id, Name = warehouse.Name, Location = warehouse.Location });
    }

    [HttpDelete("{id}")]
    public async Task<IActionResult> Delete(int id)
    {
        var warehouse = await _context.Warehouses.FindAsync(id);
        if (warehouse == null) return NotFound();

        // Check if warehouse has orders
        var hasOrders = await _context.Orders.AnyAsync(o => o.WarehouseId == id);
        if (hasOrders)
        {
            return BadRequest(new { message = "Cannot delete warehouse because it has associated orders." });
        }

        // Check if warehouse has products
        var hasProducts = await _context.Products.AnyAsync(p => p.WarehouseId == id);
        if (hasProducts)
        {
             return BadRequest(new { message = "Cannot delete warehouse because it has associated products." });
        }
        
        _context.Warehouses.Remove(warehouse);
        await _context.SaveChangesAsync();
        return NoContent();
    }
}
