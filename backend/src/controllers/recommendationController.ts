import { Request, Response } from 'express';
import { outfitRecommendationService, RecommendationContext } from '../services/outfitRecommendationService.js';
import { weatherService } from '../services/weatherService.js';
import { AuthenticatedRequest } from '../types/auth.js';
import { apiLogger } from '../middleware/logger.js';

export class RecommendationController {
  async getOutfitRecommendations(req: AuthenticatedRequest, res: Response): Promise<void> {
    const startTime = Date.now();
    const userId = req.user!.userId;
    
    try {
      const {
        occasion,
        location,
        season,
        timeOfDay,
        limit = 10,
        includeWeather = true,
      } = req.query;

      apiLogger.request('/recommendations', 'GET', userId, { occasion, location, season, timeOfDay, limit });

      // Build recommendation context
      const context: RecommendationContext = {
        occasion: occasion as string,
        season: season as string,
        timeOfDay: timeOfDay as 'morning' | 'afternoon' | 'evening' | 'night',
        location: location as string,
      };

      // Get weather data if location is provided and includeWeather is true
      if (includeWeather && location) {
        try {
          const weather = await weatherService.getCurrentWeather(location as string);
          context.weather = weather;
        } catch (error) {
          apiLogger.error('/recommendations/weather', 'GET', error as Error, userId, { location });
          // Continue without weather data
        }
      }

      // Generate recommendations
      const recommendations = await outfitRecommendationService.generateRecommendations(
        userId,
        context,
        parseInt(limit as string) || 10
      );

      apiLogger.response('/recommendations', 'GET', 200, Date.now() - startTime, userId);
      res.json({
        success: true,
        data: {
          recommendations,
          context,
          total: recommendations.length,
        },
      });

    } catch (error) {
      apiLogger.error('/recommendations', 'GET', error as Error, userId);
      res.status(500).json({
        success: false,
        error: 'Failed to generate outfit recommendations',
        message: error instanceof Error ? error.message : 'Unknown error',
      });
    }
  }

  async getRecommendationById(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { recommendationId } = req.params;
      const userId = req.user!.userId;

      const recommendations = await outfitRecommendationService.getUserRecommendations(userId);
      const recommendation = recommendations.find(r => r.id === recommendationId);

      if (!recommendation) {
        res.status(404).json({
          success: false,
          error: 'Recommendation not found',
        });
        return;
      }

      res.json({
        success: true,
        data: recommendation,
      });

    } catch (error) {
      console.error('Failed to get recommendation:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to get recommendation',
        message: error instanceof Error ? error.message : 'Unknown error',
      });
    }
  }

  async recordRecommendationFeedback(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { recommendationId } = req.params;
      const userId = req.user!.userId;
      const { rating, feedback, reasons, worn, wornDate } = req.body;

      // Validate input
      if (!rating || rating < 1 || rating > 5) {
        res.status(400).json({
          success: false,
          error: 'Rating must be between 1 and 5',
        });
        return;
      }

      if (!['like', 'dislike', 'love', 'not_for_me'].includes(feedback)) {
        res.status(400).json({
          success: false,
          error: 'Invalid feedback type',
        });
        return;
      }

      await outfitRecommendationService.recordFeedback(recommendationId, userId, {
        rating,
        feedback,
        reasons: reasons || [],
        worn: worn || false,
        wornDate: wornDate ? new Date(wornDate) : undefined,
      });

      res.json({
        success: true,
        message: 'Feedback recorded successfully',
      });

    } catch (error) {
      console.error('Failed to record feedback:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to record feedback',
        message: error instanceof Error ? error.message : 'Unknown error',
      });
    }
  }

  async getUserRecommendationHistory(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const userId = req.user!.userId;
      const { limit = 50, offset = 0 } = req.query;

      const recommendations = await outfitRecommendationService.getUserRecommendations(userId);
      
      const paginatedRecommendations = recommendations
        .slice(parseInt(offset as string), parseInt(offset as string) + parseInt(limit as string));

      res.json({
        success: true,
        data: {
          recommendations: paginatedRecommendations,
          total: recommendations.length,
          limit: parseInt(limit as string),
          offset: parseInt(offset as string),
        },
      });

    } catch (error) {
      console.error('Failed to get recommendation history:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to get recommendation history',
        message: error instanceof Error ? error.message : 'Unknown error',
      });
    }
  }

  async getRecommendationStats(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const userId = req.user!.userId;

      const stats = outfitRecommendationService.getUserFeedbackStats(userId);

      res.json({
        success: true,
        data: stats,
      });

    } catch (error) {
      console.error('Failed to get recommendation stats:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to get recommendation stats',
        message: error instanceof Error ? error.message : 'Unknown error',
      });
    }
  }

  async getWeatherBasedRecommendations(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const userId = req.user!.userId;
      const { location, days = 1 } = req.query;

      if (!location) {
        res.status(400).json({
          success: false,
          error: 'Location is required',
        });
        return;
      }

      // Get weather forecast
      const forecast = await weatherService.getWeatherForecast(
        location as string,
        parseInt(days as string)
      );

      // Generate recommendations for each day
      const dailyRecommendations = [];

      for (const dayWeather of forecast) {
        const context: RecommendationContext = {
          weather: dayWeather,
          location: location as string,
        };

        const recommendations = await outfitRecommendationService.generateRecommendations(
          userId,
          context,
          5 // Limit to 5 recommendations per day
        );

        dailyRecommendations.push({
          date: dayWeather.date,
          weather: dayWeather,
          recommendations,
        });
      }

      res.json({
        success: true,
        data: {
          location,
          dailyRecommendations,
          total: dailyRecommendations.length,
        },
      });

    } catch (error) {
      console.error('Failed to get weather-based recommendations:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to get weather-based recommendations',
        message: error instanceof Error ? error.message : 'Unknown error',
      });
    }
  }

  async getCurrentWeather(req: Request, res: Response): Promise<void> {
    try {
      const { location, lat, lon } = req.query;

      let weather;
      if (lat && lon) {
        weather = await weatherService.getWeatherByCoordinates(
          parseFloat(lat as string),
          parseFloat(lon as string)
        );
      } else if (location) {
        weather = await weatherService.getCurrentWeather(location as string);
      } else {
        res.status(400).json({
          success: false,
          error: 'Location or coordinates are required',
        });
        return;
      }

      // Get clothing recommendations based on weather
      const clothingRecommendations = weatherService.getWeatherRecommendation(weather);

      res.json({
        success: true,
        data: {
          weather,
          recommendations: clothingRecommendations,
        },
      });

    } catch (error) {
      console.error('Failed to get weather:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to get weather data',
        message: error instanceof Error ? error.message : 'Unknown error',
      });
    }
  }

  async searchLocations(req: Request, res: Response): Promise<void> {
    try {
      const { query } = req.query;

      if (!query) {
        res.status(400).json({
          success: false,
          error: 'Search query is required',
        });
        return;
      }

      const locations = await weatherService.searchLocations(query as string);

      res.json({
        success: true,
        data: locations,
      });

    } catch (error) {
      console.error('Failed to search locations:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to search locations',
        message: error instanceof Error ? error.message : 'Unknown error',
      });
    }
  }

  async getOccasionRecommendations(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const userId = req.user!.userId;
      const { occasion } = req.params;
      const { location, limit = 8 } = req.query;

      const context: RecommendationContext = {
        occasion,
      };

      // Add weather if location provided
      if (location) {
        try {
          const weather = await weatherService.getCurrentWeather(location as string);
          context.weather = weather;
          context.location = location as string;
        } catch (error) {
          console.warn('Failed to fetch weather for occasion recommendations:', error);
        }
      }

      const recommendations = await outfitRecommendationService.generateRecommendations(
        userId,
        context,
        parseInt(limit as string)
      );

      res.json({
        success: true,
        data: {
          occasion,
          recommendations,
          context,
        },
      });

    } catch (error) {
      console.error('Failed to get occasion recommendations:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to get occasion recommendations',
        message: error instanceof Error ? error.message : 'Unknown error',
      });
    }
  }
}