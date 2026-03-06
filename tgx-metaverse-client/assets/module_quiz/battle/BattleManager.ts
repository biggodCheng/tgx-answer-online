import { _decorator, Component, Node } from 'cc';
import { BattleView } from './BattleView';
import { BattleServiceClient } from './BattleService';
import { Question, BattleResult } from '../../../tgx-metaverse-server/src/shared/protocols/quizPk/types/Battle';

/**
 * BattleManager - Orchestrates battle flow between BattleView and BattleService
 * Manages the complete battle lifecycle from matching to settlement
 */
@_decorator.ccclass('BattleManager')
export class BattleManager extends Component {
    @property({ tooltip: 'BattleView component reference' })
    battleView: BattleView = null;

    @property({ tooltip: 'Battle server URL' })
    battleServerUrl: string = 'ws://localhost:3000';

    // Service and state
    private _battleService: BattleServiceClient = null;
    private _currentQuestion: Question = null;
    private _questionStartTime: number = 0;
    private _isBattleActive: boolean = false;

    protected onLoad(): void {
        this._initializeBattleService();
        this._setupCallbacks();
    }

    protected onDestroy(): void {
        if (this._battleService) {
            this._battleService.disconnect();
        }
    }

    /**
     * Initialize battle service
     */
    private _initializeBattleService(): void {
        if (!this.battleView) {
            console.error('BattleView not assigned to BattleManager');
            return;
        }

        this._battleService = new BattleServiceClient(this.battleView);
        this._battleService.setupMessageListeners();
    }

    /**
     * Setup callbacks
     */
    private _setupCallbacks(): void {
        if (!this.battleView) {
            return;
        }

        // Answer submission callback
        this.battleView.onAnswerSubmit = (answerIndex: number, answerTime: number) => {
            this._onAnswerSubmitted(answerIndex, answerTime);
        };

        // Battle end callback
        this.battleView.onBattleEnd = () => {
            this._onBattleEnded();
        };
    }

    /**
     * Start battle after matching
     */
    public async startBattle(params: {
        roomId?: string;
        serverUrl?: string;
        questions?: Question[];
        mode?: '1v1' | '2v2';
    }): Promise<boolean> {
        const { roomId, serverUrl, questions, mode = '1v1' } = params;

        // Connect to server
        const url = serverUrl || this.battleServerUrl;
        const connected = await this._battleService.connect(url);

        if (!connected) {
            console.error('Failed to connect to battle server');
            return false;
        }

        // Join or create room
        if (roomId) {
            const joinResult = await this._battleService.joinRoom(roomId);
            if (!joinResult.success) {
                console.error('Failed to join battle room:', joinResult.error);
                return false;
            }
        } else {
            const createResult = await this._battleService.createRoom({ mode });
            if (!createResult.success) {
                console.error('Failed to create battle room:', createResult.error);
                return false;
            }
        }

        this._isBattleActive = true;

        // Start first question (simplified - would be triggered by server)
        if (questions && questions.length > 0) {
            this._startQuestion(questions[0], 0);
        }

        console.log('Battle started successfully');
        return true;
    }

    /**
     * Start a new question
     */
    private _startQuestion(question: Question, questionIndex: number): void {
        this._currentQuestion = question;
        this._questionStartTime = Date.now();

        if (this.battleView) {
            this.battleView.startQuestion(question, questionIndex);
        }
    }

    /**
     * Handle answer submitted by player
     */
    private async _onAnswerSubmitted(answerIndex: number, answerTime: number): void {
        if (!this._currentQuestion || !this._isBattleActive) {
            return;
        }

        // Submit to server
        const result = await this._battleService.submitAnswer({
            questionId: this._currentQuestion.id,
            answerIndex,
            answerTime
        });

        if (result.success && result.result) {
            // Show result on UI
            if (this.battleView) {
                this.battleView.showAnswerResult(result.result, false);
            }

            // Log performance
            const totalTime = Date.now() - this._questionStartTime;
            console.log(`Answer processed in ${totalTime}ms (target: <500ms)`);

            if (totalTime > 500) {
                console.warn('Answer processing exceeded 500ms target');
            }
        } else {
            console.error('Failed to submit answer:', result.error);
        }
    }

    /**
     * Handle battle ended
     */
    private _onBattleEnded(): void {
        this._isBattleActive = false;
        console.log('Battle ended');

        // Cleanup
        setTimeout(() => {
            if (this._battleService) {
                this._battleService.disconnect();
            }
        }, 5000);
    }

    /**
     * Force end battle (for testing or error handling)
     */
    public forceEndBattle(): void {
        if (this.battleView) {
            this.battleView.stopAnswering();
        }

        this._isBattleActive = false;

        if (this._battleService) {
            this._battleService.leaveRoom();
        }
    }

    /**
     * Get battle service (for external access)
     */
    public get battleService(): BattleServiceClient {
        return this._battleService;
    }

    /**
     * Check if battle is active
     */
    public get isBattleActive(): boolean {
        return this._isBattleActive;
    }
}
