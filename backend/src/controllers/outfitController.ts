import { Request, Response } from 'express';
import { OutfitRepository } from '../repositories/OutfitRepository.js';
import { WardrobeRepository } from '../repositories/WardrobeRepository.js';
import { AuthenticatedRequest } from '../middleware/auth.js';
import crypto from 'crypto';

interface OutfitShareData {
  shareId: string;
  outfitId: string;
  createdAt: Date;
  expiresAt?: Date;
}

// In-memory store for outfit shares (in production, use Redis or database)
const outfitShares = new Map<string, OutfitShareData>();

class OutfitController {
  private outfitRepository: OutfitRepository;
  private wardrobeRepository: WardrobeRepository;

  constructor() {
    this.outfitRepository = new OutfitRepository();
    this.wardrobeRepository = new WardrobeRepository();
  }

  getOutfits = async (req: AuthenticatedRequest, res: Response) => {
    try {
      const userId = req.user!.id;
      const {
        page = 1,
        limit = 20,
        occasion,
        season,
        mood,
        aiGenerated,
        sortBy = 'createdAt',
        sortOrder = 'desc',
      } = req.query;

      const filters = {
        occasion: occasion as string,
        season: season as string,
        mood: mood as string,
        aiGenerated: aiGenerated === 'true' ? true : aiGenerated === 'false' ? false : undefined,
      };

      // Remove undefined values
      Object.keys(filters).forEach(key => {
        if (filters[key as keyof typeof filters] === undefined) {
          delete filters[key as keyof typeof filters];
        }
      });

      const pagination = {
        page: parseInt(page as string),
        limit: parseInt(limit as string),
        sort: { [sortBy as string]: sortOrder === 'desc' ? -1 : 1 },
      };

      const result = await this.outfitRepository.findByUserId(userId, filters, pagination);

      res.json({
        success: true,
        data: {
          items: result.items,
          pagination: result.pagination,
        },
      });
    } catch (error) {
      console.error('Error fetching outfits:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch outfits',
      });
    }
  };

  searchOutfits = async (req: AuthenticatedRequest, res: Response) => {
    try {
      const userId = req.user!.id;
      const { q: query, page = 1, limit = 20 } = req.query;

      if (!query || typeof query !== 'string') {
        return res.status(400).json({
          success: false,
          error: 'Search query is required',
        });
      }

      const pagination = {
        page: parseInt(page as string),
        limit: parseInt(limit as string),
      };

      const result = await this.outfitRepository.searchOutfits(userId, query, {}, pagination);

      res.json({
        success: true,
        data: {
          items: result.items,
          pagination: result.pagination,
        },
      });
    } catch (error) {
      console.error('Error searching outfits:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to search outfits',
      });
    }
  };

  getOutfit = async (req: AuthenticatedRequest, res: Response) => {
    try {
      const userId = req.user!.id;
      const { id } = req.params;

      const outfit = await this.outfitRepository.findById(id);

      if (!outfit) {
        return res.status(404).json({
          success: false,
          error: 'Outfit not found',
        });
      }

      // Check if outfit belongs to user
      if (outfit.userId.toString() !== userId) {
        return res.status(403).json({
          success: false,
          error: 'Access denied',
        });
      }

      res.json({
        success: true,
        data: outfit,
      });
    } catch (error) {
      console.error('Error fetching outfit:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch outfit',
      });
    }
  };

  createOutfit = async (req: AuthenticatedRequest, res: Response) => {
    try {
      const userId = req.user!.id;
      const { name, items, metadata } = req.body;

      // Verify all items belong to the user
      const clothingItems = await this.wardrobeRepository.findByIds(items);
      const userItems = clothingItems.filter(item => item.userId.toString() === userId);

      if (userItems.length !== items.length) {
        return res.status(400).json({
          success: false,
          error: 'Some clothing items do not belong to you or do not exist',
        });
      }

      const outfitData = {
        userId,
        name,
        items,
        metadata: metadata || {},
        aiGenerated: false,
        usage: {
          timesWorn: 0,
        },
      };

      const outfit = await this.outfitRepository.create(outfitData);

      res.status(201).json({
        success: true,
        data: outfit,
      });
    } catch (error) {
      console.error('Error creating outfit:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to create outfit',
      });
    }
  };

  updateOutfit = async (req: AuthenticatedRequest, res: Response) => {
    try {
      const userId = req.user!.id;
      const { id } = req.params;
      const updates = req.body;

      const outfit = await this.outfitRepository.findById(id);

      if (!outfit) {
        return res.status(404).json({
          success: false,
          error: 'Outfit not found',
        });
      }

      // Check if outfit belongs to user
      if (outfit.userId.toString() !== userId) {
        return res.status(403).json({
          success: false,
          error: 'Access denied',
        });
      }

      // If updating items, verify they belong to the user
      if (updates.items) {
        const clothingItems = await this.wardrobeRepository.findByIds(updates.items);
        const userItems = clothingItems.filter(item => item.userId.toString() === userId);

        if (userItems.length !== updates.items.length) {
          return res.status(400).json({
            success: false,
            error: 'Some clothing items do not belong to you or do not exist',
          });
        }
      }

      const updatedOutfit = await this.outfitRepository.updateById(id, updates);

      res.json({
        success: true,
        data: updatedOutfit,
      });
    } catch (error) {
      console.error('Error updating outfit:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to update outfit',
      });
    }
  };

  deleteOutfit = async (req: AuthenticatedRequest, res: Response) => {
    try {
      const userId = req.user!.id;
      const { id } = req.params;

      const outfit = await this.outfitRepository.findById(id);

      if (!outfit) {
        return res.status(404).json({
          success: false,
          error: 'Outfit not found',
        });
      }

      // Check if outfit belongs to user
      if (outfit.userId.toString() !== userId) {
        return res.status(403).json({
          success: false,
          error: 'Access denied',
        });
      }

      await this.outfitRepository.deleteById(id);

      res.json({
        success: true,
        message: 'Outfit deleted successfully',
      });
    } catch (error) {
      console.error('Error deleting outfit:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to delete outfit',
      });
    }
  };

  markAsWorn = async (req: AuthenticatedRequest, res: Response) => {
    try {
      const userId = req.user!.id;
      const { id } = req.params;
      const { date } = req.body;

      const outfit = await this.outfitRepository.findById(id);

      if (!outfit) {
        return res.status(404).json({
          success: false,
          error: 'Outfit not found',
        });
      }

      // Check if outfit belongs to user
      if (outfit.userId.toString() !== userId) {
        return res.status(403).json({
          success: false,
          error: 'Access denied',
        });
      }

      const updatedOutfit = await this.outfitRepository.updateById(id, {
        $inc: { 'usage.timesWorn': 1 },
        $set: { 'usage.lastWorn': new Date(date) },
      });

      res.json({
        success: true,
        data: updatedOutfit,
      });
    } catch (error) {
      console.error('Error marking outfit as worn:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to mark outfit as worn',
      });
    }
  };

  planOutfit = async (req: AuthenticatedRequest, res: Response) => {
    try {
      const userId = req.user!.id;
      const { id } = req.params;
      const { date } = req.body;

      const outfit = await this.outfitRepository.findById(id);

      if (!outfit) {
        return res.status(404).json({
          success: false,
          error: 'Outfit not found',
        });
      }

      // Check if outfit belongs to user
      if (outfit.userId.toString() !== userId) {
        return res.status(403).json({
          success: false,
          error: 'Access denied',
        });
      }

      const updatedOutfit = await this.outfitRepository.updateById(id, {
        $set: { 'usage.plannedFor': new Date(date) },
      });

      res.json({
        success: true,
        data: updatedOutfit,
      });
    } catch (error) {
      console.error('Error planning outfit:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to plan outfit',
      });
    }
  };

  duplicateOutfit = async (req: AuthenticatedRequest, res: Response) => {
    try {
      const userId = req.user!.id;
      const { id } = req.params;
      const { name } = req.body;

      const originalOutfit = await this.outfitRepository.findById(id);

      if (!originalOutfit) {
        return res.status(404).json({
          success: false,
          error: 'Outfit not found',
        });
      }

      // Check if outfit belongs to user
      if (originalOutfit.userId.toString() !== userId) {
        return res.status(403).json({
          success: false,
          error: 'Access denied',
        });
      }

      const duplicateData = {
        userId,
        name: name || `${originalOutfit.name} (Copy)`,
        items: originalOutfit.items,
        metadata: originalOutfit.metadata,
        aiGenerated: false, // Duplicated outfits are not AI generated
        usage: {
          timesWorn: 0,
        },
      };

      const duplicatedOutfit = await this.outfitRepository.create(duplicateData);

      res.status(201).json({
        success: true,
        data: duplicatedOutfit,
      });
    } catch (error) {
      console.error('Error duplicating outfit:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to duplicate outfit',
      });
    }
  };

  shareOutfit = async (req: AuthenticatedRequest, res: Response) => {
    try {
      const userId = req.user!.id;
      const { id } = req.params;

      const outfit = await this.outfitRepository.findById(id);

      if (!outfit) {
        return res.status(404).json({
          success: false,
          error: 'Outfit not found',
        });
      }

      // Check if outfit belongs to user
      if (outfit.userId.toString() !== userId) {
        return res.status(403).json({
          success: false,
          error: 'Access denied',
        });
      }

      // Generate unique share ID
      const shareId = crypto.randomBytes(16).toString('hex');
      const shareData: OutfitShareData = {
        shareId,
        outfitId: id,
        createdAt: new Date(),
        // Optional: Set expiration date (e.g., 30 days from now)
        // expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
      };

      outfitShares.set(shareId, shareData);

      const shareUrl = `${req.protocol}://${req.get('host')}/api/outfits/shared/${shareId}`;

      res.json({
        success: true,
        data: {
          shareUrl,
          shareId,
        },
      });
    } catch (error) {
      console.error('Error sharing outfit:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to share outfit',
      });
    }
  };

  getSharedOutfit = async (req: Request, res: Response) => {
    try {
      const { shareId } = req.params;

      const shareData = outfitShares.get(shareId);

      if (!shareData) {
        return res.status(404).json({
          success: false,
          error: 'Shared outfit not found or expired',
        });
      }

      // Check if share has expired
      if (shareData.expiresAt && shareData.expiresAt < new Date()) {
        outfitShares.delete(shareId);
        return res.status(404).json({
          success: false,
          error: 'Shared outfit has expired',
        });
      }

      const outfit = await this.outfitRepository.findById(shareData.outfitId);

      if (!outfit) {
        outfitShares.delete(shareId);
        return res.status(404).json({
          success: false,
          error: 'Outfit not found',
        });
      }

      // Return outfit without sensitive user information
      const publicOutfit = {
        _id: outfit._id,
        name: outfit.name,
        items: outfit.items,
        metadata: outfit.metadata,
        aiGenerated: outfit.aiGenerated,
        aiReasoning: outfit.aiReasoning,
        createdAt: outfit.createdAt,
      };

      res.json({
        success: true,
        data: publicOutfit,
      });
    } catch (error) {
      console.error('Error fetching shared outfit:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch shared outfit',
      });
    }
  };

  getOutfitsByDate = async (req: AuthenticatedRequest, res: Response) => {
    try {
      const userId = req.user!.id;
      const { date } = req.params;

      const targetDate = new Date(date);
      const outfits = await this.outfitRepository.findPlannedForDate(userId, targetDate);

      res.json({
        success: true,
        data: outfits,
      });
    } catch (error) {
      console.error('Error fetching outfits by date:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch outfits for date',
      });
    }
  };

  getCalendarView = async (req: AuthenticatedRequest, res: Response) => {
    try {
      const userId = req.user!.id;
      const { startDate, endDate } = req.query;

      if (!startDate || !endDate) {
        return res.status(400).json({
          success: false,
          error: 'Start date and end date are required',
        });
      }

      const start = new Date(startDate as string);
      const end = new Date(endDate as string);

      const calendarData = await this.outfitRepository.getCalendarView(userId, start, end);

      res.json({
        success: true,
        data: calendarData,
      });
    } catch (error) {
      console.error('Error fetching calendar view:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch calendar view',
      });
    }
  };

  getOutfitStats = async (req: AuthenticatedRequest, res: Response) => {
    try {
      const userId = req.user!.id;

      const stats = await this.outfitRepository.getOutfitStats(userId);
      const occasionDistribution = await this.outfitRepository.getOccasionDistribution(userId);
      const seasonDistribution = await this.outfitRepository.getSeasonDistribution(userId);

      res.json({
        success: true,
        data: {
          ...stats,
          occasionDistribution,
          seasonDistribution,
        },
      });
    } catch (error) {
      console.error('Error fetching outfit stats:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch outfit statistics',
      });
    }
  };
}

export const outfitController = new OutfitController();