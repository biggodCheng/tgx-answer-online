import {
    DamageCalculationParams,
    COMBO_MULTIPLIERS,
    BATTLE_CONFIG,
    AnswerResult
} from "../types/Battle";

/**
 * Calculate damage based on base damage, speed, and combo
 * Formula: (baseDamage × 50%) + (speed × 20%) + (combo × 30%)
 */
export function calculateDamage(params: DamageCalculationParams): number {
    const { baseDamage, speed, combo } = params;

    // Calculate weighted damage
    const damage = (baseDamage * 0.5) + (speed * 0.2) + (combo * 0.3);

    return Math.round(damage);
}

/**
 * Get combo multiplier based on consecutive correct answers
 * Returns: 1.0x → 1.2x → 1.4x → 1.6x (max)
 */
export function getComboMultiplier(consecutiveCorrect: number): number {
    const index = Math.min(consecutiveCorrect, COMBO_MULTIPLIERS.length - 1);
    return COMBO_MULTIPLIERS[index];
}

/**
 * Calculate answer result with damage, combo, and score
 */
export function calculateAnswerResult(params: {
    correct: boolean;
    answerTime: number;
    consecutiveCorrect: number;
    baseDamage?: number;
}): AnswerResult {
    const { correct, answerTime, consecutiveCorrect, baseDamage = BATTLE_CONFIG.BASE_DAMAGE } = params;

    // Calculate speed bonus (faster = more damage)
    // Max speed bonus at 0.5s, minimum at 15s
    const maxSpeedBonus = 30;
    const speedRatio = Math.max(0, 1 - (answerTime - BATTLE_CONFIG.MIN_ANSWER_TIME) / (BATTLE_CONFIG.DEFAULT_QUESTION_TIME * 1000 - BATTLE_CONFIG.MIN_ANSWER_TIME));
    const speedBonus = Math.round(speedRatio * maxSpeedBonus);

    // Calculate combo and damage
    let newConsecutiveCorrect = consecutiveCorrect;
    let comboMultiplier = 1.0;

    if (correct) {
        newConsecutiveCorrect++;
        comboMultiplier = getComboMultiplier(newConsecutiveCorrect);
    } else {
        newConsecutiveCorrect = 0;
        comboMultiplier = 1.0;
    }

    // Calculate damage
    const damage = calculateDamage({
        baseDamage,
        speed: correct ? speedBonus : 0,
        combo: correct ? newConsecutiveCorrect * 5 : 0
    });

    // Calculate score (damage * multiplier)
    const score = correct ? Math.round(damage * comboMultiplier) : 0;

    return {
        correct,
        damage,
        combo: newConsecutiveCorrect,
        score,
        comboMultiplier,
        answerTime
    };
}

/**
 * Calculate battle settlement scores
 */
export function calculateBattleScores(params: {
    player1Score: number;
    player2Score: number;
}): {
    player1Result: 'victory' | 'defeat';
    player2Result: 'victory' | 'defeat';
    player1Points: number;
    player2Points: number;
} {
    const { player1Score, player2Score } = params;

    const player1Wins = player1Score > player2Score;
    const isTie = player1Score === player2Score;

    // In case of tie, both get defeat points
    return {
        player1Result: isTie ? 'defeat' : (player1Wins ? 'victory' : 'defeat'),
        player2Result: isTie ? 'defeat' : (player1Wins ? 'defeat' : 'victory'),
        player1Points: (player1Wins && !isTie) ? BATTLE_CONFIG.VICTORY_POINTS : BATTLE_CONFIG.DEFEAT_POINTS,
        player2Points: (!player1Wins && !isTie) ? BATTLE_CONFIG.VICTORY_POINTS : BATTLE_CONFIG.DEFEAT_POINTS
    };
}

/**
 * Validate answer time
 */
export function isValidAnswerTime(answerTime: number): boolean {
    return answerTime >= BATTLE_CONFIG.MIN_ANSWER_TIME &&
           answerTime <= BATTLE_CONFIG.DEFAULT_QUESTION_TIME * 1000;
}
