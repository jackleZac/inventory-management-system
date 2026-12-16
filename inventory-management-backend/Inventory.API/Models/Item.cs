namespace Inventory.API.Models;

public class Item : ITenantEntity
{
    public Guid Id { get; set; }

    public Guid TenantId { get; set; }

    public string Name { get; set; } = string.Empty;

    public Guid SupplierId { get; set; }

    public string Unit { get; set; } = string.Empty;

    public bool IsPerishable { get; set; }

    public int? Threshold { get; set; }

    public bool IsDeleted { get; set; } = false;

    // Navigation properties
    public Supplier Supplier { get; set; } = null!;

    public ICollection<Menu> Menus { get; set; } = new List<Menu>();

    public ICollection<Batch> Batches { get; set; } = new List<Batch>();
}