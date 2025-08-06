import { describe, it, expect, beforeAll, afterAll, beforeEach, vi } from 'vitest';
import request from 'supertest';
import app from '../server.js';
import { connectDatabase, disconnectDatabase } from '../config/database.js';
import { User } from '../models/User.js';
import { ClothingItem } from '../models/ClothingItem.js';
import jwt from 'jsonwebtoken';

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

describe('Clothing Item CRUD Operations', () => {
  let authToken: string;
  let userId: string;
  let testItemId: string;

  beforeAll(async () => {
    await connectDatabase();
    
    // Create test user
    const testUser = new User({
      email: 'crudtest@example.com',
      passwordHash: 'hashedpassword',
      profile: {
        name: 'CRUD Test User',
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
    await User.deleteMany({ email: 'crudtest@example.com' });
    await ClothingItem.deleteMany({ userId });
    await disconnectDatabase();
  });

  beforeEach(async () => {
    // Clean up any existing test items
    await ClothingItem.deleteMany({ userId });
  });

  describe('CREATE - POST /api/wardrobe/items', () => {
    it('should create a new clothing item with front image', async () => {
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
        .field('attributes[brand]', 'TestBrand')
        .field('attributes[size]', 'M')
        .field('tags', 'favorite')
        .expect(201);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveProperty('_id');
      expect(response.body.data.name).toBe('Test Shirt');
      expect(response.body.data.type).toBe('shirt');
      expect(response.body.data.category).toBe('casual');
      expect(response.body.data.attributes.color).toBe('blue');
      expect(response.body.data.attributes.material).toBe('cotton');
      expect(response.body.data.attributes.brand).toBe('TestBrand');
      expect(response.body.data.attributes.size).toBe('M');
      expect(response.body.data.tags).toContain('favorite');
      expect(response.body.data.images).toHaveProperty('front');
      expect(response.body.data.images).toHaveProperty('thumbnail');

      testItemId = response.body.data._id;
    });

    it('should create item with both front and back images', async () => {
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
  });

  describe('READ - GET /api/wardrobe/items', () => {
    beforeEach(async () => {
      // Create test items
      const testItems = [
        {
          userId,
          name: 'Blue Shirt',
          type: 'shirt',
          category: 'casual',
          attributes: { color: 'blue', material: 'cotton' },
          images: { front: 'https://mock-url.com/blue-shirt.jpg', thumbnail: 'https://mock-url.com/thumb.jpg' },
          tags: ['favorite'],
        },
        {
          userId,
          name: 'Red Dress',
          type: 'dress',
          category: 'formal',
          attributes: { color: 'red', material: 'silk' },
          images: { front: 'https://mock-url.com/red-dress.jpg', thumbnail: 'https://mock-url.com/thumb.jpg' },
          tags: ['formal'],
        },
        {
          userId,
          name: 'Black Pants',
          type: 'pants',
          category: 'casual',
          attributes: { color: 'black', material: 'denim' },
          images: { front: 'https://mock-url.com/black-pants.jpg', thumbnail: 'https://mock-url.com/thumb.jpg' },
          tags: ['casual'],
        },
      ];

      await ClothingItem.insertMany(testItems);
    });

    it('should get all clothing items for authenticated user', async () => {
      const response = await request(app)
        .get('/api/wardrobe/items')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveProperty('items');
      expect(Array.isArray(response.body.data.items)).toBe(true);
      expect(response.body.data.items).toHaveLength(3);
      expect(response.body.data).toHaveProperty('pagination');
    });

    it('should filter items by type', async () => {
      const response = await request(app)
        .get('/api/wardrobe/items?type=shirt')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.items).toHaveLength(1);
      expect(response.body.data.items[0].type).toBe('shirt');
    });

    it('should filter items by category', async () => {
      const response = await request(app)
        .get('/api/wardrobe/items?category=casual')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.items).toHaveLength(2);
      expect(response.body.data.items.every((item: any) => item.category === 'casual')).toBe(true);
    });

    it('should filter items by color', async () => {
      const response = await request(app)
        .get('/api/wardrobe/items?color=blue')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.items).toHaveLength(1);
      expect(response.body.data.items[0].attributes.color).toBe('blue');
    });

    it('should search items by name', async () => {
      const response = await request(app)
        .get('/api/wardrobe/items/search?q=Blue')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.items.length).toBeGreaterThan(0);
      expect(response.body.data.items[0].name).toContain('Blue');
    });

    it('should get single clothing item', async () => {
      const items = await ClothingItem.find({ userId });
      const itemId = items[0]._id.toString();

      const response = await request(app)
        .get(`/api/wardrobe/items/${itemId}`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data._id).toBe(itemId);
    });

    it('should fail to get item that does not exist', async () => {
      const fakeId = '507f1f77bcf86cd799439011';
      
      const response = await request(app)
        .get(`/api/wardrobe/items/${fakeId}`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(404);

      expect(response.body.success).toBe(false);
    });
  });

  describe('UPDATE - PUT /api/wardrobe/items/:id', () => {
    let itemToUpdate: any;

    beforeEach(async () => {
      const testItem = new ClothingItem({
        userId,
        name: 'Item to Update',
        type: 'shirt',
        category: 'casual',
        attributes: { color: 'blue', material: 'cotton' },
        images: { front: 'https://mock-url.com/front.jpg', thumbnail: 'https://mock-url.com/thumb.jpg' },
        tags: ['test'],
      });
      
      itemToUpdate = await testItem.save();
    });

    it('should update clothing item', async () => {
      const updateData = {
        name: 'Updated Item Name',
        attributes: {
          color: 'green',
          material: 'wool',
          brand: 'NewBrand',
        },
        tags: ['updated', 'favorite'],
      };

      const response = await request(app)
        .put(`/api/wardrobe/items/${itemToUpdate._id}`)
        .set('Authorization', `Bearer ${authToken}`)
        .send(updateData)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.name).toBe('Updated Item Name');
      expect(response.body.data.attributes.color).toBe('green');
      expect(response.body.data.attributes.material).toBe('wool');
      expect(response.body.data.attributes.brand).toBe('NewBrand');
      expect(response.body.data.tags).toContain('updated');
      expect(response.body.data.tags).toContain('favorite');
    });

    it('should partially update clothing item', async () => {
      const updateData = {
        name: 'Partially Updated Name',
      };

      const response = await request(app)
        .put(`/api/wardrobe/items/${itemToUpdate._id}`)
        .set('Authorization', `Bearer ${authToken}`)
        .send(updateData)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.name).toBe('Partially Updated Name');
      // Other fields should remain unchanged
      expect(response.body.data.type).toBe('shirt');
      expect(response.body.data.attributes.color).toBe('blue');
    });

    it('should fail to update non-existent item', async () => {
      const fakeId = '507f1f77bcf86cd799439011';
      
      const response = await request(app)
        .put(`/api/wardrobe/items/${fakeId}`)
        .set('Authorization', `Bearer ${authToken}`)
        .send({ name: 'Updated Name' })
        .expect(404);

      expect(response.body.success).toBe(false);
    });

    it('should fail to update item belonging to another user', async () => {
      // Create another user's item
      const otherUser = new User({
        email: 'otheruser@example.com',
        passwordHash: 'hashedpassword',
        profile: { name: 'Other User' },
      });
      const savedOtherUser = await otherUser.save();

      const otherUserItem = new ClothingItem({
        userId: savedOtherUser._id,
        name: 'Other User Item',
        type: 'shirt',
        category: 'casual',
        images: { front: 'https://mock-url.com/front.jpg' },
      });
      const savedOtherUserItem = await otherUserItem.save();

      const response = await request(app)
        .put(`/api/wardrobe/items/${savedOtherUserItem._id}`)
        .set('Authorization', `Bearer ${authToken}`)
        .send({ name: 'Hacked Name' })
        .expect(403);

      expect(response.body.success).toBe(false);

      // Clean up
      await User.deleteOne({ _id: savedOtherUser._id });
      await ClothingItem.deleteOne({ _id: savedOtherUserItem._id });
    });
  });

  describe('DELETE - DELETE /api/wardrobe/items/:id', () => {
    let itemToDelete: any;

    beforeEach(async () => {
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
        tags: ['delete-test'],
      });
      
      itemToDelete = await testItem.save();
    });

    it('should delete clothing item and associated files', async () => {
      const response = await request(app)
        .delete(`/api/wardrobe/items/${itemToDelete._id}`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.message).toContain('deleted successfully');

      // Verify item is deleted from database
      const deletedItem = await ClothingItem.findById(itemToDelete._id);
      expect(deletedItem).toBeNull();
    });

    it('should fail to delete non-existent item', async () => {
      const fakeId = '507f1f77bcf86cd799439011';
      
      const response = await request(app)
        .delete(`/api/wardrobe/items/${fakeId}`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(404);

      expect(response.body.success).toBe(false);
    });

    it('should fail to delete item belonging to another user', async () => {
      // Create another user's item
      const otherUser = new User({
        email: 'deletetest@example.com',
        passwordHash: 'hashedpassword',
        profile: { name: 'Delete Test User' },
      });
      const savedOtherUser = await otherUser.save();

      const otherUserItem = new ClothingItem({
        userId: savedOtherUser._id,
        name: 'Other User Item',
        type: 'shirt',
        category: 'casual',
        images: { front: 'https://mock-url.com/front.jpg' },
      });
      const savedOtherUserItem = await otherUserItem.save();

      const response = await request(app)
        .delete(`/api/wardrobe/items/${savedOtherUserItem._id}`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(403);

      expect(response.body.success).toBe(false);

      // Verify item still exists
      const stillExists = await ClothingItem.findById(savedOtherUserItem._id);
      expect(stillExists).not.toBeNull();

      // Clean up
      await User.deleteOne({ _id: savedOtherUser._id });
      await ClothingItem.deleteOne({ _id: savedOtherUserItem._id });
    });
  });

  describe('Validation Tests', () => {
    it('should validate required fields on create', async () => {
      const mockImageBuffer = Buffer.from('mock image data');
      
      const response = await request(app)
        .post('/api/wardrobe/items')
        .set('Authorization', `Bearer ${authToken}`)
        .attach('front', mockImageBuffer, 'front.jpg')
        // Missing name field
        .field('type', 'shirt')
        .expect(201); // Should still work with default name

      expect(response.body.success).toBe(true);
      expect(response.body.data.name).toBe('Untitled Item');
    });

    it('should validate clothing type enum', async () => {
      const mockImageBuffer = Buffer.from('mock image data');
      
      const response = await request(app)
        .post('/api/wardrobe/items')
        .set('Authorization', `Bearer ${authToken}`)
        .attach('front', mockImageBuffer, 'front.jpg')
        .field('name', 'Test Item')
        .field('type', 'invalid-type')
        .expect(400);

      expect(response.body.success).toBe(false);
    });

    it('should validate category enum', async () => {
      const mockImageBuffer = Buffer.from('mock image data');
      
      const response = await request(app)
        .post('/api/wardrobe/items')
        .set('Authorization', `Bearer ${authToken}`)
        .attach('front', mockImageBuffer, 'front.jpg')
        .field('name', 'Test Item')
        .field('type', 'shirt')
        .field('category', 'invalid-category')
        .expect(400);

      expect(response.body.success).toBe(false);
    });
  });
});