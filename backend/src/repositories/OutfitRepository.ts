import { FilterQuery } from 'mongoose';
import { BaseRepository, PaginationOptions } from './BaseRepository.js';
import { Outfit, OutfitDocument } from '../models/Outfit.js';

export interface OutfitFilters {
  occasion?: string;
  season?: string;
  mood?: string;
  aiGenerated?: boolean;
  search?: string;
  dateRange?: {
    start: Date;
    end: Date;
  };
}

export interface OutfitStats {
  totalOutfits: number;
  totalWorn: number;
  averageWears: number;
  mostWornOutfit: OutfitDocument | null;
  recentOutfits: OutfitDocument[];
  aiGeneratedCount: number;
  manualCount: number;
}

export class OutfitRepository extends BaseRepository<OutfitDocument> {
  constructor() {
    super(Outfit);
  }

  async findByUserId(
    userId: string,
    filters: OutfitFilters = {},
    pagination?: PaginationOptions
  ) {
    try {
      const query = this.buildFilterQuery(userId, filters);
      
      if (pagination) {
        return await this.findWithPagination(query, pagination);
      }
      
      return await this.find(query, { sort: { createdAt: -1 } });
    } catch (error) {
      this.handleError(error, 'findByUserId');
      throw error;
    }
  }

  async searchOutfits(
    userId: string,
    searchTerm: string,
    filters: OutfitFilters = {},
    pagination?: PaginationOptions
  ) {
    try {
      const query = this.buildFilterQuery(userId, filters);
      
      // Add text search
      if (searchTerm) {
        query.$text = { $search: searchTerm };
      }
      
      const options = {
        sort: searchTerm ? { score: { $meta: 'textScore' } } : { createdAt: -1 },
      };
      
      if (pagination) {
        return await this.findWithPagination(query, { ...pagination, sort: options.sort });
      }
      
      return await this.find(query, options);
    } catch (error) {
      this.handleError(error, 'searchOutfits');
      throw error;
    }
  }

  async findByOccasion(userId: string, occasion: string): Promise<OutfitDocument[]> {
    try {
      return await this.find({
        userId: this.createObjectId(userId),
        'metadata.occasion': occasion,
      });
    } catch (error) {
      this.handleError(error, 'findByOccasion');
      throw error;
    }
  }

  async findBySeason(userId: string, season: string): Promise<OutfitDocument[]> {
    try {
      return await this.find({
        userId: this.createObjectId(userId),
        'metadata.season': season,
      });
    } catch (error) {
      this.handleError(error, 'findBySeason');
      throw error;
    }
  }

  async findAIGenerated(userId: string): Promise<OutfitDocument[]> {
    try {
      return await this.find({
        userId: this.createObjectId(userId),
        aiGenerated: true,
      });
    } catch (error) {
      this.handleError(error, 'findAIGenerated');
      throw error;
    }
  }

  async findPlannedForDate(userId: string, date: Date): Promise<OutfitDocument[]> {
    try {
      return await (Outfit as any).findPlannedForDate(userId, date);
    } catch (error) {
      this.handleError(error, 'findPlannedForDate');
      throw error;
    }
  }

  async findPlannedForDateRange(
    userId: string,
    startDate: Date,
    endDate: Date
  ): Promise<OutfitDocument[]> {
    try {
      return await this.find({
        userId: this.createObjectId(userId),
        'usage.plannedFor': {
          $gte: startDate,
          $lte: endDate,
        },
      });
    } catch (error) {
      this.handleError(error, 'findPlannedForDateRange');
      throw error;
    }
  }

  async findSimilar(
    userId: string,
    occasion?: string,
    season?: string
  ): Promise<OutfitDocument[]> {
    try {
      return await (Outfit as any).findSimilar(userId, occasion, season);
    } catch (error) {
      this.handleError(error, 'findSimilar');
      throw error;
    }
  }

  async findMostWornOutfits(userId: string, limit: number = 10): Promise<OutfitDocument[]> {
    try {
      return await this.find(
        { userId: this.createObjectId(userId) },
        {
          sort: { 'usage.timesWorn': -1 },
          limit,
        }
      );
    } catch (error) {
      this.handleError(error, 'findMostWornOutfits');
      throw error;
    }
  }

  async findRecentOutfits(userId: string, limit: number = 10): Promise<OutfitDocument[]> {
    try {
      return await this.find(
        { userId: this.createObjectId(userId) },
        {
          sort: { createdAt: -1 },
          limit,
        }
      );
    } catch (error) {
      this.handleError(error, 'findRecentOutfits');
      throw error;
    }
  }

  async findOutfitsWithItem(userId: string, itemId: string): Promise<OutfitDocument[]> {
    try {
      return await this.find({
        userId: this.createObjectId(userId),
        items: this.createObjectId(itemId),
      });
    } catch (error) {
      this.handleError(error, 'findOutfitsWithItem');
      throw error;
    }
  }

  async incrementUsage(outfitId: string): Promise<OutfitDocument | null> {
    try {
      const outfit = await this.findById(outfitId);
      if (!outfit) return null;
      
      return await (outfit as any).incrementUsage();
    } catch (error) {
      this.handleError(error, 'incrementUsage');
      throw error;
    }
  }

  async planOutfit(outfitId: string, date: Date): Promise<OutfitDocument | null> {
    try {
      const outfit = await this.findById(outfitId);
      if (!outfit) return null;
      
      return await (outfit as any).planFor(date);
    } catch (error) {
      this.handleError(error, 'planOutfit');
      throw error;
    }
  }

  async updateMetadata(
    outfitId: string,
    metadata: Partial<OutfitDocument['metadata']>
  ): Promise<OutfitDocument | null> {
    try {
      const updateData: any = {};
      
      if (metadata.occasion !== undefined) {
        updateData['metadata.occasion'] = metadata.occasion;
      }
      if (metadata.season !== undefined) {
        updateData['metadata.season'] = metadata.season;
      }
      if (metadata.mood !== undefined) {
        updateData['metadata.mood'] = metadata.mood;
      }
      if (metadata.weather !== undefined) {
        updateData['metadata.weather'] = metadata.weather;
      }
      
      return await this.updateById(outfitId, { $set: updateData });
    } catch (error) {
      this.handleError(error, 'updateMetadata');
      throw error;
    }
  }

  async addItemToOutfit(outfitId: string, itemId: string): Promise<OutfitDocument | null> {
    try {
      return await this.updateById(outfitId, {
        $addToSet: { items: this.createObjectId(itemId) },
      });
    } catch (error) {
      this.handleError(error, 'addItemToOutfit');
      throw error;
    }
  }

  async removeItemFromOutfit(outfitId: string, itemId: string): Promise<OutfitDocument | null> {
    try {
      return await this.updateById(outfitId, {
        $pull: { items: this.createObjectId(itemId) },
      });
    } catch (error) {
      this.handleError(error, 'removeItemFromOutfit');
      throw error;
    }
  }

  async getOutfitStats(userId: string): Promise<OutfitStats> {
    try {
      const pipeline = [
        { $match: { userId: this.createObjectId(userId) } },
        {
          $group: {
            _id: null,
            totalOutfits: { $sum: 1 },
            totalWorn: { $sum: '$usage.timesWorn' },
            averageWears: { $avg: '$usage.timesWorn' },
            aiGeneratedCount: {
              $sum: { $cond: [{ $eq: ['$aiGenerated', true] }, 1, 0] },
            },
            manualCount: {
              $sum: { $cond: [{ $eq: ['$aiGenerated', false] }, 1, 0] },
            },
          },
        },
      ];

      const [stats] = await this.aggregate(pipeline);
      const mostWornOutfits = await this.findMostWornOutfits(userId, 1);
      const recentOutfits = await this.findRecentOutfits(userId, 5);

      return {
        totalOutfits: stats?.totalOutfits || 0,
        totalWorn: stats?.totalWorn || 0,
        averageWears: Math.round(stats?.averageWears || 0),
        mostWornOutfit: mostWornOutfits[0] || null,
        recentOutfits,
        aiGeneratedCount: stats?.aiGeneratedCount || 0,
        manualCount: stats?.manualCount || 0,
      };
    } catch (error) {
      this.handleError(error, 'getOutfitStats');
      throw error;
    }
  }

  async getOccasionDistribution(userId: string): Promise<Array<{ occasion: string; count: number }>> {
    try {
      const pipeline = [
        { $match: { userId: this.createObjectId(userId) } },
        { $match: { 'metadata.occasion': { $exists: true, $ne: null } } },
        {
          $group: {
            _id: '$metadata.occasion',
            count: { $sum: 1 },
          },
        },
        { $sort: { count: -1 } },
        {
          $project: {
            _id: 0,
            occasion: '$_id',
            count: 1,
          },
        },
      ];

      return await this.aggregate(pipeline);
    } catch (error) {
      this.handleError(error, 'getOccasionDistribution');
      throw error;
    }
  }

  async getSeasonDistribution(userId: string): Promise<Array<{ season: string; count: number }>> {
    try {
      const pipeline = [
        { $match: { userId: this.createObjectId(userId) } },
        { $match: { 'metadata.season': { $exists: true, $ne: null } } },
        {
          $group: {
            _id: '$metadata.season',
            count: { $sum: 1 },
          },
        },
        { $sort: { count: -1 } },
        {
          $project: {
            _id: 0,
            season: '$_id',
            count: 1,
          },
        },
      ];

      return await this.aggregate(pipeline);
    } catch (error) {
      this.handleError(error, 'getSeasonDistribution');
      throw error;
    }
  }

  async getCalendarView(
    userId: string,
    startDate: Date,
    endDate: Date
  ): Promise<Array<{ date: string; outfits: OutfitDocument[] }>> {
    try {
      const outfits = await this.findPlannedForDateRange(userId, startDate, endDate);
      
      // Group outfits by date
      const calendarData: { [key: string]: OutfitDocument[] } = {};
      
      outfits.forEach(outfit => {
        if (outfit.usage.plannedFor) {
          const dateKey = outfit.usage.plannedFor.toISOString().split('T')[0];
          if (!calendarData[dateKey]) {
            calendarData[dateKey] = [];
          }
          calendarData[dateKey].push(outfit);
        }
      });
      
      // Convert to array format
      return Object.entries(calendarData).map(([date, outfits]) => ({
        date,
        outfits,
      }));
    } catch (error) {
      this.handleError(error, 'getCalendarView');
      throw error;
    }
  }

  private buildFilterQuery(userId: string, filters: OutfitFilters): FilterQuery<OutfitDocument> {
    const query: FilterQuery<OutfitDocument> = {
      userId: this.createObjectId(userId),
    };

    if (filters.occasion) {
      query['metadata.occasion'] = filters.occasion;
    }

    if (filters.season) {
      query['metadata.season'] = filters.season;
    }

    if (filters.mood) {
      query['metadata.mood'] = filters.mood;
    }

    if (filters.aiGenerated !== undefined) {
      query.aiGenerated = filters.aiGenerated;
    }

    if (filters.dateRange) {
      query.createdAt = {
        $gte: filters.dateRange.start,
        $lte: filters.dateRange.end,
      };
    }

    return query;
  }
}