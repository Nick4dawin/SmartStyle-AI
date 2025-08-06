// User types
export interface User {
  _id: string;
  email: string;
  profile: {
    name: string;
    avatar?: string;
    preferences: {
      style?: string;
      bodyType?: string;
      preferredColors: string[];
      climate?: string;
    };
  };
  createdAt: Date;
  updatedAt: Date;
}

// Clothing item types
export interface ClothingItem {
  _id: string;
  userId: string;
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

// Outfit types
export interface Outfit {
  _id: string;
  userId: string;
  name: string;
  items: string[]; // ClothingItem IDs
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

// Authentication types
export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  email: string;
  password: string;
  name: string;
}

export interface AuthResponse {
  user: User;
  tokens: AuthTokens;
}

// API response types
export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
  details?: Array<{
    field: string;
    message: string;
  }>;
}

// Common UI types
export interface LoadingState {
  isLoading: boolean;
  error?: string;
}

// Filter and sort types
export interface WardrobeFilters {
  type?: string;
  category?: string;
  color?: string;
  season?: string;
  tags?: string[];
}

export interface SortOptions {
  field: 'name' | 'createdAt' | 'lastWorn' | 'timesWorn';
  direction: 'asc' | 'desc';
}