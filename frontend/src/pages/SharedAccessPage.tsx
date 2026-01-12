/**
 * SharedAccessPage Component
 *
 * Public page for accessing shared files/folders via token.
 * Features:
 * - Token validation
 * - Password entry for protected links
 * - File preview for shared files
 * - Folder browsing for shared folders
 * - Download functionality based on permission
 * - Error states for expired/invalid links
 * - Responsive design
 * - Dark mode support
 */

import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  validateShareToken,
  accessSharedResource,
  getSharedFileDownload,
} from '../services/shareService';
import type { SharedResourceResponse, SharedFileInfo, SharedFolderInfo } from '../types/share';
import { formatFileSize, getPreviewType, canPreview } from '../types/file';

const SharedAccessPage: React.FC = () => {
  const { token } = useParams<{ token: string }>();
  const [password, setPassword] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [showPasswordForm, setShowPasswordForm] = useState(false);
  const [sharedResource, setSharedResource] = useState<SharedResourceResponse | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [folderPath, setFolderPath] = useState<SharedFolderInfo[]>([]);

  // Validate token on mount
  const { data: validation, isLoading: isValidating } = useQuery({
    queryKey: ['shareValidation', token],
    queryFn: () => validateShareToken(token!),
    enabled: !!token,
    retry: false,
  });

  // Attempt access when validation succeeds
  useEffect(() => {
    if (validation?.valid && !sharedResource && !showPasswordForm) {
      attemptAccess();
    }
  }, [validation]);

  const attemptAccess = async (pwd?: string) => {
    if (!token) return;

    setIsLoading(true);
    setError(null);
    setPasswordError('');

    try {
      const resource = await accessSharedResource(token, pwd);
      setSharedResource(resource);
      setShowPasswordForm(false);

      // Set initial folder if sharing a folder
      if (resource.folder) {
        setFolderPath([resource.folder]);
      }
    } catch (err: unknown) {
      const error = err as { response?: { status?: number; data?: { error?: { message?: string } } } };
      if (error?.response?.status === 401) {
        const message = error?.response?.data?.error?.message || '';
        if (message.includes('Password required')) {
          setShowPasswordForm(true);
        } else if (message.includes('Invalid password')) {
          setPasswordError('Incorrect password. Please try again.');
        } else if (message.includes('expired')) {
          setError('This share link has expired.');
        } else if (message.includes('deactivated')) {
          setError('This share link has been deactivated.');
        } else if (message.includes('maximum access')) {
          setError('This share link has reached its maximum access limit.');
        } else {
          setError(message || 'Access denied.');
        }
      } else {
        setError('Failed to access shared resource. Please try again.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handlePasswordSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!password.trim()) {
      setPasswordError('Please enter the password.');
      return;
    }
    attemptAccess(password);
  };

  const handleDownload = async (file?: SharedFileInfo) => {
    if (!token || !sharedResource) return;

    try {
      if (sharedResource.resourceType === 'file' && sharedResource.downloadUrl) {
        window.open(sharedResource.downloadUrl, '_blank');
      } else if (file && sharedResource.folder) {
        const result = await getSharedFileDownload(token, file.id, password || undefined);
        window.open(result.downloadUrl, '_blank');
      }
    } catch (err) {
      console.error('Download failed:', err);
      alert('Failed to download file. Please try again.');
    }
  };

  const navigateToFolder = (folder: SharedFolderInfo) => {
    setFolderPath((prev) => [...prev, folder]);
  };

  const navigateBack = (index: number) => {
    setFolderPath((prev) => prev.slice(0, index + 1));
  };

  // Loading state
  if (isValidating || isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center">
        <div className="text-center">
          <svg
            className="animate-spin h-12 w-12 text-blue-500 mx-auto mb-4"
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
          <p className="text-gray-600 dark:text-gray-400">Loading shared content...</p>
        </div>
      </div>
    );
  }

  // Invalid token
  if (!validation?.valid && !showPasswordForm && !sharedResource) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white dark:bg-gray-800 rounded-lg shadow-lg p-8 text-center">
          <div className="w-16 h-16 bg-red-100 dark:bg-red-900/30 rounded-full flex items-center justify-center mx-auto mb-4">
            <svg
              className="w-8 h-8 text-red-600 dark:text-red-400"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
              />
            </svg>
          </div>
          <h1 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
            Link Not Found
          </h1>
          <p className="text-gray-600 dark:text-gray-400">
            This share link is invalid, has expired, or has been removed.
          </p>
        </div>
      </div>
    );
  }

  // Error state
  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white dark:bg-gray-800 rounded-lg shadow-lg p-8 text-center">
          <div className="w-16 h-16 bg-red-100 dark:bg-red-900/30 rounded-full flex items-center justify-center mx-auto mb-4">
            <svg
              className="w-8 h-8 text-red-600 dark:text-red-400"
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
          </div>
          <h1 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
            Access Denied
          </h1>
          <p className="text-gray-600 dark:text-gray-400">{error}</p>
        </div>
      </div>
    );
  }

  // Password form
  if (showPasswordForm) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white dark:bg-gray-800 rounded-lg shadow-lg p-8">
          <div className="text-center mb-6">
            <div className="w-16 h-16 bg-blue-100 dark:bg-blue-900/30 rounded-full flex items-center justify-center mx-auto mb-4">
              <svg
                className="w-8 h-8 text-blue-600 dark:text-blue-400"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"
                />
              </svg>
            </div>
            <h1 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
              Protected Content
            </h1>
            <p className="text-gray-600 dark:text-gray-400">
              This content is password protected. Enter the password to access.
            </p>
          </div>

          <form onSubmit={handlePasswordSubmit}>
            <div className="mb-4">
              <label
                htmlFor="password"
                className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1"
              >
                Password
              </label>
              <input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                placeholder="Enter password"
                autoFocus
              />
              {passwordError && (
                <p className="mt-1 text-sm text-red-600 dark:text-red-400">{passwordError}</p>
              )}
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-2 px-4 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 transition-colors flex items-center justify-center"
            >
              {isLoading ? (
                <>
                  <svg
                    className="animate-spin h-4 w-4 mr-2"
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
                  Verifying...
                </>
              ) : (
                'Access Content'
              )}
            </button>
          </form>
        </div>
      </div>
    );
  }

  // Shared content view
  if (sharedResource) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
        {/* Header */}
        <header className="bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700">
          <div className="max-w-6xl mx-auto px-4 py-4 flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-blue-100 dark:bg-blue-900/30 rounded-lg flex items-center justify-center">
                {sharedResource.resourceType === 'file' ? (
                  <svg
                    className="w-5 h-5 text-blue-600 dark:text-blue-400"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                    />
                  </svg>
                ) : (
                  <svg
                    className="w-5 h-5 text-blue-600 dark:text-blue-400"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z"
                    />
                  </svg>
                )}
              </div>
              <div>
                <h1 className="font-semibold text-gray-900 dark:text-white">
                  {sharedResource.file?.name || sharedResource.folder?.name || 'Shared Content'}
                </h1>
                <p className="text-sm text-gray-500 dark:text-gray-400">
                  Shared with {sharedResource.permission} permission
                </p>
              </div>
            </div>

            {/* Download button for file */}
            {sharedResource.resourceType === 'file' &&
              (sharedResource.permission === 'download' || sharedResource.permission === 'edit') && (
                <button
                  onClick={() => handleDownload()}
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors flex items-center space-x-2"
                >
                  <svg
                    className="w-4 h-4"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"
                    />
                  </svg>
                  <span>Download</span>
                </button>
              )}
          </div>
        </header>

        {/* Content */}
        <main className="max-w-6xl mx-auto px-4 py-6">
          {sharedResource.resourceType === 'file' && sharedResource.file ? (
            /* File View */
            <FilePreview
              file={sharedResource.file}
              previewUrl={sharedResource.previewUrl}
              permission={sharedResource.permission}
            />
          ) : sharedResource.folder ? (
            /* Folder View */
            <FolderBrowser
              folder={sharedResource.folder}
              permission={sharedResource.permission}
              folderPath={folderPath}
              onNavigate={navigateToFolder}
              onNavigateBack={navigateBack}
              onDownload={(file) => handleDownload(file)}
            />
          ) : null}
        </main>

        {/* Footer */}
        <footer className="bg-white dark:bg-gray-800 border-t border-gray-200 dark:border-gray-700 py-4 mt-auto">
          <div className="max-w-6xl mx-auto px-4 text-center text-sm text-gray-500 dark:text-gray-400">
            Shared via DMS
          </div>
        </footer>
      </div>
    );
  }

  return null;
};

interface FilePreviewProps {
  file: SharedFileInfo;
  previewUrl?: string;
  permission: string;
}

const FilePreview: React.FC<FilePreviewProps> = ({ file, previewUrl, permission }) => {
  const previewType = getPreviewType(file.mimeType);

  if (!canPreview(file.mimeType) || !previewUrl) {
    return (
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-8 text-center">
        <div className="w-20 h-20 bg-gray-100 dark:bg-gray-700 rounded-lg flex items-center justify-center mx-auto mb-4">
          <svg
            className="w-10 h-10 text-gray-400"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
            />
          </svg>
        </div>
        <h2 className="text-lg font-medium text-gray-900 dark:text-white mb-1">{file.name}</h2>
        <p className="text-gray-500 dark:text-gray-400 mb-4">
          {formatFileSize(file.fileSize)} - {file.mimeType || 'Unknown type'}
        </p>
        {permission !== 'view' && (
          <p className="text-sm text-gray-500 dark:text-gray-400">
            Preview not available. Use the download button above.
          </p>
        )}
      </div>
    );
  }

  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg shadow overflow-hidden">
      <div className="p-4 border-b border-gray-200 dark:border-gray-700">
        <h2 className="font-medium text-gray-900 dark:text-white">{file.name}</h2>
        <p className="text-sm text-gray-500 dark:text-gray-400">
          {formatFileSize(file.fileSize)}
        </p>
      </div>
      <div className="p-4">
        {previewType === 'image' && (
          <img
            src={previewUrl}
            alt={file.name}
            className="max-w-full h-auto mx-auto rounded"
          />
        )}
        {previewType === 'pdf' && (
          <iframe
            src={previewUrl}
            className="w-full h-[70vh] rounded border border-gray-200 dark:border-gray-700"
            title={file.name}
          />
        )}
        {previewType === 'video' && (
          <video
            src={previewUrl}
            controls
            className="w-full max-h-[70vh] rounded"
          />
        )}
      </div>
    </div>
  );
};

interface FolderBrowserProps {
  folder: SharedFolderInfo;
  permission: string;
  folderPath: SharedFolderInfo[];
  onNavigate: (folder: SharedFolderInfo) => void;
  onNavigateBack: (index: number) => void;
  onDownload: (file: SharedFileInfo) => void;
}

const FolderBrowser: React.FC<FolderBrowserProps> = ({
  folder,
  permission,
  folderPath,
  onNavigate,
  onNavigateBack,
  onDownload,
}) => {
  const currentFolder = folderPath[folderPath.length - 1] || folder;
  const canDownload = permission === 'download' || permission === 'edit';

  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg shadow">
      {/* Breadcrumb */}
      <div className="p-4 border-b border-gray-200 dark:border-gray-700">
        <nav className="flex items-center space-x-2 text-sm">
          {folderPath.map((f, index) => (
            <React.Fragment key={f.id}>
              {index > 0 && (
                <svg
                  className="w-4 h-4 text-gray-400"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M9 5l7 7-7 7"
                  />
                </svg>
              )}
              <button
                onClick={() => onNavigateBack(index)}
                className={`hover:text-blue-600 ${
                  index === folderPath.length - 1
                    ? 'text-gray-900 dark:text-white font-medium'
                    : 'text-gray-500 dark:text-gray-400'
                }`}
              >
                {f.name}
              </button>
            </React.Fragment>
          ))}
        </nav>
      </div>

      {/* Folder Contents */}
      <div className="divide-y divide-gray-200 dark:divide-gray-700">
        {/* Subfolders */}
        {currentFolder.subFolders?.map((subfolder) => (
          <button
            key={subfolder.id}
            onClick={() => onNavigate(subfolder)}
            className="w-full p-4 flex items-center hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors"
          >
            <div className="w-10 h-10 bg-yellow-100 dark:bg-yellow-900/30 rounded flex items-center justify-center mr-3">
              <svg
                className="w-5 h-5 text-yellow-600 dark:text-yellow-400"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z"
                />
              </svg>
            </div>
            <div className="flex-1 text-left">
              <p className="font-medium text-gray-900 dark:text-white">{subfolder.name}</p>
              <p className="text-sm text-gray-500 dark:text-gray-400">
                {subfolder.fileCount} file{subfolder.fileCount !== 1 ? 's' : ''},{' '}
                {subfolder.folderCount} folder{subfolder.folderCount !== 1 ? 's' : ''}
              </p>
            </div>
            <svg
              className="w-5 h-5 text-gray-400"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M9 5l7 7-7 7"
              />
            </svg>
          </button>
        ))}

        {/* Files */}
        {currentFolder.files?.map((file) => (
          <div
            key={file.id}
            className="p-4 flex items-center hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors"
          >
            <div className="w-10 h-10 bg-blue-100 dark:bg-blue-900/30 rounded flex items-center justify-center mr-3">
              <svg
                className="w-5 h-5 text-blue-600 dark:text-blue-400"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                />
              </svg>
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-medium text-gray-900 dark:text-white truncate">{file.name}</p>
              <p className="text-sm text-gray-500 dark:text-gray-400">
                {formatFileSize(file.fileSize)}
              </p>
            </div>
            {canDownload && (
              <button
                onClick={() => onDownload(file)}
                className="p-2 text-gray-400 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/30 rounded transition-colors"
                title="Download"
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
                    d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"
                  />
                </svg>
              </button>
            )}
          </div>
        ))}

        {/* Empty State */}
        {(!currentFolder.files?.length && !currentFolder.subFolders?.length) && (
          <div className="p-8 text-center text-gray-500 dark:text-gray-400">
            This folder is empty
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="p-4 border-t border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/50">
        <p className="text-sm text-gray-500 dark:text-gray-400">
          {currentFolder.fileCount} file{currentFolder.fileCount !== 1 ? 's' : ''},{' '}
          {currentFolder.folderCount} folder{currentFolder.folderCount !== 1 ? 's' : ''} -{' '}
          {formatFileSize(currentFolder.totalSize)} total
        </p>
      </div>
    </div>
  );
};

export default SharedAccessPage;
