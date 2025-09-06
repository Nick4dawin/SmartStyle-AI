import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Navigation } from '../components/layout/Navigation';
import { MobileBottomBar } from '../components/layout/MobileBottomBar';
import { Button } from '../components/ui/Button';

interface WeatherData {
  temperature: number;
  condition: string;
  humidity: number;
  windSpeed: number;
}

interface Recommendation {
  id: string;
  title: string;
  description: string;
  items: string[];
  confidence: number;
  occasion: string;
  weather: string;
}

export const AIRecommendationsPage: React.FC = () => {
  const [weather, setWeather] = useState<WeatherData | null>(null);
  const [recommendations, setRecommendations] = useState<Recommendation[]>([]);
  const [selectedOccasion, setSelectedOccasion] = useState('casual');
  const [isLoading, setIsLoading] = useState(false);

  const occasions = [
    { id: 'casual', label: 'Casual', icon: '👕' },
    { id: 'work', label: 'Work', icon: '💼' },
    { id: 'formal', label: 'Formal', icon: '🤵' },
    { id: 'workout', label: 'Workout', icon: '🏃' },
    { id: 'date', label: 'Date Night', icon: '💕' },
    { id: 'party', label: 'Party', icon: '🎉' },
  ];

  // Mock weather data - in real app, this would come from weather API
  useEffect(() => {
    setWeather({
      temperature: 22,
      condition: 'Partly Cloudy',
      humidity: 65,
      windSpeed: 8,
    });
  }, []);

  // Mock recommendations - in real app, this would come from AI service
  const generateRecommendations = () => {
    setIsLoading(true);
    
    // Simulate API call
    setTimeout(() => {
      const mockRecommendations: Recommendation[] = [
        {
          id: '1',
          title: 'Perfect for Today\'s Weather',
          description: 'Light layers for the mild temperature with a chance of clouds',
          items: ['Light Blue Jeans', 'White Cotton T-Shirt', 'Denim Jacket', 'White Sneakers'],
          confidence: 92,
          occasion: selectedOccasion,
          weather: weather?.condition || 'Unknown',
        },
        {
          id: '2',
          title: 'Comfortable & Stylish',
          description: 'A versatile outfit that works for multiple occasions',
          items: ['Black Chinos', 'Grey Henley', 'Brown Leather Boots', 'Watch'],
          confidence: 87,
          occasion: selectedOccasion,
          weather: weather?.condition || 'Unknown',
        },
        {
          id: '3',
          title: 'Weather-Smart Choice',
          description: 'Breathable fabrics with easy layering options',
          items: ['Navy Shorts', 'Striped Polo', 'Canvas Sneakers', 'Baseball Cap'],
          confidence: 84,
          occasion: selectedOccasion,
          weather: weather?.condition || 'Unknown',
        },
      ];
      
      setRecommendations(mockRecommendations);
      setIsLoading(false);
    }, 1500);
  };

  useEffect(() => {
    if (weather) {
      generateRecommendations();
    }
  }, [selectedOccasion, weather]);

  return (
    <div className="min-h-screen bg-background pb-20 md:pb-0">
      <Navigation />
      
      {/* Header */}
      <div className="bg-white border-b border-border">
        <div className="max-w-7xl mx-auto px-4 py-6">
          <div className="text-center">
            <h1 className="font-heading text-3xl font-semibold text-primary mb-2">
              AI Style Recommendations
            </h1>
            <p className="text-secondary">
              Personalized outfit suggestions based on weather and occasion
            </p>
          </div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 py-6">
        {/* Weather Card */}
        {weather && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-gradient-to-r from-blue-500 to-purple-600 text-white rounded-lg p-6 mb-6"
          >
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-semibold mb-1">Today's Weather</h3>
                <p className="text-blue-100">{weather.condition}</p>
              </div>
              <div className="text-right">
                <div className="text-3xl font-bold">{weather.temperature}°C</div>
                <div className="text-sm text-blue-100">
                  Humidity: {weather.humidity}% • Wind: {weather.windSpeed} km/h
                </div>
              </div>
            </div>
          </motion.div>
        )}

        {/* Occasion Selector */}
        <div className="mb-6">
          <h3 className="font-heading text-lg font-semibold text-primary mb-3">
            What's the occasion?
          </h3>
          <div className="grid grid-cols-3 md:grid-cols-6 gap-2">
            {occasions.map((occasion) => (
              <button
                key={occasion.id}
                onClick={() => setSelectedOccasion(occasion.id)}
                className={`p-3 rounded-lg border-2 transition-all duration-200 ${
                  selectedOccasion === occasion.id
                    ? 'border-primary bg-accent text-primary'
                    : 'border-border bg-white text-secondary hover:border-accent'
                }`}
              >
                <div className="text-2xl mb-1">{occasion.icon}</div>
                <div className="text-xs font-medium">{occasion.label}</div>
              </button>
            ))}
          </div>
        </div>

        {/* Recommendations */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-heading text-lg font-semibold text-primary">
              Recommended Outfits
            </h3>
            <Button
              onClick={generateRecommendations}
              disabled={isLoading}
              variant="outline"
              size="sm"
            >
              {isLoading ? (
                <>
                  <svg className="w-4 h-4 mr-2 animate-spin" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  Generating...
                </>
              ) : (
                <>
                  <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                  </svg>
                  Refresh
                </>
              )}
            </Button>
          </div>

          {isLoading ? (
            <div className="space-y-4">
              {[1, 2, 3].map((i) => (
                <div key={i} className="bg-white rounded-lg p-6 animate-pulse">
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex-1">
                      <div className="h-4 bg-background rounded w-1/3 mb-2"></div>
                      <div className="h-3 bg-background rounded w-2/3"></div>
                    </div>
                    <div className="h-8 w-16 bg-background rounded-full"></div>
                  </div>
                  <div className="space-y-2">
                    <div className="h-3 bg-background rounded w-1/4"></div>
                    <div className="h-3 bg-background rounded w-1/3"></div>
                    <div className="h-3 bg-background rounded w-1/5"></div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="space-y-4">
              {recommendations.map((rec, index) => (
                <motion.div
                  key={rec.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.1 }}
                  className="bg-white rounded-lg p-6 shadow-sm border border-border"
                >
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex-1">
                      <h4 className="font-heading text-lg font-semibold text-primary mb-1">
                        {rec.title}
                      </h4>
                      <p className="text-secondary text-sm">{rec.description}</p>
                    </div>
                    <div className="flex items-center gap-1 bg-green-100 text-green-800 px-2 py-1 rounded-full text-xs font-medium">
                      <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                      </svg>
                      {rec.confidence}%
                    </div>
                  </div>

                  <div className="mb-4">
                    <h5 className="text-sm font-medium text-primary mb-2">Outfit Items:</h5>
                    <div className="flex flex-wrap gap-2">
                      {rec.items.map((item, itemIndex) => (
                        <span
                          key={itemIndex}
                          className="bg-accent text-primary px-3 py-1 rounded-full text-sm"
                        >
                          {item}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4 text-xs text-secondary">
                      <span>👔 {rec.occasion}</span>
                      <span>🌤️ {rec.weather}</span>
                    </div>
                    <div className="flex gap-2">
                      <Button size="sm" variant="outline">
                        Save Outfit
                      </Button>
                      <Button size="sm" className="bg-primary text-white">
                        Try On
                      </Button>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </div>

        {/* Empty State */}
        {!isLoading && recommendations.length === 0 && (
          <div className="text-center py-12">
            <div className="w-16 h-16 bg-accent rounded-full flex items-center justify-center mx-auto mb-4">
              <svg className="w-8 h-8 text-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
              </svg>
            </div>
            <h3 className="font-heading text-lg font-semibold text-primary mb-2">
              No Recommendations Yet
            </h3>
            <p className="text-secondary mb-4">
              Select an occasion to get personalized outfit suggestions
            </p>
            <Button onClick={generateRecommendations}>
              Get Recommendations
            </Button>
          </div>
        )}
      </div>

      <MobileBottomBar />
    </div>
  );
};