import { describe, it, expect, beforeEach } from 'vitest';
import { UserRepository } from '../repositories/UserRepository.js';
import { WardrobeRepository } from '../repositories/WardrobeRepository.js';
import { OutfitRepository } from '../repositories/OutfitRepository.js';
import { hashPassword } from '../utils/password.js';

describe('Repository Integration Tests', () => {
  let userRepo: UserRepository;
  let wardrobeRepo: WardrobeRepository;
  let outfitRepo: OutfitRepository;
  let testUser: any;

  beforeEach(async () => {
    userRepo = new UserRepository();
    wardrobeRepo = new WardrobeRepository();
    outfitRepo = new OutfitRepository();

    // Create a test user
    testUser = await userRepo.createUser({
      email: 'test@example.com',
      passwordHash: await hashPassword('TestPass123'),
      profile: {
        name: 'Test User',
        preferences: {
          style: 'casual',
          preferredColors: ['blue', 'black'],
        },
      },
    });
  });

  describe('UserRepository', () => {
    it('should create and find user by email', async () => {
      const user = await userRepo.findByEmail('test@example.com');
      expect(user).toBeTruthy();
      expect(user?.email).toBe('test@example.com');
      expect(user?.profile.name).toBe('Test User');
    });

    it('should update user profile', async () => {
      const updatedUser = await userRepo.updateProfile(testUser._id.toString(), {
        name: 'Updated Name',
        avatar: 'https://example.com/avatar.jpg',
      });

      expect(updatedUser?.profile.name).toBe('Updated Name');
      expect(updatedUser?.profile.avatar).toBe('https://example.com/avatar.jpg');
    });

    it('should update user preferences', async () => {
      const updatedUser = await userRepo.updatePreferences(testUser._id.toString(), {
        style: 'formal',
        climate: 'cold',
      });

      expect(updatedUser?.profile.preferences.style).toBe('formal');
      expect(updatedUser?.profile.preferences.climate).toBe('cold');
    });

    it('should link Google account', async () => {
      const linkedUser = await userRepo.linkGoogleAccount(
        testUser._id.toString(),
        'google123',
        'https://google.com/avatar.jpg'
      );

      expect(linkedUser?.googleId).toBe('google123');
      expect(linkedUser?.profile.avatar).toBe('https://google.com/avatar.jpg');
    });

    it('should get user stats', async () => {
      // Create some test data
      await wardrobeRepo.create({
        userId: testUser._id,
        name: 'Test Shirt',
        type: 'shirt',
        category: 'casual',
        attributes: { color: 'blue' },
        images: { front: 'front.jpg', thumbnail: 'thumb.jpg' },
        tags: [],
        usage: { timesWorn: 0 },
      });

      const stats = await userRepo.getUserStats(testUser._id.toString());
      expect(stats).toBeTruthy();
      expect(stats?.totalClothingItems).toBe(1);
      expect(stats?.totalOutfits).toBe(0);
    });

    it('should delete user and all data', async () => {
      // Create test data
      const item = await wardrobeRepo.create({
        userId: testUser._id,
        name: 'Test Item',
        type: 'shirt',
        category: 'casual',
        attributes: { color: 'blue' },
        images: { front: 'front.jpg', thumbnail: 'thumb.jpg' },
        tags: [],
        usage: { timesWorn: 0 },
      });

      await outfitRepo.create({
        userId: testUser._id,
        name: 'Test Outfit',
        items: [item._id],
        metadata: {},
        aiGenerated: false,
        usage: { timesWorn: 0 },
      });

      const result = await userRepo.deleteUserAndData(testUser._id.toString());
      
      expect(result.user).toBeTruthy();
      expect(result.deletedClothingItems).toBe(1);
      expect(result.deletedOutfits).toBe(1);

      // Verify data is deleted
      const deletedUser = await userRepo.findById(testUser._id.toString());
      expect(deletedUser).toBeNull();
    });
  });

  describe('WardrobeRepository', () => {
    let clothingItems: any[];

    beforeEach(async () => {
      clothingItems = await Promise.all([
        wardrobeRepo.create({
          userId: testUser._id,
          name: 'Blue Jeans',
          type: 'jeans',
          category: 'casual',
          attributes: {
            color: 'blue',
            brand: 'Levi\'s',
            season: ['fall', 'winter'],
          },
          images: { front: 'front.jpg', thumbnail: 'thumb.jpg' },
          tags: ['favorite', 'comfortable'],
          usage: { timesWorn: 5 },
        }),
        wardrobeRepo.create({
          userId: testUser._id,
          name: 'White Shirt',
          type: 'shirt',
          category: 'formal',
          attributes: {
            color: 'white',
            brand: 'Hugo Boss',
            season: ['all-season'],
          },
          images: { front: 'front.jpg', thumbnail: 'thumb.jpg' },
          tags: ['work'],
          usage: { timesWorn: 10 },
        }),
        wardrobeRepo.create({
          userId: testUser._id,
          name: 'Red Dress',
          type: 'dress',
          category: 'party',
          attributes: {
            color: 'red',
            season: ['summer'],
          },
          images: { front: 'front.jpg', thumbnail: 'thumb.jpg' },
          tags: ['special'],
          usage: { timesWorn: 2 },
        }),
      ]);
    });

    it('should find items by user with filters', async () => {
      const casualItems = await wardrobeRepo.findByUserId(testUser._id.toString(), {
        category: 'casual',
      });
      expect(casualItems).toHaveLength(1);
      expect(casualItems[0].name).toBe('Blue Jeans');

      const blueItems = await wardrobeRepo.findByUserId(testUser._id.toString(), {
        color: 'blue',
      });
      expect(blueItems).toHaveLength(1);
      expect(blueItems[0].attributes.color).toBe('blue');
    });

    it('should search items with text search', async () => {
      const searchResults = await wardrobeRepo.searchItems(
        testUser._id.toString(),
        'Levi\'s'
      );
      expect(searchResults).toHaveLength(1);
      expect(searchResults[0].attributes.brand).toBe('Levi\'s');
    });

    it('should find items by type and category', async () => {
      const shirts = await wardrobeRepo.findByType(testUser._id.toString(), 'shirt');
      expect(shirts).toHaveLength(1);
      expect(shirts[0].type).toBe('shirt');

      const formalItems = await wardrobeRepo.findByCategory(testUser._id.toString(), 'formal');
      expect(formalItems).toHaveLength(1);
      expect(formalItems[0].category).toBe('formal');
    });

    it('should find items by tags and season', async () => {
      const favoriteItems = await wardrobeRepo.findByTags(testUser._id.toString(), ['favorite']);
      expect(favoriteItems).toHaveLength(1);
      expect(favoriteItems[0].tags).toContain('favorite');

      const summerItems = await wardrobeRepo.findBySeason(testUser._id.toString(), 'summer');
      expect(summerItems).toHaveLength(1);
      expect(summerItems[0].attributes.season).toContain('summer');
    });

    it('should find most worn items', async () => {
      const mostWorn = await wardrobeRepo.findMostWornItems(testUser._id.toString(), 2);
      expect(mostWorn).toHaveLength(2);
      expect(mostWorn[0].usage.timesWorn).toBeGreaterThanOrEqual(mostWorn[1].usage.timesWorn);
    });

    it('should increment usage', async () => {
      const item = clothingItems[0];
      const initialWorn = item.usage.timesWorn;
      
      const updatedItem = await wardrobeRepo.incrementUsage(item._id.toString());
      expect(updatedItem?.usage.timesWorn).toBe(initialWorn + 1);
    });

    it('should add and remove tags', async () => {
      const item = clothingItems[0];
      
      // Add tags
      const withNewTags = await wardrobeRepo.addTags(item._id.toString(), ['new-tag', 'another-tag']);
      expect(withNewTags?.tags).toContain('new-tag');
      expect(withNewTags?.tags).toContain('another-tag');
      
      // Remove tags
      const withoutTags = await wardrobeRepo.removeTags(item._id.toString(), ['new-tag']);
      expect(withoutTags?.tags).not.toContain('new-tag');
      expect(withoutTags?.tags).toContain('another-tag');
    });

    it('should get usage statistics', async () => {
      const stats = await wardrobeRepo.getUsageStats(testUser._id.toString());
      
      expect(stats.totalItems).toBe(3);
      expect(stats.totalWorn).toBe(17); // 5 + 10 + 2
      expect(stats.mostWornItem?.name).toBe('White Shirt');
      expect(stats.recentlyAdded).toHaveLength(3);
    });

    it('should get color and type distribution', async () => {
      const colorDist = await wardrobeRepo.getColorDistribution(testUser._id.toString());
      expect(colorDist).toHaveLength(3);
      expect(colorDist.find(c => c.color === 'blue')?.count).toBe(1);

      const typeDist = await wardrobeRepo.getTypeDistribution(testUser._id.toString());
      expect(typeDist).toHaveLength(3);
      expect(typeDist.find(t => t.type === 'jeans')?.count).toBe(1);
    });

    it('should handle pagination', async () => {
      const result = await wardrobeRepo.findByUserId(
        testUser._id.toString(),
        {},
        { page: 1, limit: 2 }
      );

      expect(result.data).toHaveLength(2);
      expect(result.pagination.page).toBe(1);
      expect(result.pagination.limit).toBe(2);
      expect(result.pagination.total).toBe(3);
      expect(result.pagination.pages).toBe(2);
      expect(result.pagination.hasNext).toBe(true);
      expect(result.pagination.hasPrev).toBe(false);
    });
  });

  describe('OutfitRepository', () => {
    let clothingItems: any[];
    let outfits: any[];

    beforeEach(async () => {
      // Create clothing items
      clothingItems = await Promise.all([
        wardrobeRepo.create({
          userId: testUser._id,
          name: 'White Shirt',
          type: 'shirt',
          category: 'formal',
          attributes: { color: 'white' },
          images: { front: 'front.jpg', thumbnail: 'thumb.jpg' },
          tags: [],
          usage: { timesWorn: 0 },
        }),
        wardrobeRepo.create({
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

      // Create outfits
      outfits = await Promise.all([
        outfitRepo.create({
          userId: testUser._id,
          name: 'Business Meeting',
          items: clothingItems.map(item => item._id),
          metadata: {
            occasion: 'work',
            season: 'fall',
            mood: 'professional',
          },
          aiGenerated: false,
          usage: { timesWorn: 5 },
        }),
        outfitRepo.create({
          userId: testUser._id,
          name: 'AI Casual Look',
          items: [clothingItems[0]._id],
          metadata: {
            occasion: 'casual',
            season: 'summer',
          },
          aiGenerated: true,
          aiReasoning: 'Perfect for a relaxed day out',
          usage: { timesWorn: 2 },
        }),
      ]);
    });

    it('should find outfits by user with filters', async () => {
      const workOutfits = await outfitRepo.findByUserId(testUser._id.toString(), {
        occasion: 'work',
      });
      expect(workOutfits).toHaveLength(1);
      expect(workOutfits[0].metadata.occasion).toBe('work');

      const aiOutfits = await outfitRepo.findByUserId(testUser._id.toString(), {
        aiGenerated: true,
      });
      expect(aiOutfits).toHaveLength(1);
      expect(aiOutfits[0].aiGenerated).toBe(true);
    });

    it('should search outfits', async () => {
      const searchResults = await outfitRepo.searchOutfits(
        testUser._id.toString(),
        'Business'
      );
      expect(searchResults).toHaveLength(1);
      expect(searchResults[0].name).toBe('Business Meeting');
    });

    it('should find outfits by occasion and season', async () => {
      const workOutfits = await outfitRepo.findByOccasion(testUser._id.toString(), 'work');
      expect(workOutfits).toHaveLength(1);

      const fallOutfits = await outfitRepo.findBySeason(testUser._id.toString(), 'fall');
      expect(fallOutfits).toHaveLength(1);
    });

    it('should find AI generated outfits', async () => {
      const aiOutfits = await outfitRepo.findAIGenerated(testUser._id.toString());
      expect(aiOutfits).toHaveLength(1);
      expect(aiOutfits[0].aiGenerated).toBe(true);
    });

    it('should find most worn outfits', async () => {
      const mostWorn = await outfitRepo.findMostWornOutfits(testUser._id.toString(), 2);
      expect(mostWorn).toHaveLength(2);
      expect(mostWorn[0].usage.timesWorn).toBeGreaterThanOrEqual(mostWorn[1].usage.timesWorn);
    });

    it('should find outfits with specific item', async () => {
      const outfitsWithShirt = await outfitRepo.findOutfitsWithItem(
        testUser._id.toString(),
        clothingItems[0]._id.toString()
      );
      expect(outfitsWithShirt).toHaveLength(2);
    });

    it('should increment usage', async () => {
      const outfit = outfits[0];
      const initialWorn = outfit.usage.timesWorn;
      
      const updatedOutfit = await outfitRepo.incrementUsage(outfit._id.toString());
      expect(updatedOutfit?.usage.timesWorn).toBe(initialWorn + 1);
    });

    it('should plan outfit for date', async () => {
      const outfit = outfits[0];
      const plannedDate = new Date();
      plannedDate.setDate(plannedDate.getDate() + 1);
      
      const plannedOutfit = await outfitRepo.planOutfit(outfit._id.toString(), plannedDate);
      expect(plannedOutfit?.usage.plannedFor).toEqual(plannedDate);
    });

    it('should find planned outfits for date', async () => {
      const outfit = outfits[0];
      const plannedDate = new Date();
      plannedDate.setDate(plannedDate.getDate() + 1);
      
      await outfitRepo.planOutfit(outfit._id.toString(), plannedDate);
      
      const plannedOutfits = await outfitRepo.findPlannedForDate(
        testUser._id.toString(),
        plannedDate
      );
      expect(plannedOutfits).toHaveLength(1);
      expect(plannedOutfits[0]._id.toString()).toBe(outfit._id.toString());
    });

    it('should update metadata', async () => {
      const outfit = outfits[0];
      
      const updatedOutfit = await outfitRepo.updateMetadata(outfit._id.toString(), {
        mood: 'confident',
        weather: { temperature: 20, condition: 'sunny' },
      });
      
      expect(updatedOutfit?.metadata.mood).toBe('confident');
      expect(updatedOutfit?.metadata.weather?.temperature).toBe(20);
    });

    it('should add and remove items from outfit', async () => {
      const outfit = outfits[1]; // This one has only 1 item
      const initialItemCount = outfit.items.length;
      
      // Add item
      const withNewItem = await outfitRepo.addItemToOutfit(
        outfit._id.toString(),
        clothingItems[1]._id.toString()
      );
      expect(withNewItem?.items).toHaveLength(initialItemCount + 1);
      
      // Remove item
      const withoutItem = await outfitRepo.removeItemFromOutfit(
        outfit._id.toString(),
        clothingItems[1]._id.toString()
      );
      expect(withoutItem?.items).toHaveLength(initialItemCount);
    });

    it('should get outfit statistics', async () => {
      const stats = await outfitRepo.getOutfitStats(testUser._id.toString());
      
      expect(stats.totalOutfits).toBe(2);
      expect(stats.totalWorn).toBe(7); // 5 + 2
      expect(stats.aiGeneratedCount).toBe(1);
      expect(stats.manualCount).toBe(1);
      expect(stats.mostWornOutfit?.name).toBe('Business Meeting');
    });

    it('should get occasion and season distribution', async () => {
      const occasionDist = await outfitRepo.getOccasionDistribution(testUser._id.toString());
      expect(occasionDist).toHaveLength(2);
      expect(occasionDist.find(o => o.occasion === 'work')?.count).toBe(1);

      const seasonDist = await outfitRepo.getSeasonDistribution(testUser._id.toString());
      expect(seasonDist).toHaveLength(2);
      expect(seasonDist.find(s => s.season === 'fall')?.count).toBe(1);
    });

    it('should get calendar view', async () => {
      const outfit = outfits[0];
      const plannedDate = new Date();
      plannedDate.setDate(plannedDate.getDate() + 1);
      
      await outfitRepo.planOutfit(outfit._id.toString(), plannedDate);
      
      const startDate = new Date();
      const endDate = new Date();
      endDate.setDate(endDate.getDate() + 7);
      
      const calendarView = await outfitRepo.getCalendarView(
        testUser._id.toString(),
        startDate,
        endDate
      );
      
      expect(calendarView).toHaveLength(1);
      expect(calendarView[0].outfits).toHaveLength(1);
    });
  });
});