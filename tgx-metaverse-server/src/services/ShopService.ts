/**
 * ShopService - Manages product catalog, purchases, and daily rotations
 */

import {
    Product,
    ProductCategory,
    ProductRarity,
    InventoryItem,
    ShopCatalog,
    ShopRotation,
    PurchaseResult,
    CurrencyType,
    SHOP_CONFIG,
    DEFAULT_PRODUCTS
} from '../shared/protocols/quizPk/types/Shop';
import { economyService } from './EconomyService';

/**
 * ShopService - Handles shop operations and inventory management
 */
export class ShopService {
    private allProducts: Map<string, Product> = new Map();
    private playerInventories: Map<string, InventoryItem[]> = new Map();
    private currentRotation: ShopRotation | null = null;
    private rotationTimer: NodeJS.Timeout | null = null;

    constructor() {
        this._initializeProducts();
        this._startRotationTimer();
    }

    /**
     * Get current shop catalog
     */
    getShopCatalog(): ShopCatalog {
        if (!this.currentRotation) {
            this._createNewRotation();
        }

        return {
            allProducts: Array.from(this.allProducts.values()),
            currentRotation: this.currentRotation!,
            nextRotationTime: this._getNextRotationTime()
        };
    }

    /**
     * Get products by category
     */
    getProductsByCategory(category: ProductCategory): Product[] {
        return Array.from(this.allProducts.values()).filter(p => p.category === category);
    }

    /**
     * Get product by ID
     */
    getProduct(productId: string): Product | undefined {
        return this.allProducts.get(productId);
    }

    /**
     * Purchase a product
     */
    purchaseProduct(
        playerId: string,
        productId: string,
        currencyType: CurrencyType
    ): PurchaseResult {
        const product = this.allProducts.get(productId);

        if (!product) {
            return { success: false, error: 'Product not found' };
        }

        if (!product.available) {
            return { success: false, error: 'Product not available' };
        }

        // Check if rotation has ended
        if (product.rotationEnd && Date.now() > product.rotationEnd) {
            return { success: false, error: 'Product rotation ended' };
        }

        // Determine price
        const price = currencyType === CurrencyType.COINS ? product.priceCoins : product.priceGems;

        if (!price) {
            return { success: false, error: 'Currency not accepted for this product' };
        }

        // Check and deduct balance
        const deductResult = economyService.deductBalance(
            playerId,
            currencyType,
            price,
            product.id,
            product.name
        );

        if (!deductResult.success) {
            return { success: false, error: deductResult.error || 'Purchase failed' };
        }

        // Add to inventory
        const inventoryItem = this._addToInventory(playerId, product);

        return {
            success: true,
            transactionId: `purchase_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
            newBalance: deductResult.newBalance,
            inventoryItem
        };
    }

    /**
     * Get player's inventory
     */
    getPlayerInventory(playerId: string): InventoryItem[] {
        let inventory = this.playerInventories.get(playerId);

        if (!inventory) {
            inventory = [];
            this.playerInventories.set(playerId, inventory);
        }

        return inventory;
    }

    /**
     * Equip an inventory item
     */
    equipItem(playerId: string, productId: string): { success: boolean; error?: string } {
        const inventory = this.getPlayerInventory(playerId);
        const item = inventory.find(i => i.productId === productId);

        if (!item) {
            return { success: false, error: 'Item not found in inventory' };
        }

        if (item.quantity <= 0) {
            return { success: false, error: 'Item not available' };
        }

        // Unequip other items in the same category (for avatars and frames)
        const product = this.allProducts.get(productId);
        if (product && (product.category === ProductCategory.AVATARS || product.category === ProductCategory.FRAMES)) {
            inventory.forEach(i => {
                const p = this.allProducts.get(i.productId);
                if (p && p.category === product.category) {
                    i.equipped = false;
                }
            });
        }

        item.equipped = true;
        return { success: true };
    }

    /**
     * Unequip an inventory item
     */
    unequipItem(playerId: string, productId: string): { success: boolean; error?: string } {
        const inventory = this.getPlayerInventory(playerId);
        const item = inventory.find(i => i.productId === productId);

        if (!item) {
            return { success: false, error: 'Item not found in inventory' };
        }

        item.equipped = false;
        return { success: true };
    }

    /**
     * Use an inventory item (for power-ups and tickets)
     */
    useItem(playerId: string, productId: string): { success: boolean; error?: string } {
        const inventory = this.getPlayerInventory(playerId);
        const item = inventory.find(i => i.productId === productId);

        if (!item) {
            return { success: false, error: 'Item not found in inventory' };
        }

        if (item.quantity <= 0) {
            return { success: false, error: 'Item not available' };
        }

        const product = this.allProducts.get(productId);
        if (!product) {
            return { success: false, error: 'Product not found' };
        }

        // Check if item is consumable
        if (!product.stackable) {
            return { success: false, error: 'Item cannot be used' };
        }

        // Decrease quantity
        item.quantity--;

        return { success: true };
    }

    /**
     * Refresh shop rotation (called by timer)
     */
    refreshShop(): void {
        this._createNewRotation();
    }

    /**
     * Initialize products from catalog
     */
    private _initializeProducts(): void {
        DEFAULT_PRODUCTS.forEach(product => {
            this.allProducts.set(product.id, product);
        });
    }

    /**
     * Create new shop rotation
     */
    private _createNewRotation(): void {
        const now = Date.now();
        const rotationEndTime = now + SHOP_CONFIG.ROTATION_INTERVAL;

        // Select products for this rotation using weighted random
        const selectedProducts = this._selectProductsForRotation();

        // Update rotation end time
        const rotationProducts = selectedProducts.map(p => ({
            ...p,
            rotationEnd: rotationEndTime
        }));

        this.currentRotation = {
            rotationId: `rotation_${Date.now()}`,
            startTime: now,
            endTime: rotationEndTime,
            products: rotationProducts
        };

        console.log(`[ShopService] New rotation created: ${this.currentRotation.rotationId}`);
    }

    /**
     * Select products for rotation using weighted random
     */
    private _selectProductsForRotation(): Product[] {
        const availableProducts = Array.from(this.allProducts.values());
        const selected: Product[] = [];

        // Select products based on rarity weights
        for (let i = 0; i < SHOP_CONFIG.PRODUCTS_PER_ROTATION; i++) {
            const rarity = this._selectRarity();
            const productsOfRarity = availableProducts.filter(p => p.rarity === rarity);

            if (productsOfRarity.length > 0) {
                // Random select from products of this rarity
                const product = productsOfRarity[Math.floor(Math.random() * productsOfRarity.length)];
                selected.push(product);
            }
        }

        return selected;
    }

    /**
     * Select rarity using weighted random
     */
    private _selectRarity(): ProductRarity {
        const roll = Math.random() * 100;

        if (roll < SHOP_CONFIG.RARITY_WEIGHTS.LEGENDARY) {
            return ProductRarity.LEGENDARY;
        } else if (roll < SHOP_CONFIG.RARITY_WEIGHTS.LEGENDARY + SHOP_CONFIG.RARITY_WEIGHTS.RARE) {
            return ProductRarity.RARE;
        } else {
            return ProductRarity.COMMON;
        }
    }

    /**
     * Get next rotation time
     */
    private _getNextRotationTime(): number {
        if (!this.currentRotation) {
            return Date.now() + SHOP_CONFIG.ROTATION_INTERVAL;
        }

        return this.currentRotation.endTime;
    }

    /**
     * Start rotation timer
     */
    private _startRotationTimer(): void {
        // Calculate time until next rotation
        const now = Date.now();
        const nextRotationTime = this._getNextRotationTime();
        const delay = nextRotationTime - now;

        if (this.rotationTimer) {
            clearTimeout(this.rotationTimer);
        }

        this.rotationTimer = setTimeout(() => {
            this.refreshShop();
            this._startRotationTimer(); // Schedule next rotation
        }, delay);
    }

    /**
     * Add item to inventory
     */
    private _addToInventory(playerId: string, product: Product): InventoryItem {
        let inventory = this.playerInventories.get(playerId);

        if (!inventory) {
            inventory = [];
            this.playerInventories.set(playerId, inventory);
        }

        // Check if item already exists in inventory
        let inventoryItem = inventory.find(i => i.productId === product.id);

        if (inventoryItem) {
            // Increase quantity if stackable
            if (product.stackable) {
                inventoryItem.quantity++;
            }
        } else {
            // Add new item
            inventoryItem = {
                productId: product.id,
                quantity: 1,
                equipped: false,
                purchaseDate: Date.now()
            };

            // Auto-equip if it's an avatar or frame (first one)
            if (product.category === ProductCategory.AVATARS || product.category === ProductCategory.FRAMES) {
                const hasOtherEquipped = inventory.some(i => {
                    const p = this.allProducts.get(i.productId);
                    return p && p.category === product.category && i.equipped;
                });

                if (!hasOtherEquipped) {
                    inventoryItem.equipped = true;
                }
            }

            inventory.push(inventoryItem);
        }

        return inventoryItem;
    }
}

// Export singleton instance
export const shopService = new ShopService();
