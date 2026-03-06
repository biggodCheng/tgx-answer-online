#!/bin/sh
set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

echo "${GREEN}Starting TGX Quiz PK Game Server...${NC}"

# Wait for database to be ready
if [ -n "$DB_HOST" ]; then
    echo "${YELLOW}Waiting for database...${NC}"
    while ! nc -z "$DB_HOST" "${DB_PORT:-3306}" 2>/dev/null; do
        sleep 1
    done
    echo "${GREEN}Database is ready!${NC}"
fi

# Wait for Redis to be ready
if [ -n "$REDIS_HOST" ]; then
    echo "${YELLOW}Waiting for Redis...${NC}"
    while ! nc -z "$REDIS_HOST" "${REDIS_PORT:-6379}" 2>/dev/null; do
        sleep 1
    done
    echo "${GREEN}Redis is ready!${NC}"
fi

# Run database migrations
if [ "$RUN_MIGRATIONS" = "true" ]; then
    echo "${YELLOW}Running database migrations...${NC}"
    npm run migrate || echo "${RED}Migration failed${NC}"
fi

# Start the application
echo "${GREEN}Starting server on port ${PORT:-3000}...${NC}"

# Choose start command based on environment
if [ "$NODE_ENV" = "production" ]; then
    exec node dist/MasterServerMain.js
else
    exec npm run dev
fi
