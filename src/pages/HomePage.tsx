import React from 'react';
import { Link } from 'react-router-dom';
import { Navigation } from '../components/layout/Navigation';
import { MobileBottomBar } from '../components/layout/MobileBottomBar';
import { FeatureCarousel } from '../components/layout/FeatureCarousel';
import { useFeatureCarousel } from '../hooks/useFeatureCarousel';
import { Button } from '../components/ui/Button';

export const HomePage: React.FC = () => {
  const { showCarousel, closeCarousel } = useFeatureCarousel();

  return (
    <div className="min-h-screen bg-background pb-20 md:pb-0">
      <Navigation />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="text-center">
          <h2 className="font-heading text-3xl font-semibold text-primary mb-4">
            Welcome to SmartCloset AI
          </h2>
          <p className="text-lg text-secondary mb-12">
            Your intelligent wardrobe assistant is ready to help you organize and style your clothes.
          </p>

          <div className="flex flex-wrap justify-center gap-4">
            <Link to="/wardrobe">
              <Button size="lg">
                View My Wardrobe
              </Button>
            </Link>
            <Link to="/outfits">
              <Button variant="outline" size="lg">
                My Outfits
              </Button>
            </Link>
            <Link to="/ai-recommendations">
              <Button variant="outline" size="lg">
                Get AI Recommendations
              </Button>
            </Link>
          </div>
        </div>
      </main>

      <MobileBottomBar />
      
      <FeatureCarousel 
        isOpen={showCarousel}
        onClose={closeCarousel}
      />
    </div>
  );
};