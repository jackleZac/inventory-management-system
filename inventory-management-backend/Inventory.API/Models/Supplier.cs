namespace Inventory.API.Models;

public class Supplier : ITenantEntity
{
    public Guid Id { get; set; }
    
    public Guid TenantId { get; set; }

    public string Name { get; set; } = string.Empty;

    public string PhoneNumber { get; set; } = string.Empty;

    public string? Email { get; set; }

    public bool IsDeleted { get; set; } = false;

    public ICollection<Item> Items { get; set; } = new List<Item>();
}