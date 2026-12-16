using System.ComponentModel.DataAnnotations;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Inventory.API.Data;
using Inventory.API.Models;
using Inventory.API.Services;
using Microsoft.AspNetCore.Authorization;

namespace Inventory.API.Controllers;

[ApiController]
[Route("api/items")]
[Authorize(Policy = "TenantUser")]
public class ItemsController : ControllerBase
{
    private readonly ApplicationDbContext _context;
    private readonly ITenantProvider _tenant;
    private readonly ISubscriptionAccessService _subscriptions;

    public ItemsController(
        ApplicationDbContext context,
        ITenantProvider tenant,
        ISubscriptionAccessService subscriptions)
    {
        _context = context;
        _tenant = tenant;
        _subscriptions = subscriptions;
    }

    // --------------------------------------------------
    // GET: api/items
    // Fetch all non-deleted items
    // --------------------------------------------------

    [HttpGet]
    public async Task<IActionResult> GetItems()
    {
        var today = DateTime.UtcNow.Date;

        var items = await (
            from item in _context.Items.AsNoTracking()
            join supplier in _context.Suppliers.AsNoTracking()
                on item.SupplierId equals supplier.Id
            where !item.IsDeleted
            select new
            {
                Id = item.Id,
                item.Name,
                SupplierId = item.SupplierId,
                SupplierName = supplier.Name,
                item.Unit,
                item.Threshold,
                item.IsPerishable,
                CurrentStock = _context.Batches
                    .Where(b =>
                        b.ItemId == item.Id &&
                        !b.IsDeleted &&
                        !b.IsUsed &&
                        b.CurrentQuantity > 0 &&
                        (b.ExpiryDate == null || b.ExpiryDate >= today))
                    .Sum(b => (decimal?)b.CurrentQuantity) ?? 0
            }
        ).ToListAsync();

        return Ok(items);
    }

    // --------------------------------------------------
    // GET: api/items/{id}
    // Fetch one item by ID
    // --------------------------------------------------

    [HttpGet("{id:guid}")]
    public async Task<IActionResult> GetItemById(Guid id)
    {
        var item = await _context.Items
            .AsNoTracking()
            .Where(i => i.Id == id && !i.IsDeleted)
            .Select(i => new
            {
                Id = i.Id,
                i.Name,
                SupplierId = i.SupplierId,
                SupplierName = i.Supplier.Name,
                i.Unit,
                i.IsPerishable,
                i.Threshold,
                i.IsDeleted
            })
            .FirstOrDefaultAsync();

        if (item == null)
        {
            return NotFound(new
            {
                Message = "Item not found"
            });
        }

        return Ok(new
        {
            Item = item
        });
    }

    // --------------------------------------------------
    // POST: api/items
    // Create a new item
    // --------------------------------------------------

    [Authorize(Policy = "TenantManager")]
    [HttpPost]
    public async Task<IActionResult> CreateItem(
        [FromBody] ItemRequest request)
    {
        var plan = await _subscriptions.GetAsync(_tenant.TenantId);
        var itemCount = await _context.Items.CountAsync(i => !i.IsDeleted);

        if (itemCount >= plan.MaxItems)
        {
            return Conflict(new
            {
                Message = $"Your plan allows up to {plan.MaxItems} items. Upgrade to add more."
            });
        }

        var supplierExists = await _context.Suppliers
            .AnyAsync(s =>
                s.Id == request.SupplierId &&
                !s.IsDeleted
            );

        if (!supplierExists)
        {
            return BadRequest(new
            {
                Message = "Supplier not found"
            });
        }

        var item = new Item
        {
            Id = Guid.NewGuid(),
            Name = request.Name,
            SupplierId = request.SupplierId,
            Unit = request.Unit,
            IsPerishable = request.IsPerishable,
            Threshold = request.Threshold,
            IsDeleted = false
        };

        _context.Items.Add(item);

        await _context.SaveChangesAsync();

        return StatusCode(201, new
        {
            Message = "Item created successfully",
            Item = new
            {
                Id = item.Id,
                item.Name,
                item.SupplierId,
                item.Unit,
                item.IsPerishable,
                item.Threshold,
                item.IsDeleted
            }
        });
    }

    // --------------------------------------------------
    // PUT: api/items/{id}
    // Update an existing item
    // --------------------------------------------------

    [Authorize(Policy = "TenantManager")]
    [HttpPut("{id:guid}")]
    public async Task<IActionResult> UpdateItem(
        Guid id,
        [FromBody] ItemRequest request)
    {
        var item = await _context.Items
            .FirstOrDefaultAsync(i =>
                i.Id == id &&
                !i.IsDeleted
            );

        if (item == null)
        {
            return NotFound(new
            {
                Message = "Item not found"
            });
        }

        var supplierExists = await _context.Suppliers
            .AnyAsync(s =>
                s.Id == request.SupplierId &&
                !s.IsDeleted
            );

        if (!supplierExists)
        {
            return BadRequest(new
            {
                Message = "Supplier not found"
            });
        }

        item.Name = request.Name;
        item.SupplierId = request.SupplierId;
        item.Unit = request.Unit;
        item.IsPerishable = request.IsPerishable;
        item.Threshold = request.Threshold;

        await _context.SaveChangesAsync();

        return Ok(new
        {
            Message = "Item updated successfully",
            Item = new
            {
                Id = item.Id,
                item.Name,
                item.SupplierId,
                item.Unit,
                item.IsPerishable,
                item.Threshold,
                item.IsDeleted
            }
        });
    }

    // --------------------------------------------------
    // DELETE: api/items/{id}
    // Soft-delete item and related batches
    // Remove item references from menus
    // --------------------------------------------------

    [Authorize(Policy = "TenantManager")]
    [HttpDelete("{id:guid}")]
    public async Task<IActionResult> DeleteItem(Guid id)
    {
        var item = await _context.Items
            .FirstOrDefaultAsync(i =>
                i.Id == id &&
                !i.IsDeleted
            );

        if (item == null)
        {
            return NotFound(new
            {
                Message = "Item not found"
            });
        }

        // Soft-delete the item.
        item.IsDeleted = true;

        // Remove the item reference from related menus.
        var relatedMenus = await _context.Menus
            .Where(m => m.ItemId == id)
            .ToListAsync();

        foreach (var menu in relatedMenus)
        {
            menu.ItemId = null;
        }

        // Soft-delete related batches.
        var relatedBatches = await _context.Batches
            .Where(b => b.ItemId == id && !b.IsDeleted)
            .ToListAsync();

        foreach (var batch in relatedBatches)
        {
            batch.IsDeleted = true;
        }

        // Persist all changes together.
        await _context.SaveChangesAsync();

        return Ok(new
        {
            Message = "Item deleted successfully"
        });
    }
}

// --------------------------------------------------
// Request DTO
// --------------------------------------------------

public class ItemRequest
{
    [Required]
    public string Name { get; set; } = string.Empty;

    [Required]
    public Guid SupplierId { get; set; }

    [Required]
    public string Unit { get; set; } = string.Empty;

    public bool IsPerishable { get; set; }

    public int? Threshold { get; set; }
}
