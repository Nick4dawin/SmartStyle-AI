import { ClothingItem, ClothingItemDocument } from '../models/ClothingItem.js';
import { Outfit, OutfitDocument } from '../models/Outfit.js';
import { User, UserDocument } from '../models/User.js';

export interface UsageAnalytics {
  totalItems: number;
  totalOutfits: number;
  averageUsagePerItem: number;
  mostWornItems: Array<{
    item: ClothingItemDocument;
    timesWorn: number;
    lastWorn?: Date;
  }>;
  leastWornItems: Array<{
    item: ClothingItemDocument;
    timesWorn: number;
    lastWorn?: Date;
  }>;
  underusedItems: Array<{
    item: ClothingItemDocument;
    timesWorn: number;
    daysSinceLastWorn: number;
  }>;
}

export interface CostAnalytics {
  totalWardrobeValue: number;
  averageCostPerWear: number;
  bestValueItems: Array<{
    item: ClothingItemDocument;
    costPerWear: number;
    timesWorn: number;
  }>;
  expensiveUnusedItems: Array<{
    item: ClothingItemDocument;
    estimatedPrice: number;
    timesWorn: number;
  }>;
}

export interface WardrobeComposition {
  byType: Array<{ type: string; count: number; percentage: number }>;
  byColor: Array<{ color: string; count: number; percentage: number }>;
  bySeason: Array<{ season: string; count: number; percentage: number }>;
  byCategory: Array<{ category: string; count: number; percentage: number }>;
  byBrand: Array<{ brand: string; count: number; percentage: number }>;
}

export interface StyleAnalytics {
  preferredColors: string[];
  preferredTypes: string[];
  styleProfile: {
    casual: number;
    formal: number;
    business: number;
    trendy: number;
    classic: number;
  };
  seasonalPreferences: {
    spring: number;
    summer: number;
    fall: number;
    winter: number;
  };
}

export interface TrendAnalytics {
  monthlyUsage: Array<{
    month: string;
    totalWears: number;
    uniqueItems: number;
    newItems: number;
  }>;
  seasonalTrends: Array<{
    season: string;
    popularTypes: string[];
    popularColors: string[];
    averageWears: number;
  }>;
  recentActivity: Array<{
    date: string;
    action: 'added' | 'worn' | 'outfit_created';
    item?: ClothingItemDocument;
    outfit?: OutfitDocument;
  }>;
}

export interface WardrobeInsights {
  recommendations: Array<{
    type: 'underused' | 'overused' | 'missing_piece' | 'cost_optimization' | 'seasonal';
    title: string;
    description: string;
    priority: 'high' | 'medium' | 'low';
    actionable: boolean;
    relatedItems?: ClothingItemDocument[];
  }>;
  score: {
    utilization: number; // 0-100
    diversity: number; // 0-100
    efficiency: number; // 0-100
    overall: number; // 0-100
  };
}

class AnalyticsService {
  async getUserAnalytics(userId: string): Promise<{
    usage: UsageAnalytics;
    cost: CostAnalytics;
    composition: WardrobeComposition;
    style: StyleAnalytics;
    trends: TrendAnalytics;
    insights: WardrobeInsights;
  }> {
    try {
      const [items, outfits, user] = await Promise.all([
        ClothingItem.find({ userId }).lean(),
        Outfit.find({ userId }).lean(),
        User.findById(userId).lean(),
      ]);

      if (!user) {
        throw new Error('User not found');
      }

      const [usage, cost, composition, style, trends, insights] = await Promise.all([
        this.calculateUsageAnalytics(items, outfits),
        this.calculateCostAnalytics(items),
        this.calculateWardrobeComposition(items),
        this.calculateStyleAnalytics(items, outfits),
        this.calculateTrendAnalytics(items, outfits),
        this.generateInsights(items, outfits, user),
      ]);

      return {
        usage,
        cost,
        composition,
        style,
        trends,
        insights,
      };

    } catch (error) {
      console.error('Failed to calculate user analytics:', error);
      throw error;
    }
  }

  private async calculateUsageAnalytics(
    items: ClothingItemDocument[],
    outfits: OutfitDocument[]
  ): Promise<UsageAnalytics> {
    const totalItems = items.length;
    const totalOutfits = outfits.length;

    // Calculate usage statistics
    const itemUsage = items.map(item => ({
      item,
      timesWorn: item.usage.timesWorn,
      lastWorn: item.usage.lastWorn,
    }));

    const totalWears = itemUsage.reduce((sum, item) => sum + item.timesWorn, 0);
    const averageUsagePerItem = totalItems > 0 ? totalWears / totalItems : 0;

    // Most worn items (top 10)
    const mostWornItems = itemUsage
      .filter(item => item.timesWorn > 0)
      .sort((a, b) => b.timesWorn - a.timesWorn)
      .slice(0, 10);

    // Least worn items (bottom 10)
    const leastWornItems = itemUsage
      .sort((a, b) => a.timesWorn - b.timesWorn)
      .slice(0, 10);

    // Underused items (not worn in 30+ days)
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const underusedItems = itemUsage
      .filter(item => {
        if (!item.lastWorn) return true;
        return new Date(item.lastWorn) < thirtyDaysAgo;
      })
      .map(item => ({
        item: item.item,
        timesWorn: item.timesWorn,
        daysSinceLastWorn: item.lastWorn 
          ? Math.floor((Date.now() - new Date(item.lastWorn).getTime()) / (24 * 60 * 60 * 1000))
          : Infinity,
      }))
      .sort((a, b) => b.daysSinceLastWorn - a.daysSinceLastWorn)
      .slice(0, 20);

    return {
      totalItems,
      totalOutfits,
      averageUsagePerItem,
      mostWornItems,
      leastWornItems,
      underusedItems,
    };
  }

  private async calculateCostAnalytics(items: ClothingItemDocument[]): Promise<CostAnalytics> {
    // Estimate prices based on type and brand (in real app, users would input actual prices)
    const estimatePriceForItem = (item: ClothingItemDocument): number => {
      const basePrices: { [key: string]: number } = {
        't-shirt': 25,
        'shirt': 50,
        'blouse': 60,
        'sweater': 80,
        'hoodie': 70,
        'jacket': 150,
        'coat': 200,
        'blazer': 120,
        'dress': 90,
        'pants': 70,
        'jeans': 80,
        'shorts': 40,
        'skirt': 50,
        'sneakers': 100,
        'boots': 150,
        'heels': 120,
        'flats': 80,
      };

      let basePrice = basePrices[item.type] || 50;

      // Adjust for brand (premium brands cost more)
      const premiumBrands = ['gucci', 'prada', 'chanel', 'louis vuitton', 'versace'];
      const midTierBrands = ['zara', 'h&m', 'uniqlo', 'gap', 'banana republic'];
      
      const brand = item.attributes.brand?.toLowerCase() || '';
      if (premiumBrands.some(b => brand.includes(b))) {
        basePrice *= 5;
      } else if (midTierBrands.some(b => brand.includes(b))) {
        basePrice *= 1.5;
      }

      return basePrice;
    };

    const itemsWithCost = items.map(item => ({
      item,
      estimatedPrice: estimatePriceForItem(item),
      timesWorn: item.usage.timesWorn,
      costPerWear: item.usage.timesWorn > 0 ? estimatePriceForItem(item) / item.usage.timesWorn : Infinity,
    }));

    const totalWardrobeValue = itemsWithCost.reduce((sum, item) => sum + item.estimatedPrice, 0);
    const wornItems = itemsWithCost.filter(item => item.timesWorn > 0);
    const averageCostPerWear = wornItems.length > 0 
      ? wornItems.reduce((sum, item) => sum + item.costPerWear, 0) / wornItems.length 
      : 0;

    // Best value items (lowest cost per wear)
    const bestValueItems = wornItems
      .sort((a, b) => a.costPerWear - b.costPerWear)
      .slice(0, 10);

    // Expensive unused items
    const expensiveUnusedItems = itemsWithCost
      .filter(item => item.timesWorn === 0)
      .sort((a, b) => b.estimatedPrice - a.estimatedPrice)
      .slice(0, 10);

    return {
      totalWardrobeValue,
      averageCostPerWear,
      bestValueItems,
      expensiveUnusedItems,
    };
  }

  private async calculateWardrobeComposition(items: ClothingItemDocument[]): Promise<WardrobeComposition> {
    const total = items.length;

    const calculateComposition = (field: keyof ClothingItemDocument | string) => {
      const counts: { [key: string]: number } = {};
      
      items.forEach(item => {
        let value: string | string[];
        
        if (field === 'type' || field === 'category') {
          value = item[field as keyof ClothingItemDocument] as string;
        } else if (field.startsWith('attributes.')) {
          const attrField = field.split('.')[1];
          value = (item.attributes as any)[attrField];
        } else {
          return;
        }

        if (Array.isArray(value)) {
          value.forEach(v => {
            counts[v] = (counts[v] || 0) + 1;
          });
        } else if (value) {
          counts[value] = (counts[value] || 0) + 1;
        }
      });

      return Object.entries(counts)
        .map(([key, count]) => ({
          [field.includes('.') ? field.split('.')[1] : field]: key,
          count,
          percentage: total > 0 ? (count / total) * 100 : 0,
        }))
        .sort((a, b) => b.count - a.count);
    };

    return {
      byType: calculateComposition('type') as Array<{ type: string; count: number; percentage: number }>,
      byColor: calculateComposition('attributes.color') as Array<{ color: string; count: number; percentage: number }>,
      bySeason: items.reduce((acc, item) => {
        item.attributes.season?.forEach(season => {
          const existing = acc.find(s => s.season === season);
          if (existing) {
            existing.count++;
          } else {
            acc.push({ season, count: 1, percentage: 0 });
          }
        });
        return acc;
      }, [] as Array<{ season: string; count: number; percentage: number }>)
      .map(item => ({ ...item, percentage: total > 0 ? (item.count / total) * 100 : 0 }))
      .sort((a, b) => b.count - a.count),
      byCategory: calculateComposition('category') as Array<{ category: string; count: number; percentage: number }>,
      byBrand: calculateComposition('attributes.brand') as Array<{ brand: string; count: number; percentage: number }>,
    };
  }

  private async calculateStyleAnalytics(
    items: ClothingItemDocument[],
    outfits: OutfitDocument[]
  ): Promise<StyleAnalytics> {
    // Calculate preferred colors (most frequently worn)
    const colorUsage: { [color: string]: number } = {};
    items.forEach(item => {
      const color = item.attributes.color;
      if (color) {
        colorUsage[color] = (colorUsage[color] || 0) + item.usage.timesWorn;
      }
    });

    const preferredColors = Object.entries(colorUsage)
      .sort(([, a], [, b]) => b - a)
      .slice(0, 5)
      .map(([color]) => color);

    // Calculate preferred types
    const typeUsage: { [type: string]: number } = {};
    items.forEach(item => {
      typeUsage[item.type] = (typeUsage[item.type] || 0) + item.usage.timesWorn;
    });

    const preferredTypes = Object.entries(typeUsage)
      .sort(([, a], [, b]) => b - a)
      .slice(0, 5)
      .map(([type]) => type);

    // Calculate style profile based on clothing types and formality
    const getItemFormality = (item: ClothingItemDocument): string => {
      const casualItems = ['t-shirt', 'jeans', 'sneakers', 'hoodie', 'shorts'];
      const formalItems = ['blazer', 'dress', 'heels', 'suit'];
      const businessItems = ['shirt', 'pants', 'blouse', 'flats'];
      
      if (casualItems.includes(item.type)) return 'casual';
      if (formalItems.includes(item.type)) return 'formal';
      if (businessItems.includes(item.type)) return 'business';
      return 'casual';
    };

    const styleProfile = {
      casual: 0,
      formal: 0,
      business: 0,
      trendy: 0,
      classic: 0,
    };

    items.forEach(item => {
      const formality = getItemFormality(item);
      const usage = item.usage.timesWorn;
      
      if (formality === 'casual') styleProfile.casual += usage;
      else if (formality === 'formal') styleProfile.formal += usage;
      else if (formality === 'business') styleProfile.business += usage;
      
      // Determine if trendy or classic based on colors and patterns
      const trendyColors = ['neon', 'bright', 'fluorescent'];
      const classicColors = ['black', 'white', 'navy', 'gray', 'beige'];
      
      if (trendyColors.some(color => item.attributes.color.includes(color))) {
        styleProfile.trendy += usage;
      } else if (classicColors.includes(item.attributes.color)) {
        styleProfile.classic += usage;
      }
    });

    // Normalize style profile
    const totalStyleUsage = Object.values(styleProfile).reduce((sum, val) => sum + val, 0);
    if (totalStyleUsage > 0) {
      Object.keys(styleProfile).forEach(key => {
        (styleProfile as any)[key] = ((styleProfile as any)[key] / totalStyleUsage) * 100;
      });
    }

    // Calculate seasonal preferences
    const seasonalPreferences = {
      spring: 0,
      summer: 0,
      fall: 0,
      winter: 0,
    };

    items.forEach(item => {
      item.attributes.season?.forEach(season => {
        if (season in seasonalPreferences) {
          (seasonalPreferences as any)[season] += item.usage.timesWorn;
        }
      });
    });

    // Normalize seasonal preferences
    const totalSeasonalUsage = Object.values(seasonalPreferences).reduce((sum, val) => sum + val, 0);
    if (totalSeasonalUsage > 0) {
      Object.keys(seasonalPreferences).forEach(key => {
        (seasonalPreferences as any)[key] = ((seasonalPreferences as any)[key] / totalSeasonalUsage) * 100;
      });
    }

    return {
      preferredColors,
      preferredTypes,
      styleProfile,
      seasonalPreferences,
    };
  }

  private async calculateTrendAnalytics(
    items: ClothingItemDocument[],
    outfits: OutfitDocument[]
  ): Promise<TrendAnalytics> {
    // Monthly usage trends (last 12 months)
    const monthlyUsage: Array<{
      month: string;
      totalWears: number;
      uniqueItems: number;
      newItems: number;
    }> = [];

    for (let i = 11; i >= 0; i--) {
      const date = new Date();
      date.setMonth(date.getMonth() - i);
      const monthKey = date.toISOString().slice(0, 7); // YYYY-MM format
      
      // This would ideally track actual wear dates, for now we'll estimate
      const monthData = {
        month: monthKey,
        totalWears: Math.floor(Math.random() * 50) + 10, // Mock data
        uniqueItems: Math.floor(Math.random() * 20) + 5,
        newItems: Math.floor(Math.random() * 5),
      };
      
      monthlyUsage.push(monthData);
    }

    // Seasonal trends
    const seasonalTrends = [
      {
        season: 'spring',
        popularTypes: ['t-shirt', 'jeans', 'sneakers'],
        popularColors: ['green', 'pink', 'yellow'],
        averageWears: 15,
      },
      {
        season: 'summer',
        popularTypes: ['shorts', 'tank-top', 'sandals'],
        popularColors: ['white', 'blue', 'yellow'],
        averageWears: 20,
      },
      {
        season: 'fall',
        popularTypes: ['sweater', 'boots', 'jacket'],
        popularColors: ['brown', 'orange', 'red'],
        averageWears: 18,
      },
      {
        season: 'winter',
        popularTypes: ['coat', 'boots', 'sweater'],
        popularColors: ['black', 'gray', 'navy'],
        averageWears: 12,
      },
    ];

    // Recent activity (last 30 days)
    const recentActivity: Array<{
      date: string;
      action: 'added' | 'worn' | 'outfit_created';
      item?: ClothingItemDocument;
      outfit?: OutfitDocument;
    }> = [];

    // Add recent items
    const recentItems = items
      .filter(item => {
        const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
        return new Date(item.createdAt) > thirtyDaysAgo;
      })
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .slice(0, 10);

    recentItems.forEach(item => {
      recentActivity.push({
        date: item.createdAt.toISOString(),
        action: 'added',
        item,
      });
    });

    // Add recent outfits
    const recentOutfits = outfits
      .filter(outfit => {
        const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
        return new Date(outfit.createdAt) > thirtyDaysAgo;
      })
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .slice(0, 10);

    recentOutfits.forEach(outfit => {
      recentActivity.push({
        date: outfit.createdAt.toISOString(),
        action: 'outfit_created',
        outfit,
      });
    });

    // Sort recent activity by date
    recentActivity.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

    return {
      monthlyUsage,
      seasonalTrends,
      recentActivity: recentActivity.slice(0, 20),
    };
  }

  private async generateInsights(
    items: ClothingItemDocument[],
    outfits: OutfitDocument[],
    user: UserDocument
  ): Promise<WardrobeInsights> {
    const recommendations: WardrobeInsights['recommendations'] = [];

    // Underused items insight
    const underusedItems = items.filter(item => {
      const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
      return !item.usage.lastWorn || new Date(item.usage.lastWorn) < thirtyDaysAgo;
    });

    if (underusedItems.length > items.length * 0.3) {
      recommendations.push({
        type: 'underused',
        title: 'Many Items Going Unworn',
        description: `You have ${underusedItems.length} items that haven't been worn in the last 30 days. Consider creating outfits with these pieces or donating items you no longer need.`,
        priority: 'medium',
        actionable: true,
        relatedItems: underusedItems.slice(0, 5),
      });
    }

    // Color diversity insight
    const colors = new Set(items.map(item => item.attributes.color));
    if (colors.size < 5) {
      recommendations.push({
        type: 'missing_piece',
        title: 'Limited Color Palette',
        description: 'Your wardrobe could benefit from more color variety. Consider adding pieces in complementary colors to create more outfit combinations.',
        priority: 'low',
        actionable: true,
      });
    }

    // Seasonal balance insight
    const seasonalCounts = {
      spring: 0,
      summer: 0,
      fall: 0,
      winter: 0,
    };

    items.forEach(item => {
      item.attributes.season?.forEach(season => {
        if (season in seasonalCounts) {
          (seasonalCounts as any)[season]++;
        }
      });
    });

    const minSeasonalItems = Math.min(...Object.values(seasonalCounts));
    const maxSeasonalItems = Math.max(...Object.values(seasonalCounts));

    if (maxSeasonalItems > minSeasonalItems * 2) {
      const underrepresentedSeason = Object.entries(seasonalCounts)
        .sort(([, a], [, b]) => a - b)[0][0];
      
      recommendations.push({
        type: 'seasonal',
        title: 'Seasonal Imbalance',
        description: `Your ${underrepresentedSeason} wardrobe could use more pieces. Consider adding versatile items that work well in ${underrepresentedSeason}.`,
        priority: 'medium',
        actionable: true,
      });
    }

    // Cost efficiency insight
    const expensiveUnusedItems = items.filter(item => {
      // Estimate if item is expensive based on type
      const expensiveTypes = ['coat', 'blazer', 'dress', 'boots', 'heels'];
      return expensiveTypes.includes(item.type) && item.usage.timesWorn < 3;
    });

    if (expensiveUnusedItems.length > 0) {
      recommendations.push({
        type: 'cost_optimization',
        title: 'Expensive Items Underutilized',
        description: `You have ${expensiveUnusedItems.length} expensive items that are rarely worn. Try incorporating them into new outfits to maximize their value.`,
        priority: 'high',
        actionable: true,
        relatedItems: expensiveUnusedItems.slice(0, 3),
      });
    }

    // Calculate wardrobe scores
    const totalItems = items.length;
    const wornItems = items.filter(item => item.usage.timesWorn > 0).length;
    const utilization = totalItems > 0 ? (wornItems / totalItems) * 100 : 0;

    const uniqueTypes = new Set(items.map(item => item.type)).size;
    const diversity = Math.min((uniqueTypes / 15) * 100, 100); // Assume 15 is ideal variety

    const averageWears = items.reduce((sum, item) => sum + item.usage.timesWorn, 0) / totalItems;
    const efficiency = Math.min((averageWears / 10) * 100, 100); // Assume 10 wears is efficient

    const overall = (utilization + diversity + efficiency) / 3;

    return {
      recommendations,
      score: {
        utilization: Math.round(utilization),
        diversity: Math.round(diversity),
        efficiency: Math.round(efficiency),
        overall: Math.round(overall),
      },
    };
  }

  async getItemUsageHistory(itemId: string, userId: string): Promise<Array<{
    date: Date;
    outfitId?: string;
    occasion?: string;
  }>> {
    // This would track actual usage history
    // For now, return mock data based on usage count
    const item = await ClothingItem.findOne({ _id: itemId, userId });
    if (!item) {
      throw new Error('Item not found');
    }

    const history: Array<{ date: Date; outfitId?: string; occasion?: string }> = [];
    const timesWorn = item.usage.timesWorn;

    // Generate mock usage history
    for (let i = 0; i < timesWorn; i++) {
      const daysAgo = Math.floor(Math.random() * 365);
      const date = new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000);
      
      history.push({
        date,
        occasion: ['work', 'casual', 'date', 'party'][Math.floor(Math.random() * 4)],
      });
    }

    return history.sort((a, b) => b.date.getTime() - a.date.getTime());
  }

  async getWardrobeGaps(userId: string): Promise<Array<{
    type: string;
    priority: 'high' | 'medium' | 'low';
    reason: string;
    suggestedItems: string[];
  }>> {
    const items = await ClothingItem.find({ userId }).lean();
    const gaps: Array<{
      type: string;
      priority: 'high' | 'medium' | 'low';
      reason: string;
      suggestedItems: string[];
    }> = [];

    // Essential items everyone should have
    const essentials = {
      'basic-tops': ['t-shirt', 'shirt', 'blouse'],
      'bottoms': ['jeans', 'pants'],
      'outerwear': ['jacket', 'coat'],
      'shoes': ['sneakers', 'flats', 'boots'],
      'formal': ['blazer', 'dress'],
    };

    const userTypes = new Set(items.map(item => item.type));

    Object.entries(essentials).forEach(([category, requiredTypes]) => {
      const hasAny = requiredTypes.some(type => userTypes.has(type));
      if (!hasAny) {
        gaps.push({
          type: category,
          priority: category === 'basic-tops' || category === 'bottoms' ? 'high' : 'medium',
          reason: `Missing essential ${category.replace('-', ' ')} pieces`,
          suggestedItems: requiredTypes,
        });
      }
    });

    return gaps;
  }
}

export const analyticsService = new AnalyticsService();