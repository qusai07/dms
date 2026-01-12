/**
 * Type definitions for folder operations.
 */

export interface OwnerInfo {
  id: string;
  fullName: string;
}

export interface FolderMetadata {
  description?: string;
  tags?: string[];
  keywords?: string[];
}

export interface Folder {
  id: string;
  name: string;
  parentId: string | null;
  path: string;
  owner?: OwnerInfo;
  folderCount: number;
  fileCount: number;
  totalSize: number;
  color: string;
  metadata?: FolderMetadata;
  createdAt: string;
  updatedAt: string;
}

export interface FolderTreeNode extends Folder {
  children?: FolderTreeNode[];
  isExpanded?: boolean;
  isLoading?: boolean;
}

export interface BreadcrumbItem {
  id: string;
  name: string;
}

export interface CreateFolderRequest {
  name: string;
  parentId?: string;
  color?: string;
  metadata?: string;
}

export interface UpdateFolderRequest {
  name?: string;
  color?: string;
  metadata?: string;
}

export interface PaginationInfo {
  page: number;
  perPage: number;
  total: number;
  totalPages: number;
}

export interface FolderListResponse {
  folders: Folder[];
  pagination: PaginationInfo;
}

export interface BreadcrumbResponse {
  path: BreadcrumbItem[];
}

export type ViewMode = 'grid' | 'list';

export interface FolderContextType {
  currentFolder: Folder | null;
  selectedFolderId: string | null;
  viewMode: ViewMode;
  setCurrentFolder: (folder: Folder | null) => void;
  setSelectedFolderId: (id: string | null) => void;
  setViewMode: (mode: ViewMode) => void;
  refreshFolders: () => void;
}

export const ROOT_FOLDER_ID = null;

export const DEFAULT_FOLDER_COLORS = [
  '#0078D4', // Blue
  '#107C10', // Green
  '#5C2D91', // Purple
  '#D83B01', // Orange
  '#B4009E', // Magenta
  '#008575', // Teal
  '#E81123', // Red
  '#FF8C00', // Dark Orange
  '#00BCF2', // Light Blue
  '#FFB900', // Yellow
];

export function formatFolderSize(bytes: number): string {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
}
