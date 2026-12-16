using System.ComponentModel.DataAnnotations;

namespace Inventory.API.DTOs.Public;

public class SignupRequest
{
    [Required, StringLength(100, MinimumLength = 2)]
    public string BusinessName { get; set; } = string.Empty;

    [Required] public Guid PlanId { get; set; }

    [Required, StringLength(50, MinimumLength = 3)]
    public string OwnerUsername { get; set; } = string.Empty;

    [Required, EmailAddress, StringLength(254)]
    public string OwnerEmail { get; set; } = string.Empty;

    [Required, StringLength(128, MinimumLength = 8)]
    public string OwnerPassword { get; set; } = string.Empty;
}