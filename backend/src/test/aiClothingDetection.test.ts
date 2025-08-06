import { describe, it, expect, vi, beforeEach } from 'vitest';
import { aiClothingDetectionService } from '../services/aiClothingDetectionService.js';

// Mock axios for Grok AI API calls
vi.mock('axios', () => ({
  default: {
    post: vi.fn(),
  },
}));

describe('AI Clothing Detection Service', () => {
  let mockImageBuffer: Buffer;

  beforeEach(() => {
    mockImageBuffer = Buffer.from('mock image data');
    vi.clearAllMocks();
  });

  describe('detectClothingAttributes', () => {
    it('should use fallback detection when API key is not configured', async () => {
      // Temporarily remove API key
      const originalApiKey = process.env.GROK_API_KEY;
      delete process.env.GROK_API_KEY;

      const result = await aiClothingDetectionService.detectClothingAttributes(mockImageBuffer);

      expect(result.confidence).toBeLessThan(0.5);
      expect(result.reasoning).toContain('fallback');
      expect(result.attributes.type).toBeDefined();
      expect(result.attributes.category).toBeDefined();
      expect(result.attributes.color).toBeDefined();

      // Restore API key
      if (originalApiKey) {
        process.env.GROK_API_KEY = originalApiKey;
      }
    });

    it('should handle API errors gracefully', async () => {
      process.env.GROK_API_KEY = 'test-api-key';

      const axios = await import('axios');
      vi.mocked(axios.default.post).mockRejectedValue({
        response: { status: 429, data: 'Rate limit exceeded' }
      });

      const result = await aiClothingDetectionService.detectClothingAttributes(mockImageBuffer);

      expect(result.confidence).toBeLessThan(0.5);
      expect(result.reasoning).toContain('fallback');
    });

    it('should process successful AI response', async () => {
      process.env.GROK_API_KEY = 'test-api-key';

      const mockAIResponse = {
        data: {
          choices: [{
            message: {
              content: JSON.stringify({
                attributes: {
                  type: 'shirt',
                  category: 'casual',
                  color: 'blue',
                  material: 'cotton',
                  pattern: 'solid',
                  style: 'button-down',
                  season: ['spring', 'summer'],
                  formality: 'casual'
                },
                confidence: 0.85,
                reasoning: 'This appears to be a casual blue cotton shirt',
                suggestions: ['Great for everyday wear'],
                tags: ['casual', 'everyday', 'comfortable']
              })
            }
          }]
        }
      };

      const axios = await import('axios');
      vi.mocked(axios.default.post).mockResolvedValue(mockAIResponse);

      const result = await aiClothingDetectionService.detectClothingAttributes(mockImageBuffer);

      expect(result.attributes.type).toBe('shirt');
      expect(result.attributes.category).toBe('casual');
      expect(result.attributes.color).toBe('blue');
      expect(result.attributes.material).toBe('cotton');
      expect(result.confidence).toBe(0.85);
      expect(result.reasoning).toContain('casual blue cotton shirt');
      expect(result.tags).toContain('casual');
    });

    it('should handle malformed AI response', async () => {
      process.env.GROK_API_KEY = 'test-api-key';

      const mockAIResponse = {
        data: {
          choices: [{
            message: {
              content: 'This is not valid JSON'
            }
          }]
        }
      };

      const axios = await import('axios');
      vi.mocked(axios.default.post).mockResolvedValue(mockAIResponse);

      const result = await aiClothingDetectionService.detectClothingAttributes(mockImageBuffer);

      expect(result.confidence).toBe(0.1);
      expect(result.reasoning).toContain('Failed to parse');
      expect(result.attributes.type).toBe('other');
    });

    it('should normalize clothing types correctly', async () => {
      process.env.GROK_API_KEY = 'test-api-key';

      const testCases = [
        { input: 'blouse', expected: 'shirt' },
        { input: 'jeans', expected: 'pants' },
        { input: 'sneakers', expected: 'shoes' },
        { input: 'blazer', expected: 'jacket' },
        { input: 'unknown-type', expected: 'other' },
      ];

      for (const testCase of testCases) {
        const mockResponse = {
          data: {
            choices: [{
              message: {
                content: JSON.stringify({
                  attributes: { type: testCase.input, category: 'casual', color: 'blue' },
                  confidence: 0.8,
                  reasoning: 'Test',
                  suggestions: [],
                  tags: []
                })
              }
            }]
          }
        };

        const axios = await import('axios');
        vi.mocked(axios.default.post).mockResolvedValue(mockResponse);

        const result = await aiClothingDetectionService.detectClothingAttributes(mockImageBuffer);
        expect(result.attributes.type).toBe(testCase.expected);
      }
    });

    it('should normalize categories correctly', async () => {
      process.env.GROK_API_KEY = 'test-api-key';

      const testCases = [
        { input: 'business', expected: 'formal' },
        { input: 'athletic', expected: 'sports' },
        { input: 'loungewear', expected: 'sleepwear' },
        { input: 'unknown-category', expected: 'casual' },
      ];

      for (const testCase of testCases) {
        const mockResponse = {
          data: {
            choices: [{
              message: {
                content: JSON.stringify({
                  attributes: { type: 'shirt', category: testCase.input, color: 'blue' },
                  confidence: 0.8,
                  reasoning: 'Test',
                  suggestions: [],
                  tags: []
                })
              }
            }]
          }
        };

        const axios = await import('axios');
        vi.mocked(axios.default.post).mockResolvedValue(mockResponse);

        const result = await aiClothingDetectionService.detectClothingAttributes(mockImageBuffer);
        expect(result.attributes.category).toBe(testCase.expected);
      }
    });

    it('should handle different detail levels', async () => {
      process.env.GROK_API_KEY = 'test-api-key';

      const axios = await import('axios');
      const mockPost = vi.mocked(axios.default.post);
      
      mockPost.mockResolvedValue({
        data: {
          choices: [{
            message: {
              content: JSON.stringify({
                attributes: { type: 'shirt', category: 'casual', color: 'blue' },
                confidence: 0.8,
                reasoning: 'Test',
                suggestions: [],
                tags: []
              })
            }
          }]
        }
      });

      // Test basic detail level
      await aiClothingDetectionService.detectClothingAttributes(mockImageBuffer, {
        detailLevel: 'basic'
      });

      // Test comprehensive detail level
      await aiClothingDetectionService.detectClothingAttributes(mockImageBuffer, {
        detailLevel: 'comprehensive'
      });

      expect(mockPost).toHaveBeenCalledTimes(2);
      
      // Check that comprehensive level includes more detailed prompts
      const comprehensiveCall = mockPost.mock.calls[1][1];
      expect(comprehensiveCall.messages[0].content[0].text).toContain('Brand identification');
    });
  });

  describe('batchDetectAttributes', () => {
    it('should process multiple images in batches', async () => {
      process.env.GROK_API_KEY = 'test-api-key';

      const images = [
        { buffer: Buffer.from('image1'), id: 'item1' },
        { buffer: Buffer.from('image2'), id: 'item2' },
        { buffer: Buffer.from('image3'), id: 'item3' },
      ];

      const mockResponse = {
        data: {
          choices: [{
            message: {
              content: JSON.stringify({
                attributes: { type: 'shirt', category: 'casual', color: 'blue' },
                confidence: 0.8,
                reasoning: 'Test',
                suggestions: [],
                tags: []
              })
            }
          }]
        }
      };

      const axios = await import('axios');
      vi.mocked(axios.default.post).mockResolvedValue(mockResponse);

      const results = await aiClothingDetectionService.batchDetectAttributes(images);

      expect(results).toHaveLength(3);
      expect(results[0].id).toBe('item1');
      expect(results[1].id).toBe('item2');
      expect(results[2].id).toBe('item3');
      expect(results.every(r => r.result.attributes.type === 'shirt')).toBe(true);
    });

    it('should handle batch processing errors gracefully', async () => {
      process.env.GROK_API_KEY = 'test-api-key';

      const images = [
        { buffer: Buffer.from('image1'), id: 'item1' },
        { buffer: Buffer.from('image2'), id: 'item2' },
      ];

      const axios = await import('axios');
      vi.mocked(axios.default.post)
        .mockResolvedValueOnce({
          data: {
            choices: [{
              message: {
                content: JSON.stringify({
                  attributes: { type: 'shirt', category: 'casual', color: 'blue' },
                  confidence: 0.8,
                  reasoning: 'Success',
                  suggestions: [],
                  tags: []
                })
              }
            }]
          }
        })
        .mockRejectedValueOnce(new Error('API Error'));

      const results = await aiClothingDetectionService.batchDetectAttributes(images);

      expect(results).toHaveLength(2);
      expect(results[0].result.reasoning).toBe('Success');
      expect(results[1].result.reasoning).toContain('fallback');
    });
  });

  describe('fallback detection', () => {
    it('should provide basic color detection', async () => {
      // Mock sharp for fallback detection
      const mockMetadata = { width: 400, height: 600, format: 'jpeg' };
      const mockStats = {
        channels: [
          { mean: 255 }, // High red
          { mean: 100 }, // Medium green  
          { mean: 50 },  // Low blue
        ]
      };

      // We need to mock the sharp import since it's dynamically imported
      vi.doMock('sharp', () => ({
        default: vi.fn(() => ({
          metadata: vi.fn().mockResolvedValue(mockMetadata),
          stats: vi.fn().mockResolvedValue(mockStats),
        }))
      }));

      delete process.env.GROK_API_KEY;

      const result = await aiClothingDetectionService.detectClothingAttributes(mockImageBuffer);

      expect(result.attributes.color).toBeDefined();
      expect(result.attributes.type).toBeDefined();
      expect(result.confidence).toBeLessThan(0.5);
      expect(result.reasoning).toContain('fallback');
    });
  });
});