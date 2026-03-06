import mysql from 'mysql2/promise';
import { mysqlConfig } from '../config/database';

let pool: mysql.Pool | null = null;

export async function initDatabase(): Promise<void> {
    try {
        // Create connection pool
        pool = mysql.createPool({
            host: mysqlConfig.host,
            port: mysqlConfig.port,
            user: mysqlConfig.user,
            password: mysqlConfig.password,
            database: mysqlConfig.database,
            waitForConnections: true,
            connectionLimit: 10,
            queueLimit: 0,
            enableKeepAlive: true,
            keepAliveInitialDelay: 0
        });

        // Test connection
        const connection = await pool.getConnection();
        console.log('Database connected successfully');
        connection.release();
    } catch (error) {
        console.error('Database connection failed:', error);
        throw error;
    }
}

export function getPool(): mysql.Pool {
    if (!pool) {
        throw new Error('Database not initialized. Call initDatabase() first.');
    }
    return pool;
}

export async function closeDatabase(): Promise<void> {
    if (pool) {
        await pool.end();
        pool = null;
        console.log('Database connection closed');
    }
}

export async function query<T = any>(sql: string, params?: any[]): Promise<T[]> {
    const pool = getPool();
    const [rows] = await pool.execute(sql, params);
    return rows as T[];
}

export async function queryOne<T = any>(sql: string, params?: any[]): Promise<T | null> {
    const rows = await query<T>(sql, params);
    return rows.length > 0 ? rows[0] : null;
}
