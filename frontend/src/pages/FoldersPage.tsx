/**
 * Folders Page - Complete folder navigation with file upload support.
 * Features:
 * - Sidebar folder tree navigation
 * - Breadcrumb navigation
 * - Grid/List view for folders
 * - File upload integration
 * - Global search with filters
 */

import React, { useState, useCallback } from 'react';
import { useQuery } from '@tanstack/react-query';
import Header from '../components/Header';
import FolderTree from '../components/FolderTree';
import Breadcrumb from '../components/Breadcrumb';
import FolderView from '../components/FolderView';
import FileList from '../components/FileList';
import FileUpload from '../components/FileUpload';
import GlobalSearch from '../components/GlobalSearch';
import SearchResultsPanel from '../components/SearchResultsPanel';
import FilePreviewModal from '../components/FilePreviewModal';
import { useFolderContext } from '../contexts/FolderContext';
import { useSearch } from '../contexts/SearchContext';
import { getFile } from '../services/fileService';
import type { Folder } from '../types/folder';
import type { FileMetadata } from '../types/file';
import { formatFileSize } from '../types/file';

const FoldersPage: React.FC = () => {
  const {
    currentFolder,
    selectedFolderId,
    viewMode,
    setCurrentFolder,
    setViewMode,
    refreshFolders,
  } = useFolderContext();

  const { isSearchOpen, closeSearch, debouncedQuery } = useSearch();

  const [uploadedFiles, setUploadedFiles] = useState<FileMetadata[]>([]);
  const [showUpload, setShowUpload] = useState(false);
  const [showMobileSidebar, setShowMobileSidebar] = useState(false);
  const [notification, setNotification] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);
  const [previewFileId, setPreviewFileId] = useState<string | null>(null);

  // Fetch file metadata for preview
  const { data: previewFile } = useQuery({
    queryKey: ['file', previewFileId],
    queryFn: () => getFile(previewFileId!),
    enabled: !!previewFileId,
  });

  const handleFolderSelect = useCallback(
    (folder: Folder | null) => {
      setCurrentFolder(folder);
      setShowMobileSidebar(false);
    },
    [setCurrentFolder]
  );

  const handleFolderOpen = useCallback(
    (folder: Folder) => {
      setCurrentFolder(folder);
    },
    [setCurrentFolder]
  );

  const handleBreadcrumbNavigate = useCallback(
    (folderId: string | null) => {
      if (folderId === null) {
        setCurrentFolder(null);
      } else {
        setCurrentFolder({ id: folderId } as Folder);
      }
    },
    [setCurrentFolder]
  );

  const handleUploadComplete = useCallback(
    (file: FileMetadata) => {
      setUploadedFiles((prev) => [file, ...prev]);
      setNotification({
        type: 'success',
        message: `"${file.name}" uploaded successfully`,
      });
      refreshFolders();
      setTimeout(() => setNotification(null), 3000);
    },
    [refreshFolders]
  );

  const handleUploadError = useCallback((fileName: string, error: string) => {
    setNotification({
      type: 'error',
      message: `Failed to upload "${fileName}": ${error}`,
    });
    setTimeout(() => setNotification(null), 5000);
  }, []);

  // Handle search result navigation
  const handleSearchFolderNavigate = useCallback(
    (folderId: string) => {
      setCurrentFolder({ id: folderId } as Folder);
      closeSearch();
    },
    [setCurrentFolder, closeSearch]
  );

  const handleSearchFilePreview = useCallback((fileId: string) => {
    setPreviewFileId(fileId);
  }, []);

  const handleFilePreview = useCallback((file: FileMetadata) => {
    setPreviewFileId(file.id);
  }, []);

  const handleClosePreview = useCallback(() => {
    setPreviewFileId(null);
  }, []);

  const currentFolderId = selectedFolderId ?? 'c0000000-0000-0000-0000-000000000001';

  // Determine if search results should be shown
  const showSearchResults = isSearchOpen && debouncedQuery.length >= 2;

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <Header />

      {/* Notification Toast */}
      {notification && (
        <div
          className={`fixed top-20 right-4 z-[60] p-4 rounded-lg shadow-lg max-w-md ${
            notification.type === 'success'
              ? 'bg-green-100 text-green-800 border border-green-200'
              : 'bg-red-100 text-red-800 border border-red-200'
          }`}
        >
          <div className="flex items-center">
            {notification.type === 'success' ? (
              <svg className="w-5 h-5 mr-2" fill="currentColor" viewBox="0 0 20 20">
                <path
                  fillRule="evenodd"
                  d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
                  clipRule="evenodd"
                />
              </svg>
            ) : (
              <svg className="w-5 h-5 mr-2" fill="currentColor" viewBox="0 0 20 20">
                <path
                  fillRule="evenodd"
                  d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z"
                  clipRule="evenodd"
                />
              </svg>
            )}
            <span className="text-sm font-medium">{notification.message}</span>
            <button
              onClick={() => setNotification(null)}
              className="ml-4 text-gray-500 hover:text-gray-700"
            >
              <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                <path
                  fillRule="evenodd"
                  d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z"
                  clipRule="evenodd"
                />
              </svg>
            </button>
          </div>
        </div>
      )}

      <div className="flex flex-1 overflow-hidden">
        {/* Mobile sidebar overlay */}
        {showMobileSidebar && (
          <div
            className="fixed inset-0 bg-black bg-opacity-50 z-40 md:hidden"
            onClick={() => setShowMobileSidebar(false)}
          />
        )}

        {/* Sidebar - Folder Tree (Desktop: always visible, Mobile: slide-in) */}
        <aside
          className={`fixed md:relative inset-y-0 left-0 z-50 w-64 bg-white border-r border-gray-200 flex-shrink-0 transform transition-transform duration-300 ease-in-out md:translate-x-0 ${
            showMobileSidebar ? 'translate-x-0' : '-translate-x-full'
          } md:block`}
        >
          <div className="h-full flex flex-col">
            <div className="p-4 border-b border-gray-200 flex items-center justify-between">
              <h2 className="text-lg font-semibold text-gray-900">Folders</h2>
              <button
                onClick={() => setShowMobileSidebar(false)}
                className="md:hidden p-1 rounded-md text-gray-500 hover:text-gray-700 hover:bg-gray-100"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <FolderTree
              selectedFolderId={selectedFolderId}
              onFolderSelect={handleFolderSelect}
              className="flex-1"
            />
          </div>
        </aside>

        {/* Main Content */}
        <main className="flex-1 overflow-auto">
          <div className="max-w-7xl mx-auto">
            {/* Header with Search, Breadcrumb, and Actions */}
            <div className="sticky top-0 bg-gray-50 z-10 px-4 py-4 border-b border-gray-200">
              {/* Search Bar */}
              <div className="mb-4">
                <GlobalSearch className="max-w-2xl" />
              </div>

              <div className="flex items-center justify-between">
                {/* Mobile menu button */}
                <button
                  onClick={() => setShowMobileSidebar(true)}
                  className="md:hidden mr-3 p-2 rounded-md text-gray-500 hover:text-gray-700 hover:bg-gray-100"
                  aria-label="Open folder navigation"
                >
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                  </svg>
                </button>

                <div className="flex-1 min-w-0">
                  <Breadcrumb
                    folderId={selectedFolderId}
                    onNavigate={handleBreadcrumbNavigate}
                  />
                  <h1 className="mt-2 text-xl font-semibold text-gray-900">
                    {currentFolder?.name ?? 'All Documents'}
                  </h1>
                </div>

                <button
                  onClick={() => setShowUpload(!showUpload)}
                  className="ml-4 inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                >
                  <svg
                    className="w-5 h-5 mr-2 hidden sm:block"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"
                    />
                  </svg>
                  <span className="hidden sm:inline">Upload</span>
                  <svg
                    className="w-5 h-5 sm:hidden"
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
                </button>
              </div>
            </div>

            {/* Search Results Panel (shows when search is active) */}
            {showSearchResults && (
              <div className="mx-4 mt-4">
                <div className="flex items-center justify-between mb-3">
                  <h2 className="text-lg font-medium text-gray-900">Search Results</h2>
                  <button
                    onClick={closeSearch}
                    className="text-sm text-blue-600 hover:text-blue-800"
                  >
                    Back to folders
                  </button>
                </div>
                <SearchResultsPanel
                  onFolderNavigate={handleSearchFolderNavigate}
                  onFilePreview={handleSearchFilePreview}
                  className="min-h-[400px]"
                />
              </div>
            )}

            {/* Regular Content (hidden when search results are shown) */}
            {!showSearchResults && (
              <>
                {/* File Upload Section */}
                {showUpload && (
                  <div className="mx-4 mt-4 bg-white rounded-lg shadow p-6">
                    <div className="flex items-center justify-between mb-4">
                      <h3 className="text-lg font-medium text-gray-900">
                        Upload Files
                        {currentFolder && (
                          <span className="text-gray-500 font-normal">
                            {' '}to {currentFolder.name}
                          </span>
                        )}
                      </h3>
                      <button
                        onClick={() => setShowUpload(false)}
                        className="text-gray-400 hover:text-gray-600"
                      >
                        <svg
                          className="w-5 h-5"
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M6 18L18 6M6 6l12 12"
                          />
                        </svg>
                      </button>
                    </div>

                    <FileUpload
                      folderId={currentFolderId}
                      onUploadComplete={handleUploadComplete}
                      onUploadError={handleUploadError}
                      maxFiles={10}
                    />
                  </div>
                )}

                {/* Recently Uploaded Files */}
                {uploadedFiles.length > 0 && (
                  <div className="mx-4 mt-4 bg-white rounded-lg shadow">
                    <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between">
                      <h3 className="text-lg font-medium text-gray-900">
                        Recently Uploaded ({uploadedFiles.length})
                      </h3>
                      <button
                        onClick={() => setUploadedFiles([])}
                        className="text-sm text-gray-500 hover:text-gray-700"
                      >
                        Clear
                      </button>
                    </div>
                    <ul className="divide-y divide-gray-200 max-h-48 overflow-auto">
                      {uploadedFiles.map((file) => (
                        <li
                          key={file.id}
                          onClick={() => handleFilePreview(file)}
                          className="px-6 py-3 flex items-center hover:bg-gray-50 cursor-pointer"
                        >
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium text-gray-900 truncate">
                              {file.name}
                            </p>
                            <p className="text-xs text-gray-500">
                              {formatFileSize(file.fileSize)}
                            </p>
                          </div>
                          <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-green-100 text-green-800">
                            Uploaded
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Folder View */}
                <div className="mt-4">
                  <FolderView
                    parentFolderId={selectedFolderId}
                    viewMode={viewMode}
                    onViewModeChange={setViewMode}
                    onFolderOpen={handleFolderOpen}
                  />
                </div>

                {/* File List */}
                <div className="mt-6 pb-6">
                  <div className="px-4 mb-2">
                    <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100">Files</h3>
                  </div>
                  <FileList
                    folderId={currentFolderId}
                    viewMode={viewMode}
                    onFileClick={handleFilePreview}
                    onFilePreview={handleFilePreview}
                  />
                </div>
              </>
            )}
          </div>
        </main>
      </div>

      {/* File Preview Modal */}
      {previewFile && (
        <FilePreviewModal
          file={previewFile}
          isOpen={!!previewFileId}
          onClose={handleClosePreview}
          onFileUpdated={refreshFolders}
        />
      )}
    </div>
  );
};

export default FoldersPage;
