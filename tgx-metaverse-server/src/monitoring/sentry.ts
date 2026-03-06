/**
 * Sentry Error Tracking Configuration
 * Provides error context, breadcrumb logging, and release tracking
 */

import * as Sentry from '@sentry/node';
import { Integrations } from '@sentry/tracing';
import { Request } from 'express';

// Initialize Sentry with configuration
export function initSentry() {
    if (!process.env.SENTRY_DSN) {
        console.warn('Sentry DSN not configured, error tracking disabled');
        return;
    }

    Sentry.init({
        dsn: process.env.SENTRY_DSN,
        environment: process.env.NODE_ENV || 'development',
        release: process.env.GIT_SHA || 'development',
        tracesSampleRate: process.env.NODE_ENV === 'production' ? 0.1 : 1.0,
        integrations: [
            new Integrations.Http({ tracing: true }),
            new Integrations.Express({}),
            new Sentry.Integrations.OnUncaughtException(),
            new Sentry.Integrations.OnUnhandledRejection(),
        ],
        beforeSend(event, hint) {
            // Filter out sensitive data
            if (event.request) {
                // Remove sensitive headers
                if (event.request.headers) {
                    delete event.request.headers['authorization'];
                    delete event.request.headers['cookie'];
                    delete event.request.headers['x-api-key'];
                }
            }

            // Filter out specific error types
            if (event.exception) {
                const error = hint.originalException;
                if (error instanceof Error) {
                    // Ignore validation errors
                    if (error.message.includes('Validation error')) {
                        return null;
                    }
                }
            }

            return event;
        },
        beforeBreadcrumb(breadcrumb) {
            // Filter out sensitive breadcrumbs
            if (breadcrumb.category === 'http') {
                // Remove query parameters from URLs
                if (breadcrumb.data?.url) {
                    breadcrumb.data.url = breadcrumb.data.url.split('?')[0];
                }
            }
            return breadcrumb;
        },
    });

    console.log('Sentry initialized successfully');
}

// Set user context for error tracking
export function setSentryUser(user: {
    id: string;
    username?: string;
    email?: string;
    [key: string]: any;
}) {
    Sentry.setUser(user);
}

// Clear user context (e.g., on logout)
export function clearSentryUser() {
    Sentry.configureScope((scope) => scope.setUser(null));
}

// Add breadcrumb for user actions
export function addBreadcrumb(category: string, message: string, data?: Record<string, any>) {
    Sentry.addBreadcrumb({
        category,
        message,
        level: 'info',
        data,
    });
}

// Capture exception with context
export function captureException(error: Error, context?: {
    tags?: Record<string, string>;
    extra?: Record<string, any>;
    level?: Sentry.SeverityLevel;
}) {
    Sentry.withScope((scope) => {
        if (context?.tags) {
            Object.entries(context.tags).forEach(([key, value]) => {
                scope.setTag(key, value);
            });
        }
        if (context?.extra) {
            Object.entries(context.extra).forEach(([key, value]) => {
                scope.setExtra(key, value);
            });
        }
        if (context?.level) {
            scope.setLevel(context.level);
        }
        Sentry.captureException(error);
    });
}

// Capture message with context
export function captureMessage(message: string, level: Sentry.SeverityLevel = 'info', context?: Record<string, any>) {
    Sentry.withScope((scope) => {
        if (context) {
            Object.entries(context).forEach(([key, value]) => {
                scope.setExtra(key, value);
            });
        }
        Sentry.captureMessage(message, level);
    });
}

// Extract request information for error context
export function extractRequestInfo(req: Request) {
    return {
        method: req.method,
        url: req.path,
        ip: req.ip,
        userAgent: req.get('user-agent'),
        referer: req.get('referer'),
    };
}

// Performance monitoring
export function startTransaction(name: string, op: string) {
    return Sentry.startTransaction({ name, op });
}

// Health check for Sentry connection
export async function checkSentryHealth(): Promise<boolean> {
    try {
        // Attempt to capture a test event
        const eventId = Sentry.captureMessage('Sentry health check', 'info');
        return !!eventId;
    } catch (error) {
        console.error('Sentry health check failed:', error);
        return false;
    }
}

export default {
    initSentry,
    setSentryUser,
    clearSentryUser,
    addBreadcrumb,
    captureException,
    captureMessage,
    extractRequestInfo,
    startTransaction,
    checkSentryHealth,
};
