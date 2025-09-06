import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { useWardrobeStore } from '../stores/wardrobeStore';
import { Navigation } from '../components/layout/Navigation';
import { MobileBottomBar } from '../components/layout/MobileBottomBar';
import { ErrorBoundary } from '../components/ui/ErrorBoundary';
import { WardrobeGrid } from '../components/wardrobe/WardrobeGrid';
import { WardrobeFilters } from '../components/wardrobe/WardrobeFilters';
import { SearchBar } from '../components/wardrobe/SearchBar';
import { ClothingItemDetail } from '../components/wardrobe/ClothingItemDetail';
import { ClothingItemForm } from '../components/wardrobe/ClothingItemForm';
import { Model3DViewer } from '../components/3d/Model3DViewer';
import { Button } from '../components/ui/Button';
import { setGlobalAddManuallyHandler, setGlobalImageSelectedHandler } from '../components/layout/FloatingAddButton';
import type { ClothingItem } from '../types';

export const WardrobePage: React.FC = () => {
  const {
    items,
    pagination,
    isLoading,
    error,
    filters,
    searchQuery,
    fetchItems,
    searchItems,
    setFilters,
    clearFilters,
    setSearchQuery,
    removeItem,
    updateItem,
    loadMoreItems,
  } = useWardrobeStore();

  const [selectedItem, setSelectedItem] = useState<ClothingItem | null>(null);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingItem, setEditingItem] = useState<ClothingItem | null>(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState<ClothingItem | null>(null);
  const [show3DViewer, setShow3DViewer] = useState(false);
  const [viewing3DItem, setViewing3DItem] = useState<ClothingItem | null>(null);

  // Fetch items on component mount
  useEffect(() => {
    fetchItems();
  }, [fetchItems]);

  // Set up global handlers for floating button
  useEffect(() => {
    setGlobalAddManuallyHandler(() => {
      setEditingItem(null);
      setShowEditModal(true);
    });

    setGlobalImageSelectedHandler((file: File, source: 'camera' | 'gallery') => {
      console.log('Wardrobe - Image selected:', file.name, 'from', source);
      // TODO: Handle image upload for wardrobe item
      // For now, just open the add item form
      setEditingItem(null);
      setShowEditModal(true);
    });

    // Cleanup on unmount
    return () => {
      setGlobalAddManuallyHandler(null);
      setGlobalImageSelectedHandler(null);
    };
  }, []);

  const handleSearch = (query: string) => {
    setSearchQuery(query);
    if (query.trim()) {
      searchItems(query);
    } else {
      fetchItems();
    }
  };

  const handleItemClick = (item: ClothingItem) => {
    setSelectedItem(item);
    setShowDetailModal(true);
  };

  const handleItemEdit = (item: ClothingItem) => {
    setEditingItem(item);
    setShowEditModal(true);
  };

  const handleEditFromDetail = () => {
    if (selectedItem) {
      setEditingItem(selectedItem);
      setShowDetailModal(false);
      setShowEditModal(true);
    }
  };

  const handleSaveItem = async (data: Partial<ClothingItem>) => {
    if (editingItem) {
      await updateItem(editingItem._id, data);
    }
    setShowEditModal(false);
    setEditingItem(null);
  };

  const handleDeleteFromDetail = () => {
    if (selectedItem) {
      setShowDeleteConfirm(selectedItem);
      setShowDetailModal(false);
    }
  };

  const handleView3D = (item: ClothingItem) => {
    if (item.model3D?.generationStatus === 'completed') {
      setViewing3DItem(item);
      setShow3DViewer(true);
    }
  };

  const handleItemDelete = (item: ClothingItem) => {
    setShowDeleteConfirm(item);
  };

  const confirmDelete = async () => {
    if (showDeleteConfirm) {
      try {
        await removeItem(showDeleteConfirm._id);
        setShowDeleteConfirm(null);
      } catch (error) {
        console.error('Failed to delete item:', error);
      }
    }
  };

  const handleLoadMore = () => {
    if (pagination?.hasNext) {
      // Load more items instead of setting page filter
      loadMoreItems();
    }
  };

  return (
    <div className="min-h-screen bg-background pb-20 md:pb-0">
      <Navigation />
      
      {/* Header */}
      <div className="bg-white border-b border-border">
        <div className="max-w-7xl mx-auto px-md py-lg">
          <div className="flex items-center justify-between mb-lg">
            <div>
              <h1 className="font-heading text-3xl text-primary mb-2">
                My Wardrobe
              </h1>
              <p className="text-secondary">
                {pagination?.total || 0} items in your collection
              </p>
            </div>
          </div>

          {/* Search Bar */}
          <SearchBar
            value={searchQuery}
            onChange={setSearchQuery}
            onSearch={handleSearch}
            loading={isLoading}
          />
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-md py-lg">
        {/* Filters */}
        <WardrobeFilters
          filters={filters}
          onFiltersChange={setFilters}
          onClearFilters={clearFilters}
        />

        {/* Error Message */}
        {error && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-danger/10 border border-danger/20 text-danger px-md py-3 rounded-md mb-lg"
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

        {/* Items Grid */}
        <ErrorBoundary>
          <WardrobeGrid
            items={items}
            loading={isLoading}
            onItemClick={handleItemClick}
            onItemEdit={handleItemEdit}
            onItemDelete={handleItemDelete}
            onView3D={handleView3D}
          />
        </ErrorBoundary>

        {/* Load More Button */}
        {pagination?.hasNext && (
          <div className="flex justify-center mt-xl">
            <Button
              onClick={handleLoadMore}
              disabled={isLoading}
              variant="outline"
            >
              {isLoading ? 'Loading...' : 'Load More'}
            </Button>
          </div>
        )}

        {/* Pagination Info */}
        {pagination && pagination.total > 0 && (
          <div className="text-center text-secondary text-sm mt-lg">
            Showing {items.length} of {pagination.total} items
            {pagination.pages > 1 && (
              <span> • Page {pagination.page} of {pagination.pages}</span>
            )}
          </div>
        )}
      </div>

      {/* Delete Confirmation Modal */}
      {showDeleteConfirm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-md">
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white rounded-md p-lg max-w-md w-full"
          >
            <h3 className="font-heading text-xl text-primary mb-md">
              Delete Item
            </h3>
            <p className="text-secondary mb-lg">
              Are you sure you want to delete "{showDeleteConfirm.name}"? This action cannot be undone.
            </p>
            <div className="flex gap-md justify-end">
              <Button
                onClick={() => setShowDeleteConfirm(null)}
                variant="outline"
              >
                Cancel
              </Button>
              <Button
                onClick={confirmDelete}
                className="bg-danger text-white hover:bg-danger/90"
                disabled={isLoading}
              >
                {isLoading ? 'Deleting...' : 'Delete'}
              </Button>
            </div>
          </motion.div>
        </div>
      )}

      {/* Item Detail Modal */}
      {selectedItem && (
        <ClothingItemDetail
          item={selectedItem}
          isOpen={showDetailModal}
          onClose={() => {
            setShowDetailModal(false);
            setSelectedItem(null);
          }}
          onEdit={handleEditFromDetail}
          onDelete={handleDeleteFromDetail}
        />
      )}

      {/* Item Edit/Add Modal */}
      <ClothingItemForm
        item={editingItem || undefined}
        isOpen={showEditModal}
        onClose={() => {
          setShowEditModal(false);
          setEditingItem(null);
        }}
        onSave={handleSaveItem}
        loading={isLoading}
      />

      {/* 3D Viewer Modal */}
      {viewing3DItem && viewing3DItem.model3D?.generationStatus === 'completed' && (
        <Model3DViewer
          modelUrl={viewing3DItem.model3D.url}
          isOpen={show3DViewer}
          onClose={() => {
            setShow3DViewer(false);
            setViewing3DItem(null);
          }}
          itemName={viewing3DItem.name}
          fallbackImageUrl={viewing3DItem.images.front}
        />
      )}

      <MobileBottomBar />
    </div>
  );
};