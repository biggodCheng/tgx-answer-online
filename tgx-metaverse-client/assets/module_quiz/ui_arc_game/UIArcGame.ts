import { tgxUIController } from "../../core_tgx/tgx";
import { GameUILayers } from "../../scripts/GameUILayers";
import { Layout_UIArcGame } from "./Layout_UIArcGame";
import { ArcUIComponent } from "./ArcUIComponent";

/**
 * Quiz PK Game UI Controller
 * Manages the arc-based quiz battle interface
 */
export class UIArcGame extends tgxUIController {
    private _arcComponent: ArcUIComponent = null;
    private _currentQuestion: any = null;
    private _opponentHP: number = 100;
    private _selfHP: number = 100;
    private _maxOpponentHP: number = 100;
    private _maxSelfHP: number = 100;
    private _score: number = 0;
    private _combo: number = 0;
    private _comboTimer: number = 0;

    constructor() {
        super('ui_arc_game/ui_arc_game', GameUILayers.POPUP, Layout_UIArcGame);
    }

    protected onCreated(): void {
        const layout = this.layout as Layout_UIArcGame;

        // Initialize arc component
        if (layout.arcContainer) {
            this._arcComponent = layout.arcContainer.getComponent(ArcUIComponent);
            if (!this._arcComponent) {
                this._arcComponent = layout.arcContainer.addComponent(ArcUIComponent);
            }
        }

        // Setup button events
        this._setupButtonEvents(layout);

        // Initialize game state
        this._resetGame();
    }

    private _setupButtonEvents(layout: Layout_UIArcGame): void {
        // Answer buttons
        if (layout.btnAnswer1) {
            this.onButtonEvent(layout.btnAnswer1, () => this._onAnswer(0));
        }
        if (layout.btnAnswer2) {
            this.onButtonEvent(layout.btnAnswer2, () => this._onAnswer(1));
        }
        if (layout.btnAnswer3) {
            this.onButtonEvent(layout.btnAnswer3, () => this._onAnswer(2));
        }
        if (layout.btnAnswer4) {
            this.onButtonEvent(layout.btnAnswer4, () => this._onAnswer(3));
        }

        // Skip button
        if (layout.btnSkip) {
            this.onButtonEvent(layout.btnSkip, () => this._onSkip());
        }
    }

    private _resetGame(): void {
        this._opponentHP = this._maxOpponentHP;
        this._selfHP = this._maxSelfHP;
        this._score = 0;
        this._combo = 0;
        this._comboTimer = 0;

        if (this._arcComponent) {
            this._arcComponent.setHP(true, this._opponentHP, this._maxOpponentHP);
            this._arcComponent.setHP(false, this._selfHP, this._maxSelfHP);
        }

        this._updateScoreDisplay();
    }

    private _onAnswer(answerIndex: number): void {
        if (!this._currentQuestion) {
            return;
        }

        const isCorrect = answerIndex === this._currentQuestion.correctAnswer;

        if (isCorrect) {
            this._handleCorrectAnswer();
        } else {
            this._handleWrongAnswer();
        }

        // Reset combo timer on any answer
        this._comboTimer = 3;
    }

    private _handleCorrectAnswer(): void {
        // Increase combo
        this._combo++;
        this._comboTimer = 3;

        // Calculate damage based on combo
        const baseDamage = 10;
        const comboBonus = Math.min(this._combo * 2, 20);
        const totalDamage = baseDamage + comboBonus;

        // Apply damage to opponent
        this._opponentHP = Math.max(0, this._opponentHP - totalDamage);

        // Update arc component
        if (this._arcComponent) {
            this._arcComponent.setHP(true, this._opponentHP, this._maxOpponentHP);
            this._arcComponent.showDamage(totalDamage, true);
        }

        // Update score
        this._score += totalDamage * (1 + this._combo * 0.1);

        this._updateScoreDisplay();

        // Check for victory
        if (this._opponentHP <= 0) {
            this._onVictory();
        } else {
            // Next question
            this._nextQuestion();
        }
    }

    private _handleWrongAnswer(): void {
        // Reset combo
        this._combo = 0;
        this._comboTimer = 0;

        // Take damage
        const damage = 15;
        this._selfHP = Math.max(0, this._selfHP - damage);

        // Update arc component
        if (this._arcComponent) {
            this._arcComponent.setHP(false, this._selfHP, this._maxSelfHP);
            this._arcComponent.showDamage(damage, false);
        }

        this._updateScoreDisplay();

        // Check for defeat
        if (this._selfHP <= 0) {
            this._onDefeat();
        } else {
            // Opponent attacks - show countdown
            if (this._arcComponent) {
                this._arcComponent.startCountdown();
            }
        }
    }

    private _onSkip(): void {
        // Skip costs HP
        const damage = 5;
        this._selfHP = Math.max(0, this._selfHP - damage);

        if (this._arcComponent) {
            this._arcComponent.setHP(false, this._selfHP, this._maxSelfHP);
            this._arcComponent.showDamage(damage, false);
        }

        this._combo = 0;
        this._nextQuestion();
    }

    private _nextQuestion(): void {
        // This would normally fetch from game server
        // For now, we'll use a placeholder
        this._currentQuestion = {
            question: "What is 2 + 2?",
            answers: ["3", "4", "5", "6"],
            correctAnswer: 1
        };

        if (this._arcComponent) {
            this._arcComponent.setQuestionText(this._currentQuestion.question);
            this._arcComponent.startCountdown();
        }

        const layout = this.layout as Layout_UIArcGame;
        if (layout.questionLabel) {
            layout.questionLabel.string = this._currentQuestion.question;
        }
    }

    private _onVictory(): void {
        if (this._arcComponent) {
            this._arcComponent.stopCountdown();
        }

        // Show victory UI
        console.log('Victory! Score:', this._score);

        // This would normally show a victory dialog
        // and navigate to results screen
    }

    private _onDefeat(): void {
        if (this._arcComponent) {
            this._arcComponent.stopCountdown();
        }

        // Show defeat UI
        console.log('Defeated! Score:', this._score);

        // This would normally show a defeat dialog
        // and navigate to results screen
    }

    private _updateScoreDisplay(): void {
        const layout = this.layout as Layout_UIArcGame;

        if (layout.lblScore) {
            layout.lblScore.string = `Score: ${Math.floor(this._score)}`;
        }

        if (layout.lblCombo) {
            layout.lblCombo.string = this._combo > 0 ? `Combo: x${this._combo}` : '';
        }
    }

    protected onUpdate(): void {
        // Update combo timer
        if (this._comboTimer > 0) {
            this._comboTimer -= 0.016; // Approximate 60fps delta
            if (this._comboTimer <= 0) {
                this._combo = 0;
                this._updateScoreDisplay();
            }
        }

        // Check countdown timeout
        if (this._arcComponent && this._currentQuestion) {
            // Timer handled by arc component
        }
    }

    public startGame(): void {
        this._resetGame();
        this._nextQuestion();
    }

    public setQuestion(questionData: any): void {
        this._currentQuestion = questionData;

        const layout = this.layout as Layout_UIArcGame;
        if (layout.questionLabel) {
            layout.questionLabel.string = questionData.question;
        }

        if (this._arcComponent) {
            this._arcComponent.setQuestionText(questionData.question);
        }
    }
}
