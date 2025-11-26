// API Base URL from environment variable
export const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

// Crop Types for Marketplace
export const CROP_TYPES = [
  'Paddy Straw',
  'Husk',
  'Sugarcane Bagasse',
  'Cotton Stalks',
  'Other'
];

// Post Categories for Community
export const POST_CATEGORIES = [
  'Question',
  'Tip',
  'Success Story',
  'Market Update',
  'General'
];

// User Roles
export const USER_ROLES = {
  FARMER: 'farmer',
  BUYER: 'buyer',
  ADMIN: 'admin'
};

// Pool Status
export const POOL_STATUS = {
  OPEN: 'Open',
  FULL: 'Full',
  COMPLETED: 'Completed',
  CANCELLED: 'Cancelled'
};

// Listing Status
export const LISTING_STATUS = {
  AVAILABLE: 'Available',
  RESERVED: 'Reserved',
  SOLD: 'Sold'
};

// Pagination
export const ITEMS_PER_PAGE = 20;

// File Upload Limits
export const MAX_IMAGE_SIZE = 5 * 1024 * 1024; // 5MB
export const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/jpg', 'image/png'];

// Date Formats
export const DATE_FORMAT = 'DD/MM/YYYY';
export const TIME_FORMAT = 'HH:mm';

// Tamil Districts (Common in your region)
export const TAMIL_NADU_DISTRICTS = [
  'Chennai',
  'Coimbatore',
  'Madurai',
  'Tiruchirappalli',
  'Salem',
  'Tirunelveli',
  'Tiruppur',
  'Vellore',
  'Erode',
  'Thoothukkudi',
  'Dindigul',
  'Thanjavur',
  'Kancheepuram',
  'Namakkal',
  'Cuddalore'
];

// MSP Grades
export const MSP_GRADES = {
  GRADE_A: 'Grade A',
  COMMON: 'Common',
  BELOW_STANDARD: 'Below Standard'
};

// Weather Conditions Icons
export const WEATHER_ICONS = {
  Clear: '☀️',
  Clouds: '☁️',
  Rain: '🌧️',
  Drizzle: '🌦️',
  Thunderstorm: '⛈️',
  Snow: '❄️',
  Mist: '🌫️',
  Smoke: '💨',
  Haze: '🌫️',
  Dust: '💨',
  Fog: '🌫️'
};