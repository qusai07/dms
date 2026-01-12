/**
 * Share service for managing share links.
 * Provides API for creating, accessing, and managing shared files and folders.
 */

import api from './api';
import axios from 'axios';
import type {
  CreateShareLinkRequest,
  ShareLinkResponse,
  UpdateShareLinkRequest,
  ShareLinksListResponse,
  SharedResourceResponse,
  ShareValidationResult,
  AccessShareRequest,
} from '../types/share';

const SHARE_BASE = '/share';

/**
 * Creates a new share link for a file or folder.
 */
export async function createShareLink(request: CreateShareLinkRequest): Promise<ShareLinkResponse> {
  const response = await api.post<ShareLinkResponse>(SHARE_BASE, request);
  return response.data;
}

/**
 * Gets a share link by ID.
 */
export async function getShareLink(id: string): Promise<ShareLinkResponse> {
  const response = await api.get<ShareLinkResponse>(`${SHARE_BASE}/${id}`);
  return response.data;
}

/**
 * Gets all share links for a specific resource.
 */
export async function getShareLinksForResource(
  resourceType: 'file' | 'folder',
  resourceId: string
): Promise<ShareLinksListResponse> {
  const response = await api.get<ShareLinksListResponse>(
    `${SHARE_BASE}/resource/${resourceType}/${resourceId}`
  );
  return response.data;
}

/**
 * Gets all share links created by the current user.
 */
export async function getMyShareLinks(): Promise<ShareLinksListResponse> {
  const response = await api.get<ShareLinksListResponse>(`${SHARE_BASE}/my-links`);
  return response.data;
}

/**
 * Updates a share link.
 */
export async function updateShareLink(
  id: string,
  request: UpdateShareLinkRequest
): Promise<ShareLinkResponse> {
  const response = await api.patch<ShareLinkResponse>(`${SHARE_BASE}/${id}`, request);
  return response.data;
}

/**
 * Deletes a share link.
 */
export async function deleteShareLink(id: string): Promise<void> {
  await api.delete(`${SHARE_BASE}/${id}`);
}

/**
 * Validates if a share token is valid (public endpoint, no auth required).
 */
export async function validateShareToken(token: string): Promise<ShareValidationResult> {
  // Use axios directly for unauthenticated request
  const response = await axios.get<ShareValidationResult>(
    `/api/v1${SHARE_BASE}/validate/${token}`
  );
  return response.data;
}

/**
 * Accesses a shared resource via token (public endpoint, no auth required).
 */
export async function accessSharedResource(
  token: string,
  password?: string
): Promise<SharedResourceResponse> {
  const request: AccessShareRequest = password ? { password } : {};
  // Use axios directly for unauthenticated request
  const response = await axios.post<SharedResourceResponse>(
    `/api/v1${SHARE_BASE}/access/${token}`,
    request
  );
  return response.data;
}

/**
 * Gets a download URL for a file in a shared folder (public endpoint).
 */
export async function getSharedFileDownload(
  token: string,
  fileId: string,
  password?: string
): Promise<{ downloadUrl: string }> {
  const request: AccessShareRequest = password ? { password } : {};
  // Use axios directly for unauthenticated request
  const response = await axios.post<{ downloadUrl: string }>(
    `/api/v1${SHARE_BASE}/access/${token}/files/${fileId}/download`,
    request
  );
  return response.data;
}

/**
 * Copies a share URL to clipboard.
 */
export async function copyShareUrlToClipboard(url: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(url);
    return true;
  } catch {
    // Fallback for older browsers
    const textArea = document.createElement('textarea');
    textArea.value = url;
    textArea.style.position = 'fixed';
    textArea.style.left = '-9999px';
    document.body.appendChild(textArea);
    textArea.select();
    try {
      document.execCommand('copy');
      return true;
    } finally {
      document.body.removeChild(textArea);
    }
  }
}

/**
 * Format expiration time for display.
 */
export function formatExpiration(expiresAt?: string): string {
  if (!expiresAt) return 'Never';

  const expDate = new Date(expiresAt);
  const now = new Date();

  if (expDate < now) return 'Expired';

  const diffMs = expDate.getTime() - now.getTime();
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
  const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
  const diffMinutes = Math.floor(diffMs / (1000 * 60));

  if (diffDays > 0) return `${diffDays} day${diffDays > 1 ? 's' : ''}`;
  if (diffHours > 0) return `${diffHours} hour${diffHours > 1 ? 's' : ''}`;
  if (diffMinutes > 0) return `${diffMinutes} minute${diffMinutes > 1 ? 's' : ''}`;

  return 'Soon';
}

/**
 * Calculate expiration date from duration.
 */
export function getExpirationDate(duration: string): string | undefined {
  const now = new Date();

  switch (duration) {
    case '1h':
      now.setHours(now.getHours() + 1);
      break;
    case '24h':
      now.setHours(now.getHours() + 24);
      break;
    case '7d':
      now.setDate(now.getDate() + 7);
      break;
    case '30d':
      now.setDate(now.getDate() + 30);
      break;
    case 'never':
      return undefined;
    default:
      return undefined;
  }

  return now.toISOString();
}
