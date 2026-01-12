/**
 * Type definitions for share link operations.
 */

/**
 * Permission levels for share links.
 */
export type SharePermission = 'view' | 'download' | 'edit';

/**
 * Resource types that can be shared.
 */
export type ShareResourceType = 'file' | 'folder';

/**
 * Request to create a new share link.
 */
export interface CreateShareLinkRequest {
  resourceType: ShareResourceType;
  resourceId: string;
  permission?: SharePermission;
  password?: string;
  expiresAt?: string;
  maxAccessCount?: number;
  name?: string;
}

/**
 * User info for share link creator.
 */
export interface ShareUserInfo {
  id: string;
  fullName: string;
}

/**
 * Response containing share link details.
 */
export interface ShareLinkResponse {
  id: string;
  token: string;
  resourceType: ShareResourceType;
  resourceId: string;
  resourceName: string;
  permission: SharePermission;
  hasPassword: boolean;
  expiresAt?: string;
  maxAccessCount?: number;
  accessCount: number;
  isActive: boolean;
  name?: string;
  shareUrl: string;
  createdAt: string;
  lastAccessedAt?: string;
  createdBy?: ShareUserInfo;
}

/**
 * Request to access a shared resource.
 */
export interface AccessShareRequest {
  password?: string;
}

/**
 * Shared file information.
 */
export interface SharedFileInfo {
  id: string;
  name: string;
  fileType?: string;
  fileSize: number;
  mimeType?: string;
  createdAt: string;
}

/**
 * Shared folder information.
 */
export interface SharedFolderInfo {
  id: string;
  name: string;
  folderCount: number;
  fileCount: number;
  totalSize: number;
  files: SharedFileInfo[];
  subFolders: SharedFolderInfo[];
}

/**
 * Response when accessing a shared resource.
 */
export interface SharedResourceResponse {
  resourceType: ShareResourceType;
  permission: SharePermission;
  file?: SharedFileInfo;
  folder?: SharedFolderInfo;
  downloadUrl?: string;
  previewUrl?: string;
}

/**
 * Request to update a share link.
 */
export interface UpdateShareLinkRequest {
  permission?: SharePermission;
  password?: string;
  removePassword?: boolean;
  expiresAt?: string;
  maxAccessCount?: number;
  isActive?: boolean;
  name?: string;
}

/**
 * List of share links response.
 */
export interface ShareLinksListResponse {
  shareLinks: ShareLinkResponse[];
  totalCount: number;
}

/**
 * Validation result for a share token.
 */
export interface ShareValidationResult {
  valid: boolean;
  requiresPassword: boolean;
}
