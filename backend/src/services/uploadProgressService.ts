import { EventEmitter } from 'events';

export interface UploadProgress {
  uploadId: string;
  userId: string;
  fileName: string;
  totalSize: number;
  uploadedSize: number;
  percentage: number;
  status: 'pending' | 'uploading' | 'processing' | 'completed' | 'failed';
  error?: string;
  startTime: Date;
  endTime?: Date;
}

class UploadProgressService extends EventEmitter {
  private progressMap = new Map<string, UploadProgress>();

  createUploadProgress(
    uploadId: string,
    userId: string,
    fileName: string,
    totalSize: number
  ): UploadProgress {
    const progress: UploadProgress = {
      uploadId,
      userId,
      fileName,
      totalSize,
      uploadedSize: 0,
      percentage: 0,
      status: 'pending',
      startTime: new Date(),
    };

    this.progressMap.set(uploadId, progress);
    this.emit('progress', progress);
    return progress;
  }

  updateProgress(
    uploadId: string,
    uploadedSize: number,
    status?: UploadProgress['status']
  ): UploadProgress | null {
    const progress = this.progressMap.get(uploadId);
    if (!progress) return null;

    progress.uploadedSize = uploadedSize;
    progress.percentage = Math.round((uploadedSize / progress.totalSize) * 100);
    
    if (status) {
      progress.status = status;
    }

    if (status === 'completed' || status === 'failed') {
      progress.endTime = new Date();
    }

    this.progressMap.set(uploadId, progress);
    this.emit('progress', progress);
    return progress;
  }

  setError(uploadId: string, error: string): UploadProgress | null {
    const progress = this.progressMap.get(uploadId);
    if (!progress) return null;

    progress.status = 'failed';
    progress.error = error;
    progress.endTime = new Date();

    this.progressMap.set(uploadId, progress);
    this.emit('progress', progress);
    return progress;
  }

  getProgress(uploadId: string): UploadProgress | null {
    return this.progressMap.get(uploadId) || null;
  }

  getUserUploads(userId: string): UploadProgress[] {
    return Array.from(this.progressMap.values()).filter(
      progress => progress.userId === userId
    );
  }

  cleanupCompleted(olderThanMinutes = 30): void {
    const cutoffTime = new Date(Date.now() - olderThanMinutes * 60 * 1000);
    
    for (const [uploadId, progress] of this.progressMap.entries()) {
      if (
        (progress.status === 'completed' || progress.status === 'failed') &&
        progress.endTime &&
        progress.endTime < cutoffTime
      ) {
        this.progressMap.delete(uploadId);
      }
    }
  }

  // Clean up old progress entries every 10 minutes
  startCleanupInterval(): void {
    setInterval(() => {
      this.cleanupCompleted();
    }, 10 * 60 * 1000); // 10 minutes
  }
}

export const uploadProgressService = new UploadProgressService();

// Start cleanup interval
uploadProgressService.startCleanupInterval();