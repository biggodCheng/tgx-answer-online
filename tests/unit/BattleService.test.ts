/**
 * Unit Tests for BattleService
 * Tests core battle logic, state management, and scoring
 */

import { expect } from 'chai';
import { BattleService } from '../../tgx-metaverse-server/src/services/BattleService';
import {
    BattleRoom,
    Question,
    AnswerResult
} from '../../tgx-metaverse-server/src/shared/protocols/quizPk/types/Battle';

describe('BattleService', () => {
    let battleService: BattleService;
    let testRoom: BattleRoom;
    let testQuestions: Question[];

    beforeEach(() => {
        battleService = new BattleService();

        // Create test questions
        testQuestions = [
            {
                id: 'q1',
                question: 'What is 2 + 2?',
                options: ['3', '4', '5', '6'],
                correctAnswer: 1,
                difficulty: 'easy',
                category: 'math'
            },
            {
                id: 'q2',
                question: 'What is the capital of France?',
                options: ['London', 'Berlin', 'Paris', 'Madrid'],
                correctAnswer: 2,
                difficulty: 'medium',
                category: 'geography'
            }
        ];

        // Create test room
        testRoom = battleService.createRoom({
            roomId: 'test-room-1',
            playerIds: ['player1', 'player2'],
            playerNames: ['Player One', 'Player Two'],
            mode: '1v1',
            questionCount: 2,
            questionTime: 30
        });
    });

    afterEach(() => {
        // Clean up
        battleService.cleanupInactiveRooms(0);
    });

    describe('createRoom', () => {
        it('should create a room with correct initial state', () => {
            expect(testRoom).to.exist;
            expect(testRoom.roomId).to.equal('test-room-1');
            expect(testRoom.players).to.have.lengthOf(2);
            expect(testRoom.battleState).to.equal('waiting');
            expect(testRoom.questionIndex).to.equal(0);
        });

        it('should initialize players with correct default values', () => {
            const player = testRoom.players[0];
            expect(player.playerId).to.equal('player1');
            expect(player.health).to.equal(100);
            expect(player.score).to.equal(0);
            expect(player.combo).to.equal(0);
        });

        it('should map players to room correctly', () => {
            const room = battleService.getRoomByPlayer('player1');
            expect(room).to.exist;
            expect(room?.roomId).to.equal('test-room-1');
        });
    });

    describe('startBattle', () => {
        it('should start battle and set first question', () => {
            const started = battleService.startBattle(testRoom.roomId, testQuestions);

            expect(started).to.be.true;
            const room = battleService.getRoom(testRoom.roomId);
            expect(room?.battleState).to.equal('answering');
            expect(room?.currentQuestion).to.deep.equal(testQuestions[0]);
        });

        it('should not start battle if already started', () => {
            battleService.startBattle(testRoom.roomId, testQuestions);
            const startedAgain = battleService.startBattle(testRoom.roomId, testQuestions);

            expect(startedAgain).to.be.false;
        });

        it('should not start battle if room does not exist', () => {
            const started = battleService.startBattle('invalid-room', testQuestions);
            expect(started).to.be.false;
        });
    });

    describe('submitAnswer', () => {
        beforeEach(() => {
            battleService.startBattle(testRoom.roomId, testQuestions);
        });

        it('should accept correct answer and update score', () => {
            const result = battleService.submitAnswer({
                roomId: testRoom.roomId,
                playerId: 'player1',
                questionId: 'q1',
                answerIndex: 1,
                answerTime: 5000
            });

            expect(result.success).to.be.true;
            expect(result.result?.correct).to.be.true;
            expect(result.result?.score).to.be.greaterThan(0);

            const room = battleService.getRoom(testRoom.roomId);
            const player = room?.players.find(p => p.playerId === 'player1');
            expect(player?.score).to.be.greaterThan(0);
        });

        it('should apply damage to opponent on correct answer', () => {
            const result = battleService.submitAnswer({
                roomId: testRoom.roomId,
                playerId: 'player1',
                questionId: 'q1',
                answerIndex: 1,
                answerTime: 5000
            });

            expect(result.success).to.be.true;
            expect(result.result?.damage).to.be.greaterThan(0);

            const room = battleService.getRoom(testRoom.roomId);
            const opponent = room?.players.find(p => p.playerId === 'player2');
            expect(opponent?.health).to.be.lessThan(100);
        });

        it('should reject incorrect answer', () => {
            const result = battleService.submitAnswer({
                roomId: testRoom.roomId,
                playerId: 'player1',
                questionId: 'q1',
                answerIndex: 0, // Wrong answer
                answerTime: 5000
            });

            expect(result.success).to.be.true;
            expect(result.result?.correct).to.be.false;
        });

        it('should not allow duplicate answers', () => {
            battleService.submitAnswer({
                roomId: testRoom.roomId,
                playerId: 'player1',
                questionId: 'q1',
                answerIndex: 1,
                answerTime: 5000
            });

            const duplicateResult = battleService.submitAnswer({
                roomId: testRoom.roomId,
                playerId: 'player1',
                questionId: 'q1',
                answerIndex: 2,
                answerTime: 6000
            });

            expect(duplicateResult.success).to.be.false;
            expect(duplicateResult.error).to.equal('Already answered');
        });

        it('should validate answer index range', () => {
            const result = battleService.submitAnswer({
                roomId: testRoom.roomId,
                playerId: 'player1',
                questionId: 'q1',
                answerIndex: 5, // Invalid index
                answerTime: 5000
            });

            expect(result.success).to.be.false;
            expect(result.error).to.equal('Invalid answer index');
        });
    });

    describe('endBattle', () => {
        it('should calculate battle results correctly', () => {
            battleService.startBattle(testRoom.roomId, testQuestions);

            // Submit answers
            battleService.submitAnswer({
                roomId: testRoom.roomId,
                playerId: 'player1',
                questionId: 'q1',
                answerIndex: 1,
                answerTime: 3000
            });

            const result = battleService.endBattle(testRoom.roomId);

            expect(result).to.exist;
            expect(result?.roomId).to.equal(testRoom.roomId);
            expect(result?.players).to.have.lengthOf(2);
            expect(result?.winnerId).to.exist;
        });

        it('should award victory points to winner', () => {
            battleService.startBattle(testRoom.roomId, testQuestions);

            const result = battleService.endBattle(testRoom.roomId);
            const winner = result?.players.find(p => p.playerId === result?.winnerId);

            expect(winner?.result).to.equal('victory');
            expect(winner?.pointsAwarded).to.be.greaterThan(0);
        });
    });

    describe('updateTimer', () => {
        beforeEach(() => {
            battleService.startBattle(testRoom.roomId, testQuestions);
        });

        it('should decrement timer', () => {
            const room = battleService.getRoom(testRoom.roomId);
            const initialTime = room?.questionTimer || 0;

            battleService.updateTimer(testRoom.roomId);

            const updatedRoom = battleService.getRoom(testRoom.roomId);
            expect(updatedRoom?.questionTimer).to.equal(initialTime - 1);
        });

        it('should end question when timer reaches zero', () => {
            const room = battleService.getRoom(testRoom.roomId);
            if (room) {
                room.questionTimer = 1;
            }

            const timerEnded = battleService.updateTimer(testRoom.roomId);

            expect(timerEnded).to.be.true;
        });
    });

    describe('leaveRoom', () => {
        it('should remove player from room', () => {
            const removed = battleService.leaveRoom(testRoom.roomId, 'player1');

            expect(removed).to.be.true;

            const room = battleService.getRoom(testRoom.roomId);
            expect(room?.players).to.have.lengthOf(1);
        });

        it('should delete room when no players remain', () => {
            battleService.leaveRoom(testRoom.roomId, 'player1');
            battleService.leaveRoom(testRoom.roomId, 'player2');

            const room = battleService.getRoom(testRoom.roomId);
            expect(room).to.be.undefined;
        });
    });

    describe('cleanupInactiveRooms', () => {
        it('should remove rooms older than maxAge', () => {
            // Create a room
            battleService.createRoom({
                roomId: 'old-room',
                playerIds: ['player3'],
                playerNames: ['Player Three'],
                mode: '1v1'
            });

            // Clean up rooms older than 0ms (all rooms)
            battleService.cleanupInactiveRooms(0);

            const room = battleService.getRoom('old-room');
            expect(room).to.be.undefined;
        });
    });
});
