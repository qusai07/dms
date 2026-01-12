/**
 * SearchResultsPanel Component
 *
 * Features:
 * - Displays search results in list/grid format
 * - Integrates with SearchContext
 * - Shows file info, breadcrumb, relevance
 * - Highlights matched terms
 * - Pagination controls
 * - Loading and error states
 * - Click handling for navigation
 */

import React, { useCallback, useState } from 'react';
import { useSearch } from '../contexts/SearchContext';
import FiltersPanel from './FiltersPanel';
import { formatFileSize } from '../types/file';
import type { SearchResultItem, SearchViewMode } from '../types/search';

interface SearchResultsPanelProps {
  onFolderNavigate?: (folderId: string) => void;
  onFilePreview?: (fileId: string) => void;
  className?: string;
}

const SearchResultsPanel: React.FC<SearchResultsPanelProps> = ({
  onFolderNavigate,
  onFilePreview,
  className = '',
}) => {
  const {
    debouncedQuery,
    searchResponse,
    isLoading,
    isError,
    error,
    isFetching,
    page,
    perPage,
    setPage,
    showFilters,
    toggleFilters,
    filters,
    clearFilters,
    closeSearch,
    handleResultSelect,
  } = useSearch();

  const [viewMode, setViewMode] = useState<SearchViewMode>('list');

  const handleResultClick = useCallback(
    (result: SearchResultItem) => {
      handleResultSelect(result);

      if (result.resultType === 'folder') {
        onFolderNavigate?.(result.id);
        closeSearch();
      } else {
        onFilePreview?.(result.id);
      }
    },
    [handleResultSelect, onFolderNavigate, onFilePreview, closeSearch]
  );

  // Render highlighted name
  const renderHighlightedName = (highlight?: string, name?: string) => {
    const text = highlight || name || '';
    const parts = text.split(/(\*\*.*?\*\*)/g);
    return (
      <>
        {parts.map((part, i) => {
          if (part.startsWith('**') && part.endsWith('**')) {
            return (
              <mark key={i} className="bg-yellow-200 font-semibold px-0.5 rounded">
                {part.slice(2, -2)}
              </mark>
            );
          }
          return <span key={i}>{part}</span>;
        })}
      </>
    );
  };

  // Get icon for result type
  const getResultIcon = (result: SearchResultItem) => {
    if (result.resultType === 'folder') {
      return (
        <svg className="w-8 h-8 text-blue-500" fill="currentColor" viewBox="0 0 20 20">
          <path d="M2 6a2 2 0 012-2h5l2 2h5a2 2 0 012 2v6a2 2 0 01-2 2H4a2 2 0 01-2-2V6z" />
        </svg>
      );
    }

    const iconColors: Record<string, string> = {
      pdf: 'text-red-500',
      document: 'text-blue-600',
      spreadsheet: 'text-green-600',
      presentation: 'text-orange-500',
      image: 'text-purple-500',
      video: 'text-pink-500',
      archive: 'text-yellow-600',
      text: 'text-gray-600',
    };

    const colorClass = iconColors[result.fileType || ''] || 'text-gray-500';

    return (
      <svg className={`w-8 h-8 ${colorClass}`} fill="currentColor" viewBox="0 0 20 20">
        <path
          fillRule="evenodd"
          d="M4 4a2 2 0 012-2h4.586A2 2 0 0112 2.586L15.414 6A2 2 0 0116 7.414V16a2 2 0 01-2 2H6a2 2 0 01-2-2V4z"
          clipRule="evenodd"
        />
      </svg>
    );
  };

  // Render breadcrumb path
  const renderBreadcrumb = (breadcrumb: SearchResultItem['breadcrumb']) => {
    if (!breadcrumb || breadcrumb.length === 0) {
      return <span className="text-gray-400">Root</span>;
    }

    return (
      <div className="flex items-center text-xs text-gray-500 truncate">
        {breadcrumb.map((item, index) => (
          <React.Fragment key={item.id}>
            {index > 0 && <span className="mx-1">/</span>}
            <span className="truncate max-w-24" title={item.name}>
              {item.name}
            </span>
          </React.Fragment>
        ))}
      </div>
    );
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString(undefined, {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  // Render list item
  const renderListItem = (result: SearchResultItem) => (
    <div
      key={result.id}
      onClick={() => handleResultClick(result)}
      className="flex items-center p-4 hover:bg-gray-50 cursor-pointer border-b border-gray-100 last:border-b-0 transition-colors"
    >
      <div className="flex-shrink-0 mr-4">{getResultIcon(result)}</div>

      <div className="flex-1 min-w-0">
        <div className="flex items-center">
          <h3 className="text-sm font-medium text-gray-900 truncate">
            {renderHighlightedName(result.highlight, result.name)}
          </h3>
          <span
            className={`ml-2 px-2 py-0.5 text-xs rounded-full ${
              result.resultType === 'folder'
                ? 'bg-blue-100 text-blue-700'
                : 'bg-gray-100 text-gray-600'
            }`}
          >
            {result.resultType === 'folder' ? 'Folder' : result.fileType || 'File'}
          </span>
        </div>

        <div className="mt-1">{renderBreadcrumb(result.breadcrumb)}</div>

        <div className="mt-1 flex items-center text-xs text-gray-400 space-x-3">
          {result.ownerName && <span>{result.ownerName}</span>}
          {result.fileSize !== undefined && result.fileSize !== null && (
            <span>{formatFileSize(result.fileSize)}</span>
          )}
          <span>{formatDate(result.updatedAt)}</span>
          <span className="text-gray-300">
            Score: {(result.relevanceScore * 100).toFixed(0)}%
          </span>
        </div>
      </div>

      {/* Action hint */}
      <div className="ml-4 text-gray-400">
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
        </svg>
      </div>
    </div>
  );

  // Render grid item
  const renderGridItem = (result: SearchResultItem) => (
    <div
      key={result.id}
      onClick={() => handleResultClick(result)}
      className="bg-white rounded-lg border border-gray-200 p-4 hover:shadow-md cursor-pointer transition-shadow"
    >
      <div className="flex flex-col items-center">
        <div className="mb-3">{getResultIcon(result)}</div>

        <h3 className="text-sm font-medium text-gray-900 text-center truncate w-full">
          {renderHighlightedName(result.highlight, result.name)}
        </h3>

        <span
          className={`mt-2 px-2 py-0.5 text-xs rounded-full ${
            result.resultType === 'folder'
              ? 'bg-blue-100 text-blue-700'
              : 'bg-gray-100 text-gray-600'
          }`}
        >
          {result.resultType === 'folder' ? 'Folder' : result.fileType || 'File'}
        </span>

        <div className="mt-2 w-full">{renderBreadcrumb(result.breadcrumb)}</div>

        <div className="mt-2 text-xs text-gray-400">
          {result.fileSize !== undefined && result.fileSize !== null && (
            <span>{formatFileSize(result.fileSize)}</span>
          )}
        </div>
      </div>
    </div>
  );

  // Render pagination
  const renderPagination = () => {
    if (!searchResponse || searchResponse.totalPages <= 1) return null;

    const { totalPages, page: currentPage, totalCount } = searchResponse;
    const pages: (number | 'ellipsis')[] = [];

    if (totalPages <= 7) {
      for (let i = 1; i <= totalPages; i++) pages.push(i);
    } else {
      pages.push(1);
      if (currentPage > 3) pages.push('ellipsis');
      for (
        let i = Math.max(2, currentPage - 1);
        i <= Math.min(totalPages - 1, currentPage + 1);
        i++
      ) {
        pages.push(i);
      }
      if (currentPage < totalPages - 2) pages.push('ellipsis');
      pages.push(totalPages);
    }

    return (
      <div className="flex items-center justify-between px-4 py-3 border-t border-gray-200 bg-gray-50">
        <div className="text-sm text-gray-500">
          Showing {(currentPage - 1) * perPage + 1} to{' '}
          {Math.min(currentPage * perPage, totalCount)} of {totalCount} results
        </div>

        <div className="flex items-center space-x-1">
          <button
            onClick={() => setPage(Math.max(1, page - 1))}
            disabled={currentPage === 1}
            className="px-3 py-1 text-sm border rounded hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Previous
          </button>

          {pages.map((p, i) =>
            p === 'ellipsis' ? (
              <span key={`ellipsis-${i}`} className="px-2 text-gray-400">
                ...
              </span>
            ) : (
              <button
                key={p}
                onClick={() => setPage(p)}
                className={`px-3 py-1 text-sm border rounded ${
                  p === currentPage
                    ? 'bg-blue-600 text-white border-blue-600'
                    : 'hover:bg-gray-100'
                }`}
              >
                {p}
              </button>
            )
          )}

          <button
            onClick={() => setPage(Math.min(totalPages, page + 1))}
            disabled={currentPage === totalPages}
            className="px-3 py-1 text-sm border rounded hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Next
          </button>
        </div>
      </div>
    );
  };

  const activeFilterCount = Object.values(filters).filter(Boolean).length;

  return (
    <div className={`flex flex-col bg-white rounded-lg shadow-lg overflow-hidden ${className}`}>
      {/* Header */}
      <div className="p-4 border-b border-gray-200 bg-gray-50">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            {/* Filter Toggle */}
            <button
              onClick={toggleFilters}
              className={`inline-flex items-center px-3 py-1.5 text-sm border rounded-md transition-colors ${
                showFilters || activeFilterCount > 0
                  ? 'border-blue-500 text-blue-600 bg-blue-50'
                  : 'border-gray-300 text-gray-600 hover:bg-gray-100'
              }`}
            >
              <svg className="w-4 h-4 mr-1.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z"
                />
              </svg>
              Filters
              {activeFilterCount > 0 && (
                <span className="ml-1.5 px-1.5 py-0.5 text-xs bg-blue-600 text-white rounded-full">
                  {activeFilterCount}
                </span>
              )}
            </button>

            {/* Clear Filters */}
            {activeFilterCount > 0 && (
              <button
                onClick={clearFilters}
                className="text-sm text-gray-500 hover:text-gray-700"
              >
                Clear
              </button>
            )}
          </div>

          {/* View Mode Toggle */}
          <div className="flex items-center border border-gray-300 rounded-md">
            <button
              onClick={() => setViewMode('list')}
              className={`p-1.5 transition-colors ${
                viewMode === 'list' ? 'bg-gray-100' : 'hover:bg-gray-50'
              }`}
              title="List view"
            >
              <svg className="w-5 h-5 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M4 6h16M4 10h16M4 14h16M4 18h16"
                />
              </svg>
            </button>
            <button
              onClick={() => setViewMode('grid')}
              className={`p-1.5 transition-colors ${
                viewMode === 'grid' ? 'bg-gray-100' : 'hover:bg-gray-50'
              }`}
              title="Grid view"
            >
              <svg className="w-5 h-5 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z"
                />
              </svg>
            </button>
          </div>
        </div>

        {/* Filters Panel */}
        {showFilters && <FiltersPanel className="mt-3" />}

        {/* Search Stats */}
        {searchResponse && (
          <div className="mt-3 text-sm text-gray-500">
            Found {searchResponse.totalCount} result
            {searchResponse.totalCount !== 1 ? 's' : ''} for &quot;{searchResponse.query}&quot;
            <span className="ml-2 text-gray-400">({searchResponse.searchTimeMs}ms)</span>
          </div>
        )}
      </div>

      {/* Results */}
      <div className="flex-1 overflow-auto">
        {/* Initial state - no query */}
        {!debouncedQuery && (
          <div className="flex flex-col items-center justify-center h-64 text-gray-500">
            <svg
              className="w-16 h-16 mb-4 text-gray-300"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={1.5}
                d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
              />
            </svg>
            <p className="text-lg font-medium">Search for files and folders</p>
            <p className="text-sm mt-1">Enter at least 2 characters to search</p>
          </div>
        )}

        {/* Query too short */}
        {debouncedQuery && debouncedQuery.length < 2 && (
          <div className="flex flex-col items-center justify-center h-64 text-gray-500">
            <p className="text-sm">Please enter at least 2 characters</p>
          </div>
        )}

        {/* Loading */}
        {isLoading && debouncedQuery.length >= 2 && (
          <div className="flex flex-col items-center justify-center h-64">
            <svg className="animate-spin h-8 w-8 text-blue-500 mb-4" fill="none" viewBox="0 0 24 24">
              <circle
                className="opacity-25"
                cx="12"
                cy="12"
                r="10"
                stroke="currentColor"
                strokeWidth="4"
              />
              <path
                className="opacity-75"
                fill="currentColor"
                d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
              />
            </svg>
            <p className="text-gray-500">Searching...</p>
          </div>
        )}

        {/* Error */}
        {isError && (
          <div className="flex flex-col items-center justify-center h-64 text-red-500">
            <svg className="w-12 h-12 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
              />
            </svg>
            <p className="text-lg font-medium">Search failed</p>
            <p className="text-sm mt-1 text-gray-500">
              {error instanceof Error ? error.message : 'An error occurred'}
            </p>
          </div>
        )}

        {/* No results */}
        {searchResponse && searchResponse.results.length === 0 && (
          <div className="flex flex-col items-center justify-center h-64 text-gray-500">
            <svg
              className="w-16 h-16 mb-4 text-gray-300"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={1.5}
                d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
              />
            </svg>
            <p className="text-lg font-medium">No results found</p>
            <p className="text-sm mt-1">Try different keywords or filters</p>
          </div>
        )}

        {/* Results - List View */}
        {searchResponse && searchResponse.results.length > 0 && viewMode === 'list' && (
          <div className="divide-y divide-gray-100">
            {searchResponse.results.map(renderListItem)}
          </div>
        )}

        {/* Results - Grid View */}
        {searchResponse && searchResponse.results.length > 0 && viewMode === 'grid' && (
          <div className="p-4 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
            {searchResponse.results.map(renderGridItem)}
          </div>
        )}

        {/* Fetching indicator (when paginating) */}
        {isFetching && !isLoading && (
          <div className="absolute top-0 right-0 p-2">
            <svg className="animate-spin h-5 w-5 text-blue-500" fill="none" viewBox="0 0 24 24">
              <circle
                className="opacity-25"
                cx="12"
                cy="12"
                r="10"
                stroke="currentColor"
                strokeWidth="4"
              />
              <path
                className="opacity-75"
                fill="currentColor"
                d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
              />
            </svg>
          </div>
        )}
      </div>

      {/* Pagination */}
      {renderPagination()}
    </div>
  );
};

export default SearchResultsPanel;
