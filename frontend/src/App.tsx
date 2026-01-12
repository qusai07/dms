/**
 * Main App Component.
 *
 * Sets up:
 * - React Query for data fetching
 * - React Router for navigation
 * - AuthProvider for authentication context
 * - FolderProvider for folder state management
 * - SearchProvider for search state management
 * - ThemeProvider for dark/light mode
 * - LocaleProvider for RTL/language support
 * - Route definitions (public and protected)
 */

import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from 'react-hot-toast';
import { AuthProvider } from './contexts/AuthContext';
import { FolderProvider } from './contexts/FolderContext';
import { SearchProvider } from './contexts/SearchContext';
import { ThemeProvider } from './contexts/ThemeContext';
import { LocaleProvider } from './contexts/LocaleContext';
import { NotificationProvider } from './contexts/NotificationContext';
import { ErrorBoundary } from './components/ui/ErrorBoundary';
import ProtectedRoute from './components/ProtectedRoute';
import LoginPage from './pages/LoginPage';
import FoldersPage from './pages/FoldersPage';
import SharedAccessPage from './pages/SharedAccessPage';

// Create React Query client with default options
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 5, // 5 minutes
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

const App: React.FC = () => {
  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <ThemeProvider>
          <LocaleProvider>
            <BrowserRouter>
              <AuthProvider>
                <NotificationProvider position="top-right">
                  <SearchProvider>
                    <FolderProvider>
                      <Routes>
                        {/* Public Routes */}
                        <Route path="/login" element={<LoginPage />} />
                        <Route path="/share/:token" element={<SharedAccessPage />} />

                        {/* Protected Routes */}
                        <Route
                          path="/folders"
                          element={
                            <ProtectedRoute>
                              <FoldersPage />
                            </ProtectedRoute>
                          }
                        />

                        {/* Default redirect */}
                        <Route path="/" element={<Navigate to="/folders" replace />} />

                        {/* 404 - Redirect to folders */}
                        <Route path="*" element={<Navigate to="/folders" replace />} />
                      </Routes>
                    </FolderProvider>
                  </SearchProvider>
                </NotificationProvider>
              </AuthProvider>
            </BrowserRouter>

            {/* Toast notifications */}
            <Toaster
              position="top-right"
              toastOptions={{
                duration: 4000,
                className: 'dark:bg-gray-800 dark:text-white',
                success: {
                  iconTheme: {
                    primary: '#10B981',
                    secondary: '#FFFFFF',
                  },
                },
                error: {
                  iconTheme: {
                    primary: '#EF4444',
                    secondary: '#FFFFFF',
                  },
                },
              }}
            />
          </LocaleProvider>
        </ThemeProvider>
      </QueryClientProvider>
    </ErrorBoundary>
  );
};

export default App;
