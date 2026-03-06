import { query, queryOne } from '../database/db';

/**
 * Wrong Question Entry
 */
export interface WrongQuestionEntry {
    id: number;
    userId: number;
    questionId: string;
    wrongAnswer: string;
    wrongCount: number;
    lastWrongAt: Date;
    firstWrongAt: Date;
    consecutiveCorrect: number;
    weight: number;
    reviewed: boolean;
}

/**
 * Wrong Question Priority
 */
export type WrongQuestionPriority = 'high' | 'medium' | 'low';

/**
 * Weighted Question Selection
 */
export interface WeightedQuestion {
    questionId: string;
    weight: number;
    priority: WrongQuestionPriority;
}

/**
 * Wrong Question Practice Result
 */
export interface PracticeResult {
    questionId: string;
    isCorrect: boolean;
    consecutiveCorrect: number;
    shouldRemove: boolean;
}

/**
 * WrongQuestionService - Tracks and manages player's wrong questions
 * with weight-based priority for practice
 */
export class WrongQuestionService {
    private readonly WEIGHT_BASE = 1.0;
    private readonly WEIGHT_RECENCY_MULTIPLIER = 0.1;
    private readonly WEIGHT_FREQUENCY_MULTIPLIER = 0.5;
    private readonly CONSECUTIVE_CORRECT_TO_REMOVE = 2;

    private readonly PRIORITY_HIGH_THRESHOLD = 2.0;
    private readonly PRIORITY_MEDIUM_THRESHOLD = 1.5;

    private readonly WRONG_QUESTION_PROBABILITY = 0.4; // 40%

    /**
     * Add or update a wrong question
     */
    async addWrongQuestion(params: {
        userId: number;
        questionId: string;
        wrongAnswer: string;
    }): Promise<WrongQuestionEntry> {
        const { userId, questionId, wrongAnswer } = params;

        // Check if already exists
        const existing = await queryOne<any>(
            'SELECT * FROM mistake_questions WHERE user_id = ? AND question_id = ?',
            [userId, questionId]
        );

        if (existing) {
            // Update existing entry
            const now = new Date();
            const wrongCount = existing.wrong_count + 1;

            await query(
                `UPDATE mistake_questions
                 SET wrong_answer = ?, wrong_count = ?, last_wrong_at = ?, reviewed = FALSE
                 WHERE id = ?`,
                [wrongAnswer, wrongCount, now, existing.id]
            );

            // Recalculate weight
            const weight = this._calculateWeight({
                wrongCount,
                daysSinceWrong: 0
            });

            await query(
                'UPDATE mistake_questions SET weight = ? WHERE id = ?',
                [weight, existing.id]
            );

            return {
                id: existing.id,
                userId,
                questionId,
                wrongAnswer,
                wrongCount,
                lastWrongAt: now,
                firstWrongAt: existing.first_wrong_at,
                consecutiveCorrect: 0,
                weight,
                reviewed: false
            };
        } else {
            // Create new entry
            const now = new Date();
            const weight = this._calculateWeight({
                wrongCount: 1,
                daysSinceWrong: 0
            });

            const result = await queryOne<any>(
                `INSERT INTO mistake_questions
                 (user_id, question_id, wrong_answer, wrong_count, last_wrong_at, first_wrong_at, weight, reviewed)
                 VALUES (?, ?, ?, 1, ?, ?, ?, FALSE)`,
                [userId, questionId, wrongAnswer, now, now, weight]
            );

            return {
                id: result.insertId,
                userId,
                questionId,
                wrongAnswer,
                wrongCount: 1,
                lastWrongAt: now,
                firstWrongAt: now,
                consecutiveCorrect: 0,
                weight,
                reviewed: false
            };
        }
    }

    /**
     * Calculate question weight based on recency and frequency
     * Formula: weight = 1.0 + (daysSinceWrong * 0.1) + (wrongCount * 0.5)
     */
    private _calculateWeight(params: {
        wrongCount: number;
        daysSinceWrong: number;
    }): number {
        const { wrongCount, daysSinceWrong } = params;

        return this.WEIGHT_BASE +
               (daysSinceWrong * this.WEIGHT_RECENCY_MULTIPLIER) +
               (wrongCount * this.WEIGHT_FREQUENCY_MULTIPLIER);
    }

    /**
     * Get priority category based on weight
     */
    private _getPriority(weight: number): WrongQuestionPriority {
        if (weight >= this.PRIORITY_HIGH_THRESHOLD) {
            return 'high';
        } else if (weight >= this.PRIORITY_MEDIUM_THRESHOLD) {
            return 'medium';
        }
        return 'low';
    }

    /**
     * Get all wrong questions for a user
     */
    async getWrongQuestions(params: {
        userId: number;
        reviewedOnly?: boolean;
        limit?: number;
        offset?: number;
    }): Promise<WrongQuestionEntry[]> {
        const { userId, reviewedOnly, limit = 100, offset = 0 } = params;

        let sql = `
            SELECT id, user_id, question_id, wrong_answer, wrong_count,
                   last_wrong_at, first_wrong_at, consecutive_correct, weight, reviewed
            FROM mistake_questions
            WHERE user_id = ?
        `;
        const params_sql: any[] = [userId];

        if (reviewedOnly !== undefined) {
            sql += ' AND reviewed = ?';
            params_sql.push(reviewedOnly);
        }

        sql += ' ORDER BY weight DESC, last_wrong_at DESC LIMIT ? OFFSET ?';
        params_sql.push(limit, offset);

        const rows = await query<any>(sql, params_sql);

        return rows.map(row => ({
            id: row.id,
            userId: row.user_id,
            questionId: row.question_id,
            wrongAnswer: row.wrong_answer,
            wrongCount: row.wrong_count,
            lastWrongAt: row.last_wrong_at,
            firstWrongAt: row.first_wrong_at,
            consecutiveCorrect: row.consecutive_correct || 0,
            weight: row.weight || 0,
            reviewed: Boolean(row.reviewed)
        }));
    }

    /**
     * Get weighted questions for matching
     * Returns prioritized questions based on wrong history
     */
    async getWeightedQuestions(params: {
        userId: number;
        limit?: number;
    }): Promise<WeightedQuestion[]> {
        const { userId, limit = 50 } = params;

        const wrongQuestions = await this.getWrongQuestions({
            userId,
            reviewedOnly: false,
            limit
        });

        return wrongQuestions.map(q => ({
            questionId: q.questionId,
            weight: q.weight,
            priority: this._getPriority(q.weight)
        }));
    }

    /**
     * Should select wrong question for match
     * Returns true 40% of the time if user has wrong questions
     */
    async shouldSelectWrongQuestion(userId: number): Promise<boolean> {
        // Check if user has wrong questions
        const count = await queryOne<any>(
            'SELECT COUNT(*) as count FROM mistake_questions WHERE user_id = ? AND reviewed = FALSE',
            [userId]
        );

        if (!count || count.count === 0) {
            return false;
        }

        // 40% probability
        return Math.random() < this.WRONG_QUESTION_PROBABILITY;
    }

    /**
     * Get a prioritized wrong question for practice
     * Uses probability based on priority: High 40%, Medium 25%, Low from normal pool
     */
    async getPrioritizedWrongQuestion(userId: number): Promise<string | null> {
        const weightedQuestions = await this.getWeightedQuestions({ userId });

        if (weightedQuestions.length === 0) {
            return null;
        }

        // Group by priority
        const high: string[] = [];
        const medium: string[] = [];
        const low: string[] = [];

        for (const q of weightedQuestions) {
            if (q.priority === 'high') {
                high.push(q.questionId);
            } else if (q.priority === 'medium') {
                medium.push(q.questionId);
            } else {
                low.push(q.questionId);
            }
        }

        // Select based on probability
        const rand = Math.random();

        if (rand < 0.4 && high.length > 0) {
            // 40% chance for high priority
            return high[Math.floor(Math.random() * high.length)];
        } else if (rand < 0.65 && medium.length > 0) {
            // 25% chance for medium priority
            return medium[Math.floor(Math.random() * medium.length)];
        } else if (low.length > 0) {
            // Remaining chance for low priority
            return low[Math.floor(Math.random() * low.length)];
        }

        // Fallback to any question
        return weightedQuestions[Math.floor(Math.random() * weightedQuestions.length)].questionId;
    }

    /**
     * Record practice attempt
     * Returns true if question should be removed (2 consecutive correct)
     */
    async recordPracticeAttempt(params: {
        userId: number;
        questionId: string;
        isCorrect: boolean;
    }): Promise<PracticeResult> {
        const { userId, questionId, isCorrect } = params;

        const entry = await queryOne<any>(
            'SELECT * FROM mistake_questions WHERE user_id = ? AND question_id = ?',
            [userId, questionId]
        );

        if (!entry) {
            return {
                questionId,
                isCorrect,
                consecutiveCorrect: 0,
                shouldRemove: false
            };
        }

        let newConsecutiveCorrect: number;
        let shouldRemove = false;

        if (isCorrect) {
            newConsecutiveCorrect = (entry.consecutive_correct || 0) + 1;

            // Check if should be removed
            if (newConsecutiveCorrect >= this.CONSECUTIVE_CORRECT_TO_REMOVE) {
                await query(
                    'DELETE FROM mistake_questions WHERE id = ?',
                    [entry.id]
                );
                shouldRemove = true;
            } else {
                await query(
                    'UPDATE mistake_questions SET consecutive_correct = ? WHERE id = ?',
                    [newConsecutiveCorrect, entry.id]
                );
            }
        } else {
            // Reset consecutive correct on wrong answer
            newConsecutiveCorrect = 0;
            const now = new Date();
            const newWrongCount = entry.wrong_count + 1;
            const newWeight = this._calculateWeight({
                wrongCount: newWrongCount,
                daysSinceWrong: 0
            });

            await query(
                `UPDATE mistake_questions
                 SET consecutive_correct = 0, wrong_count = ?, last_wrong_at = ?, weight = ?, reviewed = FALSE
                 WHERE id = ?`,
                [newWrongCount, now, newWeight, entry.id]
            );
        }

        return {
            questionId,
            isCorrect,
            consecutiveCorrect: newConsecutiveCorrect,
            shouldRemove
        };
    }

    /**
     * Mark question as reviewed
     */
    async markAsReviewed(params: {
        userId: number;
        questionId: string;
    }): Promise<boolean> {
        const { userId, questionId } = params;

        const result = await query(
            'UPDATE mistake_questions SET reviewed = TRUE WHERE user_id = ? AND question_id = ?',
            [userId, questionId]
        );

        return (result as any).affectedRows > 0;
    }

    /**
     * Get wrong question statistics for a user
     */
    async getStatistics(userId: number): Promise<{
        totalWrongQuestions: number;
        highPriorityCount: number;
        mediumPriorityCount: number;
        lowPriorityCount: number;
        reviewedCount: number;
        unreviewedCount: number;
    }> {
        const stats = await queryOne<any>(
            `SELECT
                COUNT(*) as total,
                SUM(CASE WHEN weight >= ? THEN 1 ELSE 0 END) as high_priority,
                SUM(CASE WHEN weight >= ? AND weight < ? THEN 1 ELSE 0 END) as medium_priority,
                SUM(CASE WHEN weight < ? THEN 1 ELSE 0 END) as low_priority,
                SUM(CASE WHEN reviewed = TRUE THEN 1 ELSE 0 END) as reviewed,
                SUM(CASE WHEN reviewed = FALSE THEN 1 ELSE 0 END) as unreviewed
             FROM mistake_questions
             WHERE user_id = ?`,
            [
                this.PRIORITY_HIGH_THRESHOLD,
                this.PRIORITY_MEDIUM_THRESHOLD,
                this.PRIORITY_HIGH_THRESHOLD,
                this.PRIORITY_MEDIUM_THRESHOLD,
                userId
            ]
        );

        return {
            totalWrongQuestions: stats.total || 0,
            highPriorityCount: stats.high_priority || 0,
            mediumPriorityCount: stats.medium_priority || 0,
            lowPriorityCount: stats.low_priority || 0,
            reviewedCount: stats.reviewed || 0,
            unreviewedCount: stats.unreviewed || 0
        };
    }

    /**
     * Clean up old wrong questions (optional, for data maintenance)
     */
    async cleanupOldQuestions(params: {
        userId: number;
        daysOld: number;
    }): Promise<number> {
        const { userId, daysOld } = params;

        const cutoffDate = new Date();
        cutoffDate.setDate(cutoffDate.getDate() - daysOld);

        const result = await query(
            `DELETE FROM mistake_questions
             WHERE user_id = ? AND first_wrong_at < ? AND consecutive_correct >= ?`,
            [userId, cutoffDate, this.CONSECUTIVE_CORRECT_TO_REMOVE]
        );

        return (result as any).affectedRows || 0;
    }

    /**
     * Batch update weights for all user's wrong questions
     * Should be called periodically (e.g., daily)
     */
    async updateAllWeights(userId: number): Promise<void> {
        const questions = await this.getWrongQuestions({ userId });

        for (const q of questions) {
            const daysSinceWrong = Math.floor(
                (Date.now() - q.lastWrongAt.getTime()) / (1000 * 60 * 60 * 24)
            );

            const newWeight = this._calculateWeight({
                wrongCount: q.wrongCount,
                daysSinceWrong
            });

            await query(
                'UPDATE mistake_questions SET weight = ? WHERE id = ?',
                [newWeight, q.id]
            );
        }
    }
}

// Export singleton instance
export const wrongQuestionService = new WrongQuestionService();
