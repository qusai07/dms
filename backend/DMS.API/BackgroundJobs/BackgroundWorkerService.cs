using Hangfire;
using Hangfire.PostgreSql;
using Hangfire.Dashboard;

namespace DMS.API.BackgroundJobs;

/// <summary>
/// Service for managing and scheduling background jobs.
/// Provides methods to enqueue jobs and configure recurring jobs.
/// </summary>
public interface IBackgroundWorkerService
{
    /// <summary>
    /// Enqueues a thumbnail generation job for a specific file.
    /// </summary>
    void EnqueueThumbnailGeneration(Guid fileId);

    /// <summary>
    /// Enqueues an email notification job.
    /// </summary>
    void EnqueueEmailNotification(EmailNotificationRequest request);

    /// <summary>
    /// Enqueues a share link notification email.
    /// </summary>
    void EnqueueShareLinkNotification(
        string recipientEmail,
        string recipientName,
        string senderName,
        string resourceName,
        string resourceType,
        string shareLink,
        DateTime? expiresAt);

    /// <summary>
    /// Configures all recurring background jobs.
    /// Should be called during application startup.
    /// </summary>
    void ConfigureRecurringJobs();
}

/// <summary>
/// Implementation of background worker service using Hangfire.
/// </summary>
public class BackgroundWorkerService : IBackgroundWorkerService
{
    private readonly IBackgroundJobClient _backgroundJobs;
    private readonly IRecurringJobManager _recurringJobs;
    private readonly ILogger<BackgroundWorkerService> _logger;

    public BackgroundWorkerService(
        IBackgroundJobClient backgroundJobs,
        IRecurringJobManager recurringJobs,
        ILogger<BackgroundWorkerService> logger)
    {
        _backgroundJobs = backgroundJobs;
        _recurringJobs = recurringJobs;
        _logger = logger;
    }

    /// <inheritdoc />
    public void EnqueueThumbnailGeneration(Guid fileId)
    {
        _logger.LogInformation("Enqueueing thumbnail generation for file: {FileId}", fileId);
        _backgroundJobs.Enqueue<IThumbnailGenerationJob>(job => job.GenerateThumbnailAsync(fileId));
    }

    /// <inheritdoc />
    public void EnqueueEmailNotification(EmailNotificationRequest request)
    {
        _logger.LogInformation("Enqueueing email notification: {Type} to {Email}",
            request.Type, request.RecipientEmail);
        _backgroundJobs.Enqueue<IEmailNotificationJob>(job => job.SendNotificationAsync(request));
    }

    /// <inheritdoc />
    public void EnqueueShareLinkNotification(
        string recipientEmail,
        string recipientName,
        string senderName,
        string resourceName,
        string resourceType,
        string shareLink,
        DateTime? expiresAt)
    {
        _logger.LogInformation("Enqueueing share link notification to {Email}", recipientEmail);
        _backgroundJobs.Enqueue<IEmailNotificationJob>(job =>
            job.SendShareLinkNotificationAsync(
                recipientEmail,
                recipientName,
                senderName,
                resourceName,
                resourceType,
                shareLink,
                expiresAt));
    }

    /// <inheritdoc />
    public void ConfigureRecurringJobs()
    {
        _logger.LogInformation("Configuring recurring background jobs");

        // File version archival - runs daily at 2 AM
        _recurringJobs.AddOrUpdate<IFileVersionArchivalJob>(
            "file-version-archival",
            job => job.ArchiveOldVersionsAsync(),
            "0 2 * * *", // Cron: 2 AM every day
            new RecurringJobOptions
            {
                TimeZone = TimeZoneInfo.Utc
            });

        // Pending thumbnails batch processing - runs every hour
        _recurringJobs.AddOrUpdate<IThumbnailGenerationJob>(
            "pending-thumbnails",
            job => job.GeneratePendingThumbnailsAsync(),
            "0 * * * *", // Cron: Every hour
            new RecurringJobOptions
            {
                TimeZone = TimeZoneInfo.Utc
            });

        _logger.LogInformation("Recurring jobs configured successfully");
    }
}

/// <summary>
/// Extension methods for configuring background workers.
/// </summary>
public static class BackgroundWorkerExtensions
{
    /// <summary>
    /// Adds background worker services to the DI container.
    /// </summary>
    public static IServiceCollection AddBackgroundWorkers(this IServiceCollection services, IConfiguration configuration)
    {
        // Add Hangfire services
        var connectionString = configuration.GetConnectionString("DefaultConnection")
            ?? throw new InvalidOperationException("Connection string 'DefaultConnection' not found.");

        services.AddHangfire(config => config
            .SetDataCompatibilityLevel(CompatibilityLevel.Version_180)
            .UseSimpleAssemblyNameTypeSerializer()
            .UseRecommendedSerializerSettings()
            .UsePostgreSqlStorage(options => options.UseNpgsqlConnection(connectionString)));

        // Add Hangfire server
        services.AddHangfireServer(options =>
        {
            options.WorkerCount = Environment.ProcessorCount * 2;
            options.Queues = new[] { "default", "thumbnails", "emails", "archival" };
        });

        // Register job services
        services.AddScoped<IThumbnailGenerationJob, ThumbnailGenerationJob>();
        services.AddScoped<IFileVersionArchivalJob, FileVersionArchivalJob>();
        services.AddScoped<IEmailNotificationJob, EmailNotificationJob>();
        services.AddScoped<IBackgroundWorkerService, BackgroundWorkerService>();

        return services;
    }

    /// <summary>
    /// Configures background worker middleware and recurring jobs.
    /// </summary>
    public static IApplicationBuilder UseBackgroundWorkers(this IApplicationBuilder app)
    {
        // Configure Hangfire Dashboard (only in development)
        app.UseHangfireDashboard("/hangfire", new DashboardOptions
        {
            Authorization = new[] { new HangfireDashboardAuthorizationFilter() }
        });

        // Configure recurring jobs
        using var scope = app.ApplicationServices.CreateScope();
        var workerService = scope.ServiceProvider.GetRequiredService<IBackgroundWorkerService>();
        workerService.ConfigureRecurringJobs();

        return app;
    }
}

/// <summary>
/// Authorization filter for Hangfire dashboard.
/// In production, this should be properly secured.
/// </summary>
public class HangfireDashboardAuthorizationFilter : Hangfire.Dashboard.IDashboardAuthorizationFilter
{
    public bool Authorize(Hangfire.Dashboard.DashboardContext context)
    {
        // In development, allow all access
        // In production, implement proper authentication
        // Use AspNetCoreHttpContext extension to get HttpContext
        var httpContext = context.GetHttpContext();
        if (httpContext == null) return false;

        return httpContext.Request.Host.Host == "localhost" ||
               httpContext.User?.Identity?.IsAuthenticated == true;
    }
}
