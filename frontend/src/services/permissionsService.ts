/**
 * Permissions service for API calls.
 */

import api from './api';
import type {
  Permission,
  PermissionsSummary,
  CreatePermissionRequest,
  UpdatePermissionRequest,
  UpdateInheritanceRequest,
  ResourceType,
  GranteeSearchResult,
} from '../types/permissions';

/**
 * Get permissions for a resource (folder or file).
 */
export const getPermissions = async (
  resourceType: ResourceType,
  resourceId: string
): Promise<PermissionsSummary> => {
  const response = await api.get<PermissionsSummary>(
    `/permissions/${resourceType}/${resourceId}`
  );
  return response.data;
};

/**
 * Create a new permission.
 */
export const createPermission = async (
  request: CreatePermissionRequest
): Promise<Permission> => {
  const response = await api.post<Permission>('/permissions', request);
  return response.data;
};

/**
 * Update an existing permission.
 */
export const updatePermission = async (
  permissionId: string,
  request: UpdatePermissionRequest
): Promise<Permission> => {
  const response = await api.patch<Permission>(
    `/permissions/${permissionId}`,
    request
  );
  return response.data;
};

/**
 * Delete a permission.
 */
export const deletePermission = async (permissionId: string): Promise<void> => {
  await api.delete(`/permissions/${permissionId}`);
};

/**
 * Update inheritance settings for a resource.
 */
export const updateInheritance = async (
  resourceType: ResourceType,
  resourceId: string,
  request: UpdateInheritanceRequest
): Promise<PermissionsSummary> => {
  const response = await api.patch<PermissionsSummary>(
    `/permissions/${resourceType}/${resourceId}/inheritance`,
    request
  );
  return response.data;
};

/**
 * Search for users and groups to grant permissions.
 */
export const searchGrantees = async (
  query: string
): Promise<GranteeSearchResult> => {
  const response = await api.get<GranteeSearchResult>('/permissions/grantees', {
    params: { q: query },
  });
  return response.data;
};

/**
 * Check if current user has specific permission on a resource.
 */
export const checkPermission = async (
  resourceType: ResourceType,
  resourceId: string,
  permission: string
): Promise<boolean> => {
  try {
    const response = await api.get<{ hasPermission: boolean }>(
      `/permissions/${resourceType}/${resourceId}/check`,
      { params: { permission } }
    );
    return response.data.hasPermission;
  } catch {
    return false;
  }
};

/**
 * Copy permissions from one resource to another.
 */
export const copyPermissions = async (
  sourceType: ResourceType,
  sourceId: string,
  targetType: ResourceType,
  targetId: string
): Promise<PermissionsSummary> => {
  const response = await api.post<PermissionsSummary>('/permissions/copy', {
    sourceType,
    sourceId,
    targetType,
    targetId,
  });
  return response.data;
};
