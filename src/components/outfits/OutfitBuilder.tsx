import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useOutfitStore } from '../../stores/outfitStore';
import { useWardrobeStore } from '../../stores/wardrobeStore';
import type { ClothingItem } from '../../types';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';

interface OutfitBuilderProps {
  isOpen: boolean;
  onClose: () => void;
  initialItems?: string[];
}

const OCCASIONS = [
  'work', 'casual', 'formal', 'party', 'date', 'travel', 'exercise', 'home'
];

const SEASONS = [
  'spring', 'summer', 'fall', 'winter'
];

const MOODS = [
  'confident', 'comfortable', 'elegant', 'edgy', 'playful', 'professional', 'relaxed'
];

export const OutfitBuilder: React.FC<OutfitBuilderProps> = ({
  isOpen,
  onClose,
  initialItems = [],
}) => {
  const {
    currentOutfit,
    isLoading,
    error,
    startNewOutfit,
    updateCurrentOutfit,
    addItemToCurrentOutfit,
    removeItemFromCurrentOutfit,
    saveCurrentOutfit,
    clearCurrentOutfit,
  } = useOutfitStore();

  const {
    items: wardrobeItems,
    fetchItems,
    isLoading: wardrobeLoading,
  } = useWardrobeStore();

  const [selectedItems, setSelectedItems] = useState<ClothingItem[]>([]);
  const [filteredItems, setFilteredItems] = useState<ClothingItem[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<string>('all');

  // Initialize outfit builder
  useEffect(() => {
    if (isOpen && !currentOutfit) {
      startNewOutfit();
      if (initialItems.length > 0) {
        initialItems.forEach(itemId => addItemToCurrentOutfit(itemId));
      }
    }
  }, [isOpen, currentOutfit, initialItems, startNewOutfit, addItemToCurrentOutfit]);

  // Fetch wardrobe items
  useEffect(() => {
    if (isOpen && (wardrobeItems?.length || 0) === 0) {
      fetchItems();
    }
  }, [isOpen, wardrobeItems?.length, fetchItems]);

  // Update selected items when current outfit changes
  useEffect(() => {
    if (currentOutfit && wardrobeItems) {
      const selected = wardrobeItems.filter(item => 
        currentOutfit.items.includes(item._id)
      );
      setSelectedItems(selected);
    }
  }, [currentOutfit, wardrobeItems]);

  // Filter wardrobe items
  useEffect(() => {
    let filtered = wardrobeItems || [];

    // Filter by category
    if (activeCategory !== 'all') {
      filtered = filtered.filter(item => item.type === activeCategory);
    }

    // Filter by search query
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(item =>
        item.name.toLowerCase().includes(query) ||
        item.type.toLowerCase().includes(query) ||
        item.category.toLowerCase().includes(query) ||
        item.attributes.color.toLowerCase().includes(query) ||
        item.tags.some(tag => tag.toLowerCase().includes(query))
      );
    }

    setFilteredItems(filtered);
  }, [wardrobeItems, activeCategory, searchQuery]);

  const handleItemToggle = (item: ClothingItem) => {
    if (!currentOutfit) return;

    if (currentOutfit.items.includes(item._id)) {
      removeItemFromCurrentOutfit(item._id);
    } else {
      addItemToCurrentOutfit(item._id);
    }
  };

  const handleSave = async () => {
    if (!currentOutfit) return;

    try {
      await saveCurrentOutfit();
      onClose();
    } catch (error) {
      console.error('Failed to save outfit:', error);
    }
  };

  const handleClose = () => {
    clearCurrentOutfit();
    onClose();
  };

  const categories = ['all', ...Array.from(new Set((wardrobeItems || []).map(item => item.type)))];

  if (!currentOutfit) return null;

  // Show loading state while wardrobe items are being fetched
  if (wardrobeLoading && (!wardrobeItems || wardrobeItems.length === 0)) {
    return (
      <AnimatePresence>
        {isOpen && (
          <div className="fixed inset-0 z-50 overflow-y-auto">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/50"
              onClick={onClose}
            />
            <div className="flex min-h-full items-center justify-center p-md">
              <motion.div
                initial={{ opacity: 0, scale: 0.9, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.9, y: 20 }}
                className="relative bg-white rounded-lg shadow-elevated max-w-md w-full p-lg"
              >
                <div className="text-center">
                  <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4" />
                  <p className="text-secondary">Loading wardrobe items...</p>
                </div>
              </motion.div>
            </div>
          </div>
        )}
      </AnimatePresence>
    );
  }

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto">
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50"
            onClick={handleClose}
          />

          {/* Modal */}
          <div className="flex min-h-full items-center justify-center p-md">
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="relative bg-white rounded-lg shadow-elevated max-w-6xl w-full max-h-[90vh] overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Header */}
              <div className="flex items-center justify-between p-lg border-b border-border">
                <h2 className="font-heading text-2xl text-primary">
                  Create New Outfit
                </h2>
                <button
                  onClick={handleClose}
                  className="text-secondary hover:text-primary p-2 rounded-sm transition-colors duration-200"
                >
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={1.5}
                      d="M6 18L18 6M6 6l12 12"
                    />
                  </svg>
                </button>
              </div>

              {/* Content */}
              <div className="flex h-[calc(90vh-180px)]">
                {/* Left Panel - Outfit Details */}
                <div className="w-1/3 border-r border-border p-lg overflow-y-auto">
                  <div className="space-y-lg">
                    {/* Outfit Name */}
                    <div>
                      <Input
                        label="Outfit Name"
                        value={currentOutfit.name}
                        onChange={(e) => updateCurrentOutfit({ name: e.target.value })}
                        placeholder="e.g., Work Meeting Look"
                        required
                      />
                    </div>

                    {/* Selected Items Preview */}
                    <div>
                      <h3 className="font-medium text-primary mb-md">
                        Selected Items ({selectedItems.length})
                      </h3>
                      <div className="space-y-2 max-h-48 overflow-y-auto">
                        {selectedItems.map((item) => (
                          <div
                            key={item._id}
                            className="flex items-center gap-2 p-2 bg-background rounded-sm"
                          >
                            <img
                              src={item.images.thumbnail || item.images.front}
                              alt={item.name}
                              className="w-8 h-8 object-cover rounded-sm"
                            />
                            <span className="text-sm text-primary flex-1 truncate">
                              {item.name}
                            </span>
                            <button
                              onClick={() => handleItemToggle(item)}
                              className="text-danger hover:text-danger/80 p-1"
                            >
                              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                  strokeWidth={1.5}
                                  d="M6 18L18 6M6 6l12 12"
                                />
                              </svg>
                            </button>
                          </div>
                        ))}
                        {selectedItems.length === 0 && (
                          <p className="text-secondary text-sm text-center py-4">
                            No items selected yet
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Metadata */}
                    <div className="space-y-md">
                      <h3 className="font-medium text-primary">Outfit Details</h3>
                      
                      {/* Occasion */}
                      <div>
                        <label className="block text-sm font-medium text-primary mb-2">
                          Occasion
                        </label>
                        <select
                          value={currentOutfit.metadata.occasion || ''}
                          onChange={(e) => updateCurrentOutfit({
                            metadata: {
                              ...currentOutfit.metadata,
                              occasion: e.target.value || undefined,
                            },
                          })}
                          className="w-full px-3 py-2 border border-border rounded-md bg-white text-primary focus:outline-none focus:ring-2 focus:ring-accent"
                        >
                          <option value="">Select occasion</option>
                          {OCCASIONS.map((occasion) => (
                            <option key={occasion} value={occasion}>
                              {occasion.charAt(0).toUpperCase() + occasion.slice(1)}
                            </option>
                          ))}
                        </select>
                      </div>

                      {/* Season */}
                      <div>
                        <label className="block text-sm font-medium text-primary mb-2">
                          Season
                        </label>
                        <select
                          value={currentOutfit.metadata.season || ''}
                          onChange={(e) => updateCurrentOutfit({
                            metadata: {
                              ...currentOutfit.metadata,
                              season: e.target.value || undefined,
                            },
                          })}
                          className="w-full px-3 py-2 border border-border rounded-md bg-white text-primary focus:outline-none focus:ring-2 focus:ring-accent"
                        >
                          <option value="">Select season</option>
                          {SEASONS.map((season) => (
                            <option key={season} value={season}>
                              {season.charAt(0).toUpperCase() + season.slice(1)}
                            </option>
                          ))}
                        </select>
                      </div>

                      {/* Mood */}
                      <div>
                        <label className="block text-sm font-medium text-primary mb-2">
                          Mood
                        </label>
                        <select
                          value={currentOutfit.metadata.mood || ''}
                          onChange={(e) => updateCurrentOutfit({
                            metadata: {
                              ...currentOutfit.metadata,
                              mood: e.target.value || undefined,
                            },
                          })}
                          className="w-full px-3 py-2 border border-border rounded-md bg-white text-primary focus:outline-none focus:ring-2 focus:ring-accent"
                        >
                          <option value="">Select mood</option>
                          {MOODS.map((mood) => (
                            <option key={mood} value={mood}>
                              {mood.charAt(0).toUpperCase() + mood.slice(1)}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Right Panel - Item Selection */}
                <div className="flex-1 p-lg overflow-y-auto">
                  <div className="space-y-lg">
                    {/* Search and Filters */}
                    <div className="space-y-md">
                      <Input
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Search items..."
                        className="w-full"
                      />

                      {/* Category Filter */}
                      <div className="flex flex-wrap gap-2">
                        {categories.map((category) => (
                          <button
                            key={category}
                            onClick={() => setActiveCategory(category)}
                            className={`px-3 py-2 rounded-sm text-sm font-medium transition-colors duration-200 ${
                              activeCategory === category
                                ? 'bg-accent text-primary'
                                : 'bg-background text-secondary hover:bg-border'
                            }`}
                          >
                            {category === 'all' ? 'All Items' : category.charAt(0).toUpperCase() + category.slice(1)}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Items Grid */}
                    {wardrobeLoading ? (
                      <div className="grid grid-cols-3 md:grid-cols-4 gap-md">
                        {Array.from({ length: 8 }).map((_, index) => (
                          <div
                            key={index}
                            className="aspect-clothing bg-border rounded-md animate-pulse"
                          />
                        ))}
                      </div>
                    ) : (
                      <div className="grid grid-cols-3 md:grid-cols-4 gap-md">
                        {filteredItems.map((item) => {
                          const isSelected = currentOutfit.items.includes(item._id);
                          
                          return (
                            <motion.div
                              key={item._id}
                              whileHover={{ scale: 1.02 }}
                              whileTap={{ scale: 0.98 }}
                              className={`relative cursor-pointer rounded-md overflow-hidden transition-all duration-200 ${
                                isSelected
                                  ? 'ring-2 ring-accent shadow-card'
                                  : 'hover:shadow-card'
                              }`}
                              onClick={() => handleItemToggle(item)}
                            >
                              <div className="aspect-clothing bg-background">
                                <img
                                  src={item.images.thumbnail || item.images.front}
                                  alt={item.name}
                                  className="w-full h-full object-cover"
                                />
                                
                                {/* Selection Indicator */}
                                {isSelected && (
                                  <div className="absolute top-2 right-2 bg-accent text-primary rounded-full p-1">
                                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                      <path
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        strokeWidth={2}
                                        d="M5 13l4 4L19 7"
                                      />
                                    </svg>
                                  </div>
                                )}
                              </div>
                              
                              <div className="p-2">
                                <p className="text-xs text-primary truncate">{item.name}</p>
                                <p className="text-xs text-secondary capitalize">{item.type}</p>
                              </div>
                            </motion.div>
                          );
                        })}
                      </div>
                    )}

                    {filteredItems.length === 0 && !wardrobeLoading && (
                      <div className="text-center py-xl">
                        <p className="text-secondary">No items found</p>
                        <p className="text-secondary text-sm mt-2">
                          Try adjusting your search or category filter
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Footer */}
              <div className="flex items-center justify-between p-lg border-t border-border">
                <div className="text-sm text-secondary">
                  {selectedItems.length} item{selectedItems.length !== 1 ? 's' : ''} selected
                </div>
                
                <div className="flex gap-md">
                  <Button
                    onClick={handleClose}
                    variant="outline"
                    disabled={isLoading}
                  >
                    Cancel
                  </Button>
                  <Button
                    onClick={handleSave}
                    disabled={isLoading || !currentOutfit.name.trim() || selectedItems.length === 0}
                    isLoading={isLoading}
                  >
                    Save Outfit
                  </Button>
                </div>
              </div>

              {/* Error Message */}
              {error && (
                <motion.div
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="absolute top-20 left-lg right-lg bg-danger/10 border border-danger/20 text-danger px-md py-3 rounded-md"
                >
                  <div className="flex items-center gap-2">
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={1.5}
                        d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                      />
                    </svg>
                    {error}
                  </div>
                </motion.div>
              )}
            </motion.div>
          </div>
        </div>
      )}
    </AnimatePresence>
  );
};