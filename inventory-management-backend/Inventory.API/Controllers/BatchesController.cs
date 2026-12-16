using Inventory.API.Data;
using Inventory.API.Models;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.AspNetCore.Authorization;
using System.ComponentModel.DataAnnotations;

namespace Inventory.API.Controllers
{
    [ApiController]
    [Route("api/batches")]
    [Authorize(Policy = "TenantUser")]
    public class BatchesController : ControllerBase
    {
        private readonly ApplicationDbContext _context;

        public BatchesController(ApplicationDbContext context)
        {
            _context = context;
        }

        // GET: api/batches
        [HttpGet]
        public async Task<IActionResult> GetBatches()
        {
            var batches = await _context.Batches
                .Where(b => !b.IsDeleted)
                .Include(b => b.Item)
                    .ThenInclude(i => i.Supplier)
                .Select(b => MapBatch(b))
                .ToListAsync();

            return Ok(new
            {
                batches
            });
        }

        // POST: api/batches
        [HttpPost]
        public async Task<IActionResult> CreateBatch(
            [FromBody] CreateBatchRequest request)
        {
            if (request.ItemId == Guid.Empty)
            {
                return BadRequest(new
                {
                    message = "A valid item is required."
                });
            }

            var itemExists = await _context.Items
                .AnyAsync(i => i.Id == request.ItemId);

            if (!itemExists)
            {
                return BadRequest(new
                {
                    message = "Item not found."
                });
            }

            var batch = new Batch
            {
                Id = Guid.NewGuid(),
                ItemId = request.ItemId,
                BatchNumber = request.BatchNumber,
                InitialQuantity = request.InitialQuantity,
                CurrentQuantity = request.CurrentQuantity,
                ExpiryDate = request.ExpiryDate,
                ReceivedDate = request.ReceivedDate,
                IsUsed = false,
                IsDeleted = false
            };

            _context.Batches.Add(batch);

            await _context.SaveChangesAsync();

            var savedBatch = await _context.Batches
                .Include(b => b.Item)
                    .ThenInclude(i => i.Supplier)
                .FirstAsync(b => b.Id == batch.Id);

            return StatusCode(201, new
            {
                message = "Batch created successfully",
                batch = MapBatch(savedBatch)
            });
        }

        // GET: api/batches/{id}
        [HttpGet("{id:guid}")]
        public async Task<IActionResult> GetBatchById(Guid id)
        {
            var batch = await _context.Batches
                .Include(b => b.Item)
                    .ThenInclude(i => i.Supplier)
                .FirstOrDefaultAsync(b => b.Id == id);

            if (batch == null)
            {
                return NotFound(new
                {
                    message = "Batch not found"
                });
            }

            return Ok(new
            {
                batch = MapBatch(batch)
            });
        }

        // PUT: api/batches/{id}
        [HttpPut("{id:guid}")]
        public async Task<IActionResult> UpdateBatch(
            Guid id,
            [FromBody] UpdateBatchRequest request)
        {
            var batch = await _context.Batches
                .FirstOrDefaultAsync(b => b.Id == id);

            if (batch == null)
            {
                return NotFound(new
                {
                    message = "Batch not found"
                });
            }

            if (request.ItemId == Guid.Empty)
            {
                return BadRequest(new
                {
                    message = "A valid item is required."
                });
            }

            var itemExists = await _context.Items
                .AnyAsync(i => i.Id == request.ItemId);

            if (!itemExists)
            {
                return BadRequest(new
                {
                    message = "Item not found."
                });
            }

            batch.ItemId = request.ItemId;
            batch.BatchNumber = request.BatchNumber;
            batch.InitialQuantity = request.InitialQuantity;
            batch.CurrentQuantity = request.CurrentQuantity;
            batch.ExpiryDate = request.ExpiryDate;
            batch.ReceivedDate = request.ReceivedDate;
            batch.IsUsed = request.IsUsed;

            await _context.SaveChangesAsync();

            var updatedBatch = await _context.Batches
                .Include(b => b.Item)
                    .ThenInclude(i => i.Supplier)
                .FirstAsync(b => b.Id == id);

            return Ok(new
            {
                message = "Batch updated successfully",
                batch = MapBatch(updatedBatch)
            });
        }

        // DELETE: api/batches/{id}
        [Authorize(Policy = "TenantManager")]
        [HttpDelete("{id:guid}")]
        public async Task<IActionResult> DeleteBatch(Guid id)
        {
            var batch = await _context.Batches
                .FirstOrDefaultAsync(b => b.Id == id);

            if (batch == null)
            {
                return NotFound(new
                {
                    message = "Batch not found"
                });
            }

            _context.Batches.Remove(batch);

            await _context.SaveChangesAsync();

            return Ok(new
            {
                message = "Batch deleted successfully"
            });
        }

        private static BatchResponse MapBatch(Batch batch)
        {
            return new BatchResponse
            {
                Id = batch.Id,
                ItemId = batch.ItemId,
                BatchNumber = batch.BatchNumber,
                InitialQuantity = batch.InitialQuantity,
                CurrentQuantity = batch.CurrentQuantity,
                ExpiryDate = batch.ExpiryDate,
                ReceivedDate = batch.ReceivedDate,
                IsUsed = batch.IsUsed,
                IsDeleted = batch.IsDeleted,

                Item = new BatchItemResponse
                {
                    Id = batch.Item.Id,
                    Name = batch.Item.Name,
                    SupplierId = batch.Item.SupplierId,

                    Supplier = new BatchSupplierResponse
                    {
                        Id = batch.Item.Supplier.Id,
                        Name = batch.Item.Supplier.Name
                    }
                }
            };
        }
    }

    public class CreateBatchRequest
    {
        [Required]
        public Guid ItemId { get; set; }

        public string? BatchNumber { get; set; }

        public decimal InitialQuantity { get; set; }

        public decimal CurrentQuantity { get; set; }

        public DateTime? ExpiryDate { get; set; }

        public DateTime ReceivedDate { get; set; }
    }

    public class UpdateBatchRequest
    {
        [Required]
        public Guid ItemId { get; set; }

        public string? BatchNumber { get; set; }

        public decimal InitialQuantity { get; set; }

        public decimal CurrentQuantity { get; set; }

        public DateTime? ExpiryDate { get; set; }

        public DateTime ReceivedDate { get; set; }

        public bool IsUsed { get; set; }
    }

    public class BatchResponse
    {
        public Guid Id { get; set; }

        public Guid ItemId { get; set; }

        public string? BatchNumber { get; set; }

        public decimal InitialQuantity { get; set; }

        public decimal CurrentQuantity { get; set; }

        public DateTime? ExpiryDate { get; set; }

        public DateTime ReceivedDate { get; set; }

        public bool IsUsed { get; set; }

        public bool IsDeleted { get; set; }

        public BatchItemResponse Item { get; set; } = null!;
    }

    public class BatchItemResponse
    {
        public Guid Id { get; set; }

        public string Name { get; set; } = string.Empty;

        public Guid SupplierId { get; set; }

        public BatchSupplierResponse Supplier { get; set; } = null!;
    }

    public class BatchSupplierResponse
    {
        public Guid Id { get; set; }

        public string Name { get; set; } = string.Empty;
    }
}
