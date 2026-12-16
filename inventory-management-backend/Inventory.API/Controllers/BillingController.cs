using System.Security.Claims;
using Inventory.API.Data;
using Inventory.API.Models;
using Inventory.API.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace Inventory.API.Controllers;

[ApiController]
[Route("api/billing")]
[Authorize(Policy = "TenantUser")]
public class BillingController : ControllerBase
{
    private readonly ApplicationDbContext _context;
    private readonly ITenantProvider _tenant;
    private readonly ISubscriptionAccessService _access;
    private readonly IConfiguration _config;
    private readonly ILogger<BillingController> _logger;

    public BillingController(
        ApplicationDbContext context, ITenantProvider tenant,
        ISubscriptionAccessService access, IConfiguration config,
        ILogger<BillingController> logger)
    {
        _context = context;
        _tenant = tenant;
        _access = access;
        _config = config;
        _logger = logger;
    }

    // Every role can read this, because the app uses it for the banner.
    [HttpGet("status")]
    public async Task<IActionResult> Status()
    {
        var tenantId = _tenant.TenantId;
        var state = await _access.GetAsync(tenantId);

        var userCount = await _context.AuthUsers.CountAsync(u => u.TenantId == tenantId && u.IsActive);
        var itemCount = await _context.Items.CountAsync(i => !i.IsDeleted);

        return Ok(new
        {
            access = state.Access.ToString(),
            status = state.Status?.ToString(),
            plan = state.PlanName,
            state.MaxUsers,
            state.MaxItems,
            userCount,
            itemCount,
            state.TrialEndsAt,
            state.CurrentPeriodEnd,
            canManageBilling = User.FindFirstValue(ClaimTypes.Role) == Roles.Owner
        });
    }

    // Opens Stripe's Customer Portal (update card, view invoices, cancel).
    [Authorize(Policy = "TenantOwner")]
    [HttpPost("portal")]
    public async Task<IActionResult> Portal()
    {
        var tenantId = _tenant.TenantId;

        var customerId = await _context.Subscriptions
            .Where(s => s.TenantId == tenantId)
            .Select(s => s.StripeCustomerId)
            .FirstOrDefaultAsync();

        if (string.IsNullOrEmpty(customerId))
            return Conflict(new { message = "This account isn't billed through Stripe." });

        var returnUrl = (_config["App:InventoryUrl"] ?? "http://localhost:5173").TrimEnd('/');

        try
        {
            var session = await new Stripe.BillingPortal.SessionService().CreateAsync(
                new Stripe.BillingPortal.SessionCreateOptions
                {
                    Customer = customerId,
                    ReturnUrl = returnUrl
                });

            return Ok(new { url = session.Url });
        }
        catch (Stripe.StripeException ex)
        {
            _logger.LogError(ex, "Could not create a billing portal session.");
            return StatusCode(StatusCodes.Status502BadGateway,
                new { message = "Billing is unavailable right now. Please try again." });
        }
    }
}