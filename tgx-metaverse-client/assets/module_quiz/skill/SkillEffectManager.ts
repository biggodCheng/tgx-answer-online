import { Skill, SkillType, ActiveEffect, BattlePlayerExtended } from '../../../../../tgx-metaverse-server/src/shared/protocols/quizPk/types/Skill';

/**
 * SkillEffectManager - Handles skill effect application and calculations
 * Manages active effects, damage calculations, and stat modifications
 */
export class SkillEffectManager {
    private _activeEffects: Map<string, ActiveEffect[]>;
    private _effectUpdateCallback: (playerId: string, effects: ActiveEffect[]) => void;

    constructor() {
        this._activeEffects = new Map();
    }

    /**
     * Set callback for effect updates
     */
    public setEffectUpdateCallback(callback: (playerId: string, effects: ActiveEffect[]) => void): void {
        this._effectUpdateCallback = callback;
    }

    /**
     * Get active effects for a player
     */
    public getActiveEffects(playerId: string): ActiveEffect[] {
        return this._activeEffects.get(playerId) || [];
    }

    /**
     * Add active effect to a player
     */
    public addActiveEffect(playerId: string, effect: ActiveEffect): void {
        let effects = this._activeEffects.get(playerId);
        if (!effects) {
            effects = [];
            this._activeEffects.set(playerId, effects);
        }
        effects.push(effect);

        if (this._effectUpdateCallback) {
            this._effectUpdateCallback(playerId, effects);
        }
    }

    /**
     * Remove expired effects based on current time
     */
    public removeExpiredEffects(playerId: string, currentTime: number): void {
        const effects = this._activeEffects.get(playerId);
        if (!effects) {
            return;
        }

        const validEffects = effects.filter(effect => {
            return (currentTime - effect.startTime) < (effect.duration * 1000);
        });

        if (validEffects.length !== effects.length) {
            this._activeEffects.set(playerId, validEffects);
            if (this._effectUpdateCallback) {
                this._effectUpdateCallback(playerId, validEffects);
            }
        }
    }

    /**
     * Clear all effects for a player
     */
    public clearEffects(playerId: string): void {
        this._activeEffects.delete(playerId);
        if (this._effectUpdateCallback) {
            this._effectUpdateCallback(playerId, []);
        }
    }

    /**
     * Calculate actual damage with shield mitigation
     */
    public calculateActualDamage(baseDamage: number, targetEffects: ActiveEffect[]): number {
        let actualDamage = baseDamage;

        for (const effect of targetEffects) {
            if (effect.effectType === 'shield') {
                // Shield reduces damage by percentage
                actualDamage *= (1 - effect.value);
            }
        }

        return Math.max(0, Math.round(actualDamage));
    }

    /**
     * Calculate speed boost from active effects
     */
    public calculateSpeedBoost(effects: ActiveEffect[]): number {
        let boost = 0;

        for (const effect of effects) {
            if (effect.effectType === 'speed') {
                boost += effect.value;
            }
        }

        return Math.min(boost, 1.0); // Cap at 100% boost
    }

    /**
     * Apply heal effect to player
     */
    public applyHeal(target: BattlePlayerExtended, amount: number): BattlePlayerExtended {
        const oldHealth = target.health;
        target.health = Math.min(target.maxHealth, target.health + amount);

        const healEffect: ActiveEffect = {
            effectType: 'heal',
            value: target.health - oldHealth,
            duration: 0,
            startTime: Date.now()
        };

        this.addActiveEffect(target.playerId, healEffect);
        return target;
    }

    /**
     * Apply damage effect to player
     */
    public applyDamage(target: BattlePlayerExtended, baseAmount: number): BattlePlayerExtended {
        const targetEffects = this.getActiveEffects(target.playerId);
        const actualDamage = this.calculateActualDamage(baseAmount, targetEffects);

        target.health = Math.max(0, target.health - actualDamage);

        const damageEffect: ActiveEffect = {
            effectType: 'damage',
            value: actualDamage,
            duration: 0,
            startTime: Date.now()
        };

        this.addActiveEffect(target.playerId, damageEffect);
        return target;
    }

    /**
     * Apply shield effect to player
     */
    public applyShield(target: BattlePlayerExtended, reduction: number, duration: number): BattlePlayerExtended {
        const shieldEffect: ActiveEffect = {
            effectType: 'shield',
            value: reduction,
            duration: duration,
            startTime: Date.now()
        };

        this.addActiveEffect(target.playerId, shieldEffect);
        return target;
    }

    /**
     * Apply speed boost effect to player
     */
    public applySpeedBoost(target: BattlePlayerExtended, boost: number, duration: number): BattlePlayerExtended {
        const speedEffect: ActiveEffect = {
            effectType: 'speed',
            value: boost,
            duration: duration,
            startTime: Date.now()
        };

        this.addActiveEffect(target.playerId, speedEffect);
        return target;
    }

    /**
     * Apply skill effect based on skill type
     */
    public applySkill(skill: Skill, target: BattlePlayerExtended): BattlePlayerExtended {
        switch (skill.type) {
            case SkillType.HEAL:
                return this.applyHeal(target, skill.effect.value);

            case SkillType.DAMAGE:
                return this.applyDamage(target, skill.effect.value);

            case SkillType.SHIELD:
                return this.applyShield(target, skill.effect.value, skill.effect.duration || 5);

            case SkillType.SPEED:
                return this.applySpeedBoost(target, skill.effect.value, skill.effect.duration || 8);

            default:
                return target;
        }
    }

    /**
     * Update all effects (call each frame/update)
     */
    public updateEffects(currentTime: number): void {
        for (const playerId of this._activeEffects.keys()) {
            this.removeExpiredEffects(playerId, currentTime);
        }
    }

    /**
     * Check if player has effect of specific type
     */
    public hasEffect(playerId: string, effectType: ActiveEffect['effectType']): boolean {
        const effects = this.getActiveEffects(playerId);
        return effects.some(effect => effect.effectType === effectType);
    }

    /**
     * Get effect value for specific type
     */
    public getEffectValue(playerId: string, effectType: ActiveEffect['effectType']): number {
        const effects = this.getActiveEffects(playerId);
        const effect = effects.find(e => e.effectType === effectType);
        return effect ? effect.value : 0;
    }

    /**
     * Serialize all effects
     */
    public serialize(): Record<string, ActiveEffect[]> {
        const serialized: Record<string, ActiveEffect[]> = {};
        for (const [playerId, effects] of this._activeEffects.entries()) {
            serialized[playerId] = effects;
        }
        return serialized;
    }

    /**
     * Deserialize effects
     */
    public deserialize(data: Record<string, ActiveEffect[]>): void {
        this._activeEffects.clear();
        for (const [playerId, effects] of Object.entries(data)) {
            this._activeEffects.set(playerId, effects);
        }
    }

    /**
     * Reset all effects
     */
    public reset(): void {
        this._activeEffects.clear();
    }
}
