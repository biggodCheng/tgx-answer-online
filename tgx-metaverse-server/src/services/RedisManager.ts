import { createClient, RedisClientType } from 'redis';
import { PrefixLogger } from 'tsrpc';
import { BackConfig } from '../models/BackConfig';

/**
 * Redis manager for handling Redis connections
 */
export class RedisManager {
    private static instance: RedisManager;
    private client: RedisClientType;
    private isConnected: boolean = false;
    private reconnectTimer?: NodeJS.Timeout;

    private constructor(private logger: PrefixLogger) {
        this.client = createClient({
            socket: {
                host: BackConfig.redis.host,
                port: BackConfig.redis.port,
                reconnectStrategy: () => {
                    // Disable auto-reconnect, we'll handle it manually
                    return false;
                }
            },
            password: BackConfig.redis.password
        });

        this.setupErrorHandlers();
    }

    static getInstance(logger: PrefixLogger): RedisManager {
        if (!RedisManager.instance) {
            RedisManager.instance = new RedisManager(logger);
        }
        return RedisManager.instance;
    }

    private setupErrorHandlers(): void {
        this.client.on('error', (err) => {
            this.logger.error('[Redis Error]', err);
            this.isConnected = false;
            this.scheduleReconnect();
        });

        this.client.on('connect', () => {
            this.logger.log('[Redis] Connected');
            this.isConnected = true;
            if (this.reconnectTimer) {
                clearTimeout(this.reconnectTimer);
                this.reconnectTimer = undefined;
            }
        });

        this.client.on('disconnect', () => {
            this.logger.warn('[Redis] Disconnected');
            this.isConnected = false;
            this.scheduleReconnect();
        });
    }

    private scheduleReconnect(): void {
        if (this.reconnectTimer) return;

        this.reconnectTimer = setTimeout(async () => {
            this.logger.log('[Redis] Attempting to reconnect...');
            try {
                await this.connect();
            } catch (error) {
                this.logger.error('[Redis] Reconnection failed:', error);
            }
        }, 5000);
    }

    async connect(): Promise<void> {
        try {
            await this.client.connect();
            this.isConnected = true;

            // Test connection
            await this.client.ping();
            this.logger.log('[Redis] Connection verified');
        } catch (error) {
            this.logger.error('[Redis] Connection failed:', error);
            this.isConnected = false;
            throw error;
        }
    }

    async disconnect(): Promise<void> {
        if (this.reconnectTimer) {
            clearTimeout(this.reconnectTimer);
            this.reconnectTimer = undefined;
        }

        try {
            await this.client.quit();
            this.isConnected = false;
            this.logger.log('[Redis] Disconnected gracefully');
        } catch (error) {
            this.logger.error('[Redis] Disconnect error:', error);
        }
    }

    getClient(): RedisClientType {
        return this.client;
    }

    isReady(): boolean {
        return this.isConnected;
    }
}
