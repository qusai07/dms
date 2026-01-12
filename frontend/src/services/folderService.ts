/**
 * Folder service for API calls.
 */

import api from './api';
import type {
  Folder,
  BreadcrumbItem,
  CreateFolderRequest,
  UpdateFolderRequest,
  FolderListResponse,
  BreadcrumbResponse,
} from '../types/folder';

/**
 * Fetch folders by parent ID.
 * If parentId is null/undefined, fetches root folders.
 */
export const fetchFolders = async (parentId?: string | null): Promise<Folder[]> => {
  const params: Record<string, string | number> = {};
  if (parentId) {
    params.parentId = parentId;
  }
  const response = await api.get<FolderListResponse>('/folders', { params });
  return response.data.folders;
};

/**
 * Fetch a single folder by ID.
 */
export const fetchFolder = async (folderId: string): Promise<Folder> => {
  const response = await api.get<Folder>(`/folders/${folderId}`);
  return response.data;
};

/**
 * Fetch breadcrumb path for a folder.
 * Returns array from root to current folder.
 */
export const fetchBreadcrumb = async (folderId: string): Promise<BreadcrumbItem[]> => {
  const response = await api.get<BreadcrumbResponse>(`/folders/${folderId}/breadcrumb`);
  return response.data.path;
};

/**
 * Create a new folder.
 */
export const createFolder = async (request: CreateFolderRequest): Promise<Folder> => {
  const response = await api.post<Folder>('/folders', request);
  return response.data;
};

/**
 * Update an existing folder.
 * Uses PATCH method to match backend controller.
 */
export const updateFolder = async (
  folderId: string,
  request: UpdateFolderRequest
): Promise<Folder> => {
  const response = await api.patch<Folder>(`/folders/${folderId}`, request);
  return response.data;
};

/**
 * Delete a folder.
 */
export const deleteFolder = async (folderId: string): Promise<void> => {
  await api.delete(`/folders/${folderId}`);
};

/**
 * Move a folder to a new parent.
 */
export const moveFolder = async (
  folderId: string,
  newParentId: string | null
): Promise<Folder> => {
  const response = await api.patch<Folder>(`/folders/${folderId}/move`, {
    newParentId,
  });
  return response.data;
};
