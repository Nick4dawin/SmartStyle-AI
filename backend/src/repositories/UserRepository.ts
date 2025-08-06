import { FilterQuery } from 'mongoose';
import { BaseRepository } from './BaseRepository.js';
import { User, UserDocument } from '../models/User.js';

export class UserRepository extends BaseRepository<UserDocument> {
  constructor() {
    super(User);
  }

  async findByEmail(email: string): Promise<UserDocument | null> {
    try {
      return await this.findOne({ email: email.toLowerCase() });
    } catch (error) {
      this.handleError(error, 'findByEmail');
      throw error;
    }
  }

  async findByGoogleId(googleId: string): Promise<UserDocument | null> {
    try {
      return await this.findOne({ googleId });
    } catch (error) {
      this.handleError(error, 'findByGoogleId');
      throw error;
    }
  }

  async createUser(userData: {
    email: string;
    passwordHash?: string;
    googleId?: string;
    profile: {
      name: string;
      avatar?: string;
      preferences?: any;
    };
  }): Promise<UserDocument> {
    try {
      const user = await this.create({
        ...userData,
        email: userData.email.toLowerCase(),
      });
      return user;
    } catch (error) {
      this.handleError(error, 'createUser');
      throw error;
    }
  }

  async updateProfile(
    userId: string,
    profileData: Partial<UserDocument['profile']>
  ): Promise<UserDocument | null> {
    try {
      return await this.updateById(userId, {
        $set: {
          'profile.name': profileData.name,
          'profile.avatar': profileData.avatar,
          'profile.preferences': profileData.preferences,
        },
      });
    } catch (error) {
      this.handleError(error, 'updateProfile');
      throw error;
    }
  }

  async updatePreferences(
    userId: string,
    preferences: Partial<UserDocument['profile']['preferences']>
  ): Promise<UserDocument | null> {
    try {
      return await this.updateById(userId, {
        $set: {
          'profile.preferences': preferences,
        },
      });
    } catch (error) {
      this.handleError(error, 'updatePreferences');
      throw error;
    }
  }

  async linkGoogleAccount(userId: string, googleId: string, avatar?: string): Promise<UserDocument | null> {
    try {
      const updateData: any = { googleId };
      if (avatar) {
        updateData['profile.avatar'] = avatar;
      }
      
      return await this.updateById(userId, { $set: updateData });
    } catch (error) {
      this.handleError(error, 'linkGoogleAccount');
      throw error;
    }
  }

  async unlinkGoogleAccount(userId: string): Promise<UserDocument | null> {
    try {
      return await this.updateById(userId, {
        $unset: { googleId: 1 },
      });
    } catch (error) {
      this.handleError(error, 'unlinkGoogleAccount');
      throw error;
    }
  }

  async findUsersWithPreference(
    preferenceKey: string,
    preferenceValue: any
  ): Promise<UserDocument[]> {
    try {
      const filter: FilterQuery<UserDocument> = {};
      filter[`profile.preferences.${preferenceKey}`] = preferenceValue;
      return await this.find(filter);
    } catch (error) {
      this.handleError(error, 'findUsersWithPreference');
      throw error;
    }
  }

  async getUserStats(userId: string): Promise<{
    totalClothingItems: number;
    totalOutfits: number;
    joinedDate: Date;
    lastActive: Date;
  } | null> {
    try {
      const user = await this.findById(userId);
      if (!user) return null;

      const [clothingStats, outfitStats] = await Promise.all([
        this.model.db.collection('clothingitems').countDocuments({ userId: this.createObjectId(userId) }),
        this.model.db.collection('outfits').countDocuments({ userId: this.createObjectId(userId) }),
      ]);

      return {
        totalClothingItems: clothingStats,
        totalOutfits: outfitStats,
        joinedDate: user.createdAt,
        lastActive: user.updatedAt,
      };
    } catch (error) {
      this.handleError(error, 'getUserStats');
      throw error;
    }
  }

  async deleteUserAndData(userId: string): Promise<{
    user: UserDocument | null;
    deletedClothingItems: number;
    deletedOutfits: number;
  }> {
    try {
      // Try with transaction first, fallback to sequential operations
      try {
        return await this.transaction(async (session) => {
          // Delete user's clothing items
          const clothingResult = await this.model.db
            .collection('clothingitems')
            .deleteMany({ userId: this.createObjectId(userId) }, { session });

          // Delete user's outfits
          const outfitResult = await this.model.db
            .collection('outfits')
            .deleteMany({ userId: this.createObjectId(userId) }, { session });

          // Delete user
          const user = await this.model.findByIdAndDelete(userId, { session });

          return {
            user,
            deletedClothingItems: clothingResult.deletedCount,
            deletedOutfits: outfitResult.deletedCount,
          };
        });
      } catch (transactionError: any) {
        // If transaction fails (e.g., not a replica set), do sequential operations
        if (transactionError.code === 20 || transactionError.codeName === 'IllegalOperation') {
          console.warn('Transactions not supported, falling back to sequential operations');
          
          // Delete user's clothing items
          const clothingResult = await this.model.db
            .collection('clothingitems')
            .deleteMany({ userId: this.createObjectId(userId) });

          // Delete user's outfits
          const outfitResult = await this.model.db
            .collection('outfits')
            .deleteMany({ userId: this.createObjectId(userId) });

          // Delete user
          const user = await this.model.findByIdAndDelete(userId);

          return {
            user,
            deletedClothingItems: clothingResult.deletedCount,
            deletedOutfits: outfitResult.deletedCount,
          };
        }
        throw transactionError;
      }
    } catch (error) {
      this.handleError(error, 'deleteUserAndData');
      throw error;
    }
  }
}