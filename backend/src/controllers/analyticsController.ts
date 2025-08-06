import { Response } from 'express';
import { analyticsService } from '../services/analyticsService.js';
import { AuthenticatedRequest } from '../types/auth.js';
import { apiLogger } from '../middleware/logger.js';

export class AnalyticsController {
  async getUserAnalytics(req: AuthenticatedRequest, res: Response): Promise<void> {
    const startTime = Date.now();
    const userId = req.user!.userId;
    
    try {
      apiLogger.request('/analytics', 'GET', userId);

      const analytics = await analyticsService.getUserAnalytics(userId);

      apiLogger.response('/analytics', 'GET', 200, Date.now() - startTime, userId);
      res.json({
        success: true,
        data: analytics,
      });

    } catch (error) {
      apiLogger.error('/analytics', 'GET', error as Error, userId);
      res.status(500).json({
        success: false,
        error: 'Failed to get analytics data',
        message: error instanceof Error ? error.message : 'Unknown error',
      });
    }
  }

  async getUsageAnalytics(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const userId = req.user!.userId;

      const analytics = await analyticsService.getUserAnalytics(userId);

      res.json({
        success: true,
        data: analytics.usage,
      });

    } catch (error) {
      console.error('Failed to get usage analytics:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to get usage analytics',
        message: error instanceof Error ? error.message : 'Unknown error',
      });
    }
  }

  async getCostAnalytics(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const userId = req.user!.userId;

      const analytics = await analyticsService.getUserAnalytics(userId);

      res.json({
        success: true,
        data: analytics.cost,
      });

    } catch (error) {
      console.error('Failed to get cost analytics:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to get cost analytics',
        message: error instanceof Error ? error.message : 'Unknown error',
      });
    }
  }

  async getWardrobeComposition(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const userId = req.user!.userId;

      const analytics = await analyticsService.getUserAnalytics(userId);

      res.json({
        success: true,
        data: analytics.composition,
      });

    } catch (error) {
      console.error('Failed to get wardrobe composition:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to get wardrobe composition',
        message: error instanceof Error ? error.message : 'Unknown error',
      });
    }
  }

  async getStyleAnalytics(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const userId = req.user!.userId;

      const analytics = await analyticsService.getUserAnalytics(userId);

      res.json({
        success: true,
        data: analytics.style,
      });

    } catch (error) {
      console.error('Failed to get style analytics:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to get style analytics',
        message: error instanceof Error ? error.message : 'Unknown error',
      });
    }
  }

  async getTrendAnalytics(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const userId = req.user!.userId;

      const analytics = await analyticsService.getUserAnalytics(userId);

      res.json({
        success: true,
        data: analytics.trends,
      });

    } catch (error) {
      console.error('Failed to get trend analytics:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to get trend analytics',
        message: error instanceof Error ? error.message : 'Unknown error',
      });
    }
  }

  async getWardrobeInsights(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const userId = req.user!.userId;

      const analytics = await analyticsService.getUserAnalytics(userId);

      res.json({
        success: true,
        data: analytics.insights,
      });

    } catch (error) {
      console.error('Failed to get wardrobe insights:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to get wardrobe insights',
        message: error instanceof Error ? error.message : 'Unknown error',
      });
    }
  }

  async getItemUsageHistory(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const userId = req.user!.userId;
      const { itemId } = req.params;

      if (!itemId) {
        res.status(400).json({
          success: false,
          error: 'Item ID is required',
        });
        return;
      }

      const history = await analyticsService.getItemUsageHistory(itemId, userId);

      res.json({
        success: true,
        data: history,
      });

    } catch (error) {
      console.error('Failed to get item usage history:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to get item usage history',
        message: error instanceof Error ? error.message : 'Unknown error',
      });
    }
  }

  async getWardrobeGaps(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const userId = req.user!.userId;

      const gaps = await analyticsService.getWardrobeGaps(userId);

      res.json({
        success: true,
        data: gaps,
      });

    } catch (error) {
      console.error('Failed to get wardrobe gaps:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to get wardrobe gaps',
        message: error instanceof Error ? error.message : 'Unknown error',
      });
    }
  }

  async getAnalyticsSummary(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const userId = req.user!.userId;

      const analytics = await analyticsService.getUserAnalytics(userId);

      // Create a summary with key metrics
      const summary = {
        totalItems: analytics.usage.totalItems,
        totalOutfits: analytics.usage.totalOutfits,
        wardrobeValue: analytics.cost.totalWardrobeValue,
        averageCostPerWear: analytics.cost.averageCostPerWear,
        utilizationScore: analytics.insights.score.utilization,
        overallScore: analytics.insights.score.overall,
        topRecommendation: analytics.insights.recommendations[0] || null,
        mostWornItem: analytics.usage.mostWornItems[0] || null,
        preferredColors: analytics.style.preferredColors.slice(0, 3),
        styleProfile: analytics.style.styleProfile,
      };

      res.json({
        success: true,
        data: summary,
      });

    } catch (error) {
      console.error('Failed to get analytics summary:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to get analytics summary',
        message: error instanceof Error ? error.message : 'Unknown error',
      });
    }
  }
}