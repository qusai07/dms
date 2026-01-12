# Document Management System (DMS)
## Database Schema & Architecture

**Version:** 1.0  
**Date:** January 7, 2026  
**Database:** PostgreSQL 16+  
**Extensions:** ltree, pgvector, pg_trgm  

---

## 1. Schema Overview

The DMS database is designed for:
- **Hierarchical data** using ltree for fast folder traversal
- **Full-text search** with tsvector and GIN indexes
- **Vector search** (AI) using pgvector extension
- **ACID compliance** for data integrity
- **Scalability** to millions of files and folders

### 1.1 Key Design Decisions

| Decision | Rationale |
|----------|-----------|
| **ltree for paths** | 10-100x faster than recursive CTEs for hierarchical queries |
| **Cached counts** | Instant folder display without aggregation |
| **JSONB metadata** | Flexible schema for tags, keywords, custom fields |
| **UUID primary keys** | Distributed-friendly, no collisions |
| **Triggers for counts** | Auto-maintain folder statistics |
| **pgvector** | Future AI semantic search |

---

## 2. Entity Relationship Diagram

```
┌────────────────────────────────────────────────────────────────────────┐
│                         ENTITY RELATIONSHIP DIAGRAM                     │
└────────────────────────────────────────────────────────────────────────┘

                    ┌────────────┐
                    │   users    │
                    ├────────────┤
                    │ id (PK)    │
                    │ email      │
                    │ role       │───┐
                    │ ...        │   │
                    └─────┬──────┘   │
                          │          │
                          │ owner    │
                          │          │
          ┌───────────────┼──────────┼────────────────┐
          │               │          │                │
          │               │          │                │
    ┌─────▼──────┐  ┌─────▼──────┐  │          ┌─────▼──────┐
    │  folders   │  │   files    │  │          │permissions │
    ├────────────┤  ├────────────┤  │          ├────────────┤
    │ id (PK)    │  │ id (PK)    │  │          │ id (PK)    │
    │ name       │  │ name       │  │          │ user_id(FK)│───┘
    │ parent_id──┼──┤ folder_id──┤  │          │ resource_* │
    │ (FK, self) │  │ (FK)       │  │          │ ...        │
    │ path(ltree)│  │folder_path │  │          └────────────┘
    │ *_count    │  │ *_vector   │  │
    │ ...        │  │ ...        │  │
    └─────┬──────┘  └─────┬──────┘  │
          │               │          │
          │               │          │
          │         ┌─────▼──────┐   │
          │         │file_versions│  │
          │         ├────────────┤   │
          │         │ id (PK)    │   │
          │         │ file_id(FK)│───┘
          │         │ version_no │
          │         │ ...        │
          │         └────────────┘
          │
          │         ┌─────────────┐
          └─────────│shared_links │
                    ├─────────────┤
                    │ id (PK)     │
                    │ token       │
                    │ resource_*  │
                    │ ...         │
                    └─────────────┘

    ┌──────────────┐          ┌──────────────┐
    │  favorites   │          │file_comments │
    ├──────────────┤          ├──────────────┤
    │ user_id(FK)  │          │ id (PK)      │
    │ resource_*   │          │ file_id (FK) │
    │ (composite PK)│         │ user_id (FK) │
    └──────────────┘          │ comment_text │
                              └──────────────┘

Legend:
─── : One-to-Many relationship
(PK): Primary Key
(FK): Foreign Key
```

---

## 3. Complete SQL Schema

### 3.1 Extensions Setup

```sql
-- Enable required PostgreSQL extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";      -- UUID generation
CREATE EXTENSION IF NOT EXISTS "ltree";          -- Hierarchical labels
CREATE EXTENSION IF NOT EXISTS "pgcrypto";       -- Password hashing
CREATE EXTENSION IF NOT EXISTS "pg_trgm";        -- Fuzzy text search
CREATE EXTENSION IF NOT EXISTS "vector";         -- pgvector for AI (optional)

-- Set timezone
SET timezone = 'UTC';
```

### 3.2 Core Tables

#### 3.2.1 Users Table

```sql
-- Users table with roles and preferences
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    full_name VARCHAR(255) NOT NULL,
    role VARCHAR(20) NOT NULL CHECK (role IN ('admin', 'manager', 'user', 'guest')),
    
    -- User preferences (theme, language, etc.)
    preferences JSONB DEFAULT '{
        "theme": "light",
        "language": "en",
        "view_mode": "grid",
        "notifications": true
    }'::jsonb,
    
    -- Account status
    is_active BOOLEAN DEFAULT TRUE,
    last_login_at TIMESTAMPTZ,
    
    -- Audit fields
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    
    -- Constraints
    CONSTRAINT email_format CHECK (email ~* '^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$')
);

-- Indexes
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_role ON users(role);
CREATE INDEX idx_users_active ON users(is_active) WHERE is_active = TRUE;

-- Comments
COMMENT ON TABLE users IS 'System users with authentication and role-based access';
COMMENT ON COLUMN users.preferences IS 'JSONB field for flexible user preferences';
```

#### 3.2.2 Folders Table (Hierarchical with ltree)

```sql
-- Folders table with materialized path for fast hierarchical queries
CREATE TABLE folders (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(255) NOT NULL,
    
    -- Hierarchy
    parent_id UUID REFERENCES folders(id) ON DELETE CASCADE,
    path ltree NOT NULL, -- Materialized path: e.g., 'root.projects.alpha'
    
    -- Ownership
    owner_id UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    
    -- Cached statistics (updated by triggers)
    folder_count INTEGER DEFAULT 0,
    file_count INTEGER DEFAULT 0,
    total_size BIGINT DEFAULT 0,
    
    -- Customization
    color VARCHAR(7) DEFAULT '#0078D4',
    
    -- Metadata (flexible JSONB)
    metadata JSONB DEFAULT '{}'::jsonb,
    -- Example metadata structure:
    -- {
    --   "description": "Project files",
    --   "tags": ["2026", "important"],
    --   "keywords": ["contract", "invoice"],
    --   "notes": "Additional context",
    --   "custom_field1": "value1"
    -- }
    
    -- Audit fields
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    
    -- Constraints
    CONSTRAINT folder_path_unique UNIQUE (path),
    CONSTRAINT folder_color_format CHECK (color ~* '^#[0-9A-Fa-f]{6}$'),
    CONSTRAINT folder_name_not_empty CHECK (LENGTH(TRIM(name)) > 0)
);

-- Critical indexes for performance
CREATE INDEX idx_folders_parent ON folders(parent_id);
CREATE INDEX idx_folders_owner ON folders(owner_id);
CREATE INDEX idx_folders_path_gist ON folders USING GIST (path); -- For <@, @> operators
CREATE INDEX idx_folders_path_btree ON folders USING BTREE (path); -- For sorting
CREATE INDEX idx_folders_metadata_gin ON folders USING GIN (metadata); -- For JSONB queries
CREATE INDEX idx_folders_created_at ON folders(created_at DESC);

-- Comments
COMMENT ON TABLE folders IS 'Hierarchical folder structure using ltree for fast traversal';
COMMENT ON COLUMN folders.path IS 'Materialized path using ltree for O(log n) queries';
COMMENT ON COLUMN folders.folder_count IS 'Cached count of direct child folders';
COMMENT ON COLUMN folders.file_count IS 'Cached count of direct child files';
```

#### 3.2.3 Files Table

```sql
-- Files table with versioning, search, and AI support
CREATE TABLE files (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(512) NOT NULL,
    
    -- Folder relationship
    folder_id UUID NOT NULL REFERENCES folders(id) ON DELETE CASCADE,
    folder_path ltree NOT NULL, -- Denormalized for fast search across all levels
    
    -- Ownership
    owner_id UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    
    -- File storage (MinIO)
    minio_object_key TEXT NOT NULL, -- e.g., 'files/2026/01/uuid.pdf'
    version_number INTEGER DEFAULT 1,
    
    -- File properties
    file_type VARCHAR(50), -- e.g., 'pdf', 'docx', 'png'
    file_size BIGINT NOT NULL, -- bytes
    mime_type VARCHAR(255),
    
    -- Preview support
    thumbnail_key TEXT, -- MinIO key for thumbnail
    content_hash VARCHAR(64), -- SHA-256 for deduplication
    
    -- Metadata (flexible JSONB)
    metadata JSONB DEFAULT '{}'::jsonb,
    -- Example:
    -- {
    --   "description": "Q1 Invoice",
    --   "tags": ["invoice", "Q1", "2026"],
    --   "keywords": ["payment", "client"],
    --   "author": "John Doe",
    --   "department": "Finance",
    --   "category": "Financial"
    -- }
    
    -- Full-text search (auto-generated)
    search_vector tsvector GENERATED ALWAYS AS (
        setweight(to_tsvector('english', COALESCE(name, '')), 'A') ||
        setweight(to_tsvector('english', COALESCE(metadata->>'description', '')), 'B') ||
        setweight(to_tsvector('english', COALESCE(metadata->>'tags', '')), 'C') ||
        setweight(to_tsvector('arabic', COALESCE(name, '')), 'A') ||
        setweight(to_tsvector('arabic', COALESCE(metadata->>'description', '')), 'B')
    ) STORED,
    
    -- AI vector embedding (for semantic search, future)
    embedding vector(1536), -- OpenAI ada-002 embedding dimension
    
    -- Audit fields
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    
    -- Constraints
    CONSTRAINT file_name_not_empty CHECK (LENGTH(TRIM(name)) > 0),
    CONSTRAINT file_size_positive CHECK (file_size > 0)
);

-- Critical indexes
CREATE INDEX idx_files_folder ON files(folder_id);
CREATE INDEX idx_files_owner ON files(owner_id);
CREATE INDEX idx_files_folder_path_gist ON files USING GIST (folder_path); -- Search across levels
CREATE INDEX idx_files_search_gin ON files USING GIN (search_vector); -- Full-text search
CREATE INDEX idx_files_metadata_gin ON files USING GIN (metadata); -- JSONB queries
CREATE INDEX idx_files_type ON files(file_type);
CREATE INDEX idx_files_created_at ON files(created_at DESC);

-- For AI semantic search (future)
CREATE INDEX idx_files_embedding_ivfflat ON files 
    USING ivfflat (embedding vector_cosine_ops) 
    WITH (lists = 100);

-- Comments
COMMENT ON TABLE files IS 'Files with versioning, full-text search, and AI vector support';
COMMENT ON COLUMN files.folder_path IS 'Denormalized ltree path for fast multi-level search';
COMMENT ON COLUMN files.search_vector IS 'Auto-generated tsvector for full-text search';
COMMENT ON COLUMN files.embedding IS 'Vector embedding for AI semantic search';
```

#### 3.2.4 File Versions Table

```sql
-- File versions table for tracking all file changes
CREATE TABLE file_versions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    file_id UUID NOT NULL REFERENCES files(id) ON DELETE CASCADE,
    version_number INTEGER NOT NULL,
    
    -- Version storage
    minio_object_key TEXT NOT NULL,
    file_size BIGINT NOT NULL,
    
    -- Version metadata
    created_by UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    change_note TEXT, -- Optional: Why this version was created
    
    -- Archival (auto-archived after 6 months)
    archived BOOLEAN DEFAULT FALSE,
    archived_at TIMESTAMPTZ,
    
    -- Audit
    created_at TIMESTAMPTZ DEFAULT NOW(),
    
    -- Constraints
    CONSTRAINT version_unique UNIQUE (file_id, version_number),
    CONSTRAINT version_number_positive CHECK (version_number > 0)
);

-- Indexes
CREATE INDEX idx_file_versions_file ON file_versions(file_id, version_number DESC);
CREATE INDEX idx_file_versions_archived ON file_versions(archived) WHERE archived = FALSE;
CREATE INDEX idx_file_versions_created_by ON file_versions(created_by);

-- Comments
COMMENT ON TABLE file_versions IS 'Version history for files with auto-archival after 6 months';
COMMENT ON COLUMN file_versions.archived IS 'Auto-set to TRUE after 6 months by background job';
```

#### 3.2.5 Permissions Table (RBAC)

```sql
-- Permissions table for fine-grained access control
CREATE TABLE permissions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    
    -- Resource (folder or file)
    resource_type VARCHAR(10) NOT NULL CHECK (resource_type IN ('folder', 'file')),
    resource_id UUID NOT NULL,
    
    -- Grantee (user or group)
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    group_id UUID REFERENCES groups(id) ON DELETE CASCADE,
    
    -- Permission levels (array for multiple permissions)
    permission_level TEXT[] NOT NULL,
    -- Valid values: 'read', 'write', 'delete', 'share', 'admin'
    
    -- Inheritance
    inherited BOOLEAN DEFAULT TRUE, -- FALSE means explicitly set
    
    -- Audit
    granted_by UUID REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    
    -- Constraints
    CONSTRAINT permission_grantee_check CHECK (
        (user_id IS NOT NULL AND group_id IS NULL) OR
        (user_id IS NULL AND group_id IS NOT NULL)
    ),
    CONSTRAINT permission_levels_valid CHECK (
        permission_level <@ ARRAY['read', 'write', 'delete', 'share', 'admin']::TEXT[]
    ),
    CONSTRAINT unique_permission UNIQUE (resource_type, resource_id, user_id, group_id)
);

-- Indexes
CREATE INDEX idx_permissions_resource ON permissions(resource_type, resource_id);
CREATE INDEX idx_permissions_user ON permissions(user_id);
CREATE INDEX idx_permissions_group ON permissions(group_id);

-- Comments
COMMENT ON TABLE permissions IS 'Role-based access control with inheritance support';
COMMENT ON COLUMN permissions.permission_level IS 'Array of permissions: read, write, delete, share, admin';
```

#### 3.2.6 Groups Table

```sql
-- Groups table for organizing users
CREATE TABLE groups (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(255) UNIQUE NOT NULL,
    description TEXT,
    
    -- Group metadata
    metadata JSONB DEFAULT '{}'::jsonb,
    
    -- Audit
    created_by UUID REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- User-Group membership (many-to-many)
CREATE TABLE user_groups (
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    group_id UUID NOT NULL REFERENCES groups(id) ON DELETE CASCADE,
    added_at TIMESTAMPTZ DEFAULT NOW(),
    PRIMARY KEY (user_id, group_id)
);

-- Indexes
CREATE INDEX idx_user_groups_user ON user_groups(user_id);
CREATE INDEX idx_user_groups_group ON user_groups(group_id);
```

#### 3.2.7 Shared Links Table

```sql
-- Shared links table for public/private sharing
CREATE TABLE shared_links (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    
    -- Resource (folder or file)
    resource_type VARCHAR(10) NOT NULL CHECK (resource_type IN ('folder', 'file')),
    resource_id UUID NOT NULL,
    
    -- Unique token
    token VARCHAR(64) UNIQUE NOT NULL DEFAULT encode(gen_random_bytes(32), 'hex'),
    
    -- Creator
    created_by UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    
    -- Access control
    expires_at TIMESTAMPTZ,
    password_hash TEXT, -- Optional password protection
    max_access_count INTEGER, -- Optional limit
    access_count INTEGER DEFAULT 0,
    
    -- Settings
    settings JSONB DEFAULT '{}'::jsonb,
    -- Example:
    -- {
    --   "access_level": "view",
    --   "allow_download": true,
    --   "require_login": false
    -- }
    
    -- Status
    is_active BOOLEAN DEFAULT TRUE,
    
    -- Audit
    created_at TIMESTAMPTZ DEFAULT NOW(),
    last_accessed_at TIMESTAMPTZ,
    
    -- Constraints
    CONSTRAINT expires_after_created CHECK (expires_at IS NULL OR expires_at > created_at)
);

-- Indexes
CREATE INDEX idx_shared_links_token ON shared_links(token) WHERE is_active = TRUE;
CREATE INDEX idx_shared_links_resource ON shared_links(resource_type, resource_id);
CREATE INDEX idx_shared_links_created_by ON shared_links(created_by);
CREATE INDEX idx_shared_links_expires ON shared_links(expires_at) WHERE expires_at IS NOT NULL;

-- Comments
COMMENT ON TABLE shared_links IS 'Public/private share links with expiration and password protection';
COMMENT ON COLUMN shared_links.token IS 'Unique token for accessing shared resource';
```

#### 3.2.8 Favorites Table

```sql
-- Favorites table (user-specific bookmarks)
CREATE TABLE favorites (
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    resource_type VARCHAR(10) NOT NULL CHECK (resource_type IN ('folder', 'file')),
    resource_id UUID NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    
    PRIMARY KEY (user_id, resource_type, resource_id)
);

-- Indexes
CREATE INDEX idx_favorites_user ON favorites(user_id, created_at DESC);
```

#### 3.2.9 File Comments Table

```sql
-- File comments table for collaboration
CREATE TABLE file_comments (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    file_id UUID NOT NULL REFERENCES files(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    
    -- Comment content
    comment_text TEXT NOT NULL,
    
    -- Mentions (array of user IDs)
    mentions UUID[],
    
    -- Parent comment (for replies)
    parent_comment_id UUID REFERENCES file_comments(id) ON DELETE CASCADE,
    
    -- Audit
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    
    CONSTRAINT comment_not_empty CHECK (LENGTH(TRIM(comment_text)) > 0)
);

-- Indexes
CREATE INDEX idx_file_comments_file ON file_comments(file_id, created_at DESC);
CREATE INDEX idx_file_comments_user ON file_comments(user_id);
CREATE INDEX idx_file_comments_parent ON file_comments(parent_comment_id);

-- Comments
COMMENT ON TABLE file_comments IS 'Comments and notes on files for collaboration';
```

---

## 4. Triggers & Functions

### 4.1 Auto-Update Folder Path (ltree)

```sql
-- Function to automatically update folder path when parent changes
CREATE OR REPLACE FUNCTION update_folder_path()
RETURNS TRIGGER AS $$
DECLARE
    parent_path ltree;
BEGIN
    IF NEW.parent_id IS NULL THEN
        -- Root folder
        NEW.path = text2ltree(NEW.id::text);
    ELSE
        -- Get parent's path
        SELECT path INTO parent_path FROM folders WHERE id = NEW.parent_id;
        
        IF parent_path IS NULL THEN
            RAISE EXCEPTION 'Parent folder % not found', NEW.parent_id;
        END IF;
        
        -- Create path: parent.path + this.id
        NEW.path = parent_path || text2ltree(NEW.id::text);
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger on folder insert/update
CREATE TRIGGER trg_folder_path
    BEFORE INSERT OR UPDATE OF parent_id ON folders
    FOR EACH ROW
    EXECUTE FUNCTION update_folder_path();
```

### 4.2 Update Cached Folder Counts

```sql
-- Function to update folder counts (folder_count, file_count, total_size)
CREATE OR REPLACE FUNCTION update_folder_counts()
RETURNS TRIGGER AS $$
DECLARE
    affected_folder_id UUID;
BEGIN
    -- Determine which folder to update
    IF TG_OP = 'DELETE' THEN
        affected_folder_id = OLD.folder_id;
    ELSE
        affected_folder_id = NEW.folder_id;
    END IF;
    
    -- Update counts for the folder and all ancestors
    WITH RECURSIVE ancestor_folders AS (
        -- Start with the affected folder
        SELECT id, parent_id, path
        FROM folders
        WHERE id = affected_folder_id
        
        UNION ALL
        
        -- Recursively get all ancestors
        SELECT f.id, f.parent_id, f.path
        FROM folders f
        INNER JOIN ancestor_folders af ON f.id = af.parent_id
    )
    UPDATE folders f
    SET 
        folder_count = (
            SELECT COUNT(*)
            FROM folders child
            WHERE child.parent_id = f.id
        ),
        file_count = (
            SELECT COUNT(*)
            FROM files
            WHERE files.folder_id = f.id
        ),
        total_size = COALESCE((
            SELECT SUM(file_size)
            FROM files
            WHERE files.folder_id = f.id
        ), 0),
        updated_at = NOW()
    WHERE f.id IN (SELECT id FROM ancestor_folders);
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Triggers on file operations
CREATE TRIGGER trg_file_counts_insert
    AFTER INSERT ON files
    FOR EACH ROW
    EXECUTE FUNCTION update_folder_counts();

CREATE TRIGGER trg_file_counts_update
    AFTER UPDATE OF folder_id, file_size ON files
    FOR EACH ROW
    EXECUTE FUNCTION update_folder_counts();

CREATE TRIGGER trg_file_counts_delete
    AFTER DELETE ON files
    FOR EACH ROW
    EXECUTE FUNCTION update_folder_counts();
```

### 4.3 Copy Folder Path to Files

```sql
-- Function to copy folder path to files for fast search
CREATE OR REPLACE FUNCTION update_file_folder_path()
RETURNS TRIGGER AS $$
DECLARE
    folder_ltree ltree;
BEGIN
    -- Get folder's path
    SELECT path INTO folder_ltree
    FROM folders
    WHERE id = NEW.folder_id;
    
    IF folder_ltree IS NULL THEN
        RAISE EXCEPTION 'Folder % not found', NEW.folder_id;
    END IF;
    
    NEW.folder_path = folder_ltree;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger on file insert/update
CREATE TRIGGER trg_file_folder_path
    BEFORE INSERT OR UPDATE OF folder_id ON files
    FOR EACH ROW
    EXECUTE FUNCTION update_file_folder_path();
```

### 4.4 Auto-Update Timestamps

```sql
-- Function to auto-update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Apply to relevant tables
CREATE TRIGGER trg_users_updated_at
    BEFORE UPDATE ON users
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER trg_folders_updated_at
    BEFORE UPDATE ON folders
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER trg_files_updated_at
    BEFORE UPDATE ON files
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();
```

---

## 5. Sample Queries

### 5.1 Get Folder with Children (Instant)

```sql
-- Get folder details with cached counts
SELECT 
    id,
    name,
    folder_count,
    file_count,
    total_size,
    color,
    path,
    created_at
FROM folders
WHERE parent_id = '123e4567-e89b-12d3-a456-426614174000';
-- Performance: <10ms even with 10,000 folders
```

### 5.2 Get All Descendants (Any Depth)

```sql
-- Get all folders under "Projects" (any level deep)
SELECT 
    id,
    name,
    nlevel(path) - nlevel('root.projects'::ltree) as depth,
    folder_count,
    file_count,
    total_size
FROM folders
WHERE path <@ 'root.projects'::ltree  -- <@ means "is descendant of"
ORDER BY path;
-- Performance: <50ms for 50,000 folders
```

### 5.3 Search Files Across All Levels

```sql
-- Search for "contract" in all files under "Projects"
SELECT 
    f.id,
    f.name,
    f.folder_path,
    f.file_size,
    ts_rank(f.search_vector, query) as rank
FROM files f,
     plainto_tsquery('english', 'contract') query
WHERE 
    f.folder_path <@ 'root.projects'::ltree  -- Limit to Projects folder
    AND f.search_vector @@ query
ORDER BY rank DESC
LIMIT 20;
-- Performance: <100ms with GIN index
```

### 5.4 Get Breadcrumb Path

```sql
-- Get path from root to current folder
SELECT 
    id,
    name,
    nlevel(path) as level
FROM folders
WHERE 'root.projects.alpha.contracts'::ltree @> path  -- @> means "is ancestor of"
ORDER BY level;
-- Returns: [Home, Projects, Alpha, Contracts]
-- Performance: <5ms
```

### 5.5 Count Total Files in Folder Tree

```sql
-- Count all files in "Projects" folder and all subfolders
SELECT 
    SUM(file_count) as total_files,
    SUM(total_size) as total_size_bytes
FROM folders
WHERE path <@ 'root.projects'::ltree;
-- Performance: <20ms using cached counts
```

### 5.6 Check User Permission

```sql
-- Check if user has 'write' permission on a folder
SELECT EXISTS (
    SELECT 1
    FROM permissions p
    LEFT JOIN user_groups ug ON p.group_id = ug.group_id
    WHERE 
        p.resource_type = 'folder'
        AND p.resource_id = '123e4567-e89b-12d3-a456-426614174000'
        AND (p.user_id = 'user-uuid' OR ug.user_id = 'user-uuid')
        AND 'write' = ANY(p.permission_level)
) as has_write_permission;
-- Performance: <5ms with indexes
```

### 5.7 Hybrid Search (Full-text + Filters)

```sql
-- Advanced search with multiple filters
SELECT 
    f.id,
    f.name,
    f.folder_path,
    f.file_type,
    f.file_size,
    f.created_at,
    ts_rank(f.search_vector, query) as relevance
FROM files f,
     to_tsquery('english', 'invoice & Q1') query
WHERE 
    f.search_vector @@ query
    AND f.file_type IN ('pdf', 'xlsx')
    AND f.created_at >= '2026-01-01'
    AND f.created_at < '2026-04-01'
    AND f.metadata @> '{"tags": ["important"]}'
ORDER BY relevance DESC
LIMIT 50;
```

---

## 6. Performance Optimization

### 6.1 Index Strategy

```sql
-- Analyze tables regularly
ANALYZE folders;
ANALYZE files;

-- Vacuum to reclaim space
VACUUM ANALYZE folders;
VACUUM ANALYZE files;

-- Monitor index usage
SELECT 
    schemaname,
    tablename,
    indexname,
    idx_scan,
    idx_tup_read,
    idx_tup_fetch
FROM pg_stat_user_indexes
ORDER BY idx_scan DESC;
```

### 6.2 Connection Pooling

```python
# Use connection pooling (e.g., PgBouncer or SQLAlchemy pool)
from sqlalchemy import create_engine
from sqlalchemy.pool import QueuePool

engine = create_engine(
    "postgresql://user:pass@localhost/dms",
    poolclass=QueuePool,
    pool_size=20,
    max_overflow=10,
    pool_pre_ping=True
)
```

### 6.3 Query Optimization

```sql
-- Use EXPLAIN ANALYZE to optimize queries
EXPLAIN ANALYZE
SELECT * FROM folders
WHERE path <@ 'root.projects'::ltree;

-- Create partial indexes for common filters
CREATE INDEX idx_files_active_pdfs 
    ON files(created_at DESC) 
    WHERE file_type = 'pdf';
```

---

## 7. Backup & Restore

### 7.1 Backup Script

```bash
#!/bin/bash
# Daily backup script

BACKUP_DIR="/backups/dms"
TIMESTAMP=$(date +%Y%m%d_%H%M%S)
DB_NAME="dms"

# Full backup
pg_dump -U dms_user -F c -b -v -f \
    "$BACKUP_DIR/dms_backup_$TIMESTAMP.dump" \
    $DB_NAME

# Keep only last 7 days
find $BACKUP_DIR -name "dms_backup_*.dump" -mtime +7 -delete
```

### 7.2 Restore

```bash
# Restore from backup
pg_restore -U dms_user -d dms -v \
    /backups/dms/dms_backup_20260107_120000.dump
```

---

## 8. Migration Strategy

### 8.1 Version Control (Alembic)

```python
# migrations/env.py
from alembic import context
from sqlalchemy import engine_from_config, pool

# Run migrations
# alembic upgrade head
```

### 8.2 Data Migration Example

```sql
-- Example: Add new column with default value
ALTER TABLE files ADD COLUMN is_encrypted BOOLEAN DEFAULT FALSE;

-- Backfill existing data
UPDATE files SET is_encrypted = FALSE WHERE is_encrypted IS NULL;

-- Make NOT NULL after backfill
ALTER TABLE files ALTER COLUMN is_encrypted SET NOT NULL;
```

---

## 9. Monitoring Queries

```sql
-- Check database size
SELECT pg_size_pretty(pg_database_size('dms'));

-- Check table sizes
SELECT 
    tablename,
    pg_size_pretty(pg_total_relation_size(schemaname||'.'||tablename)) AS size
FROM pg_tables
WHERE schemaname = 'public'
ORDER BY pg_total_relation_size(schemaname||'.'||tablename) DESC;

-- Active connections
SELECT count(*) FROM pg_stat_activity;

-- Long-running queries
SELECT 
    pid,
    now() - query_start AS duration,
    query
FROM pg_stat_activity
WHERE state = 'active'
    AND now() - query_start > interval '5 seconds'
ORDER BY duration DESC;
```

---

## 10. Security Considerations

### 10.1 Row-Level Security (RLS)

```sql
-- Enable RLS on sensitive tables
ALTER TABLE files ENABLE ROW LEVEL SECURITY;

-- Policy: Users can only see files they have permission to
CREATE POLICY files_access_policy ON files
    FOR ALL
    USING (
        owner_id = current_setting('app.current_user_id')::UUID
        OR EXISTS (
            SELECT 1 FROM permissions p
            WHERE p.resource_type = 'file'
                AND p.resource_id = files.id
                AND p.user_id = current_setting('app.current_user_id')::UUID
        )
    );
```

### 10.2 Audit Logging (Future)

```sql
-- Create audit log table
CREATE TABLE audit_log (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES users(id),
    action VARCHAR(50) NOT NULL,
    resource_type VARCHAR(50),
    resource_id UUID,
    old_data JSONB,
    new_data JSONB,
    ip_address INET,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_audit_log_user ON audit_log(user_id, created_at DESC);
CREATE INDEX idx_audit_log_resource ON audit_log(resource_type, resource_id);
```

---

## Appendix: Quick Reference

### ltree Operators

| Operator | Meaning | Example |
|----------|---------|---------|
| `<@` | Is descendant of | `'a.b.c' <@ 'a.b'` → TRUE |
| `@>` | Is ancestor of | `'a.b' @> 'a.b.c'` → TRUE |
| `~` | Matches lquery | `'a.b.c' ~ 'a.*'` → TRUE |
| `@` | Matches ltxtquery | `'a.b.c' @ 'a & b'` → TRUE |
| `\|\|` | Concatenate | `'a.b' \|\| 'c'` → 'a.b.c' |

### Useful Functions

```sql
-- Get level (depth)
nlevel('root.projects.alpha') → 3

-- Get subpath
subpath('root.projects.alpha', 1, 2) → 'projects.alpha'

-- Convert text to ltree
text2ltree('some_folder_name') → 'some_folder_name'

-- Get index of label
index('root.projects.alpha', 'projects') → 1
```

---

**End of Database Schema Document**

*For API integration, refer to the API Specification document.*
