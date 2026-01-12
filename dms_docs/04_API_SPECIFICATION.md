# Document Management System (DMS)
## API Specification (OpenAPI 3.0)

**Version:** 1.0  
**Base URL:** `https://api.dms.example.com/api/v1`  
**Authentication:** Bearer JWT Token  

---

## Quick Reference

### Endpoints Summary

**Authentication**
- `POST /auth/login` - User login
- `POST /auth/refresh` - Refresh access token
- `POST /auth/logout` - User logout

**Folders**
- `GET /folders` - List folders
- `GET /folders/{id}` - Get folder details
- `POST /folders` - Create folder
- `PATCH /folders/{id}` - Update folder
- `DELETE /folders/{id}` - Delete folder
- `GET /folders/{id}/breadcrumb` - Get path to root

**Files**
- `GET /files` - List/search files
- `GET /files/{id}` - Get file details
- `POST /files/upload-url` - Get presigned upload URL
- `POST /files` - Create file record (after upload)
- `PATCH /files/{id}` - Update file metadata
- `DELETE /files/{id}` - Delete file
- `GET /files/{id}/download` - Get download URL
- `GET /files/{id}/versions` - List versions
- `POST /files/{id}/versions` - Upload new version

**Search**
- `GET /search` - Global search

**Permissions**
- `GET /permissions/{resource_type}/{resource_id}` - Get permissions
- `POST /permissions` - Grant permission
- `DELETE /permissions/{id}` - Revoke permission

**Sharing**
- `POST /share` - Create share link
- `GET /share/{token}` - Access shared resource
- `DELETE /share/{id}` - Revoke share link

**Users**
- `GET /users/me` - Get current user
- `PATCH /users/me` - Update profile

---

## Authentication

### POST /auth/login
**Description:** Authenticate user and get JWT tokens

**Request Body:**
\`\`\`json
{
  "email": "user@example.com",
  "password": "SecurePass123!"
}
\`\`\`

**Response (200):**
\`\`\`json
{
  "access_token": "eyJhbGciOiJIUzI1NiIs...",
  "refresh_token": "eyJhbGciOiJIUzI1NiIs...",
  "token_type": "bearer",
  "expires_in": 86400,
  "user": {
    "id": "123e4567-e89b-12d3-a456-426614174000",
    "email": "user@example.com",
    "full_name": "John Doe",
    "role": "manager"
  }
}
\`\`\`

---

## Folders API

### GET /folders
**Description:** List folders (default: root folders)

**Query Parameters:**
- `parent_id` (optional): Filter by parent folder
- `page` (default: 1): Page number
- `per_page` (default: 50): Items per page

**Response (200):**
\`\`\`json
{
  "folders": [
    {
      "id": "folder-uuid",
      "name": "Projects",
      "parent_id": null,
      "owner": {
        "id": "user-uuid",
        "full_name": "John Doe"
      },
      "folder_count": 5,
      "file_count": 23,
      "total_size": 12582912,
      "color": "#0078D4",
      "created_at": "2026-01-05T10:30:00Z",
      "updated_at": "2026-01-07T14:20:00Z"
    }
  ],
  "pagination": {
    "page": 1,
    "per_page": 50,
    "total": 3
  }
}
\`\`\`

### POST /folders
**Description:** Create new folder

**Request Body:**
\`\`\`json
{
  "name": "New Project",
  "parent_id": "parent-folder-uuid",
  "color": "#FF5733",
  "metadata": {
    "description": "Project files for 2026",
    "tags": ["2026", "important"],
    "keywords": ["contract", "invoice"]
  }
}
\`\`\`

**Response (201):**
\`\`\`json
{
  "id": "new-folder-uuid",
  "name": "New Project",
  "path": "root.projects.new_project",
  "parent_id": "parent-folder-uuid",
  "owner_id": "user-uuid",
  "folder_count": 0,
  "file_count": 0,
  "total_size": 0,
  "color": "#FF5733",
  "metadata": {...},
  "created_at": "2026-01-07T15:30:00Z"
}
\`\`\`

---

## Files API

### POST /files/upload-url
**Description:** Get presigned URL for direct MinIO upload

**Request Body:**
\`\`\`json
{
  "folder_id": "folder-uuid",
  "file_name": "contract.pdf",
  "file_size": 1258291,
  "content_type": "application/pdf"
}
\`\`\`

**Response (200):**
\`\`\`json
{
  "upload_url": "https://minio.example.com/files/...",
  "file_id": "new-file-uuid",
  "object_key": "files/2026/01/uuid.pdf",
  "expires_in": 3600
}
\`\`\`

### GET /files/{id}
**Description:** Get file details

**Response (200):**
\`\`\`json
{
  "id": "file-uuid",
  "name": "Contract_2026.pdf",
  "folder_id": "folder-uuid",
  "folder_path": "root.projects.alpha.contracts",
  "owner": {
    "id": "user-uuid",
    "full_name": "John Doe"
  },
  "file_type": "pdf",
  "file_size": 1258291,
  "mime_type": "application/pdf",
  "version_number": 2,
  "thumbnail_url": "https://...",
  "metadata": {
    "description": "Q1 Contract",
    "tags": ["contract", "2026", "Q1"]
  },
  "created_at": "2026-01-05T10:30:00Z",
  "updated_at": "2026-01-07T14:20:00Z"
}
\`\`\`

---

## Search API

### GET /search
**Description:** Global file search

**Query Parameters:**
- `q` (required): Search query
- `type`: File type filter (pdf, docx, image, video)
- `date_from`: Created after date
- `date_to`: Created before date
- `folder_id`: Limit to folder (includes subfolders)
- `page` (default: 1)
- `per_page` (default: 20)

**Example:**
\`GET /search?q=contract+2026&type=pdf&folder_id=projects-uuid\`

**Response (200):**
\`\`\`json
{
  "results": [
    {
      "id": "file-uuid",
      "name": "Contract_2026_Final.pdf",
      "folder_path": "root.projects.alpha.contracts",
      "breadcrumb": ["Home", "Projects", "Alpha", "Contracts"],
      "relevance_score": 0.98,
      "snippet": "...signed on January 5, 2026 between parties...",
      "file_size": 1258291,
      "created_at": "2026-01-05T10:30:00Z",
      "owner": {
        "full_name": "John Doe"
      }
    }
  ],
  "pagination": {
    "page": 1,
    "per_page": 20,
    "total": 23
  }
}
\`\`\`

---

## Error Responses

**400 Bad Request:**
\`\`\`json
{
  "error": {
    "code": "INVALID_INPUT",
    "message": "Validation failed",
    "details": {
      "name": ["Field is required"],
      "file_size": ["Must be positive integer"]
    }
  }
}
\`\`\`

**401 Unauthorized:**
\`\`\`json
{
  "error": {
    "code": "UNAUTHORIZED",
    "message": "Invalid or expired token"
  }
}
\`\`\`

**403 Forbidden:**
\`\`\`json
{
  "error": {
    "code": "FORBIDDEN",
    "message": "Insufficient permissions"
  }
}
\`\`\`

**404 Not Found:**
\`\`\`json
{
  "error": {
    "code": "NOT_FOUND",
    "message": "Resource not found"
  }
}
\`\`\`

---

## Rate Limiting

- **Limit:** 1000 requests per hour per user
- **Headers:**
  - `X-RateLimit-Limit: 1000`
  - `X-RateLimit-Remaining: 950`
  - `X-RateLimit-Reset: 1704638400`

**429 Too Many Requests:**
\`\`\`json
{
  "error": {
    "code": "RATE_LIMIT_EXCEEDED",
    "message": "Too many requests",
    "retry_after": 3600
  }
}
\`\`\`

---

*For complete OpenAPI schema, see swagger.yaml file*
