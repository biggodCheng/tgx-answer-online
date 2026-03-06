import { Redis } from 'ioredis';
import { query, queryOne } from '../database/db';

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
 * Player Statistics for Leaderboard
 */
export interface PlayerStats {
    playerId: string;
    totalScore: number;
    wins: number;
    losses: number;
    winStreak: number;
    seasonScore: number;
    lastPlayedAt: Date;
}

export class LeaderboardService {
    private redis: Redis;
    private currentSeason: SeasonData | null = null;
    private readonly SEASON_DURATION_DAYS = 30; // Monthly seasons

    constructor(redisClient: Redis) {
        this.redis = redisClient;
        this._initializeSeason();
    }

    /**
     * Initialize current season
     */
    private async _initializeSeason(): Promise<void> {
        const now = new Date();
        const year = now.getFullYear();
        const month = now.getMonth() + 1;
        const seasonId = `${year}-${month.toString().padStart(2, '0')}`;

        const startDate = new Date(year, month - 1, 1);
        const endDate = new Date(year, month, 0, 23, 59, 59);

        this.currentSeason = {
            seasonId,
            startDate,
            endDate,
            isActive: true
        };

        // Archive previous season if needed
        await this._archivePreviousSeason(seasonId);
    }

    /**
     * Archive previous season data
     */
    private async _archivePreviousSeason(currentSeasonId: string): Promise<void> {
        const prevMonth = new Date();
        prevMonth.setMonth(prevMonth.getMonth() - 1);
        const year = prevMonth.getFullYear();
        const month = prevMonth.getMonth() + 1;
        const prevSeasonId = `${year}-${month.toString().padStart(2, '0')}`;

        // Check if already archived
        const archived = await queryOne<any>(
            'SELECT id FROM season_archive WHERE season_id = ?',
            [prevSeasonId]
        );

        if (!archived) {
            // Get top 100 from previous season
            const scores = await this.redis.zrevrange(
                `leaderboard:season_score:${prevSeasonId}`,
                0,
                99,
                'WITHSCORES'
            );

            // Archive to database
            for (let i = 0; i < scores.length; i += 2) {
                const playerId = scores[i];
                const score = parseFloat(scores[i + 1]);

                await query(
                    `INSERT INTO season_archive (season_id, player_id, rank, score, archived_at)
                     VALUES (?, ?, ?, ?, NOW())`,
                    [prevSeasonId, playerId, Math.floor(i / 2) + 1, score]
                );
            }

            console.log(`Archived season ${prevSeasonId}`);
        }
    }

    /**
     * Get Redis key for leaderboard type
     */
    private _getLeaderboardKey(type: LeaderboardType, seasonId?: string): string {
        if (type === 'season_score') {
            const sid = seasonId || this.currentSeason?.seasonId || 'current';
            return `leaderboard:season_score:${sid}`;
        }
        return `leaderboard:${type}`;
    }

    /**
     * Update player score in leaderboard
     */
    async updatePlayerScore(params: {
        playerId: string;
        nickname: string;
        type: LeaderboardType;
        score: number;
        seasonId?: string;
    }): Promise<void> {
        const { playerId, nickname, type, score, seasonId } = params;
        const key = this._getLeaderboardKey(type, seasonId);

        // Add to Redis sorted set
        await this.redis.zadd(key, score, playerId);

        // Store player metadata
        await this.redis.hset(`player:${playerId}`, {
            nickname,
            lastUpdated: Date.now()
        });

        // Set expiry for seasonal leaderboards
        if (type === 'season_score') {
            const ttl = 60 * 60 * 24 * 32; // 32 days
            await this.redis.expire(key, ttl);
        }
    }

    /**
     * Update player statistics after a battle
     */
    async updateBattleStats(params: {
        playerId: string;
        nickname: string;
        score: number;
        isVictory: boolean;
    }): Promise<void> {
        const { playerId, nickname, score, isVictory } = params;

        // Get current stats
        const stats = await this._getPlayerStats(playerId);

        // Update total score
        const newTotalScore = stats.totalScore + score;

        // Update win/loss record
        const newWins = stats.wins + (isVictory ? 1 : 0);
        const newLosses = stats.losses + (isVictory ? 0 : 1);
        const newWinRate = newWins + newLosses > 0 ? newWins / (newWins + newLosses) : 0;

        // Update win streak
        let newWinStreak = isVictory ? stats.winStreak + 1 : 0;

        // Update season score
        const newSeasonScore = stats.seasonScore + score;

        // Update all leaderboards
        await this.updatePlayerScore({
            playerId,
            nickname,
            type: 'total_score',
            score: newTotalScore
        });

        await this.updatePlayerScore({
            playerId,
            nickname,
            type: 'win_rate',
            score: Math.floor(newWinRate * 10000) // Store as integer for precision
        });

        await this.updatePlayerScore({
            playerId,
            nickname,
            type: 'win_streak',
            score: newWinStreak
        });

        await this.updatePlayerScore({
            playerId,
            nickname,
            type: 'season_score',
            score: newSeasonScore
        });

        // Cache updated stats
        await this.redis.hset(`player_stats:${playerId}`, {
            totalScore: newTotalScore,
            wins: newWins,
            losses: newLosses,
            winStreak: newWinStreak,
            seasonScore: newSeasonScore,
            lastPlayedAt: Date.now()
        });
    }

    /**
     * Get player statistics from cache or database
     */
    private async _getPlayerStats(playerId: string): Promise<PlayerStats> {
        // Try cache first
        const cached = await this.redis.hgetall(`player_stats:${playerId}`);
        if (cached && Object.keys(cached).length > 0) {
            return {
                playerId,
                totalScore: parseInt(cached.totalScore) || 0,
                wins: parseInt(cached.wins) || 0,
                losses: parseInt(cached.losses) || 0,
                winStreak: parseInt(cached.winStreak) || 0,
                seasonScore: parseInt(cached.seasonScore) || 0,
                lastPlayedAt: new Date(parseInt(cached.lastPlayedAt) || Date.now())
            };
        }

        // Fallback to database
        const dbStats = await queryOne<any>(
            'SELECT score, win_streak FROM users WHERE id = ?',
            [playerId]
        );

        return {
            playerId,
            totalScore: dbStats?.score || 0,
            wins: 0,
            losses: 0,
            winStreak: dbStats?.win_streak || 0,
            seasonScore: 0,
            lastPlayedAt: new Date()
        };
    }

    /**
     * Get leaderboard rankings
     */
    async getLeaderboard(params: {
        type: LeaderboardType;
        startRank: number;
        endRank: number;
        seasonId?: string;
    }): Promise<LeaderboardEntry[]> {
        const { type, startRank, endRank, seasonId } = params;
        const key = this._getLeaderboardKey(type, seasonId);

        // Get rankings from Redis
        const rankings = await this.redis.zrevrange(
            key,
            startRank - 1,
            endRank - 1,
            'WITHSCORES'
        );

        const entries: LeaderboardEntry[] = [];

        for (let i = 0; i < rankings.length; i += 2) {
            const playerId = rankings[i];
            const score = parseFloat(rankings[i + 1]);
            const rank = startRank + Math.floor(i / 2);

            // Get player metadata
            const playerData = await this.redis.hgetall(`player:${playerId}`);
            const nickname = playerData.nickname || `Player${playerId}`;

            const entry: LeaderboardEntry = {
                rank,
                playerId,
                nickname,
                score: type === 'win_rate' ? score / 100 : score
            };

            // Add type-specific data
            if (type === 'win_rate') {
                entry.winRate = score / 100;
            } else if (type === 'win_streak') {
                entry.winStreak = score;
            } else if (type === 'season_score') {
                entry.seasonScore = score;
            }

            entries.push(entry);
        }

        return entries;
    }

    /**
     * Get friends leaderboard
     */
    async getFriendsLeaderboard(params: {
        playerId: string;
        friendIds: string[];
        startRank: number;
        endRank: number;
    }): Promise<LeaderboardEntry[]> {
        const { playerId, friendIds, startRank, endRank } = params;

        // Get scores for all friends (including player)
        const allIds = [playerId, ...friendIds];
        const key = this._getLeaderboardKey('total_score');

        const scores = await this.redis.hmget(
            `friends_scores:${playerId}`,
            ...allIds
        );

        const entries: LeaderboardEntry[] = [];

        for (let i = 0; i < allIds.length; i++) {
            const id = allIds[i];
            const score = scores[i] ? parseFloat(scores[i]) : 0;

            // Get player metadata
            const playerData = await this.redis.hgetall(`player:${id}`);
            const nickname = playerData.nickname || `Player${id}`;

            entries.push({
                rank: 0, // Will be calculated after sorting
                playerId: id,
                nickname,
                score
            });
        }

        // Sort by score
        entries.sort((a, b) => b.score - a.score);

        // Assign ranks and paginate
        const paginated = entries
            .slice(startRank - 1, endRank)
            .map((entry, index) => ({
                ...entry,
                rank: startRank + index
            }));

        return paginated;
    }

    /**
     * Get player's rank in a leaderboard
     */
    async getPlayerRank(params: {
        playerId: string;
        type: LeaderboardType;
        seasonId?: string;
    }): Promise<number> {
        const { playerId, type, seasonId } = params;
        const key = this._getLeaderboardKey(type, seasonId);

        const rank = await this.redis.zrevrank(key, playerId);
        return rank !== null ? rank + 1 : 0;
    }

    /**
     * Get player's score in a leaderboard
     */
    async getPlayerScore(params: {
        playerId: string;
        type: LeaderboardType;
        seasonId?: string;
    }): Promise<number> {
        const { playerId, type, seasonId } = params;
        const key = this._getLeaderboardKey(type, seasonId);

        const score = await this.redis.zscore(key, playerId);
        return score !== null ? parseFloat(score) : 0;
    }

    /**
     * Get current season info
     */
    getCurrentSeason(): SeasonData | null {
        return this.currentSeason;
    }

    /**
     * Get season archive history
     */
    async getSeasonArchive(params: {
        seasonId?: string;
        limit?: number;
    }): Promise<any[]> {
        const { seasonId, limit = 10 } = params;

        let sql = 'SELECT * FROM season_archive';
        const params_sql: any[] = [];

        if (seasonId) {
            sql += ' WHERE season_id = ?';
            params_sql.push(seasonId);
        }

        sql += ' ORDER BY archived_at DESC LIMIT ?';
        params_sql.push(limit);

        return await query<any>(sql, params_sql);
    }

    /**
     * Reset monthly season
     */
    async resetSeason(): Promise<void> {
        if (!this.currentSeason) {
            return;
        }

        // Archive current season
        await this._archivePreviousSeason(this.currentSeason.seasonId);

        // Initialize new season
        await this._initializeSeason();

        console.log(`Season reset to ${this.currentSeason.seasonId}`);
    }

    /**
     * Clean up old leaderboard data
     */
    async cleanupLeaderboards(maxAgeMonths: number = 6): Promise<void> {
        const cutoffDate = new Date();
        cutoffDate.setMonth(cutoffDate.getMonth() - maxAgeMonths);

        await query(
            'DELETE FROM season_archive WHERE archived_at < ?',
            [cutoffDate]
        );

        console.log(`Cleaned up leaderboard data older than ${maxAgeMonths} months`);
    }
}

// Note: LeaderboardService requires Redis client initialization
// It should be initialized during server startup with:
// export const leaderboardService = new LeaderboardService(redisClient);
