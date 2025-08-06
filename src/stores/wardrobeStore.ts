import { create } from 'zustand';
import type { ClothingItem, WardrobeFilters, SortOptions } from '../types';
import { wardrobeService } from '../services/api/wardrobeService.js';
import type { PaginatedClothingItems, UploadProgress } from '../services/api/wardrobeService.js';

interface WardrobeState {
  items: ClothingItem[];
  pagination: PaginatedClothingItems['pagination'] | null;
  isLoading: boolean;
  error: string | null;
  filters: WardrobeFilters;
  sortOptions: SortOptions;
  searchQuery: string;
  uploadProgress: UploadProgress[];
  
  // Actions
  fetchItems: (filters?: WardrobeFilters) => Promise<void>;
  loadMoreItems: () => Promise<void>;
  searchItems: (query: string) => Promise<void>;
  uploadItem: (formData: FormData) => Promise<ClothingItem>;
  setItems: (items: ClothingItem[]) => void;
  addItem: (item: ClothingItem) => void;
  updateItem: (id: string, updates: Partial<ClothingItem>) => Promise<void>;
  removeItem: (id: string) => Promise<void>;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  setFilters: (filters: Partial<WardrobeFilters>) => void;
  setSortOptions: (sortOptions: SortOptions) => void;
  setSearchQuery: (query: string) => void;
  clearFilters: () => void;
  fetchUploadProgress: () => Promise<void>;
}

export const useWardrobeStore = create<WardrobeState>((set, get) => ({
  items: [],
  pagination: null,
  isLoading: false,
  error: null,
  filters: {},
  sortOptions: { field: 'createdAt', direction: 'desc' },
  searchQuery: '',
  uploadProgress: [],
  
  fetchItems: async (filters?: WardrobeFilters) => {
    try {
      set({ isLoading: true, error: null });
      
      const currentFilters = filters || get().filters;
      const result = await wardrobeService.getClothingItems({
        ...currentFilters,
        page: 1,
        limit: 20,
      });
      
      set({
        items: result.items,
        pagination: result.pagination,
        filters: currentFilters,
        isLoading: false,
      });
    } catch (error) {
      console.error('Failed to fetch items:', error);
      set({
        error: error instanceof Error ? error.message : 'Failed to fetch items',
        isLoading: false,
      });
    }
  },

  loadMoreItems: async () => {
    try {
      const { pagination, filters } = get();
      if (!pagination?.hasNext) return;

      set({ isLoading: true, error: null });
      
      const result = await wardrobeService.getClothingItems({
        ...filters,
        page: (pagination.page || 1) + 1,
        limit: 20,
      });
      
      set((state) => ({
        items: [...state.items, ...result.items],
        pagination: result.pagination,
        isLoading: false,
      }));
    } catch (error) {
      console.error('Failed to load more items:', error);
      set({
        error: error instanceof Error ? error.message : 'Failed to load more items',
        isLoading: false,
      });
    }
  },

  searchItems: async (query: string) => {
    try {
      set({ isLoading: true, error: null, searchQuery: query });
      
      if (!query.trim()) {
        await get().fetchItems();
        return;
      }
      
      const result = await wardrobeService.searchClothingItems(query);
      
      set({
        items: result.items,
        pagination: result.pagination,
        isLoading: false,
      });
    } catch (error) {
      console.error('Failed to search items:', error);
      set({
        error: error instanceof Error ? error.message : 'Failed to search items',
        isLoading: false,
      });
    }
  },

  uploadItem: async (formData: FormData) => {
    try {
      set({ isLoading: true, error: null });
      
      const newItem = await wardrobeService.uploadClothingItem(formData);
      
      set((state) => ({
        items: [newItem, ...state.items],
        isLoading: false,
      }));
      
      return newItem;
    } catch (error) {
      console.error('Failed to upload item:', error);
      const errorMessage = error instanceof Error ? error.message : 'Failed to upload item';
      set({ error: errorMessage, isLoading: false });
      throw new Error(errorMessage);
    }
  },
  
  setItems: (items) => set({ items, error: null }),
  
  addItem: (item) => set((state) => ({ 
    items: [...state.items, item] 
  })),
  
  updateItem: async (id, updates) => {
    try {
      set({ isLoading: true, error: null });
      
      const updatedItem = await wardrobeService.updateClothingItem(id, updates);
      
      set((state) => ({
        items: state.items.map(item => 
          item._id === id ? updatedItem : item
        ),
        isLoading: false,
      }));
    } catch (error) {
      console.error('Failed to update item:', error);
      set({
        error: error instanceof Error ? error.message : 'Failed to update item',
        isLoading: false,
      });
    }
  },
  
  removeItem: async (id) => {
    try {
      set({ isLoading: true, error: null });
      
      await wardrobeService.deleteClothingItem(id);
      
      set((state) => ({
        items: state.items.filter(item => item._id !== id),
        isLoading: false,
      }));
    } catch (error) {
      console.error('Failed to delete item:', error);
      set({
        error: error instanceof Error ? error.message : 'Failed to delete item',
        isLoading: false,
      });
    }
  },
  
  setLoading: (isLoading) => set({ isLoading }),
  
  setError: (error) => set({ error }),
  
  setFilters: (newFilters) => {
    const updatedFilters = { ...get().filters, ...newFilters };
    set({ filters: updatedFilters });
    get().fetchItems(updatedFilters);
  },
  
  setSortOptions: (sortOptions) => set({ sortOptions }),
  
  setSearchQuery: (query) => set({ searchQuery: query }),
  
  clearFilters: () => {
    set({ filters: {}, searchQuery: '' });
    get().fetchItems({});
  },

  fetchUploadProgress: async () => {
    try {
      const progress = await wardrobeService.getUploadProgress();
      set({ uploadProgress: progress });
    } catch (error) {
      console.error('Failed to fetch upload progress:', error);
    }
  },
}));