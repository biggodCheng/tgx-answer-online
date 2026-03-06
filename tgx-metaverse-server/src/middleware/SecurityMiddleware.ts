/**
 * Security Middleware
 * Provides rate limiting, input validation, and security headers
 */

import rateLimit from 'express-rate-limit';
import helmet from 'helmet';
import { Request, Response, NextFunction } from 'express';
import { logger } from '../monitoring/logger';
import { metrics } from '../monitoring/metrics';

// Rate limiting configuration
export const createRateLimiter = (windowMs: number = 60000, max: number = 100) => {
    return rateLimit({
        windowMs,
        max,
        message: {
            error: 'Too many requests from this IP, please try again later.',
        },
        handler: (req: Request, res: Response) => {
            metrics.incrementError('rate_limit', 'low');
            logger.warn('Rate limit exceeded', {
                ip: req.ip,
                path: req.path,
                method: req.method,
            });

            res.status(429).json({
                error: 'Too many requests',
                retryAfter: Math.ceil(windowMs / 1000),
            });
        },
    });
};

// Specific rate limiters for different endpoints
export const authRateLimiter = createRateLimiter(900000, 5); // 15 minutes, 5 requests
export const apiRateLimiter = createRateLimiter(60000, 100); // 1 minute, 100 requests
export const matchRateLimiter = createRateLimiter(30000, 10); // 30 seconds, 10 requests

// Input validation middleware
export const validateInput = (schema: any) => {
    return (req: Request, res: Response, next: NextFunction) => {
        try {
            const { error, value } = schema.validate(req.body);

            if (error) {
                metrics.incrementError('validation', 'low');
                logger.warn('Input validation failed', {
                    error: error.details[0].message,
                    path: req.path,
                    body: req.body,
                });

                return res.status(400).json({
                    error: 'Validation failed',
                    details: error.details.map((d: any) => d.message),
                });
            }

            // Replace request body with sanitized value
            req.body = value;
            next();
        } catch (err) {
            metrics.incrementError('validation', 'medium');
            logger.error('Validation error', {
                error: err instanceof Error ? err.message : String(err),
            });

            return res.status(500).json({ error: 'Internal server error' });
        }
    };
};

// Sanitize user input to prevent XSS
export const sanitizeInput = (req: Request, res: Response, next: NextFunction) => {
    const sanitize = (obj: any): any => {
        if (typeof obj === 'string') {
            // Remove potentially dangerous characters
            return obj
                .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
                .replace(/javascript:/gi, '')
                .replace(/on\w+\s*=/gi, '');
        }

        if (Array.isArray(obj)) {
            return obj.map(sanitize);
        }

        if (obj && typeof obj === 'object') {
            const sanitized: any = {};
            for (const key in obj) {
                if (obj.hasOwnProperty(key)) {
                    sanitized[key] = sanitize(obj[key]);
                }
            }
            return sanitized;
        }

        return obj;
    };

    if (req.body) {
        req.body = sanitize(req.body);
    }

    if (req.query) {
        req.query = sanitize(req.query);
    }

    if (req.params) {
        req.params = sanitize(req.params);
    }

    next();
};

// SQL injection prevention
export const preventSQLInjection = (req: Request, res: Response, next: NextFunction) => {
    const sqlKeywords = [
        'SELECT', 'INSERT', 'UPDATE', 'DELETE', 'DROP', 'UNION',
        'EXEC', 'EXECUTE', 'SCRIPT', 'JAVASCRIPT', 'OR 1=1'
    ];

    const checkForInjection = (obj: any): boolean => {
        if (typeof obj === 'string') {
            const upper = obj.toUpperCase();
            return sqlKeywords.some(keyword => upper.includes(keyword));
        }

        if (Array.isArray(obj)) {
            return obj.some(checkForInjection);
        }

        if (obj && typeof obj === 'object') {
            return Object.values(obj).some(checkForInjection);
        }

        return false;
    };

    if (checkForInjection(req.body) || checkForInjection(req.query) || checkForInjection(req.params)) {
        metrics.incrementError('sql_injection_attempt', 'high');
        logger.warn('SQL injection attempt detected', {
            ip: req.ip,
            path: req.path,
            body: req.body,
            query: req.query,
        });

        return res.status(400).json({ error: 'Invalid input detected' });
    }

    next();
};

// Security headers middleware
export const securityHeaders = helmet({
    contentSecurityPolicy: {
        directives: {
            defaultSrc: ["'self'"],
            styleSrc: ["'self'", "'unsafe-inline'"],
            scriptSrc: ["'self'"],
            imgSrc: ["'self'", 'data:', 'https:'],
            connectSrc: ["'self'", 'https:'],
            fontSrc: ["'self'"],
            objectSrc: ["'none'"],
            mediaSrc: ["'self'"],
            frameSrc: ["'none'"],
        },
    },
    hsts: {
        maxAge: 31536000,
        includeSubDomains: true,
        preload: true,
    },
    noSniff: true,
    xframe: true,
    xssFilter: true,
});

// Authentication validation
export const validateAuth = (req: Request, res: Response, next: NextFunction) => {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        metrics.incrementError('auth_missing', 'low');
        return res.status(401).json({ error: 'Authentication required' });
    }

    const token = authHeader.substring(7);

    if (!token || token.length < 10) {
        metrics.incrementError('auth_invalid', 'medium');
        logger.warn('Invalid authentication token', {
            ip: req.ip,
            path: req.path,
            tokenLength: token?.length,
        });

        return res.status(401).json({ error: 'Invalid authentication token' });
    }

    // Attach token to request for further validation
    (req as any).token = token;
    next();
};

// Request logging middleware
export const logRequest = (req: Request, res: Response, next: NextFunction) => {
    const startTime = Date.now();

    // Log request
    logger.info('Incoming request', {
        method: req.method,
        path: req.path,
        ip: req.ip,
        userAgent: req.get('user-agent'),
    });

    // Log response
    res.on('finish', () => {
        const duration = Date.now() - startTime;
        metrics.recordHttpRequest(req.method, req.path, res.statusCode, duration);

        logger.info('Request completed', {
            method: req.method,
            path: req.path,
            statusCode: res.statusCode,
            duration,
        });
    });

    next();
};

// CORS configuration
export const corsHeaders = (req: Request, res: Response, next: NextFunction) => {
    const allowedOrigins = (process.env.ALLOWED_ORIGINS || '').split(',');

    const origin = req.headers.origin;
    if (origin && allowedOrigins.includes(origin)) {
        res.setHeader('Access-Control-Allow-Origin', origin);
    }

    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    res.setHeader('Access-Control-Max-Age', '86400');

    if (req.method === 'OPTIONS') {
        return res.status(204).end();
    }

    next();
};

// Body size limit
export const limitBodySize = (maxSize: string = '10mb') => {
    return (req: Request, res: Response, next: NextFunction) => {
        const contentLength = parseInt(req.headers['content-length'] || '0');
        const maxBytes = parseInt(maxSize) * 1024 * 1024;

        if (contentLength > maxBytes) {
            metrics.incrementError('payload_too_large', 'low');
            return res.status(413).json({ error: 'Payload too large' });
        }

        next();
    };
};

export default {
    createRateLimiter,
    authRateLimiter,
    apiRateLimiter,
    matchRateLimiter,
    validateInput,
    sanitizeInput,
    preventSQLInjection,
    securityHeaders,
    validateAuth,
    logRequest,
    corsHeaders,
    limitBodySize,
};
