namespace Inventory.API.Models;

public class Batch : ITenantEntity
{
    public Guid Id { get; set; }

    public Guid TenantId { get; set; }

    public Guid ItemId { get; set; }

    public string? BatchNumber { get; set; }

    public decimal InitialQuantity { get; set; }

    public decimal CurrentQuantity { get; set; }

    public DateTime? ExpiryDate { get; set; }

    public DateTime ReceivedDate { get; set; }

    public bool IsUsed { get; set; } = false;

    public bool IsDeleted { get; set; } = false;

    public Item Item { get; set; } = null!;
}