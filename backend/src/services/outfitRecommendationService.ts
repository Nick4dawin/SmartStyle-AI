import { ClothingItem, ClothingItemDocument } from '../models/ClothingItem.js';
import { Outfit, OutfitDocument } from '../models/Outfit.js';
import { User, UserDocument } from '../models/User.js';

export interface WeatherData {
  temperature: number;
  condition: string;
  humidity: number;
  windSpeed: number;
  precipitation: number;
  uvIndex: number;
}

export interface RecommendationContext {
  occasion?: string;
  weather?: WeatherData;
  season?: string;
  timeOfDay?: 'morning' | 'afternoon' | 'evening' | 'night';
  location?: string;
  userPreferences?: {
    style?: string;
    preferredColors?: string[];
    avoidColors?: string[];
    bodyType?: string;
    climate?: string;
  };
}

export interface OutfitRecommendation {
  id: string;
  items: ClothingItemDocument[];
  score: number;
  reasoning: string;
  context: RecommendationContext;
  tags: string[];
  metadata: {
    occasion?: string;
    season?: string;
    mood?: string;
    weather?: WeatherData;
  };
  createdAt: Date;
}

export interface RecommendationFeedback {
  recommendationId: string;
  userId: string;
  rating: number; // 1-5 stars
  feedback: 'like' | 'dislike' | 'love' | 'not_for_me';
  reasons?: string[];
  worn?: boolean;
  wornDate?: Date;
  timestamp: Date;
}

class OutfitRecommendationService {
  private recommendations = new Map<string, OutfitRecommendation>();
  private userFeedback = new Map<string, RecommendationFeedback[]>();

  async generateRecommendations(
    userId: string,
    context: RecommendationContext,
    limit = 10
  ): Promise<OutfitRecommendation[]> {
    try {
      // Get user's clothing items
      const userItems = await ClothingItem.find({ userId }).lean();
      if (userItems.length < 3) {
        throw new Error('Not enough clothing items to generate recommendations');
      }

      // Get user preferences
      const user = await User.findById(userId);
      if (!user) {
        throw new Error('User not found');
      }

      // Enhance context with user preferences
      const enhancedContext: RecommendationContext = {
        ...context,
        userPreferences: {
          ...context.userPreferences,
          ...user.profile.preferences,
        },
      };

      // Generate outfit combinations
      const recommendations = await this.generateOutfitCombinations(
        userItems,
        enhancedContext,
        limit
      );

      // Store recommendations
      recommendations.forEach(rec => {
        this.recommendations.set(rec.id, rec);
      });

      return recommendations;

    } catch (error) {
      console.error('Failed to generate outfit recommendations:', error);
      throw error;
    }
  }

  private async generateOutfitCombinations(
    items: ClothingItemDocument[],
    context: RecommendationContext,
    limit: number
  ): Promise<OutfitRecommendation[]> {
    const recommendations: OutfitRecommendation[] = [];

    // Categorize items
    const categorizedItems = this.categorizeItems(items);

    // Generate combinations based on outfit rules
    const combinations = this.generateValidCombinations(categorizedItems, context);

    // Score and rank combinations
    const scoredCombinations = combinations
      .map(combo => this.scoreOutfitCombination(combo, context))
      .sort((a, b) => b.score - a.score)
      .slice(0, limit);

    // Convert to recommendations
    for (let i = 0; i < scoredCombinations.length; i++) {
      const combo = scoredCombinations[i];
      recommendations.push({
        id: `rec_${Date.now()}_${i}`,
        items: combo.items,
        score: combo.score,
        reasoning: combo.reasoning,
        context,
        tags: this.generateOutfitTags(combo.items, context),
        metadata: {
          occasion: context.occasion,
          season: context.season,
          weather: context.weather,
          mood: this.inferMoodFromOutfit(combo.items),
        },
        createdAt: new Date(),
      });
    }

    return recommendations;
  }

  private categorizeItems(items: ClothingItemDocument[]): {
    tops: ClothingItemDocument[];
    bottoms: ClothingItemDocument[];
    outerwear: ClothingItemDocument[];
    shoes: ClothingItemDocument[];
    accessories: ClothingItemDocument[];
    dresses: ClothingItemDocument[];
  } {
    return {
      tops: items.filter(item => ['shirt', 'blouse', 't-shirt', 'tank-top', 'sweater', 'hoodie'].includes(item.type)),
      bottoms: items.filter(item => ['pants', 'jeans', 'shorts', 'skirt', 'leggings'].includes(item.type)),
      outerwear: items.filter(item => ['jacket', 'coat', 'blazer', 'cardigan'].includes(item.type)),
      shoes: items.filter(item => ['sneakers', 'boots', 'heels', 'flats', 'sandals'].includes(item.type)),
      accessories: items.filter(item => ['bag', 'belt', 'hat', 'scarf', 'jewelry'].includes(item.type)),
      dresses: items.filter(item => item.type === 'dress'),
    };
  }

  private generateValidCombinations(
    categorizedItems: ReturnType<typeof this.categorizeItems>,
    context: RecommendationContext
  ): { items: ClothingItemDocument[]; baseScore: number }[] {
    const combinations: { items: ClothingItemDocument[]; baseScore: number }[] = [];

    // Dress-based outfits
    categorizedItems.dresses.forEach(dress => {
      const combo = [dress];
      
      // Add shoes
      const suitableShoes = this.findSuitableShoes(dress, categorizedItems.shoes, context);
      if (suitableShoes.length > 0) {
        combo.push(suitableShoes[0]);
      }

      // Add outerwear if weather requires
      if (context.weather && context.weather.temperature < 20) {
        const suitableOuterwear = this.findSuitableOuterwear(dress, categorizedItems.outerwear, context);
        if (suitableOuterwear.length > 0) {
          combo.push(suitableOuterwear[0]);
        }
      }

      // Add accessories
      const accessories = this.selectAccessories(combo, categorizedItems.accessories, context);
      combo.push(...accessories.slice(0, 2)); // Limit to 2 accessories

      combinations.push({ items: combo, baseScore: 0.8 });
    });

    // Top + Bottom combinations
    categorizedItems.tops.forEach(top => {
      categorizedItems.bottoms.forEach(bottom => {
        if (this.isValidTopBottomPair(top, bottom, context)) {
          const combo = [top, bottom];

          // Add shoes
          const suitableShoes = this.findSuitableShoes(top, categorizedItems.shoes, context);
          if (suitableShoes.length > 0) {
            combo.push(suitableShoes[0]);
          }

          // Add outerwear if needed
          if (this.needsOuterwear(context)) {
            const suitableOuterwear = this.findSuitableOuterwear(top, categorizedItems.outerwear, context);
            if (suitableOuterwear.length > 0) {
              combo.push(suitableOuterwear[0]);
            }
          }

          // Add accessories
          const accessories = this.selectAccessories(combo, categorizedItems.accessories, context);
          combo.push(...accessories.slice(0, 2));

          combinations.push({ items: combo, baseScore: 0.7 });
        }
      });
    });

    return combinations;
  }

  private isValidTopBottomPair(
    top: ClothingItemDocument,
    bottom: ClothingItemDocument,
    context: RecommendationContext
  ): boolean {
    // Color compatibility
    if (!this.areColorsCompatible(top.attributes.color, bottom.attributes.color)) {
      return false;
    }

    // Formality level compatibility
    const topFormality = this.getItemFormality(top);
    const bottomFormality = this.getItemFormality(bottom);
    if (Math.abs(topFormality - bottomFormality) > 2) {
      return false;
    }

    // Season compatibility
    if (context.season) {
      const topSeasons = top.attributes.season || [];
      const bottomSeasons = bottom.attributes.season || [];
      if (!topSeasons.includes(context.season) || !bottomSeasons.includes(context.season)) {
        return false;
      }
    }

    return true;
  }

  private areColorsCompatible(color1: string, color2: string): boolean {
    // Define color compatibility rules
    const colorGroups = {
      neutrals: ['black', 'white', 'gray', 'beige', 'brown', 'navy'],
      warm: ['red', 'orange', 'yellow', 'pink'],
      cool: ['blue', 'green', 'purple'],
      earth: ['brown', 'tan', 'olive', 'rust'],
    };

    // Neutrals go with everything
    if (colorGroups.neutrals.includes(color1) || colorGroups.neutrals.includes(color2)) {
      return true;
    }

    // Same color group
    for (const group of Object.values(colorGroups)) {
      if (group.includes(color1) && group.includes(color2)) {
        return true;
      }
    }

    // Specific compatible pairs
    const compatiblePairs = [
      ['blue', 'white'], ['red', 'black'], ['green', 'brown'],
      ['purple', 'gray'], ['yellow', 'navy'], ['pink', 'gray'],
    ];

    return compatiblePairs.some(pair => 
      (pair.includes(color1) && pair.includes(color2))
    );
  }

  private getItemFormality(item: ClothingItemDocument): number {
    // Return formality score 1-5 (1 = very casual, 5 = very formal)
    const formalityMap: { [key: string]: number } = {
      't-shirt': 1,
      'tank-top': 1,
      'shorts': 1,
      'sneakers': 1,
      'hoodie': 1,
      'jeans': 2,
      'sweater': 2,
      'boots': 2,
      'shirt': 3,
      'pants': 3,
      'flats': 3,
      'blouse': 4,
      'blazer': 4,
      'heels': 4,
      'dress': 3, // Can vary
      'suit': 5,
      'coat': 4,
    };

    return formalityMap[item.type] || 3;
  }

  private findSuitableShoes(
    mainItem: ClothingItemDocument,
    shoes: ClothingItemDocument[],
    context: RecommendationContext
  ): ClothingItemDocument[] {
    const mainFormality = this.getItemFormality(mainItem);
    
    return shoes
      .filter(shoe => {
        const shoeFormality = this.getItemFormality(shoe);
        return Math.abs(mainFormality - shoeFormality) <= 1;
      })
      .filter(shoe => this.areColorsCompatible(mainItem.attributes.color, shoe.attributes.color))
      .sort((a, b) => {
        // Prefer shoes that match the season
        const aSeasonMatch = context.season && a.attributes.season?.includes(context.season) ? 1 : 0;
        const bSeasonMatch = context.season && b.attributes.season?.includes(context.season) ? 1 : 0;
        return bSeasonMatch - aSeasonMatch;
      });
  }

  private findSuitableOuterwear(
    mainItem: ClothingItemDocument,
    outerwear: ClothingItemDocument[],
    context: RecommendationContext
  ): ClothingItemDocument[] {
    return outerwear
      .filter(outer => this.areColorsCompatible(mainItem.attributes.color, outer.attributes.color))
      .filter(outer => {
        if (!context.weather) return true;
        
        // Temperature-based filtering
        if (context.weather.temperature > 25 && outer.type === 'coat') return false;
        if (context.weather.temperature < 10 && outer.type === 'cardigan') return false;
        
        return true;
      })
      .sort((a, b) => {
        // Prefer weather-appropriate outerwear
        let aScore = 0;
        let bScore = 0;
        
        if (context.weather) {
          if (context.weather.temperature < 15) {
            if (a.type === 'coat') aScore += 2;
            if (b.type === 'coat') bScore += 2;
          } else if (context.weather.temperature < 20) {
            if (a.type === 'jacket') aScore += 2;
            if (b.type === 'jacket') bScore += 2;
          }
        }
        
        return bScore - aScore;
      });
  }

  private needsOuterwear(context: RecommendationContext): boolean {
    if (!context.weather) return false;
    return context.weather.temperature < 22 || context.weather.precipitation > 0;
  }

  private selectAccessories(
    currentItems: ClothingItemDocument[],
    accessories: ClothingItemDocument[],
    context: RecommendationContext
  ): ClothingItemDocument[] {
    const selectedAccessories: ClothingItemDocument[] = [];
    const usedTypes = new Set<string>();

    // Prioritize accessories based on context
    const priorityOrder = this.getAccessoryPriority(context);

    for (const accessoryType of priorityOrder) {
      const suitable = accessories.filter(acc => 
        acc.type === accessoryType && 
        !usedTypes.has(acc.type) &&
        this.isAccessoryCompatible(acc, currentItems, context)
      );

      if (suitable.length > 0) {
        selectedAccessories.push(suitable[0]);
        usedTypes.add(accessoryType);
      }

      if (selectedAccessories.length >= 2) break;
    }

    return selectedAccessories;
  }

  private getAccessoryPriority(context: RecommendationContext): string[] {
    const base = ['bag', 'belt', 'jewelry', 'hat', 'scarf'];
    
    if (context.weather?.temperature && context.weather.temperature < 15) {
      return ['scarf', 'hat', 'bag', 'belt', 'jewelry'];
    }
    
    if (context.occasion === 'formal' || context.occasion === 'business') {
      return ['belt', 'bag', 'jewelry', 'hat', 'scarf'];
    }
    
    return base;
  }

  private isAccessoryCompatible(
    accessory: ClothingItemDocument,
    currentItems: ClothingItemDocument[],
    context: RecommendationContext
  ): boolean {
    // Check color compatibility with all current items
    return currentItems.every(item => 
      this.areColorsCompatible(accessory.attributes.color, item.attributes.color)
    );
  }

  private scoreOutfitCombination(
    combination: { items: ClothingItemDocument[]; baseScore: number },
    context: RecommendationContext
  ): { items: ClothingItemDocument[]; score: number; reasoning: string } {
    let score = combination.baseScore;
    const reasons: string[] = [];

    // Weather appropriateness
    if (context.weather) {
      const weatherScore = this.calculateWeatherScore(combination.items, context.weather);
      score += weatherScore * 0.3;
      if (weatherScore > 0.7) {
        reasons.push('Perfect for current weather conditions');
      }
    }

    // Color harmony
    const colorScore = this.calculateColorHarmony(combination.items);
    score += colorScore * 0.2;
    if (colorScore > 0.8) {
      reasons.push('Excellent color coordination');
    }

    // Occasion appropriateness
    if (context.occasion) {
      const occasionScore = this.calculateOccasionScore(combination.items, context.occasion);
      score += occasionScore * 0.25;
      if (occasionScore > 0.8) {
        reasons.push(`Perfect for ${context.occasion} occasions`);
      }
    }

    // User preference alignment
    if (context.userPreferences) {
      const prefScore = this.calculatePreferenceScore(combination.items, context.userPreferences);
      score += prefScore * 0.15;
      if (prefScore > 0.7) {
        reasons.push('Matches your style preferences');
      }
    }

    // Freshness (avoid recently worn combinations)
    const freshnessScore = this.calculateFreshnessScore(combination.items);
    score += freshnessScore * 0.1;

    const reasoning = reasons.length > 0 ? reasons.join('. ') : 'A well-balanced outfit combination';

    return {
      items: combination.items,
      score: Math.min(score, 1), // Cap at 1.0
      reasoning,
    };
  }

  private calculateWeatherScore(items: ClothingItemDocument[], weather: WeatherData): number {
    let score = 0;
    let factors = 0;

    // Temperature appropriateness
    const hasOuterwear = items.some(item => ['jacket', 'coat', 'blazer', 'cardigan'].includes(item.type));
    const hasShorts = items.some(item => item.type === 'shorts');
    const hasLongSleeves = items.some(item => ['sweater', 'hoodie', 'jacket'].includes(item.type));

    if (weather.temperature < 15) {
      if (hasOuterwear) score += 0.4;
      if (hasLongSleeves) score += 0.3;
      if (!hasShorts) score += 0.3;
    } else if (weather.temperature > 25) {
      if (!hasOuterwear || items.some(item => item.type === 'cardigan')) score += 0.4;
      if (hasShorts || items.some(item => ['t-shirt', 'tank-top'].includes(item.type))) score += 0.3;
      if (!hasLongSleeves) score += 0.3;
    } else {
      score += 0.7; // Moderate temperature is generally good
    }
    factors++;

    // Precipitation
    if (weather.precipitation > 0) {
      const hasWaterResistant = items.some(item => 
        item.attributes.material?.includes('waterproof') || 
        item.type === 'coat'
      );
      if (hasWaterResistant) score += 0.3;
    } else {
      score += 0.3;
    }
    factors++;

    return factors > 0 ? score / factors : 0.5;
  }

  private calculateColorHarmony(items: ClothingItemDocument[]): number {
    const colors = items.map(item => item.attributes.color);
    let harmonyScore = 0;
    let comparisons = 0;

    for (let i = 0; i < colors.length; i++) {
      for (let j = i + 1; j < colors.length; j++) {
        if (this.areColorsCompatible(colors[i], colors[j])) {
          harmonyScore += 1;
        }
        comparisons++;
      }
    }

    return comparisons > 0 ? harmonyScore / comparisons : 0.5;
  }

  private calculateOccasionScore(items: ClothingItemDocument[], occasion: string): number {
    const occasionFormality: { [key: string]: number } = {
      'casual': 2,
      'work': 4,
      'business': 4,
      'formal': 5,
      'party': 3,
      'date': 3,
      'workout': 1,
      'travel': 2,
    };

    const targetFormality = occasionFormality[occasion] || 3;
    const avgFormality = items.reduce((sum, item) => sum + this.getItemFormality(item), 0) / items.length;
    
    // Score based on how close the average formality is to target
    const formalityDiff = Math.abs(avgFormality - targetFormality);
    return Math.max(0, 1 - (formalityDiff / 4));
  }

  private calculatePreferenceScore(
    items: ClothingItemDocument[],
    preferences: NonNullable<RecommendationContext['userPreferences']>
  ): number {
    let score = 0;
    let factors = 0;

    // Preferred colors
    if (preferences.preferredColors && preferences.preferredColors.length > 0) {
      const hasPreferredColor = items.some(item => 
        preferences.preferredColors!.includes(item.attributes.color)
      );
      if (hasPreferredColor) score += 0.5;
      factors++;
    }

    // Avoid colors
    if (preferences.avoidColors && preferences.avoidColors.length > 0) {
      const hasAvoidedColor = items.some(item => 
        preferences.avoidColors!.includes(item.attributes.color)
      );
      if (!hasAvoidedColor) score += 0.5;
      factors++;
    }

    return factors > 0 ? score / factors : 0.5;
  }

  private calculateFreshnessScore(items: ClothingItemDocument[]): number {
    // This would ideally check against recently worn outfits
    // For now, return a base score
    return 0.7;
  }

  private generateOutfitTags(items: ClothingItemDocument[], context: RecommendationContext): string[] {
    const tags: string[] = [];

    // Add context-based tags
    if (context.occasion) tags.push(context.occasion);
    if (context.season) tags.push(context.season);

    // Add style tags based on items
    const hasJeans = items.some(item => item.type === 'jeans');
    const hasDress = items.some(item => item.type === 'dress');
    const hasBlazer = items.some(item => item.type === 'blazer');
    const hasSneakers = items.some(item => item.type === 'sneakers');

    if (hasJeans && hasSneakers) tags.push('casual');
    if (hasBlazer) tags.push('professional');
    if (hasDress) tags.push('feminine');

    // Add color-based tags
    const colors = items.map(item => item.attributes.color);
    const uniqueColors = [...new Set(colors)];
    if (uniqueColors.length === 1) tags.push('monochromatic');
    if (uniqueColors.includes('black') && uniqueColors.includes('white')) tags.push('classic');

    return tags;
  }

  private inferMoodFromOutfit(items: ClothingItemDocument[]): string {
    const colors = items.map(item => item.attributes.color);
    const types = items.map(item => item.type);

    if (colors.includes('black') && types.includes('dress')) return 'elegant';
    if (colors.includes('red') || colors.includes('pink')) return 'bold';
    if (types.includes('jeans') && types.includes('t-shirt')) return 'relaxed';
    if (types.includes('blazer')) return 'confident';
    if (colors.every(color => ['beige', 'white', 'cream', 'tan'].includes(color))) return 'serene';

    return 'balanced';
  }

  async recordFeedback(
    recommendationId: string,
    userId: string,
    feedback: Omit<RecommendationFeedback, 'recommendationId' | 'userId' | 'timestamp'>
  ): Promise<void> {
    const recommendation = this.recommendations.get(recommendationId);
    if (!recommendation) {
      throw new Error('Recommendation not found');
    }

    const userFeedback: RecommendationFeedback = {
      recommendationId,
      userId,
      ...feedback,
      timestamp: new Date(),
    };

    if (!this.userFeedback.has(userId)) {
      this.userFeedback.set(userId, []);
    }
    this.userFeedback.get(userId)!.push(userFeedback);

    console.log(`Recorded feedback for recommendation ${recommendationId}: ${feedback.feedback}`);
  }

  async getUserRecommendations(userId: string): Promise<OutfitRecommendation[]> {
    // This would typically be stored in database
    // For now, return from memory
    return Array.from(this.recommendations.values())
      .filter(rec => rec.items.every(item => item.userId.toString() === userId))
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  }

  getUserFeedbackStats(userId: string): {
    totalFeedback: number;
    likes: number;
    dislikes: number;
    worn: number;
    averageRating: number;
  } {
    const feedback = this.userFeedback.get(userId) || [];
    
    return {
      totalFeedback: feedback.length,
      likes: feedback.filter(f => f.feedback === 'like' || f.feedback === 'love').length,
      dislikes: feedback.filter(f => f.feedback === 'dislike' || f.feedback === 'not_for_me').length,
      worn: feedback.filter(f => f.worn).length,
      averageRating: feedback.length > 0 ? 
        feedback.reduce((sum, f) => sum + f.rating, 0) / feedback.length : 0,
    };
  }
}

export const outfitRecommendationService = new OutfitRecommendationService();