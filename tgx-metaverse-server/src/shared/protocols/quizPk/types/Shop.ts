/**
 * Shop and Economy System Types
 * Defines product catalogs, currency management, and transaction history
 */

/**
 * Currency types in the game
 */
export enum CurrencyType {
    COINS = 'coins',           // Earned through gameplay
    GEMS = 'gems'              // Premium currency
}

/**
 * Product categories in the shop
 */
export enum ProductCategory {
    AVATARS = 'avatars',       // Character avatars
    FRAMES = 'frames',         // Profile frames
    POWER_UPS = 'power_ups',   // Battle power-ups
    TICKETS = 'tickets'        // Battle tickets
}

/**
 * Product rarity levels
 */
export enum ProductRarity {
    COMMON = 'common',         // 94% chance
    RARE = 'rare',             // 5% chance
    LEGENDARY = 'legendary'    // 1% chance
}

/**
 * Product definition
 */
export interface Product {
    id: string;
    name: string;
    description: string;
    category: ProductCategory;
    rarity: ProductRarity;
    priceCoins?: number;       // Optional coin price
    priceGems?: number;        // Optional gem price
    icon: string;              // Asset path
    effect?: string;           // Effect description for power-ups
    duration?: number;         // Duration in seconds for power-ups
    stackable: boolean;        // Can be purchased multiple times
    maxStack?: number;         // Maximum stack size
    available: boolean;        // Currently in shop
    rotationEnd?: number;      // Unix timestamp when rotation ends
}

/**
 * Player's inventory item
 */
export interface InventoryItem {
    productId: string;
    quantity: number;
    equipped: boolean;
    purchaseDate: number;      // Unix timestamp
}

/**
 * Transaction types
 */
export enum TransactionType {
    PURCHASE = 'purchase',
    REFUND = 'refund',
    EARN_COINS = 'earn_coins',
    EARN_GEMS = 'earn_gems',
    BATTLE_REWARD = 'battle_reward',
    DAILY_BONUS = 'daily_bonus',
    GIFT = 'gift'
}

/**
 * Transaction record
 */
export interface Transaction {
    id: string;
    playerId: string;
    type: TransactionType;
    currencyType: CurrencyType;
    amount: number;            // Positive for earnings, negative for spending
    productId?: string;        // For purchases/refunds
    productName?: string;
    timestamp: number;         // Unix timestamp
    refundableUntil?: number;  // Unix timestamp (5 minutes after purchase)
}

/**
 * Player's currency balance
 */
export interface CurrencyBalance {
    coins: number;
    gems: number;
    lastUpdated: number;       // Unix timestamp
}

/**
 * Shop rotation configuration
 */
export interface ShopRotation {
    rotationId: string;
    startTime: number;         // Unix timestamp
    endTime: number;           // Unix timestamp
    products: Product[];       // Available products in this rotation
}

/**
 * Shop catalog with all available products
 */
export interface ShopCatalog {
    allProducts: Product[];
    currentRotation: ShopRotation;
    nextRotationTime: number;
}

/**
 * Purchase result
 */
export interface PurchaseResult {
    success: boolean;
    transactionId?: string;
    newBalance?: CurrencyBalance;
    inventoryItem?: InventoryItem;
    error?: string;
}

/**
 * Refund result
 */
export interface RefundResult {
    success: boolean;
    transactionId?: string;
    refundedAmount?: number;
    newBalance?: CurrencyBalance;
    error?: string;
}

/**
 * Shop configuration
 */
export const SHOP_CONFIG = {
    // Daily refresh schedule (4 times per day: 00:00, 06:00, 12:00, 18:00 UTC)
    ROTATION_INTERVAL: 6 * 60 * 60 * 1000, // 6 hours in milliseconds

    // Refund window: 5 minutes
    REFUND_WINDOW: 5 * 60 * 1000,

    // Price ranges by rarity
    PRICES: {
        COMMON: {
            minCoins: 300,
            maxCoins: 500
        },
        RARE: {
            minCoins: 1500,
            maxCoins: 2000,
            minGems: 40,
            maxGems: 50
        },
        LEGENDARY: {
            minCoins: 4000,
            maxCoins: 5000,
            minGems: 150,
            maxGems: 200
        }
    },

    // Rarity weights for random selection
    RARITY_WEIGHTS: {
        COMMON: 94,    // 94%
        RARE: 5,       // 5%
        LEGENDARY: 1   // 1%
    },

    // Products per rotation
    PRODUCTS_PER_ROTATION: 8,

    // Initial currency balance for new players
    INITIAL_BALANCE: {
        coins: 1000,
        gems: 50
    }
};

/**
 * Power-up definitions
 */
export const POWER_UPS = {
    SCORE_DOUBLE: {
        id: 'powerup_score_double',
        name: '成绩翻倍卡',
        description: '本题答对奖励×2',
        priceCoins: 200,
        rarity: ProductRarity.COMMON,
        duration: 0
    },
    COMBO_PROTECTION: {
        id: 'powerup_combo_protection',
        name: '连击保护卡',
        description: '答错或放弃1题不中断连击',
        priceCoins: 150,
        rarity: ProductRarity.COMMON,
        duration: 0
    },
    ENERGY_BOOST: {
        id: 'powerup_energy_boost',
        name: '能量加速卡',
        description: '能量自动恢复速度×2，持续30秒',
        priceCoins: 100,
        rarity: ProductRarity.COMMON,
        duration: 30
    },
    SHIELD: {
        id: 'powerup_shield',
        name: '护盾卡',
        description: '抵挡15秒的一切伤害',
        priceCoins: 250,
        rarity: ProductRarity.COMMON,
        duration: 15
    },
    FREEZE: {
        id: 'powerup_freeze',
        name: '冷冻卡',
        description: '冻结对手答题15秒',
        priceCoins: 300,
        rarity: ProductRarity.COMMON,
        duration: 15
    },
    TIME_PRESSURE: {
        id: 'powerup_time_pressure',
        name: '时间加压卡',
        description: '对手下一题限时5秒',
        priceCoins: 150,
        rarity: ProductRarity.COMMON,
        duration: 0
    },
    ENERGY_SEAL: {
        id: 'powerup_energy_seal',
        name: '能量封印卡',
        description: '对手30秒无法获得自动恢复能量',
        priceCoins: 200,
        rarity: ProductRarity.COMMON,
        duration: 30
    },
    ULTIMATE_RESET: {
        id: 'powerup_ultimate_reset',
        name: '绝招重置卡',
        description: '清空对手绝招格1格',
        priceCoins: 250,
        rarity: ProductRarity.COMMON,
        duration: 0
    },
    TYPE_LOCK: {
        id: 'powerup_type_lock',
        name: '题型锁定卡',
        description: '强制对手选择指定题型',
        priceCoins: 200,
        rarity: ProductRarity.COMMON,
        duration: 0
    }
};

/**
 * Default product catalog
 */
export const DEFAULT_PRODUCTS: Product[] = [
    // Power-ups
    {
        id: POWER_UPS.SCORE_DOUBLE.id,
        name: POWER_UPS.SCORE_DOUBLE.name,
        description: POWER_UPS.SCORE_DOUBLE.description,
        category: ProductCategory.POWER_UPS,
        rarity: ProductRarity.COMMON,
        priceCoins: POWER_UPS.SCORE_DOUBLE.priceCoins,
        icon: 'powerups/score_double',
        effect: 'score_double',
        stackable: true,
        maxStack: 99,
        available: true
    },
    {
        id: POWER_UPS.COMBO_PROTECTION.id,
        name: POWER_UPS.COMBO_PROTECTION.name,
        description: POWER_UPS.COMBO_PROTECTION.description,
        category: ProductCategory.POWER_UPS,
        rarity: ProductRarity.COMMON,
        priceCoins: POWER_UPS.COMBO_PROTECTION.priceCoins,
        icon: 'powerups/combo_protection',
        effect: 'combo_protection',
        stackable: true,
        maxStack: 99,
        available: true
    },
    {
        id: POWER_UPS.ENERGY_BOOST.id,
        name: POWER_UPS.ENERGY_BOOST.name,
        description: POWER_UPS.ENERGY_BOOST.description,
        category: ProductCategory.POWER_UPS,
        rarity: ProductRarity.COMMON,
        priceCoins: POWER_UPS.ENERGY_BOOST.priceCoins,
        icon: 'powerups/energy_boost',
        effect: 'energy_boost',
        duration: POWER_UPS.ENERGY_BOOST.duration,
        stackable: true,
        maxStack: 99,
        available: true
    },
    {
        id: POWER_UPS.SHIELD.id,
        name: POWER_UPS.SHIELD.name,
        description: POWER_UPS.SHIELD.description,
        category: ProductCategory.POWER_UPS,
        rarity: ProductRarity.COMMON,
        priceCoins: POWER_UPS.SHIELD.priceCoins,
        icon: 'powerups/shield',
        effect: 'shield',
        duration: POWER_UPS.SHIELD.duration,
        stackable: true,
        maxStack: 99,
        available: true
    },
    {
        id: POWER_UPS.FREEZE.id,
        name: POWER_UPS.FREEZE.name,
        description: POWER_UPS.FREEZE.description,
        category: ProductCategory.POWER_UPS,
        rarity: ProductRarity.COMMON,
        priceCoins: POWER_UPS.FREEZE.priceCoins,
        icon: 'powerups/freeze',
        effect: 'freeze',
        duration: POWER_UPS.FREEZE.duration,
        stackable: true,
        maxStack: 99,
        available: true
    },
    {
        id: POWER_UPS.TIME_PRESSURE.id,
        name: POWER_UPS.TIME_PRESSURE.name,
        description: POWER_UPS.TIME_PRESSURE.description,
        category: ProductCategory.POWER_UPS,
        rarity: ProductRarity.COMMON,
        priceCoins: POWER_UPS.TIME_PRESSURE.priceCoins,
        icon: 'powerups/time_pressure',
        effect: 'time_pressure',
        stackable: true,
        maxStack: 99,
        available: true
    },
    {
        id: POWER_UPS.ENERGY_SEAL.id,
        name: POWER_UPS.ENERGY_SEAL.name,
        description: POWER_UPS.ENERGY_SEAL.description,
        category: ProductCategory.POWER_UPS,
        rarity: ProductRarity.COMMON,
        priceCoins: POWER_UPS.ENERGY_SEAL.priceCoins,
        icon: 'powerups/energy_seal',
        effect: 'energy_seal',
        duration: POWER_UPS.ENERGY_SEAL.duration,
        stackable: true,
        maxStack: 99,
        available: true
    },
    {
        id: POWER_UPS.ULTIMATE_RESET.id,
        name: POWER_UPS.ULTIMATE_RESET.name,
        description: POWER_UPS.ULTIMATE_RESET.description,
        category: ProductCategory.POWER_UPS,
        rarity: ProductRarity.COMMON,
        priceCoins: POWER_UPS.ULTIMATE_RESET.priceCoins,
        icon: 'powerups/ultimate_reset',
        effect: 'ultimate_reset',
        stackable: true,
        maxStack: 99,
        available: true
    },
    {
        id: POWER_UPS.TYPE_LOCK.id,
        name: POWER_UPS.TYPE_LOCK.name,
        description: POWER_UPS.TYPE_LOCK.description,
        category: ProductCategory.POWER_UPS,
        rarity: ProductRarity.COMMON,
        priceCoins: POWER_UPS.TYPE_LOCK.priceCoins,
        icon: 'powerups/type_lock',
        effect: 'type_lock',
        stackable: true,
        maxStack: 99,
        available: true
    },
    // Tickets (placeholder for future implementation)
    {
        id: 'ticket_battle_1',
        name: '对战入场券',
        description: '额外对战次数',
        category: ProductCategory.TICKETS,
        rarity: ProductRarity.COMMON,
        priceCoins: 100,
        icon: 'tickets/battle_1',
        stackable: true,
        maxStack: 10,
        available: true
    }
];
