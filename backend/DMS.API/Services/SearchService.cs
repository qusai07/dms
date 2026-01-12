using System.Diagnostics;
using Microsoft.EntityFrameworkCore;
using DMS.API.Data;
using DMS.API.DTOs;

namespace DMS.API.Services;

/// <summary>
/// Interface for search operations.
/// </summary>
public interface ISearchService
{
    Task<SearchResponse> SearchAsync(SearchRequest request, Guid userId);
}

/// <summary>
/// Search service implementation using PostgreSQL full-text search.
/// </summary>
public class SearchService : ISearchService
{
    private readonly DmsDbContext _context;
    private readonly ILogger<SearchService> _logger;

    public SearchService(DmsDbContext context, ILogger<SearchService> logger)
    {
        _context = context;
        _logger = logger;
    }

    /// <summary>
    /// Searches files and folders using PostgreSQL full-text search.
    /// </summary>
    public async Task<SearchResponse> SearchAsync(SearchRequest request, Guid userId)
    {
        var stopwatch = Stopwatch.StartNew();

        // Sanitize and prepare search query for PostgreSQL tsquery
        var searchTerms = PrepareSearchQuery(request.Q);

        if (string.IsNullOrWhiteSpace(searchTerms))
        {
            return new SearchResponse
            {
                Query = request.Q,
                Results = new List<SearchResultDto>(),
                TotalCount = 0,
                Page = request.Page,
                PerPage = request.PerPage,
                SearchTimeMs = stopwatch.ElapsedMilliseconds
            };
        }

        _logger.LogInformation("Executing search: {Query} -> {Terms}", request.Q, searchTerms);

        // Search files and folders in parallel
        var fileResultsTask = SearchFilesAsync(request, searchTerms);
        var folderResultsTask = SearchFoldersAsync(request, searchTerms);

        await Task.WhenAll(fileResultsTask, folderResultsTask);

        var fileResults = await fileResultsTask;
        var folderResults = await folderResultsTask;

        // Combine and sort by relevance
        var allResults = fileResults.Concat(folderResults)
            .OrderByDescending(r => r.RelevanceScore)
            .ThenByDescending(r => r.UpdatedAt)
            .ToList();

        var totalCount = allResults.Count;

        // Apply pagination
        var paginatedResults = allResults
            .Skip((request.Page - 1) * request.PerPage)
            .Take(request.PerPage)
            .ToList();

        // Build breadcrumbs for results
        await BuildBreadcrumbsAsync(paginatedResults);

        stopwatch.Stop();

        _logger.LogInformation("Search completed: {TotalCount} results in {ElapsedMs}ms",
            totalCount, stopwatch.ElapsedMilliseconds);

        return new SearchResponse
        {
            Query = request.Q,
            Results = paginatedResults,
            TotalCount = totalCount,
            Page = request.Page,
            PerPage = request.PerPage,
            SearchTimeMs = stopwatch.ElapsedMilliseconds
        };
    }

    /// <summary>
    /// Prepares the search query for PostgreSQL tsquery.
    /// Converts user input to a format suitable for full-text search.
    /// </summary>
    private static string PrepareSearchQuery(string query)
    {
        if (string.IsNullOrWhiteSpace(query))
            return string.Empty;

        // Remove special characters that could break tsquery
        var sanitized = query
            .Replace("'", "")
            .Replace("\"", "")
            .Replace("\\", "")
            .Replace(":", "")
            .Replace("&", "")
            .Replace("|", "")
            .Replace("!", "")
            .Replace("(", "")
            .Replace(")", "")
            .Trim();

        if (string.IsNullOrWhiteSpace(sanitized))
            return string.Empty;

        // Split into words and join with OR for broader matches
        // Also add prefix matching (:*) for partial word matches
        var words = sanitized.Split(' ', StringSplitOptions.RemoveEmptyEntries)
            .Where(w => w.Length >= 2)
            .Select(w => $"{w}:*")
            .ToArray();

        return words.Length > 0 ? string.Join(" | ", words) : string.Empty;
    }

    /// <summary>
    /// Searches files using PostgreSQL full-text search on file names.
    /// </summary>
    private async Task<List<SearchResultDto>> SearchFilesAsync(SearchRequest request, string searchTerms)
    {
        // Build the raw SQL query for full-text search
        // Using to_tsvector for the name and plainto_tsquery for the search
        var sql = @"
            SELECT
                f.id,
                f.name,
                f.file_type,
                f.mime_type,
                f.file_size,
                f.folder_id,
                f.created_at,
                f.updated_at,
                u.full_name as owner_name,
                ts_rank(to_tsvector('english', f.name), to_tsquery('english', {0})) as rank
            FROM files f
            LEFT JOIN users u ON f.owner_id = u.id
            WHERE to_tsvector('english', f.name) @@ to_tsquery('english', {0})";

        var parameters = new List<object> { searchTerms };
        var paramIndex = 1;

        // Add folder filter
        if (request.FolderId.HasValue)
        {
            sql += $" AND f.folder_id = {{{paramIndex}}}";
            parameters.Add(request.FolderId.Value);
            paramIndex++;
        }

        // Add type filter
        if (!string.IsNullOrWhiteSpace(request.Type))
        {
            sql += $" AND f.file_type = {{{paramIndex}}}";
            parameters.Add(request.Type);
            paramIndex++;
        }

        // Add date filters
        if (request.DateFrom.HasValue)
        {
            sql += $" AND f.created_at >= {{{paramIndex}}}";
            parameters.Add(request.DateFrom.Value);
            paramIndex++;
        }

        if (request.DateTo.HasValue)
        {
            sql += $" AND f.created_at <= {{{paramIndex}}}";
            parameters.Add(request.DateTo.Value);
            paramIndex++;
        }

        sql += " ORDER BY rank DESC";

        var results = new List<SearchResultDto>();

        try
        {
            using var connection = _context.Database.GetDbConnection();
            await connection.OpenAsync();

            using var command = connection.CreateCommand();
            command.CommandText = FormatSql(sql, parameters);

            using var reader = await command.ExecuteReaderAsync();
            while (await reader.ReadAsync())
            {
                results.Add(new SearchResultDto
                {
                    Id = reader.GetGuid(0),
                    Name = reader.GetString(1),
                    ResultType = "file",
                    FileType = reader.IsDBNull(2) ? null : reader.GetString(2),
                    MimeType = reader.IsDBNull(3) ? null : reader.GetString(3),
                    FileSize = reader.IsDBNull(4) ? null : reader.GetInt64(4),
                    FolderId = reader.IsDBNull(5) ? null : reader.GetGuid(5),
                    CreatedAt = reader.GetDateTime(6),
                    UpdatedAt = reader.GetDateTime(7),
                    OwnerName = reader.IsDBNull(8) ? null : reader.GetString(8),
                    RelevanceScore = reader.GetFloat(9),
                    Highlight = HighlightMatch(reader.GetString(1), request.Q)
                });
            }
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error executing file search");
            // Fall back to LIKE search if full-text search fails
            results = await SearchFilesWithLikeAsync(request);
        }

        return results;
    }

    /// <summary>
    /// Searches folders using PostgreSQL full-text search on folder names.
    /// </summary>
    private async Task<List<SearchResultDto>> SearchFoldersAsync(SearchRequest request, string searchTerms)
    {
        // Skip folder search if type filter is specified (only files have types)
        if (!string.IsNullOrWhiteSpace(request.Type))
            return new List<SearchResultDto>();

        var sql = @"
            SELECT
                f.id,
                f.name,
                f.parent_id,
                f.created_at,
                f.updated_at,
                u.full_name as owner_name,
                ts_rank(to_tsvector('english', f.name), to_tsquery('english', {0})) as rank
            FROM folders f
            LEFT JOIN users u ON f.owner_id = u.id
            WHERE to_tsvector('english', f.name) @@ to_tsquery('english', {0})";

        var parameters = new List<object> { searchTerms };
        var paramIndex = 1;

        // Add folder scope filter (search within a specific folder's descendants)
        if (request.FolderId.HasValue)
        {
            sql += $" AND f.path <@ (SELECT path FROM folders WHERE id = {{{paramIndex}}})";
            parameters.Add(request.FolderId.Value);
            paramIndex++;
        }

        // Add date filters
        if (request.DateFrom.HasValue)
        {
            sql += $" AND f.created_at >= {{{paramIndex}}}";
            parameters.Add(request.DateFrom.Value);
            paramIndex++;
        }

        if (request.DateTo.HasValue)
        {
            sql += $" AND f.created_at <= {{{paramIndex}}}";
            parameters.Add(request.DateTo.Value);
            paramIndex++;
        }

        sql += " ORDER BY rank DESC";

        var results = new List<SearchResultDto>();

        try
        {
            using var connection = _context.Database.GetDbConnection();
            await connection.OpenAsync();

            using var command = connection.CreateCommand();
            command.CommandText = FormatSql(sql, parameters);

            using var reader = await command.ExecuteReaderAsync();
            while (await reader.ReadAsync())
            {
                results.Add(new SearchResultDto
                {
                    Id = reader.GetGuid(0),
                    Name = reader.GetString(1),
                    ResultType = "folder",
                    FolderId = reader.IsDBNull(2) ? null : reader.GetGuid(2),
                    CreatedAt = reader.GetDateTime(3),
                    UpdatedAt = reader.GetDateTime(4),
                    OwnerName = reader.IsDBNull(5) ? null : reader.GetString(5),
                    RelevanceScore = reader.GetFloat(6),
                    Highlight = HighlightMatch(reader.GetString(1), request.Q)
                });
            }
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error executing folder search");
            // Fall back to LIKE search if full-text search fails
            results = await SearchFoldersWithLikeAsync(request);
        }

        return results;
    }

    /// <summary>
    /// Fallback file search using LIKE when full-text search fails.
    /// </summary>
    private async Task<List<SearchResultDto>> SearchFilesWithLikeAsync(SearchRequest request)
    {
        var query = _context.Files
            .Include(f => f.Owner)
            .Where(f => EF.Functions.ILike(f.Name, $"%{request.Q}%"));

        if (request.FolderId.HasValue)
            query = query.Where(f => f.FolderId == request.FolderId.Value);

        if (!string.IsNullOrWhiteSpace(request.Type))
            query = query.Where(f => f.FileType == request.Type);

        if (request.DateFrom.HasValue)
            query = query.Where(f => f.CreatedAt >= request.DateFrom.Value);

        if (request.DateTo.HasValue)
            query = query.Where(f => f.CreatedAt <= request.DateTo.Value);

        var files = await query.ToListAsync();

        return files.Select(f => new SearchResultDto
        {
            Id = f.Id,
            Name = f.Name,
            ResultType = "file",
            FileType = f.FileType,
            MimeType = f.MimeType,
            FileSize = f.FileSize,
            FolderId = f.FolderId,
            CreatedAt = f.CreatedAt,
            UpdatedAt = f.UpdatedAt,
            OwnerName = f.Owner?.FullName,
            RelevanceScore = CalculateLikeRelevance(f.Name, request.Q),
            Highlight = HighlightMatch(f.Name, request.Q)
        }).ToList();
    }

    /// <summary>
    /// Fallback folder search using LIKE when full-text search fails.
    /// </summary>
    private async Task<List<SearchResultDto>> SearchFoldersWithLikeAsync(SearchRequest request)
    {
        if (!string.IsNullOrWhiteSpace(request.Type))
            return new List<SearchResultDto>();

        var query = _context.Folders
            .Include(f => f.Owner)
            .Where(f => EF.Functions.ILike(f.Name, $"%{request.Q}%"));

        if (request.DateFrom.HasValue)
            query = query.Where(f => f.CreatedAt >= request.DateFrom.Value);

        if (request.DateTo.HasValue)
            query = query.Where(f => f.CreatedAt <= request.DateTo.Value);

        var folders = await query.ToListAsync();

        return folders.Select(f => new SearchResultDto
        {
            Id = f.Id,
            Name = f.Name,
            ResultType = "folder",
            FolderId = f.ParentId,
            CreatedAt = f.CreatedAt,
            UpdatedAt = f.UpdatedAt,
            OwnerName = f.Owner?.FullName,
            RelevanceScore = CalculateLikeRelevance(f.Name, request.Q),
            Highlight = HighlightMatch(f.Name, request.Q)
        }).ToList();
    }

    /// <summary>
    /// Builds breadcrumb navigation for search results.
    /// </summary>
    private async Task BuildBreadcrumbsAsync(List<SearchResultDto> results)
    {
        // Get all unique folder IDs we need to build breadcrumbs for
        var folderIds = results
            .Where(r => r.FolderId.HasValue)
            .Select(r => r.FolderId!.Value)
            .Distinct()
            .ToList();

        // Also include folder results themselves
        var folderResultIds = results
            .Where(r => r.ResultType == "folder")
            .Select(r => r.Id)
            .ToList();

        var allFolderIds = folderIds.Concat(folderResultIds).Distinct().ToList();

        if (!allFolderIds.Any())
            return;

        // Fetch all folders with their paths
        var foldersWithPaths = await _context.Folders
            .Where(f => allFolderIds.Contains(f.Id))
            .Select(f => new { f.Id, f.Path })
            .ToListAsync();

        // Get all ancestor folder IDs from paths
        var allAncestorIds = new HashSet<Guid>();
        foreach (var folder in foldersWithPaths)
        {
            if (!string.IsNullOrEmpty(folder.Path))
            {
                var pathParts = folder.Path.Split('.');
                foreach (var part in pathParts)
                {
                    // Convert ltree label back to GUID format
                    var guidStr = part.Replace("_", "-");
                    if (Guid.TryParse(guidStr, out var ancestorId))
                    {
                        allAncestorIds.Add(ancestorId);
                    }
                }
            }
        }

        // Fetch all ancestor folders
        var ancestorFolders = await _context.Folders
            .Where(f => allAncestorIds.Contains(f.Id))
            .Select(f => new { f.Id, f.Name, f.Path })
            .ToDictionaryAsync(f => f.Id, f => new { f.Name, f.Path });

        // Build breadcrumbs for each result
        foreach (var result in results)
        {
            Guid? targetFolderId = result.ResultType == "folder" ? result.Id : result.FolderId;

            if (!targetFolderId.HasValue)
                continue;

            var folderInfo = foldersWithPaths.FirstOrDefault(f => f.Id == targetFolderId.Value);
            if (folderInfo == null || string.IsNullOrEmpty(folderInfo.Path))
                continue;

            var breadcrumb = new List<BreadcrumbItem>();
            var pathParts = folderInfo.Path.Split('.');
            var level = 0;

            foreach (var part in pathParts)
            {
                var guidStr = part.Replace("_", "-");
                if (Guid.TryParse(guidStr, out var ancestorId) && ancestorFolders.TryGetValue(ancestorId, out var ancestor))
                {
                    // For folder results, don't include the folder itself in the breadcrumb
                    if (result.ResultType == "folder" && ancestorId == result.Id)
                        continue;

                    breadcrumb.Add(new BreadcrumbItem
                    {
                        Id = ancestorId,
                        Name = ancestor.Name,
                        Level = level++
                    });
                }
            }

            result.Breadcrumb = breadcrumb;
        }
    }

    /// <summary>
    /// Formats SQL with parameters for raw execution.
    /// </summary>
    private static string FormatSql(string sql, List<object> parameters)
    {
        var result = sql;
        for (var i = 0; i < parameters.Count; i++)
        {
            var value = parameters[i];
            var replacement = value switch
            {
                string s => $"'{s.Replace("'", "''")}'",
                Guid g => $"'{g}'",
                DateTime dt => $"'{dt:yyyy-MM-dd HH:mm:ss}'",
                _ => value.ToString()
            };
            result = result.Replace($"{{{i}}}", replacement);
        }
        return result;
    }

    /// <summary>
    /// Creates a highlighted version of the name showing where the search term matches.
    /// </summary>
    private static string HighlightMatch(string name, string query)
    {
        if (string.IsNullOrWhiteSpace(name) || string.IsNullOrWhiteSpace(query))
            return name;

        var searchTerms = query.Split(' ', StringSplitOptions.RemoveEmptyEntries);
        var result = name;

        foreach (var term in searchTerms)
        {
            var index = result.IndexOf(term, StringComparison.OrdinalIgnoreCase);
            if (index >= 0)
            {
                var matchedText = result.Substring(index, term.Length);
                result = result.Substring(0, index) + $"**{matchedText}**" + result.Substring(index + term.Length);
            }
        }

        return result;
    }

    /// <summary>
    /// Calculates relevance score for LIKE-based search.
    /// </summary>
    private static float CalculateLikeRelevance(string name, string query)
    {
        if (string.IsNullOrWhiteSpace(name) || string.IsNullOrWhiteSpace(query))
            return 0;

        var nameLower = name.ToLower();
        var queryLower = query.ToLower();

        // Exact match gets highest score
        if (nameLower == queryLower)
            return 1.0f;

        // Starts with query gets high score
        if (nameLower.StartsWith(queryLower))
            return 0.8f;

        // Contains query gets medium score
        if (nameLower.Contains(queryLower))
            return 0.5f;

        // Check individual words
        var queryWords = queryLower.Split(' ', StringSplitOptions.RemoveEmptyEntries);
        var matchCount = queryWords.Count(w => nameLower.Contains(w));

        return matchCount > 0 ? 0.3f * matchCount / queryWords.Length : 0.1f;
    }
}
