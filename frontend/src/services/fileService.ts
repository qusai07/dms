/**
 * File service for upload/download API calls.
 */

import api from './api';
import type {
  FileUploadRequest,
  FileUploadResponse,
  FileConfirmRequest,
  FileDownloadResponse,
  FileMetadata,
  FileVersionsResponse,
  FileVersion,
  RestoreVersionRequest,
  FilePreviewResponse,
  FileListParams,
  FileListResponse,
} from '../types/file';

/**
 * Initiate file upload - get presigned URL from backend.
 */
export const initiateUpload = async (request: FileUploadRequest): Promise<FileUploadResponse> => {
  const response = await api.post<FileUploadResponse>('/files/upload', request);
  return response.data;
};

/**
 * Upload file directly to MinIO using presigned URL.
 * Returns a promise that resolves when upload is complete.
 */
export const uploadToPresignedUrl = async (
  presignedUrl: string,
  file: File,
  onProgress?: (progress: number) => void,
  abortSignal?: AbortSignal
): Promise<void> => {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();

    xhr.upload.addEventListener('progress', (event) => {
      if (event.lengthComputable && onProgress) {
        const progress = Math.round((event.loaded / event.total) * 100);
        onProgress(progress);
      }
    });

    xhr.addEventListener('load', () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        resolve();
      } else {
        reject(new Error(`Upload failed with status ${xhr.status}`));
      }
    });

    xhr.addEventListener('error', () => {
      reject(new Error('Upload failed due to network error'));
    });

    xhr.addEventListener('abort', () => {
      reject(new Error('Upload cancelled'));
    });

    if (abortSignal) {
      abortSignal.addEventListener('abort', () => {
        xhr.abort();
      });
    }

    xhr.open('PUT', presignedUrl);
    xhr.setRequestHeader('Content-Type', file.type || 'application/octet-stream');
    xhr.send(file);
  });
};

/**
 * Confirm file upload completion.
 */
export const confirmUpload = async (request: FileConfirmRequest): Promise<FileMetadata> => {
  const response = await api.post<FileMetadata>('/files/confirm', request);
  return response.data;
};

/**
 * Get download URL for a file.
 */
export const getDownloadUrl = async (fileId: string): Promise<FileDownloadResponse> => {
  const response = await api.get<FileDownloadResponse>(`/files/${fileId}/download`);
  return response.data;
};

/**
 * Get file metadata.
 */
export const getFile = async (fileId: string): Promise<FileMetadata> => {
  const response = await api.get<FileMetadata>(`/files/${fileId}`);
  return response.data;
};

/**
 * Get all files in a folder (simple version).
 */
export const getFilesByFolder = async (folderId: string): Promise<FileMetadata[]> => {
  const response = await api.get<FileMetadata[]>(`/files/folder/${folderId}`);
  return response.data;
};

/**
 * Get files with pagination and sorting.
 * Uses GET /api/v1/files with query parameters.
 */
export const fetchFiles = async (params: FileListParams): Promise<FileListResponse> => {
  const { folderId, page = 1, pageSize = 20, sortBy = 'createdAt', sortOrder = 'desc' } = params;

  // Map frontend sort field names to backend expected values
  const sortByMap: Record<string, string> = {
    name: 'name',
    createdAt: 'date',
    fileSize: 'size',
  };

  const response = await api.get<FileListResponse>('/files', {
    params: {
      FolderId: folderId,
      Page: page,
      PageSize: pageSize,
      SortBy: sortByMap[sortBy] || 'date',
      SortDirection: sortOrder,
    },
  });

  return response.data;
};

/**
 * Delete a file.
 */
export const deleteFile = async (fileId: string): Promise<void> => {
  await api.delete(`/files/${fileId}`);
};

/**
 * Complete file upload flow: initiate -> upload to MinIO -> confirm.
 */
export const uploadFile = async (
  file: File,
  folderId: string,
  onProgress?: (progress: number) => void,
  abortSignal?: AbortSignal
): Promise<FileMetadata> => {
  // Step 1: Get presigned URL
  const uploadResponse = await initiateUpload({
    fileName: file.name,
    folderId,
    fileSize: file.size,
    contentType: file.type,
  });

  // Step 2: Upload to MinIO
  await uploadToPresignedUrl(uploadResponse.presignedUrl, file, onProgress, abortSignal);

  // Step 3: Confirm upload
  const metadata = await confirmUpload({
    fileId: uploadResponse.fileId,
  });

  return metadata;
};

/**
 * Get preview URL for a file.
 */
export const getPreviewUrl = async (fileId: string): Promise<FilePreviewResponse> => {
  const response = await api.get<FilePreviewResponse>(`/files/${fileId}/preview`);
  return response.data;
};

/**
 * Get all versions of a file.
 */
export const getFileVersions = async (fileId: string): Promise<FileVersionsResponse> => {
  const response = await api.get<FileVersionsResponse>(`/files/${fileId}/versions`);
  return response.data;
};

/**
 * Get a specific version of a file.
 */
export const getFileVersion = async (
  fileId: string,
  versionNumber: number
): Promise<FileVersion> => {
  const response = await api.get<FileVersion>(`/files/${fileId}/versions/${versionNumber}`);
  return response.data;
};

/**
 * Restore a previous version of a file.
 */
export const restoreFileVersion = async (
  fileId: string,
  versionNumber: number,
  request?: RestoreVersionRequest
): Promise<FileMetadata> => {
  const response = await api.post<FileMetadata>(
    `/files/${fileId}/versions/${versionNumber}/restore`,
    request || {}
  );
  return response.data;
};

/**
 * Download a specific version of a file.
 */
export const getVersionDownloadUrl = async (
  fileId: string,
  versionNumber: number
): Promise<FileDownloadResponse> => {
  const response = await api.get<FileDownloadResponse>(
    `/files/${fileId}/versions/${versionNumber}/download`
  );
  return response.data;
};
