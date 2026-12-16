namespace Inventory.API.Models;

public class Order : ITenantEntity
{
    public Guid Id { get; set; }

    public Guid TenantId { get; set; }

    public string CustomerName { get; set; } = string.Empty;

    public Guid MenuId { get; set; }

    public int Quantity { get; set; }

    public string Status { get; set; } = string.Empty;

    public DateTime OrderDate { get; set; }

    public bool IsDeleted { get; set; } = false;

    // Navigation property
    public Menu Menu { get; set; } = null!;
}