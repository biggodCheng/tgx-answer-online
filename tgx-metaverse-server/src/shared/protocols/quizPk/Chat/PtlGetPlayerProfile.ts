import { ts } from 'tsrpc';

/**
 * PtlGetPlayerProfile - Protocol for retrieving player profile
 * Shows stats, matches, win rate, streak
 */

export interface PlayerProfile {
    userId: number | string;
    nickname: string;
    avatar?: string;
    level: number;
    score: number;
    // Stats
    totalMatches: number;
    wins: number;
    losses: number;
    winRate: number; // Percentage
    currentStreak: number;
    maxStreak: number;
    // Rank info
    rank?: number;
    seasonRank?: number;
    // Friendship status
    isFriend: boolean;
    friendshipStatus?: 'none' | 'pending' | 'accepted' | 'blocked';
    friendshipId?: number | string;
    // Timestamps
    createdAt: Date;
    lastActiveAt?: Date;
}

export const ReqGetPlayerProfile = ts.type({
    userId: ts.optional(ts.union(ts.number(), ts.string())), // If empty, get own profile
    nickname: ts.optional(ts.string()) // Alternative search by nickname
});

export const ResGetPlayerProfile = ts.type({
    success: ts.boolean,
    profile: ts.optional(ts.type<PlayerProfile>()),
    error: ts.optional(ts.string())
});

export const ApiGetPlayerProfile = {
    typeName: 'ApiGetPlayerProfile',
    req: ReqGetPlayerProfile,
    res: ResGetPlayerProfile
};
