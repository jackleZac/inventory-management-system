
namespace Inventory.API.Models;

public class AuthUser
{
    public Guid Id { get; set; } = Guid.NewGuid();

    public Guid TenantId { get; set; }
    
    public bool IsActive { get; set; } = true;

    public string Username { get; set; } = string.Empty;

    public string NormalizedUsername { get; set; } = string.Empty;

    public string Email { get; set; } = string.Empty;

    public string NormalizedEmail { get; set; } = string.Empty;

    public string PasswordHash { get; set; } = string.Empty;

    public string Role { get; set; } = "User";

    public DateTimeOffset CreatedAt { get; set; } =
        DateTimeOffset.UtcNow;

    public bool IsInvitePending { get; set; }
}
