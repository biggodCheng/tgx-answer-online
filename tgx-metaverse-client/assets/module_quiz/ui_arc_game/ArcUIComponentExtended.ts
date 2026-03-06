import { _decorator, Component, Graphics, Color, Vec3, tween, Tween, UITransform, Node, Label, instantiate, Prefab, Sprite, Color as CcColor } from 'cc';
import { SkillType } from '../../../../../tgx-metaverse-server/src/shared/protocols/quizPk/types/Skill';
const { ccclass, property } = _decorator;

/**
 * Skill effect animation data
 */
interface SkillEffectAnimation {
    effectType: SkillType;
    targetPosition: Vec3;
    color: CcColor;
    duration: number;
}

/**
 * ArcUIComponentExtended - Enhanced arc UI with energy arc and skill effects
 * Extends base ArcUIComponent with energy visualization and skill animations
 */
@ccclass('ArcUIComponentExtended')
export class ArcUIComponentExtended extends Component {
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

    // Energy properties
    @property({ tooltip: 'Maximum energy' })
    maxEnergy: number = 100;

    @property({ tooltip: 'Current energy' })
    energy: number = 0;

    // Graphics components
    private _graphics: Graphics = null;
    private _opponentArcGraphics: Graphics = null;
    private _selfArcGraphics: Graphics = null;
    private _countdownGraphics: Graphics = null;
    private _energyArcGraphics: Graphics = null;

    // UI nodes
    private _questionNode: Node = null;
    private _countdownLabel: Label = null;
    private _hpLabelOpponent: Label = null;
    private _hpLabelSelf: Label = null;
    private _energyLabel: Label = null;

    // Animation state
    private _currentCountdown: number = 0;
    private _isCountingDown: boolean = false;
    private _damageNumberPool: Node[] = [];
    private readonly _poolSize: number = 10;
    private _skillEffectAnimations: SkillEffectAnimation[] = [];

    // Arc positioning constants
    private readonly _OPPONENT_ARC_START: number = 135;
    private readonly _OPPONENT_ARC_END: number = 405;
    private readonly _SELF_ARC_START: number = 45;
    private readonly _SELF_ARC_END: number = 135;
    private readonly _ENERGY_ARC_START: number = 225;
    private readonly _ENERGY_ARC_END: number = 315;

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

        this._updateSkillEffects(deltaTime);
    }

    /**
     * Create graphics components
     */
    private _createGraphicsComponents(): void {
        this._graphics = this.node.addComponent(Graphics);

        const opponentNode = new Node('OpponentArc');
        this.node.addChild(opponentNode);
        this._opponentArcGraphics = opponentNode.addComponent(Graphics);

        const selfNode = new Node('SelfArc');
        this.node.addChild(selfNode);
        this._selfArcGraphics = selfNode.addComponent(Graphics);

        const countdownNode = new Node('CountdownArc');
        this.node.addChild(countdownNode);
        this._countdownGraphics = countdownNode.addComponent(Graphics);

        const energyNode = new Node('EnergyArc');
        this.node.addChild(energyNode);
        this._energyArcGraphics = energyNode.addComponent(Graphics);
    }

    /**
     * Create UI nodes
     */
    private _createUINodes(): void {
        this._questionNode = new Node('QuestionDisplay');
        const questionTransform = this._questionNode.addComponent(UITransform);
        questionTransform.setContentSize(400, 200);
        this._questionNode.setPosition(0, 0, 0);
        this.node.addChild(this._questionNode);

        const countdownLabelNode = new Node('CountdownLabel');
        this._countdownLabel = countdownLabelNode.addComponent(Label);
        this._countdownLabel.fontSize = 48;
        this._countdownLabel.color = new CcColor(255, 255, 255, 255);
        this._countdownLabel.string = '30';
        countdownLabelNode.setPosition(0, -50, 0);
        this.node.addChild(countdownLabelNode);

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

        const energyLabelNode = new Node('EnergyLabel');
        this._energyLabel = energyLabelNode.addComponent(Label);
        this._energyLabel.fontSize = 20;
        this._energyLabel.color = new CcColor(255, 200, 0, 255);
        this._energyLabel.string = '0/100';
        energyLabelNode.setPosition(0, 100, 0);
        this.node.addChild(energyLabelNode);
    }

    /**
     * Initialize damage number pool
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
     * Render all arcs
     */
    private _renderAll(): void {
        this._drawBaseCircle();
        this._drawOpponentHPArc();
        this._drawSelfHPArc();
        this._drawCountdownArc();
        this._drawEnergyArc();
    }

    /**
     * Draw base circle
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
     * Draw opponent HP arc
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

        if (this._hpLabelOpponent) {
            this._hpLabelOpponent.string = `${this.opponentHP}/${this.maxOpponentHP}`;
        }
    }

    /**
     * Draw self HP arc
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

        if (this._hpLabelSelf) {
            this._hpLabelSelf.string = `${this.selfHP}/${this.maxSelfHP}`;
        }
    }

    /**
     * Draw countdown arc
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
     * Draw energy arc
     */
    private _drawEnergyArc(): void {
        const g = this._energyArcGraphics;
        g.clear();

        const percentage = Math.min(1, this.energy / this.maxEnergy);
        if (percentage <= 0) {
            return;
        }

        const arcLength = this._ENERGY_ARC_END - this._ENERGY_ARC_START;
        const currentEndAngle = this._ENERGY_ARC_START + (arcLength * percentage);

        g.arc(0, 0, this.radius - 15, this._ENERGY_ARC_START, currentEndAngle, false);
        g.strokeColor = this._getEnergyColor(percentage);
        g.lineWidth = this.thickness * 0.8;
        g.lineCap = Graphics.CapStyle.ROUND;
        g.stroke();

        if (this._energyLabel) {
            this._energyLabel.string = `${Math.floor(this.energy)}/${this.maxEnergy}`;
        }
    }

    /**
     * Get HP color
     */
    private _getHPColor(percentage: number): CcColor {
        if (percentage > 0.5) {
            return new CcColor(100, 255, 100, 255);
        } else if (percentage > 0.2) {
            return new CcColor(255, 165, 0, 255);
        } else {
            return new CcColor(255, 50, 50, 255);
        }
    }

    /**
     * Get countdown color
     */
    private _getCountdownColor(percentage: number): CcColor {
        const secondsRemaining = percentage * this.countdownTime;
        if (secondsRemaining > 5) {
            return new CcColor(100, 200, 255, 255);
        } else {
            return new CcColor(255, 50, 50, 255);
        }
    }

    /**
     * Get energy color
     */
    private _getEnergyColor(percentage: number): CcColor {
        if (percentage >= 1.0) {
            return new CcColor(255, 100, 100, 255); // Red for ultimate ready
        } else if (percentage > 0.5) {
            return new CcColor(255, 200, 0, 255); // Gold
        } else {
            return new CcColor(100, 150, 255, 255); // Blue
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
     * Update skill effects
     */
    private _updateSkillEffects(deltaTime: number): void {
        for (let i = this._skillEffectAnimations.length - 1; i >= 0; i--) {
            const anim = this._skillEffectAnimations[i];
            anim.duration -= deltaTime;

            if (anim.duration <= 0) {
                this._skillEffectAnimations.splice(i, 1);
            }
        }
    }

    /**
     * Set HP value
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
     * Set energy value
     */
    public setEnergy(current: number, max: number): void {
        this.maxEnergy = max;
        this.energy = Math.max(0, Math.min(current, max));
        this._drawEnergyArc();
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

        const xPos = isOpponent ? -100 : 100;
        const yPos = isOpponent ? 100 : -100;
        damageNode.setPosition(xPos, yPos, 0);

        const label = damageNode.getComponent(Label);
        if (label) {
            label.string = `-${value}`;
            label.color = new CcColor(255, 50, 50, 255);
        }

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
     * Show heal number with floating animation
     */
    public showHeal(value: number, isOpponent: boolean): void {
        const healNode = this._getDamageNode();
        if (!healNode) {
            return;
        }

        healNode.active = true;

        const xPos = isOpponent ? -100 : 100;
        const yPos = isOpponent ? 100 : -100;
        healNode.setPosition(xPos, yPos, 0);

        const label = healNode.getComponent(Label);
        if (label) {
            label.string = `+${value}`;
            label.color = new CcColor(100, 255, 100, 255);
        }

        tween(healNode)
            .to(0.5, {
                position: new Vec3(xPos, yPos + 100, 0)
            }, {
                easing: 'sineOut'
            })
            .call(() => {
                this._returnDamageNode(healNode);
            })
            .start();
    }

    /**
     * Show skill effect animation
     */
    public showSkillEffect(effectType: SkillType, isOpponent: boolean): void {
        const effectNode = new Node('SkillEffect');
        this.node.addChild(effectNode);

        const effectGraphics = effectNode.addComponent(Graphics);

        const xPos = isOpponent ? -100 : 100;
        const yPos = isOpponent ? 100 : -100;
        effectNode.setPosition(xPos, yPos, 0);

        const color = this._getSkillEffectColor(effectType);

        // Draw effect circle
        effectGraphics.circle(0, 0, 30);
        effectGraphics.strokeColor = color;
        effectGraphics.lineWidth = 3;
        effectGraphics.stroke();

        // Animate effect
        tween(effectNode)
            .to(0.3, { scale: new Vec3(2, 2, 1) }, { easing: 'sineOut' })
            .to(0.2, { scale: new Vec3(0, 0, 1) }, { easing: 'sineIn' })
            .call(() => {
                effectNode.destroy();
            })
            .start();

        // Add to animation list
        this._skillEffectAnimations.push({
            effectType,
            targetPosition: new Vec3(xPos, yPos, 0),
            color,
            duration: 0.5
        });
    }

    /**
     * Get skill effect color
     */
    private _getSkillEffectColor(effectType: SkillType): CcColor {
        switch (effectType) {
            case SkillType.HEAL:
                return new CcColor(100, 255, 100, 255);
            case SkillType.DAMAGE:
                return new CcColor(255, 50, 50, 255);
            case SkillType.SHIELD:
                return new CcColor(100, 150, 255, 255);
            case SkillType.SPEED:
                return new CcColor(255, 200, 50, 255);
            default:
                return new CcColor(255, 255, 255, 255);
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
            const newNode = instantiate(this.damageNumberPrefab);
            this.node.addChild(newNode);
            this._damageNumberPool.push(newNode);
            return newNode;
        } else {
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
     * Rotate question display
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
     * Draw custom arc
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
