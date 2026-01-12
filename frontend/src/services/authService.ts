/**
 * Authentication service for API calls.
 */

import api, { setTokens, clearTokens, getRefreshToken } from './api';
import type { LoginRequest, TokenResponse, User } from '../types/auth';

/**
 * Login with email and password.
 */
export const login = async (credentials: LoginRequest): Promise<TokenResponse> => {
  const response = await api.post<TokenResponse>('/auth/login', credentials);

  // Store tokens
  setTokens(response.data.accessToken, response.data.refreshToken);

  return response.data;
};

/**
 * Refresh the access token using the refresh token.
 */
export const refreshToken = async (): Promise<TokenResponse> => {
  const currentRefreshToken = getRefreshToken();

  if (!currentRefreshToken) {
    throw new Error('No refresh token available');
  }

  const response = await api.post<TokenResponse>('/auth/refresh', {
    refreshToken: currentRefreshToken,
  });

  // Store new tokens
  setTokens(response.data.accessToken, response.data.refreshToken);

  return response.data;
};

/**
 * Logout - clear tokens.
 */
export const logout = (): void => {
  clearTokens();
};

/**
 * Get current user info.
 */
export const getCurrentUser = async (): Promise<User> => {
  const response = await api.get<User>('/users/me');
  return response.data;
};
