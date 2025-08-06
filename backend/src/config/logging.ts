export const loggingConfig = {
  // Log levels: 'error', 'warn', 'info', 'debug'
  level: process.env.LOG_LEVEL || (process.env.NODE_ENV === 'production' ? 'info' : 'debug'),
  
  // Enable/disable different types of logging
  enableRequestLogging: process.env.ENABLE_REQUEST_LOGGING !== 'false',
  enableDatabaseLogging: process.env.ENABLE_DB_LOGGING === 'true',
  enableServiceLogging: process.env.ENABLE_SERVICE_LOGGING !== 'false',
  enableApiLogging: process.env.ENABLE_API_LOGGING !== 'false',
  
  // Log formatting options
  includeTimestamp: true,
  includeLevel: true,
  includeMetadata: process.env.NODE_ENV !== 'production',
  
  // Performance logging
  logSlowRequests: true,
  slowRequestThreshold: parseInt(process.env.SLOW_REQUEST_THRESHOLD || '1000'), // ms
  
  // Error logging
  includeStackTrace: process.env.NODE_ENV !== 'production',
  logErrorDetails: true,
  
  // Request logging options
  logRequestBody: process.env.NODE_ENV !== 'production',
  logResponseBody: false, // Usually too verbose
  maxBodyLength: 500, // characters
  
  // Database logging options
  logQueries: process.env.NODE_ENV !== 'production',
  logSlowQueries: true,
  slowQueryThreshold: parseInt(process.env.SLOW_QUERY_THRESHOLD || '100'), // ms
};

export const getLogLevel = (): string => {
  return loggingConfig.level;
};

export const shouldLog = (level: string): boolean => {
  const levels = ['error', 'warn', 'info', 'debug'];
  const currentLevelIndex = levels.indexOf(loggingConfig.level);
  const requestedLevelIndex = levels.indexOf(level);
  
  return requestedLevelIndex <= currentLevelIndex;
};

export const isProductionLogging = (): boolean => {
  return process.env.NODE_ENV === 'production';
};

export const getLoggingStats = () => {
  return {
    level: loggingConfig.level,
    environment: process.env.NODE_ENV || 'development',
    requestLogging: loggingConfig.enableRequestLogging,
    databaseLogging: loggingConfig.enableDatabaseLogging,
    serviceLogging: loggingConfig.enableServiceLogging,
    apiLogging: loggingConfig.enableApiLogging,
    slowRequestThreshold: loggingConfig.slowRequestThreshold,
    slowQueryThreshold: loggingConfig.slowQueryThreshold,
  };
};