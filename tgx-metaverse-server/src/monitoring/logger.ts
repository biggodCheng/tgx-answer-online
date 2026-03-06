/**
 * Winston Logger Configuration
 * Provides structured logging with multiple transports and log levels
 */

import winston from 'winston';
import path from 'path';
import fs from 'fs';

// Ensure logs directory exists
const logsDir = path.join(process.cwd(), 'logs');
if (!fs.existsSync(logsDir)) {
    fs.mkdirSync(logsDir, { recursive: true });
}

// Custom format for console output with colors
const consoleFormat = winston.format.combine(
    winston.format.colorize(),
    winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
    winston.format.printf(({ timestamp, level, message, ...meta }) => {
        let metaStr = '';
        if (Object.keys(meta).length > 0) {
            metaStr = '\n' + JSON.stringify(meta, null, 2);
        }
        return `${timestamp} [${level}]: ${message}${metaStr}`;
    })
);

// Custom format for file output (JSON for structured logging)
const fileFormat = winston.format.combine(
    winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
    winston.format.errors({ stack: true }),
    winston.format.json()
);

// Define log levels
const levels = {
    error: 0,
    warn: 1,
    info: 2,
    http: 3,
    debug: 4,
};

// Create logger instance
export const logger = winston.createLogger({
    levels,
    level: process.env.LOG_LEVEL || 'info',
    format: fileFormat,
    defaultMeta: {
        service: 'tgx-quiz-pk',
        environment: process.env.NODE_ENV || 'development',
    },
    transports: [
        // Error log file - only errors and warnings
        new winston.transports.File({
            filename: path.join(logsDir, 'error.log'),
            level: 'error',
            maxsize: 10485760, // 10MB
            maxFiles: 5,
        }),
        // Combined log file - all logs
        new winston.transports.File({
            filename: path.join(logsDir, 'combined.log'),
            maxsize: 10485760, // 10MB
            maxFiles: 5,
        }),
        // Daily rotating log for production
        new winston.transports.File({
            filename: path.join(logsDir, 'application-%DATE%.log'),
            datePattern: 'YYYY-MM-DD',
            maxSize: '20m',
            maxFiles: '14d',
        }),
    ],
    // Handle exceptions and rejections
    exceptionHandlers: [
        new winston.transports.File({
            filename: path.join(logsDir, 'exceptions.log'),
        }),
    ],
    rejectionHandlers: [
        new winston.transports.File({
            filename: path.join(logsDir, 'rejections.log'),
        }),
    ],
});

// Add console transport in development
if (process.env.NODE_ENV !== 'production') {
    logger.add(
        new winston.transports.Console({
            format: consoleFormat,
        })
    );
}

// Create a child logger with request context
export function createRequestLogger(requestId: string, userId?: string) {
    return logger.child({
        requestId,
        userId,
    });
}

// Performance logging helper
export function logPerformance(operation: string, duration: number, metadata?: Record<string, any>) {
    logger.info('Performance metric', {
        operation,
        duration,
        unit: 'ms',
        ...metadata,
    });
}

// Error logging helper with context
export function logError(error: Error, context?: Record<string, any>) {
    logger.error('Error occurred', {
        message: error.message,
        stack: error.stack,
        ...context,
    });
}

// User action logging helper
export function logUserAction(userId: string, action: string, metadata?: Record<string, any>) {
    logger.info('User action', {
        userId,
        action,
        timestamp: new Date().toISOString(),
        ...metadata,
    });
}

// Business metrics logging
export function logBusinessMetric(metric: string, value: number, metadata?: Record<string, any>) {
    logger.info('Business metric', {
        metric,
        value,
        timestamp: new Date().toISOString(),
        ...metadata,
    });
}

export default logger;
