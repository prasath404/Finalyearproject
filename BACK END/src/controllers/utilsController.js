const axios = require('axios');
const config = require('../config/env');

// Fertilizer recommendations based on crop and soil
const fertilizerData = {
  'Rice': { urea: 130, dap: 50, potash: 40 }, // kg per hectare
  'Wheat': { urea: 120, dap: 60, potash: 40 },
  'Sugarcane': { urea: 280, dap: 90, potash: 80 },
  'Cotton': { urea: 100, dap: 50, potash: 50 },
  'Maize': { urea: 120, dap: 60, potash: 40 },
  'Default': { urea: 100, dap: 50, potash: 40 }
};

// @desc    Calculate fertilizer requirement
// @route   POST /api/utils/fertilizer-calculator
// @access  Public
exports.calculateFertilizer = async (req, res) => {
  try {
    const { cropType, landArea, unit } = req.body; // unit: 'acre' or 'hectare'

    if (!cropType || !landArea) {
      return res.status(400).json({
        success: false,
        message: 'Please provide crop type and land area'
      });
    }

    // Convert to hectares if needed
    let areaInHectares = landArea;
    if (unit === 'acre') {
      areaInHectares = landArea * 0.404686; // 1 acre = 0.404686 hectares
    }

    // Get fertilizer data
    const baseData = fertilizerData[cropType] || fertilizerData['Default'];

    // Calculate quantities
    const requirements = {
      urea: (baseData.urea * areaInHectares).toFixed(2),
      dap: (baseData.dap * areaInHectares).toFixed(2),
      potash: (baseData.potash * areaInHectares).toFixed(2)
    };

    // Estimated costs (in INR)
    const costs = {
      urea: (requirements.urea * 6).toFixed(2), // ~6 INR per kg
      dap: (requirements.dap * 27).toFixed(2), // ~27 INR per kg
      potash: (requirements.potash * 17).toFixed(2) // ~17 INR per kg
    };

    const totalCost = (
      parseFloat(costs.urea) + 
      parseFloat(costs.dap) + 
      parseFloat(costs.potash)
    ).toFixed(2);

    res.status(200).json({
      success: true,
      data: {
        cropType,
        landArea: {
          value: landArea,
          unit: unit || 'hectare'
        },
        requirements: {
          urea: `${requirements.urea} kg`,
          dap: `${requirements.dap} kg`,
          potash: `${requirements.potash} kg`
        },
        estimatedCosts: {
          urea: `₹${costs.urea}`,
          dap: `₹${costs.dap}`,
          potash: `₹${costs.potash}`,
          total: `₹${totalCost}`
        },
        recommendations: [
          'Apply fertilizers in split doses for better absorption',
          'First dose: 50% at sowing/planting',
          'Second dose: 25% at vegetative stage',
          'Third dose: 25% at flowering/grain filling stage',
          'Always test soil before applying fertilizers'
        ]
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error calculating fertilizer requirement',
      error: error.message
    });
  }
};

// @desc    Get weather information
// @route   GET /api/utils/weather
// @access  Public
exports.getWeather = async (req, res) => {
  try {
    const { location, pincode } = req.query;

    if (!location && !pincode) {
      return res.status(400).json({
        success: false,
        message: 'Please provide location or pincode'
      });
    }

    // OpenWeatherMap API call
    const query = pincode ? `${pincode},IN` : location;
    const apiUrl = `https://api.openweathermap.org/data/2.5/weather?q=${query}&appid=${config.openWeatherApiKey}&units=metric`;

    const response = await axios.get(apiUrl);
    const weatherData = response.data;

    res.status(200).json({
      success: true,
      data: {
        location: weatherData.name,
        coordinates: {
          lat: weatherData.coord.lat,
          lon: weatherData.coord.lon
        },
        weather: {
          condition: weatherData.weather[0].main,
          description: weatherData.weather[0].description,
          temperature: `${weatherData.main.temp}°C`,
          feelsLike: `${weatherData.main.feels_like}°C`,
          humidity: `${weatherData.main.humidity}%`,
          pressure: `${weatherData.main.pressure} hPa`,
          windSpeed: `${weatherData.wind.speed} m/s`,
          cloudiness: `${weatherData.clouds.all}%`,
          visibility: `${(weatherData.visibility / 1000).toFixed(1)} km`
        },
        sun: {
          sunrise: new Date(weatherData.sys.sunrise * 1000).toLocaleTimeString('en-IN'),
          sunset: new Date(weatherData.sys.sunset * 1000).toLocaleTimeString('en-IN')
        },
        timestamp: new Date(weatherData.dt * 1000).toLocaleString('en-IN'),
        farmingAdvice: getFarmingAdvice(weatherData)
      }
    });
  } catch (error) {
    if (error.response && error.response.status === 404) {
      return res.status(404).json({
        success: false,
        message: 'Location not found'
      });
    }

    res.status(500).json({
      success: false,
      message: 'Error fetching weather data',
      error: error.message
    });
  }
};

// @desc    Get weather forecast (5 days)
// @route   GET /api/utils/weather/forecast
// @access  Public
exports.getWeatherForecast = async (req, res) => {
  try {
    const { location, pincode } = req.query;

    if (!location && !pincode) {
      return res.status(400).json({
        success: false,
        message: 'Please provide location or pincode'
      });
    }

    const query = pincode ? `${pincode},IN` : location;
    const apiUrl = `https://api.openweathermap.org/data/2.5/forecast?q=${query}&appid=${config.openWeatherApiKey}&units=metric`;

    const response = await axios.get(apiUrl);
    const forecastData = response.data;

    // Process forecast data (group by day)
    const dailyForecasts = {};
    
    forecastData.list.forEach(item => {
      const date = new Date(item.dt * 1000).toLocaleDateString('en-IN');
      
      if (!dailyForecasts[date]) {
        dailyForecasts[date] = {
          date,
          temperatures: [],
          conditions: [],
          rainfall: 0,
          humidity: []
        };
      }
      
      dailyForecasts[date].temperatures.push(item.main.temp);
      dailyForecasts[date].conditions.push(item.weather[0].main);
      dailyForecasts[date].humidity.push(item.main.humidity);
      
      if (item.rain && item.rain['3h']) {
        dailyForecasts[date].rainfall += item.rain['3h'];
      }
    });

    // Calculate daily averages
    const forecast = Object.values(dailyForecasts).map(day => ({
      date: day.date,
      avgTemp: (day.temperatures.reduce((a, b) => a + b) / day.temperatures.length).toFixed(1),
      maxTemp: Math.max(...day.temperatures).toFixed(1),
      minTemp: Math.min(...day.temperatures).toFixed(1),
      dominantCondition: getMostFrequent(day.conditions),
      rainfall: day.rainfall.toFixed(1),
      avgHumidity: (day.humidity.reduce((a, b) => a + b) / day.humidity.length).toFixed(0)
    }));

    res.status(200).json({
      success: true,
      location: forecastData.city.name,
      data: forecast
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching weather forecast',
      error: error.message
    });
  }
};

// Helper function: Get farming advice based on weather
const getFarmingAdvice = (weatherData) => {
  const advice = [];
  const temp = weatherData.main.temp;
  const humidity = weatherData.main.humidity;
  const condition = weatherData.weather[0].main;

  if (temp > 35) {
    advice.push('High temperature alert! Ensure adequate irrigation.');
    advice.push('Consider spraying water on leaves during peak hours.');
  } else if (temp < 15) {
    advice.push('Low temperature alert! Protect sensitive crops from cold.');
  }

  if (humidity > 80) {
    advice.push('High humidity may increase fungal disease risk. Monitor crops closely.');
  } else if (humidity < 40) {
    advice.push('Low humidity. Increase irrigation frequency.');
  }

  if (condition === 'Rain') {
    advice.push('Rainfall expected. Postpone fertilizer/pesticide application.');
    advice.push('Ensure proper drainage to prevent waterlogging.');
  } else if (condition === 'Clear') {
    advice.push('Clear weather - Good for harvesting and field operations.');
  }

  if (advice.length === 0) {
    advice.push('Weather conditions are favorable for normal farm operations.');
  }

  return advice;
};

// Helper function: Get most frequent element
const getMostFrequent = (arr) => {
  return arr.sort((a, b) =>
    arr.filter(v => v === a).length - arr.filter(v => v === b).length
  ).pop();
};

// @desc    Get cultivation tips
// @route   GET /api/utils/cultivation-tips
// @access  Public
exports.getCultivationTips = async (req, res) => {
  try {
    const { crop, season } = req.query;

    const tips = {
      'Rice': [
        'Prepare land well with 2-3 ploughing and leveling',
        'Use quality seeds from certified sources',
        'Maintain 2-3 inches of water during tillering stage',
        'Apply nitrogen in 3 split doses',
        'Watch for stem borer and leaf folder pests',
        'Harvest when 80% of grains turn golden yellow'
      ],
      'Cotton': [
        'Choose BT cotton varieties for better pest resistance',
        'Sow at 3-4 cm depth with proper spacing',
        'Apply gypsum if soil has black cotton soil',
        'Monitor for pink bollworm and whitefly',
        'Ensure adequate drainage during monsoon',
        'Pick cotton when bolls are fully opened'
      ],
      'Sugarcane': [
        'Select disease-free, healthy seed cane',
        'Plant in furrows with 2-3 bud setts',
        'Trash mulching helps retain moisture',
        'Earthing up at 120 days is crucial',
        'Drip irrigation saves 40% water',
        'Harvest at 12-14 months for optimal sugar content'
      ],
      'Default': [
        'Always test your soil before planting',
        'Use certified seeds for better yield',
        'Follow crop rotation to maintain soil health',
        'Integrated pest management reduces chemical use',
        'Proper drainage prevents waterlogging',
        'Timely harvesting ensures quality produce'
      ]
    };

    const cropTips = tips[crop] || tips['Default'];

    res.status(200).json({
      success: true,
      crop: crop || 'General',
      season: season || 'All seasons',
      tips: cropTips
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching cultivation tips',
      error: error.message
    });
  }
};
