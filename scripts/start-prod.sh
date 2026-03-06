#!/bin/bash

# Quiz PK Game - Production Deployment Script

echo "🚀 Deploying Quiz PK Game - Production Environment"
echo "=================================================="

# Check if .env.production exists
if [ ! -f .env.production ]; then
    echo "❌ .env.production file not found. Please create it from .env.example"
    exit 1
fi

# Load production environment
export $(cat .env.production | grep -v '^#' | xargs)

# Build the project
echo "🔨 Building project..."
cd tgx-metaverse-server
npm run build

if [ $? -ne 0 ]; then
    echo "❌ Build failed!"
    exit 1
fi

# Stop existing PM2 processes
echo "🛑 Stopping existing PM2 processes..."
pm2 stop quiz-pk-backend 2>/dev/null || true
pm2 delete quiz-pk-backend 2>/dev/null || true

# Start with PM2
echo "▶️  Starting with PM2..."
pm2 start ecosystem.config.js --env production

# Save PM2 configuration
pm2 save

# Show status
pm2 status

echo ""
echo "✅ Deployment completed!"
echo "View logs: pm2 logs quiz-pk-backend"
echo "Monitor: pm2 monit"
