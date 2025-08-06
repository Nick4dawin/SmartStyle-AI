import { Router } from 'express';
import { RecommendationController } from '../controllers/recommendationController.js';
import { authenticateToken } from '../middleware/auth.js';
import { body, query, param, validationResult } from 'express-validator';

const router = Router();
const recommendationController = new RecommendationController();

// Validation middleware
const handleValidationErrors = (req: any, res: any, next: any) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      error: 'Validation failed',
      details: errors.array(),
    });
  }
  next();
};

// Get outfit recommendations
router.get('/',
  authenticateToken,
  [
    query('occasion').optional().isString().trim(),
    query('location').optional().isString().trim(),
    query('season').optional().isIn(['spring', 'summer', 'fall', 'winter']),
    query('timeOfDay').optional().isIn(['morning', 'afternoon', 'evening', 'night']),
    query('limit').optional().isInt({ min: 1, max: 50 }),
    query('includeWeather').optional().isBoolean(),
  ],
  handleValidationErrors,
  recommendationController.getOutfitRecommendations.bind(recommendationController)
);

// Get specific recommendation by ID
router.get('/:recommendationId',
  authenticateToken,
  [
    param('recommendationId').isString().trim().notEmpty(),
  ],
  handleValidationErrors,
  recommendationController.getRecommendationById.bind(recommendationController)
);

// Record feedback for a recommendation
router.post('/:recommendationId/feedback',
  authenticateToken,
  [
    param('recommendationId').isString().trim().notEmpty(),
    body('rating').isInt({ min: 1, max: 5 }),
    body('feedback').isIn(['like', 'dislike', 'love', 'not_for_me']),
    body('reasons').optional().isArray(),
    body('worn').optional().isBoolean(),
    body('wornDate').optional().isISO8601(),
  ],
  handleValidationErrors,
  recommendationController.recordRecommendationFeedback.bind(recommendationController)
);

// Get user's recommendation history
router.get('/history/all',
  authenticateToken,
  [
    query('limit').optional().isInt({ min: 1, max: 100 }),
    query('offset').optional().isInt({ min: 0 }),
  ],
  handleValidationErrors,
  recommendationController.getUserRecommendationHistory.bind(recommendationController)
);

// Get user's recommendation statistics
router.get('/stats/user',
  authenticateToken,
  recommendationController.getRecommendationStats.bind(recommendationController)
);

// Get weather-based recommendations for multiple days
router.get('/weather/forecast',
  authenticateToken,
  [
    query('location').isString().trim().notEmpty(),
    query('days').optional().isInt({ min: 1, max: 7 }),
  ],
  handleValidationErrors,
  recommendationController.getWeatherBasedRecommendations.bind(recommendationController)
);

// Get recommendations for specific occasion
router.get('/occasion/:occasion',
  authenticateToken,
  [
    param('occasion').isString().trim().notEmpty(),
    query('location').optional().isString().trim(),
    query('limit').optional().isInt({ min: 1, max: 20 }),
  ],
  handleValidationErrors,
  recommendationController.getOccasionRecommendations.bind(recommendationController)
);

// Weather-related routes (can be used without authentication for general weather info)
router.get('/weather/current',
  [
    query('location').optional().isString().trim(),
    query('lat').optional().isFloat(),
    query('lon').optional().isFloat(),
  ],
  handleValidationErrors,
  recommendationController.getCurrentWeather.bind(recommendationController)
);

router.get('/weather/locations/search',
  [
    query('query').isString().trim().notEmpty(),
  ],
  handleValidationErrors,
  recommendationController.searchLocations.bind(recommendationController)
);

export default router;