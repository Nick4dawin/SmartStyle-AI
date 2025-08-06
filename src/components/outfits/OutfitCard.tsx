import React, { useState } from 'react';
import { motion } from 'framer-motion';
import type { Outfit } from '../../types';

interface OutfitCardProps {
  outfit: Outfit;
  onClick?: () => void;
  onEdit?: () => void;
  onDelete?: () => void;
  onDuplicate?: () => void;
  onMarkAsWorn?: () => void;
  onPlan?: () => void;
  onShare?: () => void;
}

export const OutfitCard: React.FC<OutfitCardProps> = ({
  outfit,
  onClick,
  onEdit,
  onDelete,
  onDuplicate,
  onMarkAsWorn,
  onPlan,
  onShare,
}) => {
  const [showActions, setShowActions] = useState(false);

  const formatDate = (date: Date | string) => {
    return new Date(date).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
    });
  };

  const getOccasionColor = (occasion?: string) => {
    const colors: Record<string, string> = {
      work: 'bg-blue-100 text-blue-800',
      formal: 'bg-purple-100 text-purple-800',
      casual: 'bg-green-100 text-green-800',
      party: 'bg-pink-100 text-pink-800',
      date: 'bg-red-100 text-red-800',
      travel: 'bg-yellow-100 text-yellow-800',
      exercise: 'bg-orange-100 text-orange-800',
      home: 'bg-gray-100 text-gray-800',
    };
    return colors[occasion || ''] || 'bg-gray-100 text-gray-800';
  };

  return (
    <motion.div
      className="relative group cursor-pointer"
      whileHover={{ y: -2 }}
      transition={{ duration: 0.2 }}
      onClick={onClick}
      onMouseEnter={() => setShowActions(true)}
      onMouseLeave={() => setShowActions(false)}
    >
      {/* Main Card */}
      <div className="bg-white rounded-md shadow-subtle hover:shadow-card transition-shadow duration-300 overflow-hidden">
        {/* Outfit Preview */}
        <div className="relative aspect-square bg-background p-md">
          {/* Items Grid - Show up to 4 items */}
          <div className="grid grid-cols-2 gap-2 h-full">
            {outfit.items.slice(0, 4).map((itemId, _) => (
              <div
                key={itemId}
                className="bg-white rounded-sm overflow-hidden shadow-subtle"
              >
                {/* Placeholder for item image - in real app, you'd fetch item details */}
                <div className="w-full h-full bg-border flex items-center justify-center">
                  <svg className="w-6 h-6 text-secondary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={1.5}
                      d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M9 1v6m6-6v6"
                    />
                  </svg>
                </div>
              </div>
            ))}
            
            {/* Show count if more than 4 items */}
            {outfit.items.length > 4 && (
              <div className="absolute bottom-2 right-2 bg-primary text-white text-xs px-2 py-1 rounded-sm">
                +{outfit.items.length - 4}
              </div>
            )}
          </div>

          {/* AI Generated Indicator */}
          {outfit.aiGenerated && (
            <div className="absolute top-2 left-2">
              <div className="bg-accent text-primary text-xs px-2 py-1 rounded-sm font-medium">
                AI
              </div>
            </div>
          )}

          {/* Action Buttons */}
          <motion.div
            className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity duration-200"
            initial={false}
            animate={{ opacity: showActions ? 1 : 0 }}
          >
            <div className="flex gap-1">
              {onEdit && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onEdit();
                  }}
                  className="bg-white/90 hover:bg-white text-primary p-2 rounded-sm shadow-subtle transition-colors duration-200"
                  title="Edit outfit"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={1.5}
                      d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"
                    />
                  </svg>
                </button>
              )}
              {onDuplicate && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onDuplicate();
                  }}
                  className="bg-white/90 hover:bg-white text-primary p-2 rounded-sm shadow-subtle transition-colors duration-200"
                  title="Duplicate outfit"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={1.5}
                      d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z"
                    />
                  </svg>
                </button>
              )}
              {onShare && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onShare();
                  }}
                  className="bg-white/90 hover:bg-white text-primary p-2 rounded-sm shadow-subtle transition-colors duration-200"
                  title="Share outfit"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={1.5}
                      d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.367 2.684 3 3 0 00-5.367-2.684z"
                    />
                  </svg>
                </button>
              )}
              {onDelete && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onDelete();
                  }}
                  className="bg-white/90 hover:bg-danger text-danger hover:text-white p-2 rounded-sm shadow-subtle transition-colors duration-200"
                  title="Delete outfit"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={1.5}
                      d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                    />
                  </svg>
                </button>
              )}
            </div>
          </motion.div>
        </div>

        {/* Outfit Info */}
        <div className="p-md">
          <h3 className="font-body font-medium text-primary text-sm mb-2 truncate">
            {outfit.name}
          </h3>
          
          {/* Metadata */}
          <div className="flex flex-wrap gap-1 mb-2">
            {outfit.metadata.occasion && (
              <span className={`text-xs px-2 py-1 rounded-sm ${getOccasionColor(outfit.metadata.occasion)}`}>
                {outfit.metadata.occasion}
              </span>
            )}
            {outfit.metadata.season && (
              <span className="text-xs text-secondary bg-background px-2 py-1 rounded-sm capitalize">
                {outfit.metadata.season}
              </span>
            )}
            {outfit.metadata.mood && (
              <span className="text-xs text-secondary bg-background px-2 py-1 rounded-sm capitalize">
                {outfit.metadata.mood}
              </span>
            )}
          </div>

          {/* Usage Stats */}
          <div className="flex items-center justify-between text-xs text-secondary">
            <span>{outfit.items.length} items</span>
            <div className="flex items-center gap-2">
              {outfit.usage.timesWorn > 0 && (
                <span>{outfit.usage.timesWorn} wears</span>
              )}
              {outfit.usage.lastWorn && (
                <span>Last: {formatDate(outfit.usage.lastWorn)}</span>
              )}
              {outfit.usage.plannedFor && (
                <span className="text-accent">
                  Planned: {formatDate(outfit.usage.plannedFor)}
                </span>
              )}
            </div>
          </div>

          {/* Quick Actions */}
          <div className="flex gap-2 mt-md">
            {onMarkAsWorn && (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onMarkAsWorn();
                }}
                className="flex-1 bg-background hover:bg-border text-primary text-xs py-2 px-3 rounded-sm transition-colors duration-200"
              >
                Mark as Worn
              </button>
            )}
            {onPlan && (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onPlan();
                }}
                className="flex-1 bg-accent hover:bg-accent/80 text-primary text-xs py-2 px-3 rounded-sm transition-colors duration-200"
              >
                Plan for Date
              </button>
            )}
          </div>
        </div>
      </div>
    </motion.div>
  );
};