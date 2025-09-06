import { apiClient } from '../api/client';
import type { 
  LoginRequest, 
  RegisterRequest, 
  AuthResponse, 
  ApiResponse, 
  User,
  AuthTokens 
} from '../../types';

export class AuthService {
  private refreshPromise: Promise<AuthTokens> | null = null;
  private lastRefreshAttempt = 0;
  private readonly REFRESH_COOLDOWN = 5000; // 5 seconds cooldown between refresh attempts

  async register(data: RegisterRequest): Promise<AuthResponse> {
    const response = await apiClient.post<AuthResponse>('/auth/register', data);
    
    // Store tokens
    this.storeTokens(response.tokens);
    
    return response;
  }

  async login(data: LoginRequest): Promise<AuthResponse> {
    const response = await apiClient.post<AuthResponse>('/auth/login', data);
    
    // Store tokens
    this.storeTokens(response.tokens);
    
    return response;
  }

  async refreshToken(): Promise<AuthTokens> {
    // Prevent multiple simultaneous refresh attempts
    if (this.refreshPromise) {
      return this.refreshPromise;
    }

    // Check cooldown period
    const now = Date.now();
    if (now - this.lastRefreshAttempt < this.REFRESH_COOLDOWN) {
      throw new Error('Token refresh on cooldown');
    }

    const refreshToken = localStorage.getItem('refreshToken');
    
    if (!refreshToken) {
      throw new Error('No refresh token available');
    }

    this.lastRefreshAttempt = now;
    this.refreshPromise = this.performRefresh(refreshToken);

    try {
      const result = await this.refreshPromise;
      return result;
    } finally {
      this.refreshPromise = null;
    }
  }

  private async performRefresh(refreshToken: string): Promise<AuthTokens> {
    try {
      const response = await apiClient.post<{ tokens: AuthTokens }>('/auth/refresh', {
        refreshToken,
      });
      
      // Store new tokens
      this.storeTokens(response.tokens);
      
      return response.tokens;
    } catch (error) {
      // If refresh fails, clear tokens to prevent infinite loops
      this.clearTokens();
      throw error;
    }
  }

  async getProfile(): Promise<User> {
    const response = await apiClient.get<{ user: User }>('/auth/profile');
    
    return response.user;
  }

  async logout(): Promise<void> {
    try {
      await apiClient.post('/auth/logout');
    } catch (error) {
      // Continue with logout even if API call fails
      console.warn('Logout API call failed:', error);
    } finally {
      this.clearTokens();
    }
  }

  initiateGoogleAuth(): void {
    const googleAuthUrl = `${import.meta.env.VITE_API_URL || 'http://localhost:3001/api'}/auth/google`;
    window.location.href = googleAuthUrl;
  }

  handleGoogleCallback(params: URLSearchParams): AuthTokens | null {
    const accessToken = params.get('accessToken');
    const refreshToken = params.get('refreshToken');

    if (accessToken && refreshToken) {
      const tokens = { accessToken, refreshToken };
      this.storeTokens(tokens);
      return tokens;
    }

    return null;
  }

  private storeTokens(tokens: AuthTokens): void {
    localStorage.setItem('accessToken', tokens.accessToken);
    localStorage.setItem('refreshToken', tokens.refreshToken);
  }

  clearTokens(): void {
    localStorage.removeItem('accessToken');
    localStorage.removeItem('refreshToken');
  }

  getStoredTokens(): AuthTokens | null {
    const accessToken = localStorage.getItem('accessToken');
    const refreshToken = localStorage.getItem('refreshToken');

    if (accessToken && refreshToken) {
      return { accessToken, refreshToken };
    }

    return null;
  }

  isAuthenticated(): boolean {
    return !!this.getStoredTokens();
  }
}

export const authService = new AuthService();