/**
 * ShareDialog Component
 *
 * Features:
 * - Create new share links with customizable options
 * - Set permissions (view, download, edit)
 * - Optional password protection
 * - Configurable expiration (1 hour, 24 hours, 7 days, 30 days, never)
 * - Maximum access count limit
 * - Copy share URL to clipboard
 * - View and manage existing share links
 * - Delete share links
 * - Dark mode support
 */

import React, { useState, useCallback, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  createShareLink,
  getShareLinksForResource,
  deleteShareLink,
  updateShareLink,
  copyShareUrlToClipboard,
  formatExpiration,
  getExpirationDate,
} from '../services/shareService';
import type {
  ShareLinkResponse,
  SharePermission,
  ShareResourceType,
  CreateShareLinkRequest,
} from '../types/share';
import { formatFileSize } from '../types/file';

interface ShareDialogProps {
  isOpen: boolean;
  onClose: () => void;
  resourceType: ShareResourceType;
  resourceId: string;
  resourceName: string;
  resourceSize?: number;
  onSuccess?: () => void;
}

type ExpirationOption = '1h' | '24h' | '7d' | '30d' | 'never';

const EXPIRATION_OPTIONS: { value: ExpirationOption; label: string }[] = [
  { value: '1h', label: '1 hour' },
  { value: '24h', label: '24 hours' },
  { value: '7d', label: '7 days' },
  { value: '30d', label: '30 days' },
  { value: 'never', label: 'Never' },
];

const PERMISSION_OPTIONS: { value: SharePermission; label: string; description: string }[] = [
  { value: 'view', label: 'View', description: 'Can view but not download' },
  { value: 'download', label: 'Download', description: 'Can view and download' },
  { value: 'edit', label: 'Edit', description: 'Full access including editing' },
];

const ShareDialog: React.FC<ShareDialogProps> = ({
  isOpen,
  onClose,
  resourceType,
  resourceId,
  resourceName,
  resourceSize,
  onSuccess,
}) => {
  const queryClient = useQueryClient();

  // Form state
  const [permission, setPermission] = useState<SharePermission>('view');
  const [expiration, setExpiration] = useState<ExpirationOption>('7d');
  const [password, setPassword] = useState('');
  const [usePassword, setUsePassword] = useState(false);
  const [maxAccessCount, setMaxAccessCount] = useState<number | undefined>(undefined);
  const [useMaxAccess, setUseMaxAccess] = useState(false);
  const [linkName, setLinkName] = useState('');

  // UI state
  const [showCreateForm, setShowCreateForm] = useState(true);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [notification, setNotification] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  // Fetch existing share links
  const {
    data: existingLinks,
    isLoading,
  } = useQuery({
    queryKey: ['shareLinks', resourceType, resourceId],
    queryFn: () => getShareLinksForResource(resourceType, resourceId),
    enabled: isOpen,
  });

  // Create mutation
  const createMutation = useMutation({
    mutationFn: createShareLink,
    onSuccess: (newLink) => {
      queryClient.invalidateQueries({
        queryKey: ['shareLinks', resourceType, resourceId],
      });
      showNotification('success', 'Share link created successfully');
      handleCopyLink(newLink);
      resetForm();
      setShowCreateForm(false);
      onSuccess?.();
    },
    onError: (error: Error) => {
      showNotification('error', error.message || 'Failed to create share link');
    },
  });

  // Delete mutation
  const deleteMutation = useMutation({
    mutationFn: deleteShareLink,
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ['shareLinks', resourceType, resourceId],
      });
      showNotification('success', 'Share link deleted');
    },
    onError: (error: Error) => {
      showNotification('error', error.message || 'Failed to delete share link');
    },
  });

  // Toggle active mutation
  const toggleActiveMutation = useMutation({
    mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) =>
      updateShareLink(id, { isActive }),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ['shareLinks', resourceType, resourceId],
      });
    },
    onError: (error: Error) => {
      showNotification('error', error.message || 'Failed to update share link');
    },
  });

  // Reset form when dialog closes
  useEffect(() => {
    if (!isOpen) {
      resetForm();
      setNotification(null);
      setShowCreateForm(true);
    }
  }, [isOpen]);

  const resetForm = () => {
    setPermission('view');
    setExpiration('7d');
    setPassword('');
    setUsePassword(false);
    setMaxAccessCount(undefined);
    setUseMaxAccess(false);
    setLinkName('');
  };

  const showNotification = useCallback((type: 'success' | 'error', message: string) => {
    setNotification({ type, message });
    setTimeout(() => setNotification(null), 3000);
  }, []);

  const handleCreate = () => {
    const request: CreateShareLinkRequest = {
      resourceType,
      resourceId,
      permission,
      expiresAt: getExpirationDate(expiration),
      password: usePassword && password ? password : undefined,
      maxAccessCount: useMaxAccess ? maxAccessCount : undefined,
      name: linkName || undefined,
    };

    createMutation.mutate(request);
  };

  const handleCopyLink = async (link: ShareLinkResponse) => {
    const success = await copyShareUrlToClipboard(link.shareUrl);
    if (success) {
      setCopiedId(link.id);
      setTimeout(() => setCopiedId(null), 2000);
    }
  };

  const handleDelete = (id: string) => {
    if (confirm('Are you sure you want to delete this share link?')) {
      deleteMutation.mutate(id);
    }
  };

  const handleToggleActive = (link: ShareLinkResponse) => {
    toggleActiveMutation.mutate({ id: link.id, isActive: !link.isActive });
  };

  if (!isOpen) return null;

  const activeLinks = existingLinks?.shareLinks.filter((l) => l.isActive) || [];
  const inactiveLinks = existingLinks?.shareLinks.filter((l) => !l.isActive) || [];

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl w-full max-w-lg max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
              Share {resourceType === 'folder' ? 'Folder' : 'File'}
            </h2>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5 truncate max-w-xs">
              {resourceName}
              {resourceSize !== undefined && ` (${formatFileSize(resourceSize)})`}
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Notification */}
        {notification && (
          <div
            className={`mx-6 mt-4 p-3 rounded-lg text-sm ${
              notification.type === 'success'
                ? 'bg-green-50 dark:bg-green-900/30 text-green-700 dark:text-green-300 border border-green-200 dark:border-green-800'
                : 'bg-red-50 dark:bg-red-900/30 text-red-700 dark:text-red-300 border border-red-200 dark:border-red-800'
            }`}
          >
            {notification.message}
          </div>
        )}

        {/* Content */}
        <div className="flex-1 overflow-auto p-6">
          {/* Tabs */}
          <div className="flex space-x-1 mb-6 bg-gray-100 dark:bg-gray-700 rounded-lg p-1">
            <button
              onClick={() => setShowCreateForm(true)}
              className={`flex-1 py-2 px-4 text-sm font-medium rounded-md transition-colors ${
                showCreateForm
                  ? 'bg-white dark:bg-gray-600 text-gray-900 dark:text-white shadow-sm'
                  : 'text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white'
              }`}
            >
              Create Link
            </button>
            <button
              onClick={() => setShowCreateForm(false)}
              className={`flex-1 py-2 px-4 text-sm font-medium rounded-md transition-colors ${
                !showCreateForm
                  ? 'bg-white dark:bg-gray-600 text-gray-900 dark:text-white shadow-sm'
                  : 'text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white'
              }`}
            >
              Existing Links ({existingLinks?.totalCount || 0})
            </button>
          </div>

          {showCreateForm ? (
            /* Create Form */
            <div className="space-y-5">
              {/* Permission */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Permission
                </label>
                <div className="space-y-2">
                  {PERMISSION_OPTIONS.map((option) => (
                    <label
                      key={option.value}
                      className={`flex items-center p-3 border rounded-lg cursor-pointer transition-colors ${
                        permission === option.value
                          ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/30'
                          : 'border-gray-200 dark:border-gray-600 hover:border-gray-300 dark:hover:border-gray-500'
                      }`}
                    >
                      <input
                        type="radio"
                        name="permission"
                        value={option.value}
                        checked={permission === option.value}
                        onChange={() => setPermission(option.value)}
                        className="sr-only"
                      />
                      <div className="flex-1">
                        <p className="text-sm font-medium text-gray-900 dark:text-white">
                          {option.label}
                        </p>
                        <p className="text-xs text-gray-500 dark:text-gray-400">
                          {option.description}
                        </p>
                      </div>
                      {permission === option.value && (
                        <svg className="w-5 h-5 text-blue-600" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                        </svg>
                      )}
                    </label>
                  ))}
                </div>
              </div>

              {/* Expiration */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Link expires
                </label>
                <select
                  value={expiration}
                  onChange={(e) => setExpiration(e.target.value as ExpirationOption)}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                >
                  {EXPIRATION_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* Password Protection */}
              <div>
                <label className="flex items-center space-x-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={usePassword}
                    onChange={(e) => setUsePassword(e.target.checked)}
                    className="rounded border-gray-300 dark:border-gray-600 text-blue-600 focus:ring-blue-500"
                  />
                  <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                    Password protect
                  </span>
                </label>
                {usePassword && (
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter password"
                    className="mt-2 w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  />
                )}
              </div>

              {/* Max Access Count */}
              <div>
                <label className="flex items-center space-x-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={useMaxAccess}
                    onChange={(e) => setUseMaxAccess(e.target.checked)}
                    className="rounded border-gray-300 dark:border-gray-600 text-blue-600 focus:ring-blue-500"
                  />
                  <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                    Limit access count
                  </span>
                </label>
                {useMaxAccess && (
                  <input
                    type="number"
                    min="1"
                    value={maxAccessCount || ''}
                    onChange={(e) => setMaxAccessCount(parseInt(e.target.value) || undefined)}
                    placeholder="Max number of accesses"
                    className="mt-2 w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  />
                )}
              </div>

              {/* Link Name (optional) */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Link name (optional)
                </label>
                <input
                  type="text"
                  value={linkName}
                  onChange={(e) => setLinkName(e.target.value)}
                  placeholder="e.g., For client review"
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
              </div>
            </div>
          ) : (
            /* Existing Links */
            <div>
              {isLoading ? (
                <div className="flex items-center justify-center py-12">
                  <svg className="animate-spin h-8 w-8 text-blue-500" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                  </svg>
                </div>
              ) : existingLinks?.shareLinks.length === 0 ? (
                <div className="text-center py-12">
                  <svg className="mx-auto h-12 w-12 text-gray-300 dark:text-gray-600 mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" />
                  </svg>
                  <p className="text-sm text-gray-500 dark:text-gray-400">No share links created yet</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {/* Active Links */}
                  {activeLinks.length > 0 && (
                    <div>
                      <h4 className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase mb-2">
                        Active Links
                      </h4>
                      <div className="space-y-2">
                        {activeLinks.map((link) => (
                          <ShareLinkCard
                            key={link.id}
                            link={link}
                            onCopy={() => handleCopyLink(link)}
                            onDelete={() => handleDelete(link.id)}
                            onToggleActive={() => handleToggleActive(link)}
                            isCopied={copiedId === link.id}
                          />
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Inactive Links */}
                  {inactiveLinks.length > 0 && (
                    <div>
                      <h4 className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase mb-2">
                        Inactive Links
                      </h4>
                      <div className="space-y-2 opacity-60">
                        {inactiveLinks.map((link) => (
                          <ShareLinkCard
                            key={link.id}
                            link={link}
                            onCopy={() => handleCopyLink(link)}
                            onDelete={() => handleDelete(link.id)}
                            onToggleActive={() => handleToggleActive(link)}
                            isCopied={copiedId === link.id}
                          />
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-gray-200 dark:border-gray-700 flex items-center justify-end space-x-3 bg-gray-50 dark:bg-gray-800/50">
          <button
            onClick={onClose}
            className="px-4 py-2 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
          >
            Cancel
          </button>
          {showCreateForm && (
            <button
              onClick={handleCreate}
              disabled={createMutation.isPending || (usePassword && !password)}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center space-x-2"
            >
              {createMutation.isPending ? (
                <>
                  <svg className="animate-spin h-4 w-4" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                  </svg>
                  <span>Creating...</span>
                </>
              ) : (
                <>
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" />
                  </svg>
                  <span>Create Link</span>
                </>
              )}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

interface ShareLinkCardProps {
  link: ShareLinkResponse;
  onCopy: () => void;
  onDelete: () => void;
  onToggleActive: () => void;
  isCopied: boolean;
}

const ShareLinkCard: React.FC<ShareLinkCardProps> = ({
  link,
  onCopy,
  onDelete,
  onToggleActive,
  isCopied,
}) => {
  const isExpired = link.expiresAt && new Date(link.expiresAt) < new Date();
  const isMaxedOut = link.maxAccessCount !== undefined && link.accessCount >= link.maxAccessCount;

  return (
    <div className="p-3 bg-white dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-lg">
      <div className="flex items-start justify-between">
        <div className="flex-1 min-w-0">
          <div className="flex items-center space-x-2">
            <p className="text-sm font-medium text-gray-900 dark:text-white truncate">
              {link.name || 'Unnamed link'}
            </p>
            {link.hasPassword && (
              <span className="px-1.5 py-0.5 text-xs bg-yellow-100 dark:bg-yellow-900/30 text-yellow-700 dark:text-yellow-300 rounded">
                Password
              </span>
            )}
            {isExpired && (
              <span className="px-1.5 py-0.5 text-xs bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300 rounded">
                Expired
              </span>
            )}
            {isMaxedOut && (
              <span className="px-1.5 py-0.5 text-xs bg-orange-100 dark:bg-orange-900/30 text-orange-700 dark:text-orange-300 rounded">
                Limit reached
              </span>
            )}
          </div>
          <div className="flex items-center space-x-3 mt-1 text-xs text-gray-500 dark:text-gray-400">
            <span className="capitalize">{link.permission}</span>
            <span>Expires: {formatExpiration(link.expiresAt)}</span>
            <span>{link.accessCount} access{link.accessCount !== 1 ? 'es' : ''}</span>
          </div>
        </div>
        <div className="flex items-center space-x-1 ml-2">
          <button
            onClick={onCopy}
            className={`p-1.5 rounded transition-colors ${
              isCopied
                ? 'text-green-600 bg-green-50 dark:bg-green-900/30'
                : 'text-gray-400 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/30'
            }`}
            title={isCopied ? 'Copied!' : 'Copy link'}
          >
            {isCopied ? (
              <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
              </svg>
            ) : (
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 5H6a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2v-1M8 5a2 2 0 002 2h2a2 2 0 002-2M8 5a2 2 0 012-2h2a2 2 0 012 2m0 0h2a2 2 0 012 2v3m2 4H10m0 0l3-3m-3 3l3 3" />
              </svg>
            )}
          </button>
          <button
            onClick={onToggleActive}
            className={`p-1.5 rounded transition-colors ${
              link.isActive
                ? 'text-gray-400 hover:text-yellow-600 hover:bg-yellow-50 dark:hover:bg-yellow-900/30'
                : 'text-gray-400 hover:text-green-600 hover:bg-green-50 dark:hover:bg-green-900/30'
            }`}
            title={link.isActive ? 'Deactivate' : 'Activate'}
          >
            {link.isActive ? (
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 9v6m4-6v6m7-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            ) : (
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            )}
          </button>
          <button
            onClick={onDelete}
            className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/30 rounded transition-colors"
            title="Delete link"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
            </svg>
          </button>
        </div>
      </div>
    </div>
  );
};

export default ShareDialog;
