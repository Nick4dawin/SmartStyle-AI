import React, { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '../ui/Button';

interface AddOutfitButtonProps {
  onImageSelected: (file: File, source: 'camera' | 'gallery') => void;
  onAddManually?: () => void;
  className?: string;
}

export const AddOutfitButton: React.FC<AddOutfitButtonProps> = ({ 
  onImageSelected, 
  onAddManually,
  className = '' 
}) => {
  const [showOptions, setShowOptions] = useState(false);
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const galleryInputRef = useRef<HTMLInputElement>(null);

  const handleCameraClick = () => {
    setShowOptions(false);
    cameraInputRef.current?.click();
  };

  const handleGalleryClick = () => {
    setShowOptions(false);
    galleryInputRef.current?.click();
  };

  const handleAddManually = () => {
    setShowOptions(false);
    onAddManually?.();
  };

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>, source: 'camera' | 'gallery') => {
    const file = event.target.files?.[0];
    if (file) {
      onImageSelected(file, source);
    }
    // Reset the input
    event.target.value = '';
  };

  return (
    <div className={`relative ${className}`}>
      {/* Main Add Button */}
      <Button
        onClick={() => setShowOptions(!showOptions)}
        className="bg-primary text-white hover:bg-primary/90 shadow-lg"
        size="lg"
      >
        <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
        </svg>
        Add Outfit
      </Button>

      {/* Options Overlay */}
      <AnimatePresence>
        {showOptions && (
          <>
            {/* Backdrop */}
            <div 
              className="fixed inset-0 bg-black/20 z-40"
              onClick={() => setShowOptions(false)}
            />
            
            {/* Options Menu - Fixed positioning for mobile */}
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 10 }}
              className="fixed bottom-32 right-4 bg-white rounded-lg shadow-lg border border-border p-2 z-50 min-w-[280px] max-w-[320px]"
            >
              <div className="space-y-1">
                <button
                  onClick={handleCameraClick}
                  className="w-full flex items-center gap-3 px-3 py-2 text-left hover:bg-background rounded-md transition-colors"
                >
                  <div className="w-8 h-8 bg-accent rounded-full flex items-center justify-center">
                    <svg className="w-4 h-4 text-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
                    </svg>
                  </div>
                  <div>
                    <div className="font-medium text-primary">Take Photo</div>
                    <div className="text-xs text-secondary">Use camera to capture outfit</div>
                  </div>
                </button>

                <button
                  onClick={handleGalleryClick}
                  className="w-full flex items-center gap-3 px-3 py-2 text-left hover:bg-background rounded-md transition-colors"
                >
                  <div className="w-8 h-8 bg-accent rounded-full flex items-center justify-center">
                    <svg className="w-4 h-4 text-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                    </svg>
                  </div>
                  <div>
                    <div className="font-medium text-primary">Choose from Gallery</div>
                    <div className="text-xs text-secondary">Select from your photos</div>
                  </div>
                </button>

                <button
                  onClick={handleAddManually}
                  className="w-full flex items-center gap-3 px-3 py-2 text-left hover:bg-background rounded-md transition-colors"
                >
                  <div className="w-8 h-8 bg-accent rounded-full flex items-center justify-center">
                    <svg className="w-4 h-4 text-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                    </svg>
                  </div>
                  <div>
                    <div className="font-medium text-primary">Add Manually</div>
                    <div className="text-xs text-secondary">Create outfit from wardrobe items</div>
                  </div>
                </button>
              </div>

              {/* Arrow pointing down */}
              <div className="absolute top-full right-6 w-0 h-0 border-l-4 border-r-4 border-t-4 border-l-transparent border-r-transparent border-t-white"></div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Hidden file inputs */}
      <input
        ref={cameraInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={(e) => handleFileChange(e, 'camera')}
      />
      
      <input
        ref={galleryInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => handleFileChange(e, 'gallery')}
      />
    </div>
  );
};