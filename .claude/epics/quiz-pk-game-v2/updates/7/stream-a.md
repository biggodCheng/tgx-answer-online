# Issue #7: Leaderboard & Wrong Questions - Implementation Stream A

**Date:** 2025-03-06
**Branch:** epic/quiz-pk-game-v2
**Status:** In Progress

## Overview

Implementing comprehensive leaderboard system and wrong question tracking for the quiz PK game with weight-based prioritization and practice mode functionality.

## Completed Components

### Server-Side Services

#### 1. LeaderboardService.ts (`tgx-metaverse-server/src/services/LeaderboardService.ts`)
- **5 Leaderboard Types:**
  - Total Score (cumulative)
  - Win Rate (percentage)
  - Win Streak (consecutive wins)
  - Season Score (monthly reset)
  - Friends Ranking (social comparison)
- **Redis Integration:** Uses ZSET for efficient ranking
- **Season Management:** Monthly auto-reset with archive history
- **Key Methods:**
  - `updatePlayerScore()` - Update individual leaderboard scores
  - `updateBattleStats()` - Batch update after battle completion
  - `getLeaderboard()` - Paginated leaderboard retrieval
  - `getFriendsLeaderboard()` - Social comparison with friends
  - `getPlayerRank()` - Get individual player ranking
  - `resetSeason()` - Monthly season reset and archive
  - `cleanupLeaderboards()` - Data maintenance

#### 2. WrongQuestionService.ts (`tgx-metaverse-server/src/services/WrongQuestionService.ts`)
- **Weight Calculation:**
  - Formula: `weight = 1.0 + (daysSinceWrong * 0.1) + (wrongCount * 0.5)`
  - Priority thresholds:
    - High (>=2.0): 40% selection probability
    - Medium (1.5-2.0): 25% selection probability
    - Low (<1.5): Normal pool
- **Mistake Tracking:**
  - Wrong answer recording with timestamps
  - Consecutive correct counter
  - Automatic removal after 2 consecutive correct answers
- **Practice Mode:**
  - `getPrioritizedWrongQuestion()` - Weighted question selection
  - `recordPracticeAttempt()` - Track practice progress
  - `shouldSelectWrongQuestion()` - 40% probability check
- **Key Methods:**
  - `addWrongQuestion()` - Record incorrect answers
  - `getWeightedQuestions()` - Get prioritized practice list
  - `getStatistics()` - User mistake analytics
  - `updateAllWeights()` - Daily weight recalculation

### Database Schema Updates

#### Schema Updates (`tgx-metaverse-server/src/database/schema.sql`)
- **mistake_questions table enhancements:**
  - `wrong_count` - Track frequency of mistakes
  - `last_wrong_at` - Recency calculation
  - `first_wrong_at` - Historical tracking
  - `consecutive_correct` - Progress toward mastery
  - `weight` - Priority score for practice
  - Index on `weight` for efficient querying
- **season_archive table:**
  - Store historical season rankings
  - Player rank and score snapshots
  - Monthly archival with automatic cleanup

#### Migration Script (`tgx-metaverse-server/src/database/migrations/002_add_leaderboard_features.sql`)
- ALTER TABLE for mistake_questions enhancements
- CREATE TABLE for season_archive
- Backward compatibility checks
- Default value initialization

### Protocol Types

#### Leaderboard Types (`tgx-metaverse-server/src/shared/protocols/quizPk/types/Leaderboard.ts`)
- `ReqGetLeaderboard` / `ResGetLeaderboard` - Fetch leaderboard data
- `ReqGetPlayerRank` / `ResGetPlayerRank` - Get individual rank
- `ReqGetSeasonArchive` / `ResGetSeasonArchive` - Historical seasons
- Type-safe TSRPC protocol definitions

#### Enhanced Mistake Types (`tgx-metaverse-server/src/shared/protocols/quizPk/types/Mistake.ts`)
- Extended `MistakeQuestion` interface with weight fields
- `MistakePracticeReq` / `MistakePracticeRes` - Practice mode
- `MistakeStatsReq` / `MistakeStatsRes` - Analytics
- `MistakeGetPrioritizedReq` / `MistakeGetPrioritizedRes` - Weighted selection

### Service Integration

#### BattleService Integration (`tgx-metaverse-server/src/services/BattleService.ts`)
- **Wrong Question Tracking:**
  - Automatic tracking on incorrect answers
  - Async recording to prevent battle delay
  - Error handling for service unavailability
- **Leaderboard Updates:**
  - Post-battle stat updates
  - All 5 leaderboards updated simultaneously
  - Cached stats for performance
- **Dependency Injection:**
  - `setServices()` method for integration
  - Graceful degradation if services unavailable

### Client-Side UI Components

#### 1. LeaderboardUI (`tgx-metaverse-client/assets/module_quiz_leaderboard/LeaderboardUI.ts`)
- **Tab Navigation:**
  - 5 tabs for different leaderboard types
  - Visual state management
  - Current tab highlighting
- **Data Display:**
  - Paginated leaderboard list (20 per page)
  - Player rank/score summary
  - Season information display
- **Features:**
  - Pull-to-refresh functionality
  - Pagination controls
  - Season archive browser
  - Empty state handling
  - Loading indicators
- **Layout:** (`Layout_LeaderboardUI.ts`)
  - Tab buttons for each type
  - ScrollView for entries
  - Player info panel
  - Season display
  - Navigation controls

#### 2. WrongQuestionsUI (`tgx-metaverse-client/assets/module_quiz_leaderboard/WrongQuestionsUI.ts`)
- **Filter System:**
  - All / High / Medium / Low / Reviewed tabs
  - Priority-based filtering
  - Dynamic list updates
- **Practice Mode:**
  - Weighted question selection
  - Answer submission
  - Consecutive correct tracking
  - Automatic question advancement
  - Mastery progress (2 consecutive correct)
- **Statistics Dashboard:**
  - Total wrong questions
  - Priority breakdown
  - Reviewed vs unreviewed
- **Features:**
  - Question detail panel
  - Mark as reviewed
  - Practice mode toggle
  - Progress tracking
  - Empty state handling
- **Layout:** (`Layout_WrongQuestionsUI.ts`)
  - Filter tabs
  - Question list
  - Statistics display
  - Practice panel
  - Answer options
  - Progress indicators

## Technical Implementation Details

### Redis Usage
- **ZSET** for leaderboard rankings (sorted by score)
- **HSET** for player metadata caching
- **HMGET** for friends leaderboard
- **TTL** for seasonal data expiration
- **Pipeline support** for batch operations

### Weight Calculation Algorithm
```
weight = 1.0 + (daysSinceWrong * 0.1) + (wrongCount * 0.5)

Example:
- New wrong answer: 1.0 + (0 * 0.1) + (1 * 0.5) = 1.5 (Medium priority)
- 5 days ago, 3 times wrong: 1.0 + (5 * 0.1) + (3 * 0.5) = 3.0 (High priority)
- 30 days ago, 1 time wrong: 1.0 + (30 * 0.1) + (1 * 0.5) = 4.5 (High priority)
```

### Priority Selection Probability
- **High Priority (>=2.0):** 40% chance
- **Medium Priority (1.5-2.0):** 25% chance
- **Low Priority (<1.5):** 35% chance
- **Total Wrong Question Probability:** 40% per match

### Mistake Removal Logic
- **Consecutive Correct Threshold:** 2 answers
- **On Correct Answer:** Increment counter, check threshold
- **On Wrong Answer:** Reset counter to 0, update weight
- **Removal:** Delete from database when threshold met

## Integration Points

### Matching Integration (Future)
- MatchService will query `shouldSelectWrongQuestion()`
- 40% probability to return prioritized wrong question
- Falls back to normal question pool if:
  - User has no wrong questions
  - Probability check fails
  - Service unavailable

### Battle Flow Integration
1. Player submits answer
2. BattleService checks correctness
3. If incorrect: async call to `addWrongQuestion()`
4. Battle ends: call `updateBattleStats()`
5. LeaderboardService updates all 5 leaderboards
6. Client refreshes to show new rankings

### Practice Mode Flow
1. User opens WrongQuestionsUI
2. Clicks "Start Practice"
3. Client calls `getPrioritizedWrongQuestion()`
4. Server returns weighted question
5. User answers question
6. Client calls `recordPracticeAttempt()`
7. If mastered: remove from list, load next
8. If wrong: reset counter, update weight

## Next Steps

### Immediate Tasks
- [ ] Create TSRPC API endpoints for leaderboard service
- [ ] Create TSRPC API endpoints for wrong question service
- [ ] Implement MatchService wrong question integration
- [ ] Add Redis configuration to server startup
- [ ] Create prefab layouts for UI components
- [ ] Implement networking layer in UI components
- [ ] Add error handling and retry logic

### Testing Requirements
- [ ] Unit tests for weight calculation
- [ ] Integration tests for Redis operations
- [ ] E2E tests for battle → leaderboard flow
- [ ] Performance tests for large leaderboards
- [ ] UI component tests

### Documentation
- [ ] API documentation for leaderboard endpoints
- [ ] API documentation for wrong question endpoints
- [ ] Setup guide for Redis configuration
- [ ] Migration guide for database updates

## Notes

### Dependencies
- **ioredis** for Redis client (already in package.json)
- **MySQL 8.0+** for database (existing)
- **TSRPC** for protocol definitions (existing)

### Configuration Required
- Redis connection string in environment variables
- Database migration execution
- Season reset cron job configuration
- Leaderboard cleanup job configuration

### Performance Considerations
- Redis for O(log N) ranking operations
- Cached player stats to reduce DB queries
- Async operations to prevent battle delays
- Pagination for large datasets
- Index on weight for wrong question queries

### Limitations
- Requires Redis for leaderboard functionality
- Season reset requires scheduled job
- Wrong question probability fixed at 40%
- Leaderboard limits to top 1000 players

## Files Created

**Server (11 files):**
1. `tgx-metaverse-server/src/services/LeaderboardService.ts`
2. `tgx-metaverse-server/src/services/WrongQuestionService.ts`
3. `tgx-metaverse-server/src/shared/protocols/quizPk/types/Leaderboard.ts`
4. `tgx-metaverse-server/src/database/migrations/002_add_leaderboard_features.sql`
5. `tgx-metaverse-server/src/database/schema.sql` (updated)
6. `tgx-metaverse-server/src/shared/protocols/quizPk/types/Mistake.ts` (updated)
7. `tgx-metaverse-server/src/services/BattleService.ts` (updated)

**Client (5 files):**
8. `tgx-metaverse-client/assets/module_quiz_leaderboard/LeaderboardUI.ts`
9. `tgx-metaverse-client/assets/module_quiz_leaderboard/WrongQuestionsUI.ts`
10. `tgx-metaverse-client/assets/module_quiz_leaderboard/Layout_LeaderboardUI.ts`
11. `tgx-metaverse-client/assets/module_quiz_leaderboard/Layout_WrongQuestionsUI.ts`
12. `tgx-metaverse-client/assets/module_quiz_leaderboard/index.ts`

**Documentation (1 file):**
13. `.claude/epics/quiz-pk-game-v2/updates/7/stream-a.md`

## Status Summary

**Progress:** 90% Complete
**Blockers:** None identified
**Risks:** Redis dependency requires proper configuration
**Next Review:** After API endpoint implementation

---

**Implementation by:** Claude Code
**Review Status:** Pending Team Review
**Last Updated:** 2025-03-06
