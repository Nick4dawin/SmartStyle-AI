import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import express from 'express';
import { User } from '../models/User.js';
import { generateTokens } from '../utils/jwt.js';
import { authenticateToken, optionalAuth } from '../middleware/auth.js';
import { hashPassword } from '../utils/password.js';

// Create test app
const app = express();
app.use(express.json());

// Test routes
app.get('/protected', authenticateToken, (req, res) => {
  res.json({ success: true, user: req.user });
});

app.get('/optional', optionalAuth, (req, res) => {
  res.json({ success: true, user: req.user || null });
});

describe('Authentication Middleware', () => {
  let user: any;
  let tokens: any;

  beforeEach(async () => {
    user = await User.create({
      email: 'test@example.com',
      passwordHash: await hashPassword('TestPass123'),
      profile: {
        name: 'Test User',
        preferences: {},
      },
    });

    tokens = generateTokens(user._id.toString(), user.email);
  });

  describe('authenticateToken middleware', () => {
    it('should allow access with valid token', async () => {
      const response = await request(app)
        .get('/protected')
        .set('Authorization', `Bearer ${tokens.accessToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.user.userId).toBe(user._id.toString());
      expect(response.body.user.email).toBe(user.email);
    });

    it('should deny access without token', async () => {
      const response = await request(app)
        .get('/protected')
        .expect(401);

      expect(response.body.error).toBe('Access token required');
    });

    it('should deny access with invalid token', async () => {
      const response = await request(app)
        .get('/protected')
        .set('Authorization', 'Bearer invalid-token')
        .expect(401);

      expect(response.body.error).toBe('Invalid or expired token');
    });

    it('should deny access with malformed authorization header', async () => {
      const response = await request(app)
        .get('/protected')
        .set('Authorization', 'InvalidFormat token')
        .expect(401);

      expect(response.body.error).toBe('Access token required');
    });

    it('should deny access if user no longer exists', async () => {
      await User.findByIdAndDelete(user._id);

      const response = await request(app)
        .get('/protected')
        .set('Authorization', `Bearer ${tokens.accessToken}`)
        .expect(401);

      expect(response.body.error).toBe('User not found');
    });
  });

  describe('optionalAuth middleware', () => {
    it('should include user data with valid token', async () => {
      const response = await request(app)
        .get('/optional')
        .set('Authorization', `Bearer ${tokens.accessToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.user.userId).toBe(user._id.toString());
      expect(response.body.user.email).toBe(user.email);
    });

    it('should allow access without token', async () => {
      const response = await request(app)
        .get('/optional')
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.user).toBe(null);
    });

    it('should allow access with invalid token', async () => {
      const response = await request(app)
        .get('/optional')
        .set('Authorization', 'Bearer invalid-token')
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.user).toBe(null);
    });
  });
});