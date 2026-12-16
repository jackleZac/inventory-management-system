using Inventory.API.Data;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.AspNetCore.Authorization;

namespace Inventory.API.Controllers
{
    [ApiController]
    [Route("api/inventory")]
    [Authorize(Policy = "TenantUser")]
    public class InventoryController : ControllerBase
    {
        private readonly ApplicationDbContext _context;

        public InventoryController(ApplicationDbContext context)
        {
            _context = context;
        }

        [HttpGet]
        public async Task<IActionResult> GetInventory()
        {
            var today = DateTime.UtcNow;

            // Count active items and batches.
            var totalItems = await _context.Items
                .CountAsync(i => !i.IsDeleted);

            var totalBatches = await _context.Batches
                .CountAsync(b => !b.IsDeleted);

            var totalUsedUnits = await _context.Batches
                .Where(b => !b.IsDeleted)
                .SumAsync(b => b.InitialQuantity - b.CurrentQuantity);

            // Count perishable and non-perishable items.
            var perishableItems = await _context.Items
                .CountAsync(i => !i.IsDeleted && i.IsPerishable);

            var nonPerishableItems = await _context.Items
                .CountAsync(i => !i.IsDeleted && !i.IsPerishable);

            // Count expired batches.
            var expiredBatches = await _context.Batches
                .CountAsync(b =>
                    !b.IsDeleted &&
                    b.ExpiryDate.HasValue &&
                    b.ExpiryDate.Value <= today);

            // Calculate low-stock items.
            // Only active items are included.
            // Supplier deletion status is not checked here,
            // matching the original MongoDB aggregation.
            var lowStockItems = await (
                from batchGroup in _context.Batches
                    .Where(b => !b.IsDeleted)
                    .GroupBy(b => b.ItemId)
                    .Select(g => new
                    {
                        ItemId = g.Key,
                        TotalQuantity = g.Sum(b => b.CurrentQuantity)
                    })
                join item in _context.Items.Where(i => !i.IsDeleted)
                    on batchGroup.ItemId equals item.Id
                join supplier in _context.Suppliers
                    on item.SupplierId equals supplier.Id
                where item.Threshold.HasValue &&
                      batchGroup.TotalQuantity <= item.Threshold.Value
                select new
                {
                    ItemId = item.Id,
                    Name = item.Name,
                    Supplier = supplier.Name,
                    Unit = item.Unit,
                    Threshold = item.Threshold,
                    TotalQuantity = batchGroup.TotalQuantity
                }
            ).ToListAsync();

            // Fetch active suppliers.
            var suppliers = await _context.Suppliers
                .Where(s => !s.IsDeleted)
                .Select(s => new
                {
                    s.Id,
                    s.Name,
                    s.PhoneNumber,
                    s.Email,
                    s.IsDeleted
                })
                .ToListAsync();

            // Fetch active item catalogs with supplier names.
            var itemCatalogs = await _context.Items
                .Where(i => !i.IsDeleted)
                .Select(i => new
                {
                    i.Id,
                    i.Name,
                    i.Unit,
                    i.IsPerishable,
                    i.Threshold,
                    Supplier = _context.Suppliers
                        .Where(s => s.Id == i.SupplierId)
                        .Select(s => s.Name)
                        .FirstOrDefault()
                })
                .ToListAsync();

            // Calculate used units and used batch count per item.
            // Exclude deleted items and deleted suppliers.
            var totalUsedUnitsPerItems = await (
                from batchGroup in _context.Batches
                    .Where(b => !b.IsDeleted)
                    .GroupBy(b => b.ItemId)
                    .Select(g => new
                    {
                        ItemId = g.Key,
                        TotalUsedUnits = g.Sum(b =>
                            b.InitialQuantity - b.CurrentQuantity),
                        UsedBatchCount = g.Count(b =>
                            b.InitialQuantity > b.CurrentQuantity)
                    })
                join item in _context.Items.Where(i => !i.IsDeleted)
                    on batchGroup.ItemId equals item.Id
                join supplier in _context.Suppliers.Where(s => !s.IsDeleted)
                    on item.SupplierId equals supplier.Id
                select new
                {
                    ItemId = item.Id,
                    ItemName = item.Name,
                    Supplier = supplier.Name,
                    batchGroup.TotalUsedUnits,
                    batchGroup.UsedBatchCount
                }
            ).ToListAsync();

            return Ok(new
            {
                totalItems,
                totalBatches,
                totalUsedUnits,
                perishableItems,
                nonPerishableItems,
                expiredBatches,
                lowStockItems,
                suppliers,
                itemCatalogs,
                totalUsedUnitsPerItems
            });
        }
    }
}
