import { ItemType, ItemConfig } from './ItemTypes';

/**
 * Item Configuration Database
 * Contains all 9 item types with their properties
 */
export const ITEM_CONFIGS: Record<ItemType, ItemConfig> = {
    [ItemType.DOUBLE_SCORE]: {
        type: ItemType.DOUBLE_SCORE,
        name: 'Double Score',
        description: 'Score 2x points on your next correct answer',
        icon: 'textures/items/double_score',
        duration: 1, // Next answer only
        value: 2.0,
        cooldown: 0,
        targetType: 'self',
        maxStack: 3
    },
    [ItemType.COMBO_PROTECT]: {
        type: ItemType.COMBO_PROTECT,
        name: 'Combo Protect',
        description: 'Protect your combo from resetting on wrong answer once',
        icon: 'textures/items/combo_protect',
        duration: 1,
        value: 1.0,
        cooldown: 0,
        targetType: 'self',
        maxStack: 2
    },
    [ItemType.SPEED_BOOST]: {
        type: ItemType.SPEED_BOOST,
        name: 'Speed Boost',
        description: 'Answer 50% faster - increases speed damage bonus',
        icon: 'textures/items/speed_boost',
        duration: 1,
        value: 1.5,
        cooldown: 0,
        targetType: 'self',
        maxStack: 2
    },
    [ItemType.SHIELD]: {
        type: ItemType.SHIELD,
        name: 'Shield',
        description: 'Block the next damage dealt to you',
        icon: 'textures/items/shield',
        duration: 1,
        value: 1.0,
        cooldown: 0,
        targetType: 'self',
        maxStack: 2
    },
    [ItemType.FREEZE]: {
        type: ItemType.FREEZE,
        name: 'Freeze',
        description: 'Freeze opponent for 3 seconds - they cannot answer',
        icon: 'textures/items/freeze',
        duration: 3000, // 3 seconds
        value: 3.0,
        cooldown: 0,
        targetType: 'opponent',
        maxStack: 2
    },
    [ItemType.TIME_EXTEND]: {
        type: ItemType.TIME_EXTEND,
        name: 'Time Extend',
        description: 'Add 5 seconds to current question timer',
        icon: 'textures/items/time_extend',
        duration: 0, // Instant effect
        value: 5.0,
        cooldown: 0,
        targetType: 'self',
        maxStack: 3
    },
    [ItemType.ANSWER_REVEAL]: {
        type: ItemType.ANSWER_REVEAL,
        name: 'Answer Reveal',
        description: 'Remove one wrong answer from the options',
        icon: 'textures/items/answer_reveal',
        duration: 0,
        value: 1.0,
        cooldown: 0,
        targetType: 'self',
        maxStack: 2
    },
    [ItemType.DAMAGE_BOOST]: {
        type: ItemType.DAMAGE_BOOST,
        name: 'Damage Boost',
        description: 'Deal 50% more damage on your next correct answer',
        icon: 'textures/items/damage_boost',
        duration: 1,
        value: 1.5,
        cooldown: 0,
        targetType: 'self',
        maxStack: 3
    },
    [ItemType.ENERGY_RESTORE]: {
        type: ItemType.ENERGY_RESTORE,
        name: 'Energy Restore',
        description: 'Instantly restore 30 energy',
        icon: 'textures/items/energy_restore',
        duration: 0,
        value: 30.0,
        cooldown: 0,
        targetType: 'self',
        maxStack: 5
    }
};

/**
 * Get item config by type
 */
export function getItemConfig(type: ItemType): ItemConfig {
    return ITEM_CONFIGS[type];
}

/**
 * Get all item types
 */
export function getAllItemTypes(): ItemType[] {
    return Object.values(ItemType);
}

/**
 * Get items by target type
 */
export function getItemsByTargetType(targetType: 'self' | 'opponent' | 'both'): ItemConfig[] {
    return Object.values(ITEM_CONFIGS).filter(config => config.targetType === targetType);
}

/**
 * Get items that can be used during battle (instant use items)
 */
export function getBattleItems(): ItemConfig[] {
    return Object.values(ITEM_CONFIGS).filter(config =>
        config.type === ItemType.FREEZE ||
        config.type === ItemType.TIME_EXTEND ||
        config.type === ItemType.ANSWER_REVEAL ||
        config.type === ItemType.ENERGY_RESTORE
    );
}

/**
 * Get items that provide passive effects (pre-battle selection)
 */
export function getPassiveItems(): ItemConfig[] {
    return Object.values(ITEM_CONFIGS).filter(config =>
        config.type === ItemType.DOUBLE_SCORE ||
        config.type === ItemType.COMBO_PROTECT ||
        config.type === ItemType.SPEED_BOOST ||
        config.type === ItemType.SHIELD ||
        config.type === ItemType.DAMAGE_BOOST
    );
}
