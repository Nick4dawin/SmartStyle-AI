import { WeatherData } from './outfitRecommendationService.js';

export interface WeatherLocation {
  city: string;
  country: string;
  latitude: number;
  longitude: number;
}

export interface WeatherForecast extends WeatherData {
  date: string;
  description: string;
  icon: string;
}

class WeatherService {
  private readonly API_KEY = process.env.OPENWEATHER_API_KEY;
  private readonly BASE_URL = 'https://api.openweathermap.org/data/2.5';
  private weatherCache = new Map<string, { data: WeatherData; timestamp: number }>();
  private readonly CACHE_DURATION = 10 * 60 * 1000; // 10 minutes

  async getCurrentWeather(location: string): Promise<WeatherData> {
    // Check cache first
    const cacheKey = `current_${location}`;
    const cached = this.weatherCache.get(cacheKey);
    if (cached && Date.now() - cached.timestamp < this.CACHE_DURATION) {
      return cached.data;
    }

    try {
      if (!this.API_KEY) {
        // Return mock data if no API key
        return this.getMockWeatherData();
      }

      const response = await fetch(
        `${this.BASE_URL}/weather?q=${encodeURIComponent(location)}&appid=${this.API_KEY}&units=metric`
      );

      if (!response.ok) {
        throw new Error(`Weather API error: ${response.status}`);
      }

      const data = await response.json();
      const weatherData = this.parseWeatherResponse(data);

      // Cache the result
      this.weatherCache.set(cacheKey, {
        data: weatherData,
        timestamp: Date.now(),
      });

      return weatherData;

    } catch (error) {
      console.error('Failed to fetch weather data:', error);
      // Return mock data as fallback
      return this.getMockWeatherData();
    }
  }

  async getWeatherByCoordinates(latitude: number, longitude: number): Promise<WeatherData> {
    const cacheKey = `coords_${latitude}_${longitude}`;
    const cached = this.weatherCache.get(cacheKey);
    if (cached && Date.now() - cached.timestamp < this.CACHE_DURATION) {
      return cached.data;
    }

    try {
      if (!this.API_KEY) {
        return this.getMockWeatherData();
      }

      const response = await fetch(
        `${this.BASE_URL}/weather?lat=${latitude}&lon=${longitude}&appid=${this.API_KEY}&units=metric`
      );

      if (!response.ok) {
        throw new Error(`Weather API error: ${response.status}`);
      }

      const data = await response.json();
      const weatherData = this.parseWeatherResponse(data);

      this.weatherCache.set(cacheKey, {
        data: weatherData,
        timestamp: Date.now(),
      });

      return weatherData;

    } catch (error) {
      console.error('Failed to fetch weather data by coordinates:', error);
      return this.getMockWeatherData();
    }
  }

  async getWeatherForecast(location: string, days = 5): Promise<WeatherForecast[]> {
    try {
      if (!this.API_KEY) {
        return this.getMockForecastData(days);
      }

      const response = await fetch(
        `${this.BASE_URL}/forecast?q=${encodeURIComponent(location)}&appid=${this.API_KEY}&units=metric&cnt=${days * 8}` // 8 forecasts per day (3-hour intervals)
      );

      if (!response.ok) {
        throw new Error(`Weather API error: ${response.status}`);
      }

      const data = await response.json();
      return this.parseForecastResponse(data, days);

    } catch (error) {
      console.error('Failed to fetch weather forecast:', error);
      return this.getMockForecastData(days);
    }
  }

  private parseWeatherResponse(data: any): WeatherData {
    return {
      temperature: Math.round(data.main.temp),
      condition: data.weather[0].main.toLowerCase(),
      humidity: data.main.humidity,
      windSpeed: data.wind?.speed || 0,
      precipitation: data.rain?.['1h'] || data.snow?.['1h'] || 0,
      uvIndex: 0, // UV index not available in current weather API
    };
  }

  private parseForecastResponse(data: any, days: number): WeatherForecast[] {
    const forecasts: WeatherForecast[] = [];
    const dailyForecasts = new Map<string, any[]>();

    // Group forecasts by date
    data.list.forEach((item: any) => {
      const date = new Date(item.dt * 1000).toISOString().split('T')[0];
      if (!dailyForecasts.has(date)) {
        dailyForecasts.set(date, []);
      }
      dailyForecasts.get(date)!.push(item);
    });

    // Take the first forecast for each day (or average them)
    let count = 0;
    for (const [date, dayForecasts] of dailyForecasts.entries()) {
      if (count >= days) break;

      // Use the midday forecast (around 12:00) if available, otherwise first forecast
      const middayForecast = dayForecasts.find(f => {
        const hour = new Date(f.dt * 1000).getHours();
        return hour >= 11 && hour <= 13;
      }) || dayForecasts[0];

      forecasts.push({
        date,
        temperature: Math.round(middayForecast.main.temp),
        condition: middayForecast.weather[0].main.toLowerCase(),
        humidity: middayForecast.main.humidity,
        windSpeed: middayForecast.wind?.speed || 0,
        precipitation: middayForecast.rain?.['3h'] || middayForecast.snow?.['3h'] || 0,
        uvIndex: 0,
        description: middayForecast.weather[0].description,
        icon: middayForecast.weather[0].icon,
      });

      count++;
    }

    return forecasts;
  }

  private getMockWeatherData(): WeatherData {
    // Return realistic mock data based on current season
    const now = new Date();
    const month = now.getMonth();
    
    let temperature: number;
    let condition: string;
    
    if (month >= 11 || month <= 2) { // Winter
      temperature = Math.floor(Math.random() * 15) + 5; // 5-20°C
      condition = ['cloudy', 'rainy', 'clear'][Math.floor(Math.random() * 3)];
    } else if (month >= 3 && month <= 5) { // Spring
      temperature = Math.floor(Math.random() * 10) + 15; // 15-25°C
      condition = ['clear', 'cloudy', 'rainy'][Math.floor(Math.random() * 3)];
    } else if (month >= 6 && month <= 8) { // Summer
      temperature = Math.floor(Math.random() * 15) + 20; // 20-35°C
      condition = ['clear', 'cloudy'][Math.floor(Math.random() * 2)];
    } else { // Fall
      temperature = Math.floor(Math.random() * 15) + 10; // 10-25°C
      condition = ['cloudy', 'rainy', 'clear'][Math.floor(Math.random() * 3)];
    }

    return {
      temperature,
      condition,
      humidity: Math.floor(Math.random() * 40) + 40, // 40-80%
      windSpeed: Math.floor(Math.random() * 20) + 5, // 5-25 km/h
      precipitation: condition === 'rainy' ? Math.random() * 5 : 0,
      uvIndex: Math.floor(Math.random() * 8) + 1, // 1-8
    };
  }

  private getMockForecastData(days: number): WeatherForecast[] {
    const forecasts: WeatherForecast[] = [];
    const baseDate = new Date();

    for (let i = 0; i < days; i++) {
      const date = new Date(baseDate);
      date.setDate(date.getDate() + i);
      
      const mockWeather = this.getMockWeatherData();
      forecasts.push({
        ...mockWeather,
        date: date.toISOString().split('T')[0],
        description: `${mockWeather.condition} skies`,
        icon: this.getWeatherIcon(mockWeather.condition),
      });
    }

    return forecasts;
  }

  private getWeatherIcon(condition: string): string {
    const iconMap: { [key: string]: string } = {
      'clear': '01d',
      'cloudy': '03d',
      'rainy': '10d',
      'snowy': '13d',
      'thunderstorm': '11d',
      'mist': '50d',
    };

    return iconMap[condition] || '01d';
  }

  async searchLocations(query: string): Promise<WeatherLocation[]> {
    try {
      if (!this.API_KEY) {
        // Return mock locations
        return [
          { city: 'New York', country: 'US', latitude: 40.7128, longitude: -74.0060 },
          { city: 'London', country: 'GB', latitude: 51.5074, longitude: -0.1278 },
          { city: 'Tokyo', country: 'JP', latitude: 35.6762, longitude: 139.6503 },
        ].filter(loc => loc.city.toLowerCase().includes(query.toLowerCase()));
      }

      const response = await fetch(
        `http://api.openweathermap.org/geo/1.0/direct?q=${encodeURIComponent(query)}&limit=5&appid=${this.API_KEY}`
      );

      if (!response.ok) {
        throw new Error(`Geocoding API error: ${response.status}`);
      }

      const data = await response.json();
      return data.map((item: any) => ({
        city: item.name,
        country: item.country,
        latitude: item.lat,
        longitude: item.lon,
      }));

    } catch (error) {
      console.error('Failed to search locations:', error);
      return [];
    }
  }

  getWeatherRecommendation(weather: WeatherData): {
    clothing: string[];
    accessories: string[];
    tips: string[];
  } {
    const recommendations = {
      clothing: [] as string[],
      accessories: [] as string[],
      tips: [] as string[],
    };

    // Temperature-based recommendations
    if (weather.temperature < 10) {
      recommendations.clothing.push('Heavy coat', 'Warm layers', 'Long pants', 'Closed shoes');
      recommendations.accessories.push('Scarf', 'Gloves', 'Hat');
      recommendations.tips.push('Layer up for warmth');
    } else if (weather.temperature < 20) {
      recommendations.clothing.push('Light jacket', 'Long sleeves', 'Jeans or pants');
      recommendations.accessories.push('Light scarf');
      recommendations.tips.push('Perfect weather for layering');
    } else if (weather.temperature < 30) {
      recommendations.clothing.push('T-shirt', 'Light pants or shorts', 'Comfortable shoes');
      recommendations.tips.push('Great weather for most outfits');
    } else {
      recommendations.clothing.push('Light, breathable fabrics', 'Shorts', 'Sandals or breathable shoes');
      recommendations.accessories.push('Sun hat', 'Sunglasses');
      recommendations.tips.push('Stay cool with light colors and fabrics');
    }

    // Condition-based recommendations
    if (weather.condition === 'rainy' || weather.precipitation > 0) {
      recommendations.clothing.push('Waterproof jacket');
      recommendations.accessories.push('Umbrella', 'Waterproof bag');
      recommendations.tips.push('Choose quick-dry materials');
    }

    if (weather.condition === 'sunny' && weather.uvIndex > 6) {
      recommendations.accessories.push('Sunglasses', 'Sun hat', 'Sunscreen');
      recommendations.tips.push('Protect yourself from UV rays');
    }

    if (weather.windSpeed > 20) {
      recommendations.tips.push('Secure loose clothing and accessories');
    }

    return recommendations;
  }

  clearCache(): void {
    this.weatherCache.clear();
  }
}

export const weatherService = new WeatherService();