import React, { useState } from 'react';
import { motion } from 'framer-motion';
import type { ClothingItem } from '../../types';
import { Inline3DViewer } from '../3d/Inline3DViewer';

interface ClothingCardProps {
  item: ClothingItem;
  onClick?: () => void;
  onEdit?: () => void;
  onDelete?: () => void;
  onView3D?: () => void;
}

export const ClothingCard: React.FC<ClothingCardProps> = ({
  item,
  onClick,
  onEdit,
  onDelete,
  onView3D,
}) => {
  const [imageLoaded, setImageLoaded] = useState(false);
  const [imageError, setImageError] = useState(false);
  const [showActions, setShowActions] = useState(false);
  const [show3D, setShow3D] = useState(false);

  const handleImageLoad = () => {
    setImageLoaded(true);
  };

  const handleImageError = () => {
    setImageError(true);
    setImageLoaded(true);
  };

  const displayImage = item.images.thumbnail || item.images.front;
  const has3DModel = item.model3D?.generationStatus === 'completed';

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
        {/* Image/3D Container */}
        <div className="relative aspect-clothing bg-background">
          {/* Toggle between 2D and 3D view */}
          {has3DModel && show3D ? (
            <Inline3DViewer
              modelUrl={item.model3D!.url}
              className="w-full h-full"
              onExpand={onView3D}
            />
          ) : (
            <>
              {!imageLoaded && !imageError && (
                <div className="absolute inset-0 bg-border animate-pulse" />
              )}
              
              {displayImage && !imageError ? (
                <img
                  src={displayImage}
                  alt={item.name}
                  className={`w-full h-full object-cover transition-opacity duration-300 ${
                    imageLoaded ? 'opacity-100' : 'opacity-0'
                  }`}
                  onLoad={handleImageLoad}
                  onError={handleImageError}
                />
              ) : (
                <div className="absolute inset-0 flex items-center justify-center bg-background">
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
                      d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
                    />
                  </svg>
                </div>
              )}
            </>
          )}

          {/* 3D Model Toggle */}
          {has3DModel && (
            <div className="absolute top-sm right-sm">
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setShow3D(!show3D);
                }}
                className={`text-xs px-2 py-1 rounded-sm font-medium transition-colors duration-200 ${
                  show3D
                    ? 'bg-accent text-primary'
                    : 'bg-primary text-white hover:bg-primary/90'
                }`}
                title={show3D ? 'Show 2D image' : 'Show 3D model'}
              >
                {show3D ? '2D' : '3D'}
              </button>
            </div>
          )}

          {/* Tags */}
          {item.tags.length > 0 && (
            <div className="absolute bottom-sm left-sm">
              <div className="flex flex-wrap gap-1">
                {item.tags.slice(0, 2).map((tag) => (
                  <span
                    key={tag}
                    className="bg-white/90 text-primary text-xs px-2 py-1 rounded-sm font-medium"
                  >
                    {tag}
                  </span>
                ))}
                {item.tags.length > 2 && (
                  <span className="bg-white/90 text-secondary text-xs px-2 py-1 rounded-sm">
                    +{item.tags.length - 2}
                  </span>
                )}
              </div>
            </div>
          )}

          {/* Action Buttons */}
          <motion.div
            className="absolute top-sm left-sm opacity-0 group-hover:opacity-100 transition-opacity duration-200"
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
                  title="Edit item"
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
              {onDelete && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onDelete();
                  }}
                  className="bg-white/90 hover:bg-danger text-danger hover:text-white p-2 rounded-sm shadow-subtle transition-colors duration-200"
                  title="Delete item"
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

        {/* Item Info */}
        <div className="p-md">
          <h3 className="font-body font-medium text-primary text-sm mb-1 truncate">
            {item.name}
          </h3>
          <div className="flex items-center justify-between text-xs text-secondary">
            <span className="capitalize">{item.type}</span>
            {item.usage.timesWorn > 0 && (
              <span>{item.usage.timesWorn} wears</span>
            )}
          </div>
          
          {/* Attributes */}
          <div className="mt-sm flex flex-wrap gap-1">
            {item.attributes.color && (
              <span className="text-xs text-secondary bg-background px-2 py-1 rounded-sm">
                {item.attributes.color}
              </span>
            )}
            {item.attributes.brand && (
              <span className="text-xs text-secondary bg-background px-2 py-1 rounded-sm">
                {item.attributes.brand}
              </span>
            )}
          </div>
        </div>
      </div>
    </motion.div>
  );
};