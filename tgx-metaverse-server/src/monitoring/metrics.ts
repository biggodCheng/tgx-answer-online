/**
 * Prometheus Metrics Configuration
 * Provides HTTP request duration, WebSocket connections, active matches, and business metrics
 */

import promClient from 'prom-client';
import { Register } from 'prom-client';

// Create a Registry to register the metrics
const register = new Register();

// Add default metrics (CPU, memory, etc.)
promClient.collectDefaultMetrics({
    register,
    prefix: 'tgx_quiz_pk_',
});

// HTTP request duration histogram
const httpRequestDuration = new promClient.Histogram({
    name: 'tgx_quiz_pk_http_request_duration_seconds',
    help: 'Duration of HTTP requests in seconds',
    labelNames: ['method', 'route', 'status_code'],
    buckets: [0.005, 0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1, 2.5, 5, 10],
});

// WebSocket connections gauge
const websocketConnections = new promClient.Gauge({
    name: 'tgx_quiz_pk_websocket_connections',
    help: 'Number of active WebSocket connections',
    labelNames: ['server_type'], // 'master' or 'world'
});

// Active matches gauge
const activeMatches = new promClient.Gauge({
    name: 'tgx_quiz_pk_active_matches',
    help: 'Number of active battle matches',
    labelNames: ['mode'], // '1v1', '2v2', etc.
});

// Database query duration histogram
const dbQueryDuration = new promClient.Histogram({
    name: 'tgx_quiz_pk_db_query_duration_seconds',
    help: 'Duration of database queries in seconds',
    labelNames: ['operation', 'table'],
    buckets: [0.001, 0.005, 0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1, 2.5],
});

// Error rate counter
const errorCounter = new promClient.Counter({
    name: 'tgx_quiz_pk_errors_total',
    help: 'Total number of errors',
    labelNames: ['type', 'severity'],
});

// Business metrics
const dailyActiveUsers = new promClient.Gauge({
    name: 'tgx_quiz_pk_daily_active_users',
    help: 'Number of daily active users',
});

const monthlyActiveUsers = new promClient.Gauge({
    name: 'tgx_quiz_pk_monthly_active_users',
    help: 'Number of monthly active users',
});

const matchesCompleted = new promClient.Counter({
    name: 'tgx_quiz_pk_matches_completed_total',
    help: 'Total number of matches completed',
    labelNames: ['mode', 'result'], // 'completed', 'abandoned'
});

const matchDuration = new promClient.Histogram({
    name: 'tgx_quiz_pk_match_duration_seconds',
    help: 'Duration of matches in seconds',
    labelNames: ['mode'],
    buckets: [30, 60, 90, 120, 180, 300, 600, 900, 1200, 1800],
});

const purchasesCompleted = new promClient.Counter({
    name: 'tgx_quiz_pk_purchases_completed_total',
    help: 'Total number of purchases completed',
    labelNames: ['item_type', 'currency'],
});

const revenueTotal = new promClient.Counter({
    name: 'tgx_quiz_pk_revenue_total',
    help: 'Total revenue in coins',
    labelNames: ['currency'],
});

// Helper functions to update metrics
export const metrics = {
    // HTTP metrics
    recordHttpRequest: (method: string, route: string, statusCode: number, duration: number) => {
        httpRequestDuration
            .labels(method, route, statusCode)
            .observe(duration / 1000); // Convert ms to seconds
    },

    // WebSocket metrics
    incrementWebsocketConnections: (serverType: 'master' | 'world') => {
        websocketConnections.labels(serverType).inc();
    },
    decrementWebsocketConnections: (serverType: 'master' | 'world') => {
        websocketConnections.labels(serverType).dec();
    },

    // Match metrics
    incrementActiveMatches: (mode: string) => {
        activeMatches.labels(mode).inc();
    },
    decrementActiveMatches: (mode: string) => {
        activeMatches.labels(mode).dec();
    },
    recordMatchCompletion: (mode: string, duration: number, result: 'completed' | 'abandoned') => {
        matchesCompleted.labels(mode, result).inc();
        matchDuration.labels(mode).observe(duration / 1000);
    },

    // Database metrics
    recordDbQuery: (operation: string, table: string, duration: number) => {
        dbQueryDuration.labels(operation, table).observe(duration / 1000);
    },

    // Error metrics
    incrementError: (type: string, severity: 'low' | 'medium' | 'high' | 'critical') => {
        errorCounter.labels(type, severity).inc();
    },

    // Business metrics
    setDailyActiveUsers: (count: number) => {
        dailyActiveUsers.set(count);
    },
    setMonthlyActiveUsers: (count: number) => {
        monthlyActiveUsers.set(count);
    },
    recordPurchase: (itemType: string, currency: string, amount: number) => {
        purchasesCompleted.labels(itemType, currency).inc();
        revenueTotal.labels(currency).inc(amount);
    },

    // Get metrics for Prometheus scraping
    getMetrics: async (): Promise<string> => {
        return await register.metrics();
    },

    // Get content type for metrics endpoint
    getContentType: (): string => {
        return register.contentType;
    },

    // Reset all metrics (useful for testing)
    resetMetrics: async () => {
        await register.resetMetrics();
    },
};

export default metrics;
