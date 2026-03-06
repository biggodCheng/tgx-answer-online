import { RedisClientType } from 'redis';
import { PrefixLogger } from 'tsrpc';
import { v4 as uuidv4 } from 'uuid';

/**
 * Match stages configuration
 */
export const MATCH_STAGES = {
    STAGE_1: { duration: 10000, range: 200 },   // 0-10s: ±200 score
    STAGE_2: { duration: 20000, range: 500 },   // 10-20s: ±500 score
    STAGE_3: { duration: 30000, range: -1 },    // 20s+: Bot fallback
} as const;

export type MatchStage = 1 | 2 | 3;

/**
 * Player in match queue
 */
export interface MatchPlayer {
    userId: string;
    userName: string;
    skillRating: number;
    joinTime: number;
    isBot: boolean;
}

/**
 * Match result
 */
export interface MatchResult {
    matchId: string;
    player1: MatchPlayer;
    player2: MatchPlayer;
    createdAt: number;
    stage: MatchStage;
}

/**
 * Bot configuration
 */
export interface BotConfig {
    skillVariance: number;  // Bot skill = Player skill ± variance
    winRateTarget: number;  // Target bot win rate (0.45-0.55)
}

/**
 * Match queue manager using Redis LIST
 */
export class MatchQueueManager {
    private redis: RedisClientType;

    constructor(redis: RedisClientType) {
        this.redis = redis;
    }

    /**
     * Add player to appropriate queue based on current stage
     */
    async addToQueue(player: MatchPlayer, stage: MatchStage): Promise<void> {
        const key = this.getQueueKey(stage);
        const value = JSON.stringify(player);

        if (stage === 1) {
            // Stage 1: Queue by score ranges (0-200 range buckets)
            const bucket = this.getScoreBucket(player.skillRating, 200);
            await this.redis.lPush(`match_queue:stage1:${bucket}`, value);
        } else if (stage === 2) {
            // Stage 2: Queue by expanded score ranges (0-500 range buckets)
            const bucket = this.getScoreBucket(player.skillRating, 500);
            await this.redis.lPush(`match_queue:stage2:${bucket}`, value);
        } else {
            // Stage 3: Single queue for bot matching
            await this.redis.lPush('match_queue:stage3', value);
        }
    }

    /**
     * Try to find a match for the player
     */
    async findMatch(player: MatchPlayer, stage: MatchStage): Promise<MatchPlayer | null> {
        if (stage === 3) {
            // Stage 3: Always return a bot
            return null; // Signal to create bot
        }

        const range = stage === 1 ? 200 : 500;
        const keyPrefix = stage === 1 ? 'match_queue:stage1' : 'match_queue:stage2';

        // Check adjacent buckets for potential matches
        const currentBucket = this.getScoreBucket(player.skillRating, range);
        const bucketsToCheck = [
            currentBucket,
            currentBucket - 1,
            currentBucket + 1
        ];

        for (const bucket of bucketsToCheck) {
            const key = `${keyPrefix}:${bucket}`;

            // Try to pop a player (BRPOPLPUSH for atomic operation)
            const result = await this.redis.brPop(key, 0.5); // 500ms timeout

            if (result && result.element) {
                const queuedPlayer = JSON.parse(result.element) as MatchPlayer;

                // Validate score range
                const scoreDiff = Math.abs(queuedPlayer.skillRating - player.skillRating);
                if (scoreDiff <= range && queuedPlayer.userId !== player.userId) {
                    return queuedPlayer;
                }

                // Put back if doesn't match criteria
                await this.redis.lPush(key, result.element);
            }
        }

        return null;
    }

    /**
     * Remove player from all queues
     */
    async removeFromQueue(userId: string): Promise<void> {
        const keys = await this.redis.keys('match_queue:*');

        for (const key of keys) {
            // Get all elements and filter out the user
            const elements = await this.redis.lRange(key, 0, -1);
            const toRemove: string[] = [];

            for (const element of elements) {
                const player = JSON.parse(element) as MatchPlayer;
                if (player.userId === userId) {
                    toRemove.push(element);
                }
            }

            // Remove matching elements
            for (const element of toRemove) {
                await this.redis.lRem(key, 1, element);
            }
        }
    }

    /**
     * Get queue size for a stage
     */
    async getQueueSize(stage: MatchStage): Promise<number> {
        if (stage === 1) {
            const keys = await this.redis.keys('match_queue:stage1:*');
            let total = 0;
            for (const key of keys) {
                total += await this.redis.lLen(key);
            }
            return total;
        } else if (stage === 2) {
            const keys = await this.redis.keys('match_queue:stage2:*');
            let total = 0;
            for (const key of keys) {
                total += await this.redis.lLen(key);
            }
            return total;
        } else {
            return await this.redis.lLen('match_queue:stage3');
        }
    }

    /**
     * Get score bucket for queue organization
     */
    private getScoreBucket(score: number, range: number): number {
        return Math.floor(score / range);
    }

    /**
     * Get queue key for stage
     */
    private getQueueKey(stage: MatchStage): string {
        return `match_queue:stage${stage}`;
    }
}

/**
 * Bot system with DDA (Dynamic Difficulty Adjustment)
 */
export class BotSystem {
    private readonly botConfig: BotConfig = {
        skillVariance: 50,
        winRateTarget: 0.5
    };

    /**
     * Create a bot opponent
     */
    createBot(player: MatchPlayer): MatchPlayer {
        const botSkillRating = this.calculateBotSkill(player);

        return {
            userId: `bot_${uuidv4()}`,
            userName: this.generateBotName(),
            skillRating: botSkillRating,
            joinTime: Date.now(),
            isBot: true
        };
    }

    /**
     * Calculate bot skill rating based on player skill
     */
    private calculateBotSkill(player: MatchPlayer): number {
        // Bot skill = Player skill ± variance
        const variance = Math.floor(Math.random() * this.botConfig.skillVariance * 2) - this.botConfig.skillVariance;
        return Math.max(0, player.skillRating + variance);
    }

    /**
     * Generate bot name
     */
    private generateBotName(): string {
        const prefixes = ['Quiz', 'Brain', 'Smart', 'Wise', 'Master'];
        const suffixes = ['Bot', 'AI', 'Pro', 'Expert', 'Wizard'];
        const prefix = prefixes[Math.floor(Math.random() * prefixes.length)];
        const suffix = suffixes[Math.floor(Math.random() * suffixes.length)];
        const number = Math.floor(Math.random() * 999);
        return `${prefix}${suffix}${number}`;
    }

    /**
     * Get question difficulty based on bot skill
     */
    getQuestionDifficulty(botSkill: number): 'easy' | 'medium' | 'hard' {
        if (botSkill < 1000) return 'easy';
        if (botSkill < 1500) return 'medium';
        return 'hard';
    }
}

/**
 * Main Match Service
 */
export class MatchService {
    private queueManager: MatchQueueManager;
    private botSystem: BotSystem;
    private activeMatches: Map<string, MatchResult> = new Map();
    private playerStage: Map<string, { stage: MatchStage; joinTime: number }> = new Map();

    constructor(
        private redis: RedisClientType,
        private logger: PrefixLogger
    ) {
        this.queueManager = new MatchQueueManager(redis);
        this.botSystem = new BotSystem();
    }

    /**
     * Join matchmaking
     */
    async joinMatch(player: Omit<MatchPlayer, 'joinTime' | 'isBot'>): Promise<{ status: 'matching'; matchId?: string }> {
        const matchPlayer: MatchPlayer = {
            ...player,
            joinTime: Date.now(),
            isBot: false
        };

        const matchId = uuidv4();

        // Store player in stage 1 initially
        this.playerStage.set(player.userId, { stage: 1, joinTime: Date.now() });

        // Add to stage 1 queue
        await this.queueManager.addToQueue(matchPlayer, 1);

        // Store in Redis for match state
        await this.redis.hSet(`match:${player.userId}`, {
            matchId,
            userId: player.userId,
            userName: player.userName,
            skillRating: player.skillRating.toString(),
            stage: '1',
            joinTime: Date.now().toString()
        });

        // Set TTL for cleanup (30 seconds)
        await this.redis.expire(`match:${player.userId}`, 30);

        this.logger.log(`[MatchJoin] User ${player.userName} (${player.skillRating}) joined matching. MatchId: ${matchId}`);

        return { status: 'matching', matchId };
    }

    /**
     * Cancel matchmaking
     */
    async cancelMatch(userId: string): Promise<{ success: boolean; message?: string }> {
        try {
            // Remove from queues
            await this.queueManager.removeFromQueue(userId);

            // Clean up state
            this.playerStage.delete(userId);
            await this.redis.del(`match:${userId}`);

            this.logger.log(`[MatchCancel] User ${userId} cancelled matching`);
            return { success: true };
        } catch (error) {
            this.logger.error('[MatchCancel] Error:', error);
            return { success: false, message: 'Failed to cancel match' };
        }
    }

    /**
     * Get match status
     */
    async getMatchStatus(userId: string): Promise<{ stage: MatchStage; range: number; elapsed: number } | null> {
        const state = await this.redis.hGetAll(`match:${userId}`);
        if (!state || Object.keys(state).length === 0) {
            return null;
        }

        const stage = parseInt(state.stage) as MatchStage;
        const joinTime = parseInt(state.joinTime);
        const elapsed = Date.now() - joinTime;

        let range = 0;
        if (stage === 1) range = 200;
        else if (stage === 2) range = 500;
        else range = -1; // Bot stage

        return { stage, range, elapsed };
    }

    /**
     * Process matching loop (called periodically)
     */
    async processMatching(): Promise<MatchResult[]> {
        const matches: MatchResult[] = [];

        // Get all players in matching
        const keys = await this.redis.keys('match:*');

        for (const key of keys) {
            const userId = key.replace('match:', '');
            const state = await this.redis.hGetAll(key);

            if (!state || Object.keys(state).length === 0) continue;

            const stage = parseInt(state.stage) as MatchStage;
            const joinTime = parseInt(state.joinTime);
            const elapsed = Date.now() - joinTime;

            // Check if we need to advance stage
            let currentStage = stage;
            if (elapsed > MATCH_STAGES.STAGE_3.duration && stage < 3) {
                currentStage = 3;
            } else if (elapsed > MATCH_STAGES.STAGE_2.duration && stage < 2) {
                currentStage = 2;
            }

            // Update stage if changed
            if (currentStage !== stage) {
                await this.redis.hSet(key, 'stage', currentStage.toString());
                this.playerStage.set(userId, { stage: currentStage, joinTime });

                // Re-queue in new stage
                const player: MatchPlayer = {
                    userId: state.userId,
                    userName: state.userName,
                    skillRating: parseInt(state.skillRating),
                    joinTime,
                    isBot: false
                };
                await this.queueManager.addToQueue(player, currentStage);
            }

            // Try to find match
            const player: MatchPlayer = {
                userId: state.userId,
                userName: state.userName,
                skillRating: parseInt(state.skillRating),
                joinTime,
                isBot: false
            };

            const opponent = await this.queueManager.findMatch(player, currentStage);

            if (opponent) {
                // Found a human match
                const matchId = uuidv4();
                const match: MatchResult = {
                    matchId,
                    player1: player,
                    player2: opponent,
                    createdAt: Date.now(),
                    stage: currentStage
                };

                matches.push(match);
                this.activeMatches.set(matchId, match);

                // Clean up both players from matching
                await this.cleanupMatch(player.userId);
                await this.cleanupMatch(opponent.userId);

                this.logger.log(`[MatchFound] ${player.userName} vs ${opponent.userName} (Stage ${currentStage})`);
            } else if (currentStage === 3) {
                // Create bot match
                const bot = this.botSystem.createBot(player);
                const matchId = uuidv4();
                const match: MatchResult = {
                    matchId,
                    player1: player,
                    player2: bot,
                    createdAt: Date.now(),
                    stage: 3
                };

                matches.push(match);
                this.activeMatches.set(matchId, match);

                // Clean up player from matching
                await this.cleanupMatch(player.userId);

                this.logger.log(`[MatchFound] ${player.userName} vs Bot ${bot.userName} (Stage 3)`);
            }
        }

        return matches;
    }

    /**
     * Clean up match state for a player
     */
    private async cleanupMatch(userId: string): Promise<void> {
        await this.queueManager.removeFromQueue(userId);
        this.playerStage.delete(userId);
        await this.redis.del(`match:${userId}`);
    }

    /**
     * Handle player disconnect
     */
    async handleDisconnect(userId: string): Promise<void> {
        await this.cleanupMatch(userId);
        this.logger.log(`[MatchDisconnect] User ${userId} disconnected during matching`);
    }

    /**
     * Get active match
     */
    getActiveMatch(matchId: string): MatchResult | undefined {
        return this.activeMatches.get(matchId);
    }

    /**
     * Remove active match
     */
    removeActiveMatch(matchId: string): void {
        this.activeMatches.delete(matchId);
    }

    /**
     * Get statistics
     */
    async getStats(): Promise<{ stage1: number; stage2: number; stage3: number; active: number }> {
        const stage1 = await this.queueManager.getQueueSize(1);
        const stage2 = await this.queueManager.getQueueSize(2);
        const stage3 = await this.queueManager.getQueueSize(3);

        return {
            stage1,
            stage2,
            stage3,
            active: this.activeMatches.size
        };
    }

    /**
     * Get queue size for specific stage
     */
    async getQueueSize(stage: MatchStage): Promise<number> {
        return await this.queueManager.getQueueSize(stage);
    }
}
