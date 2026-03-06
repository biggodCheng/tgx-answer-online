/**
 * Database Query Optimization Utilities
 * Provides connection pooling, query caching, and performance monitoring
 */

import { Pool, PoolOptions, createPool } from 'mysql2/promise';
import { metrics } from '../monitoring/metrics';
import { logger } from '../monitoring/logger';

interface QueryCacheEntry {
    result: any;
    timestamp: number;
    ttl: number;
}

export class QueryOptimizer {
    private pool: Pool;
    private queryCache: Map<string, QueryCacheEntry> = new Map();
    private readonly DEFAULT_CACHE_TTL = 60000; // 1 minute
    private readonly MAX_CACHE_SIZE = 1000;

    constructor(config: PoolOptions) {
        // Create connection pool with optimized settings
        this.pool = createPool({
            ...config,
            connectionLimit: config.connectionLimit || 100,
            queueLimit: config.queueLimit || 0,
            waitForConnections: true,
            enableKeepAlive: true,
            keepAliveInitialDelay: 0,
        });

        // Handle pool events
        this.pool.on('connection', (connection) => {
            logger.debug('New database connection established');
        });

        this.pool.on('error', (err) => {
            logger.error('Database pool error', { error: err.message });
            metrics.incrementError('database', 'high');
        });
    }

    /**
     * Execute query with performance tracking
     */
    async query(sql: string, params?: any[]): Promise<any> {
        const startTime = Date.now();
        const operation = this.getOperationType(sql);
        const table = this.extractTableName(sql);

        try {
            const [results] = await this.pool.execute(sql, params);
            const duration = Date.now() - startTime;

            // Record metrics
            metrics.recordDbQuery(operation, table, duration);

            // Log slow queries (> 100ms)
            if (duration > 100) {
                logger.warn('Slow query detected', {
                    sql: sql.substring(0, 100),
                    duration,
                    params,
                });
            }

            return results;
        } catch (error) {
            const duration = Date.now() - startTime;
            metrics.recordDbQuery(operation, table, duration);
            metrics.incrementError('database_query', 'medium');

            logger.error('Database query failed', {
                sql: sql.substring(0, 100),
                error: error instanceof Error ? error.message : String(error),
                duration,
            });

            throw error;
        }
    }

    /**
     * Execute query with caching
     */
    async cachedQuery(sql: string, params?: any[], ttl: number = this.DEFAULT_CACHE_TTL): Promise<any> {
        const cacheKey = this.generateCacheKey(sql, params);

        // Check cache
        const cached = this.queryCache.get(cacheKey);
        if (cached && Date.now() - cached.timestamp < cached.ttl) {
            logger.debug('Cache hit', { cacheKey });
            return cached.result;
        }

        // Execute query
        const result = await this.query(sql, params);

        // Store in cache
        this.queryCache.set(cacheKey, {
            result,
            timestamp: Date.now(),
            ttl,
        });

        // Clean up old cache entries if cache is too large
        if (this.queryCache.size > this.MAX_CACHE_SIZE) {
            this.cleanCache();
        }

        return result;
    }

    /**
     * Execute multiple queries in a transaction
     */
    async transaction(queries: Array<{ sql: string; params?: any[] }>): Promise<any[]> {
        const connection = await this.pool.getConnection();
        const results: any[] = [];

        try {
            await connection.beginTransaction();

            for (const { sql, params } of queries) {
                const [result] = await connection.execute(sql, params);
                results.push(result);
            }

            await connection.commit();
            return results;
        } catch (error) {
            await connection.rollback();
            metrics.incrementError('database_transaction', 'high');

            logger.error('Transaction failed, rolled back', {
                error: error instanceof Error ? error.message : String(error),
            });

            throw error;
        } finally {
            connection.release();
        }
    }

    /**
     * Invalidate cache entries matching a pattern
     */
    invalidateCache(pattern: string): void {
        const keysToDelete: string[] = [];

        this.queryCache.forEach((entry, key) => {
            if (key.includes(pattern)) {
                keysToDelete.push(key);
            }
        });

        keysToDelete.forEach(key => this.queryCache.delete(key));
        logger.debug('Cache invalidated', { pattern, count: keysToDelete.length });
    }

    /**
     * Clear entire cache
     */
    clearCache(): void {
        const size = this.queryCache.size;
        this.queryCache.clear();
        logger.info('Cache cleared', { size });
    }

    /**
     * Get pool statistics
     */
    getPoolStats() {
        return {
            totalConnections: this.pool.pool.connectionLimit,
            activeConnections: this.pool.pool.activeConnections?.length || 0,
            idleConnections: this.pool.pool.freeConnections?.length || 0,
            queueLength: this.pool.pool.queue.length || 0,
        };
    }

    /**
     * Clean up old cache entries
     */
    private cleanCache(): void {
        const now = Date.now();
        const entriesToDelete: string[] = [];

        this.queryCache.forEach((entry, key) => {
            if (now - entry.timestamp > entry.ttl) {
                entriesToDelete.push(key);
            }
        });

        entriesToDelete.forEach(key => this.queryCache.delete(key));
        logger.debug('Cache cleaned up', { removed: entriesToDelete.length });
    }

    /**
     * Generate cache key from query and parameters
     */
    private generateCacheKey(sql: string, params?: any[]): string {
        const normalized = sql.trim().replace(/\s+/g, ' ');
        const paramsStr = params ? JSON.stringify(params) : '';
        return `${normalized}:${paramsStr}`;
    }

    /**
     * Extract operation type from SQL query
     */
    private getOperationType(sql: string): string {
        const trimmed = sql.trim().toUpperCase();
        if (trimmed.startsWith('SELECT')) return 'select';
        if (trimmed.startsWith('INSERT')) return 'insert';
        if (trimmed.startsWith('UPDATE')) return 'update';
        if (trimmed.startsWith('DELETE')) return 'delete';
        return 'other';
    }

    /**
     * Extract table name from SQL query
     */
    private extractTableName(sql: string): string {
        const match = sql.match(/(?:FROM|INTO|UPDATE|JOIN)\s+([^\s,]+)/i);
        return match ? match[1] : 'unknown';
    }

    /**
     * Close all connections in the pool
     */
    async close(): Promise<void> {
        await this.pool.end();
        logger.info('Database connection pool closed');
    }
}

// Create singleton instance
let queryOptimizerInstance: QueryOptimizer | null = null;

export function initQueryOptimizer(config: PoolOptions): QueryOptimizer {
    if (!queryOptimizerInstance) {
        queryOptimizerInstance = new QueryOptimizer(config);
    }
    return queryOptimizerInstance;
}

export function getQueryOptimizer(): QueryOptimizer | null {
    return queryOptimizerInstance;
}
