/**
 * Breadcrumb component - Shows navigation path from root to current folder.
 * Features:
 * - Clickable segments for navigation
 * - Home icon for root
 * - Responsive truncation for long paths
 */

import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { fetchBreadcrumb } from '../services/folderService';
import type { BreadcrumbItem } from '../types/folder';

interface BreadcrumbProps {
  folderId: string | null;
  onNavigate: (folderId: string | null) => void;
  className?: string;
}

const Breadcrumb: React.FC<BreadcrumbProps> = ({
  folderId,
  onNavigate,
  className = '',
}) => {
  // Fetch breadcrumb path when folder is selected
  const { data: breadcrumbItems, isLoading } = useQuery({
    queryKey: ['breadcrumb', folderId],
    queryFn: () => fetchBreadcrumb(folderId!),
    enabled: !!folderId,
  });

  const handleHomeClick = () => {
    onNavigate(null);
  };

  const handleItemClick = (item: BreadcrumbItem) => {
    onNavigate(item.id);
  };

  return (
    <nav className={`flex items-center ${className}`} aria-label="Breadcrumb">
      <ol className="flex items-center space-x-1 text-sm">
        {/* Home/Root */}
        <li>
          <button
            onClick={handleHomeClick}
            className={`flex items-center px-2 py-1 rounded transition-colors ${
              folderId === null
                ? 'text-blue-600 font-medium'
                : 'text-gray-500 hover:text-gray-700 hover:bg-gray-100'
            }`}
          >
            <svg
              className="w-4 h-4"
              fill="currentColor"
              viewBox="0 0 20 20"
            >
              <path d="M10.707 2.293a1 1 0 00-1.414 0l-7 7a1 1 0 001.414 1.414L4 10.414V17a1 1 0 001 1h2a1 1 0 001-1v-2a1 1 0 011-1h2a1 1 0 011 1v2a1 1 0 001 1h2a1 1 0 001-1v-6.586l.293.293a1 1 0 001.414-1.414l-7-7z" />
            </svg>
            <span className="ml-1 hidden sm:inline">Home</span>
          </button>
        </li>

        {/* Loading state */}
        {isLoading && folderId && (
          <li className="flex items-center">
            <ChevronRight />
            <span className="px-2 py-1 text-gray-400">Loading...</span>
          </li>
        )}

        {/* Breadcrumb items */}
        {breadcrumbItems?.map((item, index) => {
          const isLast = index === breadcrumbItems.length - 1;

          return (
            <li key={item.id} className="flex items-center">
              <ChevronRight />
              {isLast ? (
                <span className="px-2 py-1 font-medium text-gray-900 truncate max-w-[200px]">
                  {item.name}
                </span>
              ) : (
                <button
                  onClick={() => handleItemClick(item)}
                  className="px-2 py-1 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded truncate max-w-[150px] transition-colors"
                  title={item.name}
                >
                  {item.name}
                </button>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
};

const ChevronRight: React.FC = () => (
  <svg
    className="w-4 h-4 text-gray-400 flex-shrink-0"
    fill="currentColor"
    viewBox="0 0 20 20"
  >
    <path
      fillRule="evenodd"
      d="M7.293 14.707a1 1 0 010-1.414L10.586 10 7.293 6.707a1 1 0 011.414-1.414l4 4a1 1 0 010 1.414l-4 4a1 1 0 01-1.414 0z"
      clipRule="evenodd"
    />
  </svg>
);

export default Breadcrumb;
