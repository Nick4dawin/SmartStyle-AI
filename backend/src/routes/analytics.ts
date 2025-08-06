import { Router } from 'express';
import { AnalyticsController } from '../controllers/analyticsController.js';
import { authenticateToken } from '../middleware/auth.js';
import { param, validationResult } from 'express-validator';

const router = Router();
const analyticsController = new AnalyticsController();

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

// Get complete analytics dashboard data
router.get('/',
  authenticateToken,
  analyticsController.getUserAnalytics.bind(analyticsController)
);

// Get analytics summary (key metrics only)
router.get('/summary',
  authenticateToken,
  analyticsController.getAnalyticsSummary.bind(analyticsController)
);

// Get usage analytics (most/least worn items, underused items)
router.get('/usage',
  authenticateToken,
  analyticsController.getUsageAnalytics.bind(analyticsController)
);

// Get cost analytics (wardrobe value, cost per wear)
router.get('/cost',
  authenticateToken,
  analyticsController.getCostAnalytics.bind(analyticsController)
);

// Get wardrobe composition (breakdown by type, color, season, etc.)
router.get('/composition',
  authenticateToken,
  analyticsController.getWardrobeComposition.bind(analyticsController)
);

// Get style analytics (preferred colors, style profile)
router.get('/style',
  authenticateToken,
  analyticsController.getStyleAnalytics.bind(analyticsController)
);

// Get trend analytics (monthly usage, seasonal trends)
router.get('/trends',
  authenticateToken,
  analyticsController.getTrendAnalytics.bind(analyticsController)
);

// Get wardrobe insights and recommendations
router.get('/insights',
  authenticateToken,
  analyticsController.getWardrobeInsights.bind(analyticsController)
);

// Get usage history for a specific item
router.get('/items/:itemId/history',
  authenticateToken,
  [
    param('itemId').isMongoId().withMessage('Invalid item ID'),
  ],
  handleValidationErrors,
  analyticsController.getItemUsageHistory.bind(analyticsController)
);

// Get wardrobe gaps (missing essential items)
router.get('/gaps',
  authenticateToken,
  analyticsController.getWardrobeGaps.bind(analyticsController)
);

export default router;