---
name: quiz-pk-game-v2
status: backlog
created: 2026-03-06T06:17:03Z
progress: 0%
prd: .claude/prds/quiz-pk-game-v2.md
github: https://github.com/biggodCheng/tgx-answer-online/issues/1
---

# Epic: quiz-pk-game-v2

## Overview

A 2D real-time quiz PK battle game for elementary students (7-12 years old). The game combines traditional quiz answering with gamified combat elements, featuring 1v1 and 2v2 battle modes, innovative Arc UI (circular interface) design, and a skill-based damage system where players attack opponents' HP by answering questions correctly.

Built with Cocos Creator 3.8.0 + TypeScript (client) and Node.js + TSRPC (server), using MySQL + Redis for data persistence and caching.

## Architecture Decisions

### Technology Stack

| Layer | Technology | Rationale |
|-------|-----------|-----------|
| Game Engine | Cocos Creator 3.8.0 | Cross-platform 2D game development with TypeScript support |
| Client Language | TypeScript | Type safety, better code maintainability |
| Real-time Communication | WebSocket (TSRPC) | Bidirectional low-latency communication for battles |
| Backend Framework | Node.js + TSRPC | Type-safe RPC framework, shared protocol definitions |
| Database | MySQL + Redis | MySQL for persistent data, Redis for caching and match queues |
| Deployment | Docker + PM2 | Containerized deployment with process management |

### Design Patterns

- **Module Pattern**: Separate modules for battle, backpack, shop, and social features
- **State Machine**: Battle flow state management (matching → preparation → battle → settlement)
- **Observer Pattern**: Real-time event updates for battle actions
- **Strategy Pattern**: Different matching strategies for 1v1/2v2 modes
- **Factory Pattern**: Question and item creation with dynamic properties

### Key Technical Decisions

1. **Shared Protocol Definitions**: Frontend and backend share TypeScript protocol definitions via symlink for type safety
2. **Three-Stage Matching**: 0-10s (±200 score), 10-20s (±500 score), 20s+ (Bot fallback) to ensure quick matches
3. **Arc UI System**: 360-degree circular interface optimized for round screens (2.8-inch diameter)
4. **Wrong Question Loop**: Adaptive learning system that prioritizes user's wrong questions
5. **DDA (Dynamic Difficulty Adjustment)**: Bot difficulty adjusts based on player performance

## Technical Approach

### Frontend Components

#### Core Modules

1. **Battle Module** (`module_quiz_battle/`)
   - Battle scene management (1v1/2v2)
   - Arc UI rendering and animation
   - Question display and answer handling
   - HP/damage visualization
   - Skill effect rendering

2. **Matching Module** (`module_quiz_match/`)
   - Mode selection (1v1 random, 1v1 friend, 2v2 team)
   - Matching queue management
   - Friend invitation flow
   - Team formation for 2v2

3. **Backpack Module** (`module_quiz_backpack/`)
   - Item inventory management
   - Item usage during battle (drag-to-use)
   - Equipment system
   - Item effect preview

4. **Shop Module** (`module_quiz_shop/`)
   - Shop interface (items, skills, skins)
   - Purchase flow with currency validation
   - Daily refresh mechanism
   - Limited-time offers

5. **Social Module** (`module_quiz_social/`)
   - Friend list and search
   - Friend chat (text + emoji)
   - Team invitation
   - Player profile

#### UI Framework Extension

Build on existing `tgxUIController` framework:

- `UIBattleController`: Base class for battle UI panels
- `ArcUIComponent`: Custom 360-degree circular UI component
- `DraggableItem`: Drag-to-use item interaction component
- `CountdownTimer`: Unified countdown display component

#### State Management

```
Battle State Machine:
Idle → Matching → Preparing → Battling → Cooling → Battling → ... → Settling → Idle
```

### Backend Services

#### Core Services

1. **Match Service** (`MatchService.ts`)
   - Three-stage matching algorithm
   - Queue management (Redis LIST)
   - Bot fallback logic
   - Team matching for 2v2

2. **Battle Service** (`BattleService.ts`)
   - Room management (WebSocket rooms)
   - Real-time state synchronization
   - Damage calculation
   - Skill effect processing
   - Battle result determination

3. **User Service** (`UserService.ts`)
   - User profile management
   - Score/level progression
   - Daily battle count tracking
   - Session management

4. **Inventory Service** (`InventoryService.ts`)
   - Item CRUD operations
   - Equipment management
   - Item consumption/return logic
   - Transaction history

5. **Shop Service** (`ShopService.ts`)
   - Product catalog management
   - Purchase transaction processing
   - Daily refresh scheduling
   - Refund handling

6. **Friend Service** (`FriendService.ts`)
   - Friend relationship management
   - Friend request processing
   - Chat message storage
   - Online status tracking

#### Data Models

```sql
-- Core Tables
users (user profile, score, level, coins, diamonds)
inventory (items, quantities, equipped status)
equipment (item stats and upgrades)
matches (battle history)
teams (2v2 team rooms)
friendships (friend relationships)
friend_messages (chat history)
rank_history (seasonal rank tracking)
mistake_questions (wrong question pool)
```

#### API Endpoints (TSRPC Protocols)

**Match APIs:**
- `MatchJoin`: Join matching queue
- `MatchCancel`: Cancel matching
- `MatchStatus`: Get matching status

**Battle APIs:**
- `BattleReady`: Confirm ready for battle
- `QuestionSelect`: Select question type
- `AnswerSubmit`: Submit answer
- `SkillUse`: Use skill
- `ItemUse`: Use item
- `BattleState`: Sync battle state

**Social APIs:**
- `FriendAdd`: Send friend request
- `FriendAccept`: Accept friend request
- `FriendList`: Get friend list
- `ChatSend`: Send chat message

### Infrastructure

#### Deployment Architecture

```
┌─────────────────────────────────────────┐
│         Load Balancer (Nginx)           │
└─────────────┬───────────────────────────┘
              │
    ┌─────────┴─────────┬──────────────┐
    │                   │              │
┌───▼────┐      ┌──────▼──────┐   ┌──▼────┐
│ Game   │      │  Match      │   │ Shop  │
│ Server │      │  Server     │   │Server │
│ (WS)   │      │  (HTTP)     │   │(HTTP) │
└───┬────┘      └──────┬──────┘   └──┬────┘
    │                  │              │
    └──────────┬───────┴──────────────┘
               │
    ┌──────────▼──────────┐
    │                     │
┌───▼─────┐      ┌───────▼────┐
│  MySQL  │      │   Redis    │
│(Data)   │      │  (Cache)   │
└─────────┘      └────────────┘
```

#### Scaling Requirements

- **Match Server**: Horizontal scaling for peak hours (support 1000+ concurrent matches)
- **Game Server**: Stateful WebSocket servers with room-based sharding
- **Redis**: Cluster mode for high availability
- **MySQL**: Master-slave replication with read splitting

#### Monitoring & Observability

- **Logging**: Winston with structured JSON logs
- **Metrics**: Prometheus + Grafana for real-time monitoring
- **Error Tracking**: Sentry for error aggregation
- **APM**: Custom battle performance tracking (match time, answer latency)

## Implementation Strategy

### Development Phases

#### Phase 1: Foundation (Week 1-2)
- Project structure setup
- Core TGX framework integration
- Database schema implementation
- Basic UI framework extension

#### Phase 2: Core Battle (Week 3-4)
- Arc UI implementation
- 1v1 random matching
- Question answering flow
- Damage calculation
- Battle settlement

#### Phase 3: Advanced Features (Week 5-6)
- 1v1 friend invitations
- 2v2 team matching
- Skill system
- Item system

#### Phase 4: Social & Shop (Week 7)
- Friend system
- Chat system
- Shop implementation
- Inventory management

#### Phase 5: Polish & Optimization (Week 8)
- Performance optimization
- UI/UX refinements
- Bug fixes
- Testing

### Risk Mitigation

| Risk | Mitigation |
|------|------------|
| Real-time sync latency | Implement client-side prediction with server reconciliation |
| Match timeout | Three-stage matching with Bot fallback guaranteed within 20s |
| Cheating | Server-side validation for all actions, answer time threshold detection |
| Network disconnect | Auto-reconnect with state recovery, battle resume capability |
| Performance bottlenecks | Load testing before launch, implement rate limiting |

### Testing Approach

- **Unit Tests**: Damage calculation, matching algorithm, question pool logic
- **Integration Tests**: End-to-end battle flow, payment transaction
- **Load Tests**: 1000 concurrent matches, match queue performance
- **Manual Tests**: UX flow, device compatibility (iOS/Android)

## Task Breakdown Preview

- [ ] **Phase 1: Project Setup & Foundation**
  - Initialize Cocos Creator project with TypeScript
  - Setup database schema and migrations
  - Create shared TSRPC protocol definitions
  - Extend TGX UI framework for battle panels

- [ ] **Phase 2: Core Battle System**
  - Implement Arc UI component with 360-degree rotation
  - Build 1v1 random matching (three-stage algorithm)
  - Create question answering flow (15s timer, 4 options)
  - Implement damage calculation and HP visualization
  - Build battle settlement and scoring

- [ ] **Phase 3: Advanced Battle Features**
  - Add 1v1 friend invitation flow
  - Implement 2v2 team matching and formation
  - Create skill system (Q skill + Ultimate)
  - Build item selection and drag-to-use mechanics
  - Implement DDA Bot difficulty adjustment

- [ ] **Phase 4: Social & Economy**
  - Implement friend system (add/remove/chat)
  - Build shop with daily refresh
  - Create inventory and equipment system
  - Implement leaderboard and ranking system
  - Add wrong question review loop

- [ ] **Phase 5: Polish & Launch**
  - Performance optimization (60fps target)
  - UI/UX refinements and animations
  - Comprehensive testing and bug fixes
  - Deploy to production with monitoring

## Dependencies

### External Service Dependencies
- **WebSocket Server**: Real-time bidirectional communication (Socket.io or native WS)
- **Push Service**: Match notifications (Firebase Cloud Messaging / APNs)
- **Payment Gateway**: In-app purchases (optional, v1.1)

### Internal Team Dependencies
- **UI Designer**: Arc UI design mockups, button states, animations
- **Game Artist**: Character avatars, skill effects, item icons
- **Content Writer**: 1000+ quiz questions across categories
- **Sound Designer**: BGM, sound effects for skills/actions

### Prerequisite Work
- TGX framework must be fully integrated and stable
- Database infrastructure must be provisioned
- Question bank content must be ready (1000+ questions)
- Arc UI design assets must be delivered

## Success Criteria (Technical)

### Performance Benchmarks
- First screen load: <2 seconds
- Match response time: <20 seconds (guaranteed Bot fallback at 20s)
- Answer sync latency: <500ms
- UI frame rate: ≥60fps during battle
- Memory usage: <200MB peak
- Network traffic: <50MB per battle

### Quality Gates
- Unit test coverage: >80% for core battle logic
- Integration tests: All critical user flows pass
- Load testing: Support 1000 concurrent matches
- Code review: All PRs reviewed by tech lead
- Bug tracking: Zero P0 bugs before launch

### Acceptance Criteria
- All 14 core features (FR1-FR14) implemented
- All 12 user stories (US1-US12) functional
- Database schema supports all data models
- All 25 tracking events properly implemented
- DDA Bot maintains 40%-60% player win rate

## Estimated Effort

### Overall Timeline
- **Total Duration**: 8 weeks (v1.0 milestone)
- **Team Size**: 2-3 developers (1 frontend, 1 backend, 1 full-stack/support)

### Resource Requirements
- **Frontend Developer**: Full-time, Cocos Creator + TypeScript expertise
- **Backend Developer**: Full-time, Node.js + TSRPC + WebSocket expertise
- **UI/UX Designer**: Part-time, Arc UI design and animations
- **QA Engineer**: Part-time, from Week 4 onwards

### Critical Path Items
1. Arc UI implementation (blocks all battle UI)
2. Matching system (blocks battle flow)
3. Real-time sync (blocks multiplayer)
4. Database schema (blocks data persistence)
5. TSRPC protocol definitions (blocks client-server communication)

### Risk Buffer
- Built-in 1-week buffer for unexpected issues
- Phased rollout allows early feature validation
- Bot fallback ensures matching always works

## Tasks Created

- [ ] [#2 - Task 007: Social System](2.md) (parallel: true)
- [ ] [#3 - Task 008: Shop & Economy](3.md) (parallel: true)
- [ ] [#4 - Task 004: Battle Core Flow](4.md) (parallel: false)
- [ ] [#5 - Task 001: Project Setup & Database Schema](5.md) (parallel: true)
- [ ] [#6 - Task 002: Arc UI Component Implementation](6.md) (parallel: false)
- [ ] [#7 - Task 009: Leaderboard & Wrong Questions](7.md) (parallel: true)
- [ ] [#8 - Task 003: Matching System](8.md) (parallel: false)
- [ ] [#9 - Task 010: Polish & Launch](9.md) (parallel: false)
- [ ] [#10 - Task 005: Advanced Battle Features](10.md) (parallel: true)
- [ ] [#11 - Task 006: Item System](11.md) (parallel: true)

**Total tasks:** 10
**Parallel tasks:** 7 (#2, #3, #5, #7, #10, #11)
**Sequential tasks:** 3 (#4, #6, #8, #9)
**Estimated total effort:** ~170 hours (~4-5 weeks with 2-3 developers)
