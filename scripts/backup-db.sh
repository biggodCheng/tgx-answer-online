#!/bin/bash

# Quiz PK Game - Database Backup Script

echo "💾 Creating database backup..."
echo "============================="

# Load environment
if [ -f .env ]; then
    export $(cat .env | grep -v '^#' | xargs)
else
    echo "❌ .env file not found!"
    exit 1
fi

# Create backup directory
BACKUP_DIR="./backups"
mkdir -p $BACKUP_DIR

# Generate filename with timestamp
TIMESTAMP=$(date +"%Y%m%d_%H%M%S")
BACKUP_FILE="$BACKUP_DIR/quiz_pk_game_$TIMESTAMP.sql"

# Create backup
echo "📦 Backing up database: $MYSQL_DATABASE"
docker exec quiz-pk-mysql mysqldump -u $MYSQL_USER -p$MYSQL_PASSWORD $MYSQL_DATABASE > $BACKUP_FILE

if [ $? -eq 0 ]; then
    echo "✅ Backup created: $BACKUP_FILE"

    # Compress backup
    gzip $BACKUP_FILE
    echo "🗜️  Compressed: $BACKUP_FILE.gz"

    # List size
    SIZE=$(du -h "$BACKUP_FILE.gz" | cut -f1)
    echo "📊 Size: $SIZE"

    # Clean old backups (keep last 10)
    ls -t $BACKUP_DIR/*.sql.gz | tail -n +11 | xargs rm -f 2>/dev/null
    echo "🧹 Cleaned old backups (kept last 10)"
else
    echo "❌ Backup failed!"
    exit 1
fi

echo ""
echo "✅ Backup completed!"
