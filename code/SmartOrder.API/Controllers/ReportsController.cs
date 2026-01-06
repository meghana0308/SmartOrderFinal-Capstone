using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using SmartOrder.API.Data;
using SmartOrder.API.Models.DTOs.Reports;
using SmartOrder.API.Models.DTOs.Inventory;
using SmartOrder.API.Models.Entities;
using System.Security.Claims;

namespace SmartOrder.API.Controllers;
[Authorize]
[ApiController]
[Route("api/reports")]
public class ReportsController : ControllerBase
{
    private readonly ApplicationDbContext _context;
    private readonly UserManager<ApplicationUser> _userManager;

    public ReportsController(ApplicationDbContext context, UserManager<ApplicationUser> userManager)
    {
        _context = context;
        _userManager = userManager;
    }

    private async Task<int?> GetUserWarehouseIdAsync()
    {
        var userId = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (string.IsNullOrEmpty(userId)) return null;

        var user = await _userManager.FindByIdAsync(userId);
        return user?.WarehouseId;
    }

    private async Task<bool> IsWarehouseManagerAsync()
    {
        var userId = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (string.IsNullOrEmpty(userId)) return false;

        var user = await _userManager.FindByIdAsync(userId);
        if (user == null) return false;

        return await _userManager.IsInRoleAsync(user, "WarehouseManager");
    }

    // =========================
    // Sales Reports
    // =========================

    [HttpGet("sales/by-date")]
    [Authorize(Roles = "SalesExecutive")]
    public async Task<IActionResult> GetSalesByDate(
        DateTime fromDate,
        DateTime toDate)
    {
        var sales = await _context.Orders.AsNoTracking()
            .Where(o => o.OrderDate >= fromDate && o.OrderDate <= toDate.AddDays(1))
            .GroupBy(o => o.OrderDate.Date)
            .Select(g => new
            {
                Date = g.Key,
                OrdersCount = g.Count(),
                TotalSales = g.Sum(o => o.TotalAmount)
            })
            .OrderBy(r => r.Date)
            .ToListAsync();

        return Ok(sales);
    }

   // For every product, how many units have we sold in total and how much money did it generate?
    [HttpGet("sales/by-product")]
    [Authorize(Roles = "SalesExecutive")]
    public async Task<IActionResult> GetSalesByProduct()
    {
        var report = await _context.OrderItems.AsNoTracking()
            .GroupBy(oi => new
            {
                oi.ProductId,
                oi.Product.Name
            })
            .Select(g => new ProductSalesReportDto
            {
                ProductId = g.Key.ProductId,
                ProductName = g.Key.Name,
                TotalQuantitySold = g.Sum(x => x.Quantity),
                TotalRevenue = g.Sum(x => x.Quantity * x.UnitPrice)
            })
            .ToListAsync();

        return Ok(report);
    }

    // =========================
    // Top-Selling Products
    // =========================
    [HttpGet("sales/top-products")]
    [Authorize(Roles = "SalesExecutive,WarehouseManager")]
    public async Task<IActionResult> GetTopSellingProducts(
        DateTime? fromDate = null,
        DateTime? toDate = null,
        int top = 10)
    {
        var ordersQuery = _context.Orders.AsQueryable();

        // If user is WarehouseManager, filter by their warehouse
        if (await IsWarehouseManagerAsync())
        {
            var warehouseId = await GetUserWarehouseIdAsync();
            if (warehouseId.HasValue)
            {
                ordersQuery = ordersQuery.Where(o => o.WarehouseId == warehouseId.Value);
            }
        }

        if (fromDate.HasValue)
            ordersQuery = ordersQuery.Where(o => o.OrderDate >= fromDate.Value);
        if (toDate.HasValue)
            ordersQuery = ordersQuery.Where(o => o.OrderDate < toDate.Value.AddDays(1));

        var report = await ordersQuery
            .SelectMany(o => o.OrderItems)
            .GroupBy(oi => new { oi.ProductId, oi.Product.Name })
            .Select(g => new ProductSalesReportDto
            {
                ProductId = g.Key.ProductId,
                ProductName = g.Key.Name,
                TotalQuantitySold = g.Sum(x => x.Quantity),
                TotalRevenue = g.Sum(x => x.Quantity * x.UnitPrice)
            })
            .OrderByDescending(x => x.TotalRevenue)
            .Take(top)
            .ToListAsync();

        return Ok(report);
    }

    // =========================
    // Low-Selling Products Report
    // =========================
    [HttpGet("sales/low-selling")]
    [Authorize(Roles = "SalesExecutive,WarehouseManager")]
    public async Task<IActionResult> GetLowSellingProducts(int top = 10, DateTime? fromDate = null, DateTime? toDate = null)
    {
        fromDate ??= DateTime.UtcNow.AddMonths(-1);
        toDate ??= DateTime.UtcNow;

        var ordersQuery = _context.Orders.AsNoTracking()
            .Where(o => o.OrderDate >= fromDate && o.OrderDate <= toDate.Value.AddDays(1));

        // If user is WarehouseManager, filter by their warehouse
        if (await IsWarehouseManagerAsync())
        {
            var warehouseId = await GetUserWarehouseIdAsync();
            if (warehouseId.HasValue)
            {
                ordersQuery = ordersQuery.Where(o => o.WarehouseId == warehouseId.Value);
            }
        }

        var report = await ordersQuery
            .SelectMany(o => o.OrderItems)
            .GroupBy(oi => new
            {
                oi.ProductId,
                oi.Product.Name
            })
            .Select(g => new ProductSalesReportDto
            {
                ProductId = g.Key.ProductId,
                ProductName = g.Key.Name,
                TotalQuantitySold = g.Sum(x => x.Quantity),
                TotalRevenue = g.Sum(x => x.Quantity * x.UnitPrice)
            })
            .OrderBy(x => x.TotalRevenue)
            .Take(top)
            .ToListAsync();

        return Ok(report);
    }
}
