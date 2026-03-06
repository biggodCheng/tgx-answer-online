import { _decorator, Component, Node, Label, Button, Vec3, Prefab, instantiate, UITransform, EventHandler, EventTouch, UIOpacity, tween, Tween } from 'cc';
import { ArcUIComponent } from '../ui_arc_game/ArcUIComponent';
const { ccclass, property } = _decorator;

/**
 * Battle Types
 */
interface Question {
    id: string;
    content: string;
    options: string[];
    correctAnswer: number;
    difficulty: 'easy' | 'medium' | 'hard';
    category: string;
}

interface BattlePlayer {
    playerId: string;
    nickname: string;
    health: number;
    maxHealth: number;
    combo: number;
    score: number;
    lastAnswerTime: number;
    consecutiveCorrect: number;
}

interface BattleState {
    roomId: string;
    players: BattlePlayer[];
    currentQuestion: Question;
    questionIndex: number;
    questionTimer: number;
    battlePhase: 'answering' | 'result' | 'ended';
}

interface AnswerResult {
    correct: boolean;
    damage: number;
    combo: number;
    score: number;
    comboMultiplier: number;
    answerTime: number;
}

/**
 * BattleView - Main battle interface with question answering flow
 * Implements 15s timer, 4-option buttons with drag-cancel, and battle settlement
 */
@ccclass('BattleView')
export class BattleView extends Component {
    @property({ tooltip: 'Arc UI Component reference' })
    arcUI: ArcUIComponent = null;

    @property({ tooltip: 'Question text label' })
    questionLabel: Label = null;

    @property({ tooltip: 'Option button container' })
    optionContainer: Node = null;

    @property({ tooltip: 'Option button prefab' })
    optionButtonPrefab: Prefab = null;

    @property({ tooltip: 'Combo multiplier label' })
    comboLabel: Label = null;

    @property({ tooltip: 'Score label' })
    scoreLabel: Label = null;

    @property({ tooltip: 'Settlement screen node' })
    settlementScreen: Node = null;

    @property({ tooltip: 'Timer label' })
    timerLabel: Label = null;

    // Battle state
    private _currentQuestion: Question = null;
    private _battleState: BattleState = null;
    private _selectedOptionIndex: number = -1;
    private _isAnswering: boolean = false;
    private _questionTimer: number = 15;
    private _optionButtons: Node[] = [];
    private _dragStartPos: Vec3 = new Vec3();
    private _isDragging: boolean = false;
    private _dragThreshold: number = 50; // Pixels to cancel drag

    // Callbacks
    public onAnswerSubmit: (answerIndex: number, answerTime: number) => void = null;
    public onBattleEnd: () => void = null;

    protected onLoad(): void {
        this._createOptionButtons();
        this._setupEventListeners();
    }

    protected start(): void {
        this._initializeUI();
    }

    protected update(deltaTime: number): void {
        if (this._isAnswering && this._questionTimer > 0) {
            this._questionTimer -= deltaTime;
            this._updateTimerDisplay();

            if (this._questionTimer <= 0) {
                this._onTimeOut();
            }
        }
    }

    /**
     * Initialize UI elements
     */
    private _initializeUI(): void {
        if (this.comboLabel) {
            this.comboLabel.string = 'Combo: 0x';
        }
        if (this.scoreLabel) {
            this.scoreLabel.string = 'Score: 0';
        }
        if (this.timerLabel) {
            this.timerLabel.string = '15';
        }

        // Hide settlement screen
        if (this.settlementScreen) {
            this.settlementScreen.active = false;
        }
    }

    /**
     * Create option buttons
     */
    private _createOptionButtons(): void {
        if (!this.optionContainer) {
            return;
        }

        this.optionContainer.removeAllChildren();
        this._optionButtons = [];

        for (let i = 0; i < 4; i++) {
            let button: Node;

            if (this.optionButtonPrefab) {
                button = instantiate(this.optionButtonPrefab);
            } else {
                // Create default button
                button = this._createDefaultButton(i);
            }

            button.setPosition(0, -100 - i * 80, 0);
            this.optionContainer.addChild(button);
            this._optionButtons.push(button);

            // Setup touch events for drag-cancel
            this._setupButtonDrag(button, i);
        }
    }

    /**
     * Create default option button
     */
    private _createDefaultButton(index: number): Node {
        const button = new Node(`Option_${index}`);

        // Add button component
        const buttonComp = button.addComponent(Button);
        buttonComp.transition = Button.Transition.SCALE;
        buttonComp.zoomScale = 0.9;

        // Add background
        const transform = button.addComponent(UITransform);
        transform.setContentSize(400, 60);

        // Add label
        const label = new Node('Label');
        const labelComp = label.addComponent(Label);
        labelComp.fontSize = 24;
        labelComp.lineHeight = 30;
        labelComp.overflow = Label.Overflow.CLAMP;
        labelComp.color = new anycolor.Color(255, 255, 255, 255);
        labelComp.string = `Option ${String.fromCharCode(65 + index)}`;
        label.setPosition(0, 0, 0);
        button.addChild(label);

        return button;
    }

    /**
     * Setup drag-cancel interaction for option button
     */
    private _setupButtonDrag(button: Node, index: number): void {
        button.on(Node.EventType.TOUCH_START, (event: EventTouch) => {
            if (!this._isAnswering) {
                return;
            }

            this._isDragging = true;
            this._dragStartPos.set(event.getUILocation().x, event.getUILocation().y, 0);
            this._selectedOptionIndex = index;

            // Visual feedback
            this._highlightButton(index, true);
        }, this);

        button.on(Node.EventType.TOUCH_MOVE, (event: EventTouch) => {
            if (!this._isDragging || this._selectedOptionIndex !== index) {
                return;
            }

            const currentPos = new Vec3(event.getUILocation().x, event.getUILocation().y, 0);
            const distance = Vec3.distance(currentPos, this._dragStartPos);

            // Check if dragged beyond threshold
            if (distance > this._dragThreshold) {
                this._cancelSelection();
            }
        }, this);

        button.on(Node.EventType.TOUCH_END, (event: EventTouch) => {
            if (!this._isDragging || this._selectedOptionIndex !== index) {
                return;
            }

            this._isDragging = false;

            // Check if still within threshold
            const currentPos = new Vec3(event.getUILocation().x, event.getUILocation().y, 0);
            const distance = Vec3.distance(currentPos, this._dragStartPos);

            if (distance <= this._dragThreshold) {
                // Confirm selection
                this._submitAnswer(index);
            } else {
                this._cancelSelection();
            }
        }, this);

        button.on(Node.EventType.TOUCH_CANCEL, () => {
            if (this._selectedOptionIndex === index) {
                this._cancelSelection();
            }
        }, this);
    }

    /**
     * Highlight option button
     */
    private _highlightButton(index: number, highlight: boolean): void {
        if (index < 0 || index >= this._optionButtons.length) {
            return;
        }

        const button = this._optionButtons[index];
        const opacity = button.getComponent(UIOpacity);

        if (opacity) {
            tween(opacity)
                .to(0.2, { opacity: highlight ? 180 : 255 })
                .start();
        }
    }

    /**
     * Cancel selection
     */
    private _cancelSelection(): void {
        if (this._selectedOptionIndex >= 0) {
            this._highlightButton(this._selectedOptionIndex, false);
        }
        this._selectedOptionIndex = -1;
        this._isDragging = false;
    }

    /**
     * Submit answer
     */
    private _submitAnswer(answerIndex: number): void {
        if (!this._isAnswering || !this._currentQuestion) {
            return;
        }

        const answerTime = Math.round((15 - this._questionTimer) * 1000);
        this._isAnswering = false;

        // Highlight selected button
        this._highlightButton(answerIndex, true);

        // Call callback
        if (this.onAnswerSubmit) {
            this.onAnswerSubmit(answerIndex, answerTime);
        }

        // Reset selection after delay
        this.scheduleOnce(() => {
            this._cancelSelection();
        }, 0.5);
    }

    /**
     * Handle timeout
     */
    private _onTimeOut(): void {
        if (!this._isAnswering) {
            return;
        }

        this._isAnswering = false;

        // Auto-submit with no answer (timeout penalty)
        if (this.onAnswerSubmit) {
            this.onAnswerSubmit(-1, 15000); // -1 indicates timeout
        }
    }

    /**
     * Update timer display
     */
    private _updateTimerDisplay(): void {
        const seconds = Math.ceil(this._questionTimer);

        if (this.timerLabel) {
            this.timerLabel.string = seconds.toString();

            // Change color when time is low
            const labelColor = seconds <= 5
                ? new anycolor.Color(255, 50, 50, 255) // Red
                : new anycolor.Color(255, 255, 255, 255); // White

            this.timerLabel.color = labelColor;
        }

        // Update ArcUI if available
        if (this.arcUI) {
            // Note: ArcUI countdown is handled by its update method
        }
    }

    /**
     * Setup event listeners
     */
    private _setupEventListeners(): void {
        // Additional event listeners can be added here
    }

    /**
     * Start battle with new question
     */
    public startQuestion(question: Question, questionIndex: number): void {
        this._currentQuestion = question;
        this._isAnswering = true;
        this._questionTimer = 15;

        // Update question text
        if (this.questionLabel) {
            this.questionLabel.string = `${questionIndex + 1}. ${question.content}`;
        }

        // Update option buttons
        question.options.forEach((option, index) => {
            if (index < this._optionButtons.length) {
                const button = this._optionButtons[index];
                const label = button.getComponentInChildren(Label);

                if (label) {
                    label.string = `${String.fromCharCode(65 + index)}. ${option}`;
                }

                // Reset button state
                this._highlightButton(index, false);
            }
        });

        // Update ArcUI
        if (this.arcUI) {
            this.arcUI.setQuestionText(question.content);
            this.arcUI.resetCountdown();
            this.arcUI.startCountdown();
        }

        // Update timer display
        this._updateTimerDisplay();
    }

    /**
     * Update battle state from server
     */
    public updateBattleState(state: BattleState): void {
        this._battleState = state;

        // Update player info
        if (state.players && state.players.length >= 2) {
            const selfPlayer = state.players[0];
            const opponentPlayer = state.players[1];

            // Update ArcUI health bars
            if (this.arcUI) {
                this.arcUI.setHP(false, selfPlayer.health, selfPlayer.maxHealth);
                this.arcUI.setHP(true, opponentPlayer.health, opponentPlayer.maxHealth);
            }

            // Update combo and score
            if (this.comboLabel) {
                this.comboLabel.string = `Combo: ${selfPlayer.combo}x`;
            }

            if (this.scoreLabel) {
                this.scoreLabel.string = `Score: ${selfPlayer.score}`;
            }
        }
    }

    /**
     * Show answer result
     */
    public showAnswerResult(result: AnswerResult, isOpponent: boolean): void {
        // Update combo display
        if (this.comboLabel && !isOpponent) {
            this.comboLabel.string = `Combo: ${result.combo}x`;
        }

        // Show damage on ArcUI
        if (this.arcUI && result.damage > 0) {
            this.arcUI.showDamage(result.damage, isOpponent);
        }

        // Visual feedback for correct/wrong answer
        if (!isOpponent && this._selectedOptionIndex >= 0) {
            const button = this._optionButtons[this._selectedOptionIndex];
            if (button) {
                const label = button.getComponentInChildren(Label);
                if (label) {
                    label.color = result.correct
                        ? new anycolor.Color(100, 255, 100, 255) // Green
                        : new anycolor.Color(255, 100, 100, 255); // Red
                }
            }
        }
    }

    /**
     * Show settlement screen
     */
    public showSettlement(result: any): void {
        if (!this.settlementScreen) {
            return;
        }

        this.settlementScreen.active = true;

        // Find settlement UI elements
        const resultLabel = this.settlementScreen.getChildByName('ResultLabel')?.getComponent(Label);
        const scoreLabel = this.settlementScreen.getChildByName('ScoreLabel')?.getComponent(Label);
        const pointsLabel = this.settlementScreen.getChildByName('PointsLabel')?.getComponent(Label);

        // Update settlement UI (simplified)
        if (resultLabel) {
            const playerResult = result.players.find((p: any) => p.result === 'victory');
            resultLabel.string = playerResult ? 'VICTORY!' : 'DEFEAT';
            resultLabel.color = playerResult
                ? new anycolor.Color(255, 215, 0, 255) // Gold
                : new anycolor.Color(150, 150, 150, 255); // Gray
        }

        if (scoreLabel) {
            const totalScore = result.players.reduce((sum: number, p: any) => sum + p.score, 0);
            scoreLabel.string = `Total Score: ${totalScore}`;
        }

        if (pointsLabel) {
            // Find current player's result
            const playerResult = result.players[0]; // Simplified
            pointsLabel.string = `Points Awarded: +${playerResult.pointsAwarded}`;
        }
    }

    /**
     * Reset battle view
     */
    public reset(): void {
        this._currentQuestion = null;
        this._battleState = null;
        this._selectedOptionIndex = -1;
        this._isAnswering = false;
        this._questionTimer = 15;
        this._isDragging = false;

        // Reset UI
        this._initializeUI();

        // Reset all option buttons
        this._optionButtons.forEach((button, index) => {
            this._highlightButton(index, false);
            const label = button.getComponentInChildren(Label);
            if (label) {
                label.color = new anycolor.Color(255, 255, 255, 255);
            }
        });

        // Hide settlement screen
        if (this.settlementScreen) {
            this.settlementScreen.active = false;
        }
    }

    /**
     * Stop answering phase
     */
    public stopAnswering(): void {
        this._isAnswering = false;
        this._isDragging = false;

        if (this.arcUI) {
            this.arcUI.stopCountdown();
        }
    }

    protected onDestroy(): void {
        Tween.stopAllByTarget(this.node);
        this._optionButtons.forEach(button => {
            Tween.stopAllByTarget(button);
        });
    }
}
