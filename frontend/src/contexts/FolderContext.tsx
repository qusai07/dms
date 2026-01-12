/**
 * Folder Context Provider.
 *
 * Provides:
 * - Current folder state
 * - Selected folder ID
 * - View mode (grid/list)
 * - Navigation functions
 */

import React, { createContext, useContext, useState, useCallback, useMemo } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import type { Folder, ViewMode, FolderContextType } from '../types/folder';

const FolderContext = createContext<FolderContextType | undefined>(undefined);

interface FolderProviderProps {
  children: React.ReactNode;
}

export const FolderProvider: React.FC<FolderProviderProps> = ({ children }) => {
  const queryClient = useQueryClient();
  const [currentFolder, setCurrentFolder] = useState<Folder | null>(null);
  const [selectedFolderId, setSelectedFolderId] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<ViewMode>(() => {
    // Persist view mode preference
    const saved = localStorage.getItem('dms_view_mode');
    return (saved as ViewMode) || 'grid';
  });

  const handleSetViewMode = useCallback((mode: ViewMode) => {
    setViewMode(mode);
    localStorage.setItem('dms_view_mode', mode);
  }, []);

  const handleSetCurrentFolder = useCallback((folder: Folder | null) => {
    setCurrentFolder(folder);
    setSelectedFolderId(folder?.id ?? null);
  }, []);

  const refreshFolders = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: ['folders'] });
    queryClient.invalidateQueries({ queryKey: ['breadcrumb'] });
  }, [queryClient]);

  const value = useMemo(
    () => ({
      currentFolder,
      selectedFolderId,
      viewMode,
      setCurrentFolder: handleSetCurrentFolder,
      setSelectedFolderId,
      setViewMode: handleSetViewMode,
      refreshFolders,
    }),
    [
      currentFolder,
      selectedFolderId,
      viewMode,
      handleSetCurrentFolder,
      handleSetViewMode,
      refreshFolders,
    ]
  );

  return (
    <FolderContext.Provider value={value}>{children}</FolderContext.Provider>
  );
};

export const useFolderContext = (): FolderContextType => {
  const context = useContext(FolderContext);
  if (context === undefined) {
    throw new Error('useFolderContext must be used within a FolderProvider');
  }
  return context;
};

export default FolderContext;
