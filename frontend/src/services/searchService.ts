/**
 * Search service for API calls.
 */

import api from './api';
import type { SearchRequest, SearchResponse } from '../types/search';

/**
 * Search files and folders.
 */
export const search = async (request: SearchRequest): Promise<SearchResponse> => {
  const params = new URLSearchParams();

  params.append('q', request.q);

  if (request.folderId) {
    params.append('folderId', request.folderId);
  }
  if (request.type) {
    params.append('type', request.type);
  }
  if (request.dateFrom) {
    params.append('dateFrom', request.dateFrom);
  }
  if (request.dateTo) {
    params.append('dateTo', request.dateTo);
  }
  if (request.page) {
    params.append('page', request.page.toString());
  }
  if (request.perPage) {
    params.append('perPage', request.perPage.toString());
  }

  const response = await api.get<SearchResponse>(`/search?${params.toString()}`);
  return response.data;
};
