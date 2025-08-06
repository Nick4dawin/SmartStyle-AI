import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import type { ClothingItem } from '../../types';
import { Button } from '../ui/Button';
import { Model3DViewer } from '../3d/Model3DViewer';
import { Inline3DViewer } from '../3d/Inline3DViewer';

interface ClothingItemDetailProps {
  item: ClothingItem;
  isOpen: boolean;
  onClose: () => void;
  onEdit: () => void;
  onDelete: () => void;
}

export const ClothingItemDetail: React.FC<ClothingItemDetailProps> = ({
  item,
  isOpen,
  onClose,
  onEdit,
  onDelete,
}) => {
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [show3DViewer, setShow3DViewer] = useState(false);
  const [viewMode, setViewMode] = useState<'2d' | '3d'>('2d');

  const images = [
    item.images.front,
    item.images.back,
  ].filter(Boolean);

  const nextImage = () => {
    setCurrentImageIndex((prev) => (prev + 1) % images.length);
  };

  const prevImage = () => {
    setCurrentImageIndex((prev) => (prev - 1 + images.length) % images.length);
  };

  const formatDate = (date: Date | string) => {
    return new Date(date).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  const handleDelete = () => {
    setShowDeleteConfirm(false);
    onDelete();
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
              className="relative bg-white rounded-lg shadow-elevated max-w-4xl w-full max-h-[90vh] overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Header */}
              <div className="flex items-center justify-between p-lg border-b border-border">
                <h2 className="font-heading text-2xl text-primary">
                  {item.name}
                </h2>
                <div className="flex items-center gap-2">
                  <Button
                    onClick={onEdit}
                    variant="outline"
                    size="sm"
                  >
                    <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={1.5}
                        d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"
                      />
                    </svg>
                    Edit
                  </Button>
                  <Button
                    onClick={() => setShowDeleteConfirm(true)}
                    variant="outline"
                    size="sm"
                    className="text-danger border-danger hover:bg-danger hover:text-white"
                  >
                    <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={1.5}
                        d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                      />
                    </svg>
                    Delete
                  </Button>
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
              </div>

              {/* Content */}
              <div className="flex flex-col lg:flex-row max-h-[calc(90vh-120px)] overflow-hidden">
                {/* Image/3D Section */}
                <div className="lg:w-1/2 bg-background relative">
                  {/* View Mode Toggle */}
                  {item.model3D?.generationStatus === 'completed' && (
                    <div className="absolute top-md left-md z-10">
                      <div className="flex bg-white/90 rounded-sm overflow-hidden shadow-subtle">
                        <button
                          onClick={() => setViewMode('2d')}
                          className={`px-3 py-2 text-sm font-medium transition-colors duration-200 ${
                            viewMode === '2d'
                              ? 'bg-primary text-white'
                              : 'text-primary hover:bg-background'
                          }`}
                        >
                          2D
                        </button>
                        <button
                          onClick={() => setViewMode('3d')}
                          className={`px-3 py-2 text-sm font-medium transition-colors duration-200 ${
                            viewMode === '3d'
                              ? 'bg-primary text-white'
                              : 'text-primary hover:bg-background'
                          }`}
                        >
                          3D
                        </button>
                      </div>
                    </div>
                  )}

                  {viewMode === '3d' && item.model3D?.generationStatus === 'completed' ? (
                    <div className="relative h-full min-h-[400px] lg:min-h-[600px]">
                      <Inline3DViewer
                        modelUrl={item.model3D.url}
                        className="w-full h-full"
                        onExpand={() => setShow3DViewer(true)}
                      />
                    </div>
                  ) : images.length > 0 ? (
                    <div className="relative h-full min-h-[400px] lg:min-h-[600px]">
                      <img
                        src={images[currentImageIndex]}
                        alt={`${item.name} - ${currentImageIndex === 0 ? 'front' : 'back'}`}
                        className="w-full h-full object-contain"
                      />

                      {/* Image Navigation */}
                      {images.length > 1 && (
                        <>
                          <button
                            onClick={prevImage}
                            className="absolute left-md top-1/2 transform -translate-y-1/2 bg-white/90 hover:bg-white text-primary p-2 rounded-full shadow-card transition-colors duration-200"
                          >
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={1.5}
                                d="M15 19l-7-7 7-7"
                              />
                            </svg>
                          </button>
                          <button
                            onClick={nextImage}
                            className="absolute right-md top-1/2 transform -translate-y-1/2 bg-white/90 hover:bg-white text-primary p-2 rounded-full shadow-card transition-colors duration-200"
                          >
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={1.5}
                                d="M9 5l7 7-7 7"
                              />
                            </svg>
                          </button>

                          {/* Image Indicators */}
                          <div className="absolute bottom-md left-1/2 transform -translate-x-1/2 flex gap-2">
                            {images.map((_, index) => (
                              <button
                                key={index}
                                onClick={() => setCurrentImageIndex(index)}
                                className={`w-2 h-2 rounded-full transition-colors duration-200 ${
                                  index === currentImageIndex ? 'bg-primary' : 'bg-white/50'
                                }`}
                              />
                            ))}
                          </div>
                        </>
                      )}
                    </div>
                  ) : (
                    <div className="flex items-center justify-center h-full min-h-[400px] lg:min-h-[600px]">
                      <div className="text-center">
                        <svg className="w-24 h-24 text-secondary mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={1.5}
                            d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
                          />
                        </svg>
                        <p className="text-secondary">No images available</p>
                      </div>
                    </div>
                  )}
                </div>

                {/* Details Section */}
                <div className="lg:w-1/2 p-lg overflow-y-auto">
                  <div className="space-y-lg">
                    {/* Basic Info */}
                    <div>
                      <h3 className="font-heading text-lg text-primary mb-md">Basic Information</h3>
                      <div className="grid grid-cols-2 gap-md">
                        <div>
                          <label className="block text-sm font-medium text-secondary mb-1">Type</label>
                          <p className="text-primary capitalize">{item.type}</p>
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-secondary mb-1">Category</label>
                          <p className="text-primary capitalize">{item.category}</p>
                        </div>
                      </div>
                    </div>

                    {/* Attributes */}
                    <div>
                      <h3 className="font-heading text-lg text-primary mb-md">Attributes</h3>
                      <div className="grid grid-cols-2 gap-md">
                        {item.attributes.color && (
                          <div>
                            <label className="block text-sm font-medium text-secondary mb-1">Color</label>
                            <p className="text-primary capitalize">{item.attributes.color}</p>
                          </div>
                        )}
                        {item.attributes.material && (
                          <div>
                            <label className="block text-sm font-medium text-secondary mb-1">Material</label>
                            <p className="text-primary">{item.attributes.material}</p>
                          </div>
                        )}
                        {item.attributes.brand && (
                          <div>
                            <label className="block text-sm font-medium text-secondary mb-1">Brand</label>
                            <p className="text-primary">{item.attributes.brand}</p>
                          </div>
                        )}
                        {item.attributes.size && (
                          <div>
                            <label className="block text-sm font-medium text-secondary mb-1">Size</label>
                            <p className="text-primary">{item.attributes.size}</p>
                          </div>
                        )}
                        {item.attributes.pattern && (
                          <div>
                            <label className="block text-sm font-medium text-secondary mb-1">Pattern</label>
                            <p className="text-primary">{item.attributes.pattern}</p>
                          </div>
                        )}
                        {item.attributes.season.length > 0 && (
                          <div className="col-span-2">
                            <label className="block text-sm font-medium text-secondary mb-1">Seasons</label>
                            <div className="flex flex-wrap gap-2">
                              {item.attributes.season.map((season) => (
                                <span
                                  key={season}
                                  className="bg-background text-primary px-2 py-1 rounded-sm text-sm capitalize"
                                >
                                  {season}
                                </span>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Tags */}
                    {item.tags.length > 0 && (
                      <div>
                        <h3 className="font-heading text-lg text-primary mb-md">Tags</h3>
                        <div className="flex flex-wrap gap-2">
                          {item.tags.map((tag) => (
                            <span
                              key={tag}
                              className="bg-accent text-primary px-3 py-1 rounded-sm text-sm font-medium"
                            >
                              {tag}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Usage Stats */}
                    <div>
                      <h3 className="font-heading text-lg text-primary mb-md">Usage Statistics</h3>
                      <div className="grid grid-cols-2 gap-md">
                        <div>
                          <label className="block text-sm font-medium text-secondary mb-1">Times Worn</label>
                          <p className="text-primary text-2xl font-semibold">{item.usage.timesWorn}</p>
                        </div>
                        {item.usage.lastWorn && (
                          <div>
                            <label className="block text-sm font-medium text-secondary mb-1">Last Worn</label>
                            <p className="text-primary">{formatDate(item.usage.lastWorn)}</p>
                          </div>
                        )}
                        {item.usage.costPerWear && item.usage.costPerWear > 0 && (
                          <div>
                            <label className="block text-sm font-medium text-secondary mb-1">Cost Per Wear</label>
                            <p className="text-primary">${item.usage.costPerWear.toFixed(2)}</p>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Metadata */}
                    <div>
                      <h3 className="font-heading text-lg text-primary mb-md">Item Details</h3>
                      <div className="text-sm text-secondary space-y-1">
                        <p>Added: {formatDate(item.createdAt)}</p>
                        <p>Last Updated: {formatDate(item.updatedAt)}</p>
                        {item.aiGenerated && item.aiGenerated.confidence > 0 && (
                          <p>AI Confidence: {Math.round(item.aiGenerated.confidence * 100)}%</p>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Delete Confirmation Modal */}
              <AnimatePresence>
                {showDeleteConfirm && (
                  <div className="absolute inset-0 bg-black/50 flex items-center justify-center p-md">
                    <motion.div
                      initial={{ opacity: 0, scale: 0.9 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.9 }}
                      className="bg-white rounded-md p-lg max-w-md w-full"
                    >
                      <h3 className="font-heading text-xl text-primary mb-md">
                        Delete Item
                      </h3>
                      <p className="text-secondary mb-lg">
                        Are you sure you want to delete "{item.name}"? This action cannot be undone.
                      </p>
                      <div className="flex gap-md justify-end">
                        <Button
                          onClick={() => setShowDeleteConfirm(false)}
                          variant="outline"
                        >
                          Cancel
                        </Button>
                        <Button
                          onClick={handleDelete}
                          className="bg-danger text-white hover:bg-danger/90"
                        >
                          Delete
                        </Button>
                      </div>
                    </motion.div>
                  </div>
                )}
              </AnimatePresence>
            </motion.div>
          </div>
        </div>
      )}

      {/* Full Screen 3D Viewer */}
      {item.model3D?.generationStatus === 'completed' && (
        <Model3DViewer
          modelUrl={item.model3D.url}
          isOpen={show3DViewer}
          onClose={() => setShow3DViewer(false)}
          itemName={item.name}
          fallbackImageUrl={item.images.front}
        />
      )}
    </AnimatePresence>
  );
};