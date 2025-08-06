import { Request, Response, NextFunction } from 'express';
import { loggingConfig, shouldLog } from '../config/logging.js';

export interface LogLevel {
  ERROR: 'error';
  WARN: 'warn';
  INFO: 'info';
  DEBUG: 'debug';
}

export const LOG_LEVELS: LogLevel = {
  ERROR: 'error',
  WARN: 'warn',
  INFO: 'info',
  DEBUG: 'debug',
};

class Logger {
  private isDevelopment = process.env.NODE_ENV !== 'production';

  private formatMessage(level: string, message: string, meta?: any): string {
    const timestamp = new Date().toISOString();
    const metaStr = meta ? ` ${JSON.stringify(meta)}` : '';
    return `[${timestamp}] ${level.toUpperCase()}: ${message}${metaStr}`;
  }

  private log(level: string, message: string, meta?: any): void {
    if (!shouldLog(level)) return;
    
    const formattedMessage = this.formatMessage(level, message, meta);
    
    switch (level) {
      case LOG_LEVELS.ERROR:
        console.error(formattedMessage);
        break;
      case LOG_LEVELS.WARN:
        console.warn(formattedMessage);
        break;
      case LOG_LEVELS.INFO:
        console.info(formattedMessage);
        break;
      case LOG_LEVELS.DEBUG:
        console.debug(formattedMessage);
        break;
      default:
        console.log(formattedMessage);
    }
  }

  error(message: string, meta?: any): void {
    this.log(LOG_LEVELS.ERROR, message, meta);
  }

  warn(message: string, meta?: any): void {
    this.log(LOG_LEVELS.WARN, message, meta);
  }

  info(message: string, meta?: any): void {
    this.log(LOG_LEVELS.INFO, message, meta);
  }

  debug(message: string, meta?: any): void {
    this.log(LOG_LEVELS.DEBUG, message, meta);
  }
}

export const logger = new Logger();

// Request logging middleware
export const requestLogger = (req: Request, res: Response, next: NextFunction): void => {
  if (!loggingConfig.enableRequestLogging) {
    next();
    return;
  }

  const start = Date.now();
  const { method, url, ip } = req;
  const userAgent = req.get('User-Agent') || 'Unknown';

  // Log incoming request
  logger.info(`${method} ${url}`, {
    ip,
    userAgent: userAgent.substring(0, 100), // Truncate long user agents
    body: loggingConfig.logRequestBody && method !== 'GET' ? 
      JSON.stringify(req.body).substring(0, loggingConfig.maxBodyLength) : undefined,
    query: Object.keys(req.query).length > 0 ? req.query : undefined,
  });

  // Override res.json to log response
  const originalJson = res.json;
  res.json = function(body: any) {
    const duration = Date.now() - start;
    const { statusCode } = res;
    
    // Log response
    const logLevel = statusCode >= 400 ? 'error' : 'info';
    const isSlowRequest = duration > loggingConfig.slowRequestThreshold;
    
    if (isSlowRequest) {
      logger.warn(`SLOW REQUEST: ${method} ${url} - ${statusCode}`, {
        duration: `${duration}ms`,
        statusCode,
        threshold: `${loggingConfig.slowRequestThreshold}ms`,
      });
    }

    logger[logLevel as keyof Logger](`${method} ${url} - ${statusCode}`, {
      duration: `${duration}ms`,
      statusCode,
      success: statusCode < 400,
      responseSize: JSON.stringify(body).length,
      slow: isSlowRequest,
    });

    // Log errors with more detail
    if (statusCode >= 400) {
      logger.error(`HTTP ${statusCode} - ${method} ${url}`, {
        statusCode,
        duration: `${duration}ms`,
        error: body.error || body.message,
        stack: loggingConfig.includeStackTrace ? body.stack : undefined,
      });
    }

    return originalJson.call(this, body);
  };

  next();
};

// Error logging middleware
export const errorLogger = (err: Error, req: Request, res: Response, next: NextFunction): void => {
  const { method, url, ip } = req;
  
  logger.error(`Unhandled error in ${method} ${url}`, {
    error: err.message,
    stack: err.stack,
    ip,
    body: req.body,
    query: req.query,
    params: req.params,
  });

  next(err);
};

// Database operation logger
export const dbLogger = {
  query: (operation: string, collection: string, query?: any, duration?: number) => {
    logger.debug(`DB ${operation} on ${collection}`, {
      operation,
      collection,
      query: query ? JSON.stringify(query).substring(0, 200) : undefined,
      duration: duration ? `${duration}ms` : undefined,
    });
  },

  error: (operation: string, collection: string, error: Error, query?: any) => {
    logger.error(`DB ${operation} failed on ${collection}`, {
      operation,
      collection,
      error: error.message,
      query: query ? JSON.stringify(query).substring(0, 200) : undefined,
    });
  },
};

// Service operation logger
export const serviceLogger = {
  start: (service: string, operation: string, params?: any) => {
    logger.info(`${service} - ${operation} started`, {
      service,
      operation,
      params: params ? JSON.stringify(params).substring(0, 200) : undefined,
    });
  },

  success: (service: string, operation: string, duration?: number, result?: any) => {
    logger.info(`${service} - ${operation} completed`, {
      service,
      operation,
      duration: duration ? `${duration}ms` : undefined,
      resultSize: result ? JSON.stringify(result).length : undefined,
    });
  },

  error: (service: string, operation: string, error: Error, params?: any) => {
    logger.error(`${service} - ${operation} failed`, {
      service,
      operation,
      error: error.message,
      stack: error.stack,
      params: params ? JSON.stringify(params).substring(0, 200) : undefined,
    });
  },
};

// API endpoint logger
export const apiLogger = {
  request: (endpoint: string, method: string, userId?: string, params?: any) => {
    logger.info(`API ${method} ${endpoint}`, {
      endpoint,
      method,
      userId,
      params: params ? JSON.stringify(params).substring(0, 200) : undefined,
    });
  },

  response: (endpoint: string, method: string, statusCode: number, duration: number, userId?: string) => {
    logger.info(`API ${method} ${endpoint} - ${statusCode}`, {
      endpoint,
      method,
      statusCode,
      duration: `${duration}ms`,
      userId,
      success: statusCode < 400,
    });
  },

  error: (endpoint: string, method: string, error: Error, userId?: string, params?: any) => {
    logger.error(`API ${method} ${endpoint} failed`, {
      endpoint,
      method,
      error: error.message,
      stack: error.stack,
      userId,
      params: params ? JSON.stringify(params).substring(0, 200) : undefined,
    });
  },
};

export default logger;