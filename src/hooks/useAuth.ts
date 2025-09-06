import { useEffect, useRef } from 'react';
import { useAuthStore } from '../stores/authStore';
import { authService } from '../services/auth/authService';

// Global flag to prevent multiple initialization attempts
let isInitializing = false;
let hasInitialized = false;

export const useAuth = () => {
  const { 
    user, 
    isAuthenticated, 
    isLoading, 
    error, 
    setUser, 
    setLoading, 
    setError, 
    logout: logoutStore 
  } = useAuthStore();

  const initRef = useRef(false);

  // Initialize auth state on mount - only once globally
  useEffect(() => {
    if (initRef.current || hasInitialized || isInitializing) {
      return;
    }

    initRef.current = true;
    isInitializing = true;

    const initializeAuth = async () => {
      if (authService.isAuthenticated()) {
        setLoading(true);
        try {
          const user = await authService.getProfile();
          setUser(user);
          hasInitialized = true;
        } catch (error) {
          // Token might be expired, try to refresh once
          try {
            await authService.refreshToken();
            const user = await authService.getProfile();
            setUser(user);
            hasInitialized = true;
          } catch (refreshError) {
            // Refresh failed, clear tokens and logout silently
            console.warn('Token refresh failed during initialization:', refreshError);
            authService.clearTokens();
            logoutStore();
            hasInitialized = true;
          }
        } finally {
          setLoading(false);
          isInitializing = false;
        }
      } else {
        isInitializing = false;
        hasInitialized = true;
      }
    };

    initializeAuth();
  }, [setUser, setLoading, logoutStore]);

  const login = async (email: string, password: string) => {
    setLoading(true);
    setError(null);
    
    try {
      const response = await authService.login({ email, password });
      setUser(response.user);
      return response;
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Login failed';
      setError(message);
      throw error;
    } finally {
      setLoading(false);
    }
  };

  const register = async (email: string, password: string, name: string) => {
    setLoading(true);
    setError(null);
    
    try {
      const response = await authService.register({ email, password, name });
      setUser(response.user);
      return response;
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Registration failed';
      setError(message);
      throw error;
    } finally {
      setLoading(false);
    }
  };

  const logout = async () => {
    setLoading(true);
    
    try {
      await authService.logout();
      logoutStore();
    } catch (error) {
      console.error('Logout error:', error);
      // Force logout even if API call fails
      logoutStore();
    } finally {
      setLoading(false);
    }
  };

  const loginWithGoogle = () => {
    authService.initiateGoogleAuth();
  };

  return {
    user,
    isAuthenticated,
    isLoading,
    error,
    login,
    register,
    logout,
    loginWithGoogle,
    setError,
  };
};