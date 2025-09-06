import React from 'react';
import { useLocation } from 'react-router-dom';
import { AddOutfitButton } from '../outfit/AddOutfitButton';

// Global state for floating button actions
let globalAddManuallyHandler: (() => void) | null = null;
let globalImageSelectedHandler: ((file: File, source: 'camera' | 'gallery') => void) | null = null;

export const setGlobalAddManuallyHandler = (handler: (() => void) | null) => {
  globalAddManuallyHandler = handler;
};

export const setGlobalImageSelectedHandler = (handler: ((file: File, source: 'camera' | 'gallery') => void) | null) => {
  globalImageSelectedHandler = handler;
};

export const FloatingAddButton: React.FC = () => {
  const location = useLocation();
  
  // Show the floating button on wardrobe and outfits pages on mobile
  const showOnPages = ['/wardrobe', '/outfits'];
  const shouldShow = showOnPages.includes(location.pathname);

  const handleImageSelected = (file: File, source: 'camera' | 'gallery') => {
    console.log('Floating button - Image selected:', file.name, 'from', source);
    if (globalImageSelectedHandler) {
      globalImageSelectedHandler(file, source);
    }
  };

  const handleAddManually = () => {
    console.log('Floating button - Add manually clicked');
    if (globalAddManuallyHandler) {
      globalAddManuallyHandler();
    }
  };

  if (!shouldShow) return null;

  return (
    <div className="md:hidden fixed bottom-24 right-4 z-30">
      <AddOutfitButton 
        onImageSelected={handleImageSelected}
        onAddManually={handleAddManually}
        className="shadow-lg"
      />
    </div>
  );
};