/**
 * NotificationContext - Global notification/toast context provider.
 * Features:
 * - Application-wide toast notifications
 * - Accessible from any component
 * - Automatically renders ToastContainer
 */

import React, { createContext, useContext, ReactNode } from 'react';
import { useNotification, NotificationOptions } from '../hooks/useNotification';
import { ToastContainer } from '../components/ui/Toast';

// Context type - exposes notification methods
interface NotificationContextType {
  success: (message: string, options?: NotificationOptions) => string;
  error: (message: string, options?: NotificationOptions) => string;
  warning: (message: string, options?: NotificationOptions) => string;
  info: (message: string, options?: NotificationOptions) => string;
  dismiss: (id: string) => void;
  dismissAll: () => void;
}

const NotificationContext = createContext<NotificationContextType | undefined>(undefined);

interface NotificationProviderProps {
  children: ReactNode;
  position?: 'top-right' | 'top-left' | 'bottom-right' | 'bottom-left' | 'top-center' | 'bottom-center';
}

/**
 * NotificationProvider - Wrap your app with this to enable global notifications.
 */
export const NotificationProvider: React.FC<NotificationProviderProps> = ({
  children,
  position = 'top-right',
}) => {
  const { notifications, success, error, warning, info, dismiss, dismissAll } = useNotification();

  return (
    <NotificationContext.Provider value={{ success, error, warning, info, dismiss, dismissAll }}>
      {children}
      <ToastContainer notifications={notifications} onDismiss={dismiss} position={position} />
    </NotificationContext.Provider>
  );
};

/**
 * useNotifications hook - Access notification methods from any component.
 * @throws Error if used outside NotificationProvider
 */
export const useNotifications = (): NotificationContextType => {
  const context = useContext(NotificationContext);
  if (context === undefined) {
    throw new Error('useNotifications must be used within a NotificationProvider');
  }
  return context;
};

export default NotificationContext;
