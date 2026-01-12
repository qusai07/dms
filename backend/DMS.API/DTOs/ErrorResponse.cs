namespace DMS.API.DTOs;

/// <summary>
/// Standard error response DTO matching API specification.
/// </summary>
public class ErrorResponse
{
    public ErrorDetails Error { get; set; } = null!;
}

public class ErrorDetails
{
    public string Code { get; set; } = string.Empty;
    public string Message { get; set; } = string.Empty;
    public Dictionary<string, string[]>? Details { get; set; }
}
