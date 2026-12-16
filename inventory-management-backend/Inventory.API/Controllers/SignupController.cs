using System.Text.RegularExpressions;
using Inventory.API.Data;
using Inventory.API.DTOs.Public;
using Inventory.API.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.EntityFrameworkCore;
using Stripe.Checkout;

namespace Inventory.API.Controllers;

[ApiController]
[AllowAnonymous]
public class SignupController : ControllerBase
{
    private readonly ApplicationDbContext _context;
    private readonly IConfiguration _config;
    private readonly ILogger<SignupController> _logger;

    public SignupController(
        ApplicationDbContext context, IConfiguration config, ILogger<SignupController> logger)
    {
        _context = context;
        _config = config;
        _logger = logger;
    }

    private int TrialDays => _config.GetValue("Billing:TrialDays", 14);

    // Plans a visitor can actually buy: active, and either free or linked to a Stripe price.
    [HttpGet("api/public/plans")]
    public async Task<IActionResult> Plans()
    {
        var trialDays = TrialDays;
        var plans = await _context.Plans.AsNoTracking()
            .Where(p => p.IsActive && (p.MonthlyPrice == 0 || p.StripePriceId != null))
            .OrderBy(p => p.MonthlyPrice)
            .Select(p => new
            {
                p.Id, p.Code, p.Name, p.MonthlyPrice, p.MaxUsers, p.MaxItems,
                TrialDays = p.MonthlyPrice == 0 ? 0 : trialDays
            })
            .ToListAsync();

        return Ok(plans);
    }

    [HttpPost("api/signup")]
    [EnableRateLimiting("signup")]
    public async Task<IActionResult> Signup([FromBody] SignupRequest request)
    {
        var plan = await _context.Plans
            .FirstOrDefaultAsync(p => p.Id == request.PlanId && p.IsActive);

        var isFree = plan != null && plan.MonthlyPrice == 0;
        if (plan == null || (!isFree && string.IsNullOrEmpty(plan.StripePriceId)))
            return BadRequest(new { message = "This plan is not available." });

        var username = request.OwnerUsername.Trim();
        var email = request.OwnerEmail.Trim();
        var nUser = username.ToUpperInvariant();
        var nEmail = email.ToUpperInvariant();

        if (await _context.AuthUsers.AnyAsync(u => u.NormalizedUsername == nUser))
            return Conflict(new { message = "Username is already taken." });
        if (await _context.AuthUsers.AnyAsync(u => u.NormalizedEmail == nEmail))
            return Conflict(new { message = "Email is already registered." });

        var trialDays = isFree ? 0 : TrialDays;
        var now = DateTimeOffset.UtcNow;

        var tenant = new Tenant
        {
            Name = request.BusinessName.Trim(),
            Slug = await GenerateSlugAsync(request.BusinessName),
            Status = isFree ? TenantStatus.Active : TenantStatus.PendingPayment
        };

        var subscription = new Subscription
        {
            TenantId = tenant.Id,
            PlanId = plan.Id,
            Status = isFree ? SubscriptionStatus.Active
                   : trialDays > 0 ? SubscriptionStatus.Trialing : SubscriptionStatus.Active,
            TrialEndsAt = trialDays > 0 ? now.AddDays(trialDays) : null,
            CurrentPeriodEnd = isFree ? now.AddMonths(1) : null
        };

        var owner = new AuthUser
        {
            TenantId = tenant.Id,
            Username = username,
            NormalizedUsername = nUser,
            Email = email,
            NormalizedEmail = nEmail,
            PasswordHash = BCrypt.Net.BCrypt.HashPassword(request.OwnerPassword),
            Role = Roles.Owner
        };

        _context.Tenants.Add(tenant);
        _context.Subscriptions.Add(subscription);
        _context.AuthUsers.Add(owner);

        try { await _context.SaveChangesAsync(); }
        catch (DbUpdateException)
        {
            return Conflict(new { message = "Username or email is already in use." });
        }

        if (isFree) return Ok(new { activated = true });

        var publicUrl = (_config["App:PublicUrl"] ?? "http://localhost:3000").TrimEnd('/');
        var tenantId = tenant.Id.ToString();

        var options = new SessionCreateOptions
        {
            Mode = "subscription",
            LineItems = new List<SessionLineItemOptions>
            {
                new() { Price = plan.StripePriceId, Quantity = 1 }
            },
            ClientReferenceId = tenantId,
            CustomerEmail = email,
            // Card up front: it is saved now and charged when the trial ends.
            PaymentMethodCollection = "always",
            SubscriptionData = new SessionSubscriptionDataOptions
            {
                TrialPeriodDays = trialDays > 0 ? trialDays : (long?)null,
                Metadata = new Dictionary<string, string> { ["tenant_id"] = tenantId }
            },
            Metadata = new Dictionary<string, string> { ["tenant_id"] = tenantId },
            // Unpaid signups are cleaned up when the session expires.
            ExpiresAt = DateTime.UtcNow.AddMinutes(60),
            SuccessUrl = $"{publicUrl}/signup/success?session_id={{CHECKOUT_SESSION_ID}}",
            CancelUrl = $"{publicUrl}/pricing?canceled=1"
        };

        try
        {
            var session = await new SessionService().CreateAsync(options);
            return Ok(new { checkoutUrl = session.Url });
        }
        catch (Stripe.StripeException ex)
        {
            _logger.LogError(ex, "Could not create a Stripe Checkout session.");

            // Don't leave an unpayable tenant behind.
            _context.Remove(owner);
            _context.Remove(subscription);
            _context.Remove(tenant);
            await _context.SaveChangesAsync();

            return StatusCode(StatusCodes.Status502BadGateway,
                new { message = "The payment provider is unavailable. Please try again." });
        }
    }

    [HttpGet("api/signup/status")]
    [EnableRateLimiting("signup-status")]
    public async Task<IActionResult> Status([FromQuery(Name = "session_id")] string? sessionId)
    {
        if (string.IsNullOrWhiteSpace(sessionId) || !sessionId.StartsWith("cs_"))
            return BadRequest();

        Session session;
        try
        {
            session = await new SessionService().GetAsync(sessionId);
        }
        catch (Stripe.StripeException)
        {
            return NotFound();
        }

        if (!Guid.TryParse(session.ClientReferenceId, out var tenantId))
            return NotFound();

        var status = await _context.Tenants.AsNoTracking()
            .Where(t => t.Id == tenantId)
            .Select(t => (TenantStatus?)t.Status)
            .FirstOrDefaultAsync();

        // The tenant is gone if the checkout expired and was cleaned up.
        if (status == null) return NotFound();

        return Ok(new { active = status == TenantStatus.Active });
    }

    private async Task<string> GenerateSlugAsync(string name)
    {
        var baseSlug = Regex.Replace(name.Trim().ToLowerInvariant(), "[^a-z0-9]+", "-").Trim('-');
        if (baseSlug.Length > 40) baseSlug = baseSlug[..40].Trim('-');
        if (baseSlug.Length < 3) baseSlug = "shop";

        var slug = baseSlug;
        while (await _context.Tenants.AnyAsync(t => t.Slug == slug))
            slug = $"{baseSlug}-{Guid.NewGuid().ToString("N")[..4]}";

        return slug;
    }
}