import { Skill, UltimateSkill, DEFAULT_SKILLS, ULTIMATE_SKILL, SkillCooldown, ENERGY_CONFIG } from '../../../../../tgx-metaverse-server/src/shared/protocols/quizPk/types/Skill';
import { EnergyManager } from './EnergyManager';
import { SkillEffectManager } from './SkillEffectManager';
import { BattlePlayerExtended } from '../../../../../tgx-metaverse-server/src/shared/protocols/quizPk/types/Skill';

/**
 * SkillManager - Manages skill usage, cooldowns, and energy
 * Handles skill activation and integration with battle system
 */
export class SkillManager {
    private _skills: Skill[];
    private _ultimateSkill: UltimateSkill;
    private _skillCooldowns: Map<string, SkillCooldown>;
    private _energyManager: EnergyManager;
    private _effectManager: SkillEffectManager;
    private _playerId: string;
    private _cooldownUpdateCallback?: (skillId: string, remainingTime: number) => void;
    private _skillUsedCallback?: (skill: Skill, success: boolean) => void;

    constructor(playerId: string, skills: Skill[] = DEFAULT_SKILLS) {
        this._playerId = playerId;
        this._skills = skills;
        this._ultimateSkill = ULTIMATE_SKILL;
        this._skillCooldowns = new Map();
        this._energyManager = new EnergyManager();
        this._effectManager = new SkillEffectManager();

        // Initialize cooldowns
        this._initializeCooldowns();
    }

    /**
     * Initialize skill cooldowns
     */
    private _initializeCooldowns(): void {
        for (const skill of this._skills) {
            this._skillCooldowns.set(skill.skillId, {
                skillId: skill.skillId,
                remainingTime: 0,
                lastUsedAt: 0
            });
        }

        // Initialize ultimate cooldown
        this._skillCooldowns.set(this._ultimateSkill.skillId, {
            skillId: this._ultimateSkill.skillId,
            remainingTime: 0,
            lastUsedAt: 0
        });
    }

    /**
     * Get energy manager
     */
    public get energyManager(): EnergyManager {
        return this._energyManager;
    }

    /**
     * Get effect manager
     */
    public get effectManager(): SkillEffectManager {
        return this._effectManager;
    }

    /**
     * Set callbacks
     */
    public setCooldownUpdateCallback(callback: (skillId: string, remainingTime: number) => void): void {
        this._cooldownUpdateCallback = callback;
    }

    public setSkillUsedCallback(callback: (skill: Skill, success: boolean) => void): void {
        this._skillUsedCallback = callback;
    }

    /**
     * Get available skills
     */
    public getSkills(): Skill[] {
        return this._skills;
    }

    /**
     * Get ultimate skill
     */
    public getUltimateSkill(): UltimateSkill {
        return this._ultimateSkill;
    }

    /**
     * Check if skill is ready (not on cooldown)
     */
    public isSkillReady(skillId: string): boolean {
        const cooldown = this._skillCooldowns.get(skillId);
        return cooldown ? cooldown.remainingTime <= 0 : false;
    }

    /**
     * Check if player can use skill (energy + cooldown)
     */
    public canUseSkill(skillId: string): boolean {
        const skill = this._getSkillById(skillId);
        if (!skill) {
            return false;
        }

        return this.isSkillReady(skillId) && this._energyManager.canUseSkill(skill.energyCost);
    }

    /**
     * Check if ultimate is available
     */
    public canUseUltimate(): boolean {
        return this.isSkillReady(this._ultimateSkill.skillId) && this._energyManager.canUseUltimate;
    }

    /**
     * Use a skill
     */
    public useSkill(skillId: string, target: BattlePlayerExtended): boolean {
        const skill = this._getSkillById(skillId);
        if (!skill) {
            if (this._skillUsedCallback) {
                this._skillUsedCallback(skill, false);
            }
            return false;
        }

        // Check cooldown
        if (!this.isSkillReady(skillId)) {
            if (this._skillUsedCallback) {
                this._skillUsedCallback(skill, false);
            }
            return false;
        }

        // Check energy
        if (!this._energyManager.useSkill(skill.energyCost)) {
            if (this._skillUsedCallback) {
                this._skillUsedCallback(skill, false);
            }
            return false;
        }

        // Apply skill effect
        this._effectManager.applySkill(skill, target);

        // Set cooldown
        this._setCooldown(skillId, skill.cooldown);

        if (this._skillUsedCallback) {
            this._skillUsedCallback(skill, true);
        }

        return true;
    }

    /**
     * Use ultimate skill
     */
    public useUltimate(target: BattlePlayerExtended): boolean {
        return this.useSkill(this._ultimateSkill.skillId, target);
    }

    /**
     * Get skill by ID
     */
    private _getSkillById(skillId: string): Skill | null {
        if (skillId === this._ultimateSkill.skillId) {
            return this._ultimateSkill;
        }
        return this._skills.find(skill => skill.skillId === skillId) || null;
    }

    /**
     * Set cooldown for skill
     */
    private _setCooldown(skillId: string, cooldown: number): void {
        const cooldownData = this._skillCooldowns.get(skillId);
        if (cooldownData) {
            cooldownData.remainingTime = cooldown;
            cooldownData.lastUsedAt = Date.now();

            if (this._cooldownUpdateCallback) {
                this._cooldownUpdateCallback(skillId, cooldown);
            }
        }
    }

    /**
     * Update cooldowns (call each frame)
     */
    public updateCooldowns(deltaTime: number): void {
        const currentTime = Date.now();

        for (const [skillId, cooldown] of this._skillCooldowns.entries()) {
            if (cooldown.remainingTime > 0) {
                cooldown.remainingTime = Math.max(0, cooldown.remainingTime - deltaTime);

                if (this._cooldownUpdateCallback && cooldown.remainingTime > 0) {
                    this._cooldownUpdateCallback(skillId, cooldown.remainingTime);
                }
            }
        }

        // Update effects
        this._effectManager.updateEffects(currentTime);
    }

    /**
     * Get remaining cooldown time
     */
    public getCooldownRemaining(skillId: string): number {
        const cooldown = this._skillCooldowns.get(skillId);
        return cooldown ? cooldown.remainingTime : 0;
    }

    /**
     * Get cooldown percentage (0-1)
     */
    public getCooldownPercentage(skillId: string): number {
        const skill = this._getSkillById(skillId);
        const remaining = this.getCooldownRemaining(skillId);
        if (!skill || skill.cooldown === 0) {
            return 0;
        }
        return remaining / skill.cooldown;
    }

    /**
     * Reset all cooldowns (for new battle)
     */
    public resetCooldowns(): void {
        for (const cooldown of this._skillCooldowns.values()) {
            cooldown.remainingTime = 0;
            cooldown.lastUsedAt = 0;
        }
    }

    /**
     * Reset all state (energy, cooldowns, effects)
     */
    public reset(): void {
        this._energyManager.reset();
        this.resetCooldowns();
        this._effectManager.reset();
    }

    /**
     * Serialize state
     */
    public serialize(): {
        energy: any;
        cooldowns: Record<string, SkillCooldown>;
        effects: Record<string, any[]>;
    } {
        const cooldowns: Record<string, SkillCooldown> = {};
        for (const [skillId, cooldown] of this._skillCooldowns.entries()) {
            cooldowns[skillId] = { ...cooldown };
        }

        return {
            energy: this._energyManager.serialize(),
            cooldowns,
            effects: this._effectManager.serialize()
        };
    }

    /**
     * Deserialize state
     */
    public deserialize(data: {
        energy: any;
        cooldowns: Record<string, SkillCooldown>;
        effects: Record<string, any[]>;
    }): void {
        this._energyManager.deserialize(data.energy);

        for (const [skillId, cooldown] of Object.entries(data.cooldowns)) {
            this._skillCooldowns.set(skillId, cooldown);
        }

        this._effectManager.deserialize(data.effects);
    }
}
