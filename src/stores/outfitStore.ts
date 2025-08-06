import { create } from 'zustand';
import type { Outfit } from '../types';
import { outfitService } from '../services/api/outfitService.js';
import type { CreateOutfitRequest, UpdateOutfitRequest, OutfitFilters, PaginatedOutfits } from '../services/api/outfitService.js';

interface OutfitState {
  outfits: Outfit[];
  pagination: PaginatedOutfits['pagination'] | null;
  isLoading: boolean;
  error: string | null;
  filters: OutfitFilters;
  searchQuery: string;
  
  // Current outfit being built
  currentOutfit: {
    name: string;
    items: string[];
    metadata: {
      occasion?: string;
      season?: string;
      mood?: string;
      weather?: {
        temperature: number;
        condition: string;
      };
    };
  } | null;
  
  // Actions
  fetchOutfits: (filters?: OutfitFilters) => Promise<void>;
  searchOutfits: (query: string) => Promise<void>;
  createOutfit: (data: CreateOutfitRequest) => Promise<Outfit>;
  updateOutfit: (id: string, data: UpdateOutfitRequest) => Promise<void>;
  deleteOutfit: (id: string) => Promise<void>;
  markAsWorn: (id: string, date?: string) => Promise<void>;
  planOutfit: (id: string, date: string) => Promise<void>;
  duplicateOutfit: (id: string, name?: string) => Promise<Outfit>;
  
  // Outfit builder actions
  startNewOutfit: () => void;
  updateCurrentOutfit: (updates: Partial<OutfitState['currentOutfit']>) => void;
  addItemToCurrentOutfit: (itemId: string) => void;
  removeItemFromCurrentOutfit: (itemId: string) => void;
  saveCurrentOutfit: () => Promise<Outfit | null>;
  clearCurrentOutfit: () => void;
  
  // Filter and search actions
  setFilters: (filters: Partial<OutfitFilters>) => void;
  clearFilters: () => void;
  setSearchQuery: (query: string) => void;
  
  // Utility actions
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
}

export const useOutfitStore = create<OutfitState>((set, get) => ({
  // Initial state
  outfits: [],
  pagination: null,
  isLoading: false,
  error: null,
  filters: {},
  searchQuery: '',
  currentOutfit: null,

  // Actions
  fetchOutfits: async (filters?: OutfitFilters) => {
    try {
      set({ isLoading: true, error: null });
      
      const currentFilters = filters || get().filters;
      const result = await outfitService.getOutfits({
        ...currentFilters,
        page: currentFilters.page || 1,
        limit: currentFilters.limit || 20,
      });
      
      set({
        outfits: result.items,
        pagination: result.pagination,
        filters: currentFilters,
        isLoading: false,
      });
    } catch (error) {
      console.error('Failed to fetch outfits:', error);
      set({
        error: error instanceof Error ? error.message : 'Failed to fetch outfits',
        isLoading: false,
      });
    }
  },

  searchOutfits: async (query: string) => {
    try {
      set({ isLoading: true, error: null, searchQuery: query });
      
      if (!query.trim()) {
        await get().fetchOutfits();
        return;
      }
      
      const result = await outfitService.searchOutfits(query);
      
      set({
        outfits: result.items,
        pagination: result.pagination,
        isLoading: false,
      });
    } catch (error) {
      console.error('Failed to search outfits:', error);
      set({
        error: error instanceof Error ? error.message : 'Failed to search outfits',
        isLoading: false,
      });
    }
  },

  createOutfit: async (data: CreateOutfitRequest) => {
    try {
      set({ isLoading: true, error: null });
      
      const newOutfit = await outfitService.createOutfit(data);
      
      set((state) => ({
        outfits: [newOutfit, ...state.outfits],
        isLoading: false,
      }));
      
      return newOutfit;
    } catch (error) {
      console.error('Failed to create outfit:', error);
      const errorMessage = error instanceof Error ? error.message : 'Failed to create outfit';
      set({ error: errorMessage, isLoading: false });
      throw new Error(errorMessage);
    }
  },

  updateOutfit: async (id: string, data: UpdateOutfitRequest) => {
    try {
      set({ isLoading: true, error: null });
      
      const updatedOutfit = await outfitService.updateOutfit(id, data);
      
      set((state) => ({
        outfits: state.outfits.map(outfit => 
          outfit._id === id ? updatedOutfit : outfit
        ),
        isLoading: false,
      }));
    } catch (error) {
      console.error('Failed to update outfit:', error);
      set({
        error: error instanceof Error ? error.message : 'Failed to update outfit',
        isLoading: false,
      });
    }
  },

  deleteOutfit: async (id: string) => {
    try {
      set({ isLoading: true, error: null });
      
      await outfitService.deleteOutfit(id);
      
      set((state) => ({
        outfits: state.outfits.filter(outfit => outfit._id !== id),
        isLoading: false,
      }));
    } catch (error) {
      console.error('Failed to delete outfit:', error);
      set({
        error: error instanceof Error ? error.message : 'Failed to delete outfit',
        isLoading: false,
      });
    }
  },

  markAsWorn: async (id: string, date?: string) => {
    try {
      const updatedOutfit = await outfitService.markOutfitAsWorn(id, date);
      
      set((state) => ({
        outfits: state.outfits.map(outfit => 
          outfit._id === id ? updatedOutfit : outfit
        ),
      }));
    } catch (error) {
      console.error('Failed to mark outfit as worn:', error);
      set({
        error: error instanceof Error ? error.message : 'Failed to mark outfit as worn',
      });
    }
  },

  planOutfit: async (id: string, date: string) => {
    try {
      const updatedOutfit = await outfitService.planOutfit(id, date);
      
      set((state) => ({
        outfits: state.outfits.map(outfit => 
          outfit._id === id ? updatedOutfit : outfit
        ),
      }));
    } catch (error) {
      console.error('Failed to plan outfit:', error);
      set({
        error: error instanceof Error ? error.message : 'Failed to plan outfit',
      });
    }
  },

  duplicateOutfit: async (id: string, name?: string) => {
    try {
      set({ isLoading: true, error: null });
      
      const duplicatedOutfit = await outfitService.duplicateOutfit(id, name);
      
      set((state) => ({
        outfits: [duplicatedOutfit, ...state.outfits],
        isLoading: false,
      }));
      
      return duplicatedOutfit;
    } catch (error) {
      console.error('Failed to duplicate outfit:', error);
      const errorMessage = error instanceof Error ? error.message : 'Failed to duplicate outfit';
      set({ error: errorMessage, isLoading: false });
      throw new Error(errorMessage);
    }
  },

  // Outfit builder actions
  startNewOutfit: () => {
    set({
      currentOutfit: {
        name: '',
        items: [],
        metadata: {},
      },
    });
  },

  updateCurrentOutfit: (updates) => {
    set((state) => ({
      currentOutfit: state.currentOutfit ? {
        ...state.currentOutfit,
        ...updates,
      } : null,
    }));
  },

  addItemToCurrentOutfit: (itemId: string) => {
    set((state) => ({
      currentOutfit: state.currentOutfit ? {
        ...state.currentOutfit,
        items: [...state.currentOutfit.items, itemId],
      } : null,
    }));
  },

  removeItemFromCurrentOutfit: (itemId: string) => {
    set((state) => ({
      currentOutfit: state.currentOutfit ? {
        ...state.currentOutfit,
        items: state.currentOutfit.items.filter(id => id !== itemId),
      } : null,
    }));
  },

  saveCurrentOutfit: async () => {
    const { currentOutfit } = get();
    if (!currentOutfit || !currentOutfit.name.trim() || currentOutfit.items.length === 0) {
      throw new Error('Outfit must have a name and at least one item');
    }

    try {
      const newOutfit = await get().createOutfit(currentOutfit);
      set({ currentOutfit: null });
      return newOutfit;
    } catch (error) {
      throw error;
    }
  },

  clearCurrentOutfit: () => {
    set({ currentOutfit: null });
  },

  // Filter and search actions
  setFilters: (newFilters: Partial<OutfitFilters>) => {
    const updatedFilters = { ...get().filters, ...newFilters };
    set({ filters: updatedFilters });
    get().fetchOutfits(updatedFilters);
  },

  clearFilters: () => {
    const defaultFilters = {};
    set({ filters: defaultFilters, searchQuery: '' });
    get().fetchOutfits(defaultFilters);
  },

  setSearchQuery: (query: string) => {
    set({ searchQuery: query });
  },

  // Utility actions
  setLoading: (isLoading: boolean) => set({ isLoading }),
  setError: (error: string | null) => set({ error }),
}));