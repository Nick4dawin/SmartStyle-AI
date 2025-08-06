import { apiClient } from './client.js';
import type { ClothingItem } from '../../types';

export interface WeatherData {
  temperature: number;
  condition: string;
  humidity: number;
  windSpeed: number;
  precipitation: number;
  uvIndex: number;
}

export interface OutfitRecommendation {
  id: string;
  items: ClothingItem[];
  score: number;
  reasoning: string;
  context: {
    occasion?: string;
    weather?: WeatherData;
    season?: string;
    timeOfDay?: 'morning' | 'afternoon' | 'evening' | 'night';
    location?: string;
  };
  tags: string[];
  metadata: {
    occasion?: string;
    season?: string;
    mood?: string;
    weather?: WeatherData;
  };
  createdAt: string;
}

export interface RecommendationFeedback {
  rating: number;
  feedback: 'like' | 'dislike' | 'love' | 'not_for_me';
  reasons?: string[];
  worn?: boolean;
  wornDate?: string;
}

export interface WeatherForecast extends WeatherData {
  date: string;
  description: string;
  icon: string;
}

export interface WeatherLocation {
  city: string;
  country: string;
  latitude: number;
  longitude: number;
}

export interface RecommendationFilters {
  occasion?: string;
  location?: string;
  season?: 'spring' | 'summer' | 'fall' | 'winter';
  timeOfDay?: 'morning' | 'afternoon' | 'evening' | 'night';
  limit?: number;
  includeWeather?: boolean;
}

export interface DailyRecommendation {
  date: string;
  weather: WeatherForecast;
  recommendations: OutfitRecommendation[];
}

export interface RecommendationStats {
  totalFeedback: number;
  likes: number;
  dislikes: number;
  worn: number;
  averageRating: number;
}

class RecommendationService {
  async getRecommendations(filters: RecommendationFilters = {}): Promise<{
    recommendations: OutfitRecommendation[];
    context: any;
    total: number;
  }> {
    const params = new URLSearchParams();
    
    Object.entries(filters).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        params.append(key, value.toString());
      }
    });

    const response = await apiClient.get<{
      recommendations: OutfitRecommendation[];
      context: any;
      total: number;
    }>(`/recommendations?${params.toString()}`);
    
    return response;
  }

  async getRecommendationById(id: string): Promise<OutfitRecommendation> {
    const response = await apiClient.get<OutfitRecommendation>(`/recommendations/${id}`);
    return response;
  }

  async recordFeedback(recommendationId: string, feedback: RecommendationFeedback): Promise<void> {
    await apiClient.post(`/recommendations/${recommendationId}/feedback`, feedback);
  }

  async getRecommendationHistory(limit = 50, offset = 0): Promise<{
    recommendations: OutfitRecommendation[];
    total: number;
    limit: number;
    offset: number;
  }> {
    const params = new URLSearchParams({
      limit: limit.toString(),
      offset: offset.toString(),
    });

    const response = await apiClient.get<{
      recommendations: OutfitRecommendation[];
      total: number;
      limit: number;
      offset: number;
    }>(`/recommendations/history/all?${params.toString()}`);
    
    return response;
  }

  async getRecommendationStats(): Promise<RecommendationStats> {
    const response = await apiClient.get<RecommendationStats>('/recommendations/stats/user');
    return response;
  }

  async getWeatherBasedRecommendations(location: string, days = 1): Promise<{
    location: string;
    dailyRecommendations: DailyRecommendation[];
    total: number;
  }> {
    const params = new URLSearchParams({
      location,
      days: days.toString(),
    });

    const response = await apiClient.get<{
      location: string;
      dailyRecommendations: DailyRecommendation[];
      total: number;
    }>(`/recommendations/weather/forecast?${params.toString()}`);
    
    return response;
  }

  async getOccasionRecommendations(
    occasion: string, 
    location?: string, 
    limit = 8
  ): Promise<{
    occasion: string;
    recommendations: OutfitRecommendation[];
    context: any;
  }> {
    const params = new URLSearchParams({
      limit: limit.toString(),
    });

    if (location) {
      params.append('location', location);
    }

    const response = await apiClient.get<{
      occasion: string;
      recommendations: OutfitRecommendation[];
      context: any;
    }>(`/recommendations/occasion/${occasion}?${params.toString()}`);
    
    return response;
  }

  async getCurrentWeather(location?: string, lat?: number, lon?: number): Promise<{
    weather: WeatherData;
    recommendations: {
      clothing: string[];
      accessories: string[];
      tips: string[];
    };
  }> {
    const params = new URLSearchParams();
    
    if (location) {
      params.append('location', location);
    }
    if (lat !== undefined && lon !== undefined) {
      params.append('lat', lat.toString());
      params.append('lon', lon.toString());
    }

    const response = await apiClient.get<{
      weather: WeatherData;
      recommendations: {
        clothing: string[];
        accessories: string[];
        tips: string[];
      };
    }>(`/recommendations/weather/current?${params.toString()}`);
    
    return response;
  }

  async searchLocations(query: string): Promise<WeatherLocation[]> {
    const params = new URLSearchParams({ query });
    
    const response = await apiClient.get<WeatherLocation[]>(
      `/recommendations/weather/locations/search?${params.toString()}`
    );
    
    return response;
  }

  // Helper methods for common recommendation scenarios
  async getWorkOutfits(location?: string): Promise<OutfitRecommendation[]> {
    const result = await this.getOccasionRecommendations('work', location);
    return result.recommendations;
  }

  async getCasualOutfits(location?: string): Promise<OutfitRecommendation[]> {
    const result = await this.getOccasionRecommendations('casual', location);
    return result.recommendations;
  }

  async getFormalOutfits(location?: string): Promise<OutfitRecommendation[]> {
    const result = await this.getOccasionRecommendations('formal', location);
    return result.recommendations;
  }

  async getDateOutfits(location?: string): Promise<OutfitRecommendation[]> {
    const result = await this.getOccasionRecommendations('date', location);
    return result.recommendations;
  }

  async getTodaysRecommendations(location?: string): Promise<OutfitRecommendation[]> {
    const now = new Date();
    const hour = now.getHours();
    
    let timeOfDay: 'morning' | 'afternoon' | 'evening' | 'night';
    if (hour < 12) timeOfDay = 'morning';
    else if (hour < 17) timeOfDay = 'afternoon';
    else if (hour < 21) timeOfDay = 'evening';
    else timeOfDay = 'night';

    const result = await this.getRecommendations({
      location,
      timeOfDay,
      includeWeather: true,
      limit: 10,
    });
    
    return result.recommendations;
  }

  async getSeasonalRecommendations(season: 'spring' | 'summer' | 'fall' | 'winter'): Promise<OutfitRecommendation[]> {
    const result = await this.getRecommendations({
      season,
      limit: 12,
    });
    
    return result.recommendations;
  }

  // Utility methods
  getWeatherIcon(condition: string): string {
    const iconMap: { [key: string]: string } = {
      'clear': '☀️',
      'cloudy': '☁️',
      'rainy': '🌧️',
      'snowy': '❄️',
      'thunderstorm': '⛈️',
      'mist': '🌫️',
    };

    return iconMap[condition] || '🌤️';
  }

  getTemperatureColor(temperature: number): string {
    if (temperature < 0) return '#1e40af'; // blue-800
    if (temperature < 10) return '#3b82f6'; // blue-500
    if (temperature < 20) return '#10b981'; // emerald-500
    if (temperature < 30) return '#f59e0b'; // amber-500
    return '#ef4444'; // red-500
  }

  formatTemperature(temperature: number): string {
    return `${Math.round(temperature)}°C`;
  }

  getOccasionDisplayName(occasion: string): string {
    const displayNames: { [key: string]: string } = {
      'work': 'Work & Business',
      'casual': 'Casual & Everyday',
      'formal': 'Formal Events',
      'party': 'Parties & Social',
      'date': 'Date Night',
      'workout': 'Workout & Sports',
      'travel': 'Travel & Vacation',
      'business': 'Business Meetings',
    };

    return displayNames[occasion] || occasion.charAt(0).toUpperCase() + occasion.slice(1);
  }

  getSeasonDisplayName(season: string): string {
    const displayNames: { [key: string]: string } = {
      'spring': 'Spring 🌸',
      'summer': 'Summer ☀️',
      'fall': 'Fall 🍂',
      'winter': 'Winter ❄️',
    };

    return displayNames[season] || season;
  }
}

export const recommendationService = new RecommendationService();