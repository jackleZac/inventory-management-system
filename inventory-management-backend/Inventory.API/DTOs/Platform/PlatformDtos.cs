using System.ComponentModel.DataAnnotations;

namespace Inventory.API.DTOs.Platform;

public class CreateTenantRequest
{
    [Required, StringLength(100, MinimumLength = 2)]
    public string Name { get; set; } = string.Empty;

    [Required, StringLength(50, MinimumLength = 3)]
    [RegularExpression("^[a-z0-9]+(-[a-z0-9]+)*$",
        ErrorMessage = "Slug may only contain lowercase letters, numbers and hyphens.")]
    public string Slug { get; set; } = string.Empty;

    [Required] public Guid PlanId { get; set; }

    [Range(0, 90)] public int TrialDays { get; set; }

    [Required, StringLength(50, MinimumLength = 3)]
    public string OwnerUsername { get; set; } = string.Empty;

    [Required, EmailAddress, StringLength(254)]
    public string OwnerEmail { get; set; } = string.Empty;

    [Required, StringLength(100, MinimumLength = 8)]
    public string OwnerPassword { get; set; } = string.Empty;
}

public class SetTenantStatusRequest
{
    [Required] public string Status { get; set; } = string.Empty;
}

public class UpdateSubscriptionRequest
{
    [Required] public Guid PlanId { get; set; }
    [Required] public string Status { get; set; } = string.Empty;
    public DateTimeOffset? TrialEndsAt { get; set; }
    public DateTimeOffset? CurrentPeriodEnd { get; set; }
}

public class PlanRequest
{
    // Only used on create. The code can't be changed afterwards.
    [StringLength(30)] public string? Code { get; set; }

    [Required, StringLength(60, MinimumLength = 2)]
    public string Name { get; set; } = string.Empty;

    [Range(0, 100000)] public decimal MonthlyPrice { get; set; }
    [Range(1, 100000)] public int MaxUsers { get; set; }
    [Range(1, 10000000)] public int MaxItems { get; set; }
    public bool IsActive { get; set; } = true;

    [StringLength(100)] public string? StripePriceId { get; set; }
}