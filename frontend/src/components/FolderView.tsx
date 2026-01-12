/**
 * FolderView component - Displays folders and files in grid/list view.
 * Features:
 * - Grid and list view toggle
 * - Right-click context menu
 * - Folder color indicators
 * - File/folder count badges
 * - Permissions management
 */

import React, { useState, useCallback, useRef, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { fetchFolders, createFolder, updateFolder, deleteFolder } from '../services/folderService';
import type { Folder, ViewMode, CreateFolderRequest } from '../types/folder';
import { formatFolderSize, DEFAULT_FOLDER_COLORS } from '../types/folder';
import PermissionsDialog from './PermissionsDialog';

interface FolderViewProps {
  parentFolderId: string | null;
  viewMode: ViewMode;
  onViewModeChange: (mode: ViewMode) => void;
  onFolderOpen: (folder: Folder) => void;
  className?: string;
}

interface ContextMenuState {
  show: boolean;
  x: number;
  y: number;
  folder: Folder | null;
}

interface ModalState {
  type: 'create' | 'rename' | 'delete' | 'permissions' | null;
  folder?: Folder;
}

const FolderView: React.FC<FolderViewProps> = ({
  parentFolderId,
  viewMode,
  onViewModeChange,
  onFolderOpen,
  className = '',
}) => {
  const queryClient = useQueryClient();
  const [contextMenu, setContextMenu] = useState<ContextMenuState>({
    show: false,
    x: 0,
    y: 0,
    folder: null,
  });
  const [modal, setModal] = useState<ModalState>({ type: null });
  const [newFolderName, setNewFolderName] = useState('');
  const [selectedColor, setSelectedColor] = useState(DEFAULT_FOLDER_COLORS[0]);
  const contextMenuRef = useRef<HTMLDivElement>(null);

  // Fetch folders for current parent
  const {
    data: folders,
    isLoading,
    error,
    refetch,
  } = useQuery({
    queryKey: ['folders', parentFolderId ?? 'root'],
    queryFn: () => fetchFolders(parentFolderId),
  });

  // Create folder mutation
  const createMutation = useMutation({
    mutationFn: (request: CreateFolderRequest) => createFolder(request),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['folders'] });
      setModal({ type: null });
      setNewFolderName('');
    },
  });

  // Rename folder mutation
  const renameMutation = useMutation({
    mutationFn: ({ id, name }: { id: string; name: string }) =>
      updateFolder(id, { name }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['folders'] });
      setModal({ type: null });
      setNewFolderName('');
    },
  });

  // Delete folder mutation
  const deleteMutation = useMutation({
    mutationFn: (id: string) => deleteFolder(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['folders'] });
      setModal({ type: null });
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
    (e: React.MouseEvent, folder: Folder) => {
      e.preventDefault();
      setContextMenu({
        show: true,
        x: e.clientX,
        y: e.clientY,
        folder,
      });
    },
    []
  );

  const handleFolderDoubleClick = useCallback(
    (folder: Folder) => {
      onFolderOpen(folder);
    },
    [onFolderOpen]
  );

  const handleNewFolder = useCallback(() => {
    setModal({ type: 'create' });
    setNewFolderName('New Folder');
    setSelectedColor(DEFAULT_FOLDER_COLORS[Math.floor(Math.random() * DEFAULT_FOLDER_COLORS.length)]);
  }, []);

  const handleCreateFolder = useCallback(() => {
    if (newFolderName.trim()) {
      createMutation.mutate({
        name: newFolderName.trim(),
        parentId: parentFolderId ?? undefined,
        color: selectedColor,
      });
    }
  }, [newFolderName, parentFolderId, selectedColor, createMutation]);

  const handleRenameFolder = useCallback(() => {
    if (modal.folder && newFolderName.trim()) {
      renameMutation.mutate({
        id: modal.folder.id,
        name: newFolderName.trim(),
      });
    }
  }, [modal.folder, newFolderName, renameMutation]);

  const handleDeleteFolder = useCallback(() => {
    if (modal.folder) {
      deleteMutation.mutate(modal.folder.id);
    }
  }, [modal.folder, deleteMutation]);

  const openRenameModal = useCallback((folder: Folder) => {
    setModal({ type: 'rename', folder });
    setNewFolderName(folder.name);
    setContextMenu((prev) => ({ ...prev, show: false }));
  }, []);

  const openDeleteModal = useCallback((folder: Folder) => {
    setModal({ type: 'delete', folder });
    setContextMenu((prev) => ({ ...prev, show: false }));
  }, []);

  const openPermissionsModal = useCallback((folder: Folder) => {
    setModal({ type: 'permissions', folder });
    setContextMenu((prev) => ({ ...prev, show: false }));
  }, []);

  if (isLoading) {
    return (
      <div className={`p-6 ${className}`}>
        <div className="animate-pulse grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="h-24 bg-gray-200 rounded-lg" />
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className={`p-6 text-center ${className}`}>
        <p className="text-red-600 mb-4">Failed to load folders</p>
        <button
          onClick={() => refetch()}
          className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
        >
          Retry
        </button>
      </div>
    );
  }

  return (
    <div className={className}>
      {/* Toolbar */}
      <div className="flex items-center justify-between mb-4 px-4">
        <button
          onClick={handleNewFolder}
          className="inline-flex items-center px-3 py-1.5 text-sm bg-blue-600 text-white rounded hover:bg-blue-700 transition-colors"
        >
          <svg
            className="w-4 h-4 mr-1"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M12 4v16m8-8H4"
            />
          </svg>
          New Folder
        </button>

        {/* View mode toggle */}
        <div className="flex items-center border rounded-lg overflow-hidden">
          <button
            onClick={() => onViewModeChange('grid')}
            className={`p-2 ${
              viewMode === 'grid'
                ? 'bg-blue-100 text-blue-600'
                : 'text-gray-500 hover:bg-gray-100'
            }`}
            title="Grid view"
          >
            <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
              <path d="M5 3a2 2 0 00-2 2v2a2 2 0 002 2h2a2 2 0 002-2V5a2 2 0 00-2-2H5zM5 11a2 2 0 00-2 2v2a2 2 0 002 2h2a2 2 0 002-2v-2a2 2 0 00-2-2H5zM11 5a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V5zM11 13a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" />
            </svg>
          </button>
          <button
            onClick={() => onViewModeChange('list')}
            className={`p-2 ${
              viewMode === 'list'
                ? 'bg-blue-100 text-blue-600'
                : 'text-gray-500 hover:bg-gray-100'
            }`}
            title="List view"
          >
            <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
              <path
                fillRule="evenodd"
                d="M3 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm0 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm0 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm0 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1z"
                clipRule="evenodd"
              />
            </svg>
          </button>
        </div>
      </div>

      {/* Folders */}
      {folders && folders.length > 0 ? (
        viewMode === 'grid' ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4 px-4">
            {folders.map((folder) => (
              <FolderGridItem
                key={folder.id}
                folder={folder}
                onDoubleClick={() => handleFolderDoubleClick(folder)}
                onContextMenu={(e) => handleContextMenu(e, folder)}
              />
            ))}
          </div>
        ) : (
          <div className="divide-y divide-gray-200">
            {folders.map((folder) => (
              <FolderListItem
                key={folder.id}
                folder={folder}
                onDoubleClick={() => handleFolderDoubleClick(folder)}
                onContextMenu={(e) => handleContextMenu(e, folder)}
              />
            ))}
          </div>
        )
      ) : (
        <div className="text-center py-12 text-gray-500">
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
              d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z"
            />
          </svg>
          <p className="mt-2">No folders here</p>
          <button
            onClick={handleNewFolder}
            className="mt-4 text-blue-600 hover:text-blue-700"
          >
            Create a new folder
          </button>
        </div>
      )}

      {/* Context Menu */}
      {contextMenu.show && contextMenu.folder && (
        <div
          ref={contextMenuRef}
          className="fixed bg-white rounded-lg shadow-lg border py-1 z-50 min-w-[160px]"
          style={{ top: contextMenu.y, left: contextMenu.x }}
        >
          <button
            onClick={() => {
              handleFolderDoubleClick(contextMenu.folder!);
              setContextMenu((prev) => ({ ...prev, show: false }));
            }}
            className="w-full px-4 py-2 text-left text-sm hover:bg-gray-100 flex items-center"
          >
            <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 19a2 2 0 01-2-2V7a2 2 0 012-2h4l2 2h4a2 2 0 012 2v1M5 19h14a2 2 0 002-2v-5a2 2 0 00-2-2H9a2 2 0 00-2 2v5a2 2 0 01-2 2z" />
            </svg>
            Open
          </button>
          <button
            onClick={() => openRenameModal(contextMenu.folder!)}
            className="w-full px-4 py-2 text-left text-sm hover:bg-gray-100 flex items-center"
          >
            <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
            </svg>
            Rename
          </button>
          <button
            onClick={() => openPermissionsModal(contextMenu.folder!)}
            className="w-full px-4 py-2 text-left text-sm hover:bg-gray-100 flex items-center"
          >
            <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
            </svg>
            Permissions
          </button>
          <hr className="my-1" />
          <button
            onClick={() => openDeleteModal(contextMenu.folder!)}
            className="w-full px-4 py-2 text-left text-sm hover:bg-red-50 text-red-600 flex items-center"
          >
            <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
            </svg>
            Delete
          </button>
        </div>
      )}

      {/* Create/Rename Modal */}
      {(modal.type === 'create' || modal.type === 'rename') && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-xl p-6 w-full max-w-md">
            <h3 className="text-lg font-medium mb-4">
              {modal.type === 'create' ? 'New Folder' : 'Rename Folder'}
            </h3>
            <input
              type="text"
              value={newFolderName}
              onChange={(e) => setNewFolderName(e.target.value)}
              className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              placeholder="Folder name"
              autoFocus
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  modal.type === 'create' ? handleCreateFolder() : handleRenameFolder();
                }
              }}
            />

            {modal.type === 'create' && (
              <div className="mt-4">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Color
                </label>
                <div className="flex flex-wrap gap-2">
                  {DEFAULT_FOLDER_COLORS.map((color) => (
                    <button
                      key={color}
                      onClick={() => setSelectedColor(color)}
                      className={`w-8 h-8 rounded-full border-2 ${
                        selectedColor === color
                          ? 'border-gray-800 ring-2 ring-offset-2 ring-blue-500'
                          : 'border-transparent'
                      }`}
                      style={{ backgroundColor: color }}
                    />
                  ))}
                </div>
              </div>
            )}

            <div className="flex justify-end gap-3 mt-6">
              <button
                onClick={() => setModal({ type: null })}
                className="px-4 py-2 text-gray-700 hover:bg-gray-100 rounded-lg"
              >
                Cancel
              </button>
              <button
                onClick={modal.type === 'create' ? handleCreateFolder : handleRenameFolder}
                disabled={!newFolderName.trim() || createMutation.isPending || renameMutation.isPending}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
              >
                {createMutation.isPending || renameMutation.isPending ? 'Saving...' : 'Save'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {modal.type === 'delete' && modal.folder && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-xl p-6 w-full max-w-md">
            <h3 className="text-lg font-medium mb-2">Delete Folder</h3>
            <p className="text-gray-600 mb-4">
              Are you sure you want to delete "{modal.folder.name}"? This will also delete all files and subfolders inside.
            </p>
            <div className="flex justify-end gap-3">
              <button
                onClick={() => setModal({ type: null })}
                className="px-4 py-2 text-gray-700 hover:bg-gray-100 rounded-lg"
              >
                Cancel
              </button>
              <button
                onClick={handleDeleteFolder}
                disabled={deleteMutation.isPending}
                className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:opacity-50"
              >
                {deleteMutation.isPending ? 'Deleting...' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Permissions Dialog */}
      {modal.type === 'permissions' && modal.folder && (
        <PermissionsDialog
          isOpen={true}
          onClose={() => setModal({ type: null })}
          resourceType="folder"
          resourceId={modal.folder.id}
          resourceName={modal.folder.name}
          onSuccess={() => queryClient.invalidateQueries({ queryKey: ['folders'] })}
        />
      )}
    </div>
  );
};

interface FolderItemProps {
  folder: Folder;
  onDoubleClick: () => void;
  onContextMenu: (e: React.MouseEvent) => void;
}

const FolderGridItem: React.FC<FolderItemProps> = ({
  folder,
  onDoubleClick,
  onContextMenu,
}) => {
  return (
    <div
      className="flex flex-col items-center p-4 rounded-lg border border-transparent hover:border-gray-200 hover:bg-gray-50 cursor-pointer transition-colors group"
      onDoubleClick={onDoubleClick}
      onContextMenu={onContextMenu}
    >
      {/* Folder icon with color */}
      <div className="relative" style={{ color: folder.color }}>
        <svg className="w-16 h-16" fill="currentColor" viewBox="0 0 20 20">
          <path d="M2 6a2 2 0 012-2h5l2 2h5a2 2 0 012 2v6a2 2 0 01-2 2H4a2 2 0 01-2-2V6z" />
        </svg>
        {/* File count badge */}
        {folder.fileCount > 0 && (
          <span className="absolute -top-1 -right-1 bg-gray-700 text-white text-xs px-1.5 py-0.5 rounded-full min-w-[20px] text-center">
            {folder.fileCount}
          </span>
        )}
      </div>

      {/* Folder name */}
      <p className="mt-2 text-sm text-center font-medium text-gray-900 truncate max-w-full">
        {folder.name}
      </p>

      {/* Subfolder count */}
      {folder.folderCount > 0 && (
        <p className="text-xs text-gray-500">
          {folder.folderCount} folder{folder.folderCount !== 1 ? 's' : ''}
        </p>
      )}
    </div>
  );
};

const FolderListItem: React.FC<FolderItemProps> = ({
  folder,
  onDoubleClick,
  onContextMenu,
}) => {
  return (
    <div
      className="flex items-center px-4 py-3 hover:bg-gray-50 cursor-pointer transition-colors"
      onDoubleClick={onDoubleClick}
      onContextMenu={onContextMenu}
    >
      {/* Folder icon */}
      <div style={{ color: folder.color }}>
        <svg className="w-8 h-8" fill="currentColor" viewBox="0 0 20 20">
          <path d="M2 6a2 2 0 012-2h5l2 2h5a2 2 0 012 2v6a2 2 0 01-2 2H4a2 2 0 01-2-2V6z" />
        </svg>
      </div>

      {/* Folder info */}
      <div className="flex-1 ml-3 min-w-0">
        <p className="text-sm font-medium text-gray-900 truncate">{folder.name}</p>
        <p className="text-xs text-gray-500">
          {folder.folderCount} folder{folder.folderCount !== 1 ? 's' : ''},{' '}
          {folder.fileCount} file{folder.fileCount !== 1 ? 's' : ''}
        </p>
      </div>

      {/* Size */}
      <div className="text-sm text-gray-500 mr-4">
        {formatFolderSize(folder.totalSize)}
      </div>

      {/* Date */}
      <div className="text-sm text-gray-500 w-32">
        {new Date(folder.updatedAt).toLocaleDateString()}
      </div>
    </div>
  );
};

export default FolderView;
