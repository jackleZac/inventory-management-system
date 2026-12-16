using Inventory.API.Data;
using Inventory.API.Models;
using Inventory.API.Services;

using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace Inventory.API.Controllers;

[ApiController]
[Route("api/webhooks/stripe")]
[AllowAnonymous] // Authenticated by Stripe's signature instead of a JWT.
public class StripeWebhookController : ControllerBase
{
    private readonly ApplicationDbContext _context;
    private readonly IConfiguration _config;
    private readonly ILogger<StripeWebhookController> _logger;
    private readonly ISubscriptionAccessService _access;
    private readonly HashSet<Guid> _changedTenants = new();

    public StripeWebhookController(
        ApplicationDbContext context,
        IConfiguration config,
        ILogger<StripeWebhookController> logger,
        ISubscriptionAccessService access)
    {
        _context = context;
        _config = config;
        _logger = logger;
        _access = access;
    }

    [HttpPost]
    public async Task<IActionResult> Handle()
    {
        // The signature is computed over the raw body, so read it untouched.
        var json = await new StreamReader(Request.Body).ReadToEndAsync();

        Stripe.Event stripeEvent;
        try
        {
            stripeEvent = Stripe.EventUtility.ConstructEvent(
                json,
                Request.Headers["Stripe-Signature"],
                _config["Stripe:WebhookSecret"],
                throwOnApiVersionMismatch: false);
        }
        catch (Stripe.StripeException ex)
        {
            _logger.LogWarning(ex, "Rejected a webhook with an invalid signature.");
            return BadRequest();
        }

        // Already handled? Stripe retries, so acknowledge without doing the work twice.
        if (await _context.ProcessedStripeEvents.AnyAsync(e => e.Id == stripeEvent.Id))
            return Ok();

        switch (stripeEvent.Type)
        {
            case "checkout.session.completed":
                if (stripeEvent.Data.Object is Stripe.Checkout.Session completed)
                    await OnCheckoutCompleted(completed);
                break;

            case "checkout.session.expired":
                if (stripeEvent.Data.Object is Stripe.Checkout.Session expired)
                    await OnCheckoutExpired(expired);
                break;

            case "customer.subscription.created":
            case "customer.subscription.updated":
            case "customer.subscription.deleted":
                if (stripeEvent.Data.Object is Stripe.Subscription sub)
                    await SyncSubscription(sub);
                break;
        }

        // The event record is saved in the same transaction as its effects.
        _context.ProcessedStripeEvents.Add(new ProcessedStripeEvent
        {
            Id = stripeEvent.Id,
            Type = stripeEvent.Type
        });

        try
        {
            await _context.SaveChangesAsync();
        }
        catch (DbUpdateException ex)
        {
            _context.ChangeTracker.Clear();

            // A concurrent delivery of the same event won the race.
            if (await _context.ProcessedStripeEvents.AnyAsync(e => e.Id == stripeEvent.Id))
                return Ok();

            _logger.LogError(ex, "Failed to process Stripe event {EventId}.", stripeEvent.Id);
            return StatusCode(StatusCodes.Status500InternalServerError); // Stripe will retry.
        }

        // Only now is the new state in the database, so it is safe to drop the cached copy.
        foreach (var id in _changedTenants) _access.Invalidate(id);

        return Ok();
    }

    private async Task OnCheckoutCompleted(Stripe.Checkout.Session session)
    {
        if (!Guid.TryParse(session.ClientReferenceId, out var tenantId)) return;

        var tenant = await _context.Tenants.FirstOrDefaultAsync(t => t.Id == tenantId);
        var sub = await _context.Subscriptions.FirstOrDefaultAsync(s => s.TenantId == tenantId);
        if (tenant == null || sub == null) return;

        _changedTenants.Add(tenantId);

        sub.StripeCustomerId = session.CustomerId;
        sub.StripeSubscriptionId = session.SubscriptionId;

        if (tenant.Status == TenantStatus.PendingPayment)
            tenant.Status = TenantStatus.Active;
    }

    // Only removes tenants that never paid.
    private async Task OnCheckoutExpired(Stripe.Checkout.Session session)
    {
        if (!Guid.TryParse(session.ClientReferenceId, out var tenantId)) return;

        var tenant = await _context.Tenants.FirstOrDefaultAsync(t => t.Id == tenantId);
        if (tenant is not { Status: TenantStatus.PendingPayment }) return;

        _context.AuthUsers.RemoveRange(_context.AuthUsers.Where(u => u.TenantId == tenantId));
        _context.Subscriptions.RemoveRange(_context.Subscriptions.Where(s => s.TenantId == tenantId));
        _context.Tenants.Remove(tenant);
    }

    // Stripe is the source of truth for status, trial end and period end.
    private async Task SyncSubscription(Stripe.Subscription stripeSub)
    {
        if (stripeSub.Metadata == null ||
            !stripeSub.Metadata.TryGetValue("tenant_id", out var tid) ||
            !Guid.TryParse(tid, out var tenantId))
            return;

        var sub = await _context.Subscriptions.FirstOrDefaultAsync(s => s.TenantId == tenantId);
        if (sub == null) return;

        _changedTenants.Add(tenantId);

        sub.StripeSubscriptionId = stripeSub.Id;
        sub.StripeCustomerId = stripeSub.CustomerId;

        var mapped = MapStatus(stripeSub.Status);
        if (mapped != null) sub.Status = mapped.Value;

        sub.TrialEndsAt = stripeSub.TrialEnd == null ? null : ToUtc(stripeSub.TrialEnd.Value);

        // Billing periods live on the subscription items in current API versions.
        var items = stripeSub.Items?.Data;
        if (items is { Count: > 0 })
        {
            var end = items.Max(i => (DateTime?)i.CurrentPeriodEnd);
            if (end != null) sub.CurrentPeriodEnd = ToUtc(end.Value);
        }

        // If owner changed the plan, update the plan ID. This is not a common case, but it can happen if the owner upgrades/downgrades in Stripe directly.
        var priceId = stripeSub.Items?.Data?.FirstOrDefault()?.Price?.Id;
        if (priceId != null)
        {
            var plan = await _context.Plans.FirstOrDefaultAsync(p => p.StripePriceId == priceId);
            if (plan != null) sub.PlanId = plan.Id;
        }

        // Events can arrive out of order, so a trialing/active subscription also activates the tenant.
        if (mapped is SubscriptionStatus.Trialing or SubscriptionStatus.Active)
        {
            var tenant = await _context.Tenants.FirstOrDefaultAsync(t => t.Id == tenantId);
            if (tenant is { Status: TenantStatus.PendingPayment })
                tenant.Status = TenantStatus.Active;
        }
    }

    private static SubscriptionStatus? MapStatus(string status) => status switch
    {
        "trialing" => SubscriptionStatus.Trialing,
        "active" => SubscriptionStatus.Active,
        "past_due" or "unpaid" or "paused" => SubscriptionStatus.PastDue,
        "canceled" or "incomplete_expired" => SubscriptionStatus.Cancelled,
        _ => null // "incomplete": leave unchanged
    };

    private static DateTimeOffset ToUtc(DateTime value) =>
        new(DateTime.SpecifyKind(value, DateTimeKind.Utc));
}