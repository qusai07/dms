/**
 * FiltersPanel Component
 *
 * Features:
 * - File type multi-select dropdown
 * - Folder selector with tree view
 * - Date range picker (from / to)
 * - Apply and Reset buttons
 * - Collapsible panel design
 * - Responsive layout
 */

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useSearch } from '../contexts/SearchContext';
import { fetchFolders } from '../services/folderService';
import { FILE_TYPE_OPTIONS, type SearchFilters } from '../types/search';
import type { Folder } from '../types/folder';

interface FiltersPanelProps {
  className?: string;
  onApply?: () => void;
}

const FiltersPanel: React.FC<FiltersPanelProps> = ({ className = '', onApply }) => {
  const { filters, setFilters, clearFilters, folderId, setFolderId } = useSearch();

  // Local state for pending changes
  const [localFilters, setLocalFilters] = useState<SearchFilters>(filters);
  const [localFolderId, setLocalFolderId] = useState<string | null>(folderId);
  const [showFolderPicker, setShowFolderPicker] = useState(false);
  const [selectedFolderName, setSelectedFolderName] = useState<string>('All Folders');

  const folderPickerRef = useRef<HTMLDivElement>(null);

  // Fetch root folders for picker
  const { data: rootFolders } = useQuery({
    queryKey: ['folders', 'root'],
    queryFn: () => fetchFolders(null),
  });

  // Sync local state with context when filters change externally
  useEffect(() => {
    setLocalFilters(filters);
  }, [filters]);

  useEffect(() => {
    setLocalFolderId(folderId);
  }, [folderId]);

  // Close folder picker on outside click
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        folderPickerRef.current &&
        !folderPickerRef.current.contains(event.target as Node)
      ) {
        setShowFolderPicker(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleFilterChange = useCallback(
    <K extends keyof SearchFilters>(key: K, value: SearchFilters[K]) => {
      setLocalFilters((prev) => ({ ...prev, [key]: value }));
    },
    []
  );

  const handleFolderSelect = useCallback((folder: Folder | null) => {
    setLocalFolderId(folder?.id ?? null);
    setSelectedFolderName(folder?.name ?? 'All Folders');
    setShowFolderPicker(false);
  }, []);

  const handleApply = useCallback(() => {
    setFilters(localFilters);
    setFolderId(localFolderId);
    onApply?.();
  }, [localFilters, localFolderId, setFilters, setFolderId, onApply]);

  const handleReset = useCallback(() => {
    setLocalFilters({});
    setLocalFolderId(null);
    setSelectedFolderName('All Folders');
    clearFilters();
    setFolderId(null);
  }, [clearFilters, setFolderId]);

  const hasChanges =
    JSON.stringify(localFilters) !== JSON.stringify(filters) ||
    localFolderId !== folderId;

  const hasActiveFilters =
    Object.values(filters).some(Boolean) || folderId !== null;

  return (
    <div className={`bg-gray-50 rounded-lg p-4 ${className}`}>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* File Type Filter */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1.5">
            File Type
          </label>
          <select
            value={localFilters.type || ''}
            onChange={(e) => handleFilterChange('type', e.target.value || undefined)}
            className="block w-full px-3 py-2 text-sm border border-gray-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          >
            {FILE_TYPE_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        {/* Folder Filter */}
        <div className="relative" ref={folderPickerRef}>
          <label className="block text-sm font-medium text-gray-700 mb-1.5">
            Folder
          </label>
          <button
            type="button"
            onClick={() => setShowFolderPicker(!showFolderPicker)}
            className="w-full flex items-center justify-between px-3 py-2 text-sm border border-gray-300 rounded-lg bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-left"
          >
            <span className="truncate">{selectedFolderName}</span>
            <svg
              className={`w-4 h-4 text-gray-400 transition-transform ${
                showFolderPicker ? 'rotate-180' : ''
              }`}
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M19 9l-7 7-7-7"
              />
            </svg>
          </button>

          {/* Folder Picker Dropdown */}
          {showFolderPicker && (
            <div className="absolute z-50 mt-1 w-full bg-white border border-gray-200 rounded-lg shadow-lg max-h-64 overflow-auto">
              {/* All Folders Option */}
              <button
                onClick={() => handleFolderSelect(null)}
                className={`w-full px-3 py-2 text-left text-sm hover:bg-gray-50 flex items-center ${
                  localFolderId === null ? 'bg-blue-50 text-blue-700' : ''
                }`}
              >
                <svg
                  className="w-4 h-4 mr-2 text-gray-400"
                  fill="currentColor"
                  viewBox="0 0 20 20"
                >
                  <path d="M2 6a2 2 0 012-2h5l2 2h5a2 2 0 012 2v6a2 2 0 01-2 2H4a2 2 0 01-2-2V6z" />
                </svg>
                All Folders
              </button>

              {/* Folder Tree */}
              {rootFolders?.map((folder) => (
                <FolderPickerItem
                  key={folder.id}
                  folder={folder}
                  level={0}
                  selectedId={localFolderId}
                  onSelect={handleFolderSelect}
                />
              ))}
            </div>
          )}
        </div>

        {/* Date From */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1.5">
            From Date
          </label>
          <input
            type="date"
            value={localFilters.dateFrom || ''}
            onChange={(e) => handleFilterChange('dateFrom', e.target.value || undefined)}
            className="block w-full px-3 py-2 text-sm border border-gray-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          />
        </div>

        {/* Date To */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1.5">
            To Date
          </label>
          <input
            type="date"
            value={localFilters.dateTo || ''}
            onChange={(e) => handleFilterChange('dateTo', e.target.value || undefined)}
            min={localFilters.dateFrom || undefined}
            className="block w-full px-3 py-2 text-sm border border-gray-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          />
        </div>
      </div>

      {/* Action Buttons */}
      <div className="flex items-center justify-between mt-4 pt-4 border-t border-gray-200">
        <div className="flex items-center text-sm text-gray-500">
          {hasActiveFilters && (
            <>
              <svg
                className="w-4 h-4 mr-1 text-blue-500"
                fill="currentColor"
                viewBox="0 0 20 20"
              >
                <path
                  fillRule="evenodd"
                  d="M3 3a1 1 0 011-1h12a1 1 0 011 1v3a1 1 0 01-.293.707L12 11.414V15a1 1 0 01-.293.707l-2 2A1 1 0 018 17v-5.586L3.293 6.707A1 1 0 013 6V3z"
                  clipRule="evenodd"
                />
              </svg>
              <span>
                {Object.values(filters).filter(Boolean).length + (folderId ? 1 : 0)} filter
                {Object.values(filters).filter(Boolean).length + (folderId ? 1 : 0) !== 1
                  ? 's'
                  : ''}{' '}
                active
              </span>
            </>
          )}
        </div>

        <div className="flex items-center space-x-2">
          <button
            onClick={handleReset}
            disabled={!hasActiveFilters && !hasChanges}
            className="px-4 py-2 text-sm text-gray-600 hover:text-gray-800 hover:bg-gray-100 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            Reset
          </button>
          <button
            onClick={handleApply}
            disabled={!hasChanges}
            className="px-4 py-2 text-sm text-white bg-blue-600 hover:bg-blue-700 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            Apply Filters
          </button>
        </div>
      </div>
    </div>
  );
};

interface FolderPickerItemProps {
  folder: Folder;
  level: number;
  selectedId: string | null;
  onSelect: (folder: Folder) => void;
}

const FolderPickerItem: React.FC<FolderPickerItemProps> = ({
  folder,
  level,
  selectedId,
  onSelect,
}) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const hasChildren = folder.folderCount > 0;

  // Lazy load children
  const { data: children, isLoading } = useQuery({
    queryKey: ['folders', folder.id],
    queryFn: () => fetchFolders(folder.id),
    enabled: isExpanded && hasChildren,
  });

  const handleToggle = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (hasChildren) {
      setIsExpanded(!isExpanded);
    }
  };

  const handleSelect = () => {
    onSelect(folder);
  };

  return (
    <div>
      <button
        onClick={handleSelect}
        className={`w-full px-3 py-2 text-left text-sm hover:bg-gray-50 flex items-center ${
          selectedId === folder.id ? 'bg-blue-50 text-blue-700' : ''
        }`}
        style={{ paddingLeft: `${level * 16 + 12}px` }}
      >
        {/* Expand/Collapse */}
        <button
          onClick={handleToggle}
          className={`w-5 h-5 flex items-center justify-center mr-1 ${
            hasChildren ? 'text-gray-500' : 'text-transparent'
          }`}
          disabled={!hasChildren}
        >
          {isLoading ? (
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

        {/* Folder Icon */}
        <svg
          className="w-4 h-4 mr-2"
          style={{ color: folder.color }}
          fill="currentColor"
          viewBox="0 0 20 20"
        >
          <path d="M2 6a2 2 0 012-2h5l2 2h5a2 2 0 012 2v6a2 2 0 01-2 2H4a2 2 0 01-2-2V6z" />
        </svg>

        <span className="truncate">{folder.name}</span>

        {/* File count badge */}
        {folder.fileCount > 0 && (
          <span className="ml-auto text-xs text-gray-400">{folder.fileCount}</span>
        )}
      </button>

      {/* Children */}
      {isExpanded && children && (
        <div>
          {children.map((child) => (
            <FolderPickerItem
              key={child.id}
              folder={child}
              level={level + 1}
              selectedId={selectedId}
              onSelect={onSelect}
            />
          ))}
        </div>
      )}
    </div>
  );
};

export default FiltersPanel;
