import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

interface OutfitFiltersProps {
  filters: {
    occasion?: string;
    season?: string;
    mood?: string;
    aiGenerated?: boolean;
    sortBy?: string;
    sortOrder?: 'asc' | 'desc';
  };
  onFiltersChange: (filters: any) => void;
  onClearFilters: () => void;
}

export const OutfitFilters: React.FC<OutfitFiltersProps> = ({
  filters,
  onFiltersChange,
  onClearFilters,
}) => {
  const [isExpanded, setIsExpanded] = useState(false);

  const occasions = [
    'work', 'casual', 'formal', 'party', 'date', 'workout', 'travel',
    'meeting', 'interview', 'wedding', 'vacation', 'home', 'shopping'
  ];

  const seasons = ['spring', 'summer', 'fall', 'winter', 'all-season'];

  const moods = [
    'confident', 'comfortable', 'elegant', 'playful', 'professional', 'relaxed', 'bold'
  ];

  const sortOptions = [
    { value: 'createdAt', label: 'Date Created' },
    { value: 'name', label: 'Name' },
    { value: 'usage.timesWorn', label: 'Times Worn' },
    { value: 'usage.lastWorn', label: 'Last Worn' },
  ];

  const handleFilterChange = (key: string, value: any) => {
    const newFilters = { ...filters };
    if (value === '' || value === undefined) {
      delete (newFilters as any)[key];
    } else {
      (newFilters as any)[key] = value;
    }
    onFiltersChange(newFilters);
  };

  const hasActiveFilters = Object.keys(filters).some(key => 
    filters[key as keyof typeof filters] !== undefined && 
    filters[key as keyof typeof filters] !== ''
  );

  return (
    <div className="bg-white border-b border-border">
      <div className="max-w-7xl mx-auto px-md py-md">
        {/* Filter Toggle Button */}
        <div className="flex items-center justify-between mb-md">
          <button
            onClick={() => setIsExpanded(!isExpanded)}
            className="flex items-center gap-2 text-primary hover:text-secondary transition-colors duration-200"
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
            <span className="font-medium">
              Filters {hasActiveFilters && `(${Object.keys(filters).length})`}
            </span>
          </button>

          {/* Sort Controls */}
          <div className="flex items-center gap-md">
            <div className="flex items-center gap-2">
              <label className="text-sm text-secondary">Sort by:</label>
              <select
                value={filters.sortBy || 'createdAt'}
                onChange={(e) => handleFilterChange('sortBy', e.target.value)}
                className="text-sm border border-border rounded-sm px-2 py-1 bg-white text-primary focus:outline-none focus:ring-2 focus:ring-accent"
              >
                {sortOptions.map(option => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>

            <button
              onClick={() => handleFilterChange('sortOrder', filters.sortOrder === 'asc' ? 'desc' : 'asc')}
              className="p-1 text-secondary hover:text-primary transition-colors duration-200"
              title={`Sort ${filters.sortOrder === 'asc' ? 'descending' : 'ascending'}`}
            >
              <svg
                className={`w-4 h-4 transition-transform duration-200 ${
                  filters.sortOrder === 'asc' ? 'rotate-180' : ''
                }`}
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={1.5}
                  d="M3 4h13M3 8h9m-9 4h6m4 0l4-4m0 0l4 4m-4-4v12"
                />
              </svg>
            </button>

            {hasActiveFilters && (
              <button
                onClick={onClearFilters}
                className="text-sm text-danger hover:text-danger/80 transition-colors duration-200"
              >
                Clear All
              </button>
            )}
          </div>
        </div>

        {/* Expanded Filters */}
        <AnimatePresence>
          {isExpanded && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.3 }}
              className="overflow-hidden"
            >
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-md pt-md border-t border-border">
                {/* Occasion Filter */}
                <div>
                  <label className="block text-sm font-medium text-primary mb-2">
                    Occasion
                  </label>
                  <select
                    value={filters.occasion || ''}
                    onChange={(e) => handleFilterChange('occasion', e.target.value)}
                    className="w-full border border-border rounded-sm px-3 py-2 bg-white text-primary focus:outline-none focus:ring-2 focus:ring-accent"
                  >
                    <option value="">All occasions</option>
                    {occasions.map(occasion => (
                      <option key={occasion} value={occasion}>
                        {occasion.charAt(0).toUpperCase() + occasion.slice(1)}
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
                    className="w-full border border-border rounded-sm px-3 py-2 bg-white text-primary focus:outline-none focus:ring-2 focus:ring-accent"
                  >
                    <option value="">All seasons</option>
                    {seasons.map(season => (
                      <option key={season} value={season}>
                        {season.charAt(0).toUpperCase() + season.slice(1)}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Mood Filter */}
                <div>
                  <label className="block text-sm font-medium text-primary mb-2">
                    Mood
                  </label>
                  <select
                    value={filters.mood || ''}
                    onChange={(e) => handleFilterChange('mood', e.target.value)}
                    className="w-full border border-border rounded-sm px-3 py-2 bg-white text-primary focus:outline-none focus:ring-2 focus:ring-accent"
                  >
                    <option value="">All moods</option>
                    {moods.map(mood => (
                      <option key={mood} value={mood}>
                        {mood.charAt(0).toUpperCase() + mood.slice(1)}
                      </option>
                    ))}
                  </select>
                </div>

                {/* AI Generated Filter */}
                <div>
                  <label className="block text-sm font-medium text-primary mb-2">
                    Source
                  </label>
                  <select
                    value={filters.aiGenerated === undefined ? '' : filters.aiGenerated.toString()}
                    onChange={(e) => {
                      const value = e.target.value;
                      handleFilterChange('aiGenerated', value === '' ? undefined : value === 'true');
                    }}
                    className="w-full border border-border rounded-sm px-3 py-2 bg-white text-primary focus:outline-none focus:ring-2 focus:ring-accent"
                  >
                    <option value="">All outfits</option>
                    <option value="true">AI Generated</option>
                    <option value="false">Manual</option>
                  </select>
                </div>
              </div>

              {/* Quick Filter Tags */}
              <div className="mt-md pt-md border-t border-border">
                <div className="flex flex-wrap gap-2">
                  <span className="text-sm text-secondary">Quick filters:</span>
                  
                  <button
                    onClick={() => handleFilterChange('occasion', 'work')}
                    className={`text-xs px-3 py-1 rounded-sm transition-colors duration-200 ${
                      filters.occasion === 'work'
                        ? 'bg-primary text-white'
                        : 'bg-background text-secondary hover:bg-border'
                    }`}
                  >
                    Work
                  </button>
                  
                  <button
                    onClick={() => handleFilterChange('occasion', 'casual')}
                    className={`text-xs px-3 py-1 rounded-sm transition-colors duration-200 ${
                      filters.occasion === 'casual'
                        ? 'bg-primary text-white'
                        : 'bg-background text-secondary hover:bg-border'
                    }`}
                  >
                    Casual
                  </button>
                  
                  <button
                    onClick={() => handleFilterChange('occasion', 'formal')}
                    className={`text-xs px-3 py-1 rounded-sm transition-colors duration-200 ${
                      filters.occasion === 'formal'
                        ? 'bg-primary text-white'
                        : 'bg-background text-secondary hover:bg-border'
                    }`}
                  >
                    Formal
                  </button>
                  
                  <button
                    onClick={() => handleFilterChange('aiGenerated', true)}
                    className={`text-xs px-3 py-1 rounded-sm transition-colors duration-200 ${
                      filters.aiGenerated === true
                        ? 'bg-accent text-primary'
                        : 'bg-background text-secondary hover:bg-border'
                    }`}
                  >
                    AI Generated
                  </button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};