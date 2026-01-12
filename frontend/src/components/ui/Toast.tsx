/**
 * Toast component - Displays notification toasts.
 * Features:
 * - Multiple notification types (success, error, warning, info)
 * - Dismissible with X button
 * - Auto-dismiss with progress indicator
 * - Dark mode support
 * - Animated entrance/exit
 */

import React, { useEffect, useState } from 'react';
import type { Notification, NotificationType } from '../../hooks/useNotification';

interface ToastProps {
  notification: Notification;
  onDismiss: (id: string) => void;
}

// Icon and style configurations by type
const TOAST_CONFIG: Record<
  NotificationType,
  {
    bgColor: string;
    borderColor: string;
    iconColor: string;
    textColor: string;
    darkBgColor: string;
    darkBorderColor: string;
    darkIconColor: string;
    darkTextColor: string;
    icon: React.ReactNode;
  }
> = {
  success: {
    bgColor: 'bg-green-50',
    borderColor: 'border-green-200',
    iconColor: 'text-green-500',
    textColor: 'text-green-800',
    darkBgColor: 'dark:bg-green-900/30',
    darkBorderColor: 'dark:border-green-800',
    darkIconColor: 'dark:text-green-400',
    darkTextColor: 'dark:text-green-200',
    icon: (
      <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
        <path
          fillRule="evenodd"
          d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
          clipRule="evenodd"
        />
      </svg>
    ),
  },
  error: {
    bgColor: 'bg-red-50',
    borderColor: 'border-red-200',
    iconColor: 'text-red-500',
    textColor: 'text-red-800',
    darkBgColor: 'dark:bg-red-900/30',
    darkBorderColor: 'dark:border-red-800',
    darkIconColor: 'dark:text-red-400',
    darkTextColor: 'dark:text-red-200',
    icon: (
      <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
        <path
          fillRule="evenodd"
          d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z"
          clipRule="evenodd"
        />
      </svg>
    ),
  },
  warning: {
    bgColor: 'bg-yellow-50',
    borderColor: 'border-yellow-200',
    iconColor: 'text-yellow-500',
    textColor: 'text-yellow-800',
    darkBgColor: 'dark:bg-yellow-900/30',
    darkBorderColor: 'dark:border-yellow-800',
    darkIconColor: 'dark:text-yellow-400',
    darkTextColor: 'dark:text-yellow-200',
    icon: (
      <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
        <path
          fillRule="evenodd"
          d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z"
          clipRule="evenodd"
        />
      </svg>
    ),
  },
  info: {
    bgColor: 'bg-blue-50',
    borderColor: 'border-blue-200',
    iconColor: 'text-blue-500',
    textColor: 'text-blue-800',
    darkBgColor: 'dark:bg-blue-900/30',
    darkBorderColor: 'dark:border-blue-800',
    darkIconColor: 'dark:text-blue-400',
    darkTextColor: 'dark:text-blue-200',
    icon: (
      <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
        <path
          fillRule="evenodd"
          d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z"
          clipRule="evenodd"
        />
      </svg>
    ),
  },
};

const Toast: React.FC<ToastProps> = ({ notification, onDismiss }) => {
  const [isVisible, setIsVisible] = useState(false);
  const [progress, setProgress] = useState(100);
  const config = TOAST_CONFIG[notification.type];

  // Animate entrance
  useEffect(() => {
    const timer = setTimeout(() => setIsVisible(true), 10);
    return () => clearTimeout(timer);
  }, []);

  // Progress bar animation for auto-dismiss
  useEffect(() => {
    if (notification.duration && notification.duration > 0) {
      const startTime = Date.now();
      const duration = notification.duration;

      const updateProgress = () => {
        const elapsed = Date.now() - startTime;
        const remaining = Math.max(0, 100 - (elapsed / duration) * 100);
        setProgress(remaining);

        if (remaining > 0) {
          requestAnimationFrame(updateProgress);
        }
      };

      requestAnimationFrame(updateProgress);
    }
  }, [notification.duration]);

  const handleDismiss = () => {
    setIsVisible(false);
    setTimeout(() => onDismiss(notification.id), 150);
  };

  return (
    <div
      className={`
        relative overflow-hidden rounded-lg shadow-lg border
        ${config.bgColor} ${config.borderColor}
        ${config.darkBgColor} ${config.darkBorderColor}
        transform transition-all duration-150 ease-out
        ${isVisible ? 'translate-x-0 opacity-100' : 'translate-x-full opacity-0'}
        min-w-[300px] max-w-md
      `}
      role="alert"
    >
      <div className="p-4 flex items-start">
        {/* Icon */}
        <div className={`flex-shrink-0 ${config.iconColor} ${config.darkIconColor}`}>
          {config.icon}
        </div>

        {/* Content */}
        <div className="ml-3 flex-1">
          {notification.title && (
            <p className={`text-sm font-medium ${config.textColor} ${config.darkTextColor}`}>
              {notification.title}
            </p>
          )}
          <p
            className={`text-sm ${notification.title ? 'mt-1' : ''} ${config.textColor} ${config.darkTextColor}`}
          >
            {notification.message}
          </p>
        </div>

        {/* Dismiss button */}
        {notification.dismissible && (
          <button
            onClick={handleDismiss}
            className={`
              ml-4 flex-shrink-0 rounded-md p-1.5
              ${config.textColor} ${config.darkTextColor}
              hover:bg-black/5 dark:hover:bg-white/10
              focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500
              transition-colors
            `}
          >
            <span className="sr-only">Dismiss</span>
            <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
              <path
                fillRule="evenodd"
                d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z"
                clipRule="evenodd"
              />
            </svg>
          </button>
        )}
      </div>

      {/* Progress bar for auto-dismiss */}
      {notification.duration && notification.duration > 0 && (
        <div className="absolute bottom-0 left-0 right-0 h-1 bg-black/10 dark:bg-white/10">
          <div
            className={`h-full ${config.iconColor} ${config.darkIconColor} transition-none`}
            style={{ width: `${progress}%` }}
          />
        </div>
      )}
    </div>
  );
};

interface ToastContainerProps {
  notifications: Notification[];
  onDismiss: (id: string) => void;
  position?: 'top-right' | 'top-left' | 'bottom-right' | 'bottom-left' | 'top-center' | 'bottom-center';
}

/**
 * Container component for displaying multiple toasts.
 */
export const ToastContainer: React.FC<ToastContainerProps> = ({
  notifications,
  onDismiss,
  position = 'top-right',
}) => {
  const positionClasses: Record<string, string> = {
    'top-right': 'top-4 right-4',
    'top-left': 'top-4 left-4',
    'bottom-right': 'bottom-4 right-4',
    'bottom-left': 'bottom-4 left-4',
    'top-center': 'top-4 left-1/2 -translate-x-1/2',
    'bottom-center': 'bottom-4 left-1/2 -translate-x-1/2',
  };

  if (notifications.length === 0) return null;

  return (
    <div
      className={`fixed ${positionClasses[position]} z-[100] flex flex-col gap-2`}
      aria-live="polite"
    >
      {notifications.map((notification) => (
        <Toast key={notification.id} notification={notification} onDismiss={onDismiss} />
      ))}
    </div>
  );
};

export default Toast;
