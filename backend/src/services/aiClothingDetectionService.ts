import axios from 'axios';

export interface ClothingAttributes {
  type: string;
  category: string;
  color: string;
  material?: string;
  pattern?: string;
  style?: string;
  season?: string[];
  formality?: 'casual' | 'formal' | 'semi-formal';
}

export interface AIDetectionResult {
  attributes: ClothingAttributes;
  confidence: number;
  reasoning: string;
  suggestions: string[];
  tags: string[];
}

export interface AIDetectionOptions {
  includeRecommendations?: boolean;
  detailLevel?: 'basic' | 'detailed' | 'comprehensive';
  focusAreas?: string[];
}

class AIClothingDetectionService {
  private grokApiKey: string;
  private grokApiUrl = 'https://api.x.ai/v1/chat/completions';

  constructor() {
    this.grokApiKey = process.env.GROK_API_KEY || '';
  }

  async detectClothingAttributes(
    imageBuffer: Buffer,
    options: AIDetectionOptions = {}
  ): Promise<AIDetectionResult> {
    if (!this.grokApiKey) {
      console.warn('Grok AI API key not configured, using fallback detection');
      return this.fallbackDetection(imageBuffer);
    }

    try {
      // Convert image to base64
      const base64Image = imageBuffer.toString('base64');
      const imageDataUrl = `data:image/jpeg;base64,${base64Image}`;

      const prompt = this.buildDetectionPrompt(options);

      const response = await axios.post(
        this.grokApiUrl,
        {
          model: 'grok-vision-beta',
          messages: [
            {
              role: 'user',
              content: [
                {
                  type: 'text',
                  text: prompt,
                },
                {
                  type: 'image_url',
                  image_url: {
                    url: imageDataUrl,
                  },
                },
              ],
            },
          ],
          max_tokens: 1000,
          temperature: 0.3,
        },
        {
          headers: {
            'Authorization': `Bearer ${this.grokApiKey}`,
            'Content-Type': 'application/json',
          },
          timeout: 30000,
        }
      );

      const aiResponse = response.data.choices[0].message.content;
      return this.parseAIResponse(aiResponse);

    } catch (error: any) {
      console.error('AI clothing detection error:', error.response?.data || error.message);
      
      // Fallback to basic detection
      return this.fallbackDetection(imageBuffer);
    }
  }

  private buildDetectionPrompt(options: AIDetectionOptions): string {
    const detailLevel = options.detailLevel || 'detailed';
    const includeRecommendations = options.includeRecommendations !== false;

    let prompt = `Analyze this clothing item image and provide detailed information about its attributes. 

Please respond with a JSON object containing the following structure:
{
  "attributes": {
    "type": "shirt|pants|dress|jacket|shoes|accessories|other",
    "category": "casual|formal|sports|sleepwear|underwear|outerwear",
    "color": "primary color name",
    "material": "fabric/material type if identifiable",
    "pattern": "solid|striped|floral|geometric|plaid|other pattern",
    "style": "specific style description",
    "season": ["spring", "summer", "fall", "winter"],
    "formality": "casual|formal|semi-formal"
  },
  "confidence": 0.85,
  "reasoning": "Brief explanation of your analysis",
  "suggestions": ["improvement suggestions"],
  "tags": ["relevant tags for organization"]
}

Focus on:
- Accurate clothing type identification
- Primary and secondary colors
- Fabric texture and material if visible
- Pattern recognition
- Style and formality level
- Seasonal appropriateness`;

    if (detailLevel === 'comprehensive') {
      prompt += `
- Brand identification if visible
- Specific garment details (collar type, sleeve length, etc.)
- Condition assessment
- Styling recommendations`;
    }

    if (includeRecommendations) {
      prompt += `
- Outfit pairing suggestions
- Care instructions if determinable
- Occasion recommendations`;
    }

    if (options.focusAreas && options.focusAreas.length > 0) {
      prompt += `\n\nPay special attention to: ${options.focusAreas.join(', ')}`;
    }

    prompt += `\n\nProvide your response as valid JSON only, no additional text.`;

    return prompt;
  }

  private parseAIResponse(aiResponse: string): AIDetectionResult {
    try {
      // Clean up the response to extract JSON
      let jsonStr = aiResponse.trim();
      
      // Remove markdown code blocks if present
      if (jsonStr.startsWith('```json')) {
        jsonStr = jsonStr.replace(/```json\n?/, '').replace(/\n?```$/, '');
      } else if (jsonStr.startsWith('```')) {
        jsonStr = jsonStr.replace(/```\n?/, '').replace(/\n?```$/, '');
      }

      const parsed = JSON.parse(jsonStr);

      // Validate and normalize the response
      return {
        attributes: {
          type: this.normalizeType(parsed.attributes?.type || 'other'),
          category: this.normalizeCategory(parsed.attributes?.category || 'casual'),
          color: parsed.attributes?.color || 'unknown',
          material: parsed.attributes?.material || undefined,
          pattern: parsed.attributes?.pattern || undefined,
          style: parsed.attributes?.style || undefined,
          season: Array.isArray(parsed.attributes?.season) ? parsed.attributes.season : [],
          formality: parsed.attributes?.formality || 'casual',
        },
        confidence: Math.min(Math.max(parsed.confidence || 0.5, 0), 1),
        reasoning: parsed.reasoning || 'AI analysis completed',
        suggestions: Array.isArray(parsed.suggestions) ? parsed.suggestions : [],
        tags: Array.isArray(parsed.tags) ? parsed.tags : [],
      };

    } catch (error) {
      console.error('Failed to parse AI response:', error);
      console.log('Raw AI response:', aiResponse);
      
      // Return a basic fallback result
      return {
        attributes: {
          type: 'other',
          category: 'casual',
          color: 'unknown',
          season: [],
          formality: 'casual',
        },
        confidence: 0.1,
        reasoning: 'Failed to parse AI response',
        suggestions: ['Please try uploading a clearer image'],
        tags: ['needs-review'],
      };
    }
  }

  private normalizeType(type: string): string {
    const validTypes = ['shirt', 'pants', 'dress', 'jacket', 'shoes', 'accessories', 'other'];
    const normalized = type.toLowerCase();
    
    // Map common variations
    const typeMap: Record<string, string> = {
      'top': 'shirt',
      'blouse': 'shirt',
      'tee': 'shirt',
      't-shirt': 'shirt',
      'sweater': 'shirt',
      'hoodie': 'shirt',
      'trousers': 'pants',
      'jeans': 'pants',
      'shorts': 'pants',
      'skirt': 'dress',
      'coat': 'jacket',
      'blazer': 'jacket',
      'cardigan': 'jacket',
      'sneakers': 'shoes',
      'boots': 'shoes',
      'sandals': 'shoes',
      'bag': 'accessories',
      'hat': 'accessories',
      'scarf': 'accessories',
    };

    return typeMap[normalized] || (validTypes.includes(normalized) ? normalized : 'other');
  }

  private normalizeCategory(category: string): string {
    const validCategories = ['casual', 'formal', 'sports', 'sleepwear', 'underwear', 'outerwear'];
    const normalized = category.toLowerCase();
    
    // Map common variations
    const categoryMap: Record<string, string> = {
      'business': 'formal',
      'dressy': 'formal',
      'athletic': 'sports',
      'workout': 'sports',
      'activewear': 'sports',
      'loungewear': 'sleepwear',
      'nightwear': 'sleepwear',
      'intimate': 'underwear',
      'lingerie': 'underwear',
      'outer': 'outerwear',
      'winter': 'outerwear',
    };

    return categoryMap[normalized] || (validCategories.includes(normalized) ? normalized : 'casual');
  }

  private async fallbackDetection(imageBuffer: Buffer): Promise<AIDetectionResult> {
    // Basic fallback detection using image analysis
    // This is a simplified version that could be enhanced with local ML models
    
    try {
      // Analyze image properties for basic detection
      const sharp = await import('sharp');
      const metadata = await sharp.default(imageBuffer).metadata();
      const stats = await sharp.default(imageBuffer).stats();

      // Basic color detection from image statistics
      let dominantColor = 'unknown';
      if (stats.channels && stats.channels.length >= 3) {
        const [r, g, b] = stats.channels.map(c => c.mean);
        dominantColor = this.getDominantColorName(r, g, b);
      }

      // Basic type detection based on aspect ratio
      let type = 'other';
      if (metadata.width && metadata.height) {
        const aspectRatio = metadata.width / metadata.height;
        if (aspectRatio > 1.2) {
          type = 'pants'; // Wide items are likely pants
        } else if (aspectRatio < 0.8) {
          type = 'dress'; // Tall items might be dresses
        } else {
          type = 'shirt'; // Square-ish items are likely shirts
        }
      }

      return {
        attributes: {
          type,
          category: 'casual',
          color: dominantColor,
          season: ['spring', 'summer', 'fall', 'winter'],
          formality: 'casual',
        },
        confidence: 0.3,
        reasoning: 'Basic fallback detection based on image properties',
        suggestions: [
          'For better accuracy, ensure good lighting and clear image',
          'Consider manual tagging for precise attributes',
        ],
        tags: ['auto-detected', 'needs-review'],
      };

    } catch (error) {
      console.error('Fallback detection error:', error);
      
      return {
        attributes: {
          type: 'other',
          category: 'casual',
          color: 'unknown',
          season: [],
          formality: 'casual',
        },
        confidence: 0.1,
        reasoning: 'Fallback detection failed',
        suggestions: ['Please add attributes manually'],
        tags: ['manual-tagging-required'],
      };
    }
  }

  private getDominantColorName(r: number, g: number, b: number): string {
    // Simple color name mapping based on RGB values
    const colors = [
      { name: 'black', r: 0, g: 0, b: 0 },
      { name: 'white', r: 255, g: 255, b: 255 },
      { name: 'red', r: 255, g: 0, b: 0 },
      { name: 'green', r: 0, g: 255, b: 0 },
      { name: 'blue', r: 0, g: 0, b: 255 },
      { name: 'yellow', r: 255, g: 255, b: 0 },
      { name: 'purple', r: 128, g: 0, b: 128 },
      { name: 'orange', r: 255, g: 165, b: 0 },
      { name: 'pink', r: 255, g: 192, b: 203 },
      { name: 'brown', r: 165, g: 42, b: 42 },
      { name: 'gray', r: 128, g: 128, b: 128 },
    ];

    let closestColor = 'unknown';
    let minDistance = Infinity;

    for (const color of colors) {
      const distance = Math.sqrt(
        Math.pow(r - color.r, 2) +
        Math.pow(g - color.g, 2) +
        Math.pow(b - color.b, 2)
      );

      if (distance < minDistance) {
        minDistance = distance;
        closestColor = color.name;
      }
    }

    return closestColor;
  }

  async batchDetectAttributes(
    images: { buffer: Buffer; id: string }[],
    options: AIDetectionOptions = {}
  ): Promise<{ id: string; result: AIDetectionResult }[]> {
    const results = [];
    
    // Process images in batches to avoid rate limiting
    const batchSize = 3;
    for (let i = 0; i < images.length; i += batchSize) {
      const batch = images.slice(i, i + batchSize);
      
      const batchPromises = batch.map(async (image) => ({
        id: image.id,
        result: await this.detectClothingAttributes(image.buffer, options),
      }));

      const batchResults = await Promise.all(batchPromises);
      results.push(...batchResults);

      // Add delay between batches to respect rate limits
      if (i + batchSize < images.length) {
        await new Promise(resolve => setTimeout(resolve, 1000));
      }
    }

    return results;
  }
}

export const aiClothingDetectionService = new AIClothingDetectionService();