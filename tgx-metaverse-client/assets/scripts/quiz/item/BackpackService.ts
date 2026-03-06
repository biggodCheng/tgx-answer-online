import { ItemType, ItemQuality, BackpackItem, ItemStats } from './ItemTypes';

/**
 * Backpack Service
 * Manages player's item inventory
 */
export class BackpackService {
    private static instance: BackpackService;
    private backpack: Map<string, BackpackItem> = new Map();
    private itemStats: Map<string, ItemStats> = new Map();

    private constructor() {
        this.loadFromStorage();
    }

    public static getInstance(): BackpackService {
        if (!BackpackService.instance) {
            BackpackService.instance = new BackpackService();
        }
        return BackpackService.instance;
    }

    /**
     * Get all items in backpack
     */
    public async getBackpack(): Promise<BackpackItem[]> {
        return Array.from(this.backpack.values());
    }

    /**
     * Get items filtered by type
     */
    public async getItemsByType(itemType: ItemType): Promise<BackpackItem[]> {
        return Array.from(this.backpack.values()).filter(item => item.itemType === itemType);
    }

    /**
     * Get items filtered by quality
     */
    public async getItemsByQuality(quality: ItemQuality): Promise<BackpackItem[]> {
        return Array.from(this.backpack.values()).filter(item => item.quality === quality);
    }

    /**
     * Get item by ID
     */
    public getItem(itemId: string): BackpackItem | undefined {
        return this.backpack.get(itemId);
    }

    /**
     * Use item - decrease quantity
     */
    public async useItem(itemId: string, quantity: number = 1): Promise<void> {
        const item = this.backpack.get(itemId);
        if (!item) {
            throw new Error(`Item ${itemId} not found in backpack`);
        }

        if (item.quantity < quantity) {
            throw new Error(`Not enough quantity. Have ${item.quantity}, need ${quantity}`);
        }

        item.quantity -= quantity;

        // Update stats
        this.updateItemStats(itemId, 1);

        // Remove item if quantity is 0
        if (item.quantity <= 0) {
            this.backpack.delete(itemId);
        }

        await this.saveToStorage();
    }

    /**
     * Add item to backpack
     */
    public async addItem(itemId: string, itemType: ItemType, quantity: number, quality: ItemQuality = ItemQuality.COMMON): Promise<void> {
        const existingItem = this.backpack.get(itemId);

        if (existingItem) {
            // Stack if same type and quality
            if (existingItem.itemType === itemType && existingItem.quality === quality) {
                existingItem.quantity += quantity;
            } else {
                // Create new entry
                const newItem: BackpackItem = {
                    itemId,
                    itemType,
                    quantity,
                    quality,
                    acquiredAt: new Date()
                };
                this.backpack.set(itemId, newItem);
            }
        } else {
            const newItem: BackpackItem = {
                itemId,
                itemType,
                quantity,
                quality,
                acquiredAt: new Date()
            };
            this.backpack.set(itemId, newItem);
        }

        await this.saveToStorage();
    }

    /**
     * Remove item from backpack
     */
    public async removeItem(itemId: string, quantity: number): Promise<void> {
        const item = this.backpack.get(itemId);
        if (!item) {
            throw new Error(`Item ${itemId} not found in backpack`);
        }

        if (item.quantity < quantity) {
            throw new Error(`Not enough quantity. Have ${item.quantity}, need ${quantity}`);
        }

        item.quantity -= quantity;

        if (item.quantity <= 0) {
            this.backpack.delete(itemId);
        }

        await this.saveToStorage();
    }

    /**
     * Update item count by delta
     */
    public async updateItemCount(itemId: string, delta: number): Promise<void> {
        const item = this.backpack.get(itemId);

        if (!item && delta > 0) {
            throw new Error('Cannot add new item with updateItemCount. Use addItem instead');
        }

        if (item) {
            item.quantity += delta;

            if (item.quantity <= 0) {
                this.backpack.delete(itemId);
            }

            await this.saveToStorage();
        }
    }

    /**
     * Get total count of specific item type
     */
    public getTotalItemCount(itemType: ItemType): number {
        let total = 0;
        for (const item of this.backpack.values()) {
            if (item.itemType === itemType) {
                total += item.quantity;
            }
        }
        return total;
    }

    /**
     * Check if player has enough of an item
     */
    public hasItem(itemId: string, quantity: number = 1): boolean {
        const item = this.backpack.get(itemId);
        return item ? item.quantity >= quantity : false;
    }

    /**
     * Get item statistics
     */
    public getItemStats(itemId: string): ItemStats | undefined {
        return this.itemStats.get(itemId);
    }

    /**
     * Update item usage statistics
     */
    private updateItemStats(itemId: string, uses: number): void {
        let stats = this.itemStats.get(itemId);

        if (!stats) {
            stats = {
                totalUses: 0,
                winsWithItem: 0,
                avgScoreWithItem: 0,
                favoriteItem: ItemType.DOUBLE_SCORE
            };
            this.itemStats.set(itemId, stats);
        }

        stats.totalUses += uses;
    }

    /**
     * Record win with item
     */
    public recordWinWithItem(itemId: string, score: number): void {
        const stats = this.itemStats.get(itemId);
        if (stats) {
            stats.winsWithItem += 1;
            // Update average score
            stats.avgScoreWithItem = (stats.avgScoreWithItem * (stats.winsWithItem - 1) + score) / stats.winsWithItem;
        }
    }

    /**
     * Sort backpack by quality
     */
    public async sortByQuality(): Promise<BackpackItem[]> {
        const qualityOrder = { [ItemQuality.LEGENDARY]: 4, [ItemQuality.EPIC]: 3, [ItemQuality.RARE]: 2, [ItemQuality.COMMON]: 1 };
        return Array.from(this.backpack.values()).sort((a, b) => qualityOrder[b.quality] - qualityOrder[a.quality]);
    }

    /**
     * Sort backpack by type
     */
    public async sortByType(): Promise<BackpackItem[]> {
        return Array.from(this.backpack.values()).sort((a, b) => a.itemType.localeCompare(b.itemType));
    }

    /**
     * Clear all items (for testing)
     */
    public async clearBackpack(): Promise<void> {
        this.backpack.clear();
        await this.saveToStorage();
    }

    /**
     * Save to local storage
     */
    private async saveToStorage(): Promise<void> {
        try {
            const data = {
                backpack: Array.from(this.backpack.entries()),
                itemStats: Array.from(this.itemStats.entries())
            };
            localStorage.setItem('quiz_backpack', JSON.stringify(data));
        } catch (error) {
            console.error('[BackpackService] Failed to save to storage:', error);
        }
    }

    /**
     * Load from local storage
     */
    private loadFromStorage(): void {
        try {
            const dataStr = localStorage.getItem('quiz_backpack');
            if (dataStr) {
                const data = JSON.parse(dataStr);
                this.backpack = new Map(data.backpack || []);
                this.itemStats = new Map(data.itemStats || []);
            }
        } catch (error) {
            console.error('[BackpackService] Failed to load from storage:', error);
            this.backpack = new Map();
            this.itemStats = new Map();
        }
    }

    /**
     * Reset backpack to default state (for new players)
     */
    public async resetToDefault(): Promise<void> {
        this.backpack.clear();

        // Give starter items
        await this.addItem('starter_double_score', ItemType.DOUBLE_SCORE, 3, ItemQuality.COMMON);
        await this.addItem('starter_shield', ItemType.SHIELD, 2, ItemQuality.COMMON);
        await this.addItem('starter_time_extend', ItemType.TIME_EXTEND, 2, ItemQuality.COMMON);

        await this.saveToStorage();
    }
}
