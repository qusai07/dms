/**
 * FileList component - Displays files in grid/list view with pagination and sorting.
 * Features:
 * - Grid and list view support
 * - Pagination
 * - Sorting by name, date, size
 * - File type icons
 * - Loading, empty, and error states
 * - Right-click context menu
 */

import React, { useState, useCallback, useRef, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { fetchFiles, deleteFile, getDownloadUrl } from '../services/fileService';
import type { FileMetadata, FileSortField } from '../types/file';
import { formatFileSize, getFileTypeFromMime } from '../types/file';
import type { ViewMode } from '../types/folder';
import ShareDialog from './ShareDialog';
import VersionHistoryDialog from './VersionHistoryDialog';

interface FileListProps {
  folderId: string;
  viewMode: ViewMode;
  onFileClick?: (file: FileMetadata) => void;
  onFilePreview?: (file: FileMetadata) => void;
  className?: string;
}

interface ContextMenuState {
  show: boolean;
  x: number;
  y: number;
  file: FileMetadata | null;
}

type SortConfig = {
  field: FileSortField;
  order: 'asc' | 'desc';
};

const PAGE_SIZE = 20;

const FileList: React.FC<FileListProps> = ({
  folderId,
  viewMode,
  onFileClick,
  onFilePreview,
  className = '',
}) => {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [sort, setSort] = useState<SortConfig>({ field: 'createdAt', order: 'desc' });
  const [contextMenu, setContextMenu] = useState<ContextMenuState>({
    show: false,
    x: 0,
    y: 0,
    file: null,
  });
  const [deleteConfirm, setDeleteConfirm] = useState<FileMetadata | null>(null);
  const [shareFile, setShareFile] = useState<FileMetadata | null>(null);
  const [versionHistoryFile, setVersionHistoryFile] = useState<FileMetadata | null>(null);
  const contextMenuRef = useRef<HTMLDivElement>(null);

  // Reset page when folder changes
  useEffect(() => {
    setPage(1);
  }, [folderId]);

  // Fetch files with pagination and sorting
  const {
    data,
    isLoading,
    error,
    refetch,
  } = useQuery({
    queryKey: ['files', folderId, page, sort.field, sort.order],
    queryFn: () =>
      fetchFiles({
        folderId,
        page,
        pageSize: PAGE_SIZE,
        sortBy: sort.field,
        sortOrder: sort.order,
      }),
    enabled: !!folderId,
  });

  // Delete file mutation
  const deleteMutation = useMutation({
    mutationFn: (fileId: string) => deleteFile(fileId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['files', folderId] });
      queryClient.invalidateQueries({ queryKey: ['folders'] });
      setDeleteConfirm(null);
    },
  });

  // Close context menu on outside click
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        contextMenuRef.current &&
        !contextMenuRef.current.contains(event.target as Node)
      ) {
        setContextMenu((prev) => ({ ...prev, show: false }));
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleContextMenu = useCallback(
    (e: React.MouseEvent, file: FileMetadata) => {
      e.preventDefault();
      setContextMenu({
        show: true,
        x: e.clientX,
        y: e.clientY,
        file,
      });
    },
    []
  );

  const handleFileClick = useCallback(
    (file: FileMetadata) => {
      onFileClick?.(file);
    },
    [onFileClick]
  );

  const handleFileDoubleClick = useCallback(
    (file: FileMetadata) => {
      onFilePreview?.(file);
    },
    [onFilePreview]
  );

  const handleSort = useCallback((field: FileSortField) => {
    setSort((prev) => ({
      field,
      order: prev.field === field && prev.order === 'asc' ? 'desc' : 'asc',
    }));
    setPage(1);
  }, []);

  const handleDownload = useCallback(async (file: FileMetadata) => {
    try {
      const response = await getDownloadUrl(file.id);
      window.open(response.presignedUrl, '_blank');
    } catch (err) {
      console.error('Download failed:', err);
    }
    setContextMenu((prev) => ({ ...prev, show: false }));
  }, []);

  const handleDelete = useCallback((file: FileMetadata) => {
    setDeleteConfirm(file);
    setContextMenu((prev) => ({ ...prev, show: false }));
  }, []);

  const handleShare = useCallback((file: FileMetadata) => {
    setShareFile(file);
    setContextMenu((prev) => ({ ...prev, show: false }));
  }, []);

  const handleVersionHistory = useCallback((file: FileMetadata) => {
    setVersionHistoryFile(file);
    setContextMenu((prev) => ({ ...prev, show: false }));
  }, []);

  const confirmDelete = useCallback(() => {
    if (deleteConfirm) {
      deleteMutation.mutate(deleteConfirm.id);
    }
  }, [deleteConfirm, deleteMutation]);

  const files = data?.files ?? [];
  const totalPages = data?.totalPages ?? 1;
  const total = data?.totalCount ?? 0;

  // Loading state
  if (isLoading) {
    return (
      <div className={`${className}`}>
        <div className="animate-pulse">
          {viewMode === 'grid' ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4 px-4">
              {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
                <div key={i} className="h-28 bg-gray-200 dark:bg-gray-700 rounded-lg" />
              ))}
            </div>
          ) : (
            <div className="space-y-2 px-4">
              {[1, 2, 3, 4, 5].map((i) => (
                <div key={i} className="h-14 bg-gray-200 dark:bg-gray-700 rounded" />
              ))}
            </div>
          )}
        </div>
      </div>
    );
  }

  // Error state
  if (error) {
    return (
      <div className={`p-6 text-center ${className}`}>
        <p className="text-red-600 dark:text-red-400 mb-4">Failed to load files</p>
        <button
          onClick={() => refetch()}
          className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
        >
          Retry
        </button>
      </div>
    );
  }

  // Empty state
  if (files.length === 0) {
    return (
      <div className={`text-center py-12 text-gray-500 dark:text-gray-400 ${className}`}>
        <svg
          className="mx-auto h-12 w-12 text-gray-400"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
          />
        </svg>
        <p className="mt-2">No files in this folder</p>
      </div>
    );
  }

  return (
    <div className={className}>
      {/* Sorting Controls */}
      <div className="flex items-center justify-between mb-4 px-4">
        <span className="text-sm text-gray-500 dark:text-gray-400">
          {total} file{total !== 1 ? 's' : ''}
        </span>
        <div className="flex items-center gap-2">
          <span className="text-sm text-gray-500 dark:text-gray-400">Sort by:</span>
          <select
            value={sort.field}
            onChange={(e) => handleSort(e.target.value as FileSortField)}
            className="text-sm border border-gray-300 dark:border-gray-600 rounded px-2 py-1 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100"
          >
            <option value="name">Name</option>
            <option value="createdAt">Date</option>
            <option value="fileSize">Size</option>
          </select>
          <button
            onClick={() => setSort((prev) => ({ ...prev, order: prev.order === 'asc' ? 'desc' : 'asc' }))}
            className="p-1 text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
            title={sort.order === 'asc' ? 'Ascending' : 'Descending'}
          >
            {sort.order === 'asc' ? (
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 4h13M3 8h9m-9 4h6m4 0l4-4m0 0l4 4m-4-4v12" />
              </svg>
            ) : (
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 4h13M3 8h9m-9 4h9m5-4v12m0 0l-4-4m4 4l4-4" />
              </svg>
            )}
          </button>
        </div>
      </div>

      {/* File Grid/List */}
      {viewMode === 'grid' ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4 px-4">
          {files.map((file) => (
            <FileGridItem
              key={file.id}
              file={file}
              onClick={() => handleFileClick(file)}
              onDoubleClick={() => handleFileDoubleClick(file)}
              onContextMenu={(e) => handleContextMenu(e, file)}
            />
          ))}
        </div>
      ) : (
        <div className="divide-y divide-gray-200 dark:divide-gray-700">
          {files.map((file) => (
            <FileListItem
              key={file.id}
              file={file}
              onClick={() => handleFileClick(file)}
              onDoubleClick={() => handleFileDoubleClick(file)}
              onContextMenu={(e) => handleContextMenu(e, file)}
            />
          ))}
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-2 mt-6 px-4">
          <button
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={page === 1}
            className="px-3 py-1 text-sm border border-gray-300 dark:border-gray-600 rounded hover:bg-gray-100 dark:hover:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Previous
          </button>
          <span className="text-sm text-gray-600 dark:text-gray-400">
            Page {page} of {totalPages}
          </span>
          <button
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            disabled={page === totalPages}
            className="px-3 py-1 text-sm border border-gray-300 dark:border-gray-600 rounded hover:bg-gray-100 dark:hover:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Next
          </button>
        </div>
      )}

      {/* Context Menu */}
      {contextMenu.show && contextMenu.file && (
        <div
          ref={contextMenuRef}
          className="fixed bg-white dark:bg-gray-800 rounded-lg shadow-lg border dark:border-gray-700 py-1 z-50 min-w-[160px]"
          style={{ top: contextMenu.y, left: contextMenu.x }}
        >
          <button
            onClick={() => {
              handleFileDoubleClick(contextMenu.file!);
              setContextMenu((prev) => ({ ...prev, show: false }));
            }}
            className="w-full px-4 py-2 text-left text-sm hover:bg-gray-100 dark:hover:bg-gray-700 flex items-center text-gray-900 dark:text-gray-100"
          >
            <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
            </svg>
            Preview
          </button>
          <button
            onClick={() => handleDownload(contextMenu.file!)}
            className="w-full px-4 py-2 text-left text-sm hover:bg-gray-100 dark:hover:bg-gray-700 flex items-center text-gray-900 dark:text-gray-100"
          >
            <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
            </svg>
            Download
          </button>
          <button
            onClick={() => handleShare(contextMenu.file!)}
            className="w-full px-4 py-2 text-left text-sm hover:bg-gray-100 dark:hover:bg-gray-700 flex items-center text-gray-900 dark:text-gray-100"
          >
            <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z" />
            </svg>
            Share
          </button>
          <button
            onClick={() => handleVersionHistory(contextMenu.file!)}
            className="w-full px-4 py-2 text-left text-sm hover:bg-gray-100 dark:hover:bg-gray-700 flex items-center text-gray-900 dark:text-gray-100"
          >
            <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            Version History
          </button>
          <hr className="my-1 border-gray-200 dark:border-gray-700" />
          <button
            onClick={() => handleDelete(contextMenu.file!)}
            className="w-full px-4 py-2 text-left text-sm hover:bg-red-50 dark:hover:bg-red-900/20 text-red-600 dark:text-red-400 flex items-center"
          >
            <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
            </svg>
            Delete
          </button>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteConfirm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl p-6 w-full max-w-md">
            <h3 className="text-lg font-medium mb-2 text-gray-900 dark:text-gray-100">Delete File</h3>
            <p className="text-gray-600 dark:text-gray-400 mb-4">
              Are you sure you want to delete "{deleteConfirm.name}"? This action cannot be undone.
            </p>
            <div className="flex justify-end gap-3">
              <button
                onClick={() => setDeleteConfirm(null)}
                className="px-4 py-2 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg"
              >
                Cancel
              </button>
              <button
                onClick={confirmDelete}
                disabled={deleteMutation.isPending}
                className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:opacity-50"
              >
                {deleteMutation.isPending ? 'Deleting...' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Share Dialog */}
      {shareFile && (
        <ShareDialog
          isOpen={!!shareFile}
          onClose={() => setShareFile(null)}
          resourceType="file"
          resourceId={shareFile.id}
          resourceName={shareFile.name}
          resourceSize={shareFile.fileSize}
        />
      )}

      {/* Version History Dialog */}
      {versionHistoryFile && (
        <VersionHistoryDialog
          isOpen={!!versionHistoryFile}
          onClose={() => setVersionHistoryFile(null)}
          fileId={versionHistoryFile.id}
          fileName={versionHistoryFile.name}
        />
      )}
    </div>
  );
};

// File Grid Item Component
interface FileItemProps {
  file: FileMetadata;
  onClick: () => void;
  onDoubleClick: () => void;
  onContextMenu: (e: React.MouseEvent) => void;
}

const FileGridItem: React.FC<FileItemProps> = ({
  file,
  onClick,
  onDoubleClick,
  onContextMenu,
}) => {
  const fileType = getFileTypeFromMime(file.mimeType || '');

  return (
    <div
      className="flex flex-col items-center p-4 rounded-lg border border-transparent hover:border-gray-200 dark:hover:border-gray-600 hover:bg-gray-50 dark:hover:bg-gray-800 cursor-pointer transition-colors group"
      onClick={onClick}
      onDoubleClick={onDoubleClick}
      onContextMenu={onContextMenu}
    >
      {/* File icon */}
      <div className="relative">
        <FileIcon type={fileType} className="w-12 h-12" />
      </div>

      {/* File name */}
      <p className="mt-2 text-sm text-center font-medium text-gray-900 dark:text-gray-100 truncate max-w-full">
        {file.name}
      </p>

      {/* File size */}
      <p className="text-xs text-gray-500 dark:text-gray-400">
        {formatFileSize(file.fileSize)}
      </p>
    </div>
  );
};

// File List Item Component
const FileListItem: React.FC<FileItemProps> = ({
  file,
  onClick,
  onDoubleClick,
  onContextMenu,
}) => {
  const fileType = getFileTypeFromMime(file.mimeType || '');

  return (
    <div
      className="flex items-center px-4 py-3 hover:bg-gray-50 dark:hover:bg-gray-800 cursor-pointer transition-colors"
      onClick={onClick}
      onDoubleClick={onDoubleClick}
      onContextMenu={onContextMenu}
    >
      {/* File icon */}
      <FileIcon type={fileType} className="w-8 h-8" />

      {/* File info */}
      <div className="flex-1 ml-3 min-w-0">
        <p className="text-sm font-medium text-gray-900 dark:text-gray-100 truncate">{file.name}</p>
        <p className="text-xs text-gray-500 dark:text-gray-400">
          {file.mimeType || 'Unknown type'}
        </p>
      </div>

      {/* Size */}
      <div className="text-sm text-gray-500 dark:text-gray-400 mr-4 hidden sm:block">
        {formatFileSize(file.fileSize)}
      </div>

      {/* Date */}
      <div className="text-sm text-gray-500 dark:text-gray-400 w-28 hidden md:block">
        {new Date(file.createdAt).toLocaleDateString()}
      </div>
    </div>
  );
};

// File Icon Component
interface FileIconProps {
  type: string;
  className?: string;
}

const FileIcon: React.FC<FileIconProps> = ({ type, className = 'w-8 h-8' }) => {
  const getIconColor = () => {
    switch (type) {
      case 'pdf':
        return 'text-red-500';
      case 'document':
        return 'text-blue-500';
      case 'spreadsheet':
        return 'text-green-500';
      case 'presentation':
        return 'text-orange-500';
      case 'image':
        return 'text-purple-500';
      case 'video':
        return 'text-pink-500';
      case 'archive':
        return 'text-yellow-600';
      case 'text':
        return 'text-gray-500';
      default:
        return 'text-gray-400';
    }
  };

  const getIconPath = () => {
    switch (type) {
      case 'pdf':
        return (
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={1.5}
            d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z"
          />
        );
      case 'image':
        return (
          <>
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={1.5}
              d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
            />
          </>
        );
      case 'video':
        return (
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={1.5}
            d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z"
          />
        );
      case 'spreadsheet':
        return (
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={1.5}
            d="M3 10h18M3 14h18m-9-4v8m-7 0h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z"
          />
        );
      case 'archive':
        return (
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={1.5}
            d="M5 8h14M5 8a2 2 0 110-4h14a2 2 0 110 4M5 8v10a2 2 0 002 2h10a2 2 0 002-2V8m-9 4h4"
          />
        );
      default:
        return (
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={1.5}
            d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
          />
        );
    }
  };

  return (
    <svg
      className={`${className} ${getIconColor()}`}
      fill="none"
      stroke="currentColor"
      viewBox="0 0 24 24"
    >
      {getIconPath()}
    </svg>
  );
};

export default FileList;
