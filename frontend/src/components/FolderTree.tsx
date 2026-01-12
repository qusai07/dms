/**
 * FolderTree component - Sidebar folder hierarchy navigation.
 * Features:
 * - Expandable/collapsible tree structure
 * - Lazy loading of subfolders
 * - Current folder highlighting
 * - Folder color indicators
 */

import React, { useState, useCallback } from 'react';
import { useQuery } from '@tanstack/react-query';
import { fetchFolders } from '../services/folderService';
import type { Folder, FolderTreeNode } from '../types/folder';

interface FolderTreeProps {
  selectedFolderId: string | null;
  onFolderSelect: (folder: Folder | null) => void;
  className?: string;
}

interface TreeNodeProps {
  folder: FolderTreeNode;
  level: number;
  selectedFolderId: string | null;
  onFolderSelect: (folder: Folder) => void;
  expandedIds: Set<string>;
  onToggleExpand: (folderId: string) => void;
}

const FolderTree: React.FC<FolderTreeProps> = ({
  selectedFolderId,
  onFolderSelect,
  className = '',
}) => {
  const [expandedIds, setExpandedIds] = useState<Set<string>>(new Set());

  // Fetch root folders
  const {
    data: rootFolders,
    isLoading,
    error,
  } = useQuery({
    queryKey: ['folders', 'root'],
    queryFn: () => fetchFolders(null),
  });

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

  if (isLoading) {
    return (
      <div className={`p-4 ${className}`}>
        <div className="animate-pulse space-y-2">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-8 bg-gray-200 rounded" />
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className={`p-4 text-red-600 text-sm ${className}`}>
        Failed to load folders
      </div>
    );
  }

  return (
    <div className={`overflow-y-auto ${className}`}>
      {/* Root/Home item */}
      <button
        onClick={handleRootClick}
        className={`w-full flex items-center px-3 py-2 text-left text-sm font-medium transition-colors ${
          selectedFolderId === null
            ? 'bg-blue-100 text-blue-700'
            : 'text-gray-700 hover:bg-gray-100'
        }`}
      >
        <svg
          className="w-5 h-5 mr-2 text-gray-500"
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
          />
        ))}
      </div>

      {rootFolders?.length === 0 && (
        <div className="px-4 py-8 text-center text-gray-500 text-sm">
          No folders yet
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
}) => {
  const isExpanded = expandedIds.has(folder.id);
  const isSelected = selectedFolderId === folder.id;
  const hasChildren = folder.folderCount > 0;

  // Lazy load children only when expanded
  const {
    data: children,
    isLoading: isLoadingChildren,
  } = useQuery({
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

  return (
    <div>
      <div
        className={`flex items-center py-1.5 px-2 cursor-pointer transition-colors ${
          isSelected
            ? 'bg-blue-100 text-blue-700'
            : 'text-gray-700 hover:bg-gray-100'
        }`}
        style={{ paddingLeft: `${level * 16 + 8}px` }}
        onClick={handleClick}
      >
        {/* Expand/Collapse button */}
        <button
          onClick={handleToggle}
          className={`w-5 h-5 flex items-center justify-center mr-1 ${
            hasChildren ? 'text-gray-500' : 'text-transparent'
          }`}
          disabled={!hasChildren}
        >
          {isLoadingChildren ? (
            <svg
              className="w-3 h-3 animate-spin"
              fill="none"
              viewBox="0 0 24 24"
            >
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
              className={`w-3 h-3 transition-transform ${
                isExpanded ? 'rotate-90' : ''
              }`}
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
        <div
          className="w-5 h-5 mr-2 flex items-center justify-center"
          style={{ color: folder.color }}
        >
          <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
            <path d="M2 6a2 2 0 012-2h5l2 2h5a2 2 0 012 2v6a2 2 0 01-2 2H4a2 2 0 01-2-2V6z" />
          </svg>
        </div>

        {/* Folder name */}
        <span className="flex-1 truncate text-sm">{folder.name}</span>

        {/* File count badge */}
        {folder.fileCount > 0 && (
          <span className="ml-2 px-1.5 py-0.5 text-xs bg-gray-200 text-gray-600 rounded-full">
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
            />
          ))}
        </div>
      )}
    </div>
  );
};

export default FolderTree;
