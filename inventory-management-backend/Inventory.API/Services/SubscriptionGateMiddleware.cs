namespace Inventory.API.Services;

public class SubscriptionGateMiddleware
{
    // Always reachable, so a blocked owner can still log in, reset a password and fix billing.
    private static readonly string[] Exempt = { "/api/auth", "/api/billing" };

    private readonly RequestDelegate _next;

    public SubscriptionGateMiddleware(RequestDelegate next) => _next = next;

    public async Task InvokeAsync(HttpContext ctx, ISubscriptionAccessService access)
    {
        // Only logged-in tenant users have a tenant_id claim. Platform admins and
        // anonymous requests (signup, webhooks) pass straight through.
        if (ctx.User.Identity?.IsAuthenticated == true &&
            Guid.TryParse(ctx.User.FindFirst("tenant_id")?.Value, out var tenantId) &&
            ctx.Request.Path.StartsWithSegments("/api") &&
            !Exempt.Any(p => ctx.Request.Path.StartsWithSegments(p)))
        {
            var state = await access.GetAsync(tenantId, ctx.RequestAborted);

            var isRead = HttpMethods.IsGet(ctx.Request.Method) ||
                         HttpMethods.IsHead(ctx.Request.Method) ||
                         HttpMethods.IsOptions(ctx.Request.Method);

            if (state.Access == SubscriptionAccess.Blocked)
            {
                ctx.Response.StatusCode = StatusCodes.Status402PaymentRequired;
                await ctx.Response.WriteAsJsonAsync(new
                {
                    code = "subscription_inactive",
                    message = "Your subscription is not active."
                });
                return;
            }

            if (state.Access == SubscriptionAccess.ReadOnly && !isRead)
            {
                ctx.Response.StatusCode = StatusCodes.Status402PaymentRequired;
                await ctx.Response.WriteAsJsonAsync(new
                {
                    code = "subscription_read_only",
                    message = "Your account is read-only until billing is resolved."
                });
                return;
            }
        }

        await _next(ctx);
    }
}