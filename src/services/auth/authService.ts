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
  async register(data: RegisterRequest): Promise<AuthResponse> {
    const response = await apiClient.post<ApiResponse<AuthResponse>>('/auth/register', data);
    
    if (!response.success || !response.data) {
      throw new Error(response.error || 'Registration failed');
    }

    // Store tokens
    this.storeTokens(response.data.tokens);
    
    return response.data;
  }

  async login(data: LoginRequest): Promise<AuthResponse> {
    const response = await apiClient.post<ApiResponse<AuthResponse>>('/auth/login', data);
    
    if (!response.success || !response.data) {
      throw new Error(response.error || 'Login failed');
    }

    // Store tokens
    this.storeTokens(response.data.tokens);
    
    return response.data;
  }

  async refreshToken(): Promise<AuthTokens> {
    const refreshToken = localStorage.getItem('refreshToken');
    
    if (!refreshToken) {
      throw new Error('No refresh token available');
    }

    const response = await apiClient.post<ApiResponse<{ tokens: AuthTokens }>>('/auth/refresh', {
      refreshToken,
    });
    
    if (!response.success || !response.data) {
      throw new Error(response.error || 'Token refresh failed');
    }

    // Store new tokens
    this.storeTokens(response.data.tokens);
    
    return response.data.tokens;
  }

  async getProfile(): Promise<User> {
    const response = await apiClient.get<ApiResponse<{ user: User }>>('/auth/profile');
    
    if (!response.success || !response.data) {
      throw new Error(response.error || 'Failed to get profile');
    }
    
    return response.data.user;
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

  private clearTokens(): void {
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