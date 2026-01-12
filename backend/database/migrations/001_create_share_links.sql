-- ============================================================================
-- Migration: 001_create_share_links
-- Description: Creates the share_links table for the Share Links feature
-- Date: 2026-01-12
-- ============================================================================

-- Drop the old shared_links table if it exists (from init.sql)
-- We're replacing it with a new structure that matches our Entity
DROP TABLE IF EXISTS shared_links CASCADE;

-- ============================================================================
-- Create share_links table
-- ============================================================================
-- This table stores share links for files and folders.
-- Features:
-- - Token-based access (secure random token)
-- - Permission levels: view, download, edit
-- - Optional password protection (BCrypt hashed)
-- - Expiration date support
-- - Maximum access count limits
-- - Access tracking (count and last accessed)

CREATE TABLE share_links (
    -- Primary key
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),

    -- Unique access token (URL-safe base64, 43 chars)
    token VARCHAR(64) UNIQUE NOT NULL,

    -- Resource being shared
    resource_type VARCHAR(20) NOT NULL CHECK (resource_type IN ('file', 'folder')),
    resource_id UUID NOT NULL,

    -- Creator (foreign key to users)
    created_by UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,

    -- Permission level
    permission VARCHAR(20) NOT NULL DEFAULT 'view' CHECK (permission IN ('view', 'download', 'edit')),

    -- Password protection (BCrypt hash)
    password_hash VARCHAR(255),

    -- Expiration settings
    expires_at TIMESTAMPTZ,
    max_access_count INTEGER,

    -- Access tracking
    access_count INTEGER NOT NULL DEFAULT 0,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,

    -- Optional custom name for the link
    name VARCHAR(255),

    -- Timestamps
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    last_accessed_at TIMESTAMPTZ,

    -- Constraints
    CONSTRAINT share_expires_after_created CHECK (expires_at IS NULL OR expires_at > created_at),
    CONSTRAINT share_max_access_positive CHECK (max_access_count IS NULL OR max_access_count > 0),
    CONSTRAINT share_access_count_non_negative CHECK (access_count >= 0)
);

-- ============================================================================
-- Indexes
-- ============================================================================

-- Fast token lookup (most common query for public access)
CREATE INDEX idx_share_links_token ON share_links(token) WHERE is_active = TRUE;

-- Find all shares for a resource
CREATE INDEX idx_share_links_resource ON share_links(resource_type, resource_id);

-- Find all shares by a user
CREATE INDEX idx_share_links_created_by ON share_links(created_by);

-- Find expired shares (for cleanup jobs)
CREATE INDEX idx_share_links_expires ON share_links(expires_at) WHERE expires_at IS NOT NULL AND is_active = TRUE;

-- Find active shares
CREATE INDEX idx_share_links_active ON share_links(is_active) WHERE is_active = TRUE;

-- ============================================================================
-- Comments
-- ============================================================================

COMMENT ON TABLE share_links IS 'Share links for files and folders with access control';
COMMENT ON COLUMN share_links.token IS 'Unique URL-safe token for accessing shared resource';
COMMENT ON COLUMN share_links.resource_type IS 'Type of resource: file or folder';
COMMENT ON COLUMN share_links.permission IS 'Access level: view (preview only), download (can download), edit (full access)';
COMMENT ON COLUMN share_links.password_hash IS 'BCrypt hashed password for protected links';
COMMENT ON COLUMN share_links.max_access_count IS 'Maximum number of times link can be accessed (NULL = unlimited)';
COMMENT ON COLUMN share_links.access_count IS 'Number of times link has been accessed';

-- ============================================================================
-- End of migration
-- ============================================================================
