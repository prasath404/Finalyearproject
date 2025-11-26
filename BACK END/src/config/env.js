require('dotenv').config();

module.exports = {
  port: process.env.PORT || 5000,
  host: process.env.HOST || '0.0.0.0', // Added host configuration
  nodeEnv: process.env.NODE_ENV || 'development',
  mongoUri: process.env.MONGODB_URI,
  jwtSecret: process.env.JWT_SECRET,
  jwtExpire: process.env.JWT_EXPIRE || '7d',
  openWeatherApiKey: process.env.OPENWEATHER_API_KEY,
  geminiApiKey: process.env.GEMINI_API_KEY,
  clientUrl: process.env.CLIENT_URL || '*' // Allow all origins in development
};
