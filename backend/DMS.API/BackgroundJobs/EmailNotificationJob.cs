using MailKit.Net.Smtp;
using MailKit.Security;
using MimeKit;

namespace DMS.API.BackgroundJobs;

/// <summary>
/// Configuration options for email notifications.
/// </summary>
public class EmailOptions
{
    public string SmtpHost { get; set; } = "smtp.gmail.com";
    public int SmtpPort { get; set; } = 587;
    public string SmtpUsername { get; set; } = string.Empty;
    public string SmtpPassword { get; set; } = string.Empty;
    public string FromEmail { get; set; } = "noreply@dms.local";
    public string FromName { get; set; } = "DMS Notifications";
    public bool EnableSsl { get; set; } = true;
}

/// <summary>
/// Email notification types.
/// </summary>
public enum NotificationType
{
    ShareLinkCreated,
    FileShared,
    FolderShared,
    CommentAdded,
    VersionRestored
}

/// <summary>
/// Email notification request.
/// </summary>
public class EmailNotificationRequest
{
    public string RecipientEmail { get; set; } = string.Empty;
    public string RecipientName { get; set; } = string.Empty;
    public NotificationType Type { get; set; }
    public string Subject { get; set; } = string.Empty;
    public Dictionary<string, string> TemplateData { get; set; } = new();
}

/// <summary>
/// Interface for email notification job.
/// </summary>
public interface IEmailNotificationJob
{
    Task SendNotificationAsync(EmailNotificationRequest request);
    Task SendShareLinkNotificationAsync(
        string recipientEmail,
        string recipientName,
        string senderName,
        string resourceName,
        string resourceType,
        string shareLink,
        DateTime? expiresAt);
}

/// <summary>
/// Background job for sending email notifications.
/// Uses MailKit for SMTP communication.
/// </summary>
public class EmailNotificationJob : IEmailNotificationJob
{
    private readonly EmailOptions _options;
    private readonly ILogger<EmailNotificationJob> _logger;

    public EmailNotificationJob(
        IConfiguration configuration,
        ILogger<EmailNotificationJob> logger)
    {
        _logger = logger;
        _options = new EmailOptions();
        configuration.GetSection("Email").Bind(_options);
    }

    /// <summary>
    /// Sends a notification email based on the request type.
    /// </summary>
    public async Task SendNotificationAsync(EmailNotificationRequest request)
    {
        _logger.LogInformation("Sending {Type} notification to {Email}",
            request.Type, request.RecipientEmail);

        try
        {
            var htmlBody = GenerateEmailHtml(request.Type, request.TemplateData);

            await SendEmailAsync(
                request.RecipientEmail,
                request.RecipientName,
                request.Subject,
                htmlBody);

            _logger.LogInformation("Notification sent successfully to {Email}", request.RecipientEmail);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Failed to send notification to {Email}", request.RecipientEmail);
            throw;
        }
    }

    /// <summary>
    /// Sends a share link notification email.
    /// </summary>
    public async Task SendShareLinkNotificationAsync(
        string recipientEmail,
        string recipientName,
        string senderName,
        string resourceName,
        string resourceType,
        string shareLink,
        DateTime? expiresAt)
    {
        var templateData = new Dictionary<string, string>
        {
            { "RecipientName", recipientName },
            { "SenderName", senderName },
            { "ResourceName", resourceName },
            { "ResourceType", resourceType },
            { "ShareLink", shareLink },
            { "ExpiresAt", expiresAt?.ToString("MMMM dd, yyyy 'at' h:mm tt") ?? "Never" }
        };

        var request = new EmailNotificationRequest
        {
            RecipientEmail = recipientEmail,
            RecipientName = recipientName,
            Type = NotificationType.ShareLinkCreated,
            Subject = $"{senderName} shared a {resourceType} with you",
            TemplateData = templateData
        };

        await SendNotificationAsync(request);
    }

    private async Task SendEmailAsync(
        string toEmail,
        string toName,
        string subject,
        string htmlBody)
    {
        if (string.IsNullOrEmpty(_options.SmtpUsername) || string.IsNullOrEmpty(_options.SmtpPassword))
        {
            _logger.LogWarning("SMTP credentials not configured, skipping email send");
            return;
        }

        var message = new MimeMessage();
        message.From.Add(new MailboxAddress(_options.FromName, _options.FromEmail));
        message.To.Add(new MailboxAddress(toName, toEmail));
        message.Subject = subject;

        var bodyBuilder = new BodyBuilder
        {
            HtmlBody = htmlBody
        };
        message.Body = bodyBuilder.ToMessageBody();

        using var client = new SmtpClient();

        try
        {
            await client.ConnectAsync(
                _options.SmtpHost,
                _options.SmtpPort,
                _options.EnableSsl ? SecureSocketOptions.StartTls : SecureSocketOptions.None);

            await client.AuthenticateAsync(_options.SmtpUsername, _options.SmtpPassword);
            await client.SendAsync(message);
            await client.DisconnectAsync(true);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "SMTP send failed for {Email}", toEmail);
            throw;
        }
    }

    private string GenerateEmailHtml(NotificationType type, Dictionary<string, string> data)
    {
        return type switch
        {
            NotificationType.ShareLinkCreated => GenerateShareLinkHtml(data),
            NotificationType.FileShared => GenerateFileSharedHtml(data),
            NotificationType.FolderShared => GenerateFolderSharedHtml(data),
            NotificationType.CommentAdded => GenerateCommentHtml(data),
            NotificationType.VersionRestored => GenerateVersionRestoredHtml(data),
            _ => GenerateGenericHtml(data)
        };
    }

    private string GenerateShareLinkHtml(Dictionary<string, string> data)
    {
        return $@"
<!DOCTYPE html>
<html>
<head>
    <meta charset=""utf-8"">
    <meta name=""viewport"" content=""width=device-width, initial-scale=1.0"">
    <title>Shared with you</title>
    <style>
        body {{ font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, sans-serif; margin: 0; padding: 0; background-color: #f5f5f5; }}
        .container {{ max-width: 600px; margin: 0 auto; padding: 20px; }}
        .card {{ background: white; border-radius: 8px; padding: 32px; box-shadow: 0 2px 4px rgba(0,0,0,0.1); }}
        .header {{ text-align: center; margin-bottom: 24px; }}
        .logo {{ font-size: 24px; font-weight: bold; color: #2563eb; }}
        .content {{ color: #374151; line-height: 1.6; }}
        .highlight {{ background: #eff6ff; border-radius: 8px; padding: 16px; margin: 20px 0; }}
        .resource-name {{ font-size: 18px; font-weight: 600; color: #1e40af; }}
        .btn {{ display: inline-block; background: #2563eb; color: white; padding: 12px 24px; border-radius: 6px; text-decoration: none; font-weight: 500; margin-top: 16px; }}
        .btn:hover {{ background: #1d4ed8; }}
        .footer {{ margin-top: 32px; text-align: center; color: #6b7280; font-size: 14px; }}
        .expires {{ color: #9ca3af; font-size: 14px; margin-top: 12px; }}
    </style>
</head>
<body>
    <div class=""container"">
        <div class=""card"">
            <div class=""header"">
                <div class=""logo"">DMS</div>
            </div>
            <div class=""content"">
                <p>Hi {data.GetValueOrDefault("RecipientName", "there")},</p>
                <p><strong>{data.GetValueOrDefault("SenderName", "Someone")}</strong> has shared a {data.GetValueOrDefault("ResourceType", "file")} with you:</p>

                <div class=""highlight"">
                    <div class=""resource-name"">{data.GetValueOrDefault("ResourceName", "Untitled")}</div>
                </div>

                <p>Click the button below to access the shared content:</p>

                <a href=""{data.GetValueOrDefault("ShareLink", "#")}"" class=""btn"">View {data.GetValueOrDefault("ResourceType", "File")}</a>

                <p class=""expires"">Link expires: {data.GetValueOrDefault("ExpiresAt", "Never")}</p>
            </div>
            <div class=""footer"">
                <p>This email was sent by the Document Management System.</p>
                <p>If you didn't expect this email, you can safely ignore it.</p>
            </div>
        </div>
    </div>
</body>
</html>";
    }

    private string GenerateFileSharedHtml(Dictionary<string, string> data) => GenerateShareLinkHtml(data);
    private string GenerateFolderSharedHtml(Dictionary<string, string> data) => GenerateShareLinkHtml(data);

    private string GenerateCommentHtml(Dictionary<string, string> data)
    {
        return $@"
<!DOCTYPE html>
<html>
<head>
    <meta charset=""utf-8"">
    <style>
        body {{ font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; margin: 0; padding: 20px; background: #f5f5f5; }}
        .card {{ background: white; border-radius: 8px; padding: 24px; max-width: 600px; margin: 0 auto; }}
    </style>
</head>
<body>
    <div class=""card"">
        <h2>New Comment</h2>
        <p><strong>{data.GetValueOrDefault("CommenterName", "Someone")}</strong> commented on <strong>{data.GetValueOrDefault("FileName", "a file")}</strong>:</p>
        <blockquote style=""border-left: 3px solid #2563eb; padding-left: 12px; color: #4b5563;"">{data.GetValueOrDefault("Comment", "")}</blockquote>
    </div>
</body>
</html>";
    }

    private string GenerateVersionRestoredHtml(Dictionary<string, string> data)
    {
        return $@"
<!DOCTYPE html>
<html>
<head>
    <meta charset=""utf-8"">
    <style>
        body {{ font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; margin: 0; padding: 20px; background: #f5f5f5; }}
        .card {{ background: white; border-radius: 8px; padding: 24px; max-width: 600px; margin: 0 auto; }}
    </style>
</head>
<body>
    <div class=""card"">
        <h2>Version Restored</h2>
        <p>Version {data.GetValueOrDefault("VersionNumber", "N/A")} of <strong>{data.GetValueOrDefault("FileName", "a file")}</strong> has been restored by <strong>{data.GetValueOrDefault("RestoredBy", "someone")}</strong>.</p>
    </div>
</body>
</html>";
    }

    private string GenerateGenericHtml(Dictionary<string, string> data)
    {
        return $@"
<!DOCTYPE html>
<html>
<head><meta charset=""utf-8""></head>
<body style=""font-family: sans-serif; padding: 20px;"">
    <h2>Notification</h2>
    <p>{data.GetValueOrDefault("Message", "You have a new notification.")}</p>
</body>
</html>";
    }
}
