import { apiClient } from './client.js';
import type { ClothingItem } from '../../types';

export interface UsageAnalytics {
  totalItems: number;
  totalOutfits: number;
  averageUsagePerItem: number;
  mostWornItems: Array<{
    item: ClothingItem;
    timesWorn: number;
    lastWorn?: string;
  }>;
  leastWornItems: Array<{
    item: ClothingItem;
    timesWorn: number;
    lastWorn?: string;
  }>;
  underusedItems: Array<{
    item: ClothingItem;
    timesWorn: number;
    daysSinceLastWorn: number;
  }>;
}

export interface CostAnalytics {
  totalWardrobeValue: number;
  averageCostPerWear: number;
  bestValueItems: Array<{
    item: ClothingItem;
    costPerWear: number;
    timesWorn: number;
  }>;
  expensiveUnusedItems: Array<{
    item: ClothingItem;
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
    item?: ClothingItem;
    outfit?: any;
  }>;
}

export interface WardrobeInsights {
  recommendations: Array<{
    type: 'underused' | 'overused' | 'missing_piece' | 'cost_optimization' | 'seasonal';
    title: string;
    description: string;
    priority: 'high' | 'medium' | 'low';
    actionable: boolean;
    relatedItems?: ClothingItem[];
  }>;
  score: {
    utilization: number;
    diversity: number;
    efficiency: number;
    overall: number;
  };
}

export interface AnalyticsSummary {
  totalItems: number;
  totalOutfits: number;
  wardrobeValue: number;
  averageCostPerWear: number;
  utilizationScore: number;
  overallScore: number;
  topRecommendation: WardrobeInsights['recommendations'][0] | null;
  mostWornItem: UsageAnalytics['mostWornItems'][0] | null;
  preferredColors: string[];
  styleProfile: StyleAnalytics['styleProfile'];
}

export interface WardrobeGap {
  type: string;
  priority: 'high' | 'medium' | 'low';
  reason: string;
  suggestedItems: string[];
}

export interface ItemUsageHistory {
  date: string;
  outfitId?: string;
  occasion?: string;
}

class AnalyticsService {
  async getUserAnalytics(): Promise<{
    usage: UsageAnalytics;
    cost: CostAnalytics;
    composition: WardrobeComposition;
    style: StyleAnalytics;
    trends: TrendAnalytics;
    insights: WardrobeInsights;
  }> {
    const response = await apiClient.get<{
      usage: UsageAnalytics;
      cost: CostAnalytics;
      composition: WardrobeComposition;
      style: StyleAnalytics;
      trends: TrendAnalytics;
      insights: WardrobeInsights;
    }>('/analytics');
    
    return response;
  }

  async getAnalyticsSummary(): Promise<AnalyticsSummary> {
    const response = await apiClient.get<AnalyticsSummary>('/analytics/summary');
    return response;
  }

  async getUsageAnalytics(): Promise<UsageAnalytics> {
    const response = await apiClient.get<UsageAnalytics>('/analytics/usage');
    return response;
  }

  async getCostAnalytics(): Promise<CostAnalytics> {
    const response = await apiClient.get<CostAnalytics>('/analytics/cost');
    return response;
  }

  async getWardrobeComposition(): Promise<WardrobeComposition> {
    const response = await apiClient.get<WardrobeComposition>('/analytics/composition');
    return response;
  }

  async getStyleAnalytics(): Promise<StyleAnalytics> {
    const response = await apiClient.get<StyleAnalytics>('/analytics/style');
    return response;
  }

  async getTrendAnalytics(): Promise<TrendAnalytics> {
    const response = await apiClient.get<TrendAnalytics>('/analytics/trends');
    return response;
  }

  async getWardrobeInsights(): Promise<WardrobeInsights> {
    const response = await apiClient.get<WardrobeInsights>('/analytics/insights');
    return response;
  }

  async getItemUsageHistory(itemId: string): Promise<ItemUsageHistory[]> {
    const response = await apiClient.get<ItemUsageHistory[]>(`/analytics/items/${itemId}/history`);
    return response;
  }

  async getWardrobeGaps(): Promise<WardrobeGap[]> {
    const response = await apiClient.get<WardrobeGap[]>('/analytics/gaps');
    return response;
  }

  // Utility methods for formatting and display
  formatCurrency(amount: number): string {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(amount);
  }

  formatPercentage(value: number): string {
    return `${Math.round(value)}%`;
  }

  getScoreColor(score: number): string {
    if (score >= 80) return 'text-success';
    if (score >= 60) return 'text-yellow-500';
    if (score >= 40) return 'text-orange-500';
    return 'text-danger';
  }

  getScoreLabel(score: number): string {
    if (score >= 80) return 'Excellent';
    if (score >= 60) return 'Good';
    if (score >= 40) return 'Fair';
    return 'Needs Improvement';
  }

  getPriorityColor(priority: 'high' | 'medium' | 'low'): string {
    switch (priority) {
      case 'high': return 'text-danger';
      case 'medium': return 'text-yellow-500';
      case 'low': return 'text-success';
      default: return 'text-secondary';
    }
  }

  getPriorityIcon(priority: 'high' | 'medium' | 'low'): string {
    switch (priority) {
      case 'high': return '🔴';
      case 'medium': return '🟡';
      case 'low': return '🟢';
      default: return '⚪';
    }
  }

  getInsightTypeIcon(type: WardrobeInsights['recommendations'][0]['type']): string {
    switch (type) {
      case 'underused': return '👕';
      case 'overused': return '🔄';
      case 'missing_piece': return '➕';
      case 'cost_optimization': return '💰';
      case 'seasonal': return '🌤️';
      default: return '💡';
    }
  }

  formatTimeAgo(date: string): string {
    const now = new Date();
    const past = new Date(date);
    const diffInMs = now.getTime() - past.getTime();
    const diffInDays = Math.floor(diffInMs / (1000 * 60 * 60 * 24));

    if (diffInDays === 0) return 'Today';
    if (diffInDays === 1) return 'Yesterday';
    if (diffInDays < 7) return `${diffInDays} days ago`;
    if (diffInDays < 30) return `${Math.floor(diffInDays / 7)} weeks ago`;
    if (diffInDays < 365) return `${Math.floor(diffInDays / 30)} months ago`;
    return `${Math.floor(diffInDays / 365)} years ago`;
  }

  getColorHex(colorName: string): string {
    const colorMap: { [key: string]: string } = {
      'black': '#000000',
      'white': '#FFFFFF',
      'gray': '#808080',
      'grey': '#808080',
      'red': '#FF0000',
      'blue': '#0000FF',
      'green': '#008000',
      'yellow': '#FFFF00',
      'orange': '#FFA500',
      'purple': '#800080',
      'pink': '#FFC0CB',
      'brown': '#A52A2A',
      'beige': '#F5F5DC',
      'navy': '#000080',
      'maroon': '#800000',
      'olive': '#808000',
      'lime': '#00FF00',
      'aqua': '#00FFFF',
      'teal': '#008080',
      'silver': '#C0C0C0',
      'fuchsia': '#FF00FF',
    };

    return colorMap[colorName.toLowerCase()] || '#808080';
  }

  getSeasonEmoji(season: string): string {
    const seasonEmojis: { [key: string]: string } = {
      'spring': '🌸',
      'summer': '☀️',
      'fall': '🍂',
      'autumn': '🍂',
      'winter': '❄️',
    };

    return seasonEmojis[season.toLowerCase()] || '🌤️';
  }

  calculateWardrobeHealth(insights: WardrobeInsights): {
    status: 'excellent' | 'good' | 'fair' | 'poor';
    color: string;
    description: string;
  } {
    const score = insights.score.overall;
    
    if (score >= 80) {
      return {
        status: 'excellent',
        color: 'text-success',
        description: 'Your wardrobe is well-organized and efficiently used!',
      };
    } else if (score >= 60) {
      return {
        status: 'good',
        color: 'text-yellow-500',
        description: 'Your wardrobe is in good shape with room for improvement.',
      };
    } else if (score >= 40) {
      return {
        status: 'fair',
        color: 'text-orange-500',
        description: 'Your wardrobe could benefit from some optimization.',
      };
    } else {
      return {
        status: 'poor',
        color: 'text-danger',
        description: 'Your wardrobe needs attention to improve efficiency.',
      };
    }
  }

  getTopInsight(insights: WardrobeInsights): WardrobeInsights['recommendations'][0] | null {
    const highPriorityInsights = insights.recommendations.filter(r => r.priority === 'high');
    if (highPriorityInsights.length > 0) {
      return highPriorityInsights[0];
    }
    
    return insights.recommendations[0] || null;
  }

  generateShareableStats(summary: AnalyticsSummary): string {
    return `My SmartCloset AI Stats:
📊 ${summary.totalItems} items in wardrobe
👗 ${summary.totalOutfits} outfits created
💰 $${summary.wardrobeValue.toFixed(0)} total value
📈 ${summary.utilizationScore}% utilization score
🎨 Favorite colors: ${summary.preferredColors.slice(0, 3).join(', ')}`;
  }
}

export const analyticsService = new AnalyticsService();