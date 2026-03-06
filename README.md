# Quiz PK Game - Epic Project

A real-time quiz battle game built with Cocos Creator 3.8.0, Node.js, TSRPC, and MySQL.

## Project Status

**Current Epic**: Project Setup & Database Schema (Issue #5)

## Features

- Real-time multiplayer quiz battles
- User authentication and profiles
- Inventory and equipment systems
- Team-based gameplay
- Friend system with messaging
- Ranking and leaderboard
- Mistake review system

## Tech Stack

### Frontend
- **Cocos Creator** 3.8.0
- **TypeScript** 5.x
- **TSRPC Browser** for client-server communication

### Backend
- **Node.js** 20 LTS
- **TypeScript** 5.x
- **TSRPC** for RPC framework
- **MySQL** 8.0 for database

### DevOps
- **Docker** & **Docker Compose**
- **PM2** for process management

## Quick Start

### Prerequisites
```bash
# Install dependencies
npm install

# Copy environment configuration
cp .env.example .env

# Start with Docker
docker-compose up -d
```

### Development
```bash
# Backend development
cd tgx-metaverse-server
npm run dev

# Frontend - Open in Cocos Creator 3.8.0
cd tgx-metaverse-client
# Open project in Cocos Creator
```

See [SETUP.md](./SETUP.md) for detailed setup instructions.

## Project Structure

```
epic-quiz-pk-game-v2/
├── tgx-metaverse-client/    # Cocos Creator frontend
├── tgx-metaverse-server/    # Node.js backend
├── docker-compose.yml       # Docker configuration
├── .env.example             # Environment template
└── SETUP.md                # Setup guide
```

## Database Schema

The application uses MySQL with 9 core tables:
- users, inventory, equipment, matches, teams
- team_members, friendships, friend_messages
- rank_history, mistake_questions

See `tgx-metaverse-server/src/database/schema.sql` for details.

## Development Status

### Completed (Issue #5)
- ✅ Cocos Creator 3.8.0 initialized with TypeScript 5.x
- ✅ MySQL database schema with 9 tables
- ✅ TSRPC protocol definitions
- ✅ Docker Compose configuration
- ✅ PM2 ecosystem configuration
- ✅ Environment configuration files
- ✅ Git repository with .gitignore

### Next Steps
- Implement backend services
- Create frontend game logic
- Integrate frontend with backend
- Add game mechanics
- Testing and optimization

## Contributing

This project follows a structured development process. See the `.claude/epics/` directory for current tasks and requirements.

## License

[Your License Here]

---

**Note**: This is an active development project. Refer to individual issue files in `.claude/epics/quiz-pk-game-v2/` for specific requirements and acceptance criteria.
