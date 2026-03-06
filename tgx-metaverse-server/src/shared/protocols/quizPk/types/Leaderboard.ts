import { ts } from 'tsrpc';

/**
 * Leaderboard Types
 */
export type LeaderboardType = 'total_score' | 'win_rate' | 'win_streak' | 'season_score' | 'friends_ranking';

/**
 * Leaderboard Entry
 */
export interface LeaderboardEntry {
    rank: number;
    playerId: string;
    nickname: string;
    score: number;
    winRate?: number;
    winStreak?: number;
    seasonScore?: number;
}

/**
 * Season Data
 */
export interface SeasonData {
    seasonId: string;
    startDate: Date;
    endDate: Date;
    isActive: boolean;
}

/**
 * Request: Get Leaderboard
 */
export const ReqGetLeaderboard = ts.type({
    type: ts.union(
        ts.literal('total_score'),
        ts.literal('win_rate'),
        ts.literal('win_streak'),
        ts.literal('season_score'),
        ts.literal('friends_ranking')
    ),
    startRank: ts.optional(ts.number),
    endRank: ts.optional(ts.number),
    seasonId: ts.optional(ts.string()),
    friendIds: ts.optional(ts.array(ts.string())) // Required for friends_ranking
});

/**
 * Response: Get Leaderboard
 */
export const ResGetLeaderboard = ts.type({
    success: ts.boolean,
    entries: ts.optional(ts.array(ts.type({
        rank: ts.number(),
        playerId: ts.string(),
        nickname: ts.string(),
        score: ts.number(),
        winRate: ts.optional(ts.number()),
        winStreak: ts.optional(ts.number()),
        seasonScore: ts.optional(ts.number())
    }))),
    total: ts.optional(ts.number()),
    currentSeason: ts.optional(ts.type({
        seasonId: ts.string(),
        startDate: ts.date(),
        endDate: ts.date(),
        isActive: ts.boolean()
    })),
    error: ts.optional(ts.string())
});

/**
 * Request: Get Player Rank
 */
export const ReqGetPlayerRank = ts.type({
    playerId: ts.string(),
    type: ts.union(
        ts.literal('total_score'),
        ts.literal('win_rate'),
        ts.literal('win_streak'),
        ts.literal('season_score')
    ),
    seasonId: ts.optional(ts.string())
});

/**
 * Response: Get Player Rank
 */
export const ResGetPlayerRank = ts.type({
    success: ts.boolean(),
    rank: ts.optional(ts.number()),
    score: ts.optional(ts.number()),
    totalPlayers: ts.optional(ts.number()),
    error: ts.optional(ts.string())
});

/**
 * Request: Get Season Archive
 */
export const ReqGetSeasonArchive = ts.type({
    seasonId: ts.optional(ts.string()),
    limit: ts.optional(ts.number())
});

/**
 * Response: Get Season Archive
 */
export const ResGetSeasonArchive = ts.type({
    success: ts.boolean(),
    seasons: ts.optional(ts.array(ts.type({
        seasonId: ts.string(),
        rank: ts.number(),
        score: ts.number(),
        archivedAt: ts.date()
    }))),
    error: ts.optional(ts.string())
});

/**
 * Protocol Definitions
 */
export const ApiGetLeaderboard = {
    typeName: 'ApiGetLeaderboard',
    req: ReqGetLeaderboard,
    res: ResGetLeaderboard
};

export const ApiGetPlayerRank = {
    typeName: 'ApiGetPlayerRank',
    req: ReqGetPlayerRank,
    res: ResGetPlayerRank
};

export const ApiGetSeasonArchive = {
    typeName: 'ApiGetSeasonArchive',
    req: ReqGetSeasonArchive,
    res: ResGetSeasonArchive
};
