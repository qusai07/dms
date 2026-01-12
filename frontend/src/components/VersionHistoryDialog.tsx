/**
 * Version History Dialog Component.
 *
 * Displays the version history of a file with options to:
 * - View all versions with metadata
 * - Download specific versions
 * - Restore previous versions
 * - See who uploaded each version and when
 */

import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  getFileVersions,
  getVersionDownloadUrl,
  restoreFileVersion,
} from '../services/fileService';
import type { FileVersion } from '../types/file';
import { formatFileSize } from '../types/file';

interface VersionHistoryDialogProps {
  isOpen: boolean;
  onClose: () => void;
  fileId: string;
  fileName: string;
}

const VersionHistoryDialog: React.FC<VersionHistoryDialogProps> = ({
  isOpen,
  onClose,
  fileId,
  fileName,
}) => {
  const queryClient = useQueryClient();
  const [restoreConfirm, setRestoreConfirm] = useState<FileVersion | null>(null);
  const [notification, setNotification] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  // Fetch version history
  const {
    data: versionData,
    isLoading,
    error,
  } = useQuery({
    queryKey: ['fileVersions', fileId],
    queryFn: () => getFileVersions(fileId),
    enabled: isOpen,
  });

  // Restore mutation
  const restoreMutation = useMutation({
    mutationFn: (versionNumber: number) =>
      restoreFileVersion(fileId, versionNumber, {
        comment: `Restored from version ${versionNumber}`,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['fileVersions', fileId] });
      queryClient.invalidateQueries({ queryKey: ['files'] });
      setRestoreConfirm(null);
      setNotification({
        type: 'success',
        message: 'Version restored successfully',
      });
      setTimeout(() => setNotification(null), 3000);
    },
    onError: (error: Error) => {
      setNotification({
        type: 'error',
        message: error.message || 'Failed to restore version',
      });
      setTimeout(() => setNotification(null), 5000);
    },
  });

  const handleDownload = async (version: FileVersion) => {
    try {
      const downloadInfo = await getVersionDownloadUrl(fileId, version.versionNumber);
      const link = document.createElement('a');
      link.href = downloadInfo.presignedUrl;
      link.download = `${fileName}_v${version.versionNumber}`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (err) {
      console.error('Download failed:', err);
      setNotification({
        type: 'error',
        message: 'Failed to download version',
      });
      setTimeout(() => setNotification(null), 5000);
    }
  };

  const handleRestore = (version: FileVersion) => {
    setRestoreConfirm(version);
  };

  const confirmRestore = () => {
    if (restoreConfirm) {
      restoreMutation.mutate(restoreConfirm.versionNumber);
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleString(undefined, {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const getRelativeTime = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins} min ago`;
    if (diffHours < 24) return `${diffHours} hour${diffHours > 1 ? 's' : ''} ago`;
    if (diffDays < 7) return `${diffDays} day${diffDays > 1 ? 's' : ''} ago`;
    return formatDate(dateString);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/50 transition-opacity"
        onClick={onClose}
      />

      {/* Dialog */}
      <div className="flex min-h-full items-center justify-center p-4">
        <div className="relative bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-2xl w-full max-h-[80vh] flex flex-col">
          {/* Header */}
          <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200 dark:border-gray-700">
            <div className="flex items-center space-x-3">
              <svg
                className="w-6 h-6 text-blue-500"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
                />
              </svg>
              <div>
                <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
                  Version History
                </h2>
                <p className="text-sm text-gray-500 dark:text-gray-400 truncate max-w-md">
                  {fileName}
                </p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-500 dark:hover:text-gray-300"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M6 18L18 6M6 6l12 12"
                />
              </svg>
            </button>
          </div>

          {/* Notification */}
          {notification && (
            <div
              className={`mx-6 mt-4 px-4 py-3 rounded-lg ${
                notification.type === 'success'
                  ? 'bg-green-50 dark:bg-green-900/20 text-green-700 dark:text-green-400'
                  : 'bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-400'
              }`}
            >
              {notification.message}
            </div>
          )}

          {/* Content */}
          <div className="flex-1 overflow-y-auto px-6 py-4">
            {isLoading ? (
              <div className="flex items-center justify-center py-12">
                <svg
                  className="animate-spin h-8 w-8 text-blue-500"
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
                    d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                  />
                </svg>
              </div>
            ) : error ? (
              <div className="text-center py-12">
                <svg
                  className="w-12 h-12 text-red-400 mx-auto mb-4"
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
                <p className="text-gray-500 dark:text-gray-400">
                  Failed to load version history
                </p>
              </div>
            ) : versionData?.versions.length === 0 ? (
              <div className="text-center py-12">
                <svg
                  className="w-12 h-12 text-gray-400 mx-auto mb-4"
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
                <p className="text-gray-500 dark:text-gray-400">No version history available</p>
              </div>
            ) : (
              <div className="space-y-3">
                {/* Current version indicator */}
                {versionData && (
                  <div className="text-sm text-gray-500 dark:text-gray-400 mb-4">
                    Current version: <span className="font-medium">v{versionData.currentVersion}</span>
                  </div>
                )}

                {/* Version list */}
                {versionData?.versions.map((version) => {
                  const isCurrent = version.versionNumber === versionData.currentVersion;

                  return (
                    <div
                      key={version.id}
                      className={`p-4 rounded-lg border ${
                        isCurrent
                          ? 'border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-900/20'
                          : 'border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/50'
                      }`}
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center space-x-2">
                            <span
                              className={`text-sm font-medium ${
                                isCurrent
                                  ? 'text-blue-700 dark:text-blue-400'
                                  : 'text-gray-900 dark:text-white'
                              }`}
                            >
                              Version {version.versionNumber}
                            </span>
                            {isCurrent && (
                              <span className="px-2 py-0.5 text-xs font-medium bg-blue-100 dark:bg-blue-800 text-blue-700 dark:text-blue-300 rounded-full">
                                Current
                              </span>
                            )}
                          </div>

                          <div className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                            <span className="font-medium">{version.uploadedBy.fullName}</span>
                            <span className="mx-1">·</span>
                            <span title={formatDate(version.createdAt)}>
                              {getRelativeTime(version.createdAt)}
                            </span>
                          </div>

                          <div className="mt-1 flex items-center space-x-3 text-xs text-gray-500 dark:text-gray-400">
                            <span>{formatFileSize(version.fileSize)}</span>
                            {version.contentHash && (
                              <span className="truncate max-w-[120px]" title={version.contentHash}>
                                Hash: {version.contentHash.substring(0, 8)}...
                              </span>
                            )}
                          </div>

                          {version.comment && (
                            <p className="mt-2 text-sm text-gray-600 dark:text-gray-300 italic">
                              "{version.comment}"
                            </p>
                          )}
                        </div>

                        {/* Actions */}
                        <div className="flex items-center space-x-2 ml-4">
                          <button
                            onClick={() => handleDownload(version)}
                            className="p-2 text-gray-500 hover:text-blue-600 dark:text-gray-400 dark:hover:text-blue-400 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
                            title="Download this version"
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

                          {!isCurrent && (
                            <button
                              onClick={() => handleRestore(version)}
                              className="p-2 text-gray-500 hover:text-green-600 dark:text-gray-400 dark:hover:text-green-400 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
                              title="Restore this version"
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
                                  d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
                                />
                              </svg>
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="px-6 py-4 border-t border-gray-200 dark:border-gray-700">
            <button
              onClick={onClose}
              className="w-full px-4 py-2 bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-200 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"
            >
              Close
            </button>
          </div>
        </div>
      </div>

      {/* Restore Confirmation Modal */}
      {restoreConfirm && (
        <div className="fixed inset-0 z-60 flex items-center justify-center">
          <div
            className="absolute inset-0 bg-black/30"
            onClick={() => setRestoreConfirm(null)}
          />
          <div className="relative bg-white dark:bg-gray-800 rounded-lg shadow-xl p-6 max-w-sm w-full mx-4">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
              Restore Version?
            </h3>
            <p className="text-gray-600 dark:text-gray-300 mb-4">
              Are you sure you want to restore version {restoreConfirm.versionNumber}? This will
              create a new version with the content from version {restoreConfirm.versionNumber}.
            </p>
            <div className="flex space-x-3">
              <button
                onClick={() => setRestoreConfirm(null)}
                className="flex-1 px-4 py-2 bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-200 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={confirmRestore}
                disabled={restoreMutation.isPending}
                className="flex-1 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 transition-colors"
              >
                {restoreMutation.isPending ? 'Restoring...' : 'Restore'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default VersionHistoryDialog;
