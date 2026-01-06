using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using SmartOrder.API.Models.Entities;

namespace SmartOrder.API.Data
{
    public static class DbInitializer
    {
        public static async Task SeedRolesAsync(IServiceProvider serviceProvider)
        {
            var roleManager = serviceProvider.GetRequiredService<RoleManager<IdentityRole>>();
            var userManager = serviceProvider.GetRequiredService<UserManager<ApplicationUser>>();
            var context = serviceProvider.GetRequiredService<ApplicationDbContext>();

            string[] roles =
            {
                "Admin",
                "Customer",
                "SalesExecutive",
                "WarehouseManager",
                "FinanceOfficer"
            };

            // Seed roles
            foreach (var role in roles)
            {
                if (!await roleManager.RoleExistsAsync(role))
                    await roleManager.CreateAsync(new IdentityRole(role));
            }

            // Seed Warehouses
            var warehouses = new[]
            {
                new Warehouse { Name = "Main Warehouse" },
                new Warehouse { Name = "North Warehouse" },
                new Warehouse { Name = "South Warehouse" }
            };

            foreach (var warehouse in warehouses)
            {
                if (!await context.Warehouses.AnyAsync(w => w.Name == warehouse.Name))
                {
                    context.Warehouses.Add(warehouse);
                }
            }
            await context.SaveChangesAsync();

            // Get warehouse IDs for assignment
            var mainWarehouse = await context.Warehouses.FirstOrDefaultAsync(w => w.Name == "Main Warehouse");
            var northWarehouse = await context.Warehouses.FirstOrDefaultAsync(w => w.Name == "North Warehouse");
            var southWarehouse = await context.Warehouses.FirstOrDefaultAsync(w => w.Name == "South Warehouse");

            // Migrate existing products and orders to Main Warehouse
            var productsWithoutWarehouse = await context.Products.Where(p => p.WarehouseId == 0).ToListAsync();
            foreach (var product in productsWithoutWarehouse)
            {
                product.WarehouseId = mainWarehouse!.Id;
            }

            var ordersWithoutWarehouse = await context.Orders.Where(o => o.WarehouseId == 0).ToListAsync();
            foreach (var order in ordersWithoutWarehouse)
            {
                order.WarehouseId = mainWarehouse!.Id;
            }
            await context.SaveChangesAsync();

            // Seed default customer user
            var defaultUserEmail = "customer1@example.com";
            var existingUser = await userManager.FindByEmailAsync(defaultUserEmail);
            if (existingUser == null)
            {
                var user = new ApplicationUser
                {
                    UserName = defaultUserEmail,
                    Email = defaultUserEmail,
                    FullName = "Default Customer",
                    EmailConfirmed = true
                };

                var result = await userManager.CreateAsync(user, "Password123!");
                if (result.Succeeded)
                {
                    await userManager.AddToRoleAsync(user, "Customer");
                }
            }

            // Seed default admin user
            var adminEmail = "admin@gmail.com";
            var adminUser = await userManager.FindByEmailAsync(adminEmail);

            if (adminUser == null)
            {
                var user = new ApplicationUser
                {
                    UserName = adminEmail,
                    Email = adminEmail,
                    FullName = "System Admin",
                    EmailConfirmed = true
                };

                var result = await userManager.CreateAsync(user, "Admin@123");
                if (result.Succeeded)
                {
                    await userManager.AddToRoleAsync(user, "Admin");
                }
            }

            // Seed Sales Executive
            var salesEmail = "sales@gmail.com";
            var salesUser = await userManager.FindByEmailAsync(salesEmail);

            if (salesUser == null)
            {
                var user = new ApplicationUser
                {
                    UserName = salesEmail,
                    Email = salesEmail,
                    FullName = "Sales Executive",
                    EmailConfirmed = true
                };

                var result = await userManager.CreateAsync(user, "Sales@123");
                if (result.Succeeded)
                {
                    await userManager.AddToRoleAsync(user, "SalesExecutive");
                }
            }

            // Seed Warehouse Manager 1 (Main Warehouse)
            var warehouseEmail1 = "warehouse@gmail.com";
            var warehouseUser1 = await userManager.FindByEmailAsync(warehouseEmail1);

            if (warehouseUser1 == null)
            {
                var user = new ApplicationUser
                {
                    UserName = warehouseEmail1,
                    Email = warehouseEmail1,
                    FullName = "Main Warehouse Manager",
                    EmailConfirmed = true,
                    WarehouseId = mainWarehouse?.Id
                };

                var result = await userManager.CreateAsync(user, "Warehouse@123");
                if (result.Succeeded)
                {
                    await userManager.AddToRoleAsync(user, "WarehouseManager");
                }
            }
            else if (warehouseUser1.WarehouseId == null)
            {
                warehouseUser1.WarehouseId = mainWarehouse?.Id;
                await userManager.UpdateAsync(warehouseUser1);
            }

            // Seed Warehouse Manager 2 (North Warehouse)
            var warehouseEmail2 = "warehouse.north@gmail.com";
            var warehouseUser2 = await userManager.FindByEmailAsync(warehouseEmail2);

            if (warehouseUser2 == null)
            {
                var user = new ApplicationUser
                {
                    UserName = warehouseEmail2,
                    Email = warehouseEmail2,
                    FullName = "North Warehouse Manager",
                    EmailConfirmed = true,
                    WarehouseId = northWarehouse?.Id
                };

                var result = await userManager.CreateAsync(user, "Warehouse@123");
                if (result.Succeeded)
                {
                    await userManager.AddToRoleAsync(user, "WarehouseManager");
                }
            }

            // Seed Warehouse Manager 3 (South Warehouse)
            var warehouseEmail3 = "warehouse.south@gmail.com";
            var warehouseUser3 = await userManager.FindByEmailAsync(warehouseEmail3);

            if (warehouseUser3 == null)
            {
                var user = new ApplicationUser
                {
                    UserName = warehouseEmail3,
                    Email = warehouseEmail3,
                    FullName = "South Warehouse Manager",
                    EmailConfirmed = true,
                    WarehouseId = southWarehouse?.Id
                };

                var result = await userManager.CreateAsync(user, "Warehouse@123");
                if (result.Succeeded)
                {
                    await userManager.AddToRoleAsync(user, "WarehouseManager");
                }
            }

            // Seed Finance Officer
            var financeEmail = "finance@gmail.com";
            var financeUser = await userManager.FindByEmailAsync(financeEmail);

            if (financeUser == null)
            {
                var user = new ApplicationUser
                {
                    UserName = financeEmail,
                    Email = financeEmail,
                    FullName = "Finance Officer",
                    EmailConfirmed = true
                };

                var result = await userManager.CreateAsync(user, "Finance@123");
                if (result.Succeeded)
                {
                    await userManager.AddToRoleAsync(user, "FinanceOfficer");
                }
            }
        }
    }
}
