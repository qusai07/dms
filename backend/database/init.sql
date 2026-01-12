-- ============================================================================
-- Document Management System (DMS) - Database Initialization
-- ============================================================================
-- Version: 1.0
-- Database: PostgreSQL 16+
--
-- This script creates the complete database schema for the DMS application.
-- Run this script once to initialize a fresh database.
-- ============================================================================

-- ============================================================================
-- SECTION 1: EXTENSIONS
-- ============================================================================
-- Enable required PostgreSQL extensions for:
-- - uuid-ossp: UUID generation for primary keys
-- - ltree: Hierarchical folder path queries (10-100x faster than recursive CTEs)
-- - pgcrypto: Password hashing and secure token generation
-- - pg_trgm: Fuzzy text search and similarity matching

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "ltree";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";
CREATE EXTENSION IF NOT EXISTS "pg_trgm";

-- Set timezone to UTC for consistent timestamps
SET timezone = 'UTC';

-- ============================================================================
-- SECTION 2: CORE TABLES
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 2.1 Users Table
-- ----------------------------------------------------------------------------
-- System users with authentication and role-based access.
-- Roles: admin, manager, user, guest
-- Preferences stored as flexible JSONB for theme, language, etc.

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

-- Indexes for users table
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_role ON users(role);
CREATE INDEX idx_users_active ON users(is_active) WHERE is_active = TRUE;

COMMENT ON TABLE users IS 'System users with authentication and role-based access';
COMMENT ON COLUMN users.preferences IS 'JSONB field for flexible user preferences';

-- ----------------------------------------------------------------------------
-- 2.2 Groups Table
-- ----------------------------------------------------------------------------
-- Groups for organizing users and assigning bulk permissions.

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

-- ----------------------------------------------------------------------------
-- 2.3 User-Groups Junction Table
-- ----------------------------------------------------------------------------
-- Many-to-many relationship between users and groups.

CREATE TABLE user_groups (
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    group_id UUID NOT NULL REFERENCES groups(id) ON DELETE CASCADE,
    added_at TIMESTAMPTZ DEFAULT NOW(),
    PRIMARY KEY (user_id, group_id)
);

-- Indexes for user_groups
CREATE INDEX idx_user_groups_user ON user_groups(user_id);
CREATE INDEX idx_user_groups_group ON user_groups(group_id);

-- ----------------------------------------------------------------------------
-- 2.4 Folders Table
-- ----------------------------------------------------------------------------
-- Hierarchical folder structure using ltree for fast traversal.
-- The 'path' column stores materialized paths like 'root.projects.alpha'.
-- Cached counts (folder_count, file_count, total_size) are updated by triggers.

CREATE TABLE folders (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(255) NOT NULL,

    -- Hierarchy
    parent_id UUID REFERENCES folders(id) ON DELETE CASCADE,
    path ltree NOT NULL,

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

    -- Audit fields
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),

    -- Constraints
    CONSTRAINT folder_path_unique UNIQUE (path),
    CONSTRAINT folder_color_format CHECK (color ~* '^#[0-9A-Fa-f]{6}$'),
    CONSTRAINT folder_name_not_empty CHECK (LENGTH(TRIM(name)) > 0)
);

-- Indexes for folders table
CREATE INDEX idx_folders_parent ON folders(parent_id);
CREATE INDEX idx_folders_owner ON folders(owner_id);
CREATE INDEX idx_folders_path_gist ON folders USING GIST (path);
CREATE INDEX idx_folders_path_btree ON folders USING BTREE (path);
CREATE INDEX idx_folders_metadata_gin ON folders USING GIN (metadata);
CREATE INDEX idx_folders_created_at ON folders(created_at DESC);

COMMENT ON TABLE folders IS 'Hierarchical folder structure using ltree for fast traversal';
COMMENT ON COLUMN folders.path IS 'Materialized path using ltree for O(log n) queries';
COMMENT ON COLUMN folders.folder_count IS 'Cached count of direct child folders';
COMMENT ON COLUMN folders.file_count IS 'Cached count of direct child files';

-- ----------------------------------------------------------------------------
-- 2.5 Files Table
-- ----------------------------------------------------------------------------
-- Files with versioning, full-text search, and AI vector support.
-- folder_path is denormalized from folders.path for fast multi-level search.
-- search_vector is auto-generated for full-text search.

CREATE TABLE files (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(512) NOT NULL,

    -- Folder relationship
    folder_id UUID NOT NULL REFERENCES folders(id) ON DELETE CASCADE,
    folder_path ltree NOT NULL,

    -- Ownership
    owner_id UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,

    -- File storage (MinIO)
    minio_object_key TEXT NOT NULL,
    version_number INTEGER DEFAULT 1,

    -- File properties
    file_type VARCHAR(50),
    file_size BIGINT NOT NULL,
    mime_type VARCHAR(255),

    -- Preview support
    thumbnail_key TEXT,
    content_hash VARCHAR(64),

    -- Metadata (flexible JSONB)
    metadata JSONB DEFAULT '{}'::jsonb,

    -- Full-text search (auto-generated)
    search_vector tsvector GENERATED ALWAYS AS (
        setweight(to_tsvector('english', COALESCE(name, '')), 'A') ||
        setweight(to_tsvector('english', COALESCE(metadata->>'description', '')), 'B') ||
        setweight(to_tsvector('english', COALESCE(metadata->>'tags', '')), 'C')
    ) STORED,

    -- Audit fields
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),

    -- Constraints
    CONSTRAINT file_name_not_empty CHECK (LENGTH(TRIM(name)) > 0),
    CONSTRAINT file_size_positive CHECK (file_size > 0)
);

-- Indexes for files table
CREATE INDEX idx_files_folder ON files(folder_id);
CREATE INDEX idx_files_owner ON files(owner_id);
CREATE INDEX idx_files_folder_path_gist ON files USING GIST (folder_path);
CREATE INDEX idx_files_search_gin ON files USING GIN (search_vector);
CREATE INDEX idx_files_metadata_gin ON files USING GIN (metadata);
CREATE INDEX idx_files_type ON files(file_type);
CREATE INDEX idx_files_created_at ON files(created_at DESC);

COMMENT ON TABLE files IS 'Files with versioning, full-text search, and AI vector support';
COMMENT ON COLUMN files.folder_path IS 'Denormalized ltree path for fast multi-level search';
COMMENT ON COLUMN files.search_vector IS 'Auto-generated tsvector for full-text search';

-- ----------------------------------------------------------------------------
-- 2.6 File Versions Table
-- ----------------------------------------------------------------------------
-- Version history for files with auto-archival after 6 months.

CREATE TABLE file_versions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    file_id UUID NOT NULL REFERENCES files(id) ON DELETE CASCADE,
    version_number INTEGER NOT NULL,

    -- Version storage
    minio_object_key TEXT NOT NULL,
    file_size BIGINT NOT NULL,

    -- Version metadata
    created_by UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    change_note TEXT,

    -- Archival (auto-archived after 6 months)
    archived BOOLEAN DEFAULT FALSE,
    archived_at TIMESTAMPTZ,

    -- Audit
    created_at TIMESTAMPTZ DEFAULT NOW(),

    -- Constraints
    CONSTRAINT version_unique UNIQUE (file_id, version_number),
    CONSTRAINT version_number_positive CHECK (version_number > 0)
);

-- Indexes for file_versions
CREATE INDEX idx_file_versions_file ON file_versions(file_id, version_number DESC);
CREATE INDEX idx_file_versions_archived ON file_versions(archived) WHERE archived = FALSE;
CREATE INDEX idx_file_versions_created_by ON file_versions(created_by);

COMMENT ON TABLE file_versions IS 'Version history for files with auto-archival after 6 months';
COMMENT ON COLUMN file_versions.archived IS 'Auto-set to TRUE after 6 months by background job';

-- ----------------------------------------------------------------------------
-- 2.7 Permissions Table
-- ----------------------------------------------------------------------------
-- Role-based access control with inheritance support.
-- Permissions can be granted to users or groups.
-- Valid levels: read, write, delete, share, admin

CREATE TABLE permissions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),

    -- Resource (folder or file)
    resource_type VARCHAR(10) NOT NULL CHECK (resource_type IN ('folder', 'file')),
    resource_id UUID NOT NULL,

    -- Grantee (user or group - exactly one must be set)
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    group_id UUID REFERENCES groups(id) ON DELETE CASCADE,

    -- Permission levels (array for multiple permissions)
    permission_level TEXT[] NOT NULL,

    -- Inheritance
    inherited BOOLEAN DEFAULT TRUE,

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

-- Indexes for permissions
CREATE INDEX idx_permissions_resource ON permissions(resource_type, resource_id);
CREATE INDEX idx_permissions_user ON permissions(user_id);
CREATE INDEX idx_permissions_group ON permissions(group_id);

COMMENT ON TABLE permissions IS 'Role-based access control with inheritance support';
COMMENT ON COLUMN permissions.permission_level IS 'Array of permissions: read, write, delete, share, admin';

-- ----------------------------------------------------------------------------
-- 2.8 Shared Links Table
-- ----------------------------------------------------------------------------
-- Public/private share links with expiration and password protection.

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
    password_hash TEXT,
    max_access_count INTEGER,
    access_count INTEGER DEFAULT 0,

    -- Settings
    settings JSONB DEFAULT '{}'::jsonb,

    -- Status
    is_active BOOLEAN DEFAULT TRUE,

    -- Audit
    created_at TIMESTAMPTZ DEFAULT NOW(),
    last_accessed_at TIMESTAMPTZ,

    -- Constraints
    CONSTRAINT expires_after_created CHECK (expires_at IS NULL OR expires_at > created_at)
);

-- Indexes for shared_links
CREATE INDEX idx_shared_links_token ON shared_links(token) WHERE is_active = TRUE;
CREATE INDEX idx_shared_links_resource ON shared_links(resource_type, resource_id);
CREATE INDEX idx_shared_links_created_by ON shared_links(created_by);
CREATE INDEX idx_shared_links_expires ON shared_links(expires_at) WHERE expires_at IS NOT NULL;

COMMENT ON TABLE shared_links IS 'Public/private share links with expiration and password protection';
COMMENT ON COLUMN shared_links.token IS 'Unique token for accessing shared resource';

-- ----------------------------------------------------------------------------
-- 2.9 Favorites Table
-- ----------------------------------------------------------------------------
-- User-specific bookmarks for folders and files.

CREATE TABLE favorites (
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    resource_type VARCHAR(10) NOT NULL CHECK (resource_type IN ('folder', 'file')),
    resource_id UUID NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW(),

    PRIMARY KEY (user_id, resource_type, resource_id)
);

-- Indexes for favorites
CREATE INDEX idx_favorites_user ON favorites(user_id, created_at DESC);

-- ----------------------------------------------------------------------------
-- 2.10 File Comments Table
-- ----------------------------------------------------------------------------
-- Comments and notes on files for collaboration.
-- Supports replies via parent_comment_id and mentions via UUID array.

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

-- Indexes for file_comments
CREATE INDEX idx_file_comments_file ON file_comments(file_id, created_at DESC);
CREATE INDEX idx_file_comments_user ON file_comments(user_id);
CREATE INDEX idx_file_comments_parent ON file_comments(parent_comment_id);

COMMENT ON TABLE file_comments IS 'Comments and notes on files for collaboration';


-- ============================================================================
-- SECTION 3: TRIGGERS AND FUNCTIONS
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 3.1 Auto-Update Folder Path (ltree)
-- ----------------------------------------------------------------------------
-- PURPOSE: Automatically generates and updates the ltree path for folders.
--
-- HOW IT WORKS:
-- - For root folders (parent_id IS NULL): path = folder's own UUID
-- - For child folders: path = parent's path + folder's UUID
--
-- WHEN IT FIRES: Before INSERT or UPDATE of parent_id on folders table

CREATE OR REPLACE FUNCTION update_folder_path()
RETURNS TRIGGER AS $$
DECLARE
    parent_path ltree;
BEGIN
    IF NEW.parent_id IS NULL THEN
        -- Root folder: path is just the folder's own ID
        NEW.path = text2ltree(REPLACE(NEW.id::text, '-', '_'));
    ELSE
        -- Child folder: get parent's path and append this folder's ID
        SELECT path INTO parent_path FROM folders WHERE id = NEW.parent_id;

        IF parent_path IS NULL THEN
            RAISE EXCEPTION 'Parent folder % not found', NEW.parent_id;
        END IF;

        -- Create path: parent.path + this.id (with hyphens replaced by underscores for ltree)
        NEW.path = parent_path || text2ltree(REPLACE(NEW.id::text, '-', '_'));
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger fires before INSERT or when parent_id changes
CREATE TRIGGER trg_folder_path
    BEFORE INSERT OR UPDATE OF parent_id ON folders
    FOR EACH ROW
    EXECUTE FUNCTION update_folder_path();

-- ----------------------------------------------------------------------------
-- 3.2 Update Cached Folder Counts
-- ----------------------------------------------------------------------------
-- PURPOSE: Keeps folder statistics (folder_count, file_count, total_size) in sync.
--
-- HOW IT WORKS:
-- - When files are added/removed/moved, recalculates counts for affected folder
-- - Updates all ancestor folders up to root
--
-- WHEN IT FIRES: After INSERT, UPDATE of folder_id/file_size, or DELETE on files

CREATE OR REPLACE FUNCTION update_folder_counts()
RETURNS TRIGGER AS $$
DECLARE
    affected_folder_id UUID;
    old_folder_id UUID;
BEGIN
    -- Determine which folder(s) to update
    IF TG_OP = 'DELETE' THEN
        affected_folder_id = OLD.folder_id;
    ELSIF TG_OP = 'UPDATE' AND OLD.folder_id != NEW.folder_id THEN
        -- File moved to different folder - update both old and new
        old_folder_id = OLD.folder_id;
        affected_folder_id = NEW.folder_id;
    ELSE
        affected_folder_id = NEW.folder_id;
    END IF;

    -- Update counts for the affected folder and all its ancestors
    WITH RECURSIVE ancestor_folders AS (
        -- Start with the affected folder
        SELECT id, parent_id
        FROM folders
        WHERE id = affected_folder_id

        UNION ALL

        -- Recursively get all ancestors
        SELECT f.id, f.parent_id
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

    -- If file was moved, also update the old folder's ancestors
    IF old_folder_id IS NOT NULL THEN
        WITH RECURSIVE ancestor_folders AS (
            SELECT id, parent_id
            FROM folders
            WHERE id = old_folder_id

            UNION ALL

            SELECT f.id, f.parent_id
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
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Triggers for file operations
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

-- ----------------------------------------------------------------------------
-- 3.3 Update Folder Counts on Subfolder Changes
-- ----------------------------------------------------------------------------
-- PURPOSE: Updates parent folder's folder_count when subfolders are added/removed.
--
-- WHEN IT FIRES: After INSERT or DELETE on folders

CREATE OR REPLACE FUNCTION update_parent_folder_count()
RETURNS TRIGGER AS $$
DECLARE
    affected_parent_id UUID;
BEGIN
    IF TG_OP = 'DELETE' THEN
        affected_parent_id = OLD.parent_id;
    ELSE
        affected_parent_id = NEW.parent_id;
    END IF;

    -- Update the parent folder's folder_count if parent exists
    IF affected_parent_id IS NOT NULL THEN
        UPDATE folders
        SET
            folder_count = (
                SELECT COUNT(*)
                FROM folders child
                WHERE child.parent_id = affected_parent_id
            ),
            updated_at = NOW()
        WHERE id = affected_parent_id;
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_subfolder_count_insert
    AFTER INSERT ON folders
    FOR EACH ROW
    EXECUTE FUNCTION update_parent_folder_count();

CREATE TRIGGER trg_subfolder_count_delete
    AFTER DELETE ON folders
    FOR EACH ROW
    EXECUTE FUNCTION update_parent_folder_count();

-- ----------------------------------------------------------------------------
-- 3.4 Copy Folder Path to Files
-- ----------------------------------------------------------------------------
-- PURPOSE: Denormalizes the folder's ltree path to the file for fast search.
--
-- HOW IT WORKS:
-- - Copies the parent folder's path to the file's folder_path column
-- - This allows searching files across any level without joins
--
-- WHEN IT FIRES: Before INSERT or UPDATE of folder_id on files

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

-- ----------------------------------------------------------------------------
-- 3.5 Auto-Update Timestamps
-- ----------------------------------------------------------------------------
-- PURPOSE: Automatically updates the updated_at column on row modifications.
--
-- WHEN IT FIRES: Before UPDATE on users, folders, files, groups, file_comments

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

CREATE TRIGGER trg_groups_updated_at
    BEFORE UPDATE ON groups
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER trg_file_comments_updated_at
    BEFORE UPDATE ON file_comments
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();


-- ============================================================================
-- SECTION 4: SEED DATA
-- ============================================================================
-- Initial data for testing and development.
-- Passwords are hashed using pgcrypto's crypt() with bf (bcrypt) algorithm.
-- Default password for all users: "Password123!"

-- ----------------------------------------------------------------------------
-- 4.1 Users (3 users: admin, manager, user)
-- ----------------------------------------------------------------------------

INSERT INTO users (id, email, password_hash, full_name, role, preferences) VALUES
-- Admin user
(
    'a0000000-0000-0000-0000-000000000001',
    'admin@dms.local',
    crypt('Password123!', gen_salt('bf')),
    'System Administrator',
    'admin',
    '{"theme": "dark", "language": "en", "view_mode": "list", "notifications": true}'::jsonb
),
-- Manager user
(
    'a0000000-0000-0000-0000-000000000002',
    'manager@dms.local',
    crypt('Password123!', gen_salt('bf')),
    'Project Manager',
    'manager',
    '{"theme": "light", "language": "en", "view_mode": "grid", "notifications": true}'::jsonb
),
-- Regular user
(
    'a0000000-0000-0000-0000-000000000003',
    'user@dms.local',
    crypt('Password123!', gen_salt('bf')),
    'Regular User',
    'user',
    '{"theme": "light", "language": "ar", "view_mode": "grid", "notifications": false}'::jsonb
);

-- ----------------------------------------------------------------------------
-- 4.2 Groups (2 groups)
-- ----------------------------------------------------------------------------

INSERT INTO groups (id, name, description, created_by) VALUES
(
    'b0000000-0000-0000-0000-000000000001',
    'Engineering',
    'Engineering team members with access to technical documents',
    'a0000000-0000-0000-0000-000000000001'
),
(
    'b0000000-0000-0000-0000-000000000002',
    'Finance',
    'Finance team members with access to financial documents',
    'a0000000-0000-0000-0000-000000000001'
);

-- ----------------------------------------------------------------------------
-- 4.3 User-Group Memberships
-- ----------------------------------------------------------------------------

INSERT INTO user_groups (user_id, group_id) VALUES
-- Manager is in Engineering group
('a0000000-0000-0000-0000-000000000002', 'b0000000-0000-0000-0000-000000000001'),
-- Regular user is in both groups
('a0000000-0000-0000-0000-000000000003', 'b0000000-0000-0000-0000-000000000001'),
('a0000000-0000-0000-0000-000000000003', 'b0000000-0000-0000-0000-000000000002');

-- ----------------------------------------------------------------------------
-- 4.4 Folders (3 levels deep)
-- ----------------------------------------------------------------------------
-- Structure:
--   Documents (root)
--   ├── Projects
--   │   ├── Alpha
--   │   └── Beta
--   └── Reports
--       └── 2026
--   Shared (root)
--   └── Templates

-- Level 1: Root folders
INSERT INTO folders (id, name, parent_id, owner_id, color, metadata) VALUES
(
    'c0000000-0000-0000-0000-000000000001',
    'Documents',
    NULL,
    'a0000000-0000-0000-0000-000000000001',
    '#0078D4',
    '{"description": "Main documents folder", "tags": ["main", "documents"]}'::jsonb
),
(
    'c0000000-0000-0000-0000-000000000002',
    'Shared',
    NULL,
    'a0000000-0000-0000-0000-000000000001',
    '#107C10',
    '{"description": "Shared files and templates", "tags": ["shared", "public"]}'::jsonb
);

-- Level 2: Subfolders
INSERT INTO folders (id, name, parent_id, owner_id, color, metadata) VALUES
(
    'c0000000-0000-0000-0000-000000000003',
    'Projects',
    'c0000000-0000-0000-0000-000000000001',
    'a0000000-0000-0000-0000-000000000002',
    '#5C2D91',
    '{"description": "Project files and documentation", "tags": ["projects"]}'::jsonb
),
(
    'c0000000-0000-0000-0000-000000000004',
    'Reports',
    'c0000000-0000-0000-0000-000000000001',
    'a0000000-0000-0000-0000-000000000002',
    '#D83B01',
    '{"description": "Monthly and quarterly reports", "tags": ["reports", "finance"]}'::jsonb
),
(
    'c0000000-0000-0000-0000-000000000005',
    'Templates',
    'c0000000-0000-0000-0000-000000000002',
    'a0000000-0000-0000-0000-000000000001',
    '#008575',
    '{"description": "Document templates", "tags": ["templates"]}'::jsonb
);

-- Level 3: Deep subfolders
INSERT INTO folders (id, name, parent_id, owner_id, color, metadata) VALUES
(
    'c0000000-0000-0000-0000-000000000006',
    'Alpha',
    'c0000000-0000-0000-0000-000000000003',
    'a0000000-0000-0000-0000-000000000002',
    '#B4009E',
    '{"description": "Project Alpha files", "tags": ["alpha", "active"]}'::jsonb
),
(
    'c0000000-0000-0000-0000-000000000007',
    'Beta',
    'c0000000-0000-0000-0000-000000000003',
    'a0000000-0000-0000-0000-000000000002',
    '#E81123',
    '{"description": "Project Beta files", "tags": ["beta", "planning"]}'::jsonb
),
(
    'c0000000-0000-0000-0000-000000000008',
    '2026',
    'c0000000-0000-0000-0000-000000000004',
    'a0000000-0000-0000-0000-000000000003',
    '#FF8C00',
    '{"description": "2026 annual reports", "tags": ["2026", "annual"]}'::jsonb
);


-- ============================================================================
-- SECTION 5: TRIGGER SUMMARY
-- ============================================================================
--
-- TRIGGER 1: trg_folder_path (update_folder_path)
-- ------------------------------------------------
-- Fires: BEFORE INSERT or UPDATE OF parent_id ON folders
-- Purpose: Auto-generates ltree path for hierarchical queries.
-- - Root folders: path = UUID (with hyphens replaced by underscores)
-- - Child folders: path = parent_path.child_UUID
-- Example: Documents -> Projects -> Alpha becomes:
--   c0...001.c0...003.c0...006
--
-- TRIGGER 2: trg_file_counts_* (update_folder_counts)
-- ---------------------------------------------------
-- Fires: AFTER INSERT, UPDATE OF folder_id/file_size, DELETE ON files
-- Purpose: Maintains cached statistics on folders.
-- - folder_count: number of direct child folders
-- - file_count: number of direct child files
-- - total_size: sum of file sizes in folder
-- Updates propagate up to all ancestor folders.
--
-- TRIGGER 3: trg_subfolder_count_* (update_parent_folder_count)
-- -------------------------------------------------------------
-- Fires: AFTER INSERT or DELETE ON folders
-- Purpose: Updates parent folder's folder_count when subfolders change.
--
-- TRIGGER 4: trg_file_folder_path (update_file_folder_path)
-- ---------------------------------------------------------
-- Fires: BEFORE INSERT or UPDATE OF folder_id ON files
-- Purpose: Copies folder's ltree path to file's folder_path column.
-- This denormalization enables fast multi-level file search using:
--   WHERE folder_path <@ 'root.projects'::ltree
-- Without needing to join with folders table.
--
-- TRIGGER 5: trg_*_updated_at (update_updated_at_column)
-- ------------------------------------------------------
-- Fires: BEFORE UPDATE ON users, folders, files, groups, file_comments
-- Purpose: Automatically sets updated_at = NOW() on any row modification.
--
-- ============================================================================
-- END OF INITIALIZATION SCRIPT
-- ============================================================================
