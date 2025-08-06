import { Router } from 'express';
import { wardrobeController } from '../controllers/wardrobeController.js';
import { authenticateToken } from '../middleware/auth.js';
import { upload, uploadClothingImages, uploadSingle, handleUploadError } from '../middleware/upload.js';
import { body, query, param } from 'express-validator';
import { validateRequest } from '../middleware/validation.js';

const router = Router();

// Validation schemas
const uploadValidation = [
  body('name').optional().isString().trim().isLength({ min: 1, max: 100 }),
  body('type').optional().isString().trim().isIn([
    'shirt', 'pants', 'dress', 'jacket', 'shoes', 'accessories', 'other'
  ]),
  body('category').optional().isString().trim().isIn([
    'casual', 'formal', 'sports', 'sleepwear', 'underwear', 'outerwear'
  ]),
  body('attributes.color').optional().isString().trim(),
  body('attributes.material').optional().isString().trim(),
  body('attributes.brand').optional().isString().trim(),
  body('attributes.size').optional().isString().trim(),
  body('attributes.season').optional().isArray(),
  body('attributes.pattern').optional().isString().trim(),
  body('tags').optional().isArray(),
];

const updateValidation = [
  param('id').isMongoId().withMessage('Invalid item ID'),
  body('name').optional().isString().trim().isLength({ min: 1, max: 100 }),
  body('type').optional().isString().trim().isIn([
    'shirt', 'pants', 'dress', 'jacket', 'shoes', 'accessories', 'other'
  ]),
  body('category').optional().isString().trim().isIn([
    'casual', 'formal', 'sports', 'sleepwear', 'underwear', 'outerwear'
  ]),
  body('attributes').optional().isObject(),
  body('tags').optional().isArray(),
];

const searchValidation = [
  query('q').isString().trim().isLength({ min: 1, max: 100 }),
  query('page').optional().isInt({ min: 1 }),
  query('limit').optional().isInt({ min: 1, max: 50 }),
];

const paginationValidation = [
  query('page').optional().isInt({ min: 1 }),
  query('limit').optional().isInt({ min: 1, max: 50 }),
  query('category').optional().isString().trim(),
  query('type').optional().isString().trim(),
  query('color').optional().isString().trim(),
  query('season').optional().isString().trim(),
  query('tags').optional().isString().trim(),
];

// Routes

// GET /api/wardrobe/items - Get all clothing items with filtering and pagination
router.get(
  '/items',
  authenticateToken,
  paginationValidation,
  validateRequest,
  (req, res) => wardrobeController.getClothingItems(req, res)
);

// GET /api/wardrobe/items/search - Search clothing items
router.get(
  '/items/search',
  authenticateToken,
  searchValidation,
  validateRequest,
  (req, res) => wardrobeController.searchClothingItems(req, res)
);

// GET /api/wardrobe/items/:id - Get single clothing item
router.get(
  '/items/:id',
  authenticateToken,
  [param('id').isMongoId().withMessage('Invalid item ID')],
  validateRequest,
  (req, res) => wardrobeController.getClothingItem(req, res)
);

// POST /api/wardrobe/items - Upload new clothing item with images
router.post(
  '/items',
  authenticateToken,
  uploadClothingImages,
  handleUploadError,
  uploadValidation,
  validateRequest,
  (req, res) => wardrobeController.uploadClothingItem(req, res)
);

// PUT /api/wardrobe/items/:id - Update clothing item
router.put(
  '/items/:id',
  authenticateToken,
  updateValidation,
  validateRequest,
  (req, res) => wardrobeController.updateClothingItem(req, res)
);

// DELETE /api/wardrobe/items/:id - Delete clothing item
router.delete(
  '/items/:id',
  authenticateToken,
  [param('id').isMongoId().withMessage('Invalid item ID')],
  validateRequest,
  (req, res) => wardrobeController.deleteClothingItem(req, res)
);

// GET /api/wardrobe/upload-progress - Get upload progress for user
router.get(
  '/upload-progress',
  authenticateToken,
  (req, res) => wardrobeController.getUploadProgress(req, res)
);

// POST /api/wardrobe/items/:id/process-images - Process clothing item images with AI
router.post(
  '/items/:id/process-images',
  authenticateToken,
  uploadClothingImages,
  handleUploadError,
  [param('id').isMongoId().withMessage('Invalid item ID')],
  validateRequest,
  (req, res) => wardrobeController.processClothingImages(req, res)
);

// GET /api/wardrobe/processing-jobs/:jobId - Get processing job status
router.get(
  '/processing-jobs/:jobId',
  authenticateToken,
  (req, res) => wardrobeController.getProcessingJobStatus(req, res)
);

// GET /api/wardrobe/processing-jobs - Get all processing jobs for user
router.get(
  '/processing-jobs',
  authenticateToken,
  (req, res) => wardrobeController.getUserProcessingJobs(req, res)
);

// POST /api/wardrobe/items/:id/ai-suggestions - Generate AI suggestions for item
router.post(
  '/items/:id/ai-suggestions',
  authenticateToken,
  upload.single('image'),
  handleUploadError,
  [param('id').isMongoId().withMessage('Invalid item ID')],
  validateRequest,
  (req, res) => wardrobeController.generateAISuggestions(req, res)
);

// GET /api/wardrobe/ai-suggestions - Get AI suggestions for user
router.get(
  '/ai-suggestions',
  authenticateToken,
  (req, res) => wardrobeController.getAISuggestions(req, res)
);

// POST /api/wardrobe/ai-suggestions/:suggestionId/feedback - Process AI suggestion feedback
router.post(
  '/ai-suggestions/:suggestionId/feedback',
  authenticateToken,
  [
    body('action').isIn(['accept', 'reject', 'modify']).withMessage('Invalid action'),
    body('modifiedValue').optional(),
    body('feedback').optional().isString(),
  ],
  validateRequest,
  (req, res) => wardrobeController.processAISuggestionFeedback(req, res)
);

// POST /api/wardrobe/ai-suggestions/batch - Batch process AI suggestions
router.post(
  '/ai-suggestions/batch',
  authenticateToken,
  [
    body('suggestionIds').isArray().withMessage('suggestionIds must be an array'),
    body('action').isIn(['accept', 'reject']).withMessage('Invalid action'),
  ],
  validateRequest,
  (req, res) => wardrobeController.batchProcessAISuggestions(req, res)
);

// GET /api/wardrobe/ai-stats - Get AI accuracy stats
router.get(
  '/ai-stats',
  authenticateToken,
  (req, res) => wardrobeController.getAIAccuracyStats(req, res)
);

// POST /api/wardrobe/analyze - Analyze clothing item with AI
router.post(
  '/analyze',
  authenticateToken,
  upload.single('image'),
  handleUploadError,
  (req, res) => wardrobeController.analyzeClothingItem(req, res)
);

// POST /api/wardrobe/items/:id/generate-3d - Generate 3D model for item
router.post(
  '/items/:id/generate-3d',
  authenticateToken,
  uploadClothingImages,
  handleUploadError,
  [param('id').isMongoId().withMessage('Invalid item ID')],
  validateRequest,
  (req, res) => wardrobeController.generate3DModel(req, res)
);

// GET /api/wardrobe/3d-jobs/:jobId - Get 3D model generation job status
router.get(
  '/3d-jobs/:jobId',
  authenticateToken,
  (req, res) => wardrobeController.get3DModelJobStatus(req, res)
);

// GET /api/wardrobe/3d-jobs - Get all 3D model generation jobs for user
router.get(
  '/3d-jobs',
  authenticateToken,
  (req, res) => wardrobeController.getUser3DModelJobs(req, res)
);

// GET /api/wardrobe/3d-queue-status - Get 3D model generation queue status
router.get(
  '/3d-queue-status',
  authenticateToken,
  (req, res) => wardrobeController.get3DModelQueueStatus(req, res)
);

// PUT /api/wardrobe/items/:id/3d-model - Update clothing item with 3D model
router.put(
  '/items/:id/3d-model',
  authenticateToken,
  [
    param('id').isMongoId().withMessage('Invalid item ID'),
    body('jobId').isString().withMessage('Job ID is required'),
  ],
  validateRequest,
  (req, res) => wardrobeController.update3DModel(req, res)
);

export default router;