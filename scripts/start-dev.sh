#!/bin/bash

# Quiz PK Game - Development Startup Script

echo "🎮 Starting Quiz PK Game - Development Environment"
echo "================================================"

# Check if .env exists
if [ ! -f .env ]; then
    echo "⚠️  .env file not found. Creating from .env.example..."
    cp .env.example .env
    echo "✅ Created .env file. Please update it with your configuration."
fi

# Start Docker containers
echo "🐳 Starting Docker containers..."
docker-compose up -d

# Wait for MySQL to be ready
echo "⏳ Waiting for MySQL to be ready..."
until docker exec quiz-pk-mysql mysqladmin ping -h localhost --silent; do
    echo "Waiting for MySQL..."
    sleep 2
done

echo "✅ MySQL is ready!"

# Install dependencies if needed
if [ ! -d "tgx-metaverse-server/node_modules" ]; then
    echo "📦 Installing server dependencies..."
    cd tgx-metaverse-server
    npm install
    cd ..
fi

if [ ! -d "tgx-metaverse-client/node_modules" ]; then
    echo "📦 Installing client dependencies..."
    cd tgx-metaverse-client
    npm install
    cd ..
fi

# Build backend
echo "🔨 Building backend..."
cd tgx-metaverse-server
npm run build
cd ..

echo ""
echo "✅ Development environment is ready!"
echo ""
echo "Next steps:"
echo "1. Open Cocos Creator 3.8.0"
echo "2. Open project: tgx-metaverse-client"
echo "3. Start backend server: cd tgx-metaverse-server && npm run dev"
echo "4. Click Play in Cocos Creator"
echo ""
echo "🎯 Happy coding!"
