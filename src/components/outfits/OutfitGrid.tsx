import React from 'react';
import type { Outfit } from '../../types';
import { OutfitCard } from './OutfitCard';

interface OutfitGridProps {
  outfits?: Outfit[];
  loading?: boolean;
  onOutfitClick?: (outfit: Outfit) => void;
  onOutfitEdit?: (outfit: Outfit) => void;
  onOutfitDelete?: (outfit: Outfit) => void;
  onOutfitDuplicate?: (outfit: Outfit) => void;
  onMarkAsWorn?: (outfit: Outfit) => void;
  onPlanOutfit?: (outfit: Outfit) => void;
  onOutfitShare?: (outfit: Outfit) => void;
}

export const OutfitGrid: React.FC<OutfitGridProps> = ({
  outfits = [],
  loading = false,
  onOutfitClick,
  onOutfitEdit,
  onOutfitDelete,
  onOutfitDuplicate,
  onMarkAsWorn,
  onPlanOutfit,
  onOutfitShare,
}) => {
  if (loading) {
    return (
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-md">
        {Array.from({ length: 8 }).map((_, index) => (
          <div
            key={index}
            className="aspect-square bg-border rounded-md animate-pulse"
          />
        ))}
      </div>
    );
  }

  if (!outfits || outfits.length === 0) {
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
              d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10"
            />
          </svg>
        </div>
        <h3 className="font-heading text-xl text-primary mb-sm">
          No outfits found
        </h3>
        <p className="text-secondary max-w-sm">
          Create your first outfit by combining items from your wardrobe.
        </p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-md">
      {outfits.map((outfit) => (
        <OutfitCard
          key={outfit._id}
          outfit={outfit}
          onClick={() => onOutfitClick?.(outfit)}
          onEdit={() => onOutfitEdit?.(outfit)}
          onDelete={() => onOutfitDelete?.(outfit)}
          onDuplicate={() => onOutfitDuplicate?.(outfit)}
          onMarkAsWorn={() => onMarkAsWorn?.(outfit)}
          onPlan={() => onPlanOutfit?.(outfit)}
          onShare={() => onOutfitShare?.(outfit)}
        />
      ))}
    </div>
  );
};