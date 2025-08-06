import { describe, it, expect, vi, beforeEach } from 'vitest';
import { backgroundRemovalService } from '../services/backgroundRemovalService.js';
import sharp from 'sharp';

// Mock axios for Remove.bg API calls
vi.mock('axios', () => ({
  default: {
    post: vi.fn(),
  },
}));

describe('Background Removal Service', () => {
  let mockImageBuffer: Buffer;

  beforeEach(() => {
    // Create a simple test image buffer
    mockImageBuffer = Buffer.from('mock image data');
    vi.clearAllMocks();
  });

  describe('removeBackground', () => {
    it('should return original image when API key is not configured', async () => {
      // Temporarily remove API key
      const originalApiKey = process.env.REMOVE_BG_API_KEY;
      delete process.env.REMOVE_BG_API_KEY;

      const result = await backgroundRemovalService.removeBackground(mockImageBuffer);

      expect(result.success).toBe(false);
      expect(result.error).toContain('API key not configured');
      expect(result.processedImage).toEqual(mockImageBuffer);

      // Restore API key
      if (originalApiKey) {
        process.env.REMOVE_BG_API_KEY = originalApiKey;
      }
    });

    it('should handle API errors gracefully', async () => {
      // Set a mock API key
      process.env.REMOVE_BG_API_KEY = 'test-api-key';

      const axios = await import('axios');
      vi.mocked(axios.default.post).mockRejectedValue({
        response: { status: 402, data: 'Quota exceeded' }
      });

      const result = await backgroundRemovalService.removeBackground(mockImageBuffer);

      expect(result.success).toBe(false);
      expect(result.error).toContain('quota exceeded');
      expect(result.processedImage).toEqual(mockImageBuffer);
    });

    it('should process image successfully with valid API response', async () => {
      process.env.REMOVE_BG_API_KEY = 'test-api-key';

      const processedImageData = Buffer.from('processed image data');
      const axios = await import('axios');
      vi.mocked(axios.default.post).mockResolvedValue({
        data: processedImageData,
      });

      const result = await backgroundRemovalService.removeBackground(mockImageBuffer);

      expect(result.success).toBe(true);
      expect(result.processedImage).toEqual(processedImageData);
      expect(result.originalSize).toBe(mockImageBuffer.length);
      expect(result.processedSize).toBe(processedImageData.length);
    });
  });

  describe('validateImageQuality', () => {
    it('should validate image dimensions', async () => {
      // Mock sharp to return small dimensions
      const mockMetadata = {
        width: 200,
        height: 200,
        format: 'jpeg',
      };

      vi.spyOn(sharp.prototype, 'metadata').mockResolvedValue(mockMetadata as any);

      const result = await backgroundRemovalService.validateImageQuality(mockImageBuffer);

      expect(result.isValid).toBe(false);
      expect(result.issues).toContain('Image resolution is too low');
      expect(result.suggestions).toContain('Use an image with at least 300x300 pixels');
    });

    it('should validate aspect ratio', async () => {
      const mockMetadata = {
        width: 800,
        height: 400, // Wide aspect ratio
        format: 'jpeg',
      };

      vi.spyOn(sharp.prototype, 'metadata').mockResolvedValue(mockMetadata as any);

      const result = await backgroundRemovalService.validateImageQuality(mockImageBuffer);

      expect(result.isValid).toBe(false);
      expect(result.issues).toContain('Image is too wide for clothing items');
      expect(result.suggestions).toContain('Use a portrait-oriented image');
    });

    it('should pass validation for good quality image', async () => {
      const mockMetadata = {
        width: 600,
        height: 800, // Good portrait aspect ratio
        format: 'jpeg',
      };

      const mockStats = {
        channels: [
          { mean: 128 }, // Good brightness
          { mean: 128 },
          { mean: 128 },
        ],
      };

      vi.spyOn(sharp.prototype, 'metadata').mockResolvedValue(mockMetadata as any);
      vi.spyOn(sharp.prototype, 'stats').mockResolvedValue(mockStats as any);

      // Mock a reasonable file size
      const largerBuffer = Buffer.alloc(100 * 1024); // 100KB
      const result = await backgroundRemovalService.validateImageQuality(largerBuffer);

      expect(result.isValid).toBe(true);
      expect(result.issues).toHaveLength(0);
    });
  });

  describe('enhanceImage', () => {
    it('should apply brightness adjustment', async () => {
      const mockSharpInstance = {
        linear: vi.fn().mockReturnThis(),
        toBuffer: vi.fn().mockResolvedValue(Buffer.from('enhanced image')),
      };

      vi.spyOn(sharp, 'default').mockReturnValue(mockSharpInstance as any);

      const result = await backgroundRemovalService.enhanceImage(mockImageBuffer, {
        brightness: 20,
      });

      expect(mockSharpInstance.linear).toHaveBeenCalled();
      expect(result).toEqual(Buffer.from('enhanced image'));
    });

    it('should apply saturation adjustment', async () => {
      const mockSharpInstance = {
        modulate: vi.fn().mockReturnThis(),
        toBuffer: vi.fn().mockResolvedValue(Buffer.from('enhanced image')),
      };

      vi.spyOn(sharp, 'default').mockReturnValue(mockSharpInstance as any);

      const result = await backgroundRemovalService.enhanceImage(mockImageBuffer, {
        saturation: 10,
      });

      expect(mockSharpInstance.modulate).toHaveBeenCalledWith({
        saturation: 1.1,
      });
      expect(result).toEqual(Buffer.from('enhanced image'));
    });

    it('should apply sharpening', async () => {
      const mockSharpInstance = {
        sharpen: vi.fn().mockReturnThis(),
        toBuffer: vi.fn().mockResolvedValue(Buffer.from('enhanced image')),
      };

      vi.spyOn(sharp, 'default').mockReturnValue(mockSharpInstance as any);

      const result = await backgroundRemovalService.enhanceImage(mockImageBuffer, {
        sharpen: true,
      });

      expect(mockSharpInstance.sharpen).toHaveBeenCalledWith({
        sigma: 1,
        flat: 1,
        jagged: 2,
      });
      expect(result).toEqual(Buffer.from('enhanced image'));
    });

    it('should handle enhancement errors', async () => {
      vi.spyOn(sharp, 'default').mockImplementation(() => {
        throw new Error('Sharp processing error');
      });

      await expect(
        backgroundRemovalService.enhanceImage(mockImageBuffer, { brightness: 20 })
      ).rejects.toThrow('Failed to enhance image');
    });
  });

  describe('createImageVariants', () => {
    it('should create thumbnail, medium, and large variants', async () => {
      const mockSharpInstance = {
        resize: vi.fn().mockReturnThis(),
        jpeg: vi.fn().mockReturnThis(),
        toBuffer: vi.fn().mockResolvedValue(Buffer.from('variant image')),
      };

      vi.spyOn(sharp, 'default').mockReturnValue(mockSharpInstance as any);

      const result = await backgroundRemovalService.createImageVariants(mockImageBuffer);

      expect(result).toHaveProperty('thumbnail');
      expect(result).toHaveProperty('medium');
      expect(result).toHaveProperty('large');
      expect(mockSharpInstance.resize).toHaveBeenCalledTimes(3);
      expect(mockSharpInstance.jpeg).toHaveBeenCalledTimes(3);
    });

    it('should handle variant creation errors', async () => {
      vi.spyOn(sharp, 'default').mockImplementation(() => {
        throw new Error('Sharp processing error');
      });

      await expect(
        backgroundRemovalService.createImageVariants(mockImageBuffer)
      ).rejects.toThrow('Failed to create image variants');
    });
  });

  describe('processClothingImage', () => {
    it('should process image with all options', async () => {
      // Mock all the methods
      const mockValidationResult = {
        isValid: true,
        issues: [],
        suggestions: [],
      };

      const mockVariants = {
        thumbnail: Buffer.from('thumbnail'),
        medium: Buffer.from('medium'),
        large: Buffer.from('large'),
      };

      vi.spyOn(backgroundRemovalService, 'validateImageQuality')
        .mockResolvedValue(mockValidationResult);
      vi.spyOn(backgroundRemovalService, 'removeBackground')
        .mockResolvedValue({
          processedImage: Buffer.from('bg removed'),
          originalSize: 1000,
          processedSize: 800,
          success: true,
        });
      vi.spyOn(backgroundRemovalService, 'enhanceImage')
        .mockResolvedValue(Buffer.from('enhanced'));
      vi.spyOn(backgroundRemovalService, 'createImageVariants')
        .mockResolvedValue(mockVariants);

      const result = await backgroundRemovalService.processClothingImage(
        mockImageBuffer,
        {
          removeBackground: true,
          enhance: true,
          enhancementOptions: { brightness: 10 },
        }
      );

      expect(result.backgroundRemoved).toBe(true);
      expect(result.enhanced).toBe(true);
      expect(result.qualityReport).toEqual(mockValidationResult);
      expect(result.variants).toEqual(mockVariants);
    });

    it('should handle processing without background removal', async () => {
      const mockValidationResult = {
        isValid: true,
        issues: [],
        suggestions: [],
      };

      const mockVariants = {
        thumbnail: Buffer.from('thumbnail'),
        medium: Buffer.from('medium'),
        large: Buffer.from('large'),
      };

      vi.spyOn(backgroundRemovalService, 'validateImageQuality')
        .mockResolvedValue(mockValidationResult);
      vi.spyOn(backgroundRemovalService, 'createImageVariants')
        .mockResolvedValue(mockVariants);

      const result = await backgroundRemovalService.processClothingImage(
        mockImageBuffer,
        { removeBackground: false }
      );

      expect(result.backgroundRemoved).toBe(false);
      expect(result.enhanced).toBe(false);
      expect(result.processedImage).toEqual(mockImageBuffer);
    });
  });
});