import { apiClient } from './client.js';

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

export interface WardrobeFilters {
  page?: number;
  limit?: number;
  category?: string;
  type?: string;
  color?: string;
  season?: string;
  tags?: string[];
}

export interface PaginatedClothingItems {
  items: ClothingItem[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    pages: number;
    hasNext: boolean;
    hasPrev: boolean;
  };
}

export interface UploadProgress {
  uploadId: string;
  userId: string;
  fileName: string;
  totalSize: number;
  uploadedSize: number;
  percentage: number;
  status: 'pending' | 'uploading' | 'processing' | 'completed' | 'failed';
  error?: string;
  startTime: string;
  endTime?: string;
}

class WardrobeService {
  async getClothingItems(filters: WardrobeFilters = {}): Promise<PaginatedClothingItems> {
    const params = new URLSearchParams();
    
    Object.entries(filters).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        if (key === 'tags' && Array.isArray(value)) {
          value.forEach(tag => params.append('tags', tag));
        } else {
          params.append(key, value.toString());
        }
      }
    });

    const response = await apiClient.get<PaginatedClothingItems>(`/wardrobe/items?${params.toString()}`);
    return response;
  }

  async getClothingItem(id: string): Promise<ClothingItem> {
    const response = await apiClient.get<ClothingItem>(`/wardrobe/items/${id}`);
    return response;
  }

  async uploadClothingItem(formData: FormData): Promise<ClothingItem> {
    const response = await apiClient.post<ClothingItem>('/wardrobe/items', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response;
  }

  async updateClothingItem(id: string, data: Partial<ClothingItem>): Promise<ClothingItem> {
    const response = await apiClient.put<ClothingItem>(`/wardrobe/items/${id}`, data);
    return response;
  }

  async deleteClothingItem(id: string): Promise<void> {
    await apiClient.delete(`/wardrobe/items/${id}`);
  }

  async searchClothingItems(query: string, page = 1, limit = 20): Promise<PaginatedClothingItems> {
    const params = new URLSearchParams({
      q: query,
      page: page.toString(),
      limit: limit.toString(),
    });

    const response = await apiClient.get<PaginatedClothingItems>(`/wardrobe/items/search?${params.toString()}`);
    return response;
  }

  async getUploadProgress(): Promise<UploadProgress[]> {
    const response = await apiClient.get<UploadProgress[]>('/wardrobe/upload-progress');
    return response;
  }
}

export const wardrobeService = new WardrobeService();