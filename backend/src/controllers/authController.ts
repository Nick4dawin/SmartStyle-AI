import { Request, Response } from 'express';
import { AuthService } from '../services/authService.js';
import { AuthenticatedRequest } from '../middleware/auth.js';
import { LoginRequest, RegisterRequest } from '../types/auth.js';

const authService = new AuthService();

export class AuthController {
  async register(req: Request, res: Response): Promise<void> {
    try {
      const data: RegisterRequest = req.body;
      const result = await authService.register(data);
      
      res.status(201).json({
        success: true,
        message: 'User registered successfully',
        data: result,
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Registration failed';
      res.status(400).json({
        success: false,
        error: message,
      });
    }
  }

  async login(req: Request, res: Response): Promise<void> {
    try {
      const data: LoginRequest = req.body;
      const result = await authService.login(data);
      
      res.json({
        success: true,
        message: 'Login successful',
        data: result,
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Login failed';
      res.status(401).json({
        success: false,
        error: message,
      });
    }
  }

  async refreshToken(req: Request, res: Response): Promise<void> {
    try {
      const { refreshToken } = req.body;
      
      if (!refreshToken) {
        res.status(400).json({
          success: false,
          error: 'Refresh token is required',
        });
        return;
      }

      const tokens = await authService.refreshTokens(refreshToken);
      
      res.json({
        success: true,
        message: 'Tokens refreshed successfully',
        data: { tokens },
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Token refresh failed';
      res.status(401).json({
        success: false,
        error: message,
      });
    }
  }

  async googleCallback(req: Request, res: Response): Promise<void> {
    try {
      if (!req.user) {
        res.redirect(`${process.env.FRONTEND_URL}/auth/error?message=Authentication failed`);
        return;
      }

      const result = await authService.googleAuth(req.user as any);
      
      // Redirect to frontend with tokens
      const params = new URLSearchParams({
        accessToken: result.tokens.accessToken,
        refreshToken: result.tokens.refreshToken,
      });
      
      res.redirect(`${process.env.FRONTEND_URL}/auth/callback?${params.toString()}`);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Google authentication failed';
      res.redirect(`${process.env.FRONTEND_URL}/auth/error?message=${encodeURIComponent(message)}`);
    }
  }

  async getProfile(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      if (!req.user) {
        res.status(401).json({
          success: false,
          error: 'User not authenticated',
        });
        return;
      }

      const user = await authService.getProfile(req.user.userId);
      
      if (!user) {
        res.status(404).json({
          success: false,
          error: 'User not found',
        });
        return;
      }

      res.json({
        success: true,
        data: { user: user.toJSON() },
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to get profile';
      res.status(500).json({
        success: false,
        error: message,
      });
    }
  }

  async logout(req: Request, res: Response): Promise<void> {
    // For JWT-based auth, logout is handled client-side by removing tokens
    // In a production app, you might want to maintain a blacklist of tokens
    res.json({
      success: true,
      message: 'Logged out successfully',
    });
  }
}