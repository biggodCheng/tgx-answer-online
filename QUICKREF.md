# Quiz PK Game - Quick Reference

## Project Location
```
C:\project\fox\epic-quiz-pk-game-v2\
```

## Quick Start Commands

### Development
```bash
cd /c/project/fox/epic-quiz-pk-game-v2

# Start everything with Docker
docker-compose up -d

# Or use the automated script
./scripts/start-dev.sh
```

### Backend Development
```bash
cd tgx-metaverse-server
npm install
npm run dev
```

### Frontend Development
```bash
cd tgx-metaverse-client
npm install
# Open in Cocos Creator 3.8.0
```

## Key Files Reference

### Configuration
- **docker-compose.yml** - Container orchestration
- **tgx-metaverse-server/ecosystem.config.js** - PM2 configuration
- **.env.example** - Environment variables template

### Database
- **tgx-metaverse-server/src/database/schema.sql** - Complete database schema
- **tgx-metaverse-server/src/database/db.ts** - Database connection module
- **tgx-metaverse-server/src/database/migrations.ts** - Migration system

### Protocols (TSRPC)
- **src/shared/protocols/quizPk/types/User.ts** - User authentication
- **src/shared/protocols/quizPk/types/Match.ts** - Match management
- **src/shared/protocols/quizPk/types/Inventory.ts** - Inventory system
- **src/shared/protocols/quizPk/types/Equipment.ts** - Equipment system
- **src/shared/protocols/quizPk/types/Team.ts** - Team management
- **src/shared/protocols/quizPk/types/Friend.ts** - Friend system
- **src/shared/protocols/quizPk/types/Rank.ts** - Ranking system
- **src/shared/protocols/quizPk/types/Mistake.ts** - Mistake review

### Documentation
- **README.md** - Project overview
- **SETUP.md** - Detailed setup guide
- **SUMMARY.md** - Issue #5 completion summary
- **VALIDATION.md** - Acceptance criteria checklist

## Database Schema (10 Tables)

1. **users** - User accounts and profiles
2. **inventory** - User inventory items
3. **equipment** - Equipped items
4. **matches** - Game match records
5. **teams** - Team information
6. **team_members** - Team membership
7. **friendships** - Friend relationships
8. **friend_messages** - Chat messages
9. **rank_history** - Ranking records
10. **mistake_questions** - Wrong answer review

## Environment Variables

Required variables in `.env`:
```bash
MYSQL_HOST=localhost
MYSQL_PORT=3306
MYSQL_USER=root
MYSQL_PASSWORD=password
MYSQL_DATABASE=quiz_pk_game
SERVER_PORT=3001
NODE_ENV=development
```

## Useful Commands

### Database Operations
```bash
# Backup database
./scripts/backup-db.sh

# Restore database
./scripts/restore-db.sh backups/quiz_pk_game_20260306_150000.sql.gz

# Connect to MySQL
docker exec -it quiz-pk-mysql mysql -u root -p quiz_pk_game
```

### PM2 Operations
```bash
# Start production
pm2 start ecosystem.config.js --env production

# View status
pm2 status

# View logs
pm2 logs quiz-pk-backend

# Restart
pm2 restart quiz-pk-backend
```

### Docker Operations
```bash
# Start all services
docker-compose up -d

# Stop all services
docker-compose down

# View logs
docker-compose logs -f

# Restart specific service
docker-compose restart backend
```

## Ports

- **Frontend (Cocos Creator)**: 7456 (default)
- **Backend (TSRPC)**: 3001
- **MySQL**: 3306

## Project Stats

- **TypeScript Version**: 5.3.3
- **Cocos Creator**: 3.8.0
- **Node.js**: 20 LTS
- **MySQL**: 8.0
- **TSRPC Protocol Files**: 8
- **Database Tables**: 10
- **Git Commits (Issue #5)**: 4

## Branch Information

- **Current Branch**: epic/quiz-pk-game-v2
- **Base Branch**: main
- **Issue**: #5 - Project Setup & Database Schema
- **Status**: COMPLETE ✅

## Troubleshooting

### Database Connection Failed
```bash
# Check MySQL container
docker ps | grep quiz-pk-mysql

# View MySQL logs
docker logs quiz-pk-mysql

# Restart MySQL
docker-compose restart mysql
```

### Build Errors
```bash
# Clean and rebuild
cd tgx-metaverse-server
rm -rf node_modules dist
npm install
npm run build
```

### Port Already in Use
```bash
# Find process using port 3001
netstat -ano | findstr :3001  # Windows
lsof -i :3001                 # Linux/Mac

# Kill process or change port in .env
```

## Next Steps

1. Implement backend service APIs
2. Create frontend UI components
3. Integrate frontend with backend
4. Add game mechanics and logic
5. Test and optimize

## Support

- Check **SETUP.md** for detailed instructions
- Review **VALIDATION.md** for acceptance criteria
- See **SUMMARY.md** for project overview

---

**Last Updated**: 2026-03-06
**Issue**: #5 - COMPLETE ✅
