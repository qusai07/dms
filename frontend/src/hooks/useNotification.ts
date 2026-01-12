/**
 * useNotification hook - Global toast notification system.
 * Features:
 * - Success, error, warning, info notification types
 * - Auto-dismiss with configurable duration
 * - Stack multiple notifications
 * - Dark mode support
 */

import { useState, useCallback, useRef, useEffect } from 'react';

// Notification types
export type NotificationType = 'success' | 'error' | 'warning' | 'info';

// Single notification interface
export interface Notification {
  id: string;
  type: NotificationType;
  title?: string;
  message: string;
  duration?: number; // ms, 0 for persistent
  dismissible?: boolean;
}

// Options when showing a notification
export interface NotificationOptions {
  title?: string;
  duration?: number;
  dismissible?: boolean;
}

// Default durations by type (ms)
const DEFAULT_DURATIONS: Record<NotificationType, number> = {
  success: 3000,
  error: 5000,
  warning: 4000,
  info: 3000,
};

// Generate unique ID
const generateId = (): string => {
  return `notification-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
};

/**
 * Custom hook for managing toast notifications.
 * Returns methods to show/hide notifications and the current notification stack.
 */
export const useNotification = () => {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const timersRef = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());

  // Clear all timers on unmount
  useEffect(() => {
    return () => {
      timersRef.current.forEach((timer) => clearTimeout(timer));
      timersRef.current.clear();
    };
  }, []);

  // Remove a notification by ID
  const dismiss = useCallback((id: string) => {
    // Clear any existing timer
    const timer = timersRef.current.get(id);
    if (timer) {
      clearTimeout(timer);
      timersRef.current.delete(id);
    }

    setNotifications((prev) => prev.filter((n) => n.id !== id));
  }, []);

  // Clear all notifications
  const dismissAll = useCallback(() => {
    timersRef.current.forEach((timer) => clearTimeout(timer));
    timersRef.current.clear();
    setNotifications([]);
  }, []);

  // Show a notification
  const show = useCallback(
    (type: NotificationType, message: string, options?: NotificationOptions): string => {
      const id = generateId();
      const duration = options?.duration ?? DEFAULT_DURATIONS[type];

      const notification: Notification = {
        id,
        type,
        message,
        title: options?.title,
        duration,
        dismissible: options?.dismissible ?? true,
      };

      setNotifications((prev) => [...prev, notification]);

      // Set auto-dismiss timer if duration > 0
      if (duration > 0) {
        const timer = setTimeout(() => {
          dismiss(id);
        }, duration);
        timersRef.current.set(id, timer);
      }

      return id;
    },
    [dismiss]
  );

  // Convenience methods for each notification type
  const success = useCallback(
    (message: string, options?: NotificationOptions) => show('success', message, options),
    [show]
  );

  const error = useCallback(
    (message: string, options?: NotificationOptions) => show('error', message, options),
    [show]
  );

  const warning = useCallback(
    (message: string, options?: NotificationOptions) => show('warning', message, options),
    [show]
  );

  const info = useCallback(
    (message: string, options?: NotificationOptions) => show('info', message, options),
    [show]
  );

  return {
    notifications,
    show,
    success,
    error,
    warning,
    info,
    dismiss,
    dismissAll,
  };
};

export default useNotification;
