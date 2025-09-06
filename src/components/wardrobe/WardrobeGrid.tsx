import React from 'react';
import type { ClothingItem } from '../../types';
import { ClothingCard } from './ClothingCard';

interface WardrobeGridProps {
  items?: ClothingItem[];
  loading?: boolean;
  onItemClick?: (item: ClothingItem) => void;
  onItemEdit?: (item: ClothingItem) => void;
  onItemDelete?: (item: ClothingItem) => void;
  onView3D?: (item: ClothingItem) => void;
}

export const WardrobeGrid: React.FC<WardrobeGridProps> = ({
  items = [],
  loading = false,
  onItemClick,
  onItemEdit,
  onItemDelete,
  onView3D,
}) => {
  if (loading) {
    return (
      <div className="grid grid-cols-2 md:grid-cols-4 gap-md">
        {Array.from({ length: 8 }).map((_, index) => (
          <div
            key={index}
            className="aspect-clothing bg-border rounded-md animate-pulse"
          />
        ))}
      </div>
    );
  }

  if (!items || items.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-xl text-center">
        <div className="w-24 h-24 bg-border rounded-full flex items-center justify-center mb-lg">
          <svg
            className="w-12 h-12 text-secondary"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={1.5}
              d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M9 1v6m6-6v6"
            />
          </svg>
        </div>
        <h3 className="font-heading text-xl text-primary mb-sm">
          No items found
        </h3>
        <p className="text-secondary max-w-sm">
          Start building your digital wardrobe by uploading your first clothing item.
        </p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-md">
      {items.map((item) => (
        <ClothingCard
          key={item._id}
          item={item}
          onClick={() => onItemClick?.(item)}
          onEdit={() => onItemEdit?.(item)}
          onDelete={() => onItemDelete?.(item)}
          onView3D={() => onView3D?.(item)}
        />
      ))}
    </div>
  );
};