namespace Inventory.API.Models;

public class ProcessedStripeEvent
{
    public string Id { get; set; } = string.Empty;   // Stripe's evt_... ID
    public string Type { get; set; } = string.Empty;
    public DateTimeOffset ProcessedAt { get; set; } = DateTimeOffset.UtcNow;
}