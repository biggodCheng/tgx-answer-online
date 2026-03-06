/**
 * Battle Types for Quiz PK Game
 * Defines battle state, player info, questions, and results
 */

export interface Question {
    id: string;
    content: string;
    options: string[];
    correctAnswer: number; // 0-3 index
    difficulty: 'easy' | 'medium' | 'hard';
    category: string;
}

export interface BattlePlayer {
    playerId: string;
    nickname: string;
    health: number;
    maxHealth: number;
    combo: number;
    score: number;
    lastAnswerTime: number;
    consecutiveCorrect: number;
}

export interface BattleRoom {
    roomId: string;
    players: BattlePlayer[];
    currentQuestion: Question;
    questionIndex: number;
    totalQuestions: number;
    battleState: 'waiting' | 'answering' | 'result' | 'ended';
    questionTimer: number;
    maxQuestionTime: number;
    createdAt: number;
}

export interface BattleState {
    roomId: string;
    players: BattlePlayer[];
    currentQuestion: Question;
    questionIndex: number;
    questionTimer: number;
    battlePhase: 'answering' | 'result' | 'ended';
}

export interface AnswerResult {
    correct: boolean;
    damage: number;
    combo: number;
    score: number;
    comboMultiplier: number;
    answerTime: number;
}

export interface BattleResult {
    roomId: string;
    winnerId: string;
    players: BattlePlayerResult[];
    duration: number;
    endedAt: number;
}

export interface BattlePlayerResult {
    playerId: string;
    nickname: string;
    score: number;
    correctAnswers: number;
    maxCombo: number;
    result: 'victory' | 'defeat';
    pointsAwarded: number;
}

export interface DamageCalculationParams {
    baseDamage: number;
    speed: number;
    combo: number;
}

export const COMBO_MULTIPLIERS = [1.0, 1.2, 1.4, 1.6];

export const BATTLE_CONFIG = {
    DEFAULT_MAX_HEALTH: 100,
    DEFAULT_QUESTION_TIME: 15,
    DEFAULT_TOTAL_QUESTIONS: 10,
    BASE_DAMAGE: 20,
    MIN_ANSWER_TIME: 500, // ms
    VICTORY_POINTS: 15,
    DEFEAT_POINTS: 5,
    MAX_COMBO: 4
};
