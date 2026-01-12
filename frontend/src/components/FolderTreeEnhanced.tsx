/**
 * FolderTreeEnhanced component - Enhanced sidebar folder hierarchy navigation.
 * Features:
 * - Expandable/collapsible tree structure
 * - Lazy loading of subfolders
 * - Current folder highlighting
 * - Folder color indicators
 * - Right-click context menu (create, rename, delete, permissions)
 * - Drag and drop support (folders)
 * - Dark mode support
 */

import React, { useState, useCallback, useRef, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  fetchFolders,
  createFolder,
  updateFolder,
  deleteFolder,
  moveFolder,
} from '../services/folderService';
import type { Folder, FolderTreeNode, CreateFolderRequest } from '../types/folder';
import { DEFAULT_FOLDER_COLORS } from '../types/folder';

interface FolderTreeEnhancedProps {
  selectedFolderId: string | null;
  onFolderSelect: (folder: Folder | null) => void;
  className?: string;
  showContextMenu?: boolean;
  onNotification?: (type: 'success' | 'error', message: string) => void;
}

interface TreeNodeProps {
  folder: FolderTreeNode;
  level: number;
  selectedFolderId: string | null;
  onFolderSelect: (folder: Folder) => void;
  expandedIds: Set<string>;
  onToggleExpand: (folderId: string) => void;
  onContextMenu?: (e: React.MouseEvent, folder: Folder) => void;
  onDrop?: (targetFolderId: string, draggedFolderId: string) => void;
}

interface ContextMenuState {
  show: boolean;
  x: number;
  y: number;
  folder: Folder | null;
  targetType: 'folder' | 'root';
}

interface ModalState {
  type: 'create' | 'rename' | 'delete' | null;
  folder?: Folder;
  parentId?: string | null;
}

const FolderTreeEnhanced: React.FC<FolderTreeEnhancedProps> = ({
  selectedFolderId,
  onFolderSelect,
  className = '',
  showContextMenu = true,
  onNotification,
}) => {
  const queryClient = useQueryClient();
  const [expandedIds, setExpandedIds] = useState<Set<string>>(new Set());
  const [contextMenu, setContextMenu] = useState<ContextMenuState>({
    show: false,
    x: 0,
    y: 0,
    folder: null,
    targetType: 'folder',
  });
  const [modal, setModal] = useState<ModalState>({ type: null });
  const [newFolderName, setNewFolderName] = useState('');
  const [selectedColor, setSelectedColor] = useState(DEFAULT_FOLDER_COLORS[0]);
  const contextMenuRef = useRef<HTMLDivElement>(null);

  // Fetch root folders
  const {
    data: rootFolders,
    isLoading,
    error,
  } = useQuery({
    queryKey: ['folders', 'root'],
    queryFn: () => fetchFolders(null),
  });

  // Create folder mutation
  const createMutation = useMutation({
    mutationFn: (request: CreateFolderRequest) => createFolder(request),
    onSuccess: (newFolder) => {
      queryClient.invalidateQueries({ queryKey: ['folders'] });
      setModal({ type: null });
      setNewFolderName('');
      onNotification?.('success', `Folder "${newFolder.name}" created`);
    },
    onError: () => {
      onNotification?.('error', 'Failed to create folder');
    },
  });

  // Rename folder mutation
  const renameMutation = useMutation({
    mutationFn: ({ id, name }: { id: string; name: string }) => updateFolder(id, { name }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['folders'] });
      setModal({ type: null });
      setNewFolderName('');
      onNotification?.('success', 'Folder renamed');
    },
    onError: () => {
      onNotification?.('error', 'Failed to rename folder');
    },
  });

  // Delete folder mutation
  const deleteMutation = useMutation({
    mutationFn: (id: string) => deleteFolder(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['folders'] });
      setModal({ type: null });
      if (selectedFolderId === modal.folder?.id) {
        onFolderSelect(null);
      }
      onNotification?.('success', 'Folder deleted');
    },
    onError: () => {
      onNotification?.('error', 'Failed to delete folder');
    },
  });

  // Move folder mutation
  const moveMutation = useMutation({
    mutationFn: ({ folderId, newParentId }: { folderId: string; newParentId: string | null }) =>
      moveFolder(folderId, newParentId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['folders'] });
      onNotification?.('success', 'Folder moved');
    },
    onError: () => {
      onNotification?.('error', 'Failed to move folder');
    },
  });

  // Close context menu on outside click
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (contextMenuRef.current && !contextMenuRef.current.contains(event.target as Node)) {
        setContextMenu((prev) => ({ ...prev, show: false }));
      }
    };

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setContextMenu((prev) => ({ ...prev, show: false }));
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, []);

  const handleToggleExpand = useCallback((folderId: string) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(folderId)) {
        next.delete(folderId);
      } else {
        next.add(folderId);
      }
      return next;
    });
  }, []);

  const handleRootClick = useCallback(() => {
    onFolderSelect(null);
  }, [onFolderSelect]);

  const handleRootContextMenu = useCallback((e: React.MouseEvent) => {
    if (!showContextMenu) return;
    e.preventDefault();
    setContextMenu({
      show: true,
      x: e.clientX,
      y: e.clientY,
      folder: null,
      targetType: 'root',
    });
  }, [showContextMenu]);

  const handleFolderContextMenu = useCallback(
    (e: React.MouseEvent, folder: Folder) => {
      if (!showContextMenu) return;
      e.preventDefault();
      e.stopPropagation();
      setContextMenu({
        show: true,
        x: e.clientX,
        y: e.clientY,
        folder,
        targetType: 'folder',
      });
    },
    [showContextMenu]
  );

  const handleDrop = useCallback(
    (targetFolderId: string, draggedFolderId: string) => {
      if (targetFolderId !== draggedFolderId) {
        moveMutation.mutate({ folderId: draggedFolderId, newParentId: targetFolderId });
      }
    },
    [moveMutation]
  );

  const openCreateModal = useCallback((parentId: string | null) => {
    setModal({ type: 'create', parentId });
    setNewFolderName('New Folder');
    setSelectedColor(DEFAULT_FOLDER_COLORS[Math.floor(Math.random() * DEFAULT_FOLDER_COLORS.length)]);
    setContextMenu((prev) => ({ ...prev, show: false }));
  }, []);

  const openRenameModal = useCallback((folder: Folder) => {
    setModal({ type: 'rename', folder });
    setNewFolderName(folder.name);
    setContextMenu((prev) => ({ ...prev, show: false }));
  }, []);

  const openDeleteModal = useCallback((folder: Folder) => {
    setModal({ type: 'delete', folder });
    setContextMenu((prev) => ({ ...prev, show: false }));
  }, []);

  const handleCreateFolder = useCallback(() => {
    if (newFolderName.trim()) {
      createMutation.mutate({
        name: newFolderName.trim(),
        parentId: modal.parentId ?? undefined,
        color: selectedColor,
      });
    }
  }, [newFolderName, modal.parentId, selectedColor, createMutation]);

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

  if (isLoading) {
    return (
      <div className={`p-4 ${className}`}>
        <div className="animate-pulse space-y-2">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-8 bg-gray-200 dark:bg-gray-700 rounded" />
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className={`p-4 text-red-600 dark:text-red-400 text-sm ${className}`}>
        Failed to load folders
      </div>
    );
  }

  return (
    <div className={`overflow-y-auto ${className}`}>
      {/* Root/Home item */}
      <button
        onClick={handleRootClick}
        onContextMenu={handleRootContextMenu}
        className={`w-full flex items-center px-3 py-2 text-left text-sm font-medium transition-colors ${
          selectedFolderId === null
            ? 'bg-blue-100 text-blue-700 dark:bg-blue-900/50 dark:text-blue-300'
            : 'text-gray-700 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-800'
        }`}
      >
        <svg
          className="w-5 h-5 mr-2 text-gray-500 dark:text-gray-400"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6"
          />
        </svg>
        All Documents
      </button>

      {/* Folder tree */}
      <div className="mt-1">
        {rootFolders?.map((folder) => (
          <TreeNode
            key={folder.id}
            folder={folder}
            level={0}
            selectedFolderId={selectedFolderId}
            onFolderSelect={onFolderSelect}
            expandedIds={expandedIds}
            onToggleExpand={handleToggleExpand}
            onContextMenu={handleFolderContextMenu}
            onDrop={handleDrop}
          />
        ))}
      </div>

      {rootFolders?.length === 0 && (
        <div className="px-4 py-8 text-center text-gray-500 dark:text-gray-400 text-sm">
          No folders yet
          <button
            onClick={() => openCreateModal(null)}
            className="mt-2 block mx-auto text-blue-600 dark:text-blue-400 hover:underline"
          >
            Create one
          </button>
        </div>
      )}

      {/* Context Menu */}
      {contextMenu.show && (
        <div
          ref={contextMenuRef}
          className="fixed bg-white dark:bg-gray-800 rounded-lg shadow-lg border dark:border-gray-700 py-1 z-50 min-w-[160px]"
          style={{ top: contextMenu.y, left: contextMenu.x }}
        >
          {/* New Folder option - available for both root and folders */}
          <button
            onClick={() =>
              openCreateModal(contextMenu.targetType === 'root' ? null : contextMenu.folder?.id ?? null)
            }
            className="w-full px-4 py-2 text-left text-sm hover:bg-gray-100 dark:hover:bg-gray-700 flex items-center text-gray-700 dark:text-gray-300"
          >
            <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M9 13h6m-3-3v6m-9 1V7a2 2 0 012-2h6l2 2h6a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2z"
              />
            </svg>
            New Folder
          </button>

          {/* Folder-specific options */}
          {contextMenu.targetType === 'folder' && contextMenu.folder && (
            <>
              <button
                onClick={() => {
                  onFolderSelect(contextMenu.folder!);
                  setContextMenu((prev) => ({ ...prev, show: false }));
                }}
                className="w-full px-4 py-2 text-left text-sm hover:bg-gray-100 dark:hover:bg-gray-700 flex items-center text-gray-700 dark:text-gray-300"
              >
                <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M5 19a2 2 0 01-2-2V7a2 2 0 012-2h4l2 2h4a2 2 0 012 2v1M5 19h14a2 2 0 002-2v-5a2 2 0 00-2-2H9a2 2 0 00-2 2v5a2 2 0 01-2 2z"
                  />
                </svg>
                Open
              </button>

              <hr className="my-1 border-gray-200 dark:border-gray-700" />

              <button
                onClick={() => openRenameModal(contextMenu.folder!)}
                className="w-full px-4 py-2 text-left text-sm hover:bg-gray-100 dark:hover:bg-gray-700 flex items-center text-gray-700 dark:text-gray-300"
              >
                <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"
                  />
                </svg>
                Rename
              </button>

              <hr className="my-1 border-gray-200 dark:border-gray-700" />

              <button
                onClick={() => openDeleteModal(contextMenu.folder!)}
                className="w-full px-4 py-2 text-left text-sm hover:bg-red-50 dark:hover:bg-red-900/30 text-red-600 dark:text-red-400 flex items-center"
              >
                <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                  />
                </svg>
                Delete
              </button>
            </>
          )}
        </div>
      )}

      {/* Create/Rename Modal */}
      {(modal.type === 'create' || modal.type === 'rename') && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl p-6 w-full max-w-md mx-4">
            <h3 className="text-lg font-medium mb-4 text-gray-900 dark:text-gray-100">
              {modal.type === 'create' ? 'New Folder' : 'Rename Folder'}
            </h3>
            <input
              type="text"
              value={newFolderName}
              onChange={(e) => setNewFolderName(e.target.value)}
              className="w-full px-3 py-2 border dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              placeholder="Folder name"
              autoFocus
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  modal.type === 'create' ? handleCreateFolder() : handleRenameFolder();
                }
                if (e.key === 'Escape') {
                  setModal({ type: null });
                }
              }}
            />

            {modal.type === 'create' && (
              <div className="mt-4">
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Color
                </label>
                <div className="flex flex-wrap gap-2">
                  {DEFAULT_FOLDER_COLORS.map((color) => (
                    <button
                      key={color}
                      onClick={() => setSelectedColor(color)}
                      className={`w-8 h-8 rounded-full border-2 transition-all ${
                        selectedColor === color
                          ? 'border-gray-800 dark:border-white ring-2 ring-offset-2 ring-blue-500'
                          : 'border-transparent hover:border-gray-400'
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
                className="px-4 py-2 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={modal.type === 'create' ? handleCreateFolder : handleRenameFolder}
                disabled={!newFolderName.trim() || createMutation.isPending || renameMutation.isPending}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 transition-colors"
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
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl p-6 w-full max-w-md mx-4">
            <h3 className="text-lg font-medium mb-2 text-gray-900 dark:text-gray-100">Delete Folder</h3>
            <p className="text-gray-600 dark:text-gray-400 mb-4">
              Are you sure you want to delete "{modal.folder.name}"? This will also delete all files
              and subfolders inside.
            </p>
            <div className="flex justify-end gap-3">
              <button
                onClick={() => setModal({ type: null })}
                className="px-4 py-2 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleDeleteFolder}
                disabled={deleteMutation.isPending}
                className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:opacity-50 transition-colors"
              >
                {deleteMutation.isPending ? 'Deleting...' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

const TreeNode: React.FC<TreeNodeProps> = ({
  folder,
  level,
  selectedFolderId,
  onFolderSelect,
  expandedIds,
  onToggleExpand,
  onContextMenu,
  onDrop,
}) => {
  const isExpanded = expandedIds.has(folder.id);
  const isSelected = selectedFolderId === folder.id;
  const hasChildren = folder.folderCount > 0;
  const [isDragOver, setIsDragOver] = useState(false);

  // Lazy load children only when expanded
  const { data: children, isLoading: isLoadingChildren } = useQuery({
    queryKey: ['folders', folder.id],
    queryFn: () => fetchFolders(folder.id),
    enabled: isExpanded && hasChildren,
  });

  const handleClick = useCallback(
    (e: React.MouseEvent) => {
      e.stopPropagation();
      onFolderSelect(folder);
    },
    [folder, onFolderSelect]
  );

  const handleToggle = useCallback(
    (e: React.MouseEvent) => {
      e.stopPropagation();
      if (hasChildren) {
        onToggleExpand(folder.id);
      }
    },
    [folder.id, hasChildren, onToggleExpand]
  );

  const handleContextMenu = useCallback(
    (e: React.MouseEvent) => {
      onContextMenu?.(e, folder);
    },
    [folder, onContextMenu]
  );

  // Drag and drop handlers
  const handleDragStart = useCallback(
    (e: React.DragEvent) => {
      e.dataTransfer.setData('text/plain', folder.id);
      e.dataTransfer.effectAllowed = 'move';
    },
    [folder.id]
  );

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    setIsDragOver(true);
  }, []);

  const handleDragLeave = useCallback(() => {
    setIsDragOver(false);
  }, []);

  const handleDropEvent = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setIsDragOver(false);
      const draggedFolderId = e.dataTransfer.getData('text/plain');
      if (draggedFolderId && onDrop) {
        onDrop(folder.id, draggedFolderId);
      }
    },
    [folder.id, onDrop]
  );

  return (
    <div>
      <div
        draggable
        onDragStart={handleDragStart}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDropEvent}
        className={`flex items-center py-1.5 px-2 cursor-pointer transition-colors ${
          isDragOver
            ? 'bg-blue-100 dark:bg-blue-900/50'
            : isSelected
              ? 'bg-blue-100 text-blue-700 dark:bg-blue-900/50 dark:text-blue-300'
              : 'text-gray-700 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-800'
        }`}
        style={{ paddingLeft: `${level * 16 + 8}px` }}
        onClick={handleClick}
        onContextMenu={handleContextMenu}
      >
        {/* Expand/Collapse button */}
        <button
          onClick={handleToggle}
          className={`w-5 h-5 flex items-center justify-center mr-1 ${
            hasChildren ? 'text-gray-500 dark:text-gray-400' : 'text-transparent'
          }`}
          disabled={!hasChildren}
        >
          {isLoadingChildren ? (
            <svg className="w-3 h-3 animate-spin" fill="none" viewBox="0 0 24 24">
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
                d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
              />
            </svg>
          ) : (
            <svg
              className={`w-3 h-3 transition-transform ${isExpanded ? 'rotate-90' : ''}`}
              fill="currentColor"
              viewBox="0 0 20 20"
            >
              <path
                fillRule="evenodd"
                d="M7.293 14.707a1 1 0 010-1.414L10.586 10 7.293 6.707a1 1 0 011.414-1.414l4 4a1 1 0 010 1.414l-4 4a1 1 0 01-1.414 0z"
                clipRule="evenodd"
              />
            </svg>
          )}
        </button>

        {/* Folder icon with color */}
        <div className="w-5 h-5 mr-2 flex items-center justify-center" style={{ color: folder.color }}>
          <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
            <path d="M2 6a2 2 0 012-2h5l2 2h5a2 2 0 012 2v6a2 2 0 01-2 2H4a2 2 0 01-2-2V6z" />
          </svg>
        </div>

        {/* Folder name */}
        <span className="flex-1 truncate text-sm">{folder.name}</span>

        {/* File count badge */}
        {folder.fileCount > 0 && (
          <span className="ml-2 px-1.5 py-0.5 text-xs bg-gray-200 dark:bg-gray-700 text-gray-600 dark:text-gray-400 rounded-full">
            {folder.fileCount}
          </span>
        )}
      </div>

      {/* Children (lazy loaded) */}
      {isExpanded && children && (
        <div
          className="overflow-hidden transition-all duration-200"
          style={{ maxHeight: isExpanded ? '2000px' : '0' }}
        >
          {children.map((child) => (
            <TreeNode
              key={child.id}
              folder={child}
              level={level + 1}
              selectedFolderId={selectedFolderId}
              onFolderSelect={onFolderSelect}
              expandedIds={expandedIds}
              onToggleExpand={onToggleExpand}
              onContextMenu={onContextMenu}
              onDrop={onDrop}
            />
          ))}
        </div>
      )}
    </div>
  );
};

export default FolderTreeEnhanced;
