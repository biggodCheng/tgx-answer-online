import { tgxUIController } from '../core_tgx/tgx';
import { GameUILayers } from '../scripts/GameUILayers';
import { Layout_WrongQuestionsUI } from './Layout_WrongQuestionsUI';

/**
 * Wrong Question Entry
 */
interface WrongQuestionEntry {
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
 * Filter Types
 */
type FilterType = 'all' | 'high' | 'medium' | 'low' | 'reviewed';

/**
 * WrongQuestionsUI - Displays and manages player's wrong questions for practice
 */
export class WrongQuestionsUI extends tgxUIController {
    private _currentFilter: FilterType = 'all';
    private _currentPage: number = 1;
    private _pageSize: number = 20;
    private _wrongQuestions: WrongQuestionEntry[] = [];
    private _totalQuestions: number = 0;
    private _currentQuestion: WrongQuestionEntry | null = null;
    private _isPracticeMode: boolean = false;

    // Statistics
    private _stats = {
        totalWrongQuestions: 0,
        highPriorityCount: 0,
        mediumPriorityCount: 0,
        lowPriorityCount: 0,
        reviewedCount: 0,
        unreviewedCount: 0
    };

    constructor() {
        super('ui_wrong_questions/wrong_questions', GameUILayers.POPUP, Layout_WrongQuestionsUI);
    }

    protected onCreated(): void {
        const layout = this.layout as Layout_WrongQuestionsUI;

        // Setup filter tabs
        this._setupFilterTabs(layout);

        // Setup navigation buttons
        this._setupNavigationButtons(layout);

        // Setup practice mode buttons
        this._setupPracticeModeButtons(layout);

        // Load initial data
        this._loadWrongQuestions();
        this._loadStatistics();
    }

    private _setupFilterTabs(layout: Layout_WrongQuestionsUI): void {
        if (layout.btnTabAll) {
            this.onButtonEvent(layout.btnTabAll, () => this._switchFilter('all'));
        }
        if (layout.btnTabHigh) {
            this.onButtonEvent(layout.btnTabHigh, () => this._switchFilter('high'));
        }
        if (layout.btnTabMedium) {
            this.onButtonEvent(layout.btnTabMedium, () => this._switchFilter('medium'));
        }
        if (layout.btnTabLow) {
            this.onButtonEvent(layout.btnTabLow, () => this._switchFilter('low'));
        }
        if (layout.btnTabReviewed) {
            this.onButtonEvent(layout.btnTabReviewed, () => this._switchFilter('reviewed'));
        }
    }

    private _setupNavigationButtons(layout: Layout_WrongQuestionsUI): void {
        if (layout.btnClose) {
            this.onButtonEvent(layout.btnClose, () => this.hide());
        }
        if (layout.btnPrevPage) {
            this.onButtonEvent(layout.btnPrevPage, () => this._previousPage());
        }
        if (layout.btnNextPage) {
            this.onButtonEvent(layout.btnNextPage, () => this._nextPage());
        }
    }

    private _setupPracticeModeButtons(layout: Layout_WrongQuestionsUI): void {
        if (layout.btnStartPractice) {
            this.onButtonEvent(layout.btnStartPractice, () => this._togglePracticeMode());
        }
        if (layout.btnCloseDetail) {
            this.onButtonEvent(layout.btnCloseDetail, () => this._closeQuestionDetail());
        }
        if (layout.btnMarkReviewed) {
            this.onButtonEvent(layout.btnMarkReviewed, () => this._markAsReviewed());
        }

        // Setup answer options for practice mode
        if (layout.btnOption1) {
            this.onButtonEvent(layout.btnOption1, () => this._submitAnswer(0));
        }
        if (layout.btnOption2) {
            this.onButtonEvent(layout.btnOption2, () => this._submitAnswer(1));
        }
        if (layout.btnOption3) {
            this.onButtonEvent(layout.btnOption3, () => this._submitAnswer(2));
        }
        if (layout.btnOption4) {
            this.onButtonEvent(layout.btnOption4, () => this._submitAnswer(3));
        }
    }

    private _switchFilter(filter: FilterType): void {
        if (this._currentFilter === filter) {
            return;
        }

        this._currentFilter = filter;
        this._currentPage = 1;
        this._updateFilterButtons();
        this._loadWrongQuestions();
    }

    private _updateFilterButtons(): void {
        const layout = this.layout as Layout_WrongQuestionsUI;

        // Update button states to reflect current filter
        // This would typically update visual states of buttons

        console.log(`Current filter: ${this._currentFilter}`);
    }

    private async _loadWrongQuestions(): Promise<void> {
        const layout = this.layout as Layout_WrongQuestionsUI;

        // Show loading
        if (layout.loadingNode) {
            layout.loadingNode.active = true;
        }

        try {
            const offset = (this._currentPage - 1) * this._pageSize;

            // Call API to get wrong questions
            const response = await this._fetchWrongQuestionsFromServer({
                filter: this._currentFilter,
                limit: this._pageSize,
                offset
            });

            if (response.success && response.mistakes) {
                this._wrongQuestions = response.mistakes;
                this._totalQuestions = response.total || 0;
                this._updateQuestionList();
            }

        } catch (error) {
            console.error('Failed to load wrong questions:', error);
            this._showError();
        } finally {
            // Hide loading
            if (layout.loadingNode) {
                layout.loadingNode.active = false;
            }
        }
    }

    private async _fetchWrongQuestionsFromServer(params: {
        filter: FilterType;
        limit: number;
        offset: number;
    }): Promise<{ success: boolean; mistakes?: WrongQuestionEntry[]; total?: number }> {
        // Placeholder - implement actual API call
        return {
            success: true,
            mistakes: [],
            total: 0
        };
    }

    private async _loadStatistics(): Promise<void> {
        const layout = this.layout as Layout_WrongQuestionsUI;

        try {
            const response = await this._fetchStatisticsFromServer();

            if (response.success && response.stats) {
                this._stats = response.stats;
                this._updateStatisticsDisplay();
            }
        } catch (error) {
            console.error('Failed to load statistics:', error);
        }
    }

    private async _fetchStatisticsFromServer(): Promise<{ success: boolean; stats?: any }> {
        // Placeholder - implement actual API call
        return {
            success: true,
            stats: this._stats
        };
    }

    private _updateQuestionList(): void {
        const layout = this.layout as Layout_WrongQuestionsUI;

        if (!layout.questionList) {
            return;
        }

        // Clear existing content
        // This would typically clear the scroll view's content node

        // Check if empty
        if (this._wrongQuestions.length === 0) {
            if (layout.emptyStateNode) {
                layout.emptyStateNode.active = true;
            }
            return;
        }

        if (layout.emptyStateNode) {
            layout.emptyStateNode.active = false;
        }

        // Populate list with questions
        this._wrongQuestions.forEach((question, index) => {
            this._createQuestionEntry(question, index);
        });

        // Update pagination buttons
        this._updatePaginationButtons();
    }

    private _createQuestionEntry(question: WrongQuestionEntry, index: number): void {
        // Placeholder - implement actual node creation
        // This would typically create a prefab or node for each question entry

        const priority = this._getPriority(question.weight);
        console.log(`Question ${index}: Priority=${priority}, Weight=${question.weight}, Reviewed=${question.reviewed}`);
    }

    private _getPriority(weight: number): string {
        if (weight >= 2.0) return 'high';
        if (weight >= 1.5) return 'medium';
        return 'low';
    }

    private _updateStatisticsDisplay(): void {
        const layout = this.layout as Layout_WrongQuestionsUI;

        if (layout.lblTotalWrong) {
            layout.lblTotalWrong.string = this._stats.totalWrongQuestions.toString();
        }
        if (layout.lblHighPriority) {
            layout.lblHighPriority.string = this._stats.highPriorityCount.toString();
        }
        if (layout.lblMediumPriority) {
            layout.lblMediumPriority.string = this._stats.mediumPriorityCount.toString();
        }
        if (layout.lblLowPriority) {
            layout.lblLowPriority.string = this._stats.lowPriorityCount.toString();
        }
    }

    private _updatePaginationButtons(): void {
        const layout = this.layout as Layout_WrongQuestionsUI;

        const totalPages = Math.ceil(this._totalQuestions / this._pageSize);

        if (layout.btnPrevPage) {
            layout.btnPrevPage.interactable = this._currentPage > 1;
        }

        if (layout.btnNextPage) {
            layout.btnNextPage.interactable = this._currentPage < totalPages;
        }
    }

    private _previousPage(): void {
        if (this._currentPage > 1) {
            this._currentPage--;
            this._loadWrongQuestions();
        }
    }

    private _nextPage(): void {
        const totalPages = Math.ceil(this._totalQuestions / this._pageSize);
        if (this._currentPage < totalPages) {
            this._currentPage++;
            this._loadWrongQuestions();
        }
    }

    private _togglePracticeMode(): void {
        this._isPracticeMode = !this._isPracticeMode;

        const layout = this.layout as Layout_WrongQuestionsUI;
        if (layout.lblPracticeMode) {
            layout.lblPracticeMode.string = this._isPracticeMode ? 'Practice Mode: ON' : 'Practice Mode: OFF';
        }

        if (this._isPracticeMode) {
            this._startPracticeSession();
        }
    }

    private async _startPracticeSession(): Promise<void> {
        // Get a prioritized wrong question for practice
        const response = await this._fetchPrioritizedQuestion();

        if (response.success && response.questionId) {
            // Load the question details
            await this._loadQuestionForPractice(response.questionId);
        }
    }

    private async _fetchPrioritizedQuestion(): Promise<{ success: boolean; questionId?: string }> {
        // Placeholder - implement actual API call
        return {
            success: true,
            questionId: ''
        };
    }

    private async _loadQuestionForPractice(questionId: string): Promise<void> {
        // Find the question in our list
        const question = this._wrongQuestions.find(q => q.questionId === questionId);

        if (!question) {
            console.error('Question not found:', questionId);
            return;
        }

        this._currentQuestion = question;

        // Show question detail panel
        const layout = this.layout as Layout_WrongQuestionsUI;
        if (layout.questionDetailPanel) {
            layout.questionDetailPanel.active = true;
        }

        // Update consecutive correct display
        if (layout.lblConsecutiveCorrect) {
            layout.lblConsecutiveCorrect.string = `Consecutive Correct: ${question.consecutiveCorrect}/2`;
        }

        // Load question text and options
        // This would typically fetch the full question details from the server
        if (layout.lblQuestionText) {
            layout.lblQuestionText.string = `Question: ${questionId}`;
        }
    }

    private async _submitAnswer(answerIndex: number): Promise<void> {
        if (!this._currentQuestion) {
            return;
        }

        // Record the practice attempt
        const response = await this._recordPracticeAttempt({
            questionId: this._currentQuestion.questionId,
            isCorrect: answerIndex === 0 // Placeholder - actual implementation would check against correct answer
        });

        if (response.success && response.result) {
            const result = response.result;

            if (result.shouldRemove) {
                // Question mastered - remove from list
                this._wrongQuestions = this._wrongQuestions.filter(q => q.questionId !== this._currentQuestion!.questionId);
                this._closeQuestionDetail();

                // Load next question if in practice mode
                if (this._isPracticeMode) {
                    setTimeout(() => this._startPracticeSession(), 500);
                }
            } else {
                // Update consecutive correct count
                if (this._currentQuestion) {
                    this._currentQuestion.consecutiveCorrect = result.consecutiveCorrect;

                    const layout = this.layout as Layout_WrongQuestionsUI;
                    if (layout.lblConsecutiveCorrect) {
                        layout.lblConsecutiveCorrect.string = `Consecutive Correct: ${result.consecutiveCorrect}/2`;
                    }
                }
            }
        }
    }

    private async _recordPracticeAttempt(params: {
        questionId: string;
        isCorrect: boolean;
    }): Promise<{ success: boolean; result?: any }> {
        // Placeholder - implement actual API call
        return {
            success: true,
            result: {
                questionId: params.questionId,
                isCorrect: params.isCorrect,
                consecutiveCorrect: params.isCorrect ? 1 : 0,
                shouldRemove: false
            }
        };
    }

    private _closeQuestionDetail(): void {
        const layout = this.layout as Layout_WrongQuestionsUI;
        if (layout.questionDetailPanel) {
            layout.questionDetailPanel.active = false;
        }
        this._currentQuestion = null;
    }

    private async _markAsReviewed(): Promise<void> {
        if (!this._currentQuestion) {
            return;
        }

        // Mark as reviewed
        await this._markQuestionAsReviewed(this._currentQuestion.questionId);

        // Update local state
        this._currentQuestion.reviewed = true;

        // Refresh the list
        this._loadWrongQuestions();
        this._closeQuestionDetail();
    }

    private async _markQuestionAsReviewed(questionId: string): Promise<void> {
        // Placeholder - implement actual API call
        console.log(`Marking question ${questionId} as reviewed`);
    }

    private _showError(): void {
        const layout = this.layout as Layout_WrongQuestionsUI;

        if (layout.emptyStateNode) {
            layout.emptyStateNode.active = true;
        }

        console.error('Failed to load wrong questions');
    }

    /**
     * Public method to refresh the wrong questions list
     */
    public refresh(): void {
        this._loadWrongQuestions();
        this._loadStatistics();
    }
}
