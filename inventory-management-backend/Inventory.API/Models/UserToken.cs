namespace Inventory.API.Models;

public static class TokenPurpose
{
    public const string PasswordReset = "PasswordReset";
    public const string Invite = "Invite";
}

// Only a SHA-256 hash of the emailed token is stored, so a database leak
// doesn't hand out working reset links.
public class UserToken
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid UserId { get; set; }
    public string Purpose { get; set; } = string.Empty;
    public string TokenHash { get; set; } = string.Empty;
    public DateTimeOffset ExpiresAt { get; set; }
    public DateTimeOffset? UsedAt { get; set; }
    public DateTimeOffset CreatedAt { get; set; } = DateTimeOffset.UtcNow;
}