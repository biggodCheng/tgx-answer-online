# Quiz PK Game - Project Setup Guide

This guide will help you set up the Quiz PK Game project from scratch.

## Prerequisites

- **Node.js** 20 LTS or higher
- **MySQL** 8.0 or higher
- **Cocos Creator** 3.8.0
- **Docker** & **Docker Compose** (optional, for containerized deployment)
- **PM2** (for production deployment)

## Project Structure

```
epic-quiz-pk-game-v2/
├── tgx-metaverse-client/    # Cocos Creator frontend
│   ├── assets/              # Game assets and scripts
│   ├── settings/            # Cocos Creator settings
│   └── package.json
├── tgx-metaverse-server/    # Node.js backend with TSRPC
│   ├── src/
│   │   ├── database/        # Database schema and migrations
│   │   ├── shared/          # Shared protocols
│   │   └── config/          # Configuration files
│   ├── dist/                # Compiled output
│   └── package.json
├── docker-compose.yml       # Docker configuration
├── .env.example             # Environment template
└── .gitignore              # Git ignore rules
```

## Setup Instructions

### 1. Clone and Navigate to Project

```bash
cd /c/project/fox/epic-quiz-pk-game-v2
```

### 2. Install Dependencies

#### Backend (Server)
```bash
cd tgx-metaverse-server
npm install
```

#### Frontend (Client)
```bash
cd ../tgx-metaverse-client
npm install
```

### 3. Database Setup

#### Option A: Using Docker (Recommended)

```bash
cd /c/project/fox/epic-quiz-pk-game-v2
cp .env.example .env
# Edit .env with your configuration
docker-compose up -d
```

#### Option B: Manual MySQL Setup

1. Create the database:
```bash
mysql -u root -p < tgx-metaverse-server/src/database/schema.sql
```

2. Configure environment variables:
```bash
cp .env.example .env
# Edit .env with your MySQL credentials
```

### 4. Build the Project

#### Backend
```bash
cd tgx-metaverse-server
npm run build
```

#### Frontend (TSRPC Sync)
```bash
cd tgx-metaverse-client
npm run sync
```

### 5. Development Mode

#### Start Backend (Development)
```bash
cd tgx-metaverse-server
npm run dev
```

#### Start Frontend (Cocos Creator)
1. Open Cocos Creator 3.8.0
2. Open the project at `tgx-metaverse-client`
3. Click the "Play" button to preview

### 6. Production Deployment

#### Using PM2
```bash
cd tgx-metaverse-server
npm run build
pm2 start ecosystem.config.js --env production
```

#### Using Docker
```bash
docker-compose up -d
```

## Environment Variables

Copy `.env.example` to `.env` and configure:

- `MYSQL_HOST`: MySQL server host
- `MYSQL_PORT`: MySQL port (default: 3306)
- `MYSQL_USER`: MySQL username
- `MYSQL_PASSWORD`: MySQL password
- `MYSQL_DATABASE`: Database name (default: quiz_pk_game)
- `SERVER_PORT`: Backend server port (default: 3001)

## Database Schema

The project includes 9 main tables:

1. **users**: User accounts and profiles
2. **inventory**: User inventory items
3. **equipment**: Equipped items per user
4. **matches**: Game match records
5. **teams**: Team information
6. **team_members**: Team membership
7. **friendships**: Friend relationships
8. **friend_messages**: Chat messages
9. **rank_history**: Historical ranking data
10. **mistake_questions**: Wrong answer review

## TSRPC Protocol Structure

Shared protocols are located in `src/shared/protocols/quizPk/types/`:

- `User.ts`: User management types
- `Match.ts`: Match management types
- `Inventory.ts`: Inventory system types
- `Equipment.ts`: Equipment system types
- `Team.ts`: Team management types
- `Friend.ts`: Friend system types
- `Rank.ts`: Ranking system types
- `Mistake.ts`: Mistake review types

## Testing

```bash
cd tgx-metaverse-server
npm test
```

## Troubleshooting

### Database Connection Issues
- Verify MySQL is running: `docker ps` (if using Docker)
- Check credentials in `.env`
- Ensure MySQL port is accessible

### Build Errors
- Clear node_modules and reinstall: `rm -rf node_modules && npm install`
- Check TypeScript version is 5.x

### PM2 Issues
- View logs: `pm2 logs`
- Restart: `pm2 restart all`
- Stop: `pm2 stop all`

## Additional Resources

- [Cocos Creator Documentation](https://docs.cocos.com/creator/3.8/)
- [TSRPC Documentation](https://tsrpc.cn/)
- [MySQL Documentation](https://dev.mysql.com/doc/)
- [PM2 Documentation](https://pm2.keymetrics.io/)
