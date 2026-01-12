/**
 * Authentication Context Provider.
 *
 * Provides:
 * - Current user info
 * - Login/logout functions
 * - Authentication state
 * - Auto-refresh token on app load
 */

import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import type { LoginRequest, AuthState } from '../types/auth';
import { login as apiLogin, logout as apiLogout, getCurrentUser } from '../services/authService';
import { getAccessToken, clearTokens } from '../services/api';

interface AuthContextType extends AuthState {
  login: (credentials: LoginRequest) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

interface AuthProviderProps {
  children: React.ReactNode;
}

export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  const [state, setState] = useState<AuthState>({
    user: null,
    accessToken: null,
    refreshToken: null,
    isAuthenticated: false,
    isLoading: true, // Start as loading to check for existing session
  });

  /**
   * Check for existing session on app load.
   * If access token exists, try to get current user.
   */
  const checkAuth = useCallback(async () => {
    const token = getAccessToken();

    if (!token) {
      setState((prev) => ({ ...prev, isLoading: false }));
      return;
    }

    try {
      const user = await getCurrentUser();
      setState({
        user,
        accessToken: token,
        refreshToken: localStorage.getItem('dms_refresh_token'),
        isAuthenticated: true,
        isLoading: false,
      });
    } catch (error) {
      // Token invalid or expired, clear and set as unauthenticated
      clearTokens();
      setState({
        user: null,
        accessToken: null,
        refreshToken: null,
        isAuthenticated: false,
        isLoading: false,
      });
    }
  }, []);

  useEffect(() => {
    checkAuth();
  }, [checkAuth]);

  /**
   * Login with email and password.
   */
  const login = async (credentials: LoginRequest): Promise<void> => {
    setState((prev) => ({ ...prev, isLoading: true }));

    try {
      const response = await apiLogin(credentials);

      setState({
        user: response.user,
        accessToken: response.accessToken,
        refreshToken: response.refreshToken,
        isAuthenticated: true,
        isLoading: false,
      });
    } catch (error) {
      setState((prev) => ({ ...prev, isLoading: false }));
      throw error; // Re-throw for the login form to handle
    }
  };

  /**
   * Logout - clear tokens and state.
   */
  const logout = (): void => {
    apiLogout();
    setState({
      user: null,
      accessToken: null,
      refreshToken: null,
      isAuthenticated: false,
      isLoading: false,
    });
  };

  const contextValue: AuthContextType = {
    ...state,
    login,
    logout,
  };

  return (
    <AuthContext.Provider value={contextValue}>
      {children}
    </AuthContext.Provider>
  );
};

/**
 * Hook to access auth context.
 * Must be used within AuthProvider.
 */
export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);

  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }

  return context;
};

export default AuthContext;
