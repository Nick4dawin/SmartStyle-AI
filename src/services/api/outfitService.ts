import { apiClient } from './client.js';
import type { Outfit } from '../../types';

export interface CreateOutfitRequest {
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
}

export interface UpdateOutfitRequest extends Partial<CreateOutfitRequest> {}

export interface OutfitFilters {
  page?: number;
  limit?: number;
  occasion?: string;
  season?: string;
  mood?: string;
}

export interface PaginatedOutfits {
  items: Outfit[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    pages: number;
    hasNext: boolean;
    hasPrev: boolean;
  };
}

class OutfitService {
  async getOutfits(filters: OutfitFilters = {}): Promise<PaginatedOutfits> {
    const params = new URLSearchParams();
    
    Object.entries(filters).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        params.append(key, value.toString());
      }
    });

    const response = await apiClient.get<PaginatedOutfits>(`/outfits?${params.toString()}`);
    return response;
  }

  async getOutfit(id: string): Promise<Outfit> {
    const response = await apiClient.get<Outfit>(`/outfits/${id}`);
    return response;
  }

  async createOutfit(data: CreateOutfitRequest): Promise<Outfit> {
    const response = await apiClient.post<Outfit>('/outfits', data);
    return response;
  }

  async updateOutfit(id: string, data: UpdateOutfitRequest): Promise<Outfit> {
    const response = await apiClient.put<Outfit>(`/outfits/${id}`, data);
    return response;
  }

  async deleteOutfit(id: string): Promise<void> {
    await apiClient.delete(`/outfits/${id}`);
  }

  async searchOutfits(query: string, page = 1, limit = 20): Promise<PaginatedOutfits> {
    const params = new URLSearchParams({
      q: query,
      page: page.toString(),
      limit: limit.toString(),
    });

    const response = await apiClient.get<PaginatedOutfits>(`/outfits/search?${params.toString()}`);
    return response;
  }

  async getOutfitsByDate(date: string): Promise<Outfit[]> {
    const response = await apiClient.get<Outfit[]>(`/outfits/calendar/${date}`);
    return response;
  }

  async markOutfitAsWorn(id: string, date?: string): Promise<Outfit> {
    const response = await apiClient.post<Outfit>(`/outfits/${id}/worn`, {
      date: date || new Date().toISOString(),
    });
    return response;
  }

  async planOutfit(id: string, date: string): Promise<Outfit> {
    const response = await apiClient.post<Outfit>(`/outfits/${id}/plan`, { date });
    return response;
  }

  async duplicateOutfit(id: string, name?: string): Promise<Outfit> {
    const response = await apiClient.post<Outfit>(`/outfits/${id}/duplicate`, {
      name: name || undefined,
    });
    return response;
  }

  async shareOutfit(id: string): Promise<{ shareUrl: string; shareId: string }> {
    const response = await apiClient.post<{ shareUrl: string; shareId: string }>(`/outfits/${id}/share`);
    return response;
  }

  async getSharedOutfit(shareId: string): Promise<Outfit> {
    const response = await apiClient.get<Outfit>(`/outfits/shared/${shareId}`);
    return response;
  }

  async getCalendarView(startDate: string, endDate: string): Promise<Array<{ date: string; outfits: Outfit[] }>> {
    const params = new URLSearchParams({
      startDate,
      endDate,
    });

    const response = await apiClient.get<Array<{ date: string; outfits: Outfit[] }>>(`/outfits/calendar?${params.toString()}`);
    return response;
  }
}

export const outfitService = new OutfitService();