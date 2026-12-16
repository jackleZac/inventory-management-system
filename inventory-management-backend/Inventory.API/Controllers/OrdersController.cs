using System.Globalization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Inventory.API.Data;
using Microsoft.AspNetCore.Authorization;

namespace Inventory.API.Controllers;

[ApiController]
[Route("api/orders")]
[Authorize(Policy = "TenantUser")]
public class OrdersController : ControllerBase
{
    private readonly ApplicationDbContext _context;

    public OrdersController(ApplicationDbContext context)
    {
        _context = context;
    }

    [HttpGet]
    public async Task<IActionResult> GetOrdersDashboard()
    {
        var now = DateTime.UtcNow;

        // 1. Orders overview (current month)
        var monthStart = new DateTime(
            now.Year,
            now.Month,
            1,
            0, 0, 0,
            DateTimeKind.Utc
        );

        var nextMonthStart = monthStart.AddMonths(1);

        var ordersThisMonth = _context.Orders
            .AsNoTracking()
            .Where(o =>
                !o.IsDeleted &&
                o.OrderDate >= monthStart &&
                o.OrderDate < nextMonthStart
            );

        var totalOrders = await ordersThisMonth.CountAsync();

        var pendingOrders = await ordersThisMonth
            .CountAsync(o => o.Status == "pending");

        var completedOrders = await ordersThisMonth
            .CountAsync(o => o.Status == "completed");

        var refundOrders = await ordersThisMonth
            .CountAsync(o => o.Status == "refund");

        // 2. Order trend by product (current month + previous 11 months)
        var trendStartDate = monthStart.AddMonths(-11);

        var monthLabels = new List<string>();
        var monthKeys = new List<string>();

        for (
            var cursor = trendStartDate;
            cursor < nextMonthStart;
            cursor = cursor.AddMonths(1)
        )
        {
            monthKeys.Add(cursor.ToString("yyyy-MM"));

            monthLabels.Add(
                cursor.ToString(
                    "MMM yyyy",
                    CultureInfo.GetCultureInfo("en-US")
                )
            );
        }

        var trendRows = await (
            from order in _context.Orders.AsNoTracking()
            join menu in _context.Menus.AsNoTracking()
                on order.MenuId equals menu.Id
            where
                !order.IsDeleted &&
                order.Status != "refund" &&
                !menu.IsDeleted &&
                order.OrderDate >= trendStartDate &&
                order.OrderDate < nextMonthStart
            group order by new
            {
                order.MenuId,
                order.OrderDate.Year,
                order.OrderDate.Month,
                menu.Name,
                menu.Category
            }
            into grouped
            select new
            {
                MenuId = grouped.Key.MenuId,
                ProductName = grouped.Key.Name,
                Category = grouped.Key.Category,
                Year = grouped.Key.Year,
                Month = grouped.Key.Month,
                TotalOrders = grouped.Count(),
                TotalQuantity = grouped.Sum(o => o.Quantity)
            }
        ).ToListAsync();

        // Convert grouped rows into chart-friendly datasets.
        var productMap = new Dictionary<Guid, TrendProduct>();

        foreach (var row in trendRows)
        {
            if (!productMap.TryGetValue(row.MenuId, out var product))
            {
                product = new TrendProduct
                {
                    MenuId = row.MenuId.ToString(),
                    ProductName = row.ProductName,
                    Category = row.Category
                };

                productMap.Add(row.MenuId, product);
            }

            var monthKey = $"{row.Year}-{row.Month:D2}";

            product.MonthlyOrders[monthKey] = row.TotalOrders;
            product.MonthlyQuantity[monthKey] = row.TotalQuantity;
        }

        var orderTrendByProduct = new
        {
            Labels = monthLabels,
            MonthKeys = monthKeys,

            Datasets = productMap.Values.Select(product => new
            {
                product.MenuId,
                Label = product.ProductName,
                product.Category,

                Data = monthKeys.Select(monthKey =>
                    product.MonthlyQuantity.TryGetValue(
                        monthKey,
                        out var quantity
                    )
                        ? quantity
                        : 0
                ).ToList()
            }).ToList()
        };

        // 3. Product sales summary (all time)
        var productSummary = await (
            from order in _context.Orders.AsNoTracking()
            join menu in _context.Menus.AsNoTracking()
                on order.MenuId equals menu.Id
            where
                !order.IsDeleted &&
                order.Status != "refund" &&
                !menu.IsDeleted
            group order by new
            {
                order.MenuId,
                menu.Name,
                menu.Category
            }
            into grouped
            select new
            {
                MenuId = grouped.Key.MenuId,
                ProductName = grouped.Key.Name,
                Category = grouped.Key.Category,
                TotalOrderRecords = grouped.Count(),
                TotalQuantitySold = grouped.Sum(o => o.Quantity)
            }
        )
        .OrderByDescending(p => p.TotalQuantitySold)
        .ToListAsync();

        // 4. Return dashboard response
        return Ok(new
        {
            Overview = new
            {
                TotalOrders = totalOrders,
                PendingOrders = pendingOrders,
                CompletedOrders = completedOrders,
                RefundOrders = refundOrders
            },

            OrderTrendByProduct = orderTrendByProduct,

            ProductSummary = productSummary.Select(item => new
            {
                MenuId = item.MenuId.ToString(),
                item.ProductName,
                item.Category,
                item.TotalOrderRecords,
                item.TotalQuantitySold
            }).ToList()
        });
    }

    private class TrendProduct
    {
        public string MenuId { get; set; } = string.Empty;

        public string ProductName { get; set; } = string.Empty;

        public string Category { get; set; } = string.Empty;

        public Dictionary<string, int> MonthlyOrders { get; set; } = new();

        public Dictionary<string, int> MonthlyQuantity { get; set; } = new();
    }
}
