namespace Inventory.API.Models;

public class Menu : ITenantEntity
{
    public Guid Id { get; set; }

    public Guid TenantId { get; set; }

    public string ImageKey { get; set; } = string.Empty;

    public string Name { get; set; } = string.Empty;

    public Guid? ItemId { get; set; }

    public double? Rating { get; set; }

    public string? Description { get; set; }

    public string Category { get; set; } = string.Empty;

    public decimal Price { get; set; }

    public bool IsDeleted { get; set; } = false;

    // Navigation properties
    public Item? Item { get; set; }

    public ICollection<Order> Orders { get; set; } = new List<Order>();
}