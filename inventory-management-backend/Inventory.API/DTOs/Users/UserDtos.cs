using System.ComponentModel.DataAnnotations;

namespace Inventory.API.DTOs.Users;

public class CreateUserRequest
{
    [Required, StringLength(50, MinimumLength = 3)] public string Username { get; set; } = string.Empty;
    [Required, EmailAddress, StringLength(254)] public string Email { get; set; } = string.Empty;
    [Required] public string Role { get; set; } = string.Empty;
}

public class UpdateRoleRequest
{
    [Required] public string Role { get; set; } = string.Empty;
}

public class SetActiveRequest
{
    public bool IsActive { get; set; }
}