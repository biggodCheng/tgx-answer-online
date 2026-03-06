import { query } from './db';

export async function runMigrations(): Promise<void> {
    console.log('Running database migrations...');

    try {
        // Check if tables exist
        const tables = await query<any>(
            "SELECT TABLE_NAME FROM information_schema.TABLES WHERE TABLE_SCHEMA = DATABASE()"
        );

        const existingTables = new Set(tables.map((t: any) => t.TABLE_NAME));

        // Required tables
        const requiredTables = [
            'users', 'inventory', 'equipment', 'matches', 'teams',
            'team_members', 'friendships', 'friend_messages',
            'rank_history', 'mistake_questions'
        ];

        const missingTables = requiredTables.filter(table => !existingTables.has(table));

        if (missingTables.length === 0) {
            console.log('All tables already exist, skipping migrations.');
            return;
        }

        console.log(`Creating missing tables: ${missingTables.join(', ')}`);

        // Run schema.sql if tables are missing
        const fs = require('fs');
        const path = require('path');
        const schemaPath = path.join(__dirname, 'schema.sql');

        if (fs.existsSync(schemaPath)) {
            const schema = fs.readFileSync(schemaPath, 'utf8');
            const statements = schema.split(';').filter(s => s.trim());

            for (const statement of statements) {
                if (statement.trim()) {
                    await query(statement);
                }
            }

            console.log('Database migrations completed successfully!');
        } else {
            console.error('Schema file not found:', schemaPath);
        }
    } catch (error) {
        console.error('Migration failed:', error);
        throw error;
    }
}
