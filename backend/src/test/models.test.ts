import { describe, it, expect, beforeEach } from 'vitest';
import mongoose from 'mongoose';
import { User } from '../models/User.js';
import { ClothingItem } from '../models/ClothingItem.js';
import { Outfit } from '../models/Outfit.js';
import { hashPassword } from '../utils/password.js';

describe('Database Models', () => {
  let testUser: any;

  beforeEach(async () => {
    // Create a test user for each test
    testUser = await User.create({
      email: 'test@example.com',
      passwordHash: await hashPassword('TestPass123'),
      profile: {
        name: 'Test User',
        preferences: {},
      },
    });
  });

  describe('User Model', () => {
    it('should create a user with required fields', async () => {
      const user = await User.create({
        email: 'newuser@example.com',
        passwordHash: await hashPassword('Password123'),
        profile: {
          name: 'New User',
          preferences: {},
        },
      });

      expect(user.email).toBe('newuser@example.com');
      expect(user.profile.name).toBe('New User');
      expect(user.passwordHash).toBeDefined();
      expect(user.createdAt).toBeDefined();
      expect(user.updatedAt).toBeDefined();
    });

    it('should create a user with Google OAuth', async () => {
      const user = await User.create({
        email: 'google@example.com',
        googleId: 'google123',
        profile: {
          name: 'Google User',
          avatar: 'https://example.com/avatar.jpg',
          preferences: {
            style: 'casual',
            preferredColors: ['blue', 'black'],
          },
        },
      });

      expect(user.googleId).toBe('google123');
      expect(user.profile.avatar).toBe('https://example.com/avatar.jpg');
      expect(user.profile.preferences.style).toBe('casual');
      expect(user.passwordHash).toBeUndefined();
    });

    it('should not include passwordHash in JSON output', async () => {
      const user = await User.create({
        email: 'json@example.com',
        passwordHash: await hashPassword('Password123'),
        profile: {
          name: 'JSON User',
          preferences: {},
        },
      });

      const userJson = user.toJSON();
      expect(userJson.passwordHash).toBeUndefined();
      expect(userJson.email).toBe('json@example.com');
    });

    it('should require email and name', async () => {
      await expect(User.create({
        passwordHash: 'hash',
        profile: { preferences: {} },
      })).rejects.toThrow();

      await expect(User.create({
        email: 'test@example.com',
        passwordHash: 'hash',
        profile: { preferences: {} },
      })).rejects.toThrow();
    });
  });

  describe('ClothingItem Model', () => {
    it('should create a clothing item with required fields', async () => {
      const item = await ClothingItem.create({
        userId: testUser._id,
        name: 'Blue Jeans',
        type: 'jeans',
        category: 'casual',
        attributes: {
          color: 'blue',
          material: 'denim',
          brand: 'Levi\'s',
          size: 'M',
          season: ['fall', 'winter'],
          pattern: 'solid',
        },
        images: {
          front: 'https://example.com/front.jpg',
          back: 'https://example.com/back.jpg',
          thumbnail: 'https://example.com/thumb.jpg',
        },
        tags: ['favorite', 'comfortable'],
        usage: {
          timesWorn: 5,
          lastWorn: new Date(),
          costPerWear: 80,
        },
      });

      expect(item.name).toBe('Blue Jeans');
      expect(item.type).toBe('jeans');
      expect(item.category).toBe('casual');
      expect(item.attributes.color).toBe('blue');
      expect(item.tags).toContain('favorite');
      expect(item.usage.timesWorn).toBe(5);
    });

    it('should increment usage correctly', async () => {
      const item = await ClothingItem.create({
        userId: testUser._id,
        name: 'Test Shirt',
        type: 'shirt',
        category: 'casual',
        attributes: { color: 'white' },
        images: {
          front: 'front.jpg',
          thumbnail: 'thumb.jpg',
        },
        tags: [],
        usage: { timesWorn: 0 },
      });

      const initialWorn = item.usage.timesWorn;
      await item.incrementUsage();

      expect(item.usage.timesWorn).toBe(initialWorn + 1);
      expect(item.usage.lastWorn).toBeDefined();
    });

    it('should find underused items', async () => {
      // Create an item that hasn't been worn recently
      const oldDate = new Date();
      oldDate.setDate(oldDate.getDate() - 45);

      await ClothingItem.create({
        userId: testUser._id,
        name: 'Old Shirt',
        type: 'shirt',
        category: 'casual',
        attributes: { color: 'red' },
        images: { front: 'front.jpg', thumbnail: 'thumb.jpg' },
        tags: [],
        usage: { timesWorn: 1, lastWorn: oldDate },
      });

      // Create a recently worn item
      await ClothingItem.create({
        userId: testUser._id,
        name: 'New Shirt',
        type: 'shirt',
        category: 'casual',
        attributes: { color: 'blue' },
        images: { front: 'front.jpg', thumbnail: 'thumb.jpg' },
        tags: [],
        usage: { timesWorn: 5, lastWorn: new Date() },
      });

      const underusedItems = await ClothingItem.findUnderusedItems(testUser._id.toString());
      expect(underusedItems.length).toBeGreaterThan(0);
      expect(underusedItems.some((item: any) => item.name === 'Old Shirt')).toBe(true);
    });

    it('should validate enum values', async () => {
      await expect(ClothingItem.create({
        userId: testUser._id,
        name: 'Invalid Item',
        type: 'invalid-type',
        category: 'casual',
        attributes: { color: 'blue' },
        images: { front: 'front.jpg', thumbnail: 'thumb.jpg' },
        tags: [],
        usage: { timesWorn: 0 },
      })).rejects.toThrow();
    });
  });

  describe('Outfit Model', () => {
    let clothingItems: any[];

    beforeEach(async () => {
      // Create test clothing items
      clothingItems = await Promise.all([
        ClothingItem.create({
          userId: testUser._id,
          name: 'White Shirt',
          type: 'shirt',
          category: 'formal',
          attributes: { color: 'white' },
          images: { front: 'front.jpg', thumbnail: 'thumb.jpg' },
          tags: [],
          usage: { timesWorn: 0 },
        }),
        ClothingItem.create({
          userId: testUser._id,
          name: 'Black Pants',
          type: 'pants',
          category: 'formal',
          attributes: { color: 'black' },
          images: { front: 'front.jpg', thumbnail: 'thumb.jpg' },
          tags: [],
          usage: { timesWorn: 0 },
        }),
      ]);
    });

    it('should create an outfit with clothing items', async () => {
      const outfit = await Outfit.create({
        userId: testUser._id,
        name: 'Business Meeting',
        items: clothingItems.map(item => item._id),
        metadata: {
          occasion: 'work',
          season: 'fall',
          mood: 'professional',
          weather: {
            temperature: 20,
            condition: 'cloudy',
          },
        },
        aiGenerated: false,
        usage: { timesWorn: 0 },
      });

      expect(outfit.name).toBe('Business Meeting');
      expect(outfit.items).toHaveLength(2);
      expect(outfit.metadata.occasion).toBe('work');
      expect(outfit.metadata.weather?.temperature).toBe(20);
    });

    it('should increment usage correctly', async () => {
      const outfit = await Outfit.create({
        userId: testUser._id,
        name: 'Test Outfit',
        items: [clothingItems[0]._id],
        metadata: {},
        aiGenerated: false,
        usage: { timesWorn: 0 },
      });

      const initialWorn = outfit.usage.timesWorn;
      await outfit.incrementUsage();

      expect(outfit.usage.timesWorn).toBe(initialWorn + 1);
      expect(outfit.usage.lastWorn).toBeDefined();
    });

    it('should plan outfit for a specific date', async () => {
      const outfit = await Outfit.create({
        userId: testUser._id,
        name: 'Planned Outfit',
        items: [clothingItems[0]._id],
        metadata: {},
        aiGenerated: false,
        usage: { timesWorn: 0 },
      });

      const plannedDate = new Date();
      plannedDate.setDate(plannedDate.getDate() + 1);

      await outfit.planFor(plannedDate);
      expect(outfit.usage.plannedFor).toEqual(plannedDate);
    });

    it('should find outfits planned for a specific date', async () => {
      const plannedDate = new Date();
      plannedDate.setDate(plannedDate.getDate() + 1);

      await Outfit.create({
        userId: testUser._id,
        name: 'Tomorrow Outfit',
        items: [clothingItems[0]._id],
        metadata: {},
        aiGenerated: false,
        usage: { timesWorn: 0, plannedFor: plannedDate },
      });

      const plannedOutfits = await Outfit.findPlannedForDate(testUser._id.toString(), plannedDate);
      expect(plannedOutfits).toHaveLength(1);
      expect(plannedOutfits[0].name).toBe('Tomorrow Outfit');
    });

    it('should find similar outfits', async () => {
      await Promise.all([
        Outfit.create({
          userId: testUser._id,
          name: 'Work Outfit 1',
          items: [clothingItems[0]._id],
          metadata: { occasion: 'work', season: 'fall' },
          aiGenerated: false,
          usage: { timesWorn: 5 },
        }),
        Outfit.create({
          userId: testUser._id,
          name: 'Work Outfit 2',
          items: [clothingItems[1]._id],
          metadata: { occasion: 'work', season: 'fall' },
          aiGenerated: false,
          usage: { timesWorn: 3 },
        }),
        Outfit.create({
          userId: testUser._id,
          name: 'Casual Outfit',
          items: [clothingItems[0]._id],
          metadata: { occasion: 'casual', season: 'summer' },
          aiGenerated: false,
          usage: { timesWorn: 1 },
        }),
      ]);

      const similarOutfits = await Outfit.findSimilar(testUser._id.toString(), 'work', 'fall');
      expect(similarOutfits).toHaveLength(2);
      expect(similarOutfits[0].name).toBe('Work Outfit 1'); // Should be sorted by usage
    });

    it('should validate that items belong to user', async () => {
      // Create another user
      const otherUser = await User.create({
        email: 'other@example.com',
        passwordHash: await hashPassword('Password123'),
        profile: { name: 'Other User', preferences: {} },
      });

      // Create item for other user
      const otherUserItem = await ClothingItem.create({
        userId: otherUser._id,
        name: 'Other User Item',
        type: 'shirt',
        category: 'casual',
        attributes: { color: 'red' },
        images: { front: 'front.jpg', thumbnail: 'thumb.jpg' },
        tags: [],
        usage: { timesWorn: 0 },
      });

      // Try to create outfit with other user's item
      await expect(Outfit.create({
        userId: testUser._id,
        name: 'Invalid Outfit',
        items: [otherUserItem._id],
        metadata: {},
        aiGenerated: false,
        usage: { timesWorn: 0 },
      })).rejects.toThrow('All clothing items must belong to the user');
    });
  });
});