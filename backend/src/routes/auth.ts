import { Router } from 'express';
import passport from '../config/passport.js';
import { AuthController } from '../controllers/authController.js';
import { authenticateToken } from '../middleware/auth.js';
import { validateRegister, validateLogin, handleValidationErrors } from '../middleware/validation.js';
import { authLimiter, tokenLimiter } from '../middleware/rateLimiter.js';

const router = Router();
const authController = new AuthController();

// Custom authentication routes with appropriate rate limiting
router.post('/register', 
  authLimiter,
  validateRegister, 
  handleValidationErrors, 
  authController.register.bind(authController)
);

router.post('/login', 
  authLimiter,
  validateLogin, 
  handleValidationErrors, 
  authController.login.bind(authController)
);

// Use more lenient rate limiting for token operations
router.post('/refresh', 
  tokenLimiter,
  authController.refreshToken.bind(authController)
);

router.post('/logout', 
  tokenLimiter,
  authController.logout.bind(authController)
);

// Google OAuth routes (only if configured)
const GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID;
const GOOGLE_CLIENT_SECRET = process.env.GOOGLE_CLIENT_SECRET;

if (GOOGLE_CLIENT_ID && GOOGLE_CLIENT_SECRET) {
  router.get('/google', 
    passport.authenticate('google', { 
      scope: ['profile', 'email'] 
    })
  );

  router.get('/google/callback',
    passport.authenticate('google', { 
      failureRedirect: `${process.env.FRONTEND_URL}/auth/error`,
      session: false 
    }),
    authController.googleCallback.bind(authController)
  );
} else {
  // Provide fallback routes that return an error
  router.get('/google', (req, res) => {
    res.status(501).json({ 
      error: 'Google OAuth not configured',
      message: 'Google authentication is not available. Please use email/password authentication.' 
    });
  });

  router.get('/google/callback', (req, res) => {
    res.redirect(`${process.env.FRONTEND_URL}/auth/error?message=oauth_not_configured`);
  });
}

// Protected routes
router.get('/profile', 
  authenticateToken, 
  authController.getProfile.bind(authController)
);

export default router;