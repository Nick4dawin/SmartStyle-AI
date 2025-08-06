import mongoose, { Schema, Document } from 'mongoose';

export interface OutfitDocument extends Document {
  userId: mongoose.Types.ObjectId;
  name: string;
  items: mongoose.Types.ObjectId[];
  metadata: {
    occasion?: string;
    season?: string;
    mood?: string;
    weather?: {
      temperature: number;
      condition: string;
    };
  };
  aiGenerated: boolean;
  aiReasoning?: string;
  usage: {
    timesWorn: number;
    lastWorn?: Date;
    plannedFor?: Date;
  };
  createdAt: Date;
  updatedAt: Date;
}

const outfitSchema = new Schema<OutfitDocument>({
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
  items: [{
    type: Schema.Types.ObjectId,
    ref: 'ClothingItem',
    required: true,
  }],
  metadata: {
    occasion: {
      type: String,
      enum: [
        'work', 'casual', 'formal', 'party', 'date', 'workout', 'travel',
        'meeting', 'interview', 'wedding', 'vacation', 'home', 'shopping'
      ],
      index: true,
    },
    season: {
      type: String,
      enum: ['spring', 'summer', 'fall', 'winter', 'all-season'],
      index: true,
    },
    mood: {
      type: String,
      enum: ['confident', 'comfortable', 'elegant', 'playful', 'professional', 'relaxed', 'bold'],
    },
    weather: {
      temperature: {
        type: Number,
        min: -50,
        max: 60,
      },
      condition: {
        type: String,
        enum: ['sunny', 'cloudy', 'rainy', 'snowy', 'windy', 'humid', 'dry'],
      },
    },
  },
  aiGenerated: {
    type: Boolean,
    default: false,
    index: true,
  },
  aiReasoning: {
    type: String,
    maxlength: 500,
  },
  usage: {
    timesWorn: {
      type: Number,
      default: 0,
      min: 0,
    },
    lastWorn: {
      type: Date,
    },
    plannedFor: {
      type: Date,
    },
  },
}, {
  timestamps: true,
});

// Indexes for performance
outfitSchema.index({ userId: 1, 'metadata.occasion': 1 });
outfitSchema.index({ userId: 1, 'metadata.season': 1 });
outfitSchema.index({ userId: 1, aiGenerated: 1 });
outfitSchema.index({ userId: 1, createdAt: -1 });
outfitSchema.index({ userId: 1, 'usage.lastWorn': -1 });
outfitSchema.index({ userId: 1, 'usage.plannedFor': 1 });

// Text search index
outfitSchema.index({
  name: 'text',
  aiReasoning: 'text',
});

// Virtual to populate clothing items
outfitSchema.virtual('populatedItems', {
  ref: 'ClothingItem',
  localField: 'items',
  foreignField: '_id',
});

// Method to increment usage
outfitSchema.methods.incrementUsage = function() {
  this.usage.timesWorn += 1;
  this.usage.lastWorn = new Date();
  return this.save();
};

// Method to plan outfit for a date
outfitSchema.methods.planFor = function(date: Date) {
  this.usage.plannedFor = date;
  return this.save();
};

// Static method to find outfits for a specific date
outfitSchema.statics.findPlannedForDate = function(userId: string, date: Date) {
  const startOfDay = new Date(date);
  startOfDay.setHours(0, 0, 0, 0);
  
  const endOfDay = new Date(date);
  endOfDay.setHours(23, 59, 59, 999);
  
  return this.find({
    userId,
    'usage.plannedFor': {
      $gte: startOfDay,
      $lte: endOfDay,
    },
  });
};

// Static method to find similar outfits
outfitSchema.statics.findSimilar = function(userId: string, occasion?: string, season?: string) {
  const query: any = { userId };
  
  if (occasion) {
    query['metadata.occasion'] = occasion;
  }
  
  if (season) {
    query['metadata.season'] = season;
  }
  
  return this.find(query).sort({ 'usage.timesWorn': -1 });
};

// Pre-save middleware to validate items belong to user
outfitSchema.pre('save', async function(next) {
  if (this.isModified('items')) {
    const ClothingItem = mongoose.model('ClothingItem');
    const items = await ClothingItem.find({
      _id: { $in: this.items },
      userId: this.userId,
    });
    
    if (items.length !== this.items.length) {
      throw new Error('All clothing items must belong to the user');
    }
  }
  next();
});

export const Outfit = mongoose.model<OutfitDocument>('Outfit', outfitSchema);