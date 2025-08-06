import { FilterQuery } from 'mongoose';
import { BaseRepository, PaginationOptions } from './BaseRepository.js';
import { ClothingItem, ClothingItemDocument } from '../models/ClothingItem.js';

export interface WardrobeFilters {
  type?: string;
  category?: string;
  color?: string;
  season?: string;
  tags?: string[];
  search?: string;
  brand?: string;
  material?: string;
}

export interface UsageStats {
  totalItems: number;
  totalWorn: number;
  averageWears: number;
  mostWornItem: ClothingItemDocument | null;
  leastWornItems: ClothingItemDocument[];
  recentlyAdded: ClothingItemDocument[];
}

export class WardrobeRepository extends BaseRepository<ClothingItemDocument> {
  constructor() {
    super(ClothingItem);
  }

  async findByUserId(
    userId: string,
    filters: WardrobeFilters = {},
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

  async findByIds(ids: string[]): Promise<ClothingItemDocument[]> {
    try {
      const objectIds = ids.map(id => this.createObjectId(id));
      return await this.find({ _id: { $in: objectIds } });
    } catch (error) {
      this.handleError(error, 'findByIds');
      throw error;
    }
  }

  async searchItems(
    userId: string,
    searchTerm: string,
    filters: WardrobeFilters = {},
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
      this.handleError(error, 'searchItems');
      throw error;
    }
  }

  async findByType(userId: string, type: string): Promise<ClothingItemDocument[]> {
    try {
      return await this.find({ userId: this.createObjectId(userId), type });
    } catch (error) {
      this.handleError(error, 'findByType');
      throw error;
    }
  }

  async findByCategory(userId: string, category: string): Promise<ClothingItemDocument[]> {
    try {
      return await this.find({ userId: this.createObjectId(userId), category });
    } catch (error) {
      this.handleError(error, 'findByCategory');
      throw error;
    }
  }

  async findByTags(userId: string, tags: string[]): Promise<ClothingItemDocument[]> {
    try {
      return await this.find({
        userId: this.createObjectId(userId),
        tags: { $in: tags },
      });
    } catch (error) {
      this.handleError(error, 'findByTags');
      throw error;
    }
  }

  async findBySeason(userId: string, season: string): Promise<ClothingItemDocument[]> {
    try {
      return await this.find({
        userId: this.createObjectId(userId),
        'attributes.season': season,
      });
    } catch (error) {
      this.handleError(error, 'findBySeason');
      throw error;
    }
  }

  async findUnderusedItems(userId: string, threshold: number = 30): Promise<ClothingItemDocument[]> {
    try {
      return await (ClothingItem as any).findUnderusedItems(userId, threshold);
    } catch (error) {
      this.handleError(error, 'findUnderusedItems');
      throw error;
    }
  }

  async findMostWornItems(userId: string, limit: number = 10): Promise<ClothingItemDocument[]> {
    try {
      return await this.find(
        { userId: this.createObjectId(userId) },
        {
          sort: { 'usage.timesWorn': -1 },
          limit,
        }
      );
    } catch (error) {
      this.handleError(error, 'findMostWornItems');
      throw error;
    }
  }

  async findRecentlyAdded(userId: string, limit: number = 10): Promise<ClothingItemDocument[]> {
    try {
      return await this.find(
        { userId: this.createObjectId(userId) },
        {
          sort: { createdAt: -1 },
          limit,
        }
      );
    } catch (error) {
      this.handleError(error, 'findRecentlyAdded');
      throw error;
    }
  }

  async incrementUsage(itemId: string): Promise<ClothingItemDocument | null> {
    try {
      const item = await this.findById(itemId);
      if (!item) return null;
      
      return await (item as any).incrementUsage();
    } catch (error) {
      this.handleError(error, 'incrementUsage');
      throw error;
    }
  }

  async updateUsage(
    itemId: string,
    usageData: {
      timesWorn?: number;
      lastWorn?: Date;
      costPerWear?: number;
    }
  ): Promise<ClothingItemDocument | null> {
    try {
      const updateData: any = {};
      
      if (usageData.timesWorn !== undefined) {
        updateData['usage.timesWorn'] = usageData.timesWorn;
      }
      if (usageData.lastWorn) {
        updateData['usage.lastWorn'] = usageData.lastWorn;
      }
      if (usageData.costPerWear !== undefined) {
        updateData['usage.costPerWear'] = usageData.costPerWear;
      }
      
      return await this.updateById(itemId, { $set: updateData });
    } catch (error) {
      this.handleError(error, 'updateUsage');
      throw error;
    }
  }

  async addTags(itemId: string, tags: string[]): Promise<ClothingItemDocument | null> {
    try {
      return await this.updateById(itemId, {
        $addToSet: { tags: { $each: tags } },
      });
    } catch (error) {
      this.handleError(error, 'addTags');
      throw error;
    }
  }

  async removeTags(itemId: string, tags: string[]): Promise<ClothingItemDocument | null> {
    try {
      return await this.updateById(itemId, {
        $pull: { tags: { $in: tags } },
      });
    } catch (error) {
      this.handleError(error, 'removeTags');
      throw error;
    }
  }

  async getUsageStats(userId: string): Promise<UsageStats> {
    try {
      const pipeline = [
        { $match: { userId: this.createObjectId(userId) } },
        {
          $group: {
            _id: null,
            totalItems: { $sum: 1 },
            totalWorn: { $sum: '$usage.timesWorn' },
            averageWears: { $avg: '$usage.timesWorn' },
          },
        },
      ];

      const [stats] = await this.aggregate(pipeline);
      const mostWornItems = await this.findMostWornItems(userId, 1);
      const leastWornItems = await this.findUnderusedItems(userId);
      const recentlyAdded = await this.findRecentlyAdded(userId, 5);

      return {
        totalItems: stats?.totalItems || 0,
        totalWorn: stats?.totalWorn || 0,
        averageWears: Math.round(stats?.averageWears || 0),
        mostWornItem: mostWornItems[0] || null,
        leastWornItems: leastWornItems.slice(0, 5),
        recentlyAdded,
      };
    } catch (error) {
      this.handleError(error, 'getUsageStats');
      throw error;
    }
  }

  async getColorDistribution(userId: string): Promise<Array<{ color: string; count: number }>> {
    try {
      const pipeline = [
        { $match: { userId: this.createObjectId(userId) } },
        {
          $group: {
            _id: '$attributes.color',
            count: { $sum: 1 },
          },
        },
        { $sort: { count: -1 } },
        {
          $project: {
            _id: 0,
            color: '$_id',
            count: 1,
          },
        },
      ];

      return await this.aggregate(pipeline);
    } catch (error) {
      this.handleError(error, 'getColorDistribution');
      throw error;
    }
  }

  async getTypeDistribution(userId: string): Promise<Array<{ type: string; count: number }>> {
    try {
      const pipeline = [
        { $match: { userId: this.createObjectId(userId) } },
        {
          $group: {
            _id: '$type',
            count: { $sum: 1 },
          },
        },
        { $sort: { count: -1 } },
        {
          $project: {
            _id: 0,
            type: '$_id',
            count: 1,
          },
        },
      ];

      return await this.aggregate(pipeline);
    } catch (error) {
      this.handleError(error, 'getTypeDistribution');
      throw error;
    }
  }

  private buildFilterQuery(userId: string, filters: WardrobeFilters): FilterQuery<ClothingItemDocument> {
    const query: FilterQuery<ClothingItemDocument> = {
      userId: this.createObjectId(userId),
    };

    if (filters.type) {
      query.type = filters.type;
    }

    if (filters.category) {
      query.category = filters.category;
    }

    if (filters.color) {
      query['attributes.color'] = filters.color;
    }

    if (filters.season) {
      query['attributes.season'] = filters.season;
    }

    if (filters.brand) {
      query['attributes.brand'] = new RegExp(filters.brand, 'i');
    }

    if (filters.material) {
      query['attributes.material'] = new RegExp(filters.material, 'i');
    }

    if (filters.tags && filters.tags.length > 0) {
      query.tags = { $in: filters.tags };
    }

    return query;
  }
}