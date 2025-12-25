const axios = require('axios');
const { pincodeToCoordinates } = require('./geocodingService');

/**
 * Get weather forecast for a location by pincode
 * Uses OpenWeatherMap free tier (requires API key) or fallback to Open-Meteo
 */
const getWeatherForecast = async (pincode, date) => {
  try {
    // Get coordinates for pincode
    const coords = await pincodeToCoordinates(pincode);
    
    // Use Open-Meteo (free, no API key required)
    const targetDate = new Date(date);
    const today = new Date();
    const daysDiff = Math.ceil((targetDate - today) / (1000 * 60 * 60 * 24));
    
    if (daysDiff < 0) {
      return {
        condition: 'unknown',
        description: 'Date is in the past',
        isRainy: false,
        temperature: null
      };
    }
    
    // Open-Meteo API (free, no key needed)
    const response = await axios.get('https://api.open-meteo.com/v1/forecast', {
      params: {
        latitude: coords.lat,
        longitude: coords.lng,
        daily: 'weather_code,precipitation_sum,temperature_2m_max,temperature_2m_min',
        timezone: 'Asia/Kolkata',
        forecast_days: Math.min(daysDiff + 1, 7) // Max 7 days
      }
    });
    
    if (response.data && response.data.daily) {
      const daily = response.data.daily;
      const dayIndex = Math.min(daysDiff, daily.time.length - 1);
      
      // Weather codes: 0-3 = clear, 45-48 = fog, 51-67 = rain, 71-77 = snow, 80-99 = rain/snow
      const weatherCode = daily.weather_code[dayIndex];
      const precipitation = daily.precipitation_sum[dayIndex] || 0;
      const isRainy = precipitation > 0.1 || (weatherCode >= 51 && weatherCode <= 99);
      
      const conditions = {
        0: 'clear',
        1: 'clear',
        2: 'partly_cloudy',
        3: 'cloudy',
        45: 'foggy',
        48: 'foggy',
        51: 'drizzle',
        53: 'drizzle',
        55: 'drizzle',
        56: 'freezing_drizzle',
        57: 'freezing_drizzle',
        61: 'rain',
        63: 'rain',
        65: 'rain',
        66: 'freezing_rain',
        67: 'freezing_rain',
        71: 'snow',
        73: 'snow',
        75: 'snow',
        77: 'snow',
        80: 'rain',
        81: 'rain',
        82: 'rain',
        85: 'snow',
        86: 'snow',
        95: 'thunderstorm',
        96: 'thunderstorm',
        99: 'thunderstorm'
      };
      
      const condition = conditions[weatherCode] || 'unknown';
      
      return {
        condition,
        description: getWeatherDescription(condition, precipitation),
        isRainy,
        temperature: {
          max: daily.temperature_2m_max[dayIndex],
          min: daily.temperature_2m_min[dayIndex]
        },
        precipitation: precipitation,
        weatherCode: weatherCode,
        date: daily.time[dayIndex]
      };
    }
    
    throw new Error('Weather data not available');
  } catch (error) {
    console.error('Weather service error:', error);
    // Return safe default
    return {
      condition: 'unknown',
      description: 'Weather data unavailable',
      isRainy: false,
      temperature: null
    };
  }
};

const getWeatherDescription = (condition, precipitation) => {
  const descriptions = {
    clear: 'Sunny and clear',
    partly_cloudy: 'Partly cloudy',
    cloudy: 'Cloudy',
    foggy: 'Foggy',
    drizzle: `Light rain (${precipitation.toFixed(1)}mm)`,
    rain: `Rainy (${precipitation.toFixed(1)}mm)`,
    snow: `Snow (${precipitation.toFixed(1)}mm)`,
    thunderstorm: 'Thunderstorm expected',
    unknown: 'Weather data unavailable'
  };
  return descriptions[condition] || 'Weather data unavailable';
};

/**
 * Check if weather is suitable for transport
 */
const isWeatherSuitable = (weather) => {
  if (!weather || weather.condition === 'unknown') {
    return true; // Assume suitable if unknown
  }
  
  // Unsuitable conditions
  const unsuitableConditions = ['rain', 'snow', 'thunderstorm', 'freezing_rain', 'freezing_drizzle'];
  return !unsuitableConditions.includes(weather.condition) && !weather.isRainy;
};

module.exports = {
  getWeatherForecast,
  isWeatherSuitable
};

