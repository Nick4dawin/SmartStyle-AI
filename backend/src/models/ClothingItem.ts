import mongoose, { Schema, Document } from 'mongoose';

export interface ClothingItemDocument extends Document {
  userId: mongoose.Types.ObjectId;
  name: string;
  type: string;
  category: string;
  attributes: {
    color: string;
    material?: string;
    brand?: string;
    size?: string;
    season: string[];
    pattern?: string;
  };
  images: {
    front: string;
    back?: string;
    thumbnail: string;
  };
  model3D?: {
    url: string;
    format: string;
    fileSize: number;
    generationStatus: 'pending' | 'processing' | 'completed' | 'failed';
  };
  tags: string[];
  usage: {
    timesWorn: number;
    lastWorn?: Date;
    costPerWear?: number;
  };
  aiGenerated?: {
    autoTags: string[];
    confidence: number;
  };
  createdAt: Date;
  updatedAt: Date;
}

const clothingItemSchema = new Schema<ClothingItemDocument>({
  userId: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true,
  },
  name: {
    type: String,
    required: true,
    trim: true,
    maxlength: 100,
  },
  type: {
    type: String,
    required: true,
    enum: [
      'shirt', 'blouse', 't-shirt', 'tank-top', 'sweater', 'hoodie', 'jacket', 'coat',
      'dress', 'skirt', 'pants', 'jeans', 'shorts', 'leggings',
      'shoes', 'sneakers', 'boots', 'sandals', 'heels',
      'accessories', 'hat', 'scarf', 'belt', 'bag', 'jewelry',
      'underwear', 'socks', 'swimwear', 'sleepwear', 'activewear'
    ],
    index: true,
  },
  category: {
    type: String,
    required: true,
    enum: ['casual', 'formal', 'business', 'sports', 'party', 'vacation', 'home'],
    index: true,
  },
  attributes: {
    color: {
      type: String,
      required: true,
      index: true,
    },
    material: {
      type: String,
      trim: true,
    },
    brand: {
      type: String,
      trim: true,
    },
    size: {
      type: String,
      trim: true,
    },
    season: [{
      type: String,
      enum: ['spring', 'summer', 'fall', 'winter', 'all-season'],
    }],
    pattern: {
      type: String,
      enum: ['solid', 'striped', 'polka-dot', 'floral', 'geometric', 'animal-print', 'plaid', 'other'],
    },
  },
  images: {
    front: {
      type: String,
      required: true,
    },
    back: {
      type: String,
    },
    thumbnail: {
      type: String,
      required: true,
    },
  },
  model3D: {
    url: {
      type: String,
    },
    format: {
      type: String,
      enum: ['glTF', 'OBJ', 'FBX'],
    },
    fileSize: {
      type: Number,
    },
    generationStatus: {
      type: String,
      enum: ['pending', 'processing', 'completed', 'failed'],
      default: 'pending',
    },
  },
  tags: [{
    type: String,
    trim: true,
    lowercase: true,
  }],
  usage: {
    timesWorn: {
      type: Number,
      default: 0,
      min: 0,
    },
    lastWorn: {
      type: Date,
    },
    costPerWear: {
      type: Number,
      min: 0,
    },
  },
  aiGenerated: {
    autoTags: [{
      type: String,
      trim: true,
    }],
    confidence: {
      type: Number,
      min: 0,
      max: 1,
    },
  },
}, {
  timestamps: true,
});

// Indexes for performance
clothingItemSchema.index({ userId: 1, type: 1 });
clothingItemSchema.index({ userId: 1, category: 1 });
clothingItemSchema.index({ userId: 1, 'attributes.color': 1 });
clothingItemSchema.index({ userId: 1, tags: 1 });
clothingItemSchema.index({ userId: 1, createdAt: -1 });
clothingItemSchema.index({ userId: 1, 'usage.lastWorn': -1 });

// Text search index
clothingItemSchema.index({
  name: 'text',
  'attributes.brand': 'text',
  tags: 'text',
});

// Virtual for calculating cost per wear
clothingItemSchema.virtual('calculatedCostPerWear').get(function() {
  if (this.usage.costPerWear && this.usage.timesWorn > 0) {
    return this.usage.costPerWear / this.usage.timesWorn;
  }
  return null;
});

// Method to increment usage
clothingItemSchema.methods.incrementUsage = function() {
  this.usage.timesWorn += 1;
  this.usage.lastWorn = new Date();
  return this.save();
};

// Static method to find underused items
clothingItemSchema.statics.findUnderusedItems = function(userId: string, threshold: number = 30) {
  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - threshold);
  
  return this.find({
    userId,
    $or: [
      { 'usage.lastWorn': { $lt: thirtyDaysAgo } },
      { 'usage.lastWorn': { $exists: false } },
      { 'usage.timesWorn': { $lte: 1 } }
    ]
  });
};

export const ClothingItem = mongoose.model<ClothingItemDocument>('ClothingItem', clothingItemSchema);