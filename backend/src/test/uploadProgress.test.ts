import { describe, it, expect, beforeEach, vi } from 'vitest';
import { uploadProgressService, UploadProgress } from '../services/uploadProgressService.js';

describe('UploadProgressService', () => {
  const mockUserId = 'user123';
  const mockUploadId = 'upload123';
  const mockFileName = 'test-image.jpg';
  const mockFileSize = 1024;

  beforeEach(() => {
    // Clear any existing progress
    uploadProgressService.removeAllListeners();
  });

  describe('createUploadProgress', () => {
    it('should create new upload progress', () => {
      const progress = uploadProgressService.createUploadProgress(
        mockUploadId,
        mockUserId,
        mockFileName,
        mockFileSize
      );

      expect(progress).toMatchObject({
        uploadId: mockUploadId,
        userId: mockUserId,
        fileName: mockFileName,
        totalSize: mockFileSize,
        uploadedSize: 0,
        percentage: 0,
        status: 'pending',
      });
      expect(progress.startTime).toBeInstanceOf(Date);
    });

    it('should emit progress event when creating upload', (done) => {
      uploadProgressService.once('progress', (progress: UploadProgress) => {
        expect(progress.uploadId).toBe(mockUploadId);
        expect(progress.status).toBe('pending');
        done();
      });

      uploadProgressService.createUploadProgress(
        mockUploadId,
        mockUserId,
        mockFileName,
        mockFileSize
      );
    });
  });

  describe('updateProgress', () => {
    beforeEach(() => {
      uploadProgressService.createUploadProgress(
        mockUploadId,
        mockUserId,
        mockFileName,
        mockFileSize
      );
    });

    it('should update upload progress', () => {
      const uploadedSize = 512;
      const progress = uploadProgressService.updateProgress(
        mockUploadId,
        uploadedSize,
        'uploading'
      );

      expect(progress).not.toBeNull();
      expect(progress!.uploadedSize).toBe(uploadedSize);
      expect(progress!.percentage).toBe(50);
      expect(progress!.status).toBe('uploading');
    });

    it('should return null for non-existent upload', () => {
      const progress = uploadProgressService.updateProgress(
        'non-existent',
        100
      );

      expect(progress).toBeNull();
    });

    it('should set end time when status is completed', () => {
      const progress = uploadProgressService.updateProgress(
        mockUploadId,
        mockFileSize,
        'completed'
      );

      expect(progress!.status).toBe('completed');
      expect(progress!.endTime).toBeInstanceOf(Date);
    });

    it('should emit progress event when updating', (done) => {
      uploadProgressService.once('progress', (progress: UploadProgress) => {
        expect(progress.uploadedSize).toBe(256);
        expect(progress.percentage).toBe(25);
        done();
      });

      uploadProgressService.updateProgress(mockUploadId, 256);
    });
  });

  describe('setError', () => {
    beforeEach(() => {
      uploadProgressService.createUploadProgress(
        mockUploadId,
        mockUserId,
        mockFileName,
        mockFileSize
      );
    });

    it('should set error status and message', () => {
      const errorMessage = 'Upload failed';
      const progress = uploadProgressService.setError(mockUploadId, errorMessage);

      expect(progress).not.toBeNull();
      expect(progress!.status).toBe('failed');
      expect(progress!.error).toBe(errorMessage);
      expect(progress!.endTime).toBeInstanceOf(Date);
    });

    it('should return null for non-existent upload', () => {
      const progress = uploadProgressService.setError('non-existent', 'Error');
      expect(progress).toBeNull();
    });
  });

  describe('getProgress', () => {
    it('should return progress for existing upload', () => {
      uploadProgressService.createUploadProgress(
        mockUploadId,
        mockUserId,
        mockFileName,
        mockFileSize
      );

      const progress = uploadProgressService.getProgress(mockUploadId);
      expect(progress).not.toBeNull();
      expect(progress!.uploadId).toBe(mockUploadId);
    });

    it('should return null for non-existent upload', () => {
      const progress = uploadProgressService.getProgress('non-existent');
      expect(progress).toBeNull();
    });
  });

  describe('getUserUploads', () => {
    it('should return all uploads for a user', () => {
      const upload1Id = 'upload1';
      const upload2Id = 'upload2';
      const otherUserId = 'otherUser';

      uploadProgressService.createUploadProgress(upload1Id, mockUserId, 'file1.jpg', 1024);
      uploadProgressService.createUploadProgress(upload2Id, mockUserId, 'file2.jpg', 2048);
      uploadProgressService.createUploadProgress('upload3', otherUserId, 'file3.jpg', 512);

      const userUploads = uploadProgressService.getUserUploads(mockUserId);
      
      expect(userUploads).toHaveLength(2);
      expect(userUploads.map(u => u.uploadId)).toContain(upload1Id);
      expect(userUploads.map(u => u.uploadId)).toContain(upload2Id);
      expect(userUploads.every(u => u.userId === mockUserId)).toBe(true);
    });

    it('should return empty array for user with no uploads', () => {
      const userUploads = uploadProgressService.getUserUploads('no-uploads-user');
      expect(userUploads).toHaveLength(0);
    });
  });

  describe('cleanupCompleted', () => {
    it('should remove old completed uploads', () => {
      // Create completed upload with old end time
      const oldUploadId = 'old-upload';
      uploadProgressService.createUploadProgress(oldUploadId, mockUserId, 'old.jpg', 1024);
      const oldProgress = uploadProgressService.updateProgress(oldUploadId, 1024, 'completed');
      
      // Manually set old end time (2 hours ago)
      if (oldProgress) {
        oldProgress.endTime = new Date(Date.now() - 2 * 60 * 60 * 1000);
      }

      // Create recent completed upload
      const recentUploadId = 'recent-upload';
      uploadProgressService.createUploadProgress(recentUploadId, mockUserId, 'recent.jpg', 1024);
      uploadProgressService.updateProgress(recentUploadId, 1024, 'completed');

      // Cleanup uploads older than 1 hour
      uploadProgressService.cleanupCompleted(60);

      // Old upload should be removed, recent should remain
      expect(uploadProgressService.getProgress(oldUploadId)).toBeNull();
      expect(uploadProgressService.getProgress(recentUploadId)).not.toBeNull();
    });

    it('should not remove active uploads', () => {
      const activeUploadId = 'active-upload';
      uploadProgressService.createUploadProgress(activeUploadId, mockUserId, 'active.jpg', 1024);
      uploadProgressService.updateProgress(activeUploadId, 512, 'uploading');

      uploadProgressService.cleanupCompleted(0); // Clean up everything

      // Active upload should remain
      expect(uploadProgressService.getProgress(activeUploadId)).not.toBeNull();
    });
  });
});