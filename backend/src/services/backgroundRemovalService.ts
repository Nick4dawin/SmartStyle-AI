import axios from 'axios';
import FormData from 'form-data';
import sharp from 'sharp';

export interface BackgroundRemovalResult {
  processedImage: Buffer;
  originalSize: number;
  processedSize: number;
  success: boolean;
  error?: string;
}

export interface ImageEnhancementOptions {
  brightness?: number; // -100 to 100
  contrast?: number; // -100 to 100
  saturation?: number; // -100 to 100
  sharpen?: boolean;
  denoise?: boolean;
}

class BackgroundRemovalService {
  private removeApiKey: string;
  private apiUrl = 'https://api.remove.bg/v1.0/removebg';

  constructor() {
    this.removeApiKey = process.env.REMOVE_BG_API_KEY || '';
  }

  async removeBackground(imageBuffer: Buffer): Promise<BackgroundRemovalResult> {
    if (!this.removeApiKey) {
      console.warn('Remove.bg API key not configured, skipping background removal');
      return {
        processedImage: imageBuffer,
        originalSize: imageBuffer.length,
        processedSize: imageBuffer.length,
        success: false,
        error: 'Remove.bg API key not configured',
      };
    }

    try {
      const formData = new FormData();
      formData.append('image_file', imageBuffer, {
        filename: 'image.jpg',
        contentType: 'image/jpeg',
      });
      formData.append('size', 'auto');
      formData.append('format', 'png'); // PNG supports transparency

      const response = await axios.post(this.apiUrl, formData, {
        headers: {
          'X-Api-Key': this.removeApiKey,
          ...formData.getHeaders(),
        },
        responseType: 'arraybuffer',
        timeout: 30000, // 30 seconds timeout
      });

      const processedBuffer = Buffer.from(response.data);

      return {
        processedImage: processedBuffer,
        originalSize: imageBuffer.length,
        processedSize: processedBuffer.length,
        success: true,
      };
    } catch (error: any) {
      console.error('Background removal error:', error.response?.data || error.message);
      
      let errorMessage = 'Failed to remove background';
      if (error.response?.status === 402) {
        errorMessage = 'Remove.bg API quota exceeded';
      } else if (error.response?.status === 400) {
        errorMessage = 'Invalid image format for background removal';
      }

      return {
        processedImage: imageBuffer,
        originalSize: imageBuffer.length,
        processedSize: imageBuffer.length,
        success: false,
        error: errorMessage,
      };
    }
  }

  async enhanceImage(
    imageBuffer: Buffer,
    options: ImageEnhancementOptions = {}
  ): Promise<Buffer> {
    try {
      let sharpInstance = sharp(imageBuffer);

      // Apply brightness and contrast adjustments
      if (options.brightness !== undefined || options.contrast !== undefined) {
        const brightness = 1 + (options.brightness || 0) / 100;
        const contrast = 1 + (options.contrast || 0) / 100;
        
        sharpInstance = sharpInstance.linear(contrast, -(128 * contrast) + 128 + (options.brightness || 0));
      }

      // Apply saturation
      if (options.saturation !== undefined) {
        const saturation = 1 + options.saturation / 100;
        sharpInstance = sharpInstance.modulate({
          saturation: saturation,
        });
      }

      // Apply sharpening
      if (options.sharpen) {
        sharpInstance = sharpInstance.sharpen({
          sigma: 1,
          flat: 1,
          jagged: 2,
        });
      }

      // Apply noise reduction
      if (options.denoise) {
        sharpInstance = sharpInstance.median(3);
      }

      return await sharpInstance.toBuffer();
    } catch (error) {
      console.error('Image enhancement error:', error);
      throw new Error('Failed to enhance image');
    }
  }

  async validateImageQuality(imageBuffer: Buffer): Promise<{
    isValid: boolean;
    issues: string[];
    suggestions: string[];
  }> {
    try {
      const metadata = await sharp(imageBuffer).metadata();
      const issues: string[] = [];
      const suggestions: string[] = [];

      // Check resolution
      if (metadata.width && metadata.height) {
        if (metadata.width < 300 || metadata.height < 300) {
          issues.push('Image resolution is too low');
          suggestions.push('Use an image with at least 300x300 pixels');
        }

        // Check aspect ratio for clothing items (should be roughly portrait)
        const aspectRatio = metadata.width / metadata.height;
        if (aspectRatio > 1.5) {
          issues.push('Image is too wide for clothing items');
          suggestions.push('Use a portrait-oriented image');
        }
      }

      // Check file size
      const fileSizeKB = imageBuffer.length / 1024;
      if (fileSizeKB < 50) {
        issues.push('Image file size is very small');
        suggestions.push('Use a higher quality image');
      }

      // Check if image is too dark or too bright
      const stats = await sharp(imageBuffer).stats();
      if (stats.channels) {
        const avgBrightness = stats.channels.reduce((sum, channel) => sum + channel.mean, 0) / stats.channels.length;
        
        if (avgBrightness < 50) {
          issues.push('Image is too dark');
          suggestions.push('Use better lighting or increase brightness');
        } else if (avgBrightness > 200) {
          issues.push('Image is overexposed');
          suggestions.push('Reduce lighting or decrease exposure');
        }
      }

      return {
        isValid: issues.length === 0,
        issues,
        suggestions,
      };
    } catch (error) {
      console.error('Image quality validation error:', error);
      return {
        isValid: false,
        issues: ['Failed to analyze image quality'],
        suggestions: ['Please try with a different image'],
      };
    }
  }

  async createImageVariants(imageBuffer: Buffer): Promise<{
    thumbnail: Buffer;
    medium: Buffer;
    large: Buffer;
  }> {
    try {
      const [thumbnail, medium, large] = await Promise.all([
        // Thumbnail: 300x400
        sharp(imageBuffer)
          .resize(300, 400, { fit: 'inside', withoutEnlargement: true })
          .jpeg({ quality: 80, progressive: true })
          .toBuffer(),
        
        // Medium: 600x800
        sharp(imageBuffer)
          .resize(600, 800, { fit: 'inside', withoutEnlargement: true })
          .jpeg({ quality: 85, progressive: true })
          .toBuffer(),
        
        // Large: 1200x1600
        sharp(imageBuffer)
          .resize(1200, 1600, { fit: 'inside', withoutEnlargement: true })
          .jpeg({ quality: 90, progressive: true })
          .toBuffer(),
      ]);

      return { thumbnail, medium, large };
    } catch (error) {
      console.error('Image variant creation error:', error);
      throw new Error('Failed to create image variants');
    }
  }

  async processClothingImage(
    imageBuffer: Buffer,
    options: {
      removeBackground?: boolean;
      enhance?: boolean;
      enhancementOptions?: ImageEnhancementOptions;
    } = {}
  ): Promise<{
    processedImage: Buffer;
    backgroundRemoved: boolean;
    enhanced: boolean;
    qualityReport: Awaited<ReturnType<typeof this.validateImageQuality>>;
    variants: Awaited<ReturnType<typeof this.createImageVariants>>;
  }> {
    let processedImage = imageBuffer;
    let backgroundRemoved = false;
    let enhanced = false;

    // Validate image quality first
    const qualityReport = await this.validateImageQuality(imageBuffer);

    // Remove background if requested
    if (options.removeBackground) {
      const bgRemovalResult = await this.removeBackground(processedImage);
      if (bgRemovalResult.success) {
        processedImage = bgRemovalResult.processedImage;
        backgroundRemoved = true;
      }
    }

    // Enhance image if requested
    if (options.enhance && options.enhancementOptions) {
      try {
        processedImage = await this.enhanceImage(processedImage, options.enhancementOptions);
        enhanced = true;
      } catch (error) {
        console.warn('Image enhancement failed, using original:', error);
      }
    }

    // Create image variants
    const variants = await this.createImageVariants(processedImage);

    return {
      processedImage,
      backgroundRemoved,
      enhanced,
      qualityReport,
      variants,
    };
  }
}

export const backgroundRemovalService = new BackgroundRemovalService();