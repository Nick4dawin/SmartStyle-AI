import { useState, useEffect } from 'react';

export const useFeatureCarousel = () => {
  const [showCarousel, setShowCarousel] = useState(false);

  useEffect(() => {
    // Check if user has seen the feature carousel before
    const hasSeenCarousel = localStorage.getItem('hasSeenFeatureCarousel');
    if (!hasSeenCarousel) {
      // Show carousel after a short delay to let the page load
      const timer = setTimeout(() => {
        setShowCarousel(true);
      }, 1000);
      
      return () => clearTimeout(timer);
    }
  }, []);

  const closeCarousel = () => {
    setShowCarousel(false);
    localStorage.setItem('hasSeenFeatureCarousel', 'true');
  };

  const resetCarousel = () => {
    localStorage.removeItem('hasSeenFeatureCarousel');
    setShowCarousel(true);
  };

  return {
    showCarousel,
    closeCarousel,
    resetCarousel,
  };
};