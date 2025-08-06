import { Request, Response } from 'express';
import { WardrobeRepository } from '../repositories/WardrobeRepository.js';
import { fileUploadService } from '../services/fileUploadService.js';
import { uploadProgressService } from '../services/uploadProgressService.js';
import { imageProcessingQueue } from '../services/imageProcessingQueue.js';
import { aiSuggestionService } from '../services/aiSuggestionService.js';
import { aiClothingDetectionService } from '../services/aiClothingDetectionService.js';
import { model3DGenerationService } from '../services/model3DGenerationService.js';
import { AuthenticatedRequest } from '../middleware/auth.js';

export class WardrobeController {
  private wardrobeRepository: WardrobeRepository;

  constructor() {
    this.wardrobeRepository = new WardrobeRepository();
  }

  // Get all clothing items for authenticated user
  async getClothingItems(req: AuthenticatedRequest, res: Response) {
    try {
      const userId = req.user!.id;
      const { page = 1, limit = 20, category, type, color, season, tags } = req.query;

      const filters: any = { userId };
      
      // Add filters if provided
      if (category) filters['category'] = category;
      if (type) filters['type'] = type;
      if (color) filters['attributes.color'] = new RegExp(color as string, 'i');
      if (season) filters['attributes.season'] = { $in: [season] };
      if (tags) {
        const tagArray = Array.isArray(tags) ? tags : [tags];
        filters['tags'] = { $in: tagArray };
      }

      const items = await this.wardrobeRepository.findWithPagination(
        filters,
        {
          page: Number(page),
          limit: Number(limit),
          sort: { createdAt: -1 }
        }
      );

      res.json({
        success: true,
        data: items,
      });
    } catch (error) {
      console.error('Get clothing items error:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch clothing items',
      });
    }
  }

  // Get single clothing item
  async getClothingItem(req: AuthenticatedRequest, res: Response) {
    try {
      const { id } = req.params;
      const userId = req.user!.id;

      const item = await this.wardrobeRepository.findById(id);
      
      if (!item) {
        return res.status(404).json({
          success: false,
          error: 'Clothing item not found',
        });
      }

      // Check if item belongs to user
      if (item.userId.toString() !== userId) {
        return res.status(403).json({
          success: false,
          error: 'Access denied',
        });
      }

      res.json({
        success: true,
        data: item,
      });
    } catch (error) {
      console.error('Get clothing item error:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch clothing item',
      });
    }
  }

  // Upload clothing item with images
  async uploadClothingItem(req: AuthenticatedRequest, res: Response) {
    try {
      const userId = req.user!.id;
      const files = req.files as { [fieldname: string]: Express.Multer.File[] };
      
      if (!files || (!files.front && !files.back)) {
        return res.status(400).json({
          success: false,
          error: 'At least one image (front or back) is required',
        });
      }

      // Validate files
      const allFiles = [...(files.front || []), ...(files.back || [])];
      for (const file of allFiles) {
        const validation = fileUploadService.validateImageFile(file);
        if (!validation.isValid) {
          return res.status(400).json({
            success: false,
            error: validation.error,
          });
        }
      }

      // Upload images
      const imageUrls: any = {};
      
      if (files.front && files.front[0]) {
        const frontResult = await fileUploadService.uploadClothingImage(
          files.front[0].buffer,
          files.front[0].originalname,
          'front',
          userId
        );
        imageUrls.front = frontResult.url;
      }

      if (files.back && files.back[0]) {
        const backResult = await fileUploadService.uploadClothingImage(
          files.back[0].buffer,
          files.back[0].originalname,
          'back',
          userId
        );
        imageUrls.back = backResult.url;
      }

      // Generate thumbnail from front image (or back if no front)
      const thumbnailSource = files.front?.[0] || files.back?.[0];
      if (thumbnailSource) {
        const thumbnailResult = await fileUploadService.uploadClothingImage(
          thumbnailSource.buffer,
          thumbnailSource.originalname,
          'thumbnail',
          userId
        );
        imageUrls.thumbnail = thumbnailResult.url;
      }

      // Get item data from request body
      const {
        name,
        type,
        category,
        attributes = {},
        tags = [],
      } = req.body;

      // Create clothing item
      const clothingItemData = {
        userId,
        name: name || 'Untitled Item',
        type: type || 'other',
        category: category || 'casual',
        attributes: {
          color: attributes.color || '',
          material: attributes.material || '',
          brand: attributes.brand || '',
          size: attributes.size || '',
          season: Array.isArray(attributes.season) ? attributes.season : [],
          pattern: attributes.pattern || '',
        },
        images: imageUrls,
        model3D: {
          url: '',
          format: '',
          fileSize: 0,
          generationStatus: 'pending',
        },
        tags: Array.isArray(tags) ? tags : [],
        usage: {
          timesWorn: 0,
          lastWorn: null,
          costPerWear: 0,
        },
        aiGenerated: {
          autoTags: [],
          confidence: 0,
        },
      };

      const newItem = await this.wardrobeRepository.create(clothingItemData);

      res.status(201).json({
        success: true,
        data: newItem,
        message: 'Clothing item uploaded successfully',
      });
    } catch (error) {
      console.error('Upload clothing item error:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to upload clothing item',
      });
    }
  }

  // Update clothing item
  async updateClothingItem(req: AuthenticatedRequest, res: Response) {
    try {
      const { id } = req.params;
      const userId = req.user!.id;

      // Check if item exists and belongs to user
      const existingItem = await this.wardrobeRepository.findById(id);
      if (!existingItem) {
        return res.status(404).json({
          success: false,
          error: 'Clothing item not found',
        });
      }

      if (existingItem.userId.toString() !== userId) {
        return res.status(403).json({
          success: false,
          error: 'Access denied',
        });
      }

      // Update item
      const updatedItem = await this.wardrobeRepository.update(id, req.body);

      res.json({
        success: true,
        data: updatedItem,
        message: 'Clothing item updated successfully',
      });
    } catch (error) {
      console.error('Update clothing item error:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to update clothing item',
      });
    }
  }

  // Delete clothing item
  async deleteClothingItem(req: AuthenticatedRequest, res: Response) {
    try {
      const { id } = req.params;
      const userId = req.user!.id;

      // Check if item exists and belongs to user
      const existingItem = await this.wardrobeRepository.findById(id);
      if (!existingItem) {
        return res.status(404).json({
          success: false,
          error: 'Clothing item not found',
        });
      }

      if (existingItem.userId.toString() !== userId) {
        return res.status(403).json({
          success: false,
          error: 'Access denied',
        });
      }

      // Delete associated files from storage
      try {
        if (existingItem.images.front) {
          const frontFileName = existingItem.images.front.split('/').pop();
          if (frontFileName) {
            await fileUploadService.deleteFile(`clothing-items/front/${frontFileName}`);
          }
        }
        if (existingItem.images.back) {
          const backFileName = existingItem.images.back.split('/').pop();
          if (backFileName) {
            await fileUploadService.deleteFile(`clothing-items/back/${backFileName}`);
          }
        }
        if (existingItem.images.thumbnail) {
          const thumbnailFileName = existingItem.images.thumbnail.split('/').pop();
          if (thumbnailFileName) {
            await fileUploadService.deleteFile(`clothing-items/thumbnail/${thumbnailFileName}`);
          }
        }
      } catch (fileError) {
        console.warn('Failed to delete some files from storage:', fileError);
        // Continue with database deletion even if file deletion fails
      }

      // Delete from database
      await this.wardrobeRepository.delete(id);

      res.json({
        success: true,
        message: 'Clothing item deleted successfully',
      });
    } catch (error) {
      console.error('Delete clothing item error:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to delete clothing item',
      });
    }
  }

  // Search clothing items
  async searchClothingItems(req: AuthenticatedRequest, res: Response) {
    try {
      const userId = req.user!.id;
      const { q, page = 1, limit = 20 } = req.query;

      if (!q || typeof q !== 'string') {
        return res.status(400).json({
          success: false,
          error: 'Search query is required',
        });
      }

      const searchRegex = new RegExp(q, 'i');
      const filters = {
        userId,
        $or: [
          { name: searchRegex },
          { type: searchRegex },
          { category: searchRegex },
          { 'attributes.color': searchRegex },
          { 'attributes.material': searchRegex },
          { 'attributes.brand': searchRegex },
          { tags: { $in: [searchRegex] } },
        ],
      };

      const items = await this.wardrobeRepository.findWithPagination(
        filters,
        {
          page: Number(page),
          limit: Number(limit),
          sort: { createdAt: -1 }
        }
      );

      res.json({
        success: true,
        data: items,
      });
    } catch (error) {
      console.error('Search clothing items error:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to search clothing items',
      });
    }
  }

  // Get upload progress for authenticated user
  async getUploadProgress(req: AuthenticatedRequest, res: Response) {
    try {
      const userId = req.user!.id;
      const userUploads = uploadProgressService.getUserUploads(userId);

      res.json({
        success: true,
        data: userUploads,
      });
    } catch (error) {
      console.error('Get upload progress error:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch upload progress',
      });
    }
  }

  // Process clothing item images with AI
  async processClothingImages(req: AuthenticatedRequest, res: Response) {
    try {
      const userId = req.user!.id;
      const { itemId } = req.params;
      const files = req.files as { [fieldname: string]: Express.Multer.File[] };
      
      if (!files || (!files.front && !files.back)) {
        return res.status(400).json({
          success: false,
          error: 'At least one image (front or back) is required',
        });
      }

      // Validate item exists and belongs to user
      const item = await this.wardrobeRepository.findById(itemId);
      if (!item) {
        return res.status(404).json({
          success: false,
          error: 'Clothing item not found',
        });
      }

      if (item.userId.toString() !== userId) {
        return res.status(403).json({
          success: false,
          error: 'Access denied',
        });
      }

      const jobIds: string[] = [];

      // Process front image
      if (files.front && files.front[0]) {
        const frontJobId = imageProcessingQueue.addJob({
          userId,
          itemId,
          imageBuffer: files.front[0].buffer,
          imageType: 'front',
          originalFileName: files.front[0].originalname,
          options: {
            removeBackground: req.body.removeBackground === 'true',
            enhance: req.body.enhance === 'true',
            enhancementOptions: req.body.enhancementOptions ? JSON.parse(req.body.enhancementOptions) : {},
          },
        });
        jobIds.push(frontJobId);
      }

      // Process back image
      if (files.back && files.back[0]) {
        const backJobId = imageProcessingQueue.addJob({
          userId,
          itemId,
          imageBuffer: files.back[0].buffer,
          imageType: 'back',
          originalFileName: files.back[0].originalname,
          options: {
            removeBackground: req.body.removeBackground === 'true',
            enhance: req.body.enhance === 'true',
            enhancementOptions: req.body.enhancementOptions ? JSON.parse(req.body.enhancementOptions) : {},
          },
        });
        jobIds.push(backJobId);
      }

      res.json({
        success: true,
        data: {
          jobIds,
          message: 'Image processing jobs queued successfully',
        },
      });
    } catch (error) {
      console.error('Process clothing images error:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to queue image processing',
      });
    }
  }

  // Get image processing job status
  async getProcessingJobStatus(req: AuthenticatedRequest, res: Response) {
    try {
      const userId = req.user!.id;
      const { jobId } = req.params;

      const job = imageProcessingQueue.getJob(jobId);
      
      if (!job) {
        return res.status(404).json({
          success: false,
          error: 'Processing job not found',
        });
      }

      if (job.userId !== userId) {
        return res.status(403).json({
          success: false,
          error: 'Access denied',
        });
      }

      res.json({
        success: true,
        data: {
          id: job.id,
          status: job.status,
          progress: job.progress,
          result: job.result,
          error: job.error,
          createdAt: job.createdAt,
          startedAt: job.startedAt,
          completedAt: job.completedAt,
        },
      });
    } catch (error) {
      console.error('Get processing job status error:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch job status',
      });
    }
  }

  // Get all processing jobs for user
  async getUserProcessingJobs(req: AuthenticatedRequest, res: Response) {
    try {
      const userId = req.user!.id;
      const jobs = imageProcessingQueue.getUserJobs(userId);

      const jobsData = jobs.map(job => ({
        id: job.id,
        itemId: job.itemId,
        imageType: job.imageType,
        status: job.status,
        progress: job.progress,
        result: job.result,
        error: job.error,
        createdAt: job.createdAt,
        startedAt: job.startedAt,
        completedAt: job.completedAt,
      }));

      res.json({
        success: true,
        data: jobsData,
      });
    } catch (error) {
      console.error('Get user processing jobs error:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch processing jobs',
      });
    }
  }

  // Generate AI suggestions for clothing item
  async generateAISuggestions(req: AuthenticatedRequest, res: Response) {
    try {
      const userId = req.user!.id;
      const { itemId } = req.params;
      const files = req.files as { [fieldname: string]: Express.Multer.File[] };

      if (!files || !files.image || !files.image[0]) {
        return res.status(400).json({
          success: false,
          error: 'Image is required for AI analysis',
        });
      }

      const suggestions = await aiSuggestionService.generateSuggestionsForItem(
        itemId,
        userId,
        files.image[0].buffer
      );

      res.json({
        success: true,
        data: suggestions,
        message: `Generated ${suggestions.length} AI suggestions`,
      });
    } catch (error) {
      console.error('Generate AI suggestions error:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to generate AI suggestions',
      });
    }
  }

  // Get AI suggestions for user
  async getAISuggestions(req: AuthenticatedRequest, res: Response) {
    try {
      const userId = req.user!.id;
      const { status, itemId } = req.query;

      let suggestions;
      if (itemId) {
        suggestions = await aiSuggestionService.getItemSuggestions(
          itemId as string,
          userId
        );
      } else {
        suggestions = await aiSuggestionService.getUserSuggestions(
          userId,
          status as string
        );
      }

      res.json({
        success: true,
        data: suggestions,
      });
    } catch (error) {
      console.error('Get AI suggestions error:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch AI suggestions',
      });
    }
  }

  // Process AI suggestion feedback
  async processAISuggestionFeedback(req: AuthenticatedRequest, res: Response) {
    try {
      const userId = req.user!.id;
      const { suggestionId } = req.params;
      const { action, modifiedValue, feedback } = req.body;

      if (!['accept', 'reject', 'modify'].includes(action)) {
        return res.status(400).json({
          success: false,
          error: 'Invalid action. Must be accept, reject, or modify',
        });
      }

      await aiSuggestionService.processFeedback(suggestionId, userId, {
        action,
        modifiedValue,
        feedback,
      });

      res.json({
        success: true,
        message: `Suggestion ${action}ed successfully`,
      });
    } catch (error) {
      console.error('Process AI suggestion feedback error:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to process suggestion feedback',
      });
    }
  }

  // Batch process AI suggestions
  async batchProcessAISuggestions(req: AuthenticatedRequest, res: Response) {
    try {
      const userId = req.user!.id;
      const { suggestionIds, action } = req.body;

      if (!Array.isArray(suggestionIds) || suggestionIds.length === 0) {
        return res.status(400).json({
          success: false,
          error: 'suggestionIds must be a non-empty array',
        });
      }

      if (!['accept', 'reject'].includes(action)) {
        return res.status(400).json({
          success: false,
          error: 'Invalid action. Must be accept or reject',
        });
      }

      const result = await aiSuggestionService.batchProcessSuggestions(
        suggestionIds,
        userId,
        action
      );

      res.json({
        success: true,
        data: result,
        message: `Processed ${result.processed} suggestions, ${result.failed} failed`,
      });
    } catch (error) {
      console.error('Batch process AI suggestions error:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to batch process suggestions',
      });
    }
  }

  // Get AI accuracy stats for user
  async getAIAccuracyStats(req: AuthenticatedRequest, res: Response) {
    try {
      const userId = req.user!.id;
      const stats = aiSuggestionService.getAIAccuracyStats(userId);

      res.json({
        success: true,
        data: stats,
      });
    } catch (error) {
      console.error('Get AI accuracy stats error:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch AI accuracy stats',
      });
    }
  }

  // Analyze clothing item with AI (direct analysis without suggestions)
  async analyzeClothingItem(req: AuthenticatedRequest, res: Response) {
    try {
      const userId = req.user!.id;
      const files = req.files as { [fieldname: string]: Express.Multer.File[] };

      if (!files || !files.image || !files.image[0]) {
        return res.status(400).json({
          success: false,
          error: 'Image is required for AI analysis',
        });
      }

      const options = {
        detailLevel: req.body.detailLevel || 'detailed',
        includeRecommendations: req.body.includeRecommendations !== 'false',
        focusAreas: req.body.focusAreas ? JSON.parse(req.body.focusAreas) : undefined,
      };

      const analysis = await aiClothingDetectionService.detectClothingAttributes(
        files.image[0].buffer,
        options
      );

      res.json({
        success: true,
        data: analysis,
      });
    } catch (error) {
      console.error('Analyze clothing item error:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to analyze clothing item',
      });
    }
  }

  // Generate 3D model for clothing item
  async generate3DModel(req: AuthenticatedRequest, res: Response) {
    try {
      const userId = req.user!.id;
      const { itemId } = req.params;
      const files = req.files as { [fieldname: string]: Express.Multer.File[] };

      if (!files || !files.front || !files.front[0]) {
        return res.status(400).json({
          success: false,
          error: 'Front image is required for 3D model generation',
        });
      }

      // Validate item exists and belongs to user
      const item = await this.wardrobeRepository.findById(itemId);
      if (!item) {
        return res.status(404).json({
          success: false,
          error: 'Clothing item not found',
        });
      }

      if (item.userId.toString() !== userId) {
        return res.status(403).json({
          success: false,
          error: 'Access denied',
        });
      }

      const options = {
        quality: req.body.quality || 'medium',
        format: req.body.format || 'gltf',
        optimization: req.body.optimization || 'mobile',
        textureResolution: parseInt(req.body.textureResolution) || 1024,
      };

      const jobId = await model3DGenerationService.generateModel3D(
        files.front[0].buffer,
        files.back?.[0]?.buffer || null,
        userId,
        itemId,
        options
      );

      res.json({
        success: true,
        data: {
          jobId,
          message: '3D model generation started',
        },
      });
    } catch (error) {
      console.error('Generate 3D model error:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to start 3D model generation',
      });
    }
  }

  // Get 3D model generation job status
  async get3DModelJobStatus(req: AuthenticatedRequest, res: Response) {
    try {
      const userId = req.user!.id;
      const { jobId } = req.params;

      const job = await model3DGenerationService.getJob(jobId);
      
      if (!job) {
        return res.status(404).json({
          success: false,
          error: '3D model generation job not found',
        });
      }

      if (job.userId !== userId) {
        return res.status(403).json({
          success: false,
          error: 'Access denied',
        });
      }

      res.json({
        success: true,
        data: {
          id: job.id,
          itemId: job.itemId,
          status: job.status,
          progress: job.progress,
          result: job.result,
          error: job.error,
          createdAt: job.createdAt,
          startedAt: job.startedAt,
          completedAt: job.completedAt,
        },
      });
    } catch (error) {
      console.error('Get 3D model job status error:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch 3D model job status',
      });
    }
  }

  // Get all 3D model generation jobs for user
  async getUser3DModelJobs(req: AuthenticatedRequest, res: Response) {
    try {
      const userId = req.user!.id;
      const jobs = await model3DGenerationService.getUserJobs(userId);

      const jobsData = jobs.map(job => ({
        id: job.id,
        itemId: job.itemId,
        status: job.status,
        progress: job.progress,
        result: job.result,
        error: job.error,
        createdAt: job.createdAt,
        startedAt: job.startedAt,
        completedAt: job.completedAt,
      }));

      res.json({
        success: true,
        data: jobsData,
      });
    } catch (error) {
      console.error('Get user 3D model jobs error:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch 3D model jobs',
      });
    }
  }

  // Get 3D model generation queue status
  async get3DModelQueueStatus(req: AuthenticatedRequest, res: Response) {
    try {
      const status = model3DGenerationService.getQueueStatus();

      res.json({
        success: true,
        data: status,
      });
    } catch (error) {
      console.error('Get 3D model queue status error:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch queue status',
      });
    }
  }

  // Update clothing item with 3D model
  async update3DModel(req: AuthenticatedRequest, res: Response) {
    try {
      const userId = req.user!.id;
      const { itemId } = req.params;
      const { jobId } = req.body;

      // Validate item exists and belongs to user
      const item = await this.wardrobeRepository.findById(itemId);
      if (!item) {
        return res.status(404).json({
          success: false,
          error: 'Clothing item not found',
        });
      }

      if (item.userId.toString() !== userId) {
        return res.status(403).json({
          success: false,
          error: 'Access denied',
        });
      }

      // Get job result
      const job = await model3DGenerationService.getJob(jobId);
      if (!job || job.userId !== userId) {
        return res.status(404).json({
          success: false,
          error: '3D model generation job not found',
        });
      }

      if (job.status !== 'completed' || !job.result?.success) {
        return res.status(400).json({
          success: false,
          error: '3D model generation not completed successfully',
        });
      }

      // Update item with 3D model info
      const updatedItem = await this.wardrobeRepository.update(itemId, {
        model3D: {
          url: job.result.modelUrl!,
          format: job.result.modelFormat,
          fileSize: job.result.fileSize,
          generationStatus: 'completed',
        },
      });

      res.json({
        success: true,
        data: updatedItem,
        message: '3D model updated successfully',
      });
    } catch (error) {
      console.error('Update 3D model error:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to update 3D model',
      });
    }
  }
}

export const wardrobeController = new WardrobeController();