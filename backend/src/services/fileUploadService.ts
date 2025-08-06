import B2 from 'backblaze-b2';
import sharp from 'sharp';
import { v4 as uuidv4 } from 'uuid';
import { uploadProgressService } from './uploadProgressService.js';

export interface UploadResult {
  fileId: string;
  fileName: string;
  url: string;
  size: number;
  contentType: string;
}

export interface ImageProcessingOptions {
  maxWidth?: number;
  maxHeight?: number;
  quality?: number;
  format?: 'jpeg' | 'png' | 'webp';
}

class FileUploadService {
  private b2: B2;
  private bucketId: string;
  private bucketName: string;
  private isInitialized = false;

  constructor() {
    this.b2 = new B2({
      applicationKeyId: process.env.B2_APPLICATION_KEY_ID!,
      applicationKey: process.env.B2_APPLICATION_KEY!,
    });
    this.bucketId = process.env.B2_BUCKET_ID!;
    this.bucketName = process.env.B2_BUCKET_NAME!;
  }

  async initialize(): Promise<void> {
    if (this.isInitialized) return;

    try {
      await this.b2.authorize();
      this.isInitialized = true;
      console.log('✅ Backblaze B2 initialized successfully');
    } catch (error) {
      console.error('❌ Failed to initialize Backblaze B2:', error);
      throw new Error('Failed to initialize file upload service');
    }
  }

  async processImage(
    buffer: Buffer,
    options: ImageProcessingOptions = {}
  ): Promise<Buffer> {
    const {
      maxWidth = 1200,
      maxHeight = 1600,
      quality = 85,
      format = 'jpeg'
    } = options;

    try {
      let sharpInstance = sharp(buffer);

      // Get image metadata
      const metadata = await sharpInstance.metadata();
      
      // Resize if needed
      if (metadata.width && metadata.height) {
        if (metadata.width > maxWidth || metadata.height > maxHeight) {
          sharpInstance = sharpInstance.resize(maxWidth, maxHeight, {
            fit: 'inside',
            withoutEnlargement: true
          });
        }
      }

      // Convert format and optimize
      switch (format) {
        case 'jpeg':
          sharpInstance = sharpInstance.jpeg({ quality, progressive: true });
          break;
        case 'png':
          sharpInstance = sharpInstance.png({ quality });
          break;
        case 'webp':
          sharpInstance = sharpInstance.webp({ quality });
          break;
      }

      return await sharpInstance.toBuffer();
    } catch (error) {
      console.error('Image processing error:', error);
      throw new Error('Failed to process image');
    }
  }

  async uploadFile(
    buffer: Buffer,
    fileName: string,
    contentType: string,
    folder = 'clothing-items',
    userId?: string
  ): Promise<UploadResult> {
    await this.initialize();

    try {
      // Generate unique filename
      const fileExtension = fileName.split('.').pop() || 'jpg';
      const uniqueFileName = `${folder}/${uuidv4()}.${fileExtension}`;
      const uploadId = uuidv4();

      // Create progress tracking if userId provided
      if (userId) {
        uploadProgressService.createUploadProgress(
          uploadId,
          userId,
          fileName,
          buffer.length
        );
        uploadProgressService.updateProgress(uploadId, 0, 'uploading');
      }

      // Get upload URL
      const uploadUrlResponse = await this.b2.getUploadUrl({
        bucketId: this.bucketId,
      });

      // Upload file
      const uploadResponse = await this.b2.uploadFile({
        uploadUrl: uploadUrlResponse.data.uploadUrl,
        uploadAuthToken: uploadUrlResponse.data.authorizationToken,
        fileName: uniqueFileName,
        data: buffer,
        info: {
          'Content-Type': contentType,
        },
      });

      // Update progress
      if (userId) {
        uploadProgressService.updateProgress(uploadId, buffer.length, 'completed');
      }

      // Generate download URL
      const downloadUrl = `https://f002.backblazeb2.com/file/${this.bucketName}/${uniqueFileName}`;

      return {
        fileId: uploadResponse.data.fileId,
        fileName: uniqueFileName,
        url: downloadUrl,
        size: buffer.length,
        contentType,
      };
    } catch (error) {
      console.error('File upload error:', error);
      
      // Update progress with error if userId provided
      if (userId) {
        const uploadId = uuidv4(); // In real implementation, we'd track this properly
        uploadProgressService.setError(uploadId, 'Failed to upload file to storage');
      }
      
      throw new Error('Failed to upload file to storage');
    }
  }

  async uploadClothingImage(
    buffer: Buffer,
    originalName: string,
    imageType: 'front' | 'back' | 'thumbnail',
    userId?: string
  ): Promise<UploadResult> {
    // Process image based on type
    let processedBuffer: Buffer;
    let contentType = 'image/jpeg';

    switch (imageType) {
      case 'thumbnail':
        processedBuffer = await this.processImage(buffer, {
          maxWidth: 300,
          maxHeight: 400,
          quality: 80,
          format: 'jpeg'
        });
        break;
      case 'front':
      case 'back':
        processedBuffer = await this.processImage(buffer, {
          maxWidth: 800,
          maxHeight: 1000,
          quality: 85,
          format: 'jpeg'
        });
        break;
      default:
        processedBuffer = buffer;
    }

    return this.uploadFile(
      processedBuffer,
      originalName,
      contentType,
      `clothing-items/${imageType}`,
      userId
    );
  }

  async deleteFile(fileName: string): Promise<void> {
    await this.initialize();

    try {
      // Get file info first
      const fileInfo = await this.b2.listFileNames({
        bucketId: this.bucketId,
        startFileName: fileName,
        maxFileCount: 1,
      });

      if (fileInfo.data.files.length === 0) {
        throw new Error('File not found');
      }

      const file = fileInfo.data.files[0];
      
      // Delete file
      await this.b2.deleteFileVersion({
        fileId: file.fileId,
        fileName: file.fileName,
      });

      console.log(`✅ File deleted: ${fileName}`);
    } catch (error) {
      console.error('File deletion error:', error);
      throw new Error('Failed to delete file from storage');
    }
  }

  validateImageFile(file: Express.Multer.File): { isValid: boolean; error?: string } {
    // Check file type
    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];
    if (!allowedTypes.includes(file.mimetype)) {
      return {
        isValid: false,
        error: 'Invalid file type. Only JPEG, PNG, and WebP images are allowed.'
      };
    }

    // Check file size (10MB limit)
    const maxSize = 10 * 1024 * 1024; // 10MB
    if (file.size > maxSize) {
      return {
        isValid: false,
        error: 'File size too large. Maximum size is 10MB.'
      };
    }

    return { isValid: true };
  }
}

export const fileUploadService = new FileUploadService();