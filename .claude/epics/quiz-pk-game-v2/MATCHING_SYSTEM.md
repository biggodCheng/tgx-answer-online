# Matching System Documentation

## Overview

The matching system implements a three-stage timeout-based matchmaking algorithm with Redis queue management and Bot fallback with DDA (Dynamic Difficulty Adjustment).

## Architecture

### Components

1. **MatchService** (`src/services/MatchService.ts`)
   - Main service handling matchmaking logic
   - Manages active matches and player state
   - Coordinates queue operations and bot creation

2. **MatchQueueManager** (`src/services/MatchService.ts`)
   - Redis-based queue management
   - O(1) push/pop operations using Redis LIST
   - Stage-specific queue organization

3. **BotSystem** (`src/services/MatchService.ts`)
   - Bot opponent generation
   - Skill rating simulation with ±50 variance
   - Question difficulty adjustment based on bot skill

4. **RedisManager** (`src/services/RedisManager.ts`)
   - Redis connection management
   - Auto-reconnect handling
   - Health monitoring

## Three-Stage Matching Algorithm

### Stage 1: Fast Match (0-10 seconds)
- **Score Range**: ±200
- **Queue**: `match_queue:stage1:{score_bucket}`
- Behavior: Players are queued by 200-point score buckets
- Transition: After 10s, move to Stage 2

### Stage 2: Expanded Match (10-20 seconds)
- **Score Range**: ±500
- **Queue**: `match_queue:stage2:{score_bucket}`
- Behavior: Expanded search in adjacent buckets
- Transition: After 20s, move to Stage 3

### Stage 3: Bot Fallback (20+ seconds)
- **Score Range**: N/A (Bot opponent)
- **Queue**: `match_queue:stage3`
- Behavior: Create AI opponent with skill = Player skill ±50
- Bot win rate target: 45-55%

## API Endpoints

### MatchJoin
```typescript
// Request
{
  token: string  // User authentication token
}

// Response
{
  status: 'matching' | 'found',
  matchId?: string  // If found immediately
}
```

### MatchCancel
```typescript
// Request
{
  token: string
}

// Response
{
  success: boolean,
  message?: string
}
```

### MatchStatus
```typescript
// Request
{
  token: string
}

// Response
{
  stage: 1 | 2 | 3,
  range: number,  // -1 for bot stage
  elapsed: number,  // milliseconds
  queueSize: number
}
```

### MatchFound (Message)
```typescript
{
  matchId: string,
  player1: {
    userId: string,
    userName: string,
    skillRating: number,
    isBot: boolean
  },
  player2: { /* same structure */ },
  stage: 1 | 2 | 3
}
```

## Redis Data Structures

### Queue Keys
- `match_queue:stage1:{bucket}` - LIST for stage 1 (bucket = floor(score/200))
- `match_queue:stage2:{bucket}` - LIST for stage 2 (bucket = floor(score/500))
- `match_queue:stage3` - LIST for bot matching stage

### Match State
- `match:{userId}` - HASH with fields:
  - `matchId` - Unique match identifier
  - `userId` - Player's user ID
  - `userName` - Player's username
  - `skillRating` - Player's skill rating
  - `stage` - Current matching stage (1, 2, or 3)
  - `joinTime` - Timestamp when player joined queue
- TTL: 30 seconds for automatic cleanup

## Configuration

### BackConfig (src/models/BackConfig.ts)
```typescript
redis: {
  host: string,      // Default: 'localhost'
  port: number,      // Default: 6379
  password?: string  // Optional
},
match: {
  stage1Duration: 10000,  // 10 seconds
  stage1Range: 200,
  stage2Duration: 20000,  // 20 seconds
  stage2Range: 500,
  stage3Duration: 30000,  // 30 seconds
  botSkillVariance: 50,
  matchTTL: 30          // seconds
}
```

## Client-Side Integration

### MatchUI Component (Cocos Creator)

The `MatchUI` component provides:
- Real-time countdown timer
- Current matching stage display
- Queue size information
- Cancel button
- Match found notification
- Loading spinner animation

#### Usage
```typescript
// Add MatchUI component to your scene
// Configure references in Cocos Creator editor:
// - countdownLabel: Label for countdown
// - statusLabel: Label for status text
// - rangeLabel: Label for range info
// - cancelButton: Button for cancel
// - loadingSpinner: Node for animation

// Start matching
const matchUI = this.node.getComponent(MatchUI);
matchUI.startMatch();

// Listen for match found event
matchUI.node.on('match-found', (data) => {
  console.log('Match found:', data.matchId);
  // Transition to game scene
});
```

## Running Tests

```bash
# Start Redis (using Docker Compose)
docker-compose -f docker-compose.dev.yml up -d redis

# Run tests
cd tgx-metaverse-server
npm test
```

## Development Setup

### Prerequisites
- Node.js 20 LTS
- Redis 6.0+
- TSRPC CLI

### Local Development
```bash
# Start services
docker-compose -f docker-compose.dev.yml up -d

# Set environment variables
export REDIS_HOST=localhost
export REDIS_PORT=6379

# Start Master Server
cd tgx-metaverse-server
npm run dev:master
```

## Performance

### Benchmarks
- Target: 1000+ concurrent players
- Average match time: <15 seconds
- P99 latency: <1000ms
- Queue operations: O(1) using Redis LIST

### Optimization Tips
1. Use Redis pipelining for bulk operations
2. Monitor memory usage for large queues
3. Implement queue sharding for >10k players
4. Use connection pooling for Redis

## Monitoring

### Key Metrics
- Queue size per stage
- Average match time per stage
- Bot vs human match ratio
- Match success rate
- Player cancel rate

### Logging
The system logs:
- Player join/cancel events
- Stage transitions
- Match found events
- Bot creation with skill info
- Errors and warnings

## Troubleshooting

### Common Issues

1. **Redis Connection Failed**
   - Check Redis is running: `docker-compose ps`
   - Verify connection settings in BackConfig
   - Check firewall rules

2. **No Matches Found**
   - Verify Redis contains queue data: `redis-cli KEYS "match_queue:*"`
   - Check match service logs for errors
   - Ensure players are in compatible score ranges

3. **Bot Not Created**
   - Verify stage 3 is reached (20+ seconds)
   - Check BotSystem is properly initialized
   - Review bot skill calculation logic

## Future Enhancements

- Party/Team matching
- Cross-region matchmaking
- Advanced DDA with player history
- Match quality scoring
- Priority queue for VIP players
- Geographic latency consideration
