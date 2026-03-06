import { _decorator, Component, Graphics, Color, Vec3, tween, Tween, UITransform, Node, Label, instantiate, Prefab, Sprite, Color as CcColor } from 'cc';
const { ccclass, property } = _decorator;

/**
 * Arc UI Component for 360-degree circular visualization
 * Implements HP bars, countdown timer, and damage animations
 */
@ccclass('ArcUIComponent')
export class ArcUIComponent extends Component {
    @property({ tooltip: 'Radius of the arc circle in pixels' })
    radius: number = 200;

    @property({ tooltip: 'Thickness of the arc line' })
    thickness: number = 20;

    @property({ tooltip: 'Maximum opponent HP' })
    maxOpponentHP: number = 100;

    @property({ tooltip: 'Current opponent HP' })
    opponentHP: number = 100;

    @property({ tooltip: 'Maximum self HP' })
    maxSelfHP: number = 100;

    @property({ tooltip: 'Current self HP' })
    selfHP: number = 100;

    @property({ tooltip: 'Countdown time in seconds' })
    countdownTime: number = 30;

    @property({ tooltip: 'Damage number prefab' })
    damageNumberPrefab: Prefab = null;

    // Graphics components for drawing arcs
    private _graphics: Graphics = null;
    private _opponentArcGraphics: Graphics = null;
    private _selfArcGraphics: Graphics = null;
    private _countdownGraphics: Graphics = null;

    // UI nodes
    private _questionNode: Node = null;
    private _countdownLabel: Label = null;
    private _hpLabelOpponent: Label = null;
    private _hpLabelSelf: Label = null;

    // Animation state
    private _currentCountdown: number = 0;
    private _isCountingDown: boolean = false;
    private _damageNumberPool: Node[] = [];
    private readonly _poolSize: number = 10;

    // Constants for arc positioning
    private readonly _OPPONENT_ARC_START: number = 135; // 270° span
    private readonly _OPPONENT_ARC_END: number = 405;
    private readonly _SELF_ARC_START: number = 45; // 90° span
    private readonly _SELF_ARC_END: number = 135;

    protected onLoad(): void {
        this._createGraphicsComponents();
        this._createUINodes();
        this._initializeDamagePool();
    }

    protected start(): void {
        this._renderAll();
    }

    protected update(deltaTime: number): void {
        if (this._isCountingDown && this._currentCountdown > 0) {
            this._currentCountdown -= deltaTime;
            if (this._currentCountdown <= 0) {
                this._currentCountdown = 0;
                this._isCountingDown = false;
            }
            this._updateCountdown();
        }
    }

    /**
     * Create graphics components for arc rendering
     */
    private _createGraphicsComponents(): void {
        // Main graphics for base circle
        this._graphics = this.node.addComponent(Graphics);

        // Opponent HP arc graphics
        const opponentNode = new Node('OpponentArc');
        this.node.addChild(opponentNode);
        this._opponentArcGraphics = opponentNode.addComponent(Graphics);

        // Self HP arc graphics
        const selfNode = new Node('SelfArc');
        this.node.addChild(selfNode);
        this._selfArcGraphics = selfNode.addComponent(Graphics);

        // Countdown graphics
        const countdownNode = new Node('CountdownArc');
        this.node.addChild(countdownNode);
        this._countdownGraphics = countdownNode.addComponent(Graphics);
    }

    /**
     * Create UI nodes for labels and question display
     */
    private _createUINodes(): void {
        // Question display node
        this._questionNode = new Node('QuestionDisplay');
        const questionTransform = this._questionNode.addComponent(UITransform);
        questionTransform.setContentSize(400, 200);
        this._questionNode.setPosition(0, 0, 0);
        this.node.addChild(this._questionNode);

        // Countdown label
        const countdownLabelNode = new Node('CountdownLabel');
        this._countdownLabel = countdownLabelNode.addComponent(Label);
        this._countdownLabel.fontSize = 48;
        this._countdownLabel.color = new CcColor(255, 255, 255, 255);
        this._countdownLabel.string = '30';
        countdownLabelNode.setPosition(0, -50, 0);
        this.node.addChild(countdownLabelNode);

        // HP labels
        const hpLabelOpponentNode = new Node('HpLabelOpponent');
        this._hpLabelOpponent = hpLabelOpponentNode.addComponent(Label);
        this._hpLabelOpponent.fontSize = 24;
        this._hpLabelOpponent.color = new CcColor(255, 100, 100, 255);
        this._hpLabelOpponent.string = '100/100';
        hpLabelOpponentNode.setPosition(-150, 100, 0);
        this.node.addChild(hpLabelOpponentNode);

        const hpLabelSelfNode = new Node('HpLabelSelf');
        this._hpLabelSelf = hpLabelSelfNode.addComponent(Label);
        this._hpLabelSelf.fontSize = 24;
        this._hpLabelSelf.color = new CcColor(100, 255, 100, 255);
        this._hpLabelSelf.string = '100/100';
        hpLabelSelfNode.setPosition(150, -100, 0);
        this.node.addChild(hpLabelSelfNode);
    }

    /**
     * Initialize damage number pool for performance
     */
    private _initializeDamagePool(): void {
        if (!this.damageNumberPrefab) {
            return;
        }

        for (let i = 0; i < this._poolSize; i++) {
            const damageNode = instantiate(this.damageNumberPrefab);
            damageNode.active = false;
            this.node.addChild(damageNode);
            this._damageNumberPool.push(damageNode);
        }
    }

    /**
     * Render all arcs and UI elements
     */
    private _renderAll(): void {
        this._drawBaseCircle();
        this._drawOpponentHPArc();
        this._drawSelfHPArc();
        this._drawCountdownArc();
    }

    /**
     * Draw the base circle (background)
     */
    private _drawBaseCircle(): void {
        const g = this._graphics;
        g.clear();
        g.circle(0, 0, this.radius);
        g.strokeColor = new CcColor(50, 50, 50, 100);
        g.lineWidth = 2;
        g.stroke();
    }

    /**
     * Draw opponent HP arc (270° span)
     */
    private _drawOpponentHPArc(): void {
        const g = this._opponentArcGraphics;
        g.clear();

        const percentage = this.opponentHP / this.maxOpponentHP;
        const arcLength = this._OPPONENT_ARC_END - this._OPPONENT_ARC_START;
        const currentEndAngle = this._OPPONENT_ARC_START + (arcLength * percentage);

        g.arc(0, 0, this.radius, this._OPPONENT_ARC_START, currentEndAngle, false);
        g.strokeColor = this._getHPColor(percentage);
        g.lineWidth = this.thickness;
        g.lineCap = Graphics.CapStyle.ROUND;
        g.stroke();

        // Update label
        if (this._hpLabelOpponent) {
            this._hpLabelOpponent.string = `${this.opponentHP}/${this.maxOpponentHP}`;
        }
    }

    /**
     * Draw self HP arc (90° span)
     */
    private _drawSelfHPArc(): void {
        const g = this._selfArcGraphics;
        g.clear();

        const percentage = this.selfHP / this.maxSelfHP;
        const arcLength = this._SELF_ARC_END - this._SELF_ARC_START;
        const currentEndAngle = this._SELF_ARC_START + (arcLength * percentage);

        g.arc(0, 0, this.radius, this._SELF_ARC_START, currentEndAngle, false);
        g.strokeColor = this._getHPColor(percentage);
        g.lineWidth = this.thickness;
        g.lineCap = Graphics.CapStyle.ROUND;
        g.stroke();

        // Update label
        if (this._hpLabelSelf) {
            this._hpLabelSelf.string = `${this.selfHP}/${this.maxSelfHP}`;
        }
    }

    /**
     * Draw countdown timer arc
     */
    private _drawCountdownArc(): void {
        const g = this._countdownGraphics;
        g.clear();

        const percentage = this._currentCountdown / this.countdownTime;
        if (percentage <= 0) {
            return;
        }

        const startAngle = 0;
        const endAngle = 360 * percentage;

        g.arc(0, 0, this.radius + 15, startAngle, endAngle, false);
        g.strokeColor = this._getCountdownColor(percentage);
        g.lineWidth = this.thickness / 2;
        g.lineCap = Graphics.CapStyle.ROUND;
        g.stroke();
    }

    /**
     * Get HP color based on percentage
     * >50%: green, 20-50%: orange, <20%: red
     */
    private _getHPColor(percentage: number): CcColor {
        if (percentage > 0.5) {
            return new CcColor(100, 255, 100, 255); // Green
        } else if (percentage > 0.2) {
            return new CcColor(255, 165, 0, 255); // Orange
        } else {
            return new CcColor(255, 50, 50, 255); // Red
        }
    }

    /**
     * Get countdown color based on remaining time
     * Changes at 5 seconds remaining
     */
    private _getCountdownColor(percentage: number): CcColor {
        const secondsRemaining = percentage * this.countdownTime;
        if (secondsRemaining > 5) {
            return new CcColor(100, 200, 255, 255); // Blue
        } else {
            return new CcColor(255, 50, 50, 255); // Red
        }
    }

    /**
     * Update countdown display
     */
    private _updateCountdown(): void {
        this._drawCountdownArc();
        if (this._countdownLabel) {
            this._countdownLabel.string = Math.ceil(this._currentCountdown).toString();
        }
    }

    /**
     * Set HP value for opponent or self
     */
    public setHP(isOpponent: boolean, current: number, max: number): void {
        if (isOpponent) {
            this.maxOpponentHP = max;
            this.opponentHP = Math.max(0, Math.min(current, max));
            this._drawOpponentHPArc();
        } else {
            this.maxSelfHP = max;
            this.selfHP = Math.max(0, Math.min(current, max));
            this._drawSelfHPArc();
        }
    }

    /**
     * Show damage number with floating animation
     */
    public showDamage(value: number, isOpponent: boolean): void {
        const damageNode = this._getDamageNode();
        if (!damageNode) {
            return;
        }

        damageNode.active = true;

        // Set position based on target
        const xPos = isOpponent ? -100 : 100;
        const yPos = isOpponent ? 100 : -100;
        damageNode.setPosition(xPos, yPos, 0);

        // Set damage text
        const label = damageNode.getComponent(Label);
        if (label) {
            label.string = `-${value}`;
            label.color = new CcColor(255, 50, 50, 255);
        }

        // Animate damage number
        tween(damageNode)
            .to(0.5, {
                position: new Vec3(xPos, yPos + 100, 0)
            }, {
                easing: 'sineOut'
            })
            .call(() => {
                this._returnDamageNode(damageNode);
            })
            .start();

        // Animate opacity and scale
        const sprite = damageNode.getComponent(Sprite);
        if (sprite) {
            tween(sprite.node)
                .to(0.5, {
                    scale: new Vec3(1.5, 1.5, 1)
                }, {
                    easing: 'sineOut'
                })
                .start();
        }
    }

    /**
     * Get damage node from pool
     */
    private _getDamageNode(): Node {
        if (this.damageNumberPrefab) {
            for (const node of this._damageNumberPool) {
                if (!node.active) {
                    return node;
                }
            }
            // Pool exhausted, create new
            const newNode = instantiate(this.damageNumberPrefab);
            this.node.addChild(newNode);
            this._damageNumberPool.push(newNode);
            return newNode;
        } else {
            // Fallback: create simple damage node
            const damageNode = new Node('DamageNumber');
            const label = damageNode.addComponent(Label);
            label.fontSize = 32;
            damageNode.addComponent(UITransform);
            this.node.addChild(damageNode);
            return damageNode;
        }
    }

    /**
     * Return damage node to pool
     */
    private _returnDamageNode(node: Node): void {
        node.active = false;
        node.setPosition(0, 0, 0);
        node.setScale(1, 1, 1);
    }

    /**
     * Start countdown timer
     */
    public startCountdown(): void {
        this._currentCountdown = this.countdownTime;
        this._isCountingDown = true;
        this._updateCountdown();
    }

    /**
     * Stop countdown timer
     */
    public stopCountdown(): void {
        this._isCountingDown = false;
    }

    /**
     * Reset countdown timer
     */
    public resetCountdown(): void {
        this._currentCountdown = this.countdownTime;
        this._isCountingDown = false;
        this._updateCountdown();
    }

    /**
     * Rotate question display when new question arrives
     */
    public rotateQuestionDisplay(): void {
        if (!this._questionNode) {
            return;
        }

        tween(this._questionNode)
            .to(2, {
                angle: 360
            }, {
                easing: 'sineOut'
            })
            .call(() => {
                this._questionNode.angle = 0;
            })
            .start();
    }

    /**
     * Update question text
     */
    public setQuestionText(text: string): void {
        if (!this._questionNode) {
            return;
        }

        let label = this._questionNode.getComponent(Label);
        if (!label) {
            label = this._questionNode.addComponent(Label);
            label.fontSize = 28;
            label.lineHeight = 36;
            label.overflow = Label.Overflow.SHRINK;
            label.color = new CcColor(255, 255, 255, 255);
        }

        label.string = text;
        this.rotateQuestionDisplay();
    }

    /**
     * Draw custom arc with specific parameters
     */
    public drawArc(startAngle: number, endAngle: number, color: Color): void {
        const g = this._graphics;
        g.arc(0, 0, this.radius, startAngle, endAngle, false);
        g.strokeColor = color;
        g.lineWidth = this.thickness;
        g.lineCap = Graphics.CapStyle.ROUND;
        g.stroke();
    }

    protected onDestroy(): void {
        Tween.stopAllByTarget(this._questionNode);
        for (const node of this._damageNumberPool) {
            Tween.stopAllByTarget(node);
        }
    }
}
