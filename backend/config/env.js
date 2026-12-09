import dotenv from 'dotenv';

dotenv.config();

export const config = {
  // Server
  port: process.env.PORT || 5000,
  nodeEnv: process.env.NODE_ENV || 'development',

  // MongoDB
  mongoUri: process.env.MONGO_URI || 'mongodb://localhost:27017/marketpulse',

  // JWT
  jwtSecret: process.env.JWT_SECRET || 'marketpulse-super-secret-key-change-in-production',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  jwtRefreshSecret: process.env.JWT_REFRESH_SECRET || 'marketpulse-refresh-secret-change-in-production',
  jwtRefreshExpiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '30d',

  // CORS
  corsOrigin: process.env.CORS_ORIGIN || 'http://localhost:5173',

  // Socket.IO
  socketCorsOrigin: process.env.SOCKET_CORS_ORIGIN || 'http://localhost:5173',

  // Demo ERP Site
  demoErpUrl: process.env.DEMO_ERP_URL || 'http://localhost:3001',

  // Intent Scoring Weights
  intentWeights: {
    pageView: parseFloat(process.env.INTENT_WEIGHT_PAGE_VIEW) || 1,
    timeOnPage: parseFloat(process.env.INTENT_WEIGHT_TIME_ON_PAGE) || 0.1,
    download: parseFloat(process.env.INTENT_WEIGHT_DOWNLOAD) || 10,
    formSubmit: parseFloat(process.env.INTENT_WEIGHT_FORM_SUBMIT) || 25,
    repeatVisit: parseFloat(process.env.INTENT_WEIGHT_REPEAT_VISIT) || 5,
    pricingPageView: parseFloat(process.env.INTENT_WEIGHT_PRICING_PAGE) || 15,
    demoRequest: parseFloat(process.env.INTENT_WEIGHT_DEMO_REQUEST) || 50,
  },

  // Intent Score Thresholds
  intentThresholds: {
    low: parseInt(process.env.INTENT_THRESHOLD_LOW) || 30,
    medium: parseInt(process.env.INTENT_THRESHOLD_MEDIUM) || 60,
    high: parseInt(process.env.INTENT_THRESHOLD_HIGH) || 85,
  },

  // Pagination
  defaultPageSize: parseInt(process.env.DEFAULT_PAGE_SIZE) || 20,
  maxPageSize: parseInt(process.env.MAX_PAGE_SIZE) || 100,
};

export default config;