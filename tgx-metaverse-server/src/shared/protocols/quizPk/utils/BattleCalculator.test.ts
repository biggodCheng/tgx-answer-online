import {
    calculateDamage,
    getComboMultiplier,
    calculateAnswerResult,
    calculateBattleScores,
    isValidAnswerTime
} from './BattleCalculator';
import { COMBO_MULTIPLIERS, BATTLE_CONFIG } from '../types/Battle';

describe('BattleCalculator', () => {
    describe('calculateDamage', () => {
        it('should calculate damage with correct formula', () => {
            const result = calculateDamage({
                baseDamage: 20,
                speed: 10,
                combo: 5
            });

            // Formula: (20 * 0.5) + (10 * 0.2) + (5 * 0.3) = 10 + 2 + 1.5 = 13.5 -> 14
            expect(result).toBe(14);
        });

        it('should handle zero values', () => {
            const result = calculateDamage({
                baseDamage: 0,
                speed: 0,
                combo: 0
            });

            expect(result).toBe(0);
        });

        it('should handle maximum values', () => {
            const result = calculateDamage({
                baseDamage: 100,
                speed: 30,
                combo: 20
            });

            // Formula: (100 * 0.5) + (30 * 0.2) + (20 * 0.3) = 50 + 6 + 6 = 62
            expect(result).toBe(62);
        });

        it('should prioritize base damage (50%)', () => {
            const result1 = calculateDamage({
                baseDamage: 100,
                speed: 0,
                combo: 0
            });

            const result2 = calculateDamage({
                baseDamage: 50,
                speed: 30,
                combo: 20
            });

            // Base damage should have more impact
            expect(result1).toBeGreaterThan(result2);
        });
    });

    describe('getComboMultiplier', () => {
        it('should return 1.0x for 0 consecutive correct', () => {
            const result = getComboMultiplier(0);
            expect(result).toBe(1.0);
        });

        it('should return 1.2x for 1 consecutive correct', () => {
            const result = getComboMultiplier(1);
            expect(result).toBe(1.2);
        });

        it('should return 1.4x for 2 consecutive correct', () => {
            const result = getComboMultiplier(2);
            expect(result).toBe(1.4);
        });

        it('should return 1.6x for 3+ consecutive correct', () => {
            const result3 = getComboMultiplier(3);
            const result10 = getComboMultiplier(10);

            expect(result3).toBe(1.6);
            expect(result10).toBe(1.6); // Should cap at 1.6x
        });

        it('should match COMBO_MULTIPLIERS array', () => {
            COMBO_MULTIPLIERS.forEach((multiplier, index) => {
                expect(getComboMultiplier(index)).toBe(multiplier);
            });
        });
    });

    describe('calculateAnswerResult', () => {
        it('should calculate correct answer result', () => {
            const result = calculateAnswerResult({
                correct: true,
                answerTime: 3000,
                consecutiveCorrect: 0,
                baseDamage: 20
            });

            expect(result.correct).toBe(true);
            expect(result.combo).toBe(1);
            expect(result.damage).toBeGreaterThan(0);
            expect(result.score).toBeGreaterThan(0);
            expect(result.comboMultiplier).toBe(1.2);
        });

        it('should reset combo on wrong answer', () => {
            const result = calculateAnswerResult({
                correct: false,
                answerTime: 3000,
                consecutiveCorrect: 5,
                baseDamage: 20
            });

            expect(result.correct).toBe(false);
            expect(result.combo).toBe(0);
            expect(result.comboMultiplier).toBe(1.0);
            expect(result.score).toBe(0);
        });

        it('should apply speed bonus for fast answers', () => {
            const fastResult = calculateAnswerResult({
                correct: true,
                answerTime: 500,
                consecutiveCorrect: 0,
                baseDamage: 20
            });

            const slowResult = calculateAnswerResult({
                correct: true,
                answerTime: 10000,
                consecutiveCorrect: 0,
                baseDamage: 20
            });

            expect(fastResult.damage).toBeGreaterThan(slowResult.damage);
        });

        it('should increase combo multiplier with consecutive correct', () => {
            const result1 = calculateAnswerResult({
                correct: true,
                answerTime: 3000,
                consecutiveCorrect: 0,
                baseDamage: 20
            });

            const result2 = calculateAnswerResult({
                correct: true,
                answerTime: 3000,
                consecutiveCorrect: 1,
                baseDamage: 20
            });

            expect(result2.comboMultiplier).toBeGreaterThan(result1.comboMultiplier);
        });

        it('should calculate score as damage * multiplier', () => {
            const result = calculateAnswerResult({
                correct: true,
                answerTime: 3000,
                consecutiveCorrect: 2,
                baseDamage: 20
            });

            expect(result.score).toBe(Math.round(result.damage * result.comboMultiplier));
        });
    });

    describe('calculateBattleScores', () => {
        it('should award victory points to winner', () => {
            const result = calculateBattleScores({
                player1Score: 100,
                player2Score: 50
            });

            expect(result.player1Result).toBe('victory');
            expect(result.player2Result).toBe('defeat');
            expect(result.player1Points).toBe(BATTLE_CONFIG.VICTORY_POINTS);
            expect(result.player2Points).toBe(BATTLE_CONFIG.DEFEAT_POINTS);
        });

        it('should handle defeat', () => {
            const result = calculateBattleScores({
                player1Score: 30,
                player2Score: 80
            });

            expect(result.player1Result).toBe('defeat');
            expect(result.player2Result).toBe('victory');
            expect(result.player1Points).toBe(BATTLE_CONFIG.DEFEAT_POINTS);
            expect(result.player2Points).toBe(BATTLE_CONFIG.VICTORY_POINTS);
        });

        it('should award defeat points to both on tie', () => {
            const result = calculateBattleScores({
                player1Score: 50,
                player2Score: 50
            });

            expect(result.player1Result).toBe('defeat');
            expect(result.player2Result).toBe('defeat');
            expect(result.player1Points).toBe(BATTLE_CONFIG.DEFEAT_POINTS);
            expect(result.player2Points).toBe(BATTLE_CONFIG.DEFEAT_POINTS);
        });

        it('should use correct point values', () => {
            const result = calculateBattleScores({
                player1Score: 100,
                player2Score: 0
            });

            expect(result.player1Points).toBe(15); // VICTORY_POINTS
            expect(result.player2Points).toBe(5);  // DEFEAT_POINTS
        });
    });

    describe('isValidAnswerTime', () => {
        it('should accept valid answer times', () => {
            expect(isValidAnswerTime(500)).toBe(true);
            expect(isValidAnswerTime(5000)).toBe(true);
            expect(isValidAnswerTime(15000)).toBe(true);
        });

        it('should reject too fast answers', () => {
            expect(isValidAnswerTime(100)).toBe(false);
            expect(isValidAnswerTime(0)).toBe(false);
            expect(isValidAnswerTime(-100)).toBe(false);
        });

        it('should reject too slow answers', () => {
            expect(isValidAnswerTime(16000)).toBe(false);
            expect(isValidAnswerTime(20000)).toBe(false);
        });

        it('should accept boundary values', () => {
            expect(isValidAnswerTime(BATTLE_CONFIG.MIN_ANSWER_TIME)).toBe(true);
            expect(isValidAnswerTime(BATTLE_CONFIG.DEFAULT_QUESTION_TIME * 1000)).toBe(true);
        });
    });

    describe('Integration tests', () => {
        it('should calculate complete battle flow', () => {
            let consecutiveCorrect = 0;
            let totalScore = 0;

            // Simulate 5 questions
            const answers = [true, true, false, true, true];
            const times = [2000, 3000, 5000, 1500, 4000];

            answers.forEach((correct, index) => {
                const result = calculateAnswerResult({
                    correct,
                    answerTime: times[index],
                    consecutiveCorrect,
                    baseDamage: 20
                });

                totalScore += result.score;
                consecutiveCorrect = result.combo;

                expect(result.correct).toBe(correct);
            });

            expect(totalScore).toBeGreaterThan(0);
        });

        it('should handle combo progression correctly', () => {
            let consecutiveCorrect = 0;
            const multipliers: number[] = [];

            // Simulate 5 correct answers in a row
            for (let i = 0; i < 5; i++) {
                const result = calculateAnswerResult({
                    correct: true,
                    answerTime: 2000,
                    consecutiveCorrect,
                    baseDamage: 20
                });

                multipliers.push(result.comboMultiplier);
                consecutiveCorrect = result.combo;
            }

            // Should progress: 1.2 -> 1.4 -> 1.6 -> 1.6 -> 1.6
            expect(multipliers[0]).toBe(1.2);
            expect(multipliers[1]).toBe(1.4);
            expect(multipliers[2]).toBe(1.6);
            expect(multipliers[3]).toBe(1.6);
            expect(multipliers[4]).toBe(1.6);
        });
    });
});
