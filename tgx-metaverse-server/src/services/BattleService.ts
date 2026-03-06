import {
    BattleRoom,
    BattlePlayer,
    BattleState,
    Question,
    AnswerResult,
    BattleResult,
    BattlePlayerResult,
    BATTLE_CONFIG
} from '../shared/protocols/quizPk/types/Battle';
import {
    calculateAnswerResult,
    calculateBattleScores
} from '../shared/protocols/quizPk/utils/BattleCalculator';
import { WrongQuestionService } from './WrongQuestionService';
import { LeaderboardService } from './LeaderboardService';

/**
 * BattleService - Manages battle rooms and real-time synchronization
 */
export class BattleService {
    private rooms: Map<string, BattleRoom> = new Map();
    private playerRoomMap: Map<string, string> = new Map(); // playerId -> roomId
    private questionCache: Map<string, Question[]> = new Map();
    private wrongQuestionService: WrongQuestionService | null = null;
    private leaderboardService: LeaderboardService | null = null;

    /**
     * Set services for integration
     */
    setServices(services: {
        wrongQuestionService?: WrongQuestionService;
        leaderboardService?: LeaderboardService;
    }): void {
        if (services.wrongQuestionService) {
            this.wrongQuestionService = services.wrongQuestionService;
        }
        if (services.leaderboardService) {
            this.leaderboardService = services.leaderboardService;
        }
    }

    /**
     * Create a new battle room
     */
    createRoom(params: {
        roomId: string;
        playerIds: string[];
        playerNames: string[];
        mode: '1v1' | '2v2';
        questionCount?: number;
        questionTime?: number;
    }): BattleRoom {
        const {
            roomId,
            playerIds,
            playerNames,
            mode,
            questionCount = BATTLE_CONFIG.DEFAULT_TOTAL_QUESTIONS,
            questionTime = BATTLE_CONFIG.DEFAULT_QUESTION_TIME
        } = params;

        // Initialize players
        const players: BattlePlayer[] = playerIds.map((playerId, index) => ({
            playerId,
            nickname: playerNames[index] || `Player${index + 1}`,
            health: BATTLE_CONFIG.DEFAULT_MAX_HEALTH,
            maxHealth: BATTLE_CONFIG.DEFAULT_MAX_HEALTH,
            combo: 0,
            score: 0,
            lastAnswerTime: 0,
            consecutiveCorrect: 0
        }));

        // Create room
        const room: BattleRoom = {
            roomId,
            players,
            currentQuestion: null,
            questionIndex: 0,
            totalQuestions: questionCount,
            battleState: 'waiting',
            questionTimer: questionTime,
            maxQuestionTime: questionTime,
            createdAt: Date.now()
        };

        this.rooms.set(roomId, room);

        // Map players to room
        playerIds.forEach(playerId => {
            this.playerRoomMap.set(playerId, roomId);
        });

        return room;
    }

    /**
     * Join an existing room
     */
    joinRoom(roomId: string, playerId: string, playerName: string): BattleRoom | null {
        const room = this.rooms.get(roomId);
        if (!room) {
            return null;
        }

        // Check if player already in room
        if (room.players.some(p => p.playerId === playerId)) {
            return room;
        }

        // Add player to room
        const newPlayer: BattlePlayer = {
            playerId,
            nickname: playerName,
            health: BATTLE_CONFIG.DEFAULT_MAX_HEALTH,
            maxHealth: BATTLE_CONFIG.DEFAULT_MAX_HEALTH,
            combo: 0,
            score: 0,
            lastAnswerTime: 0,
            consecutiveCorrect: 0
        };

        room.players.push(newPlayer);
        this.playerRoomMap.set(playerId, roomId);

        return room;
    }

    /**
     * Leave room
     */
    leaveRoom(roomId: string, playerId: string): boolean {
        const room = this.rooms.get(roomId);
        if (!room) {
            return false;
        }

        // Remove player from room
        const index = room.players.findIndex(p => p.playerId === playerId);
        if (index !== -1) {
            room.players.splice(index, 1);
            this.playerRoomMap.delete(playerId);

            // If no players left, delete room
            if (room.players.length === 0) {
                this.rooms.delete(roomId);
            }
        }

        return true;
    }

    /**
     * Get room by ID
     */
    getRoom(roomId: string): BattleRoom | undefined {
        return this.rooms.get(roomId);
    }

    /**
     * Get room by player ID
     */
    getRoomByPlayer(playerId: string): BattleRoom | undefined {
        const roomId = this.playerRoomMap.get(playerId);
        return roomId ? this.rooms.get(roomId) : undefined;
    }

    /**
     * Start battle - move from waiting to answering state
     */
    startBattle(roomId: string, questions: Question[]): boolean {
        const room = this.rooms.get(roomId);
        if (!room || room.battleState !== 'waiting') {
            return false;
        }

        // Cache questions for this room
        this.questionCache.set(roomId, questions);

        // Set first question
        room.currentQuestion = questions[0];
        room.questionIndex = 0;
        room.battleState = 'answering';
        room.questionTimer = room.maxQuestionTime;

        return true;
    }

    /**
     * Submit answer
     */
    submitAnswer(params: {
        roomId: string;
        playerId: string;
        questionId: string;
        answerIndex: number;
        answerTime: number;
    }): { success: boolean; result?: AnswerResult; opponentResult?: AnswerResult; error?: string } {
        const { roomId, playerId, questionId, answerIndex, answerTime } = params;
        const room = this.rooms.get(roomId);

        if (!room) {
            return { success: false, error: 'Room not found' };
        }

        if (room.battleState !== 'answering') {
            return { success: false, error: 'Not in answering phase' };
        }

        const player = room.players.find(p => p.playerId === playerId);
        if (!player) {
            return { success: false, error: 'Player not found' };
        }

        // Validate question
        if (!room.currentQuestion || room.currentQuestion.id !== questionId) {
            return { success: false, error: 'Question mismatch' };
        }

        // Check if answer index is valid
        if (answerIndex < 0 || answerIndex > 3) {
            return { success: false, error: 'Invalid answer index' };
        }

        // Check if already answered
        if (player.lastAnswerTime > 0) {
            return { success: false, error: 'Already answered' };
        }

        // Calculate answer result
        const isCorrect = answerIndex === room.currentQuestion.correctAnswer;
        const answerResult = calculateAnswerResult({
            correct: isCorrect,
            answerTime,
            consecutiveCorrect: player.consecutiveCorrect
        });

        // Track wrong question if answer is incorrect
        if (!isCorrect && this.wrongQuestionService) {
            // Try to add to wrong questions (async, don't await)
            this.wrongQuestionService.addWrongQuestion({
                userId: parseInt(playerId),
                questionId: room.currentQuestion.id,
                wrongAnswer: `Option ${answerIndex}`
            }).catch(err => {
                console.error('Failed to track wrong question:', err);
            });
        }

        // Update player state
        player.lastAnswerTime = answerTime;
        player.consecutiveCorrect = answerResult.combo;
        player.score += answerResult.score;

        // Apply damage to opponent
        const opponent = room.players.find(p => p.playerId !== playerId);
        let opponentResult: AnswerResult | undefined;

        if (opponent && answerResult.damage > 0) {
            opponent.health = Math.max(0, opponent.health - answerResult.damage);

            // Check if opponent has answered
            if (opponent.lastAnswerTime > 0) {
                // Get opponent's answer result
                const opponentCorrect = opponent.lastAnswerTime > 0; // Simplified
                opponentResult = calculateAnswerResult({
                    correct: opponentCorrect,
                    answerTime: opponent.lastAnswerTime,
                    consecutiveCorrect: opponent.consecutiveCorrect
                });
            }
        }

        // Check if all players answered
        const allAnswered = room.players.every(p => p.lastAnswerTime > 0);

        // Check if battle should end (health depleted or all questions answered)
        const shouldEndBattle = this._checkBattleEnd(room);

        if (allAnswered || shouldEndBattle) {
            if (shouldEndBattle || room.questionIndex >= room.totalQuestions - 1) {
                room.battleState = 'ended';
            } else {
                // Move to next question
                this._nextQuestion(room);
            }
        }

        return {
            success: true,
            result: answerResult,
            opponentResult
        };
    }

    /**
     * Get current battle state
     */
    getBattleState(roomId: string): BattleState | undefined {
        const room = this.rooms.get(roomId);
        if (!room) {
            return undefined;
        }

        return {
            roomId: room.roomId,
            players: room.players,
            currentQuestion: room.currentQuestion,
            questionIndex: room.questionIndex,
            questionTimer: room.questionTimer,
            battlePhase: room.battleState === 'waiting' ? 'answering' : room.battleState
        };
    }

    /**
     * Update question timer (called every second)
     */
    updateTimer(roomId: string): boolean {
        const room = this.rooms.get(roomId);
        if (!room || room.battleState !== 'answering') {
            return false;
        }

        room.questionTimer--;

        if (room.questionTimer <= 0) {
            // Time's up - auto-submit unanswered players
            room.players.forEach(player => {
                if (player.lastAnswerTime === 0) {
                    player.lastAnswerTime = room.maxQuestionTime * 1000;
                    player.consecutiveCorrect = 0; // Reset combo on timeout
                }
            });

            // Move to next question or end
            if (room.questionIndex >= room.totalQuestions - 1) {
                room.battleState = 'ended';
            } else {
                this._nextQuestion(room);
            }

            return true; // Timer ended
        }

        return false; // Timer still running
    }

    /**
     * End battle and calculate results
     */
    endBattle(roomId: string): BattleResult | null {
        const room = this.rooms.get(roomId);
        if (!room) {
            return null;
        }

        if (room.battleState !== 'ended') {
            room.battleState = 'ended';
        }

        // Calculate winner
        const sortedPlayers = [...room.players].sort((a, b) => b.score - a.score);
        const winner = sortedPlayers[0];
        const duration = Date.now() - room.createdAt;

        // Calculate player results
        const playerResults: BattlePlayerResult[] = room.players.map(player => {
            const isWinner = player.playerId === winner.playerId;
            const result: 'victory' | 'defeat' = isWinner ? 'victory' : 'defeat';
            const pointsAwarded = isWinner ? BATTLE_CONFIG.VICTORY_POINTS : BATTLE_CONFIG.DEFEAT_POINTS;

            // Calculate max combo achieved
            const maxCombo = player.score > 0 ? Math.floor(player.score / BATTLE_CONFIG.BASE_DAMAGE) : 0;

            return {
                playerId: player.playerId,
                nickname: player.nickname,
                score: player.score,
                correctAnswers: Math.floor(player.score / BATTLE_CONFIG.BASE_DAMAGE), // Approximation
                maxCombo,
                result,
                pointsAwarded
            };
        });

        const battleResult: BattleResult = {
            roomId: room.roomId,
            winnerId: winner.playerId,
            players: playerResults,
            duration,
            endedAt: Date.now()
        };

        // Update leaderboards for all players (async, don't await)
        if (this.leaderboardService) {
            playerResults.forEach(playerResult => {
                this.leaderboardService!.updateBattleStats({
                    playerId: playerResult.playerId,
                    nickname: playerResult.nickname,
                    score: playerResult.score,
                    isVictory: playerResult.result === 'victory'
                }).catch(err => {
                    console.error(`Failed to update leaderboard for player ${playerResult.playerId}:`, err);
                });
            });
        }

        // Clean up room after delay
        setTimeout(() => {
            this.rooms.delete(roomId);
            room.players.forEach(p => {
                this.playerRoomMap.delete(p.playerId);
            });
            this.questionCache.delete(roomId);
        }, 60000); // Keep for 1 minute for client to fetch results

        return battleResult;
    }

    /**
     * Check if battle should end
     */
    private _checkBattleEnd(room: BattleRoom): boolean {
        // Battle ends if any player's health reaches 0
        return room.players.some(p => p.health <= 0);
    }

    /**
     * Move to next question
     */
    private _nextQuestion(room: BattleRoom): void {
        const questions = this.questionCache.get(room.roomId);
        if (!questions || room.questionIndex >= questions.length - 1) {
            room.battleState = 'ended';
            return;
        }

        room.questionIndex++;
        room.currentQuestion = questions[room.questionIndex];
        room.questionTimer = room.maxQuestionTime;

        // Reset answer times
        room.players.forEach(p => {
            p.lastAnswerTime = 0;
        });
    }

    /**
     * Clean up inactive rooms
     */
    cleanupInactiveRooms(maxAge: number = 3600000): void {
        const now = Date.now();
        const roomsToDelete: string[] = [];

        this.rooms.forEach((room, roomId) => {
            if (now - room.createdAt > maxAge) {
                roomsToDelete.push(roomId);
            }
        });

        roomsToDelete.forEach(roomId => {
            const room = this.rooms.get(roomId);
            if (room) {
                room.players.forEach(p => {
                    this.playerRoomMap.delete(p.playerId);
                });
            }
            this.rooms.delete(roomId);
            this.questionCache.delete(roomId);
        });
    }
}

// Export singleton instance
export const battleService = new BattleService();
