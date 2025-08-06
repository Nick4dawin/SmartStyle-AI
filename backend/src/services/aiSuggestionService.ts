import { ClothingItem, ClothingItemDocument } from '../models/ClothingItem.js';
import { aiClothingDetectionService, AIDetectionResult } from './aiClothingDetectionService.js';

export interface AISuggestion {
  id: string;
  itemId: string;
  userId: string;
  type: 'attribute' | 'tag' | 'category' | 'style';
  field: string;
  currentValue: any;
  suggestedValue: any;
  confidence: number;
  reasoning: string;
  status: 'pending' | 'accepted' | 'rejected' | 'ignored';
  createdAt: Date;
  reviewedAt?: Date;
}

export interface UserFeedback {
  suggestionId: string;
  userId: string;
  action: 'accept' | 'reject' | 'modify';
  modifiedValue?: any;
  feedback?: string;
  timestamp: Date;
}

class AISuggestionService {
  private suggestions = new Map<string, AISuggestion>();
  private userFeedback = new Map<string, UserFeedback[]>();

  async generateSuggestionsForItem(
    itemId: string,
    userId: string,
    imageBuffer: Buffer
  ): Promise<AISuggestion[]> {
    try {
      // Get current item data
      const item = await ClothingItem.findById(itemId);
      if (!item || item.userId.toString() !== userId) {
        throw new Error('Item not found or access denied');
      }

      // Get AI detection results
      const aiResult = await aiClothingDetectionService.detectClothingAttributes(
        imageBuffer,
        { detailLevel: 'comprehensive', includeRecommendations: true }
      );

      const suggestions: AISuggestion[] = [];

      // Generate attribute suggestions
      suggestions.push(...this.generateAttributeSuggestions(item, aiResult, userId));
      
      // Generate tag suggestions
      suggestions.push(...this.generateTagSuggestions(item, aiResult, userId));
      
      // Generate category suggestions
      suggestions.push(...this.generateCategorySuggestions(item, aiResult, userId));

      // Store suggestions
      suggestions.forEach(suggestion => {
        this.suggestions.set(suggestion.id, suggestion);
      });

      return suggestions;

    } catch (error) {
      console.error('Failed to generate AI suggestions:', error);
      throw error;
    }
  }

  private generateAttributeSuggestions(
    item: ClothingItemDocument,
    aiResult: AIDetectionResult,
    userId: string
  ): AISuggestion[] {
    const suggestions: AISuggestion[] = [];

    // Type suggestion
    if (aiResult.attributes.type !== item.type && aiResult.confidence > 0.7) {
      suggestions.push({
        id: `${item._id}_type_${Date.now()}`,
        itemId: item._id.toString(),
        userId,
        type: 'attribute',
        field: 'type',
        currentValue: item.type,
        suggestedValue: aiResult.attributes.type,
        confidence: aiResult.confidence,
        reasoning: `AI detected this as a ${aiResult.attributes.type} with ${Math.round(aiResult.confidence * 100)}% confidence`,
        status: 'pending',
        createdAt: new Date(),
      });
    }

    // Color suggestion
    if (aiResult.attributes.color !== item.attributes.color && aiResult.confidence > 0.6) {
      suggestions.push({
        id: `${item._id}_color_${Date.now()}`,
        itemId: item._id.toString(),
        userId,
        type: 'attribute',
        field: 'attributes.color',
        currentValue: item.attributes.color,
        suggestedValue: aiResult.attributes.color,
        confidence: aiResult.confidence,
        reasoning: `AI identified the primary color as ${aiResult.attributes.color}`,
        status: 'pending',
        createdAt: new Date(),
      });
    }

    // Material suggestion
    if (aiResult.attributes.material && 
        aiResult.attributes.material !== item.attributes.material && 
        aiResult.confidence > 0.5) {
      suggestions.push({
        id: `${item._id}_material_${Date.now()}`,
        itemId: item._id.toString(),
        userId,
        type: 'attribute',
        field: 'attributes.material',
        currentValue: item.attributes.material,
        suggestedValue: aiResult.attributes.material,
        confidence: aiResult.confidence,
        reasoning: `AI detected material as ${aiResult.attributes.material}`,
        status: 'pending',
        createdAt: new Date(),
      });
    }

    // Pattern suggestion
    if (aiResult.attributes.pattern && 
        aiResult.attributes.pattern !== item.attributes.pattern && 
        aiResult.confidence > 0.6) {
      suggestions.push({
        id: `${item._id}_pattern_${Date.now()}`,
        itemId: item._id.toString(),
        userId,
        type: 'attribute',
        field: 'attributes.pattern',
        currentValue: item.attributes.pattern,
        suggestedValue: aiResult.attributes.pattern,
        confidence: aiResult.confidence,
        reasoning: `AI identified pattern as ${aiResult.attributes.pattern}`,
        status: 'pending',
        createdAt: new Date(),
      });
    }

    // Season suggestions
    if (aiResult.attributes.season && aiResult.attributes.season.length > 0) {
      const currentSeasons = item.attributes.season || [];
      const suggestedSeasons = aiResult.attributes.season;
      
      // Check if there are new seasons to suggest
      const newSeasons = suggestedSeasons.filter(season => !currentSeasons.includes(season));
      if (newSeasons.length > 0 && aiResult.confidence > 0.5) {
        suggestions.push({
          id: `${item._id}_season_${Date.now()}`,
          itemId: item._id.toString(),
          userId,
          type: 'attribute',
          field: 'attributes.season',
          currentValue: currentSeasons,
          suggestedValue: [...currentSeasons, ...newSeasons],
          confidence: aiResult.confidence,
          reasoning: `AI suggests adding seasons: ${newSeasons.join(', ')}`,
          status: 'pending',
          createdAt: new Date(),
        });
      }
    }

    return suggestions;
  }

  private generateTagSuggestions(
    item: ClothingItemDocument,
    aiResult: AIDetectionResult,
    userId: string
  ): AISuggestion[] {
    const suggestions: AISuggestion[] = [];

    if (aiResult.tags && aiResult.tags.length > 0) {
      const currentTags = item.tags || [];
      const suggestedTags = aiResult.tags.filter(tag => !currentTags.includes(tag));

      if (suggestedTags.length > 0 && aiResult.confidence > 0.4) {
        suggestions.push({
          id: `${item._id}_tags_${Date.now()}`,
          itemId: item._id.toString(),
          userId,
          type: 'tag',
          field: 'tags',
          currentValue: currentTags,
          suggestedValue: [...currentTags, ...suggestedTags],
          confidence: aiResult.confidence,
          reasoning: `AI suggests adding tags: ${suggestedTags.join(', ')}`,
          status: 'pending',
          createdAt: new Date(),
        });
      }
    }

    return suggestions;
  }

  private generateCategorySuggestions(
    item: ClothingItemDocument,
    aiResult: AIDetectionResult,
    userId: string
  ): AISuggestion[] {
    const suggestions: AISuggestion[] = [];

    // Category suggestion
    if (aiResult.attributes.category !== item.category && aiResult.confidence > 0.7) {
      suggestions.push({
        id: `${item._id}_category_${Date.now()}`,
        itemId: item._id.toString(),
        userId,
        type: 'category',
        field: 'category',
        currentValue: item.category,
        suggestedValue: aiResult.attributes.category,
        confidence: aiResult.confidence,
        reasoning: `AI categorized this as ${aiResult.attributes.category} based on style and formality`,
        status: 'pending',
        createdAt: new Date(),
      });
    }

    return suggestions;
  }

  async getUserSuggestions(userId: string, status?: string): Promise<AISuggestion[]> {
    const userSuggestions = Array.from(this.suggestions.values())
      .filter(suggestion => suggestion.userId === userId);

    if (status) {
      return userSuggestions.filter(suggestion => suggestion.status === status);
    }

    return userSuggestions;
  }

  async getItemSuggestions(itemId: string, userId: string): Promise<AISuggestion[]> {
    return Array.from(this.suggestions.values())
      .filter(suggestion => 
        suggestion.itemId === itemId && 
        suggestion.userId === userId
      );
  }

  async processFeedback(
    suggestionId: string,
    userId: string,
    feedback: Omit<UserFeedback, 'suggestionId' | 'userId' | 'timestamp'>
  ): Promise<void> {
    const suggestion = this.suggestions.get(suggestionId);
    if (!suggestion || suggestion.userId !== userId) {
      throw new Error('Suggestion not found or access denied');
    }

    // Record feedback
    const userFeedback: UserFeedback = {
      suggestionId,
      userId,
      ...feedback,
      timestamp: new Date(),
    };

    if (!this.userFeedback.has(userId)) {
      this.userFeedback.set(userId, []);
    }
    this.userFeedback.get(userId)!.push(userFeedback);

    // Update suggestion status
    suggestion.status = feedback.action === 'accept' ? 'accepted' : 
                      feedback.action === 'reject' ? 'rejected' : 'pending';
    suggestion.reviewedAt = new Date();

    // Apply changes if accepted
    if (feedback.action === 'accept' || feedback.action === 'modify') {
      await this.applySuggestion(suggestion, feedback.modifiedValue);
    }
  }

  private async applySuggestion(suggestion: AISuggestion, modifiedValue?: any): Promise<void> {
    try {
      const item = await ClothingItem.findById(suggestion.itemId);
      if (!item) return;

      const valueToApply = modifiedValue || suggestion.suggestedValue;

      // Apply the suggestion based on field type
      if (suggestion.field.includes('.')) {
        // Nested field (e.g., 'attributes.color')
        const [parent, child] = suggestion.field.split('.');
        if (parent === 'attributes') {
          (item.attributes as any)[child] = valueToApply;
        }
      } else {
        // Direct field
        (item as any)[suggestion.field] = valueToApply;
      }

      // Update AI generated info
      if (!item.aiGenerated) {
        item.aiGenerated = { autoTags: [], confidence: 0 };
      }
      item.aiGenerated.confidence = Math.max(
        item.aiGenerated.confidence,
        suggestion.confidence
      );

      await item.save();
      console.log(`Applied AI suggestion for item ${suggestion.itemId}: ${suggestion.field} = ${valueToApply}`);

    } catch (error) {
      console.error('Failed to apply suggestion:', error);
      throw error;
    }
  }

  async batchProcessSuggestions(
    suggestionIds: string[],
    userId: string,
    action: 'accept' | 'reject'
  ): Promise<{ processed: number; failed: number }> {
    let processed = 0;
    let failed = 0;

    for (const suggestionId of suggestionIds) {
      try {
        await this.processFeedback(suggestionId, userId, { action });
        processed++;
      } catch (error) {
        console.error(`Failed to process suggestion ${suggestionId}:`, error);
        failed++;
      }
    }

    return { processed, failed };
  }

  getUserFeedbackHistory(userId: string): UserFeedback[] {
    return this.userFeedback.get(userId) || [];
  }

  getAIAccuracyStats(userId: string): {
    totalSuggestions: number;
    acceptedSuggestions: number;
    rejectedSuggestions: number;
    accuracyRate: number;
  } {
    const userSuggestions = this.getUserSuggestions(userId);
    const reviewedSuggestions = userSuggestions.filter(s => s.status !== 'pending');
    const acceptedSuggestions = userSuggestions.filter(s => s.status === 'accepted');

    return {
      totalSuggestions: userSuggestions.length,
      acceptedSuggestions: acceptedSuggestions.length,
      rejectedSuggestions: userSuggestions.filter(s => s.status === 'rejected').length,
      accuracyRate: reviewedSuggestions.length > 0 ? 
        acceptedSuggestions.length / reviewedSuggestions.length : 0,
    };
  }

  // Clean up old suggestions
  cleanupOldSuggestions(olderThanDays = 30): void {
    const cutoffTime = new Date(Date.now() - olderThanDays * 24 * 60 * 60 * 1000);
    
    for (const [id, suggestion] of this.suggestions.entries()) {
      if (suggestion.createdAt < cutoffTime && 
          (suggestion.status === 'accepted' || suggestion.status === 'rejected')) {
        this.suggestions.delete(id);
      }
    }
  }
}

export const aiSuggestionService = new AISuggestionService();