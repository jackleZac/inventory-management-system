using MailKit;
using MailKit.Net.Smtp;
using MailKit.Security;
using MimeKit;

using System.Threading.Channels;

namespace Inventory.API.Services;

public record EmailMessage(string To, string Subject, string Body);

public interface IEmailSender
{
    void Enqueue(EmailMessage message);
}

// Requests only enqueue (instant). A background service does the slow SMTP work,
// so response time doesn't reveal whether an address exists.
public sealed class EmailQueue : IEmailSender
{
    private readonly Channel<EmailMessage> _channel =
        Channel.CreateBounded<EmailMessage>(new BoundedChannelOptions(200)
        {
            FullMode = BoundedChannelFullMode.DropWrite
        });

    public void Enqueue(EmailMessage message) => _channel.Writer.TryWrite(message);

    public ChannelReader<EmailMessage> Reader => _channel.Reader;
}

public sealed class EmailDispatcher : BackgroundService
{
    private readonly EmailQueue _queue;
    private readonly IConfiguration _config;
    private readonly ILogger<EmailDispatcher> _logger;

    public EmailDispatcher(EmailQueue queue, IConfiguration config, ILogger<EmailDispatcher> logger)
    {
        _queue = queue;
        _config = config;
        _logger = logger;
    }

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        await foreach (var message in _queue.Reader.ReadAllAsync(stoppingToken))
        {
            try
            {
                await SendAsync(message, stoppingToken);
            }
            catch (Exception ex) when (ex is not OperationCanceledException)
            {
                _logger.LogError(ex, "Failed to send an email to {To}.", message.To);
            }
        }
    }

    private async Task SendAsync(EmailMessage m, CancellationToken ct)
    {
        var host = _config["Email:Host"];

        // Development fallback: no SMTP configured, so print the email (including its link).
        if (string.IsNullOrWhiteSpace(host))
        {
            _logger.LogWarning("Email is not configured. To: {To} | {Subject}\n{Body}", m.To, m.Subject, m.Body);
            return;
        }

        var message = new MimeMessage();
        message.From.Add(new MailboxAddress(
            _config["Email:FromName"] ?? "Stockwise",
            _config["Email:FromAddress"] ?? "no-reply@example.com"));
        message.To.Add(MailboxAddress.Parse(m.To));
        message.Subject = m.Subject;
        message.Body = new TextPart("plain") { Text = m.Body };

        using var client = new SmtpClient();
        await client.ConnectAsync(host, _config.GetValue("Email:Port", 587), SecureSocketOptions.Auto, ct);

        var user = _config["Email:User"];
        if (!string.IsNullOrEmpty(user))
            await client.AuthenticateAsync(user, _config["Email:Password"], ct);

        await client.SendAsync(message, ct);
        await client.DisconnectAsync(true, ct);
    }
}