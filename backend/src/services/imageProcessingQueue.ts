import { EventEmitter } from 'events';
import { backgroundRemovalService } from './backgroundRemovalService.js';
import { fileUploadService } from './fileUploadService.js';

export interface ImageProcessingJob {
  id: string;
  userId: string;
  itemId: string;
  imageBuffer: Buffer;
  imageType: 'front' | 'back';
  originalFileName: string;
  options: {
    removeBackground?: boolean;
    enhance?: boolean;
    enhancementOptions?: any;
  };
  status: 'pending' | 'processing' | 'completed' | 'failed';
  progress: number;
  result?: any;
  error?: string;
  createdAt: Date;
  startedAt?: Date;
  completedAt?: Date;
}

class ImageProcessingQueue extends EventEmitter {
  private queue: ImageProcessingJob[] = [];
  private processing = false;
  private maxConcurrentJobs = 3;
  private currentJobs = 0;

  addJob(job: Omit<ImageProcessingJob, 'id' | 'status' | 'progress' | 'createdAt'>): string {
    const jobId = `job_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    
    const newJob: ImageProcessingJob = {
      ...job,
      id: jobId,
      status: 'pending',
      progress: 0,
      createdAt: new Date(),
    };

    this.queue.push(newJob);
    this.emit('jobAdded', newJob);
    
    // Start processing if not already running
    if (!this.processing) {
      this.startProcessing();
    }

    return jobId;
  }

  getJob(jobId: string): ImageProcessingJob | undefined {
    return this.queue.find(job => job.id === jobId);
  }

  getUserJobs(userId: string): ImageProcessingJob[] {
    return this.queue.filter(job => job.userId === userId);
  }

  getQueueStatus(): {
    totalJobs: number;
    pendingJobs: number;
    processingJobs: number;
    completedJobs: number;
    failedJobs: number;
  } {
    return {
      totalJobs: this.queue.length,
      pendingJobs: this.queue.filter(job => job.status === 'pending').length,
      processingJobs: this.queue.filter(job => job.status === 'processing').length,
      completedJobs: this.queue.filter(job => job.status === 'completed').length,
      failedJobs: this.queue.filter(job => job.status === 'failed').length,
    };
  }

  private async startProcessing(): Promise<void> {
    if (this.processing) return;
    
    this.processing = true;
    console.log('🔄 Starting image processing queue');

    while (this.queue.length > 0 && this.currentJobs < this.maxConcurrentJobs) {
      const pendingJob = this.queue.find(job => job.status === 'pending');
      if (!pendingJob) break;

      this.currentJobs++;
      this.processJob(pendingJob).finally(() => {
        this.currentJobs--;
      });
    }

    // Check if we should stop processing
    if (this.currentJobs === 0) {
      this.processing = false;
      console.log('✅ Image processing queue completed');
    }
  }

  private async processJob(job: ImageProcessingJob): Promise<void> {
    try {
      console.log(`🔄 Processing job ${job.id} for user ${job.userId}`);
      
      job.status = 'processing';
      job.startedAt = new Date();
      job.progress = 10;
      this.emit('jobProgress', job);

      // Step 1: Process the image
      job.progress = 30;
      this.emit('jobProgress', job);

      const processedResult = await backgroundRemovalService.processClothingImage(
        job.imageBuffer,
        job.options
      );

      job.progress = 60;
      this.emit('jobProgress', job);

      // Step 2: Upload processed image
      const uploadResult = await fileUploadService.uploadClothingImage(
        processedResult.processedImage,
        job.originalFileName,
        job.imageType,
        job.userId
      );

      job.progress = 80;
      this.emit('jobProgress', job);

      // Step 3: Upload variants
      const variantUploads = await Promise.all([
        fileUploadService.uploadFile(
          processedResult.variants.thumbnail,
          `${job.originalFileName}_thumb.jpg`,
          'image/jpeg',
          `clothing-items/thumbnails`,
          job.userId
        ),
        fileUploadService.uploadFile(
          processedResult.variants.medium,
          `${job.originalFileName}_medium.jpg`,
          'image/jpeg',
          `clothing-items/medium`,
          job.userId
        ),
        fileUploadService.uploadFile(
          processedResult.variants.large,
          `${job.originalFileName}_large.jpg`,
          'image/jpeg',
          `clothing-items/large`,
          job.userId
        ),
      ]);

      job.progress = 100;
      job.status = 'completed';
      job.completedAt = new Date();
      job.result = {
        mainImage: uploadResult,
        variants: {
          thumbnail: variantUploads[0],
          medium: variantUploads[1],
          large: variantUploads[2],
        },
        processing: {
          backgroundRemoved: processedResult.backgroundRemoved,
          enhanced: processedResult.enhanced,
          qualityReport: processedResult.qualityReport,
        },
      };

      console.log(`✅ Completed job ${job.id}`);
      this.emit('jobCompleted', job);

    } catch (error) {
      console.error(`❌ Job ${job.id} failed:`, error);
      
      job.status = 'failed';
      job.completedAt = new Date();
      job.error = error instanceof Error ? error.message : 'Unknown error';
      
      this.emit('jobFailed', job);
    }

    // Continue processing next jobs
    setTimeout(() => this.startProcessing(), 100);
  }

  // Clean up old completed/failed jobs
  cleanupOldJobs(olderThanHours = 24): void {
    const cutoffTime = new Date(Date.now() - olderThanHours * 60 * 60 * 1000);
    
    const initialLength = this.queue.length;
    this.queue = this.queue.filter(job => {
      if ((job.status === 'completed' || job.status === 'failed') && 
          job.completedAt && job.completedAt < cutoffTime) {
        return false;
      }
      return true;
    });

    const removedCount = initialLength - this.queue.length;
    if (removedCount > 0) {
      console.log(`🧹 Cleaned up ${removedCount} old processing jobs`);
    }
  }

  // Start cleanup interval
  startCleanupInterval(): void {
    setInterval(() => {
      this.cleanupOldJobs();
    }, 60 * 60 * 1000); // Run every hour
  }
}

export const imageProcessingQueue = new ImageProcessingQueue();

// Start cleanup interval
imageProcessingQueue.startCleanupInterval();