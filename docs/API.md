# TGX Quiz PK Game - API Documentation

## Overview

This document describes the REST API and WebSocket protocols for the TGX Quiz PK Game platform.

## Base URL

- **Development**: `http://localhost:3000`
- **Staging**: `https://staging.tgx-quiz.example.com`
- **Production**: `https://tgx-quiz.example.com`

## Authentication

Most endpoints require authentication using a Bearer token.

```http
Authorization: Bearer <your_token>
```

## API Endpoints

### Authentication

#### Register User

```http
POST /api/register
```

**Request Body:**
```json
{
  "username": "string (3-20 characters)",
  "password": "string (min 8 characters)",
  "email": "string (valid email)"
}
```

**Response (201):**
```json
{
  "userId": "string",
  "token": "string",
  "username": "string"
}
```

#### Login

```http
POST /api/login
```

**Request Body:**
```json
{
  "username": "string",
  "password": "string"
}
```

**Response (200):**
```json
{
  "token": "string",
  "userId": "string",
  "username": "string"
}
```

### User Profile

#### Get User Profile

```http
GET /api/user/profile
Authorization: Bearer <token>
```

**Response (200):**
```json
{
  "userId": "string",
  "username": "string",
  "email": "string",
  "level": "number",
  "experience": "number",
  "coins": "number",
  "gems": "number",
  "stats": {
    "totalMatches": "number",
    "wins": "number",
    "losses": "number",
    "winRate": "number"
  }
}
```

### Matchmaking

#### Start Match

```http
POST /api/match/start
Authorization: Bearer <token>
```

**Request Body:**
```json
{
  "mode": "1v1|2v2",
  "difficulty": "easy|medium|hard"
}
```

**Response (200):**
```json
{
  "matchId": "string",
  "status": "searching",
  "estimatedWaitTime": "number (seconds)"
}
```

#### Get Match Status

```http
GET /api/match/status/{matchId}
Authorization: Bearer <token>
```

**Response (200):**
```json
{
  "matchId": "string",
  "status": "searching|found|started|ended",
  "roomId": "string",
  "players": [
    {
      "playerId": "string",
      "username": "string",
      "level": "number"
    }
  ]
}
```

### Battle Gameplay

#### Submit Answer

```http
POST /api/battle/answer
Authorization: Bearer <token>
```

**Request Body:**
```json
{
  "roomId": "string",
  "questionId": "string",
  "answerIndex": "number (0-3)",
  "answerTime": "number (milliseconds)"
}
```

**Response (200):**
```json
{
  "success": "boolean",
  "result": {
    "correct": "boolean",
    "score": "number",
    "combo": "number",
    "damage": "number"
  },
  "opponentResult": {
    "answered": "boolean",
    "correct": "boolean"
  }
}
```

#### Get Battle State

```http
GET /api/battle/state/{roomId}
Authorization: Bearer <token>
```

**Response (200):**
```json
{
  "roomId": "string",
  "players": [
    {
      "playerId": "string",
      "username": "string",
      "health": "number",
      "score": "number",
      "combo": "number"
    }
  ],
  "currentQuestion": {
    "id": "string",
    "question": "string",
    "options": ["string"],
    "timeLimit": "number"
  },
  "questionIndex": "number",
  "questionTimer": "number",
  "battlePhase": "waiting|answering|ended"
}
```

### Shop

#### Get Shop Items

```http
GET /api/shop/items
Authorization: Bearer <token>
```

**Query Parameters:**
- `category`: `items|avatars|powerups` (optional)
- `page`: `number` (default: 1)

**Response (200):**
```json
{
  "items": [
    {
      "id": "string",
      "name": "string",
      "description": "string",
      "price": "number",
      "currency": "coins|gems",
      "category": "string",
      "imageUrl": "string"
    }
  ],
  "page": "number",
  "totalPages": "number"
}
```

#### Purchase Item

```http
POST /api/shop/purchase
Authorization: Bearer <token>
```

**Request Body:**
```json
{
  "itemId": "string",
  "quantity": "number",
  "currency": "coins|gems"
}
```

**Response (200):**
```json
{
  "success": "boolean",
  "transactionId": "string",
  "remainingBalance": "number",
  "purchasedItems": [
    {
      "itemId": "string",
      "quantity": "number"
    }
  ]
}
```

### Leaderboard

#### Get Global Leaderboard

```http
GET /api/leaderboard/global
Authorization: Bearer <token>
```

**Query Parameters:**
- `limit`: `number` (default: 50, max: 100)
- `offset`: `number` (default: 0)

**Response (200):**
```json
{
  "rankings": [
    {
      "rank": "number",
      "userId": "string",
      "username": "string",
      "score": "number",
      "wins": "number",
      "level": "number"
    }
  ],
  "totalCount": "number"
}
```

#### Get User Rank

```http
GET /api/leaderboard/rank/me
Authorization: Bearer <token>
```

**Response (200):**
```json
{
  "rank": "number",
  "score": "number",
  "percentile": "number"
}
```

### Wrong Questions

#### Get Wrong Questions

```http
GET /api/wrong-questions
Authorization: Bearer <token>
```

**Query Parameters:**
- `category`: `string` (optional)
- `difficulty`: `easy|medium|hard` (optional)
- `page`: `number` (default: 1)

**Response (200):**
```json
{
  "questions": [
    {
      "id": "string",
      "question": "string",
      "wrongAnswer": "string",
      "correctAnswer": "string",
      "category": "string",
      "difficulty": "string",
      "wrongCount": "number"
    }
  ],
  "page": "number",
  "totalPages": "number"
}
```

## WebSocket Events

### Connection

```javascript
const ws = new WebSocket('wss://tgx-quiz.example.com/ws');

ws.onopen = () => {
  // Send authentication
  ws.send(JSON.stringify({
    type: 'auth',
    token: 'your_token'
  }));
};
```

### Events

#### Match Found

```javascript
{
  "type": "match_found",
  "data": {
    "roomId": "string",
    "players": [
      {
        "playerId": "string",
        "username": "string",
        "level": "number"
      }
    ]
  }
}
```

#### Battle Started

```javascript
{
  "type": "battle_started",
  "data": {
    "roomId": "string",
    "totalQuestions": "number",
    "questionTime": "number"
  }
}
```

#### New Question

```javascript
{
  "type": "new_question",
  "data": {
    "question": {
      "id": "string",
      "question": "string",
      "options": ["string"],
      "timeLimit": "number"
    },
    "questionIndex": "number"
  }
}
```

#### Opponent Answered

```javascript
{
  "type": "opponent_answered",
  "data": {
    "playerId": "string",
    "answered": "boolean",
    "correct": "boolean",
    "answerTime": "number"
  }
}
```

#### Battle Ended

```javascript
{
  "type": "battle_ended",
  "data": {
    "roomId": "string",
    "winnerId": "string",
    "players": [
      {
        "playerId": "string",
        "score": "number",
        "result": "victory|defeat",
        "pointsAwarded": "number"
      }
    ],
    "duration": "number"
  }
}
```

## Error Responses

All errors follow this format:

```json
{
  "error": "string",
  "message": "string",
  "details": ["string"]
}
```

### HTTP Status Codes

- `200` - Success
- `201` - Created
- `400` - Bad Request
- `401` - Unauthorized
- `403` - Forbidden
- `404` - Not Found
- `429` - Too Many Requests
- `500` - Internal Server Error

## Rate Limiting

- **Authentication endpoints**: 5 requests per 15 minutes
- **API endpoints**: 100 requests per minute
- **Match endpoints**: 10 requests per 30 seconds

Rate limit headers are included in responses:

```http
X-RateLimit-Limit: 100
X-RateLimit-Remaining: 95
X-RateLimit-Reset: 1634567890
```

## Health Check

```http
GET /health
```

**Response (200):**
```json
{
  "status": "healthy",
  "timestamp": "string",
  "version": "string"
}
```

## Metrics Endpoint

```http
GET /metrics
```

Returns Prometheus metrics for monitoring.
