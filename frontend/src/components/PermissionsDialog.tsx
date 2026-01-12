/**
 * PermissionsDialog Component
 *
 * Features:
 * - Shows current permissions for a folder or file
 * - Lists all users and groups with their assigned permissions
 * - Checkboxes for permission levels (Read, Write, Delete, Share, Admin)
 * - Toggle inheritance from parent folder
 * - Grant or revoke permissions dynamically
 * - Searchable user/group selector with autocomplete
 * - Save and Cancel buttons
 * - Validation to prevent removing all admin access
 */

import React, { useState, useCallback, useRef, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  getPermissions,
  createPermission,
  updatePermission,
  deletePermission,
  updateInheritance,
  searchGrantees,
} from '../services/permissionsService';
import type {
  Permission,
  PermissionLevel,
  ResourceType,
  Grantee,
  GranteeType,
} from '../types/permissions';
import {
  PERMISSION_LEVELS,
  getPermissionBadgeColor,
  formatPermissions,
} from '../types/permissions';

interface PermissionsDialogProps {
  isOpen: boolean;
  onClose: () => void;
  resourceType: ResourceType;
  resourceId: string;
  resourceName: string;
  onSuccess?: () => void;
}

interface PendingChange {
  permissionId: string;
  granteeId: string;
  permissions: PermissionLevel[];
  action: 'update' | 'delete';
}

const PermissionsDialog: React.FC<PermissionsDialogProps> = ({
  isOpen,
  onClose,
  resourceType,
  resourceId,
  resourceName,
  onSuccess,
}) => {
  const queryClient = useQueryClient();
  const [searchQuery, setSearchQuery] = useState('');
  const [showSearch, setShowSearch] = useState(false);
  const [selectedSearchIndex, setSelectedSearchIndex] = useState(-1);
  const [pendingChanges, setPendingChanges] = useState<Map<string, PendingChange>>(
    new Map()
  );
  const [notification, setNotification] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);
  const searchRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  // Fetch current permissions
  const {
    data: permissionsSummary,
    isLoading,
    error,
    refetch,
  } = useQuery({
    queryKey: ['permissions', resourceType, resourceId],
    queryFn: () => getPermissions(resourceType, resourceId),
    enabled: isOpen,
  });

  // Search for grantees
  const { data: searchResults, isFetching: isSearching } = useQuery({
    queryKey: ['grantees-search', searchQuery],
    queryFn: () => searchGrantees(searchQuery),
    enabled: searchQuery.length >= 2,
    staleTime: 30000,
  });

  // Create permission mutation
  const createMutation = useMutation({
    mutationFn: createPermission,
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ['permissions', resourceType, resourceId],
      });
      showNotification('success', 'Permission granted successfully');
    },
    onError: (error: Error) => {
      showNotification('error', error.message || 'Failed to grant permission');
    },
  });

  // Update permission mutation
  const updateMutation = useMutation({
    mutationFn: ({
      permissionId,
      permissions,
    }: {
      permissionId: string;
      permissions: PermissionLevel[];
    }) => updatePermission(permissionId, { permissions }),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ['permissions', resourceType, resourceId],
      });
    },
    onError: (error: Error) => {
      showNotification('error', error.message || 'Failed to update permission');
    },
  });

  // Delete permission mutation
  const deleteMutation = useMutation({
    mutationFn: deletePermission,
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ['permissions', resourceType, resourceId],
      });
      showNotification('success', 'Permission revoked successfully');
    },
    onError: (error: Error) => {
      showNotification('error', error.message || 'Failed to revoke permission');
    },
  });

  // Update inheritance mutation
  const inheritanceMutation = useMutation({
    mutationFn: (enabled: boolean) =>
      updateInheritance(resourceType, resourceId, { inheritanceEnabled: enabled }),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ['permissions', resourceType, resourceId],
      });
      showNotification('success', 'Inheritance settings updated');
    },
    onError: (error: Error) => {
      showNotification('error', error.message || 'Failed to update inheritance');
    },
  });

  // Close search dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(event.target as Node)) {
        setShowSearch(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Reset state when dialog closes
  useEffect(() => {
    if (!isOpen) {
      setSearchQuery('');
      setShowSearch(false);
      setPendingChanges(new Map());
      setNotification(null);
    }
  }, [isOpen]);

  const showNotification = useCallback(
    (type: 'success' | 'error', message: string) => {
      setNotification({ type, message });
      setTimeout(() => setNotification(null), 3000);
    },
    []
  );

  const handlePermissionToggle = useCallback(
    (permission: Permission, level: PermissionLevel) => {
      if (permission.inherited) return;

      const currentPermissions = permission.permissions;
      let newPermissions: PermissionLevel[];

      if (currentPermissions.includes(level)) {
        newPermissions = currentPermissions.filter((p) => p !== level);
      } else {
        newPermissions = [...currentPermissions, level];
      }

      // Validate: don't allow removing all admin access
      if (permissionsSummary) {
        const allPermissions = permissionsSummary.permissions.filter(
          (p) => p.id !== permission.id
        );
        const hasOtherAdmin = allPermissions.some(
          (p) => p.permissions.includes('admin') && !p.inherited
        );

        if (
          !newPermissions.includes('admin') &&
          permission.permissions.includes('admin') &&
          !hasOtherAdmin &&
          !permissionsSummary.isOwner
        ) {
          showNotification(
            'error',
            'Cannot remove the last admin. At least one admin must remain.'
          );
          return;
        }
      }

      if (newPermissions.length === 0) {
        // Mark for deletion
        setPendingChanges((prev) => {
          const next = new Map(prev);
          next.set(permission.id, {
            permissionId: permission.id,
            granteeId: permission.granteeId,
            permissions: [],
            action: 'delete',
          });
          return next;
        });
      } else {
        // Update permission
        updateMutation.mutate({
          permissionId: permission.id,
          permissions: newPermissions,
        });
      }
    },
    [permissionsSummary, showNotification, updateMutation]
  );

  const handleDeletePermission = useCallback(
    (permission: Permission) => {
      if (permission.inherited) return;

      // Validate: don't allow removing all admin access
      if (permissionsSummary) {
        const hasOtherAdmin = permissionsSummary.permissions
          .filter((p) => p.id !== permission.id)
          .some((p) => p.permissions.includes('admin') && !p.inherited);

        if (
          permission.permissions.includes('admin') &&
          !hasOtherAdmin &&
          !permissionsSummary.isOwner
        ) {
          showNotification(
            'error',
            'Cannot remove the last admin. At least one admin must remain.'
          );
          return;
        }
      }

      deleteMutation.mutate(permission.id);
    },
    [permissionsSummary, showNotification, deleteMutation]
  );

  const handleGrantPermission = useCallback(
    (grantee: Grantee, granteeType: GranteeType) => {
      // Check if already has permission
      const existing = permissionsSummary?.permissions.find(
        (p) => p.granteeId === grantee.id && !p.inherited
      );

      if (existing) {
        showNotification('error', `${grantee.name} already has permissions`);
        return;
      }

      createMutation.mutate({
        resourceType,
        resourceId,
        granteeType,
        granteeId: grantee.id,
        permissions: ['read'], // Default to read permission
      });

      setSearchQuery('');
      setShowSearch(false);
    },
    [permissionsSummary, resourceType, resourceId, createMutation, showNotification]
  );

  const handleInheritanceToggle = useCallback(() => {
    if (permissionsSummary) {
      inheritanceMutation.mutate(!permissionsSummary.inheritanceEnabled);
    }
  }, [permissionsSummary, inheritanceMutation]);

  const handleSearchKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      const results = [
        ...(searchResults?.users.map((u) => ({ ...u, type: 'user' as const })) ||
          []),
        ...(searchResults?.groups.map((g) => ({ ...g, type: 'group' as const })) ||
          []),
      ];

      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedSearchIndex((prev) =>
          prev < results.length - 1 ? prev + 1 : prev
        );
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedSearchIndex((prev) => (prev > 0 ? prev - 1 : -1));
      } else if (e.key === 'Enter' && selectedSearchIndex >= 0) {
        e.preventDefault();
        const selected = results[selectedSearchIndex];
        if (selected) {
          handleGrantPermission(
            {
              id: selected.id,
              type: selected.type,
              name: selected.type === 'user' ? selected.fullName : selected.name,
              email: selected.type === 'user' ? selected.email : undefined,
            },
            selected.type
          );
        }
      } else if (e.key === 'Escape') {
        setShowSearch(false);
        setSearchQuery('');
      }
    },
    [searchResults, selectedSearchIndex, handleGrantPermission]
  );

  const handleClose = useCallback(() => {
    onClose();
    if (onSuccess && pendingChanges.size > 0) {
      onSuccess();
    }
  }, [onClose, onSuccess, pendingChanges]);

  if (!isOpen) return null;

  const explicitPermissions =
    permissionsSummary?.permissions.filter((p) => !p.inherited) || [];
  const inheritedPermissions =
    permissionsSummary?.permissions.filter((p) => p.inherited) || [];

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-2xl max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold text-gray-900">
              Manage Permissions
            </h2>
            <p className="text-sm text-gray-500 mt-0.5">
              {resourceType === 'folder' ? 'Folder' : 'File'}: {resourceName}
            </p>
          </div>
          <button
            onClick={handleClose}
            className="p-2 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-100"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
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
            className={`mx-6 mt-4 p-3 rounded-lg text-sm ${
              notification.type === 'success'
                ? 'bg-green-50 text-green-700 border border-green-200'
                : 'bg-red-50 text-red-700 border border-red-200'
            }`}
          >
            {notification.message}
          </div>
        )}

        {/* Content */}
        <div className="flex-1 overflow-auto p-6">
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
                  d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
                />
              </svg>
            </div>
          ) : error ? (
            <div className="text-center py-12">
              <p className="text-red-600 mb-4">Failed to load permissions</p>
              <button
                onClick={() => refetch()}
                className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
              >
                Retry
              </button>
            </div>
          ) : (
            <>
              {/* Inheritance Toggle */}
              {resourceType === 'folder' && permissionsSummary?.parentId && (
                <div className="mb-6 p-4 bg-gray-50 rounded-lg">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-sm font-medium text-gray-900">
                        Inherit permissions
                      </h3>
                      <p className="text-xs text-gray-500 mt-0.5">
                        Inherit permissions from parent folder: {permissionsSummary.parentName}
                      </p>
                    </div>
                    <button
                      onClick={handleInheritanceToggle}
                      disabled={inheritanceMutation.isPending}
                      className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                        permissionsSummary.inheritanceEnabled
                          ? 'bg-blue-600'
                          : 'bg-gray-200'
                      }`}
                    >
                      <span
                        className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                          permissionsSummary.inheritanceEnabled
                            ? 'translate-x-6'
                            : 'translate-x-1'
                        }`}
                      />
                    </button>
                  </div>
                </div>
              )}

              {/* Add User/Group */}
              <div className="mb-6" ref={searchRef}>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Add people or groups
                </label>
                <div className="relative">
                  <input
                    ref={searchInputRef}
                    type="text"
                    value={searchQuery}
                    onChange={(e) => {
                      setSearchQuery(e.target.value);
                      setShowSearch(true);
                      setSelectedSearchIndex(-1);
                    }}
                    onFocus={() => setShowSearch(true)}
                    onKeyDown={handleSearchKeyDown}
                    placeholder="Search by name or email..."
                    className="w-full px-4 py-2 pl-10 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  />
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    {isSearching ? (
                      <svg
                        className="animate-spin h-5 w-5 text-gray-400"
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
                        className="h-5 w-5 text-gray-400"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                        />
                      </svg>
                    )}
                  </div>
                </div>

                {/* Search Results Dropdown */}
                {showSearch && searchQuery.length >= 2 && searchResults && (
                  <div className="absolute z-10 mt-1 w-full max-w-md bg-white border border-gray-200 rounded-lg shadow-lg max-h-64 overflow-auto">
                    {searchResults.users.length === 0 &&
                    searchResults.groups.length === 0 ? (
                      <div className="p-4 text-center text-gray-500 text-sm">
                        No users or groups found
                      </div>
                    ) : (
                      <>
                        {searchResults.users.length > 0 && (
                          <div>
                            <div className="px-3 py-2 text-xs font-medium text-gray-500 uppercase bg-gray-50">
                              Users
                            </div>
                            {searchResults.users.map((user, index) => (
                              <button
                                key={user.id}
                                onClick={() =>
                                  handleGrantPermission(
                                    {
                                      id: user.id,
                                      type: 'user',
                                      name: user.fullName,
                                      email: user.email,
                                    },
                                    'user'
                                  )
                                }
                                className={`w-full px-3 py-2 text-left flex items-center hover:bg-gray-50 ${
                                  selectedSearchIndex === index
                                    ? 'bg-blue-50'
                                    : ''
                                }`}
                              >
                                <div className="w-8 h-8 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center text-sm font-medium mr-3">
                                  {user.fullName.charAt(0).toUpperCase()}
                                </div>
                                <div>
                                  <p className="text-sm font-medium text-gray-900">
                                    {user.fullName}
                                  </p>
                                  <p className="text-xs text-gray-500">
                                    {user.email}
                                  </p>
                                </div>
                              </button>
                            ))}
                          </div>
                        )}
                        {searchResults.groups.length > 0 && (
                          <div>
                            <div className="px-3 py-2 text-xs font-medium text-gray-500 uppercase bg-gray-50">
                              Groups
                            </div>
                            {searchResults.groups.map((group, index) => (
                              <button
                                key={group.id}
                                onClick={() =>
                                  handleGrantPermission(
                                    {
                                      id: group.id,
                                      type: 'group',
                                      name: group.name,
                                      memberCount: group.memberCount,
                                    },
                                    'group'
                                  )
                                }
                                className={`w-full px-3 py-2 text-left flex items-center hover:bg-gray-50 ${
                                  selectedSearchIndex ===
                                  searchResults.users.length + index
                                    ? 'bg-blue-50'
                                    : ''
                                }`}
                              >
                                <div className="w-8 h-8 rounded-full bg-purple-100 text-purple-600 flex items-center justify-center mr-3">
                                  <svg
                                    className="w-4 h-4"
                                    fill="currentColor"
                                    viewBox="0 0 20 20"
                                  >
                                    <path d="M13 6a3 3 0 11-6 0 3 3 0 016 0zM18 8a2 2 0 11-4 0 2 2 0 014 0zM14 15a4 4 0 00-8 0v3h8v-3zM6 8a2 2 0 11-4 0 2 2 0 014 0zM16 18v-3a5.972 5.972 0 00-.75-2.906A3.005 3.005 0 0119 15v3h-3zM4.75 12.094A5.973 5.973 0 004 15v3H1v-3a3 3 0 013.75-2.906z" />
                                  </svg>
                                </div>
                                <div>
                                  <p className="text-sm font-medium text-gray-900">
                                    {group.name}
                                  </p>
                                  <p className="text-xs text-gray-500">
                                    {group.memberCount} members
                                  </p>
                                </div>
                              </button>
                            ))}
                          </div>
                        )}
                      </>
                    )}
                  </div>
                )}
              </div>

              {/* Current Permissions */}
              <div>
                <h3 className="text-sm font-medium text-gray-700 mb-3">
                  Current permissions
                </h3>

                {/* Explicit Permissions */}
                {explicitPermissions.length > 0 && (
                  <div className="mb-4">
                    <h4 className="text-xs font-medium text-gray-500 uppercase mb-2">
                      Direct access
                    </h4>
                    <div className="space-y-2">
                      {explicitPermissions.map((permission) => (
                        <PermissionRow
                          key={permission.id}
                          permission={permission}
                          onToggle={handlePermissionToggle}
                          onDelete={handleDeletePermission}
                          isUpdating={
                            updateMutation.isPending || deleteMutation.isPending
                          }
                        />
                      ))}
                    </div>
                  </div>
                )}

                {/* Inherited Permissions */}
                {inheritedPermissions.length > 0 &&
                  permissionsSummary?.inheritanceEnabled && (
                    <div>
                      <h4 className="text-xs font-medium text-gray-500 uppercase mb-2">
                        Inherited from {permissionsSummary.parentName}
                      </h4>
                      <div className="space-y-2 opacity-60">
                        {inheritedPermissions.map((permission) => (
                          <PermissionRow
                            key={permission.id}
                            permission={permission}
                            onToggle={handlePermissionToggle}
                            onDelete={handleDeletePermission}
                            isUpdating={false}
                          />
                        ))}
                      </div>
                    </div>
                  )}

                {/* Empty State */}
                {explicitPermissions.length === 0 &&
                  inheritedPermissions.length === 0 && (
                    <div className="text-center py-8 text-gray-500">
                      <svg
                        className="mx-auto h-12 w-12 text-gray-300 mb-3"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={1.5}
                          d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"
                        />
                      </svg>
                      <p className="text-sm">No permissions set</p>
                      <p className="text-xs mt-1">
                        Add users or groups above to grant access
                      </p>
                    </div>
                  )}
              </div>
            </>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-gray-200 flex items-center justify-between bg-gray-50">
          <div className="text-xs text-gray-500">
            {permissionsSummary && (
              <>
                {permissionsSummary.explicitPermissions} direct,{' '}
                {permissionsSummary.inheritedPermissions} inherited
              </>
            )}
          </div>
          <button
            onClick={handleClose}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};

interface PermissionRowProps {
  permission: Permission;
  onToggle: (permission: Permission, level: PermissionLevel) => void;
  onDelete: (permission: Permission) => void;
  isUpdating: boolean;
}

const PermissionRow: React.FC<PermissionRowProps> = ({
  permission,
  onToggle,
  onDelete,
  isUpdating,
}) => {
  const [showLevels, setShowLevels] = useState(false);

  return (
    <div className="flex items-center p-3 bg-white border border-gray-200 rounded-lg group">
      {/* Grantee Info */}
      <div className="flex items-center flex-1 min-w-0">
        <div
          className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium mr-3 ${
            permission.granteeType === 'user'
              ? 'bg-blue-100 text-blue-600'
              : 'bg-purple-100 text-purple-600'
          }`}
        >
          {permission.granteeType === 'user' ? (
            permission.grantee.name.charAt(0).toUpperCase()
          ) : (
            <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
              <path d="M13 6a3 3 0 11-6 0 3 3 0 016 0zM18 8a2 2 0 11-4 0 2 2 0 014 0zM14 15a4 4 0 00-8 0v3h8v-3z" />
            </svg>
          )}
        </div>
        <div className="min-w-0">
          <p className="text-sm font-medium text-gray-900 truncate">
            {permission.grantee.name}
          </p>
          <p className="text-xs text-gray-500 truncate">
            {permission.grantee.email ||
              (permission.grantee.memberCount !== undefined
                ? `${permission.grantee.memberCount} members`
                : '')}
          </p>
        </div>
      </div>

      {/* Permission Summary */}
      <div className="flex items-center space-x-2">
        {permission.inherited && (
          <span className="px-2 py-0.5 text-xs bg-gray-100 text-gray-600 rounded">
            Inherited
          </span>
        )}

        <button
          onClick={() => setShowLevels(!showLevels)}
          disabled={permission.inherited}
          className={`px-3 py-1 text-xs rounded-full transition-colors ${
            permission.inherited
              ? 'bg-gray-100 text-gray-500 cursor-not-allowed'
              : 'bg-blue-100 text-blue-700 hover:bg-blue-200'
          }`}
        >
          {formatPermissions(permission.permissions)}
        </button>

        {!permission.inherited && (
          <button
            onClick={() => onDelete(permission)}
            disabled={isUpdating}
            className="p-1 text-gray-400 hover:text-red-600 opacity-0 group-hover:opacity-100 transition-opacity"
            title="Remove permission"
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
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
          </button>
        )}
      </div>

      {/* Permission Level Checkboxes */}
      {showLevels && !permission.inherited && (
        <div className="absolute right-0 mt-32 mr-4 bg-white border border-gray-200 rounded-lg shadow-lg p-3 z-10">
          <div className="space-y-2">
            {PERMISSION_LEVELS.map((level) => (
              <label
                key={level.value}
                className="flex items-center space-x-2 cursor-pointer"
              >
                <input
                  type="checkbox"
                  checked={permission.permissions.includes(level.value)}
                  onChange={() => onToggle(permission, level.value)}
                  disabled={isUpdating}
                  className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                />
                <span
                  className={`text-xs px-2 py-0.5 rounded ${getPermissionBadgeColor(
                    level.value
                  )}`}
                >
                  {level.label}
                </span>
                <span className="text-xs text-gray-500">{level.description}</span>
              </label>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default PermissionsDialog;
