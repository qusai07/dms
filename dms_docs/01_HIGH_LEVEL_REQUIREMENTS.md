# Document Management System (DMS)
## High-Level Requirements Document (HLRD)

**Version:** 1.0  
**Date:** January 7, 2026  
**Project Duration:** 4 Days  
**Development Team:** 1 Developer + 1 Lead  
**Client:** Intalio AI COE - UAE Government Entities  

---

## 1. Executive Summary

A modern, enterprise-grade Document Management System with multi-level hierarchical folder structures, advanced search capabilities, and comprehensive access control. Built for UAE government entities with Arabic/English bilingual support and designed for future AI integration.

### Key Features
- ✅ Multi-level folder hierarchy (up to 10 levels)
- ✅ Real-time file preview (PDF, DOCX, images, video/audio)
- ✅ Advanced search across all folder levels
- ✅ Role-based access control with permission inheritance
- ✅ File versioning with 6-month auto-archival
- ✅ Shareable links with expiration and password protection
- ✅ Bilingual support (English/Arabic with RTL)
- ✅ Dark/Light theme with customizable folder colors
- ✅ AI-ready architecture (vector search, semantic similarity)

---

## 2. System Architecture

### 2.1 Technology Stack

| Component | Technology | Version | Rationale |
|-----------|-----------|---------|-----------|
| **Frontend** | React + Vite | React 18+ | Fast development, modern tooling |
| **UI Framework** | Tailwind CSS + shadcn/ui | Latest | Consistent design, accessible |
| **Backend** | FastAPI | 0.115+ | Async support, auto-docs, Python AI ecosystem |
| **Database** | PostgreSQL | 16+ | ACID, hierarchical data, JSONB, vectors |
| **Extensions** | ltree, pgvector, pg_trgm | Latest | Hierarchical queries, AI search, fuzzy matching |
| **File Storage** | MinIO | Latest | S3-compatible, self-hosted, versioning |
| **Search** | PostgreSQL FTS → ParadeDB | Start FTS | Upgradeable path to advanced search |
| **Authentication** | JWT | - | Stateless, scalable |
| **Background Jobs** | APScheduler | Latest | Version archival, thumbnails |
| **Email** | Gmail SMTP | - | Notifications for shares |
| **Deployment** | Docker Compose → K8s | Latest | Containerized, scalable |

### 2.2 High-Level Architecture Diagram

```
┌────────────────────────────────────────────────────────────────┐
│                         USERS                                   │
│           (Admin, Manager, User, Guest)                         │
└───────────────────────────┬────────────────────────────────────┘
                            │ HTTPS
┌───────────────────────────▼────────────────────────────────────┐
│                    REACT FRONTEND (SPA)                         │
│  ┌──────────────┐ ┌──────────────┐ ┌─────────────────────┐   │
│  │ Folder Tree  │ │ File Preview │ │ Search & Filter     │   │
│  │ Navigator    │ │ (PDF.js)     │ │ (Full-text + AI)    │   │
│  └──────────────┘ └──────────────┘ └─────────────────────┘   │
│  ┌──────────────┐ ┌──────────────┐ ┌─────────────────────┐   │
│  │ Drag & Drop  │ │ Permissions  │ │ Theme Switcher      │   │
│  │ Upload       │ │ Management   │ │ (Light/Dark/RTL)    │   │
│  └──────────────┘ └──────────────┘ └─────────────────────┘   │
└───────────────────────────┬────────────────────────────────────┘
                            │ REST API (JWT)
┌───────────────────────────▼────────────────────────────────────┐
│                    FastAPI BACKEND                              │
│  ┌─────────────────────────────────────────────────────────┐  │
│  │ API Layer: /api/v1/*                                     │  │
│  │  • /auth    • /folders   • /files    • /permissions     │  │
│  │  • /search  • /share     • /users    • /versions        │  │
│  └─────────────────────────────────────────────────────────┘  │
│  ┌─────────────────────────────────────────────────────────┐  │
│  │ Business Logic                                           │  │
│  │  • Hierarchical Folder Management (ltree)               │  │
│  │  • Permission Engine (RBAC + Inheritance)               │  │
│  │  • File Version Controller                              │  │
│  │  • Search Orchestrator (FTS + Vector)                   │  │
│  │  • Share Link Generator                                 │  │
│  └─────────────────────────────────────────────────────────┘  │
│  ┌─────────────────────────────────────────────────────────┐  │
│  │ Background Workers (APScheduler)                         │  │
│  │  • Thumbnail Generation                                  │  │
│  │  • Version Auto-Archive (6 months)                      │  │
│  │  • Email Notifications                                   │  │
│  └─────────────────────────────────────────────────────────┘  │
└────────────────┬──────────────────────┬────────────────────────┘
                 │                      │
     ┌───────────▼─────────┐  ┌────────▼──────────────┐
     │   PostgreSQL 16+    │  │   MinIO (S3)          │
     │  ┌───────────────┐  │  │  ┌─────────────────┐  │
     │  │ Tables:       │  │  │  │ Buckets:        │  │
     │  │ • users       │  │  │  │ • files/        │  │
     │  │ • folders     │  │  │  │ • thumbnails/   │  │
     │  │ • files       │  │  │  │ • versions/     │  │
     │  │ • permissions │  │  │  └─────────────────┘  │
     │  │ • versions    │  │  │  AES-256 Encryption   │
     │  └───────────────┘  │  └───────────────────────┘
     │  Extensions:        │
     │  • ltree (paths)    │
     │  • pgvector (AI)    │
     │  • pg_trgm (fuzzy)  │
     │  LUKS Encryption    │
     └─────────────────────┘
```

---

## 3. Functional Requirements

### 3.1 User Management & Authentication

**FR-1.1: User Roles**
- **Admin**: Full system access, user management, global settings
- **Manager**: Create/upload/review permissions, manage team folders
- **User**: Upload, view, re-upload, share files (cannot modify permissions)
- **Guest**: Read-only access to shared content

**FR-1.2: Authentication**
- JWT-based authentication with refresh tokens
- Token expiry: 24 hours (configurable)
- Secure password storage (bcrypt)
- Login tracking and session management

**FR-1.3: User Preferences**
- Theme selection: Light, Dark
- Language: English, Arabic (auto RTL)
- Default view: List, Grid
- Notification settings

### 3.2 Folder Management

**FR-2.1: Hierarchical Structure**
- Support up to 10 levels of nesting
- Root folders for each department/project
- Parent-child relationships with foreign keys
- Materialized path (ltree) for fast traversal

**FR-2.2: Folder Operations**
- Create folder (with parent selection)
- Rename folder
- Move folder (drag & drop)
- Delete folder (cascade to children)
- Copy folder structure

**FR-2.3: Folder Metadata**
```json
{
  "description": "Project Alpha files",
  "tags": ["2026", "confidential", "client-x"],
  "keywords": ["contract", "invoice", "report"],
  "notes": "Additional context here",
  "color": "#FF5733",
  "custom_fields": {}
}
```

**FR-2.4: Folder Display**
- Show folder icon with custom color
- Display counts:
  - Direct child folders: `5 folders`
  - Direct child files: `23 files`
  - Total size: `156 MB`
- Breadcrumb navigation
- Quick actions: Share, Move, Delete

### 3.3 File Management

**FR-3.1: File Upload**
- Drag & drop support
- Multi-file upload
- Direct to MinIO with presigned URLs
- Max file size: 100 MB (configurable)
- Progress indicator

**FR-3.2: Supported File Types**
| Category | Extensions | Preview | Thumbnail |
|----------|-----------|---------|-----------|
| Documents | PDF, DOCX | ✅ | ✅ |
| Images | PNG, JPG, WEBP, GIF | ✅ | ✅ |
| Video | MP4, WEBM | ✅ | ✅ |
| Audio | MP3, WAV, OGG | ✅ | 🎵 Icon |
| Others | TXT, CSV, ZIP, etc | ⬇️ Download | 📄 Icon |

**FR-3.3: File Operations**
- View/Preview
- Download
- Re-upload (new version)
- Rename
- Move to another folder
- Delete
- Add comment/note

**FR-3.4: File Versioning**
- Automatic version tracking
- Version history UI
- Compare versions (metadata)
- Restore previous version
- Auto-archive after 6 months
  - Archived versions: Hidden by default
  - Option to view archived versions
  - Can restore archived versions

**FR-3.5: File Preview**
- **Client-side preview**:
  - PDF: PDF.js
  - Images: Native browser
  - Video/Audio: HTML5 media player
- **Server-side conversion**:
  - DOCX → PDF (Gotenberg)
  - Then client-side PDF preview
- **Fallback**: "Not previewable, please download"

**FR-3.6: Thumbnail Generation**
- Background job (non-blocking)
- Images: Sharp.js (resize to 200x200)
- PDF: First page thumbnail
- Video: First frame at 00:00:02
- Store in MinIO: `/thumbnails/{file_id}.jpg`

### 3.4 Search & Filter

**FR-4.1: Search Scope**
- Search across ALL folder levels
- Search in: File name, description, tags, keywords, notes
- Future: Full-text content search (ParadeDB)
- Future: AI semantic search (pgvector)

**FR-4.2: Search Syntax**
```
Basic: "contract 2026"
Field-specific: name:invoice
Boolean: contract AND (Q1 OR Q2)
Fuzzy: contract~2  (edit distance)
Date range: created:2026-01-01..2026-06-30
```

**FR-4.3: Filters**
- File type: PDF, DOCX, Images, Videos, etc.
- Date range: Uploaded date
- Uploaded by: User filter
- File size: < 1MB, 1-10MB, > 10MB
- Tags: Multi-select
- Shared status: Private, Shared

**FR-4.4: Search Results**
- Relevance scoring (BM25 when using ParadeDB)
- Highlight matching terms
- Show file path (breadcrumb)
- Quick preview
- Sort by: Relevance, Date, Name, Size

### 3.5 Permissions & Access Control

**FR-5.1: Permission Model**
```
Hierarchy: User → Group → Role

Permission Levels:
- read: View file/folder
- write: Upload/edit files
- delete: Delete files/folders
- share: Create share links
- admin: Modify permissions
```

**FR-5.2: Permission Inheritance**
- Child folders inherit parent permissions by default
- Can explicitly override for specific folder
- Files inherit folder permissions
- "Break inheritance" option

**FR-5.3: Permission Assignment**
- Grant permission to:
  - Individual user
  - Group of users
  - Role (all users with that role)
- Set permission level per resource

**FR-5.4: Permission UI**
```
Folder: "Project Alpha"
├─ Owner: John Doe
├─ Inherited from: "Projects" folder
├─ Direct Permissions:
│   ├─ Alice (Manager): read, write
│   ├─ Bob (User): read
│   └─ Engineering Group: read, write
└─ [Break Inheritance] [Add Permission]
```

### 3.6 Sharing & Collaboration

**FR-6.1: Share Links**
- Generate unique token (UUID)
- Share folder or individual file
- Link options:
  - Expiration date/time (optional)
  - Password protection (optional)
  - Max access count (optional)
- Track link usage

**FR-6.2: Share Flow**
1. User clicks "Share" on folder/file
2. System generates unique link
3. User configures:
   - Expiration: 7 days, 30 days, never
   - Password: Optional
   - Access level: View only
4. Copy link or send email
5. Recipient navigates to link
6. If password protected: Enter password
7. If not logged in: Auto-login after password
8. Navigate to shared resource

**FR-6.3: Email Notifications**
- Send email when:
  - File shared with user
  - New file uploaded to watched folder
  - Comment added to file
- Email template:
  ```
  Subject: [DMS] New file shared with you
  
  Hello {recipient_name},
  
  {sender_name} has shared "{resource_name}" with you.
  
  Click here to view: {share_link}
  
  This link expires on: {expiration_date}
  ```

**FR-6.4: Comments/Notes**
- Add comments to files
- Markdown support
- User mentions: @username
- Timestamp and author
- Edit/Delete own comments
- Admin can delete any comment

### 3.7 User Interface Requirements

**FR-7.1: Layout**
```
┌─────────────────────────────────────────────────────────────┐
│  Header: Logo | Search Bar | User Menu | Theme Toggle       │
├──────────────┬──────────────────────────────────────────────┤
│  Sidebar     │  Main Content Area                            │
│  ┌────────┐  │  ┌────────────────────────────────────────┐ │
│  │ Home   │  │  │ Breadcrumb: Home > Projects > Alpha    │ │
│  │ Recent │  │  ├────────────────────────────────────────┤ │
│  │ Starred│  │  │ [New Folder] [Upload] [Filter ▼]      │ │
│  │ Shared │  │  ├────────────────────────────────────────┤ │
│  │ ─────  │  │  │ Folders (3):                           │ │
│  │ Dept A │  │  │ ┌────┐ ┌────┐ ┌────┐                  │ │
│  │ Dept B │  │  │ │📁  │ │📁  │ │📁  │                  │ │
│  │ ─────  │  │  │ │Sub1│ │Sub2│ │Sub3│                  │ │
│  │ 🗑️ Trash│  │  │ │5📄 │ │12📄│ │3📄 │                  │ │
│  └────────┘  │  │ └────┘ └────┘ └────┘                  │ │
│              │  │                                          │ │
│              │  │ Files (8):                              │ │
│              │  │ ┌────────────────────────────────────┐  │ │
│              │  │ │📄 Contract.pdf     1.2MB  Jan 5    │  │ │
│              │  │ │📄 Invoice_Q1.xlsx  856KB  Jan 4    │  │ │
│              │  │ │📷 Logo.png         234KB  Jan 3    │  │ │
│              │  │ └────────────────────────────────────┘  │ │
│              │  └────────────────────────────────────────┘ │
└──────────────┴──────────────────────────────────────────────┘
```

**FR-7.2: Responsive Design**
- Desktop: Full 3-column layout
- Tablet: Collapsible sidebar
- Mobile: Bottom navigation, full-width content

**FR-7.3: Theme Support**
- **Light Theme**: White background, dark text
- **Dark Theme**: Dark background, light text
- System preference detection
- Smooth transitions

**FR-7.4: RTL Support (Arabic)**
- Auto-detect language
- Flip layout for RTL
- Arabic font rendering
- Number formatting (Arabic numerals option)

**FR-7.5: Folder Colors**
- 12 preset colors (OneDrive-style)
- Color picker for custom colors
- Applied to folder icon and accent

**FR-7.6: Loading States**
- Skeleton screens for initial load
- Progress bars for uploads
- Spinners for operations
- Optimistic UI updates

---

## 4. Non-Functional Requirements

### 4.1 Performance

**NFR-1.1: Response Times**
- API response: < 200ms (95th percentile)
- Folder listing: < 100ms
- Search results: < 500ms (standard), < 100ms (with ParadeDB)
- File upload: Limited by network, not backend
- File preview: < 2 seconds

**NFR-1.2: Scalability**
- Initial users: 10-20
- Target: 1000 concurrent users
- File storage: Unlimited (MinIO scalable)
- Database: Up to 10M files, 1M folders

**NFR-1.3: Concurrent Operations**
- 100 concurrent uploads
- 500 concurrent downloads
- 1000 concurrent searches

### 4.2 Security

**NFR-2.1: Authentication Security**
- Password requirements: Min 8 chars, uppercase, lowercase, number
- JWT token rotation
- Secure cookie flags: HttpOnly, Secure, SameSite
- Rate limiting: 5 failed login attempts → 15 min lockout

**NFR-2.2: Data Security**
- HTTPS only (TLS 1.3)
- Database encryption: LUKS disk-level
- MinIO encryption: AES-256-GCM
- Password hashing: bcrypt (cost factor 12)
- SQL injection protection: Parameterized queries
- XSS protection: Content Security Policy

**NFR-2.3: Access Control**
- All API endpoints require authentication
- Permission checks on every operation
- Audit log for sensitive operations (future)

**NFR-2.4: Data Privacy**
- GDPR consideration: User data export (future)
- Data residency: UAE/Local only
- No third-party analytics (local only)

### 4.3 Reliability

**NFR-3.1: Availability**
- Target uptime: 99.5% (MVP), 99.9% (production)
- Graceful degradation on errors
- Automatic reconnection for WebSocket (if used)

**NFR-3.2: Data Integrity**
- ACID transactions for critical operations
- File checksums (SHA-256) for corruption detection
- Database backups: Daily (future)
- Point-in-time recovery (PITR)

**NFR-3.3: Error Handling**
- User-friendly error messages
- Detailed logs for debugging
- Rollback on transaction failures

### 4.4 Maintainability

**NFR-4.1: Code Quality**
- Python: Type hints, docstrings, PEP 8
- TypeScript: Strict mode, ESLint
- Test coverage: > 70% (future)
- Code reviews required

**NFR-4.2: Documentation**
- API documentation: OpenAPI/Swagger
- Architecture docs: This document
- Deployment guide: Docker Compose
- Developer guide: Setup instructions

**NFR-4.3: Logging**
- Configurable log levels: DEBUG, INFO, WARNING, ERROR
- Structured logging (JSON format)
- Log rotation: Daily, keep 7 days
- Centralized logging (future: ELK stack)

### 4.5 Usability

**NFR-5.1: User Experience**
- Intuitive navigation
- Minimal clicks to common actions
- Contextual help tooltips
- Consistent UI patterns

**NFR-5.2: Accessibility**
- WCAG 2.1 Level AA compliance (target)
- Keyboard navigation
- Screen reader support
- High contrast mode

**NFR-5.3: Browser Support**
- Chrome/Edge: Latest 2 versions
- Firefox: Latest 2 versions
- Safari: Latest 2 versions
- Mobile: iOS Safari, Chrome Android

---

## 5. Data Model

### 5.1 Core Entities

```
users
├─ id (UUID, PK)
├─ email (TEXT, UNIQUE)
├─ password_hash (TEXT)
├─ role (ENUM: admin, manager, user, guest)
├─ full_name (TEXT)
├─ preferences (JSONB)
└─ created_at (TIMESTAMPTZ)

folders
├─ id (UUID, PK)
├─ name (TEXT)
├─ parent_id (UUID, FK → folders.id)
├─ owner_id (UUID, FK → users.id)
├─ path (LTREE) -- Materialized path
├─ folder_count (INTEGER) -- Cached
├─ file_count (INTEGER) -- Cached
├─ total_size (BIGINT) -- Cached
├─ color (TEXT)
├─ metadata (JSONB)
└─ created_at, updated_at (TIMESTAMPTZ)

files
├─ id (UUID, PK)
├─ name (TEXT)
├─ folder_id (UUID, FK → folders.id)
├─ folder_path (LTREE) -- For fast search
├─ owner_id (UUID, FK → users.id)
├─ minio_object_key (TEXT)
├─ version_number (INTEGER)
├─ file_type (TEXT)
├─ file_size (BIGINT)
├─ mime_type (TEXT)
├─ thumbnail_key (TEXT)
├─ content_hash (TEXT)
├─ metadata (JSONB)
├─ embedding (VECTOR(1536)) -- For AI
├─ search_vector (TSVECTOR) -- For FTS
└─ created_at, updated_at (TIMESTAMPTZ)

file_versions
├─ id (UUID, PK)
├─ file_id (UUID, FK → files.id)
├─ version_number (INTEGER)
├─ minio_object_key (TEXT)
├─ file_size (BIGINT)
├─ created_by (UUID, FK → users.id)
├─ archived (BOOLEAN)
└─ created_at (TIMESTAMPTZ)

permissions
├─ id (UUID, PK)
├─ resource_type (ENUM: folder, file)
├─ resource_id (UUID)
├─ user_id (UUID, FK → users.id)
├─ group_id (UUID, FK → groups.id)
├─ permission_level (TEXT[]) -- ['read', 'write', 'delete']
├─ inherited (BOOLEAN)
└─ created_at (TIMESTAMPTZ)

shared_links
├─ id (UUID, PK)
├─ resource_type (ENUM: folder, file)
├─ resource_id (UUID)
├─ token (TEXT, UNIQUE)
├─ created_by (UUID, FK → users.id)
├─ expires_at (TIMESTAMPTZ)
├─ password_hash (TEXT, NULLABLE)
├─ access_count (INTEGER)
└─ created_at (TIMESTAMPTZ)

favorites
├─ user_id (UUID, FK → users.id)
├─ resource_type (ENUM: folder, file)
├─ resource_id (UUID)
└─ created_at (TIMESTAMPTZ)
├─ PRIMARY KEY (user_id, resource_type, resource_id)

file_comments
├─ id (UUID, PK)
├─ file_id (UUID, FK → files.id)
├─ user_id (UUID, FK → users.id)
├─ comment_text (TEXT)
└─ created_at (TIMESTAMPTZ)
```

### 5.2 Indexes Strategy

```sql
-- Hierarchical queries
CREATE INDEX idx_folders_path_gist ON folders USING GIST (path);
CREATE INDEX idx_folders_path_btree ON folders USING BTREE (path);
CREATE INDEX idx_folders_parent ON folders(parent_id);

-- File search
CREATE INDEX idx_files_folder_path_gist ON files USING GIST (folder_path);
CREATE INDEX idx_files_search ON files USING GIN (search_vector);
CREATE INDEX idx_files_owner ON files(owner_id);

-- Permissions
CREATE INDEX idx_permissions_resource ON permissions(resource_type, resource_id);
CREATE INDEX idx_permissions_user ON permissions(user_id);

-- Versions
CREATE INDEX idx_versions_file ON file_versions(file_id, version_number DESC);
```

---

## 6. API Endpoints (Summary)

**Authentication**
- `POST /api/v1/auth/login` - User login
- `POST /api/v1/auth/refresh` - Refresh token
- `POST /api/v1/auth/logout` - User logout

**Folders**
- `GET /api/v1/folders` - List root folders
- `GET /api/v1/folders/{id}` - Get folder details + children
- `POST /api/v1/folders` - Create folder
- `PATCH /api/v1/folders/{id}` - Update folder
- `DELETE /api/v1/folders/{id}` - Delete folder
- `GET /api/v1/folders/{id}/path` - Get breadcrumb path

**Files**
- `GET /api/v1/files` - List files (with filters)
- `GET /api/v1/files/{id}` - Get file details
- `POST /api/v1/files/upload` - Get presigned URL
- `POST /api/v1/files/{id}/version` - Upload new version
- `DELETE /api/v1/files/{id}` - Delete file
- `GET /api/v1/files/{id}/download` - Get download URL
- `GET /api/v1/files/{id}/versions` - List file versions

**Search**
- `GET /api/v1/search?q={query}&filters={filters}` - Search files/folders

**Permissions**
- `GET /api/v1/permissions/{resource_type}/{resource_id}` - Get permissions
- `POST /api/v1/permissions` - Grant permission
- `DELETE /api/v1/permissions/{id}` - Revoke permission

**Sharing**
- `POST /api/v1/share` - Create share link
- `GET /api/v1/share/{token}` - Access shared resource
- `DELETE /api/v1/share/{id}` - Revoke share link

**Users**
- `GET /api/v1/users/me` - Current user profile
- `PATCH /api/v1/users/me` - Update profile
- `GET /api/v1/users` - List users (admin only)

---

## 7. Deployment Architecture

### 7.1 Docker Compose (MVP)

```yaml
services:
  frontend:
    build: ./frontend
    ports:
      - "3000:80"
    depends_on:
      - backend
    environment:
      - VITE_API_URL=http://backend:8000

  backend:
    build: ./backend
    ports:
      - "8000:8000"
    depends_on:
      - postgres
      - minio
    environment:
      - DATABASE_URL=postgresql://...
      - MINIO_URL=http://minio:9000
      - JWT_SECRET=...
    volumes:
      - ./backend:/app

  postgres:
    image: postgres:16-alpine
    environment:
      - POSTGRES_DB=dms
      - POSTGRES_USER=dms_user
      - POSTGRES_PASSWORD=***
    volumes:
      - postgres_data:/var/lib/postgresql/data
      - ./init.sql:/docker-entrypoint-initdb.d/init.sql
    ports:
      - "5432:5432"

  minio:
    image: minio/minio:latest
    command: server /data --console-address ":9001"
    environment:
      - MINIO_ROOT_USER=minioadmin
      - MINIO_ROOT_PASSWORD=***
    volumes:
      - minio_data:/data
    ports:
      - "9000:9000"
      - "9001:9001"

volumes:
  postgres_data:
  minio_data:
```

### 7.2 Kubernetes (Future)

- Horizontal Pod Autoscaler for backend
- StatefulSet for PostgreSQL
- Persistent Volume Claims for storage
- Ingress with TLS termination
- ConfigMaps for environment variables
- Secrets for sensitive data

---

## 8. Future Enhancements (Post-MVP)

### 8.1 AI Features (Phase 2)

**AI-Powered Search**
- Semantic search using pgvector
- "Find similar documents" feature
- Auto-tagging based on content
- Smart folder suggestions

**AI Recommendations**
- Share recommendations: "You might want to share this with..."
- Duplicate detection
- File categorization
- Sentiment analysis on comments

**Agentic Search Chat**
```
User: "Find all Q1 invoices for Client X greater than $10,000"
Agent: 
1. Search files with "invoice" + "Q1" + "Client X"
2. Filter by metadata: amount > 10000
3. Return ranked results
```

### 8.2 Advanced Features

- **Optical Character Recognition (OCR)**: Extract text from scanned PDFs
- **Video transcription**: Search within video content
- **Advanced analytics**: Storage usage, user activity, popular files
- **Workflow automation**: Approval workflows, automated filing
- **Integration**: Microsoft 365, Google Workspace
- **Mobile apps**: Native iOS/Android apps
- **Collaborative editing**: Real-time document editing
- **Advanced versioning**: Diff viewer, branch/merge

### 8.3 Enterprise Features

- **Single Sign-On (SSO)**: SAML, OAuth2
- **Advanced audit logging**: Compliance reports
- **Data Loss Prevention (DLP)**: Prevent sensitive data exposure
- **eDiscovery**: Legal hold, search across all content
- **Retention policies**: Auto-delete after X years
- **Backup & restore**: Automated backups, disaster recovery

---

## 9. Success Criteria

### 9.1 MVP Success Metrics (Day 4)

- ✅ Users can create 10-level folder hierarchy
- ✅ File upload works with drag & drop
- ✅ Preview works for PDF, images, videos
- ✅ Search finds files across all folders in < 500ms
- ✅ Permissions inheritance works correctly
- ✅ Share links work with expiration
- ✅ Arabic/English UI switches properly
- ✅ No security vulnerabilities (basic scan)

### 9.2 Performance Benchmarks

| Metric | Target | Method |
|--------|--------|--------|
| Folder listing (1000 items) | < 100ms | Load test |
| File upload (10MB) | < 5s on 10Mbps | Network simulation |
| Search (50k files) | < 500ms | Full-text search |
| Permission check | < 10ms | Cached in app layer |
| Concurrent users | 100 | Load test (Locust) |

### 9.3 User Acceptance Testing (UAT)

**Scenario 1: New Project Setup**
1. Admin creates "Project Phoenix" folder
2. Manager creates 3 subfolders: "Contracts", "Invoices", "Reports"
3. User uploads 10 files across folders
4. Guest views shared folder
✅ All operations < 2 seconds

**Scenario 2: Search & Retrieve**
1. User searches for "contract 2026"
2. System returns 5 relevant files in < 500ms
3. User previews PDF inline
4. User downloads file
✅ Smooth experience, no errors

**Scenario 3: Permission Management**
1. Manager shares "Invoices" folder with accounting team
2. Sets read-only permission
3. User tries to delete file → denied
4. Manager revokes permission
✅ Permissions enforced correctly

---

## 10. Risks & Mitigations

| Risk | Impact | Probability | Mitigation |
|------|--------|-------------|------------|
| **Timeline slippage** | High | Medium | Use Claude Code for rapid development, pre-built components |
| **Performance issues** | High | Low | Load testing early, optimize queries, use caching |
| **Security vulnerabilities** | Critical | Low | Security review, parameterized queries, HTTPS only |
| **Data loss** | Critical | Low | Database backups, MinIO versioning, checksums |
| **Scalability bottleneck** | Medium | Medium | Design for scale from start, use ltree, connection pooling |
| **Browser compatibility** | Low | Low | Test on major browsers, use polyfills |
| **Arabic RTL issues** | Medium | Low | Use proven RTL framework, test with Arabic content |

---

## 11. Development Phases

### Phase 1: Foundation (Day 1)
- Database schema setup
- Authentication system
- Basic folder CRUD
- MinIO integration

### Phase 2: Core Features (Day 2)
- File upload/download
- Hierarchical folder navigation
- Permission system
- Search (basic FTS)

### Phase 3: Advanced Features (Day 3)
- File preview
- Versioning
- Share links
- Email notifications
- Comments

### Phase 4: Polish & Deploy (Day 4)
- UI/UX refinement
- Dark/Light theme
- Arabic/RTL support
- Testing
- Docker deployment
- Documentation

---

## 12. Acceptance Criteria

### Must Have (MVP)
- ✅ All CRUD operations for folders/files
- ✅ 10-level hierarchy support
- ✅ Role-based permissions
- ✅ File preview (PDF, images)
- ✅ Search across all folders
- ✅ Share links
- ✅ Basic UI (responsive)

### Should Have
- ✅ File versioning
- ✅ Email notifications
- ✅ Comments on files
- ✅ Dark theme
- ✅ Arabic/RTL

### Could Have (Future)
- ⏳ Advanced search (ParadeDB)
- ⏳ AI semantic search
- ⏳ Real-time collaboration
- ⏳ Mobile apps

### Won't Have (MVP)
- ❌ Advanced analytics
- ❌ Workflow automation
- ❌ SSO integration
- ❌ Audit logging UI

---

## 13. Glossary

**Terms**
- **ACID**: Atomicity, Consistency, Isolation, Durability
- **BM25**: Probabilistic ranking algorithm for search
- **CTE**: Common Table Expression
- **DMS**: Document Management System
- **JWT**: JSON Web Token
- **LUKS**: Linux Unified Key Setup (disk encryption)
- **ltree**: PostgreSQL extension for hierarchical data
- **MinIO**: S3-compatible object storage
- **pgvector**: PostgreSQL extension for vector embeddings
- **RBAC**: Role-Based Access Control
- **RTL**: Right-to-Left (text direction)
- **SSO**: Single Sign-On
- **UUID**: Universally Unique Identifier

**Acronyms**
- **API**: Application Programming Interface
- **CRUD**: Create, Read, Update, Delete
- **FTS**: Full-Text Search
- **UI/UX**: User Interface / User Experience
- **POC**: Proof of Concept
- **MVP**: Minimum Viable Product
- **SPA**: Single Page Application

---

## Appendix A: References

- PostgreSQL ltree: https://www.postgresql.org/docs/current/ltree.html
- ParadeDB: https://www.paradedb.com/
- MinIO: https://min.io/
- FastAPI: https://fastapi.tiangolo.com/
- React: https://react.dev/
- Tailwind CSS: https://tailwindcss.com/

---

**Document Status:** ✅ Approved for Development  
**Next Steps:** System Architecture Diagram → Database Schema → API Specification  
**Contact:** [Your Team Contact Information]

---

*End of High-Level Requirements Document*
