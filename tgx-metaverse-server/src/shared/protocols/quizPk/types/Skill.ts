/**
 * Skill System Types for Quiz PK Game
 * Defines skills, energy, effects, and team battle mechanics
 */

/**
 * Skill types with different effects
 */
export enum SkillType {
    HEAL = 'heal',           // Restore health
    DAMAGE = 'damage',       // Direct damage to opponent
    SHIELD = 'shield',       // Temporary damage reduction
    SPEED = 'speed'          // Answer speed boost
}

/**
 * Active effect on a player
 */
export interface ActiveEffect {
    effectType: 'heal' | 'damage' | 'shield' | 'speed';
    value: number;
    duration: number;        // Duration in seconds
    startTime: number;       // Timestamp when effect was applied
}

/**
 * Base skill interface
 */
export interface Skill {
    skillId: string;
    type: SkillType;
    name: string;
    description: string;
    cooldown: number;        // Cooldown in seconds
    energyCost: number;      // Energy required to use
    effect: SkillEffect;
}

/**
 * Skill effect configuration
 */
export interface SkillEffect {
    value: number;           // Effect magnitude (heal amount, damage, etc.)
    duration?: number;       // Duration for temporary effects
    target: 'self' | 'opponent' | 'team';
}

/**
 * Ultimate skill (unlocked at 100 energy)
 */
export interface UltimateSkill extends Skill {
    energyRequired: 100;
    cinematicEffect: string; // Animation/sound effect name
    isUltimate: true;
}

/**
 * Energy manager state
 */
export interface EnergyState {
    energy: number;
    maxEnergy: number;
}

/**
 * Extended battle player with energy and skills
 */
export interface BattlePlayerExtended {
    playerId: string;
    nickname: string;
    health: number;
    maxHealth: number;
    combo: number;
    score: number;
    lastAnswerTime: number;
    consecutiveCorrect: number;
    energy: number;
    maxEnergy: number;
    skills: Skill[];
    ultimateAvailable: boolean;
    activeEffects: ActiveEffect[];
    teamId?: string;         // For 2v2 mode
    role?: 'attacker' | 'supporter'; // For 2v2 mode
}

/**
 * Team formation for 2v2 mode
 */
export interface TeamFormation {
    teamId: string;
    players: BattlePlayerExtended[];
    teamStats: TeamStats;
}

/**
 * Team statistics
 */
export interface TeamStats {
    totalScore: number;
    totalHealth: number;
    averageCombo: number;
    teamEnergy: number;      // Shared team energy pool
}

/**
 * Team battle state (extends base BattleState)
 */
export interface TeamBattleState {
    roomId: string;
    battleMode: '1v1' | '2v2';
    teams: TeamFormation[];
    teamEnergy: Map<string, number>; // Shared team energy per team
    players: BattlePlayerExtended[];
    currentQuestion: any;
    questionIndex: number;
    questionTimer: number;
    battlePhase: 'answering' | 'result' | 'ended';
}

/**
 * Friend invitation for private battles
 */
export interface FriendInvitation {
    invitationId: string;
    fromPlayerId: string;
    toPlayerId: string;
    fromNickname: string;
    toNickname: string;
    createdAt: Date;
    expiresAt: Date;         // 30s timeout
    battleMode: '1v1' | '2v2';
    status: 'pending' | 'accepted' | 'rejected' | 'expired';
}

/**
 * Skill usage request
 */
export interface UseSkillRequest {
    roomId: string;
    playerId: string;
    skillId: string;
    targetPlayerId?: string; // For targeting opponent or teammate
}

/**
 * Skill usage result
 */
export interface UseSkillResult {
    success: boolean;
    skillUsed: Skill;
    effects: ActiveEffect[];
    newEnergy: number;
    error?: string;
}

/**
 * Energy accumulation configuration
 */
export const ENERGY_CONFIG = {
    MAX_ENERGY: 100,
    CORRECT_ANSWER: 20,
    COMBO_STREAK: 5,
    TAKING_HIT: 10,
    SKILL_COSTS: {
        Q_SKILL: 30,
        ULTIMATE: 100
    }
};

/**
 * Default skill definitions
 */
export const DEFAULT_SKILLS: Skill[] = [
    {
        skillId: 'heal_basic',
        type: SkillType.HEAL,
        name: 'Heal',
        description: 'Restore 25 health points',
        cooldown: 10,
        energyCost: 30,
        effect: {
            value: 25,
            target: 'self'
        }
    },
    {
        skillId: 'damage_basic',
        type: SkillType.DAMAGE,
        name: 'Attack',
        description: 'Deal 15 damage to opponent',
        cooldown: 8,
        energyCost: 30,
        effect: {
            value: 15,
            target: 'opponent'
        }
    },
    {
        skillId: 'shield_basic',
        type: SkillType.SHIELD,
        name: 'Shield',
        description: 'Reduce incoming damage by 50% for 5 seconds',
        cooldown: 12,
        energyCost: 30,
        effect: {
            value: 0.5,
            duration: 5,
            target: 'self'
        }
    },
    {
        skillId: 'speed_basic',
        type: SkillType.SPEED,
        name: 'Speed Boost',
        description: 'Answer speed increased by 30% for 8 seconds',
        cooldown: 15,
        energyCost: 30,
        effect: {
            value: 0.3,
            duration: 8,
            target: 'self'
        }
    }
];

/**
 * Ultimate skill definition
 */
export const ULTIMATE_SKILL: UltimateSkill = {
    skillId: 'ultimate_quiz_master',
    type: SkillType.DAMAGE,
    name: 'Quiz Master',
    description: 'Deal 40 damage to opponent and heal 20 HP',
    cooldown: 60,
    energyCost: 100,
    isUltimate: true,
    energyRequired: 100,
    cinematicEffect: 'ultimate_quiz_master_fx',
    effect: {
        value: 40,
        target: 'opponent'
    }
};

/**
 * Skill cooldown state
 */
export interface SkillCooldown {
    skillId: string;
    remainingTime: number;
    lastUsedAt: number;
}
