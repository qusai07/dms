using System.ComponentModel.DataAnnotations;

namespace DMS.API.DTOs;

/// <summary>
/// Request for searching files and folders.
/// </summary>
public class SearchRequest
{
    /// <summary>
    /// Search query string (required).
    /// </summary>
    [Required(ErrorMessage = "Search query is required")]
    [MinLength(2, ErrorMessage = "Search query must be at least 2 characters")]
    [MaxLength(200, ErrorMessage = "Search query cannot exceed 200 characters")]
    public string Q { get; set; } = string.Empty;

    /// <summary>
    /// Optional folder ID to limit search scope.
    /// </summary>
    public Guid? FolderId { get; set; }

    /// <summary>
    /// Optional file type filter (pdf, document, spreadsheet, image, etc.).
    /// </summary>
    [MaxLength(50)]
    public string? Type { get; set; }

    /// <summary>
    /// Filter results from this date.
    /// </summary>
    public DateTime? DateFrom { get; set; }

    /// <summary>
    /// Filter results up to this date.
    /// </summary>
    public DateTime? DateTo { get; set; }

    /// <summary>
    /// Page number for pagination.
    /// </summary>
    [Range(1, int.MaxValue, ErrorMessage = "Page must be greater than 0")]
    public int Page { get; set; } = 1;

    /// <summary>
    /// Number of results per page.
    /// </summary>
    [Range(1, 100, ErrorMessage = "PerPage must be between 1 and 100")]
    public int PerPage { get; set; } = 20;
}

/// <summary>
/// Individual search result item.
/// </summary>
public class SearchResultDto
{
    /// <summary>
    /// Unique identifier.
    /// </summary>
    public Guid Id { get; set; }

    /// <summary>
    /// Name of the file or folder.
    /// </summary>
    public string Name { get; set; } = string.Empty;

    /// <summary>
    /// Type: "file" or "folder".
    /// </summary>
    public string ResultType { get; set; } = string.Empty;

    /// <summary>
    /// File type (pdf, document, etc.) - only for files.
    /// </summary>
    public string? FileType { get; set; }

    /// <summary>
    /// MIME type - only for files.
    /// </summary>
    public string? MimeType { get; set; }

    /// <summary>
    /// File size in bytes - only for files.
    /// </summary>
    public long? FileSize { get; set; }

    /// <summary>
    /// Parent folder ID.
    /// </summary>
    public Guid? FolderId { get; set; }

    /// <summary>
    /// Folder breadcrumb path for navigation.
    /// </summary>
    public List<BreadcrumbItem> Breadcrumb { get; set; } = new();

    /// <summary>
    /// Owner information.
    /// </summary>
    public string? OwnerName { get; set; }

    /// <summary>
    /// Search relevance score (higher is more relevant).
    /// </summary>
    public float RelevanceScore { get; set; }

    /// <summary>
    /// Highlighted snippet showing search term matches.
    /// </summary>
    public string? Highlight { get; set; }

    /// <summary>
    /// Creation timestamp.
    /// </summary>
    public DateTime CreatedAt { get; set; }

    /// <summary>
    /// Last update timestamp.
    /// </summary>
    public DateTime UpdatedAt { get; set; }
}

/// <summary>
/// Paginated search response.
/// </summary>
public class SearchResponse
{
    /// <summary>
    /// Search results.
    /// </summary>
    public List<SearchResultDto> Results { get; set; } = new();

    /// <summary>
    /// Search query that was executed.
    /// </summary>
    public string Query { get; set; } = string.Empty;

    /// <summary>
    /// Total number of matching results.
    /// </summary>
    public int TotalCount { get; set; }

    /// <summary>
    /// Current page number.
    /// </summary>
    public int Page { get; set; }

    /// <summary>
    /// Results per page.
    /// </summary>
    public int PerPage { get; set; }

    /// <summary>
    /// Total number of pages.
    /// </summary>
    public int TotalPages => PerPage > 0 ? (int)Math.Ceiling(TotalCount / (double)PerPage) : 0;

    /// <summary>
    /// Time taken to execute search in milliseconds.
    /// </summary>
    public long SearchTimeMs { get; set; }
}
