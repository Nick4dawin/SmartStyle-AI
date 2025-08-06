import { Router } from 'express';
import { authenticateToken } from '../middleware/auth.js';
import { validateRequest } from '../middleware/validation.js';
import { outfitController } from '../controllers/outfitController.js';
import { body, param, query } from 'express-validator';

const router = Router();

// Apply authentication middleware to all routes
router.use(authenticateToken);

// Validation schemas
const createOutfitValidation = [
  body('name')
    .trim()
    .isLength({ min: 1, max: 100 })
    .withMessage('Name must be between 1 and 100 characters'),
  body('items')
    .isArray({ min: 1 })
    .withMessage('At least one clothing item is required'),
  body('items.*')
    .isMongoId()
    .withMessage('Invalid clothing item ID'),
  body('metadata.occasion')
    .optional()
    .isIn(['work', 'casual', 'formal', 'party', 'date', 'workout', 'travel', 'meeting', 'interview', 'wedding', 'vacation', 'home', 'shopping'])
    .withMessage('Invalid occasion'),
  body('metadata.season')
    .optional()
    .isIn(['spring', 'summer', 'fall', 'winter', 'all-season'])
    .withMessage('Invalid season'),
  body('metadata.mood')
    .optional()
    .isIn(['confident', 'comfortable', 'elegant', 'playful', 'professional', 'relaxed', 'bold'])
    .withMessage('Invalid mood'),
];

const updateOutfitValidation = [
  param('id').isMongoId().withMessage('Invalid outfit ID'),
  body('name')
    .optional()
    .trim()
    .isLength({ min: 1, max: 100 })
    .withMessage('Name must be between 1 and 100 characters'),
  body('items')
    .optional()
    .isArray({ min: 1 })
    .withMessage('At least one clothing item is required'),
  body('items.*')
    .optional()
    .isMongoId()
    .withMessage('Invalid clothing item ID'),
];

const outfitIdValidation = [
  param('id').isMongoId().withMessage('Invalid outfit ID'),
];

const dateValidation = [
  body('date').isISO8601().withMessage('Invalid date format'),
];

const calendarValidation = [
  param('date').isISO8601().withMessage('Invalid date format'),
];

// Routes

// GET /api/outfits - Get user's outfits with filtering and pagination
router.get('/', outfitController.getOutfits);

// GET /api/outfits/search - Search outfits
router.get('/search', outfitController.searchOutfits);

// GET /api/outfits/stats - Get outfit statistics
router.get('/stats', outfitController.getOutfitStats);

// GET /api/outfits/calendar/:date - Get outfits planned for a specific date
router.get('/calendar/:date', calendarValidation, validateRequest, outfitController.getOutfitsByDate);

// GET /api/outfits/calendar - Get calendar view for date range
router.get('/calendar', outfitController.getCalendarView);

// GET /api/outfits/shared/:shareId - Get shared outfit (public route)
router.get('/shared/:shareId', outfitController.getSharedOutfit);

// GET /api/outfits/:id - Get specific outfit
router.get('/:id', outfitIdValidation, validateRequest, outfitController.getOutfit);

// POST /api/outfits - Create new outfit
router.post('/', createOutfitValidation, validateRequest, outfitController.createOutfit);

// POST /api/outfits/:id/worn - Mark outfit as worn
router.post('/:id/worn', outfitIdValidation, dateValidation, validateRequest, outfitController.markAsWorn);

// POST /api/outfits/:id/plan - Plan outfit for a date
router.post('/:id/plan', outfitIdValidation, dateValidation, validateRequest, outfitController.planOutfit);

// POST /api/outfits/:id/duplicate - Duplicate outfit
router.post('/:id/duplicate', outfitIdValidation, validateRequest, outfitController.duplicateOutfit);

// POST /api/outfits/:id/share - Share outfit
router.post('/:id/share', outfitIdValidation, validateRequest, outfitController.shareOutfit);

// PUT /api/outfits/:id - Update outfit
router.put('/:id', updateOutfitValidation, validateRequest, outfitController.updateOutfit);

// DELETE /api/outfits/:id - Delete outfit
router.delete('/:id', outfitIdValidation, validateRequest, outfitController.deleteOutfit);

export default router;