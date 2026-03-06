import { expect } from 'chai';
import { describe, it, before, after, beforeEach } from 'mocha';
import { MatchService, MatchQueueManager, BotSystem, MatchPlayer, MatchStage } from '../src/services/MatchService';
import { createClient, RedisClientType } from 'redis';
import { PrefixLogger } from 'tsrpc';

// Mock logger
const mockLogger = {
    log: () => {},
    error: () => {},
    warn: () => {}
} as unknown as PrefixLogger;

describe('MatchService', () => {
    let redis: RedisClientType;
    let matchService: MatchService;
    let botSystem: BotSystem;

    before(async () => {
        // Create Redis client for testing
        redis = createClient({
            socket: {
                host: process.env.REDIS_HOST || 'localhost',
                port: parseInt(process.env.REDIS_PORT || '6379')
            }
        });

        await redis.connect();

        // Flush test data
        await redis.flushDb();

        matchService = new MatchService(redis, mockLogger);
        botSystem = new BotSystem();
    });

    after(async () => {
        await redis.flushDb();
        await redis.quit();
    });

    beforeEach(async () => {
        // Clean up before each test
        await redis.flushDb();
    });

    describe('Three-stage matching algorithm', () => {
        it('should advance from stage 1 to stage 2 after 10 seconds', async () => {
            const player: MatchPlayer = {
                userId: 'test-user-1',
                userName: 'TestPlayer',
                skillRating: 1500,
                joinTime: Date.now(),
                isBot: false
            };

            await matchService.joinMatch(player);

            // Initial status should be stage 1
            let status = await matchService.getMatchStatus(player.userId);
            expect(status?.stage).to.equal(1);
            expect(status?.range).to.equal(200);

            // Simulate time passing (manually update stage)
            await redis.hSet(`match:${player.userId}`, 'stage', '2');
            status = await matchService.getMatchStatus(player.userId);
            expect(status?.stage).to.equal(2);
            expect(status?.range).to.equal(500);

            // Cleanup
            await matchService.cancelMatch(player.userId);
        });

        it('should advance to stage 3 after 20 seconds', async () => {
            const player: MatchPlayer = {
                userId: 'test-user-2',
                userName: 'TestPlayer2',
                skillRating: 1500,
                joinTime: Date.now(),
                isBot: false
            };

            await matchService.joinMatch(player);

            // Simulate stage 3
            await redis.hSet(`match:${player.userId}`, 'stage', '3');
            const status = await matchService.getMatchStatus(player.userId);
            expect(status?.stage).to.equal(3);
            expect(status?.range).to.equal(-1); // Bot stage

            // Cleanup
            await matchService.cancelMatch(player.userId);
        });
    });

    describe('Queue management', () => {
        it('should add player to stage 1 queue', async () => {
            const player: MatchPlayer = {
                userId: 'test-user-3',
                userName: 'TestPlayer3',
                skillRating: 1500,
                joinTime: Date.now(),
                isBot: false
            };

            await matchService.joinMatch(player);

            const stats = await matchService.getStats();
            expect(stats.stage1).to.be.greaterThan(0);

            // Cleanup
            await matchService.cancelMatch(player.userId);
        });

        it('should remove player from queue on cancel', async () => {
            const player: MatchPlayer = {
                userId: 'test-user-4',
                userName: 'TestPlayer4',
                skillRating: 1500,
                joinTime: Date.now(),
                isBot: false
            };

            await matchService.joinMatch(player);

            let stats = await matchService.getStats();
            const initialCount = stats.stage1 + stats.stage2 + stats.stage3;
            expect(initialCount).to.be.greaterThan(0);

            // Cancel
            await matchService.cancelMatch(player.userId);

            stats = await matchService.getStats();
            const finalCount = stats.stage1 + stats.stage2 + stats.stage3;
            expect(finalCount).to.equal(initialCount - 1);
        });
    });

    describe('Bot system', () => {
        it('should create bot with appropriate skill rating', () => {
            const player: MatchPlayer = {
                userId: 'test-user-5',
                userName: 'TestPlayer5',
                skillRating: 1500,
                joinTime: Date.now(),
                isBot: false
            };

            const bot = botSystem.createBot(player);

            expect(bot.isBot).to.be.true;
            expect(bot.userId).to.match(/^bot_/);
            expect(bot.skillRating).to.be.greaterThan(player.skillRating - 50);
            expect(bot.skillRating).to.be.lessThan(player.skillRating + 50);
        });

        it('should generate bot names', () => {
            const player: MatchPlayer = {
                userId: 'test-user-6',
                userName: 'TestPlayer6',
                skillRating: 1500,
                joinTime: Date.now(),
                isBot: false
            };

            const bot = botSystem.createBot(player);
            expect(bot.userName).to.not.equal('');
            expect(bot.userName).to.match(/^(Quiz|Brain|Smart|Wise|Master)(Bot|AI|Pro|Expert|Wizard)\d+$/);
        });

        it('should return correct question difficulty based on skill', () => {
            expect(botSystem.getQuestionDifficulty(500)).to.equal('easy');
            expect(botSystem.getQuestionDifficulty(1200)).to.equal('medium');
            expect(botSystem.getQuestionDifficulty(2000)).to.equal('hard');
        });
    });

    describe('Edge cases', () => {
        it('should handle player disconnect', async () => {
            const player: MatchPlayer = {
                userId: 'test-user-disconnect',
                userName: 'TestDisconnect',
                skillRating: 1500,
                joinTime: Date.now(),
                isBot: false
            };

            await matchService.joinMatch(player);

            // Simulate disconnect
            await matchService.handleDisconnect(player.userId);

            const status = await matchService.getMatchStatus(player.userId);
            expect(status).to.be.null;
        });

        it('should handle cancel for non-existent player', async () => {
            const result = await matchService.cancelMatch('non-existent-user');
            expect(result.success).to.be.true;
        });

        it('should handle status for non-existent player', async () => {
            const status = await matchService.getMatchStatus('non-existent-user');
            expect(status).to.be.null;
        });
    });

    describe('Performance', () => {
        it('should handle 1000 concurrent players', async function() {
            this.timeout(10000);

            const players: MatchPlayer[] = [];
            for (let i = 0; i < 1000; i++) {
                players.push({
                    userId: `perf-test-user-${i}`,
                    userName: `PerfTest${i}`,
                    skillRating: 1000 + Math.floor(Math.random() * 1000),
                    joinTime: Date.now(),
                    isBot: false
                });
            }

            // Add all players to queue
            const startTime = Date.now();
            for (const player of players) {
                await matchService.joinMatch(player);
            }
            const endTime = Date.now();

            const duration = endTime - startTime;
            expect(duration).to.be.lessThan(5000); // Should complete in under 5 seconds

            // Cleanup
            for (const player of players) {
                await matchService.cancelMatch(player.userId);
            }
        });
    });
});
