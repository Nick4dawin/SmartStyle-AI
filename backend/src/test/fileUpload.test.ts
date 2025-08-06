import { describe, it, expect, beforeAll, afterAll, vi } from 'vitest';
import request from 'supertest';
import app from '../server.js';
import { connectDatabase, disconnectDatabase } from '../config/database.js';
import { User } from '../models/User.js';
import { ClothingItem } from '../models/ClothingItem.js';
import jwt from 'jsonwebtoken';
import fs from 'fs';
import path from 'path';

// Mock the file upload service
vi.mock('../services/fileUploadService.js', () => ({
  fileUploadService: {
    uploadClothingImage: vi.fn().mockResolvedValue({
      fileId: 'mock-file-id',
      fileName: 'mock-file-name.jpg',
      url: 'https://mock-url.com/image.jpg',
      size: 1024,
      contentType: 'image/jpeg',
    }),
    validateImageFile: vi.fn().mockReturnValue({ isValid: true }),
    deleteFile: vi.fn().mockResolvedValue(undefined),
  },
}));

describe('File Upload API', () => {
  let authToken: string;
  let userId: string;

  beforeAll(async () => {
    await connectDatabase();
    
    // Create test user
    const testUser = new User({
      email: 'filetest@example.com',
      passwordHash: 'hashedpassword',
      profile: {
        name: 'File Test User',
      },
    });
    
    const savedUser = await testUser.save();
    userId = savedUser._id.toString();
    
    // Generate auth token
    authToken = jwt.sign(
      { id: userId, email: testUser.email },
      process.env.JWT_SECRET || 'test-secret',
      { expiresIn: '1h' }
    );
  });

  afterAll(async () => {
    // Clean up test data
    await User.deleteMany({ email: 'filetest@example.com' });
    await ClothingItem.deleteMany({ userId });
    await disconnectDatabase();
  });

  describe('POST /api/wardrobe/items', () => {
    it('should upload clothing item with front image', async () => {
      // Create a mock image buffer
      const mockImageBuffer = Buffer.from('mock image data');
      
      const response = await request(app)
        .post('/api/wardrobe/items')
        .set('Authorization', `Bearer ${authToken}`)
        .attach('front', mockImageBuffer, 'front.jpg')
        .field('name', 'Test Shirt')
        .field('type', 'shirt')
        .field('category', 'casual')
        .field('attributes[color]', 'blue')
        .field('attributes[material]', 'cotton')
        .expect(201);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveProperty('_id');
      expect(response.body.data.name).toBe('Test Shirt');
      expect(response.body.data.type).toBe('shirt');
      expect(response.body.data.images).toHaveProperty('front');
      expect(response.body.data.images).toHaveProperty('thumbnail');
    });

    it('should upload clothing item with both front and back images', async () => {
      const mockImageBuffer = Buffer.from('mock image data');
      
      const response = await request(app)
        .post('/api/wardrobe/items')
        .set('Authorization', `Bearer ${authToken}`)
        .attach('front', mockImageBuffer, 'front.jpg')
        .attach('back', mockImageBuffer, 'back.jpg')
        .field('name', 'Test Jacket')
        .field('type', 'jacket')
        .field('category', 'outerwear')
        .expect(201);

      expect(response.body.success).toBe(true);
      expect(response.body.data.images).toHaveProperty('front');
      expect(response.body.data.images).toHaveProperty('back');
      expect(response.body.data.images).toHaveProperty('thumbnail');
    });

    it('should fail without authentication', async () => {
      const mockImageBuffer = Buffer.from('mock image data');
      
      const response = await request(app)
        .post('/api/wardrobe/items')
        .attach('front', mockImageBuffer, 'front.jpg')
        .field('name', 'Test Item')
        .expect(401);

      expect(response.body.success).toBe(false);
      expect(response.body.error).toContain('token');
    });

    it('should fail without any images', async () => {
      const response = await request(app)
        .post('/api/wardrobe/items')
        .set('Authorization', `Bearer ${authToken}`)
        .field('name', 'Test Item')
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.error).toContain('image');
    });

    it('should handle file validation errors', async () => {
      // Mock validation failure
      const { fileUploadService } = await import('../services/fileUploadService.js');
      vi.mocked(fileUploadService.validateImageFile).mockReturnValueOnce({
        isValid: false,
        error: 'Invalid file type',
      });

      const mockImageBuffer = Buffer.from('mock image data');
      
      const response = await request(app)
        .post('/api/wardrobe/items')
        .set('Authorization', `Bearer ${authToken}`)
        .attach('front', mockImageBuffer, 'invalid.txt')
        .field('name', 'Test Item')
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.error).toBe('Invalid file type');
    });
  });

  describe('GET /api/wardrobe/items', () => {
    let testItemId: string;

    beforeAll(async () => {
      // Create a test clothing item
      const testItem = new ClothingItem({
        userId,
        name: 'Test Item for Retrieval',
        type: 'shirt',
        category: 'casual',
        attributes: {
          color: 'red',
          material: 'cotton',
        },
        images: {
          front: 'https://mock-url.com/front.jpg',
          thumbnail: 'https://mock-url.com/thumb.jpg',
        },
        tags: ['favorite'],
      });
      
      const savedItem = await testItem.save();
      testItemId = savedItem._id.toString();
    });

    it('should get all clothing items for authenticated user', async () => {
      const response = await request(app)
        .get('/api/wardrobe/items')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveProperty('items');
      expect(Array.isArray(response.body.data.items)).toBe(true);
      expect(response.body.data.items.length).toBeGreaterThan(0);
    });

    it('should filter items by category', async () => {
      const response = await request(app)
        .get('/api/wardrobe/items?category=casual')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.items.every((item: any) => item.category === 'casual')).toBe(true);
    });

    it('should get single clothing item', async () => {
      const response = await request(app)
        .get(`/api/wardrobe/items/${testItemId}`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data._id).toBe(testItemId);
      expect(response.body.data.name).toBe('Test Item for Retrieval');
    });

    it('should search clothing items', async () => {
      const response = await request(app)
        .get('/api/wardrobe/items/search?q=Test')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.items.length).toBeGreaterThan(0);
    });
  });

  describe('PUT /api/wardrobe/items/:id', () => {
    let testItemId: string;

    beforeAll(async () => {
      const testItem = new ClothingItem({
        userId,
        name: 'Item to Update',
        type: 'pants',
        category: 'casual',
        attributes: { color: 'blue' },
        images: { front: 'https://mock-url.com/front.jpg' },
      });
      
      const savedItem = await testItem.save();
      testItemId = savedItem._id.toString();
    });

    it('should update clothing item', async () => {
      const updateData = {
        name: 'Updated Item Name',
        attributes: {
          color: 'green',
          material: 'denim',
        },
        tags: ['updated'],
      };

      const response = await request(app)
        .put(`/api/wardrobe/items/${testItemId}`)
        .set('Authorization', `Bearer ${authToken}`)
        .send(updateData)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.name).toBe('Updated Item Name');
      expect(response.body.data.attributes.color).toBe('green');
      expect(response.body.data.tags).toContain('updated');
    });

    it('should fail to update non-existent item', async () => {
      const fakeId = '507f1f77bcf86cd799439011';
      
      const response = await request(app)
        .put(`/api/wardrobe/items/${fakeId}`)
        .set('Authorization', `Bearer ${authToken}`)
        .send({ name: 'Updated Name' })
        .expect(404);

      expect(response.body.success).toBe(false);
      expect(response.body.error).toContain('not found');
    });
  });

  describe('DELETE /api/wardrobe/items/:id', () => {
    let testItemId: string;

    beforeAll(async () => {
      const testItem = new ClothingItem({
        userId,
        name: 'Item to Delete',
        type: 'dress',
        category: 'formal',
        images: {
          front: 'https://mock-url.com/front.jpg',
          back: 'https://mock-url.com/back.jpg',
          thumbnail: 'https://mock-url.com/thumb.jpg',
        },
      });
      
      const savedItem = await testItem.save();
      testItemId = savedItem._id.toString();
    });

    it('should delete clothing item and associated files', async () => {
      const response = await request(app)
        .delete(`/api/wardrobe/items/${testItemId}`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.message).toContain('deleted successfully');

      // Verify item is deleted from database
      const deletedItem = await ClothingItem.findById(testItemId);
      expect(deletedItem).toBeNull();
    });

    it('should fail to delete non-existent item', async () => {
      const fakeId = '507f1f77bcf86cd799439011';
      
      const response = await request(app)
        .delete(`/api/wardrobe/items/${fakeId}`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(404);

      expect(response.body.success).toBe(false);
      expect(response.body.error).toContain('not found');
    });
  });
});