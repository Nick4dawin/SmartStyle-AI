import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import type { WardrobeFilters as FilterType } from '../../types';

interface WardrobeFiltersProps {
  filters: FilterType;
  onFiltersChange: (filters: Partial<FilterType>) => void;
  onClearFilters: () => void;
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

const COLORS = [
  'black', 'white', 'gray', 'brown', 'beige', 'red', 'pink', 'orange', 
  'yellow', 'green', 'blue', 'purple', 'navy', 'denim'
];

export const WardrobeFilters: React.FC<WardrobeFiltersProps> = ({
  filters,
  onFiltersChange,
  onClearFilters,
}) => {
  const [isExpanded, setIsExpanded] = useState(false);

  const hasActiveFilters = Object.values(filters).some(value => 
    value !== undefined && value !== '' && 
    (Array.isArray(value) ? value.length > 0 : true)
  );

  const handleFilterChange = (key: keyof FilterType, value: string) => {
    onFiltersChange({ [key]: value === '' ? undefined : value });
  };

  return (
    <div className="bg-white rounded-md shadow-subtle p-md mb-lg">
      {/* Filter Header */}
      <div className="flex items-center justify-between mb-md">
        <button
          onClick={() => setIsExpanded(!isExpanded)}
          className="flex items-center gap-2 text-primary font-medium"
        >
          <svg
            className={`w-5 h-5 transition-transform duration-200 ${
              isExpanded ? 'rotate-180' : ''
            }`}
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={1.5}
              d="M19 9l-7 7-7-7"
            />
          </svg>
          Filters
          {hasActiveFilters && (
            <span className="bg-accent text-primary text-xs px-2 py-1 rounded-sm">
              Active
            </span>
          )}
        </button>

        {hasActiveFilters && (
          <button
            onClick={onClearFilters}
            className="text-secondary hover:text-primary text-sm transition-colors duration-200"
          >
            Clear all
          </button>
        )}
      </div>

      {/* Quick Filters (Always Visible) */}
      <div className="flex flex-wrap gap-2 mb-md">
        <select
          value={filters.type || ''}
          onChange={(e) => handleFilterChange('type', e.target.value)}
          className="text-sm border border-border rounded-sm px-3 py-2 bg-white focus:outline-none focus:ring-2 focus:ring-accent"
        >
          <option value="">All Types</option>
          {CLOTHING_TYPES.map((type) => (
            <option key={type} value={type}>
              {type.charAt(0).toUpperCase() + type.slice(1)}
            </option>
          ))}
        </select>

        <select
          value={filters.category || ''}
          onChange={(e) => handleFilterChange('category', e.target.value)}
          className="text-sm border border-border rounded-sm px-3 py-2 bg-white focus:outline-none focus:ring-2 focus:ring-accent"
        >
          <option value="">All Categories</option>
          {CATEGORIES.map((category) => (
            <option key={category} value={category}>
              {category.charAt(0).toUpperCase() + category.slice(1)}
            </option>
          ))}
        </select>
      </div>

      {/* Expanded Filters */}
      <AnimatePresence>
        {isExpanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden"
          >
            <div className="grid grid-cols-1 md:grid-cols-2 gap-md pt-md border-t border-border">
              {/* Color Filter */}
              <div>
                <label className="block text-sm font-medium text-primary mb-2">
                  Color
                </label>
                <select
                  value={filters.color || ''}
                  onChange={(e) => handleFilterChange('color', e.target.value)}
                  className="w-full text-sm border border-border rounded-sm px-3 py-2 bg-white focus:outline-none focus:ring-2 focus:ring-accent"
                >
                  <option value="">All Colors</option>
                  {COLORS.map((color) => (
                    <option key={color} value={color}>
                      {color.charAt(0).toUpperCase() + color.slice(1)}
                    </option>
                  ))}
                </select>
              </div>

              {/* Season Filter */}
              <div>
                <label className="block text-sm font-medium text-primary mb-2">
                  Season
                </label>
                <select
                  value={filters.season || ''}
                  onChange={(e) => handleFilterChange('season', e.target.value)}
                  className="w-full text-sm border border-border rounded-sm px-3 py-2 bg-white focus:outline-none focus:ring-2 focus:ring-accent"
                >
                  <option value="">All Seasons</option>
                  {SEASONS.map((season) => (
                    <option key={season} value={season}>
                      {season.charAt(0).toUpperCase() + season.slice(1)}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Tag Filter */}
            <div className="mt-md">
              <label className="block text-sm font-medium text-primary mb-2">
                Tags
              </label>
              <div className="flex flex-wrap gap-2">
                {['favorite', 'rarely-used', 'wishlist', 'new', 'vintage'].map((tag) => (
                  <button
                    key={tag}
                    onClick={() => {
                      const currentTags = filters.tags || [];
                      const newTags = currentTags.includes(tag)
                        ? currentTags.filter(t => t !== tag)
                        : [...currentTags, tag];
                      onFiltersChange({ tags: newTags.length > 0 ? newTags : undefined });
                    }}
                    className={`text-sm px-3 py-2 rounded-sm border transition-colors duration-200 ${
                      filters.tags?.includes(tag)
                        ? 'bg-accent text-primary border-accent'
                        : 'bg-white text-secondary border-border hover:border-accent'
                    }`}
                  >
                    {tag.charAt(0).toUpperCase() + tag.slice(1).replace('-', ' ')}
                  </button>
                ))}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};