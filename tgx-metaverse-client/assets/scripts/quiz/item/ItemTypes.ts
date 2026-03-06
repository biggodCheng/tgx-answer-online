/**
 * Item Type Enumeration
 * Defines all available item types in the game
 */
export enum ItemType {
    DOUBLE_SCORE = 'double_score',        // 2x score for next answer
    COMBO_PROTECT = 'combo_protect',      // Protect combo from wrong answer
    SPEED_BOOST = 'speed_boost',          // 50% faster answer time
    SHIELD = 'shield',                    // Block next damage
    FREEZE = 'freeze',                    // Freeze opponent for 3s
    TIME_EXTEND = 'time_extend',          // +5s to current question
    ANSWER_REVEAL = 'answer_reveal',      // Reveal one wrong answer
    DAMAGE_BOOST = 'damage_boost',        // 50% more damage next answer
    ENERGY_RESTORE = 'energy_restore'     // +30 energy instantly
}

/**
 * Item Quality Enumeration
 * Defines quality tiers with different power levels
 */
export enum ItemQuality {
    COMMON = 'common',       // Basic stats (1.0x multiplier)
    RARE = 'rare',           // +20% effect (1.2x multiplier)
    EPIC = 'epic',           // +50% effect (1.5x multiplier)
    LEGENDARY = 'legendary'  // +100% effect (2.0x multiplier) + special effect
}

/**
 * Quality Multipliers
 */
export const QUALITY_MULTIPLIERS: Record<ItemQuality, number> = {
    [ItemQuality.COMMON]: 1.0,
    [ItemQuality.RARE]: 1.2,
    [ItemQuality.EPIC]: 1.5,
    [ItemQuality.LEGENDARY]: 2.0
};

/**
 * Quality Colors for UI display
 */
export const QUALITY_COLORS: Record<ItemQuality, string> = {
    [ItemQuality.COMMON]: '#FFFFFF',     // White
    [ItemQuality.RARE]: '#4A90E2',       // Blue
    [ItemQuality.EPIC]: '#9B59B6',       // Purple
    [ItemQuality.LEGENDARY]: '#F39C12'   // Gold
};

/**
 * Item Configuration
 */
export interface ItemConfig {
    type: ItemType;
    name: string;
    description: string;
    icon: string;
    duration?: number;
    value: number;
    cooldown?: number;
    targetType: 'self' | 'opponent' | 'both';
    maxStack?: number;
}

/**
 * Item Effect Definition
 */
export interface ItemEffect {
    type: ItemType;
    value: number;
    duration?: number;
    qualityMultiplier: number;
    calculateValue(quality: ItemQuality): number;
}

/**
 * Backpack Item
 */
export interface BackpackItem {
    itemId: string;
    itemType: ItemType;
    quantity: number;
    quality: ItemQuality;
    acquiredAt: Date;
    expiresAt?: Date;
}

/**
 * Selected Item for Battle
 */
export interface SelectedItem {
    itemId: string;
    itemType: ItemType;
    quality: ItemQuality;
    battlePosition: number; // 1, 2, or 3
    isUsed: boolean;
    config: ItemConfig;
}

/**
 * Item Selection State
 */
export interface ItemSelectionState {
    selectedItems: SelectedItem[];
    countdown: number; // 10s countdown
    maxSelections: number;
    isLocked: boolean;
}

/**
 * Item Use Result
 */
export interface ItemUseResult {
    success: boolean;
    itemId: string;
    effectApplied: boolean;
    remainingUses: number;
    battleImpact: BattleImpact;
    errorMessage?: string;
}

/**
 * Battle Impact from Item Use
 */
export interface BattleImpact {
    scoreChange?: number;
    healthChange?: number;
    energyChange?: number;
    statusEffects?: StatusEffect[];
}

/**
 * Status Effect
 */
export interface StatusEffect {
    type: string;
    value: number;
    duration: number;
    endTime: number;
}

/**
 * Item Drag State
 */
export interface DragItemUse {
    itemId: string;
    startPos: { x: number; y: number };
    currentPos: { x: number; y: number };
    isValidDrop: boolean;
    targetPlayerId?: string;
}

/**
 * Item Purchase Data
 */
export interface ItemPurchase {
    itemId: string;
    itemType: ItemType;
    quality: ItemQuality;
    quantity: number;
    cost: number;
    currency: 'coins' | 'gems';
}

/**
 * Item Statistics
 */
export interface ItemStats {
    totalUses: number;
    winsWithItem: number;
    avgScoreWithItem: number;
    favoriteItem: ItemType;
}
