import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { useOutfitStore } from '../stores/outfitStore';
import { Navigation } from '../components/layout/Navigation';
import { MobileBottomBar } from '../components/layout/MobileBottomBar';
import { ErrorBoundary } from '../components/ui/ErrorBoundary';
import { OutfitGrid } from '../components/outfits/OutfitGrid';
import { OutfitBuilder } from '../components/outfits/OutfitBuilder';
import { OutfitFilters } from '../components/outfits/OutfitFilters';
import { OutfitCalendar } from '../components/outfits/OutfitCalendar';
import { OutfitEditModal } from '../components/outfits/OutfitEditModal';
import { OutfitShareModal } from '../components/outfits/OutfitShareModal';
import { SearchBar } from '../components/wardrobe/SearchBar';
import { Button } from '../components/ui/Button';
import { setGlobalAddManuallyHandler, setGlobalImageSelectedHandler } from '../components/layout/FloatingAddButton';
import type { Outfit } from '../types';

export const OutfitsPage: React.FC = () => {
  const {
    outfits,
    pagination,
    isLoading,
    error,
    searchQuery,
    filters,
    fetchOutfits,
    searchOutfits,
    deleteOutfit,
    duplicateOutfit,
    markAsWorn,
    planOutfit,
    setSearchQuery,
    setFilters,
    clearFilters,
  } = useOutfitStore();

  const [viewMode, setViewMode] = useState<'grid' | 'calendar'>('grid');
  const [showOutfitBuilder, setShowOutfitBuilder] = useState(false);
  const [selectedOutfit, setSelectedOutfit] = useState<Outfit | null>(null);
  // Suppress unused variable warning - keeping for future use
  void selectedOutfit;
  const [showDeleteConfirm, setShowDeleteConfirm] = useState<Outfit | null>(null);
  const [showEditModal, setShowEditModal] = useState<Outfit | null>(null);
  const [showShareModal, setShowShareModal] = useState<Outfit | null>(null);
  const [showPlanModal, setShowPlanModal] = useState<Outfit | null>(null);
  const [planDate, setPlanDate] = useState('');

  // Fetch outfits on component mount
  useEffect(() => {
    fetchOutfits();
  }, [fetchOutfits]);

  // Set up global handlers for floating button
  useEffect(() => {
    setGlobalAddManuallyHandler(() => {
      setShowOutfitBuilder(true);
    });

    setGlobalImageSelectedHandler((file: File, source: 'camera' | 'gallery') => {
      console.log('Outfits - Image selected:', file.name, 'from', source);
      // TODO: Handle image upload for outfit creation
      // For now, just open the outfit builder
      setShowOutfitBuilder(true);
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
      searchOutfits(query);
    } else {
      fetchOutfits();
    }
  };

  const handleOutfitClick = (outfit: Outfit) => {
    setSelectedOutfit(outfit);
    // TODO: Open outfit detail modal
  };

  const handleOutfitEdit = (outfit: Outfit) => {
    setShowEditModal(outfit);
  };

  const handleOutfitShare = (outfit: Outfit) => {
    setShowShareModal(outfit);
  };

  const handleOutfitDelete = (outfit: Outfit) => {
    setShowDeleteConfirm(outfit);
  };

  const confirmDelete = async () => {
    if (showDeleteConfirm) {
      try {
        await deleteOutfit(showDeleteConfirm._id);
        setShowDeleteConfirm(null);
      } catch (error) {
        console.error('Failed to delete outfit:', error);
      }
    }
  };

  const handleOutfitDuplicate = async (outfit: Outfit) => {
    try {
      await duplicateOutfit(outfit._id, `${outfit.name} (Copy)`);
    } catch (error) {
      console.error('Failed to duplicate outfit:', error);
    }
  };

  const handleMarkAsWorn = async (outfit: Outfit) => {
    try {
      await markAsWorn(outfit._id);
    } catch (error) {
      console.error('Failed to mark outfit as worn:', error);
    }
  };

  const handlePlanOutfit = (outfit: Outfit) => {
    setShowPlanModal(outfit);
    setPlanDate(new Date().toISOString().split('T')[0]); // Today's date
  };

  const confirmPlan = async () => {
    if (showPlanModal && planDate) {
      try {
        await planOutfit(showPlanModal._id, planDate);
        setShowPlanModal(null);
        setPlanDate('');
      } catch (error) {
        console.error('Failed to plan outfit:', error);
      }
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
                My Outfits
              </h1>
              <p className="text-secondary">
                {pagination?.total || 0} outfits in your collection
              </p>
            </div>
            <div className="flex items-center gap-md">
              {/* View Mode Toggle */}
              <div className="flex bg-background rounded-sm p-1">
                <button
                  onClick={() => setViewMode('grid')}
                  className={`px-3 py-1 text-sm rounded-sm transition-colors duration-200 ${
                    viewMode === 'grid'
                      ? 'bg-white text-primary shadow-subtle'
                      : 'text-secondary hover:text-primary'
                  }`}
                >
                  <svg className="w-4 h-4 mr-1 inline" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={1.5}
                      d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z"
                    />
                  </svg>
                  Grid
                </button>
                <button
                  onClick={() => setViewMode('calendar')}
                  className={`px-3 py-1 text-sm rounded-sm transition-colors duration-200 ${
                    viewMode === 'calendar'
                      ? 'bg-white text-primary shadow-subtle'
                      : 'text-secondary hover:text-primary'
                  }`}
                >
                  <svg className="w-4 h-4 mr-1 inline" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={1.5}
                      d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
                    />
                  </svg>
                  Calendar
                </button>
              </div>

              <Button
                onClick={() => setShowOutfitBuilder(true)}
                className="bg-primary text-white hover:bg-primary/90"
              >
                <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={1.5}
                    d="M12 4v16m8-8H4"
                  />
                </svg>
                Create Outfit
              </Button>
            </div>
          </div>

          {/* Search Bar - Only show in grid mode */}
          {viewMode === 'grid' && (
            <SearchBar
              value={searchQuery}
              onChange={setSearchQuery}
              onSearch={handleSearch}
              placeholder="Search your outfits..."
              loading={isLoading}
            />
          )}
        </div>
      </div>

      {/* Filters - Only show in grid mode */}
      {viewMode === 'grid' && (
        <OutfitFilters
          filters={filters}
          onFiltersChange={setFilters}
          onClearFilters={clearFilters}
        />
      )}

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-md py-lg">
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

        {/* Content based on view mode */}
        {viewMode === 'grid' ? (
          <>
            {/* Outfits Grid */}
            <ErrorBoundary>
              <OutfitGrid
                outfits={outfits}
                loading={isLoading}
                onOutfitClick={handleOutfitClick}
                onOutfitEdit={handleOutfitEdit}
                onOutfitDelete={handleOutfitDelete}
                onOutfitDuplicate={handleOutfitDuplicate}
                onMarkAsWorn={handleMarkAsWorn}
                onPlanOutfit={handlePlanOutfit}
                onOutfitShare={handleOutfitShare}
              />
            </ErrorBoundary>

            {/* Load More Button */}
            {pagination?.hasNext && (
              <div className="flex justify-center mt-xl">
                <Button
                  onClick={() => {
                    // TODO: Implement load more functionality
                  }}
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
                Showing {outfits.length} of {pagination.total} outfits
                {pagination.pages > 1 && (
                  <span> • Page {pagination.page} of {pagination.pages}</span>
                )}
              </div>
            )}
          </>
        ) : (
          /* Calendar View */
          <OutfitCalendar
            onDateSelect={(date, outfits) => {
              console.log('Selected date:', date, 'Outfits:', outfits);
            }}
            onOutfitClick={handleOutfitClick}
          />
        )}
      </div>

      {/* Outfit Builder Modal */}
      <OutfitBuilder
        isOpen={showOutfitBuilder}
        onClose={() => setShowOutfitBuilder(false)}
      />

      {/* Outfit Edit Modal */}
      <OutfitEditModal
        outfit={showEditModal}
        isOpen={!!showEditModal}
        onClose={() => setShowEditModal(null)}
      />

      {/* Outfit Share Modal */}
      <OutfitShareModal
        outfit={showShareModal}
        isOpen={!!showShareModal}
        onClose={() => setShowShareModal(null)}
      />

      {/* Delete Confirmation Modal */}
      {showDeleteConfirm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-md">
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white rounded-md p-lg max-w-md w-full"
          >
            <h3 className="font-heading text-xl text-primary mb-md">
              Delete Outfit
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

      {/* Plan Outfit Modal */}
      {showPlanModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-md">
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white rounded-md p-lg max-w-md w-full"
          >
            <h3 className="font-heading text-xl text-primary mb-md">
              Plan Outfit
            </h3>
            <p className="text-secondary mb-md">
              When would you like to wear "{showPlanModal.name}"?
            </p>
            <div className="mb-lg">
              <label className="block text-sm font-medium text-primary mb-2">
                Date
              </label>
              <input
                type="date"
                value={planDate}
                onChange={(e) => setPlanDate(e.target.value)}
                min={new Date().toISOString().split('T')[0]}
                className="w-full px-3 py-2 border border-border rounded-md bg-white text-primary focus:outline-none focus:ring-2 focus:ring-accent"
              />
            </div>
            <div className="flex gap-md justify-end">
              <Button
                onClick={() => {
                  setShowPlanModal(null);
                  setPlanDate('');
                }}
                variant="outline"
              >
                Cancel
              </Button>
              <Button
                onClick={confirmPlan}
                disabled={isLoading || !planDate}
                isLoading={isLoading}
              >
                Plan Outfit
              </Button>
            </div>
          </motion.div>
        </div>
      )}

      <MobileBottomBar />
    </div>
  );
};