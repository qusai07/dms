/**
 * Type definitions for search operations.
 */

import type { BreadcrumbItem } from './folder';

export interface SearchRequest {
  q: string;
  folderId?: string;
  type?: string;
  dateFrom?: string;
  dateTo?: string;
  page?: number;
  perPage?: number;
}

export interface SearchResultItem {
  id: string;
  name: string;
  resultType: 'file' | 'folder';
  fileType?: string;
  mimeType?: string;
  fileSize?: number;
  folderId?: string;
  breadcrumb: BreadcrumbItem[];
  ownerName?: string;
  relevanceScore: number;
  highlight?: string;
  createdAt: string;
  updatedAt: string;
}

export interface SearchResponse {
  results: SearchResultItem[];
  query: string;
  totalCount: number;
  page: number;
  perPage: number;
  totalPages: number;
  searchTimeMs: number;
}

export type SearchViewMode = 'list' | 'grid';

export interface SearchFilters {
  type?: string;
  dateFrom?: string;
  dateTo?: string;
}

export const FILE_TYPE_OPTIONS = [
  { value: '', label: 'All Types' },
  { value: 'pdf', label: 'PDF' },
  { value: 'document', label: 'Documents' },
  { value: 'spreadsheet', label: 'Spreadsheets' },
  { value: 'presentation', label: 'Presentations' },
  { value: 'image', label: 'Images' },
  { value: 'video', label: 'Videos' },
  { value: 'archive', label: 'Archives' },
  { value: 'text', label: 'Text Files' },
];
