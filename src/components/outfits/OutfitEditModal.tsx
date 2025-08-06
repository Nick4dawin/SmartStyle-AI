import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import type { Outfit, ClothingItem } from '../../types';
import { useOutfitStore } from '../../stores/outfitStore';
import { useWardrobeStore } from '../../stores/wardrobeStore';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';

interface OutfitEditModalProps {
  outfit: Outfit | null;
  isOpen: boolean;
  onClose: () => void;
}

export const OutfitEditModal: React.FC<OutfitEditModalProps> = ({
  outfit,
  isOpen,
  onClose,
}) => {
  const { updateOutfit, isLoading } = useOutfitStore();
  const { items: wardrobeItems, fetchItems } = useWardrobeStore();

  const [formData, setFormData] = useState({
    name: '',
    items: [] as string[],
    metadata: {
      occasion: '',
      season: '',
      mood: '',
    },
  });

  const [availableItems, setAvailableItems] = useState<ClothingItem[]>([]);
  const [selectedItems, setSelectedItems] = useState<ClothingItem[]>([]);

  const occasions = [
    'work', 'casual', 'formal', 'party', 'date', 'workout', 'travel',
    'meeting', 'interview', 'wedding', 'vacation', 'home', 'shopping'
  ];

  const seasons = ['spring', 'summer', 'fall', 'winter', 'all-season'];

  const moods = [
    'confident', 'comfortable', 'elegant', 'playful', 'professional', 'relaxed', 'bold'
  ];

  // Initialize form data when outfit changes
  useEffect(() => {
    if (outfit) {
      setFormData({
        name: outfit.name,
        items: outfit.items,
        metadata: {
          occasion: outfit.metadata.occasion || '',
          season: outfit.metadata.season || '',
          mood: outfit.metadata.mood || '',
        },
      });
    }
  }, [outfit]);

  // Fetch wardrobe items when modal opens
  useEffect(() => {
    if (isOpen && wardrobeItems.length === 0) {
      fetchItems();
    }
  }, [isOpen, wardrobeItems.length, fetchItems]);

  // Update available and selected items when wardrobe items or form data changes
  useEffect(() => {
    if (wardrobeItems.length > 0) {
      setAvailableItems(wardrobeItems.filter(item => !formData.items.includes(item._id)));
      setSelectedItems(wardrobeItems.filter(item => formData.items.includes(item._id)));
    }
  }, [wardrobeItems, formData.items]);

  const handleInputChange = (field: string, value: string) => {
    if (field.startsWith('metadata.')) {
      const metadataField = field.split('.')[1];
      setFormData(prev => ({
        ...prev,
        metadata: {
          ...prev.metadata,
          [metadataField]: value,
        },
      }));
    } else {
      setFormData(prev => ({
        ...prev,
        [field]: value,
      }));
    }
  };

  const handleAddItem = (item: ClothingItem) => {
    setFormData(prev => ({
      ...prev,
      items: [...prev.items, item._id],
    }));
  };

  const handleRemoveItem = (itemId: string) => {
    setFormData(prev => ({
      ...prev,
      items: prev.items.filter(id => id !== itemId),
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!outfit || !formData.name.trim() || formData.items.length === 0) {
      return;
    }

    try {
      const updateData = {
        name: formData.name.trim(),
        items: formData.items,
        metadata: {
          ...formData.metadata,
          // Remove empty values
          occasion: formData.metadata.occasion || undefined,
          season: formData.metadata.season || undefined,
          mood: formData.metadata.mood || undefined,
        },
      };

      await updateOutfit(outfit._id, updateData);
      onClose();
    } catch (error) {
      console.error('Failed to update outfit:', error);
    }
  };

  const handleClose = () => {
    if (outfit) {
      setFormData({
        name: outfit.name,
        items: outfit.items,
        metadata: {
          occasion: outfit.metadata.occasion || '',
          season: outfit.metadata.season || '',
          mood: outfit.metadata.mood || '',
        },
      });
    }
    onClose();
  };

  if (!isOpen || !outfit) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-md">
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.9 }}
          className="bg-white rounded-md max-w-4xl w-full max-h-[90vh] overflow-hidden"
        >
          {/* Header */}
          <div className="bg-background border-b border-border px-lg py-md">
            <div className="flex items-center justify-between">
              <h2 className="font-heading text-xl text-primary">
                Edit Outfit
              </h2>
              <button
                onClick={handleClose}
                className="p-2 text-secondary hover:text-primary hover:bg-white rounded-sm transition-colors duration-200"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={1.5}
                    d="M6 18L18 6M6 6l12 12"
                  />
                </svg>
              </button>
            </div>
          </div>

          {/* Content */}
          <div className="overflow-y-auto max-h-[calc(90vh-120px)]">
            <form onSubmit={handleSubmit} className="p-lg space-y-lg">
              {/* Basic Info */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-lg">
                <div>
                  <label className="block text-sm font-medium text-primary mb-2">
                    Outfit Name *
                  </label>
                  <Input
                    value={formData.name}
                    onChange={(e) => handleInputChange('name', e.target.value)}
                    placeholder="Enter outfit name"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-primary mb-2">
                    Occasion
                  </label>
                  <select
                    value={formData.metadata.occasion}
                    onChange={(e) => handleInputChange('metadata.occasion', e.target.value)}
                    className="w-full border border-border rounded-sm px-3 py-2 bg-white text-primary focus:outline-none focus:ring-2 focus:ring-accent"
                  >
                    <option value="">Select occasion</option>
                    {occasions.map(occasion => (
                      <option key={occasion} value={occasion}>
                        {occasion.charAt(0).toUpperCase() + occasion.slice(1)}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-primary mb-2">
                    Season
                  </label>
                  <select
                    value={formData.metadata.season}
                    onChange={(e) => handleInputChange('metadata.season', e.target.value)}
                    className="w-full border border-border rounded-sm px-3 py-2 bg-white text-primary focus:outline-none focus:ring-2 focus:ring-accent"
                  >
                    <option value="">Select season</option>
                    {seasons.map(season => (
                      <option key={season} value={season}>
                        {season.charAt(0).toUpperCase() + season.slice(1)}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-primary mb-2">
                    Mood
                  </label>
                  <select
                    value={formData.metadata.mood}
                    onChange={(e) => handleInputChange('metadata.mood', e.target.value)}
                    className="w-full border border-border rounded-sm px-3 py-2 bg-white text-primary focus:outline-none focus:ring-2 focus:ring-accent"
                  >
                    <option value="">Select mood</option>
                    {moods.map(mood => (
                      <option key={mood} value={mood}>
                        {mood.charAt(0).toUpperCase() + mood.slice(1)}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Selected Items */}
              <div>
                <label className="block text-sm font-medium text-primary mb-2">
                  Selected Items ({selectedItems.length})
                </label>
                {selectedItems.length > 0 ? (
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-md mb-md">
                    {selectedItems.map(item => (
                      <div
                        key={item._id}
                        className="relative bg-background rounded-sm p-2 group"
                      >
                        <div className="aspect-clothing bg-white rounded-sm overflow-hidden mb-2">
                          <img
                            src={item.images.thumbnail}
                            alt={item.name}
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <p className="text-xs text-primary truncate">{item.name}</p>
                        <button
                          type="button"
                          onClick={() => handleRemoveItem(item._id)}
                          className="absolute top-1 right-1 bg-danger text-white p-1 rounded-sm opacity-0 group-hover:opacity-100 transition-opacity duration-200"
                        >
                          <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={2}
                              d="M6 18L18 6M6 6l12 12"
                            />
                          </svg>
                        </button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-lg text-secondary">
                    No items selected
                  </div>
                )}
              </div>

              {/* Available Items */}
              <div>
                <label className="block text-sm font-medium text-primary mb-2">
                  Add Items from Wardrobe
                </label>
                {availableItems.length > 0 ? (
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-md max-h-64 overflow-y-auto">
                    {availableItems.map(item => (
                      <button
                        key={item._id}
                        type="button"
                        onClick={() => handleAddItem(item)}
                        className="bg-background hover:bg-border rounded-sm p-2 transition-colors duration-200 text-left"
                      >
                        <div className="aspect-clothing bg-white rounded-sm overflow-hidden mb-2">
                          <img
                            src={item.images.thumbnail}
                            alt={item.name}
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <p className="text-xs text-primary truncate">{item.name}</p>
                        <p className="text-xs text-secondary">{item.type}</p>
                      </button>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-lg text-secondary">
                    All wardrobe items are already selected
                  </div>
                )}
              </div>

              {/* Actions */}
              <div className="flex gap-md justify-end pt-lg border-t border-border">
                <Button
                  type="button"
                  onClick={handleClose}
                  variant="outline"
                  disabled={isLoading}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={isLoading || !formData.name.trim() || formData.items.length === 0}
                  isLoading={isLoading}
                >
                  Update Outfit
                </Button>
              </div>
            </form>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};