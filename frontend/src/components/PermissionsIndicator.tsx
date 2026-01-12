/**
 * PermissionsIndicator Component
 *
 * Features:
 * - Display assigned permissions summary on folder/file details
 * - Show inherited vs explicit permissions
 * - Option to open PermissionsDialog
 * - Compact and detailed view modes
 */

import React, { useState, useCallback } from 'react';
import { useQuery } from '@tanstack/react-query';
import { getPermissions } from '../services/permissionsService';
import PermissionsDialog from './PermissionsDialog';
import type { ResourceType, PermissionLevel } from '../types/permissions';
import {
  formatPermissions,
  getPermissionBadgeColor,
  canModifyPermissions,
} from '../types/permissions';

interface PermissionsIndicatorProps {
  resourceType: ResourceType;
  resourceId: string;
  resourceName: string;
  variant?: 'compact' | 'detailed' | 'badge';
  showManageButton?: boolean;
  className?: string;
  onPermissionsChange?: () => void;
}

const PermissionsIndicator: React.FC<PermissionsIndicatorProps> = ({
  resourceType,
  resourceId,
  resourceName,
  variant = 'compact',
  showManageButton = true,
  className = '',
  onPermissionsChange,
}) => {
  const [isDialogOpen, setIsDialogOpen] = useState(false);

  const {
    data: permissionsSummary,
    isLoading,
    error,
  } = useQuery({
    queryKey: ['permissions', resourceType, resourceId],
    queryFn: () => getPermissions(resourceType, resourceId),
    staleTime: 60000, // Cache for 1 minute
  });

  const handleOpenDialog = useCallback(() => {
    setIsDialogOpen(true);
  }, []);

  const handleCloseDialog = useCallback(() => {
    setIsDialogOpen(false);
  }, []);

  const handleDialogSuccess = useCallback(() => {
    onPermissionsChange?.();
  }, [onPermissionsChange]);

  // Check if user can manage permissions
  const canManage =
    permissionsSummary &&
    (permissionsSummary.isOwner ||
      canModifyPermissions(permissionsSummary.currentUserPermissions));

  if (isLoading) {
    return (
      <div className={`animate-pulse ${className}`}>
        <div className="h-6 w-24 bg-gray-200 rounded" />
      </div>
    );
  }

  if (error || !permissionsSummary) {
    return null;
  }

  // Badge variant - minimal indicator
  if (variant === 'badge') {
    return (
      <>
        <button
          onClick={handleOpenDialog}
          disabled={!canManage && !showManageButton}
          className={`inline-flex items-center px-2 py-1 text-xs rounded-full transition-colors ${
            permissionsSummary.totalPermissions > 0
              ? 'bg-blue-100 text-blue-700 hover:bg-blue-200'
              : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
          } ${className}`}
          title={`${permissionsSummary.totalPermissions} permission${
            permissionsSummary.totalPermissions !== 1 ? 's' : ''
          }`}
        >
          <svg
            className="w-3 h-3 mr-1"
            fill="currentColor"
            viewBox="0 0 20 20"
          >
            <path d="M13 6a3 3 0 11-6 0 3 3 0 016 0zM18 8a2 2 0 11-4 0 2 2 0 014 0zM14 15a4 4 0 00-8 0v3h8v-3zM6 8a2 2 0 11-4 0 2 2 0 014 0zM16 18v-3a5.972 5.972 0 00-.75-2.906A3.005 3.005 0 0119 15v3h-3zM4.75 12.094A5.973 5.973 0 004 15v3H1v-3a3 3 0 013.75-2.906z" />
          </svg>
          {permissionsSummary.totalPermissions}
        </button>

        <PermissionsDialog
          isOpen={isDialogOpen}
          onClose={handleCloseDialog}
          resourceType={resourceType}
          resourceId={resourceId}
          resourceName={resourceName}
          onSuccess={handleDialogSuccess}
        />
      </>
    );
  }

  // Compact variant - summary view
  if (variant === 'compact') {
    return (
      <>
        <div className={`flex items-center ${className}`}>
          <div className="flex items-center text-sm text-gray-600">
            <svg
              className="w-4 h-4 mr-1.5 text-gray-400"
              fill="currentColor"
              viewBox="0 0 20 20"
            >
              <path
                fillRule="evenodd"
                d="M5 9V7a5 5 0 0110 0v2a2 2 0 012 2v5a2 2 0 01-2 2H5a2 2 0 01-2-2v-5a2 2 0 012-2zm8-2v2H7V7a3 3 0 016 0z"
                clipRule="evenodd"
              />
            </svg>
            <span>
              {permissionsSummary.explicitPermissions} direct
              {permissionsSummary.inheritedPermissions > 0 && (
                <span className="text-gray-400">
                  , {permissionsSummary.inheritedPermissions} inherited
                </span>
              )}
            </span>
          </div>

          {showManageButton && canManage && (
            <button
              onClick={handleOpenDialog}
              className="ml-2 text-sm text-blue-600 hover:text-blue-800"
            >
              Manage
            </button>
          )}
        </div>

        <PermissionsDialog
          isOpen={isDialogOpen}
          onClose={handleCloseDialog}
          resourceType={resourceType}
          resourceId={resourceId}
          resourceName={resourceName}
          onSuccess={handleDialogSuccess}
        />
      </>
    );
  }

  // Detailed variant - full breakdown
  return (
    <>
      <div className={`bg-white rounded-lg border border-gray-200 ${className}`}>
        <div className="px-4 py-3 border-b border-gray-200 flex items-center justify-between">
          <h3 className="text-sm font-medium text-gray-900 flex items-center">
            <svg
              className="w-4 h-4 mr-2 text-gray-400"
              fill="currentColor"
              viewBox="0 0 20 20"
            >
              <path
                fillRule="evenodd"
                d="M5 9V7a5 5 0 0110 0v2a2 2 0 012 2v5a2 2 0 01-2 2H5a2 2 0 01-2-2v-5a2 2 0 012-2zm8-2v2H7V7a3 3 0 016 0z"
                clipRule="evenodd"
              />
            </svg>
            Permissions
          </h3>
          {showManageButton && canManage && (
            <button
              onClick={handleOpenDialog}
              className="text-sm text-blue-600 hover:text-blue-800 flex items-center"
            >
              <svg
                className="w-4 h-4 mr-1"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4"
                />
              </svg>
              Manage
            </button>
          )}
        </div>

        <div className="p-4">
          {/* Summary Stats */}
          <div className="grid grid-cols-3 gap-4 mb-4">
            <div className="text-center">
              <div className="text-2xl font-semibold text-gray-900">
                {permissionsSummary.totalPermissions}
              </div>
              <div className="text-xs text-gray-500">Total</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-semibold text-blue-600">
                {permissionsSummary.explicitPermissions}
              </div>
              <div className="text-xs text-gray-500">Direct</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-semibold text-gray-400">
                {permissionsSummary.inheritedPermissions}
              </div>
              <div className="text-xs text-gray-500">Inherited</div>
            </div>
          </div>

          {/* Inheritance Status */}
          {permissionsSummary.parentId && (
            <div
              className={`p-2 rounded text-xs ${
                permissionsSummary.inheritanceEnabled
                  ? 'bg-green-50 text-green-700'
                  : 'bg-gray-50 text-gray-600'
              }`}
            >
              {permissionsSummary.inheritanceEnabled ? (
                <>
                  <svg
                    className="w-3 h-3 inline mr-1"
                    fill="currentColor"
                    viewBox="0 0 20 20"
                  >
                    <path
                      fillRule="evenodd"
                      d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                      clipRule="evenodd"
                    />
                  </svg>
                  Inheriting from {permissionsSummary.parentName}
                </>
              ) : (
                <>
                  <svg
                    className="w-3 h-3 inline mr-1"
                    fill="currentColor"
                    viewBox="0 0 20 20"
                  >
                    <path
                      fillRule="evenodd"
                      d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z"
                      clipRule="evenodd"
                    />
                  </svg>
                  Inheritance disabled
                </>
              )}
            </div>
          )}

          {/* Your Access */}
          <div className="mt-4">
            <div className="text-xs text-gray-500 mb-2">Your access:</div>
            <div className="flex flex-wrap gap-1">
              {permissionsSummary.currentUserPermissions.length > 0 ? (
                permissionsSummary.currentUserPermissions.map((level) => (
                  <span
                    key={level}
                    className={`px-2 py-0.5 text-xs rounded ${getPermissionBadgeColor(
                      level
                    )}`}
                  >
                    {level.charAt(0).toUpperCase() + level.slice(1)}
                  </span>
                ))
              ) : (
                <span className="text-xs text-gray-400">No direct access</span>
              )}
            </div>
          </div>

          {/* Quick Preview of Grantees */}
          {permissionsSummary.permissions.length > 0 && (
            <div className="mt-4 pt-4 border-t border-gray-100">
              <div className="text-xs text-gray-500 mb-2">Shared with:</div>
              <div className="flex -space-x-2">
                {permissionsSummary.permissions.slice(0, 5).map((perm) => (
                  <div
                    key={perm.id}
                    className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-medium border-2 border-white ${
                      perm.granteeType === 'user'
                        ? 'bg-blue-100 text-blue-600'
                        : 'bg-purple-100 text-purple-600'
                    }`}
                    title={`${perm.grantee.name}: ${formatPermissions(
                      perm.permissions
                    )}`}
                  >
                    {perm.granteeType === 'user' ? (
                      perm.grantee.name.charAt(0).toUpperCase()
                    ) : (
                      <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                        <path d="M13 6a3 3 0 11-6 0 3 3 0 016 0zM18 8a2 2 0 11-4 0 2 2 0 014 0zM14 15a4 4 0 00-8 0v3h8v-3z" />
                      </svg>
                    )}
                  </div>
                ))}
                {permissionsSummary.permissions.length > 5 && (
                  <div className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-medium bg-gray-100 text-gray-600 border-2 border-white">
                    +{permissionsSummary.permissions.length - 5}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      <PermissionsDialog
        isOpen={isDialogOpen}
        onClose={handleCloseDialog}
        resourceType={resourceType}
        resourceId={resourceId}
        resourceName={resourceName}
        onSuccess={handleDialogSuccess}
      />
    </>
  );
};

/**
 * Simplified permission badge for inline use.
 */
export const PermissionBadge: React.FC<{
  permissions: PermissionLevel[];
  className?: string;
}> = ({ permissions, className = '' }) => {
  if (permissions.length === 0) return null;

  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 text-xs rounded ${getPermissionBadgeColor(
        permissions.includes('admin') ? 'admin' : permissions[0]
      )} ${className}`}
    >
      {formatPermissions(permissions)}
    </span>
  );
};

export default PermissionsIndicator;
