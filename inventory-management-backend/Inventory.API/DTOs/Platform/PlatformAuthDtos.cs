using System.ComponentModel.DataAnnotations;

namespace Inventory.API.DTOs.Platform;

public class PlatformLoginRequest
{
    [Required, EmailAddress] public string Email { get; set; } = string.Empty;
    [Required] public string Password { get; set; } = string.Empty;
}

public class PlatformLoginResponse
{
    public string Token { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public int ExpiresInSeconds { get; set; }
}