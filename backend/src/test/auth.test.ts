import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import express, { Router } from 'express';
import { User } from '../models/User.js';
import { AuthService } from '../services/authService.js';
import { AuthController } from '../controllers/authController.js';
import { hashPassword } from '../utils/password.js';
import { generateTokens } from '../utils/jwt.js';
import { validateRegister, validateLogin, handleValidationErrors } from '../middleware/validation.js';

// Create test app without rate limiting
const app = express();
app.use(express.json());

// Create auth routes without rate limiting for testing
const testAuthRoutes = Router();
const authController = new AuthController();

testAuthRoutes.post('/register', 
  validateRegister, 
  handleValidationErrors, 
  authController.register.bind(authController)
);

testAuthRoutes.post('/login', 
  validateLogin, 
  handleValidationErrors, 
  authController.login.bind(authController)
);

testAuthRoutes.post('/refresh', authController.refreshToken.bind(authController));

app.use('/api/auth', testAuthRoutes);

const authService = new AuthService();

describe('Authentication System', () => {
  describe('AuthService', () => {
    describe('register', () => {
      it('should register a new user successfully', async () => {
        const userData = {
          email: 'test@example.com',
          password: 'TestPass123',
          name: 'Test User',
        };

        const result = await authService.register(userData);

        expect(result.user.email).toBe(userData.email);
        expect(result.user.profile.name).toBe(userData.name);
        expect(result.tokens.accessToken).toBeDefined();
        expect(result.tokens.refreshToken).toBeDefined();
        expect(result.user).not.toHaveProperty('passwordHash');
      });

      it('should throw error if user already exists', async () => {
        const userData = {
          email: 'test@example.com',
          password: 'TestPass123',
          name: 'Test User',
        };

        await authService.register(userData);

        await expect(authService.register(userData))
          .rejects.toThrow('User already exists with this email');
      });
    });

    describe('login', () => {
      beforeEach(async () => {
        const passwordHash = await hashPassword('TestPass123');
        await User.create({
          email: 'test@example.com',
          passwordHash,
          profile: {
            name: 'Test User',
            preferences: {},
          },
        });
      });

      it('should login user with correct credentials', async () => {
        const loginData = {
          email: 'test@example.com',
          password: 'TestPass123',
        };

        const result = await authService.login(loginData);

        expect(result.user.email).toBe(loginData.email);
        expect(result.tokens.accessToken).toBeDefined();
        expect(result.tokens.refreshToken).toBeDefined();
      });

      it('should throw error with incorrect password', async () => {
        const loginData = {
          email: 'test@example.com',
          password: 'WrongPassword',
        };

        await expect(authService.login(loginData))
          .rejects.toThrow('Invalid email or password');
      });

      it('should throw error with non-existent email', async () => {
        const loginData = {
          email: 'nonexistent@example.com',
          password: 'TestPass123',
        };

        await expect(authService.login(loginData))
          .rejects.toThrow('Invalid email or password');
      });
    });

    describe('refreshTokens', () => {
      it('should refresh tokens with valid refresh token', async () => {
        const user = await User.create({
          email: 'test@example.com',
          passwordHash: await hashPassword('TestPass123'),
          profile: {
            name: 'Test User',
            preferences: {},
          },
        });

        const tokens = generateTokens(user._id.toString(), user.email);
        
        // Wait a bit to ensure different timestamps
        await new Promise(resolve => setTimeout(resolve, 1000));
        
        const newTokens = await authService.refreshTokens(tokens.refreshToken);

        expect(newTokens.accessToken).toBeDefined();
        expect(newTokens.refreshToken).toBeDefined();
        expect(newTokens.accessToken).not.toBe(tokens.accessToken);
      });

      it('should throw error with invalid refresh token', async () => {
        await expect(authService.refreshTokens('invalid-token'))
          .rejects.toThrow('Invalid refresh token');
      });
    });
  });

  describe('Auth Routes', () => {
    describe('POST /api/auth/register', () => {
      it('should register user with valid data', async () => {
        const userData = {
          email: 'test@example.com',
          password: 'TestPass123',
          name: 'Test User',
        };

        const response = await request(app)
          .post('/api/auth/register')
          .send(userData)
          .expect(201);

        expect(response.body.success).toBe(true);
        expect(response.body.data.user.email).toBe(userData.email);
        expect(response.body.data.tokens).toBeDefined();
      });

      it('should return validation error for invalid email', async () => {
        const userData = {
          email: 'invalid-email',
          password: 'TestPass123',
          name: 'Test User',
        };

        const response = await request(app)
          .post('/api/auth/register')
          .send(userData)
          .expect(400);

        expect(response.body.error).toBe('Validation failed');
        expect(response.body.details).toBeDefined();
        expect(response.body.details[0].field).toBe('email');
      });

      it('should return validation error for weak password', async () => {
        const userData = {
          email: 'test@example.com',
          password: 'weak',
          name: 'Test User',
        };

        const response = await request(app)
          .post('/api/auth/register')
          .send(userData)
          .expect(400);

        expect(response.body.error).toBe('Validation failed');
        expect(response.body.details).toBeDefined();
        expect(response.body.details[0].field).toBe('password');
      });
    });

    describe('POST /api/auth/login', () => {
      beforeEach(async () => {
        const passwordHash = await hashPassword('TestPass123');
        await User.create({
          email: 'test@example.com',
          passwordHash,
          profile: {
            name: 'Test User',
            preferences: {},
          },
        });
      });

      it('should login user with valid credentials', async () => {
        const loginData = {
          email: 'test@example.com',
          password: 'TestPass123',
        };

        const response = await request(app)
          .post('/api/auth/login')
          .send(loginData)
          .expect(200);

        expect(response.body.success).toBe(true);
        expect(response.body.data.user.email).toBe(loginData.email);
        expect(response.body.data.tokens).toBeDefined();
      });

      it('should return error for invalid credentials', async () => {
        const loginData = {
          email: 'test@example.com',
          password: 'WrongPassword',
        };

        const response = await request(app)
          .post('/api/auth/login')
          .send(loginData)
          .expect(401);

        expect(response.body.success).toBe(false);
        expect(response.body.error).toBe('Invalid email or password');
      });
    });

    describe('POST /api/auth/refresh', () => {
      it('should refresh tokens with valid refresh token', async () => {
        const user = await User.create({
          email: 'test@example.com',
          passwordHash: await hashPassword('TestPass123'),
          profile: {
            name: 'Test User',
            preferences: {},
          },
        });

        const tokens = generateTokens(user._id.toString(), user.email);

        const response = await request(app)
          .post('/api/auth/refresh')
          .send({ refreshToken: tokens.refreshToken })
          .expect(200);

        expect(response.body.success).toBe(true);
        expect(response.body.data.tokens).toBeDefined();
      });

      it('should return error for invalid refresh token', async () => {
        const response = await request(app)
          .post('/api/auth/refresh')
          .send({ refreshToken: 'invalid-token' })
          .expect(401);

        expect(response.body.success).toBe(false);
        expect(response.body.error).toBe('Invalid refresh token');
      });
    });
  });
});