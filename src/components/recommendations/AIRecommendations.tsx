import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { recommendationService, OutfitRecommendation, WeatherData } from '../../services/api/recommendationService';
import { Button } from '../ui/Button';

interface AIRecommendationsProps {
  location?: string;
  occasion?: string;
  className?: string;
}

export const AIRecommendations: React.FC<AIRecommendationsProps> = ({
  location,
  occasion,
  className = '',
}) => {
  const [recommendations, setRecommendations] = useState<OutfitRecommendation[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [weather, setWeather] = useState<WeatherData | null>(null);

  useEffect(() => {
    loadRecommendations();
  }, [location, occasion]);

  const loadRecommendations = async () => {
    try {
      setIsLoading(true);
      setError(null);

      let result;
      if (occasion) {
        result = await recommendationService.getOccasionRecommendations(occasion, location);
        setRecommendations(result.recommendations);
      } else {
        result = await recommendationService.getTodaysRecommendations(location);
        setRecommendations(result);
      }

      // Get weather data if location is provided
      if (location) {
        try {
          const weatherResult = await recommendationService.getCurrentWeather(location);
          setWeather(weatherResult.weather);
        } catch (weatherError) {
          console.warn('Failed to load weather data:', weatherError);
        }
      }

      setCurrentIndex(0);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load recommendations');
    } finally {
      setIsLoading(false);
    }
  };

  const handleFeedback = async (feedback: 'like' | 'dislike' | 'love' | 'not_for_me', rating: number) => {
    if (recommendations.length === 0) return;

    try {
      await recommendationService.recordFeedback(recommendations[currentIndex].id, {
        rating,
        feedback,
      });

      // Move to next recommendation
      if (currentIndex < recommendations.length - 1) {
        setCurrentIndex(currentIndex + 1);
      } else {
        // Load more recommendations or show completion message
        await loadRecommendations();
      }
    } catch (err) {
      console.error('Failed to record feedback:', err);
    }
  };

  const nextRecommendation = () => {
    if (currentIndex < recommendations.length - 1) {
      setCurrentIndex(currentIndex + 1);
    }
  };

  const previousRecommendation = () => {
    if (currentIndex > 0) {
      setCurrentIndex(currentIndex - 1);
    }
  };

  if (isLoading) {
    return (
      <div className={`bg-white rounded-lg shadow-card p-6 ${className}`}>
        <div className="animate-pulse">
          <div className="h-6 bg-gray-200 rounded mb-4"></div>
          <div className="h-64 bg-gray-200 rounded mb-4"></div>
          <div className="h-4 bg-gray-200 rounded mb-2"></div>
          <div className="h-4 bg-gray-200 rounded w-3/4"></div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className={`bg-white rounded-lg shadow-card p-6 ${className}`}>
        <div className="text-center">
          <div className="text-danger mb-4">
            <svg className="w-12 h-12 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z" />
            </svg>
          </div>
          <h3 className="text-lg font-semibold text-primary mb-2">Unable to Load Recommendations</h3>
          <p className="text-secondary mb-4">{error}</p>
          <Button onClick={loadRecommendations}>Try Again</Button>
        </div>
      </div>
    );
  }

  if (recommendations.length === 0) {
    return (
      <div className={`bg-white rounded-lg shadow-card p-6 ${className}`}>
        <div className="text-center">
          <div className="text-secondary mb-4">
            <svg className="w-12 h-12 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
            </svg>
          </div>
          <h3 className="text-lg font-semibold text-primary mb-2">No Recommendations Available</h3>
          <p className="text-secondary mb-4">
            Add more clothing items to your wardrobe to get personalized outfit recommendations.
          </p>
        </div>
      </div>
    );
  }

  const currentRecommendation = recommendations[currentIndex];

  return (
    <div className={`bg-white rounded-lg shadow-card overflow-hidden ${className}`}>
      {/* Header */}
      <div className="p-6 border-b border-border">
        <div className="flex items-center justify-between mb-2">
          <h2 className="text-xl font-heading font-semibold text-primary">
            AI Outfit Recommendations
          </h2>
          <div className="text-sm text-secondary">
            {currentIndex + 1} of {recommendations.length}
          </div>
        </div>
        
        {weather && (
          <div className="flex items-center gap-2 text-sm text-secondary">
            <span>{recommendationService.getWeatherIcon(weather.condition)}</span>
            <span>{recommendationService.formatTemperature(weather.temperature)}</span>
            <span className="capitalize">{weather.condition}</span>
            {location && <span>• {location}</span>}
          </div>
        )}
      </div>

      {/* Recommendation Card */}
      <div className="relative">
        <AnimatePresence mode="wait">
          <motion.div
            key={currentIndex}
            initial={{ opacity: 0, x: 50 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -50 }}
            transition={{ duration: 0.3 }}
            className="p-6"
          >
            {/* Outfit Items */}
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4 mb-6">
              {currentRecommendation.items.map((item, index) => (
                <motion.div
                  key={item._id}
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: index * 0.1 }}
                  className="bg-background rounded-lg p-3 text-center"
                >
                  <div className="aspect-clothing bg-gray-200 rounded-md mb-2 overflow-hidden">
                    {item.images.thumbnail ? (
                      <img
                        src={item.images.thumbnail}
                        alt={item.name}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-gray-400">
                        <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                        </svg>
                      </div>
                    )}
                  </div>
                  <p className="text-xs font-medium text-primary truncate">{item.name}</p>
                  <p className="text-xs text-secondary capitalize">{item.type}</p>
                </motion.div>
              ))}
            </div>

            {/* Recommendation Details */}
            <div className="mb-6">
              <div className="flex items-center gap-2 mb-3">
                <div className="flex items-center gap-1">
                  {[...Array(5)].map((_, i) => (
                    <svg
                      key={i}
                      className={`w-4 h-4 ${
                        i < Math.round(currentRecommendation.score * 5)
                          ? 'text-yellow-400'
                          : 'text-gray-300'
                      }`}
                      fill="currentColor"
                      viewBox="0 0 20 20"
                    >
                      <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                    </svg>
                  ))}
                </div>
                <span className="text-sm text-secondary">
                  {Math.round(currentRecommendation.score * 100)}% match
                </span>
              </div>

              <p className="text-secondary mb-3">{currentRecommendation.reasoning}</p>

              {/* Tags */}
              {currentRecommendation.tags.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {currentRecommendation.tags.map((tag, index) => (
                    <span
                      key={index}
                      className="px-2 py-1 bg-accent/20 text-accent text-xs rounded-full"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* Navigation */}
            <div className="flex items-center justify-between mb-4">
              <Button
                variant="outline"
                size="sm"
                onClick={previousRecommendation}
                disabled={currentIndex === 0}
              >
                <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                </svg>
                Previous
              </Button>

              <Button
                variant="outline"
                size="sm"
                onClick={nextRecommendation}
                disabled={currentIndex === recommendations.length - 1}
              >
                Next
                <svg className="w-4 h-4 ml-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                </svg>
              </Button>
            </div>

            {/* Feedback Buttons */}
            <div className="grid grid-cols-2 gap-3">
              <Button
                variant="outline"
                onClick={() => handleFeedback('dislike', 2)}
                className="flex items-center justify-center gap-2"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 13l3 3 7-7" />
                </svg>
                Not for me
              </Button>
              
              <Button
                onClick={() => handleFeedback('love', 5)}
                className="flex items-center justify-center gap-2"
              >
                <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M3.172 5.172a4 4 0 015.656 0L10 6.343l1.172-1.171a4 4 0 115.656 5.656L10 17.657l-6.828-6.829a4 4 0 010-5.656z" clipRule="evenodd" />
                </svg>
                Love it!
              </Button>
            </div>
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
};