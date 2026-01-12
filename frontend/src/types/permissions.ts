/**
 * Type definitions for permissions management.
 */

/**
 * Permission levels that can be assigned to users/groups.
 */
export type PermissionLevel = 'read' | 'write' | 'delete' | 'share' | 'admin';

/**
 * Resource types that can have permissions.
 */
export type ResourceType = 'folder' | 'file';

/**
 * Grantee types for permissions.
 */
export type GranteeType = 'user' | 'group';

/**
 * User information for permissions.
 */
export interface PermissionUser {
  id: string;
  fullName: string;
  email: string;
  avatarUrl?: string;
}

/**
 * Group information for permissions.
 */
export interface PermissionGroup {
  id: string;
  name: string;
  description?: string;
  memberCount: number;
}

/**
 * Unified grantee type (user or group).
 */
export interface Grantee {
  id: string;
  type: GranteeType;
  name: string;
  email?: string;
  avatarUrl?: string;
  memberCount?: number;
}

/**
 * Individual permission entry.
 */
export interface Permission {
  id: string;
  resourceType: ResourceType;
  resourceId: string;
  granteeType: GranteeType;
  granteeId: string;
  grantee: Grantee;
  permissions: PermissionLevel[];
  inherited: boolean;
  inheritedFrom?: {
    id: string;
    name: string;
    type: ResourceType;
  };
  grantedBy: {
    id: string;
    fullName: string;
  };
  createdAt: string;
  updatedAt: string;
}

/**
 * Permissions summary for a resource.
 */
export interface PermissionsSummary {
  resourceType: ResourceType;
  resourceId: string;
  resourceName: string;
  inheritanceEnabled: boolean;
  parentId?: string;
  parentName?: string;
  totalPermissions: number;
  explicitPermissions: number;
  inheritedPermissions: number;
  permissions: Permission[];
  currentUserPermissions: PermissionLevel[];
  isOwner: boolean;
}

/**
 * Request to create a new permission.
 */
export interface CreatePermissionRequest {
  resourceType: ResourceType;
  resourceId: string;
  granteeType: GranteeType;
  granteeId: string;
  permissions: PermissionLevel[];
}

/**
 * Request to update a permission.
 */
export interface UpdatePermissionRequest {
  permissions: PermissionLevel[];
}

/**
 * Request to update inheritance settings.
 */
export interface UpdateInheritanceRequest {
  inheritanceEnabled: boolean;
}

/**
 * Search results for users/groups.
 */
export interface GranteeSearchResult {
  users: PermissionUser[];
  groups: PermissionGroup[];
}

/**
 * All available permission levels with labels and descriptions.
 */
export const PERMISSION_LEVELS: {
  value: PermissionLevel;
  label: string;
  description: string;
  icon: string;
}[] = [
  {
    value: 'read',
    label: 'Read',
    description: 'View files and folders',
    icon: 'eye',
  },
  {
    value: 'write',
    label: 'Write',
    description: 'Upload and edit files',
    icon: 'pencil',
  },
  {
    value: 'delete',
    label: 'Delete',
    description: 'Remove files and folders',
    icon: 'trash',
  },
  {
    value: 'share',
    label: 'Share',
    description: 'Share with others',
    icon: 'share',
  },
  {
    value: 'admin',
    label: 'Admin',
    description: 'Full control including permissions',
    icon: 'shield',
  },
];

/**
 * Check if a permission level is included in an array.
 */
export function hasPermission(
  permissions: PermissionLevel[],
  level: PermissionLevel
): boolean {
  return permissions.includes(level);
}

/**
 * Check if user has admin access.
 */
export function hasAdminAccess(permissions: PermissionLevel[]): boolean {
  return permissions.includes('admin');
}

/**
 * Check if user can modify permissions.
 */
export function canModifyPermissions(permissions: PermissionLevel[]): boolean {
  return permissions.includes('admin') || permissions.includes('share');
}

/**
 * Format permission levels for display.
 */
export function formatPermissions(permissions: PermissionLevel[]): string {
  if (permissions.includes('admin')) {
    return 'Full Access';
  }
  return permissions
    .map((p) => PERMISSION_LEVELS.find((l) => l.value === p)?.label || p)
    .join(', ');
}

/**
 * Get permission badge color.
 */
export function getPermissionBadgeColor(level: PermissionLevel): string {
  switch (level) {
    case 'admin':
      return 'bg-purple-100 text-purple-700';
    case 'share':
      return 'bg-blue-100 text-blue-700';
    case 'delete':
      return 'bg-red-100 text-red-700';
    case 'write':
      return 'bg-green-100 text-green-700';
    case 'read':
    default:
      return 'bg-gray-100 text-gray-700';
  }
}
