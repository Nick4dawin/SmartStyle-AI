import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import type { ClothingItem } from '../../types';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';

interface ClothingItemFormProps {
  item?: ClothingItem;
  isOpen: boolean;
  onClose: () => void;
  onSave: (data: Partial<ClothingItem>) => Promise<void>;
  loading?: boolean;
}

const CLOTHING_TYPES = [
  'shirt', 'pants', 'dress', 'jacket', 'shoes', 'accessories', 'other'
];

const CATEGORIES = [
  'casual', 'formal', 'sports', 'sleepwear', 'underwear', 'outerwear'
];

const SEASONS = [
  'spring', 'summer', 'fall', 'winter'
];

const PREDEFINED_TAGS = [
  'favorite', 'rarely-used', 'wishlist', 'new', 'vintage', 'formal', 'casual', 'work'
];

export const ClothingItemForm: React.FC<ClothingItemFormProps> = ({
  item,
  isOpen,
  onClose,
  onSave,
  loading = false,
}) => {
  const [formData, setFormData] = useState({
    name: '',
    type: 'shirt',
    category: 'casual',
    attributes: {
      color: '',
      material: '',
      brand: '',
      size: '',
      season: [] as string[],
      pattern: '',
    },
    tags: [] as string[],
  });

  const [customTag, setCustomTag] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Initialize form data when item changes
  useEffect(() => {
    if (item) {
      setFormData({
        name: item.name,
        type: item.type,
        category: item.category,
        attributes: {
          color: item.attributes.color || '',
          material: item.attributes.material || '',
          brand: item.attributes.brand || '',
          size: item.attributes.size || '',
          season: item.attributes.season || [],
          pattern: item.attributes.pattern || '',
        },
        tags: item.tags || [],
      });
    } else {
      // Reset form for new item
      setFormData({
        name: '',
        type: 'shirt',
        category: 'casual',
        attributes: {
          color: '',
          material: '',
          brand: '',
          size: '',
          season: [],
          pattern: '',
        },
        tags: [],
      });
    }
    setErrors({});
  }, [item, isOpen]);

  const validateForm = () => {
    const newErrors: Record<string, string> = {};

    if (!formData.name.trim()) {
      newErrors.name = 'Name is required';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateForm()) {
      return;
    }

    try {
      await onSave(formData);
      onClose();
    } catch (error) {
      console.error('Failed to save item:', error);
    }
  };

  const handleInputChange = (field: string, value: any) => {
    setFormData(prev => ({
      ...prev,
      [field]: value,
    }));
    
    // Clear error when user starts typing
    if (errors[field]) {
      setErrors(prev => ({
        ...prev,
        [field]: '',
      }));
    }
  };

  const handleAttributeChange = (field: string, value: any) => {
    setFormData(prev => ({
      ...prev,
      attributes: {
        ...prev.attributes,
        [field]: value,
      },
    }));
  };

  const handleSeasonToggle = (season: string) => {
    setFormData(prev => ({
      ...prev,
      attributes: {
        ...prev.attributes,
        season: prev.attributes.season.includes(season)
          ? prev.attributes.season.filter(s => s !== season)
          : [...prev.attributes.season, season],
      },
    }));
  };

  const handleTagToggle = (tag: string) => {
    setFormData(prev => ({
      ...prev,
      tags: prev.tags.includes(tag)
        ? prev.tags.filter(t => t !== tag)
        : [...prev.tags, tag],
    }));
  };

  const handleAddCustomTag = () => {
    if (customTag.trim() && !formData.tags.includes(customTag.trim())) {
      setFormData(prev => ({
        ...prev,
        tags: [...prev.tags, customTag.trim()],
      }));
      setCustomTag('');
    }
  };

  const handleRemoveTag = (tagToRemove: string) => {
    setFormData(prev => ({
      ...prev,
      tags: prev.tags.filter(tag => tag !== tagToRemove),
    }));
  };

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
            onClick={onClose}
          />

          {/* Modal */}
          <div className="flex min-h-full items-center justify-center p-md">
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="relative bg-white rounded-lg shadow-elevated max-w-2xl w-full max-h-[90vh] overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Header */}
              <div className="flex items-center justify-between p-lg border-b border-border">
                <h2 className="font-heading text-2xl text-primary">
                  {item ? 'Edit Item' : 'Add New Item'}
                </h2>
                <button
                  onClick={onClose}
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

              {/* Form */}
              <form onSubmit={handleSubmit} className="p-lg overflow-y-auto max-h-[calc(90vh-180px)]">
                <div className="space-y-lg">
                  {/* Basic Information */}
                  <div>
                    <h3 className="font-heading text-lg text-primary mb-md">Basic Information</h3>
                    <div className="space-y-md">
                      <div>
                        <Input
                          label="Item Name"
                          value={formData.name}
                          onChange={(e) => handleInputChange('name', e.target.value)}
                          error={errors.name}
                          placeholder="e.g., Blue Cotton T-Shirt"
                          required
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-md">
                        <div>
                          <label className="block text-sm font-medium text-primary mb-2">
                            Type
                          </label>
                          <select
                            value={formData.type}
                            onChange={(e) => handleInputChange('type', e.target.value)}
                            className="w-full px-3 py-2 border border-border rounded-md bg-white text-primary focus:outline-none focus:ring-2 focus:ring-accent"
                          >
                            {CLOTHING_TYPES.map((type) => (
                              <option key={type} value={type}>
                                {type.charAt(0).toUpperCase() + type.slice(1)}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <label className="block text-sm font-medium text-primary mb-2">
                            Category
                          </label>
                          <select
                            value={formData.category}
                            onChange={(e) => handleInputChange('category', e.target.value)}
                            className="w-full px-3 py-2 border border-border rounded-md bg-white text-primary focus:outline-none focus:ring-2 focus:ring-accent"
                          >
                            {CATEGORIES.map((category) => (
                              <option key={category} value={category}>
                                {category.charAt(0).toUpperCase() + category.slice(1)}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Attributes */}
                  <div>
                    <h3 className="font-heading text-lg text-primary mb-md">Attributes</h3>
                    <div className="grid grid-cols-2 gap-md">
                      <Input
                        label="Color"
                        value={formData.attributes.color}
                        onChange={(e) => handleAttributeChange('color', e.target.value)}
                        placeholder="e.g., Blue, Red, Black"
                      />
                      <Input
                        label="Material"
                        value={formData.attributes.material}
                        onChange={(e) => handleAttributeChange('material', e.target.value)}
                        placeholder="e.g., Cotton, Wool, Polyester"
                      />
                      <Input
                        label="Brand"
                        value={formData.attributes.brand}
                        onChange={(e) => handleAttributeChange('brand', e.target.value)}
                        placeholder="e.g., Nike, H&M, Zara"
                      />
                      <Input
                        label="Size"
                        value={formData.attributes.size}
                        onChange={(e) => handleAttributeChange('size', e.target.value)}
                        placeholder="e.g., S, M, L, XL"
                      />
                      <div className="col-span-2">
                        <Input
                          label="Pattern"
                          value={formData.attributes.pattern}
                          onChange={(e) => handleAttributeChange('pattern', e.target.value)}
                          placeholder="e.g., Striped, Solid, Floral"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Seasons */}
                  <div>
                    <h3 className="font-heading text-lg text-primary mb-md">Suitable Seasons</h3>
                    <div className="flex flex-wrap gap-2">
                      {SEASONS.map((season) => (
                        <button
                          key={season}
                          type="button"
                          onClick={() => handleSeasonToggle(season)}
                          className={`px-3 py-2 rounded-sm border transition-colors duration-200 ${
                            formData.attributes.season.includes(season)
                              ? 'bg-accent text-primary border-accent'
                              : 'bg-white text-secondary border-border hover:border-accent'
                          }`}
                        >
                          {season.charAt(0).toUpperCase() + season.slice(1)}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Tags */}
                  <div>
                    <h3 className="font-heading text-lg text-primary mb-md">Tags</h3>
                    
                    {/* Predefined Tags */}
                    <div className="mb-md">
                      <label className="block text-sm font-medium text-secondary mb-2">
                        Quick Tags
                      </label>
                      <div className="flex flex-wrap gap-2">
                        {PREDEFINED_TAGS.map((tag) => (
                          <button
                            key={tag}
                            type="button"
                            onClick={() => handleTagToggle(tag)}
                            className={`px-3 py-2 rounded-sm border text-sm transition-colors duration-200 ${
                              formData.tags.includes(tag)
                                ? 'bg-accent text-primary border-accent'
                                : 'bg-white text-secondary border-border hover:border-accent'
                            }`}
                          >
                            {tag.charAt(0).toUpperCase() + tag.slice(1).replace('-', ' ')}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Custom Tag Input */}
                    <div className="mb-md">
                      <label className="block text-sm font-medium text-secondary mb-2">
                        Add Custom Tag
                      </label>
                      <div className="flex gap-2">
                        <Input
                          value={customTag}
                          onChange={(e) => setCustomTag(e.target.value)}
                          placeholder="Enter custom tag"
                          onKeyPress={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              handleAddCustomTag();
                            }
                          }}
                        />
                        <Button
                          type="button"
                          onClick={handleAddCustomTag}
                          variant="outline"
                          disabled={!customTag.trim()}
                        >
                          Add
                        </Button>
                      </div>
                    </div>

                    {/* Selected Tags */}
                    {formData.tags.length > 0 && (
                      <div>
                        <label className="block text-sm font-medium text-secondary mb-2">
                          Selected Tags
                        </label>
                        <div className="flex flex-wrap gap-2">
                          {formData.tags.map((tag) => (
                            <span
                              key={tag}
                              className="bg-accent text-primary px-3 py-1 rounded-sm text-sm font-medium flex items-center gap-2"
                            >
                              {tag}
                              <button
                                type="button"
                                onClick={() => handleRemoveTag(tag)}
                                className="text-primary hover:text-danger transition-colors duration-200"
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
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </form>

              {/* Footer */}
              <div className="flex items-center justify-end gap-md p-lg border-t border-border">
                <Button
                  type="button"
                  onClick={onClose}
                  variant="outline"
                  disabled={loading}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  onClick={handleSubmit}
                  disabled={loading}
                  isLoading={loading}
                >
                  {item ? 'Update Item' : 'Add Item'}
                </Button>
              </div>
            </motion.div>
          </div>
        </div>
      )}
    </AnimatePresence>
  );
};