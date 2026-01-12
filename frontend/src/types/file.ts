/**
 * Type definitions for file operations.
 */

export interface FileUploadRequest {
  fileName: string;
  folderId: string;
  fileSize: number;
  contentType?: string;
  metadata?: string;
}

export interface FileUploadResponse {
  fileId: string;
  presignedUrl: string;
  objectKey: string;
  expiresAt: string;
}

export interface FileConfirmRequest {
  fileId: string;
  contentHash?: string;
}

export interface FileDownloadResponse {
  fileId: string;
  fileName: string;
  presignedUrl: string;
  contentType: string;
  fileSize: number;
  expiresAt: string;
}

export interface FileMetadata {
  id: string;
  name: string;
  folderId: string;
  folderName?: string;
  ownerId: string;
  ownerName?: string;
  fileType?: string;
  fileSize: number;
  mimeType?: string;
  versionNumber: number;
  metadata: string;
  createdAt: string;
  updatedAt: string;
}

/**
 * File version information.
 */
export interface FileVersion {
  id: string;
  fileId: string;
  versionNumber: number;
  fileSize: number;
  objectKey: string;
  contentHash?: string;
  uploadedBy: {
    id: string;
    fullName: string;
  };
  comment?: string;
  createdAt: string;
}

/**
 * Response for file versions list.
 */
export interface FileVersionsResponse {
  fileId: string;
  fileName: string;
  currentVersion: number;
  versions: FileVersion[];
}

/**
 * Request to restore a file version.
 */
export interface RestoreVersionRequest {
  comment?: string;
}

/**
 * Preview URL response.
 */
export interface FilePreviewResponse {
  fileId: string;
  fileName: string;
  previewUrl: string;
  contentType: string;
  fileSize: number;
  expiresAt: string;
}

/**
 * Supported preview types.
 */
export type PreviewType = 'pdf' | 'image' | 'video' | 'text' | 'unsupported';

/**
 * Get preview type for a file based on its mime type.
 */
export function getPreviewType(mimeType?: string): PreviewType {
  if (!mimeType) return 'unsupported';

  if (mimeType === 'application/pdf') return 'pdf';
  if (mimeType.startsWith('image/')) return 'image';
  if (mimeType.startsWith('video/')) return 'video';
  if (mimeType.startsWith('text/') || mimeType === 'application/json') return 'text';

  return 'unsupported';
}

/**
 * Check if a file type supports preview.
 */
export function canPreview(mimeType?: string): boolean {
  return getPreviewType(mimeType) !== 'unsupported';
}

export type UploadStatus = 'pending' | 'uploading' | 'confirming' | 'completed' | 'error' | 'cancelled';

export interface UploadingFile {
  id: string;
  file: File;
  name: string;
  size: number;
  type: string;
  progress: number;
  status: UploadStatus;
  error?: string;
  fileId?: string;
  abortController?: AbortController;
}

export interface FileTypeConfig {
  extensions: string[];
  mimeTypes: string[];
  icon: string;
  label: string;
}

export const FILE_TYPE_CONFIGS: Record<string, FileTypeConfig> = {
  pdf: {
    extensions: ['.pdf'],
    mimeTypes: ['application/pdf'],
    icon: 'pdf',
    label: 'PDF',
  },
  document: {
    extensions: ['.doc', '.docx', '.odt', '.rtf'],
    mimeTypes: [
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'application/vnd.oasis.opendocument.text',
      'application/rtf',
    ],
    icon: 'document',
    label: 'Document',
  },
  spreadsheet: {
    extensions: ['.xls', '.xlsx', '.ods', '.csv'],
    mimeTypes: [
      'application/vnd.ms-excel',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'application/vnd.oasis.opendocument.spreadsheet',
      'text/csv',
    ],
    icon: 'spreadsheet',
    label: 'Spreadsheet',
  },
  presentation: {
    extensions: ['.ppt', '.pptx', '.odp'],
    mimeTypes: [
      'application/vnd.ms-powerpoint',
      'application/vnd.openxmlformats-officedocument.presentationml.presentation',
      'application/vnd.oasis.opendocument.presentation',
    ],
    icon: 'presentation',
    label: 'Presentation',
  },
  image: {
    extensions: ['.png', '.jpg', '.jpeg', '.gif', '.bmp', '.svg', '.webp'],
    mimeTypes: ['image/png', 'image/jpeg', 'image/gif', 'image/bmp', 'image/svg+xml', 'image/webp'],
    icon: 'image',
    label: 'Image',
  },
  video: {
    extensions: ['.mp4', '.webm', '.mov', '.avi', '.mkv'],
    mimeTypes: ['video/mp4', 'video/webm', 'video/quicktime', 'video/x-msvideo', 'video/x-matroska'],
    icon: 'video',
    label: 'Video',
  },
  archive: {
    extensions: ['.zip', '.rar', '.7z', '.tar', '.gz'],
    mimeTypes: [
      'application/zip',
      'application/vnd.rar',
      'application/x-7z-compressed',
      'application/x-tar',
      'application/gzip',
    ],
    icon: 'archive',
    label: 'Archive',
  },
  text: {
    extensions: ['.txt', '.json', '.xml', '.md'],
    mimeTypes: ['text/plain', 'application/json', 'application/xml', 'text/markdown'],
    icon: 'text',
    label: 'Text',
  },
};

export const ALLOWED_EXTENSIONS = Object.values(FILE_TYPE_CONFIGS).flatMap((c) => c.extensions);
export const ALLOWED_MIME_TYPES = Object.values(FILE_TYPE_CONFIGS).flatMap((c) => c.mimeTypes);
export const MAX_FILE_SIZE = 100 * 1024 * 1024; // 100MB

export function getFileTypeFromExtension(filename: string): string {
  const ext = '.' + filename.split('.').pop()?.toLowerCase();
  for (const [type, config] of Object.entries(FILE_TYPE_CONFIGS)) {
    if (config.extensions.includes(ext)) {
      return type;
    }
  }
  return 'other';
}

export function getFileTypeFromMime(mimeType: string): string {
  for (const [type, config] of Object.entries(FILE_TYPE_CONFIGS)) {
    if (config.mimeTypes.includes(mimeType)) {
      return type;
    }
  }
  return 'other';
}

export function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

/**
 * File list request parameters.
 */
export interface FileListParams {
  folderId: string;
  page?: number;
  pageSize?: number;
  sortBy?: FileSortField;
  sortOrder?: 'asc' | 'desc';
}

export type FileSortField = 'name' | 'createdAt' | 'fileSize';

/**
 * Paginated file list response from backend.
 * Note: Backend uses TotalCount, frontend normalizes to total.
 */
export interface FileListResponse {
  files: FileMetadata[];
  totalCount: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

/**
 * Get file icon type based on file type or mime type.
 */
export function getFileIcon(fileType?: string, mimeType?: string): string {
  if (fileType) {
    const config = FILE_TYPE_CONFIGS[fileType];
    if (config) return config.icon;
  }
  if (mimeType) {
    return getFileTypeFromMime(mimeType);
  }
  return 'other';
}
