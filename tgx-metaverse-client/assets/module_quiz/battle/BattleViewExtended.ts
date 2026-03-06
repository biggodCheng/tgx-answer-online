import { _decorator, Component, Node, Label, Button, Vec3, Prefab, instantiate, UITransform, EventHandler, EventTouch, UIOpacity, tween, Tween, Sprite, Color } from 'cc';
import { ArcUIComponent } from '../ui_arc_game/ArcUIComponent';
import { SkillManager } from '../skill/SkillManager';
import { BattlePlayerExtended } from '../../../../../tgx-metaverse-server/src/shared/protocols/quizPk/types/Skill';
const { ccclass, property } = _decorator;

/**
 * Extended Battle Types with Skill Support
 */
interface Question {
    id: string;
    content: string;
    options: string[];
    correctAnswer: number;
    difficulty: 'easy' | 'medium' | 'hard';
    category: string;
}

interface BattleState {
    roomId: string;
    players: BattlePlayerExtended[];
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
 * BattleViewExtended - Enhanced battle interface with skill system
 * Extends base BattleView with skill buttons, energy bar, and effect visualizations
 */
@ccclass('BattleViewExtended')
export class BattleViewExtended extends Component {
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

    // Skill UI properties
    @property({ tooltip: 'Skill button container' })
    skillContainer: Node = null;

    @property({ tooltip: 'Q skill button' })
    qSkillButton: Button = null;

    @property({ tooltip: 'Ultimate skill button' })
    ultimateButton: Button = null;

    @property({ tooltip: 'Energy bar container' })
    energyBarContainer: Node = null;

    @property({ tooltip: 'Energy fill sprite' })
    energyFill: Sprite = null;

    @property({ tooltip: 'Energy label' })
    energyLabel: Label = null;

    @property({ tooltip: 'Skill cooldown container' })
    cooldownContainer: Node = null;

    @property({ tooltip: 'Active effects container' })
    effectsContainer: Node = null;

    // Battle state
    private _currentQuestion: Question = null;
    private _battleState: BattleState = null;
    private _selectedOptionIndex: number = -1;
    private _isAnswering: boolean = false;
    private _questionTimer: number = 15;
    private _optionButtons: Node[] = [];
    private _dragStartPos: Vec3 = new Vec3();
    private _isDragging: boolean = false;
    private _dragThreshold: number = 50;

    // Skill system
    private _skillManager: SkillManager = null;
    private _currentPlayer: BattlePlayerExtended = null;
    private _skillButtons: Map<string, Button> = new Map();
    private _cooldownOverlays: Map<string, Node> = new Map();

    // Callbacks
    public onAnswerSubmit: (answerIndex: number, answerTime: number) => void = null;
    public onBattleEnd: () => void = null;
    public onSkillUse: (skillId: string, targetId: string) => void = null;

    protected onLoad(): void {
        this._createOptionButtons();
        this._createSkillUI();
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

        // Update skill cooldowns
        if (this._skillManager) {
            this._skillManager.updateCooldowns(deltaTime);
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

        // Initialize energy bar
        this._updateEnergyBar(0, 100);

        // Hide settlement screen
        if (this.settlementScreen) {
            this.settlementScreen.active = false;
        }
    }

    /**
     * Create skill UI elements
     */
    private _createSkillUI(): void {
        if (!this.skillContainer) {
            this.skillContainer = new Node('SkillContainer');
            this.node.addChild(this.skillContainer);
        }

        // Create Q skill button if not assigned
        if (!this.qSkillButton) {
            this.qSkillButton = this._createSkillButton('Q', 'Q Skill', new Vec3(-80, -150, 0));
            this.skillContainer.addChild(this.qSkillButton.node);
        }

        // Create Ultimate button if not assigned
        if (!this.ultimateButton) {
            this.ultimateButton = this._createSkillButton('ULT', 'Ultimate', new Vec3(80, -150, 0));
            this.skillContainer.addChild(this.ultimateButton.node);
        }

        // Create energy bar if not assigned
        if (!this.energyBarContainer) {
            this._createEnergyBar();
        }

        // Setup skill button handlers
        this._setupSkillButtons();
    }

    /**
     * Create skill button
     */
    private _createSkillButton(shortcut: string, name: string, position: Vec3): Button {
        const buttonNode = new Node(name);
        buttonNode.setPosition(position);

        const transform = buttonNode.addComponent(UITransform);
        transform.setContentSize(100, 100);

        const button = buttonNode.addComponent(Button);
        button.transition = Button.Transition.SCALE;
        button.zoomScale = 0.9;

        // Background sprite
        const bgSprite = buttonNode.addComponent(Sprite);
        bgSprite.color = new Color(100, 150, 255, 255);

        // Shortcut label
        const shortcutLabel = new Node('Shortcut');
        const shortcutLabelComp = shortcutLabel.addComponent(Label);
        shortcutLabelComp.fontSize = 32;
        shortcutLabelComp.string = shortcut;
        shortcutLabel.setPosition(0, 10, 0);
        buttonNode.addChild(shortcutLabel);

        // Name label
        const nameLabel = new Node('Name');
        const nameLabelComp = nameLabel.addComponent(Label);
        nameLabelComp.fontSize = 16;
        nameLabelComp.string = name;
        nameLabel.setPosition(0, -25, 0);
        buttonNode.addChild(nameLabel);

        // Cooldown overlay
        const cooldownOverlay = new Node('CooldownOverlay');
        const cooldownTransform = cooldownOverlay.addComponent(UITransform);
        cooldownTransform.setContentSize(100, 100);
        const cooldownSprite = cooldownOverlay.addComponent(Sprite);
        cooldownSprite.color = new Color(0, 0, 0, 180);
        cooldownOverlay.active = false;
        buttonNode.addChild(cooldownOverlay);

        this._cooldownOverlays.set(name, cooldownOverlay);

        return button;
    }

    /**
     * Create energy bar
     */
    private _createEnergyBar(): void {
        this.energyBarContainer = new Node('EnergyBar');
        this.energyBarContainer.setPosition(0, -200, 0);
        this.node.addChild(this.energyBarContainer);

        const containerTransform = this.energyBarContainer.addComponent(UITransform);
        containerTransform.setContentSize(400, 20);

        // Background
        const bg = new Node('Background');
        const bgTransform = bg.addComponent(UITransform);
        bgTransform.setContentSize(400, 20);
        const bgSprite = bg.addComponent(Sprite);
        bgSprite.color = new Color(50, 50, 50, 255);
        this.energyBarContainer.addChild(bg);

        // Fill
        const fillNode = new Node('Fill');
        const fillTransform = fillNode.addComponent(UITransform);
        fillTransform.setContentSize(0, 20);
        fillNode.setPosition(-200, 0, 0);
        this.energyFill = fillNode.addComponent(Sprite);
        this.energyFill.color = new Color(255, 200, 0, 255);
        this.energyBarContainer.addChild(fillNode);

        // Label
        const labelNode = new Node('Label');
        this.energyLabel = labelNode.addComponent(Label);
        this.energyLabel.fontSize = 16;
        this.energyLabel.string = '0/100';
        this.energyLabel.color = new Color(255, 255, 255, 255);
        labelNode.setPosition(0, 0, 0);
        this.energyBarContainer.addChild(labelNode);
    }

    /**
     * Setup skill button handlers
     */
    private _setupSkillButtons(): void {
        if (this.qSkillButton) {
            this.qSkillButton.node.on(Node.EventType.TOUCH_END, () => {
                this._onQSkillClick();
            }, this);
        }

        if (this.ultimateButton) {
            this.ultimateButton.node.on(Node.EventType.TOUCH_END, () => {
                this._onUltimateClick();
            }, this);
        }
    }

    /**
     * Handle Q skill click
     */
    private _onQSkillClick(): void {
        if (!this._skillManager || !this._currentPlayer) {
            return;
        }

        const skills = this._skillManager.getSkills();
        if (skills.length === 0) {
            return;
        }

        // Use first available Q skill
        const skill = skills[0];
        const success = this._skillManager.useSkill(skill.skillId, this._currentPlayer);

        if (success && this.onSkillUse) {
            this.onSkillUse(skill.skillId, this._currentPlayer.playerId);
        }

        this._updateSkillButtons();
    }

    /**
     * Handle Ultimate click
     */
    private _onUltimateClick(): void {
        if (!this._skillManager || !this._currentPlayer) {
            return;
        }

        if (!this._skillManager.canUseUltimate()) {
            return;
        }

        const ultimate = this._skillManager.getUltimateSkill();
        const success = this._skillManager.useUltimate(this._currentPlayer);

        if (success && this.onSkillUse) {
            this.onSkillUse(ultimate.skillId, this._currentPlayer.playerId);
        }

        this._updateSkillButtons();
    }

    /**
     * Update skill button states
     */
    private _updateSkillButtons(): void {
        if (!this._skillManager) {
            return;
        }

        const skills = this._skillManager.getSkills();
        const ultimate = this._skillManager.getUltimateSkill();

        // Update Q skill button
        if (this.qSkillButton && skills.length > 0) {
            const skill = skills[0];
            const canUse = this._skillManager.canUseSkill(skill.skillId);
            this.qSkillButton.interactable = canUse;

            // Update cooldown overlay
            const overlay = this._cooldownOverlays.get('Q Skill');
            if (overlay) {
                const remaining = this._skillManager.getCooldownRemaining(skill.skillId);
                overlay.active = remaining > 0;
            }
        }

        // Update Ultimate button
        if (this.ultimateButton) {
            const canUse = this._skillManager.canUseUltimate();
            this.ultimateButton.interactable = canUse;

            // Highlight when ultimate is ready
            const sprite = this.ultimateButton.node.getComponent(Sprite);
            if (sprite) {
                sprite.color = canUse ? new Color(255, 215, 0, 255) : new Color(100, 100, 100, 255);
            }

            // Update cooldown overlay
            const overlay = this._cooldownOverlays.get('Ultimate');
            if (overlay) {
                const remaining = this._skillManager.getCooldownRemaining(ultimate.skillId);
                overlay.active = remaining > 0;
            }
        }
    }

    /**
     * Update energy bar
     */
    private _updateEnergyBar(current: number, max: number): void {
        if (!this.energyFill || !this.energyLabel) {
            return;
        }

        const percentage = Math.max(0, Math.min(1, current / max));
        const fillWidth = 400 * percentage;

        const transform = this.energyFill.node.getComponent(UITransform);
        if (transform) {
            transform.setContentSize(fillWidth, 20);
        }

        this.energyLabel.string = `${Math.floor(current)}/${max}`;

        // Change color when ultimate is ready
        if (current >= 100) {
            this.energyFill.color = new Color(255, 100, 100, 255);
        } else {
            this.energyFill.color = new Color(255, 200, 0, 255);
        }
    }

    /**
     * Initialize skill system
     */
    public initializeSkillSystem(player: BattlePlayerExtended): void {
        this._currentPlayer = player;
        this._skillManager = new SkillManager(player.playerId);

        // Setup energy callback
        this._skillManager.energyManager.setEnergyChangedCallback((energy, maxEnergy) => {
            this._updateEnergyBar(energy, maxEnergy);
        });

        // Setup cooldown callback
        this._skillManager.setCooldownUpdateCallback((skillId, remainingTime) => {
            this._updateSkillButtons();
        });

        // Setup skill used callback
        this._skillManager.setSkillUsedCallback((skill, success) => {
            if (success) {
                this._showSkillEffect(skill);
            }
        });

        // Initialize energy bar
        this._updateEnergyBar(player.energy, player.maxEnergy);
    }

    /**
     * Show skill effect visualization
     */
    private _showSkillEffect(skill: any): void {
        // Create effect node
        const effectNode = new Node('SkillEffect');
        effectNode.setPosition(0, 0, 0);

        const sprite = effectNode.addComponent(Sprite);
        sprite.color = this._getSkillColor(skill.type);

        this.node.addChild(effectNode);

        // Animate effect
        tween(effectNode)
            .to(0.3, { scale: new Vec3(2, 2, 1) }, { easing: 'sineOut' })
            .to(0.3, { scale: new Vec3(0, 0, 1) }, { easing: 'sineIn' })
            .call(() => {
                effectNode.destroy();
            })
            .start();
    }

    /**
     * Get skill color based on type
     */
    private _getSkillColor(skillType: string): Color {
        switch (skillType) {
            case 'heal': return new Color(100, 255, 100, 255);
            case 'damage': return new Color(255, 50, 50, 255);
            case 'shield': return new Color(100, 150, 255, 255);
            case 'speed': return new Color(255, 200, 50, 255);
            default: return new Color(255, 255, 255, 255);
        }
    }

    /**
     * Create option buttons (from base BattleView)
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
                button = this._createDefaultButton(i);
            }

            button.setPosition(0, -100 - i * 80, 0);
            this.optionContainer.addChild(button);
            this._optionButtons.push(button);

            this._setupButtonDrag(button, i);
        }
    }

    /**
     * Create default option button
     */
    private _createDefaultButton(index: number): Node {
        const button = new Node(`Option_${index}`);
        const buttonComp = button.addComponent(Button);
        buttonComp.transition = Button.Transition.SCALE;
        buttonComp.zoomScale = 0.9;

        const transform = button.addComponent(UITransform);
        transform.setContentSize(400, 60);

        const label = new Node('Label');
        const labelComp = label.addComponent(Label);
        labelComp.fontSize = 24;
        labelComp.lineHeight = 30;
        labelComp.overflow = Label.Overflow.CLAMP;
        labelComp.color = new Color(255, 255, 255, 255);
        labelComp.string = `Option ${String.fromCharCode(65 + index)}`;
        label.setPosition(0, 0, 0);
        button.addChild(label);

        return button;
    }

    /**
     * Setup drag-cancel interaction
     */
    private _setupButtonDrag(button: Node, index: number): void {
        button.on(Node.EventType.TOUCH_START, (event: EventTouch) => {
            if (!this._isAnswering) return;
            this._isDragging = true;
            this._dragStartPos.set(event.getUILocation().x, event.getUILocation().y, 0);
            this._selectedOptionIndex = index;
            this._highlightButton(index, true);
        }, this);

        button.on(Node.EventType.TOUCH_MOVE, (event: EventTouch) => {
            if (!this._isDragging || this._selectedOptionIndex !== index) return;
            const currentPos = new Vec3(event.getUILocation().x, event.getUILocation().y, 0);
            const distance = Vec3.distance(currentPos, this._dragStartPos);
            if (distance > this._dragThreshold) {
                this._cancelSelection();
            }
        }, this);

        button.on(Node.EventType.TOUCH_END, (event: EventTouch) => {
            if (!this._isDragging || this._selectedOptionIndex !== index) return;
            this._isDragging = false;
            const currentPos = new Vec3(event.getUILocation().x, event.getUILocation().y, 0);
            const distance = Vec3.distance(currentPos, this._dragStartPos);
            if (distance <= this._dragThreshold) {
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
        if (index < 0 || index >= this._optionButtons.length) return;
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
        if (!this._isAnswering || !this._currentQuestion) return;
        const answerTime = Math.round((15 - this._questionTimer) * 1000);
        this._isAnswering = false;
        this._highlightButton(answerIndex, true);

        if (this.onAnswerSubmit) {
            this.onAnswerSubmit(answerIndex, answerTime);
        }

        this.scheduleOnce(() => {
            this._cancelSelection();
        }, 0.5);
    }

    /**
     * Handle timeout
     */
    private _onTimeOut(): void {
        if (!this._isAnswering) return;
        this._isAnswering = false;
        if (this.onAnswerSubmit) {
            this.onAnswerSubmit(-1, 15000);
        }
    }

    /**
     * Update timer display
     */
    private _updateTimerDisplay(): void {
        const seconds = Math.ceil(this._questionTimer);
        if (this.timerLabel) {
            this.timerLabel.string = seconds.toString();
            const labelColor = seconds <= 5
                ? new Color(255, 50, 50, 255)
                : new Color(255, 255, 255, 255);
            this.timerLabel.color = labelColor;
        }
    }

    /**
     * Setup event listeners
     */
    private _setupEventListeners(): void {
        // Additional listeners
    }

    /**
     * Start battle with new question
     */
    public startQuestion(question: Question, questionIndex: number): void {
        this._currentQuestion = question;
        this._isAnswering = true;
        this._questionTimer = 15;

        if (this.questionLabel) {
            this.questionLabel.string = `${questionIndex + 1}. ${question.content}`;
        }

        question.options.forEach((option, index) => {
            if (index < this._optionButtons.length) {
                const button = this._optionButtons[index];
                const label = button.getComponentInChildren(Label);
                if (label) {
                    label.string = `${String.fromCharCode(65 + index)}. ${option}`;
                }
                this._highlightButton(index, false);
            }
        });

        if (this.arcUI) {
            this.arcUI.setQuestionText(question.content);
            this.arcUI.resetCountdown();
            this.arcUI.startCountdown();
        }

        this._updateTimerDisplay();
    }

    /**
     * Update battle state from server
     */
    public updateBattleState(state: BattleState): void {
        this._battleState = state;

        if (state.players && state.players.length >= 2) {
            const selfPlayer = state.players[0];
            const opponentPlayer = state.players[1];

            if (this.arcUI) {
                this.arcUI.setHP(false, selfPlayer.health, selfPlayer.maxHealth);
                this.arcUI.setHP(true, opponentPlayer.health, opponentPlayer.maxHealth);
            }

            if (this.comboLabel) {
                this.comboLabel.string = `Combo: ${selfPlayer.combo}x`;
            }

            if (this.scoreLabel) {
                this.scoreLabel.string = `Score: ${selfPlayer.score}`;
            }

            // Update energy if player has energy
            if ('energy' in selfPlayer) {
                this._updateEnergyBar(selfPlayer.energy, selfPlayer.maxEnergy);
            }
        }
    }

    /**
     * Show answer result with energy gain
     */
    public showAnswerResult(result: AnswerResult, isOpponent: boolean): void {
        if (this.comboLabel && !isOpponent) {
            this.comboLabel.string = `Combo: ${result.combo}x`;
        }

        if (this.arcUI && result.damage > 0) {
            this.arcUI.showDamage(result.damage, isOpponent);
        }

        // Add energy on correct answer
        if (!isOpponent && result.correct && this._skillManager) {
            this._skillManager.energyManager.addCorrectAnswer();
            if (result.combo > 1) {
                this._skillManager.energyManager.addComboStreak();
            }
            this._updateSkillButtons();
        }

        if (!isOpponent && this._selectedOptionIndex >= 0) {
            const button = this._optionButtons[this._selectedOptionIndex];
            if (button) {
                const label = button.getComponentInChildren(Label);
                if (label) {
                    label.color = result.correct
                        ? new Color(100, 255, 100, 255)
                        : new Color(255, 100, 100, 255);
                }
            }
        }
    }

    /**
     * Show settlement screen
     */
    public showSettlement(result: any): void {
        if (!this.settlementScreen) return;
        this.settlementScreen.active = true;

        const resultLabel = this.settlementScreen.getChildByName('ResultLabel')?.getComponent(Label);
        if (resultLabel) {
            const playerResult = result.players.find((p: any) => p.result === 'victory');
            resultLabel.string = playerResult ? 'VICTORY!' : 'DEFEAT';
            resultLabel.color = playerResult
                ? new Color(255, 215, 0, 255)
                : new Color(150, 150, 150, 255);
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

        this._initializeUI();

        this._optionButtons.forEach((button, index) => {
            this._highlightButton(index, false);
            const label = button.getComponentInChildren(Label);
            if (label) {
                label.color = new Color(255, 255, 255, 255);
            }
        });

        if (this.settlementScreen) {
            this.settlementScreen.active = false;
        }

        if (this._skillManager) {
            this._skillManager.reset();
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

        if (this._skillManager) {
            this._skillManager.cleanup();
        }
    }
}
