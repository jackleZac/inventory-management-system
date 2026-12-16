using Inventory.API.Data;
using Inventory.API.Models;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.AspNetCore.Authorization;

namespace Inventory.API.Controllers
{
    [ApiController]
    [Route("api/suppliers")]
    [Authorize(Policy = "TenantUser")]
    public class SuppliersController : ControllerBase
    {
        private readonly ApplicationDbContext _context;

        public SuppliersController(ApplicationDbContext context)
        {
            _context = context;
        }

        // GET: api/suppliers
        [HttpGet]
        public async Task<IActionResult> GetSuppliers()
        {
            var suppliers = await _context.Suppliers
                .Where(s => !s.IsDeleted)
                .Select(s => new
                {
                    s.Id,
                    s.Name,
                    s.PhoneNumber,
                    s.Email,
                    TotalItemsSupplied = _context.Items.Count(
                        i => i.SupplierId == s.Id
                    )
                })
                .ToListAsync();

            return Ok(new
            {
                suppliers
            });
        }

        // POST: api/suppliers
        [Authorize(Policy = "TenantManager")]
        [HttpPost]
        public async Task<IActionResult> CreateSupplier(
            [FromBody] SupplierRequest request)
        {
            var supplier = new Supplier
            {
                Id = Guid.NewGuid(),
                Name = request.Name,
                PhoneNumber = request.PhoneNumber,
                Email = request.Email,
                IsDeleted = false
            };

            _context.Suppliers.Add(supplier);

            await _context.SaveChangesAsync();

            return StatusCode(201, new
            {
                message = "Supplier created successfully",
                supplier
            });
        }

        // GET: api/suppliers/{id}
        [HttpGet("{id:guid}")]
        public async Task<IActionResult> GetSupplier(Guid id)
        {
            var supplier = await _context.Suppliers
                .FirstOrDefaultAsync(s => s.Id == id);

            if (supplier == null)
            {
                return NotFound(new
                {
                    message = "Supplier not found"
                });
            }

            return Ok(new
            {
                supplier
            });
        }

        // PUT: api/suppliers/{id}
        [Authorize(Policy = "TenantManager")]
        [HttpPut("{id:guid}")]
        public async Task<IActionResult> UpdateSupplier(
            Guid id,
            [FromBody] SupplierRequest request)
        {
            var supplier = await _context.Suppliers
                .FirstOrDefaultAsync(s => s.Id == id);

            if (supplier == null)
            {
                return NotFound(new
                {
                    message = "Supplier not found"
                });
            }

            supplier.Name = request.Name;
            supplier.PhoneNumber = request.PhoneNumber;
            supplier.Email = request.Email;

            await _context.SaveChangesAsync();

            return Ok(new
            {
                message = "Supplier updated successfully",
                item = supplier
            });
        }

        // DELETE: api/suppliers/{id}
        [Authorize(Policy = "TenantManager")]
        [HttpDelete("{id:guid}")]
        public async Task<IActionResult> DeleteSupplier(Guid id)
        {
            var supplier = await _context.Suppliers
                .FirstOrDefaultAsync(s => s.Id == id);

            if (supplier == null)
            {
                return NotFound(new
                {
                    message = "Supplier not found"
                });
            }

            // Soft-delete supplier
            supplier.IsDeleted = true;

            // Find all items related to this supplier
            var relatedItems = await _context.Items
                .Where(i => i.SupplierId == id)
                .ToListAsync();

            var itemIds = relatedItems
                .Select(i => i.Id)
                .ToList();

            // Soft-delete related items
            foreach (var item in relatedItems)
            {
                item.IsDeleted = true;
            }

            // Remove item references from related menus
            var relatedMenus = await _context.Menus
                .Where(m => m.ItemId.HasValue &&
                            itemIds.Contains(m.ItemId.Value))
                .ToListAsync();

            foreach (var menu in relatedMenus)
            {
                menu.ItemId = null;
            }

            // Soft-delete related batches
            var relatedBatches = await _context.Batches
                .Where(b => itemIds.Contains(b.ItemId))
                .ToListAsync();

            foreach (var batch in relatedBatches)
            {
                batch.IsDeleted = true;
            }

            await _context.SaveChangesAsync();

            return Ok(new
            {
                message = "Supplier deleted successfully"
            });
        }
    }

    public class SupplierRequest
    {
        public string Name { get; set; } = string.Empty;

        public string PhoneNumber { get; set; } = string.Empty;

        public string? Email { get; set; }
    }
}
