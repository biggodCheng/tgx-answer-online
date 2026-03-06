import { ENERGY_CONFIG } from '../../../../../tgx-metaverse-server/src/shared/protocols/quizPk/types/Skill';

/**
 * EnergyManager - Manages energy accumulation and consumption for battle skills
 * Handles energy gains from correct answers, combos, and taking damage
 */
export class EnergyManager {
    private _energy: number;
    private _maxEnergy: number;
    private _energyChangedCallback: (energy: number, maxEnergy: number) => void;

    constructor(maxEnergy: number = ENERGY_CONFIG.MAX_ENERGY) {
        this._energy = 0;
        this._maxEnergy = maxEnergy;
    }

    /**
     * Get current energy
     */
    public get energy(): number {
        return this._energy;
    }

    /**
     * Get max energy
     */
    public get maxEnergy(): number {
        return this._maxEnergy;
    }

    /**
     * Get energy percentage (0-1)
     */
    public get energyPercentage(): number {
        return this._energy / this._maxEnergy;
    }

    /**
     * Check if player has enough energy for ultimate
     */
    public get canUseUltimate(): boolean {
        return this._energy >= ENERGY_CONFIG.MAX_ENERGY;
    }

    /**
     * Set callback for energy changes
     */
    public setEnergyChangedCallback(callback: (energy: number, maxEnergy: number) => void): void {
        this._energyChangedCallback = callback;
    }

    /**
     * Add energy from correct answer (+20)
     */
    public addCorrectAnswer(): void {
        this.addEnergy(ENERGY_CONFIG.CORRECT_ANSWER);
    }

    /**
     * Add energy from combo streak (+5)
     */
    public addComboStreak(): void {
        this.addEnergy(ENERGY_CONFIG.COMBO_STREAK);
    }

    /**
     * Add energy from taking hit (+10)
     */
    public addTakingHit(): void {
        this.addEnergy(ENERGY_CONFIG.TAKING_HIT);
    }

    /**
     * Add energy with cap at max
     */
    public addEnergy(amount: number): void {
        const oldEnergy = this._energy;
        this._energy = Math.min(this._maxEnergy, this._energy + amount);

        if (oldEnergy !== this._energy && this._energyChangedCallback) {
            this._energyChangedCallback(this._energy, this._maxEnergy);
        }
    }

    /**
     * Check if player can use a skill with given energy cost
     */
    public canUseSkill(energyCost: number): boolean {
        return this._energy >= energyCost;
    }

    /**
     * Use energy for skill
     * @returns true if successful, false if not enough energy
     */
    public useSkill(energyCost: number): boolean {
        if (!this.canUseSkill(energyCost)) {
            return false;
        }

        this._energy -= energyCost;
        if (this._energyChangedCallback) {
            this._energyChangedCallback(this._energy, this._maxEnergy);
        }
        return true;
    }

    /**
     * Reset energy to zero
     */
    public reset(): void {
        this._energy = 0;
        if (this._energyChangedCallback) {
            this._energyChangedCallback(this._energy, this._maxEnergy);
        }
    }

    /**
     * Set energy to specific value (for sync from server)
     */
    public setEnergy(energy: number): void {
        this._energy = Math.max(0, Math.min(this._maxEnergy, energy));
        if (this._energyChangedCallback) {
            this._energyChangedCallback(this._energy, this._maxEnergy);
        }
    }

    /**
     * Serialize energy state
     */
    public serialize(): { energy: number; maxEnergy: number } {
        return {
            energy: this._energy,
            maxEnergy: this._maxEnergy
        };
    }

    /**
     * Deserialize energy state
     */
    public deserialize(data: { energy: number; maxEnergy: number }): void {
        this._energy = data.energy;
        this._maxEnergy = data.maxEnergy;
        if (this._energyChangedCallback) {
            this._energyChangedCallback(this._energy, this._maxEnergy);
        }
    }
}
