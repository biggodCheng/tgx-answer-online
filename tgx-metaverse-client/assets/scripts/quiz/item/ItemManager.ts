import { ItemSelectionService } from './ItemSelectionService';
import { ItemUseService, BattlePlayer, Question, BattleState } from './ItemUseService';
import { BackpackService } from './BackpackService';
import { SelectedItem, ItemType, ItemQuality, BackpackItem } from './ItemTypes';

/**
 * Item Manager
 * Central coordinator for all item system operations
 */
export class ItemManager {
    private static instance: ItemManager;
    private backpackService: BackpackService;
    private selectionService: ItemSelectionService;
    private useService: ItemUseService;

    private constructor() {
        this.backpackService = BackpackService.getInstance();
        this.selectionService = ItemSelectionService.getInstance();
        this.useService = ItemUseService.getInstance();
    }

    public static getInstance(): ItemManager {
        if (!ItemManager.instance) {
            ItemManager.instance = new ItemManager();
        }
        return ItemManager.instance;
    }

    /**
     * Initialize item system
     */
    public async initialize(): Promise<void> {
        console.log('[ItemManager] Initializing item system...');

        // Check if player has starter items
        const items = await this.backpackService.getBackpack();
        if (items.length === 0) {
            await this.backpackService.resetToDefault();
        }

        console.log('[ItemManager] Item system initialized');
    }

    /**
     * Start item selection phase before battle
     */
    public async startItemSelection(): Promise<SelectedItem[]> {
        console.log('[ItemManager] Starting item selection...');

        return new Promise((resolve) => {
            // Start selection and wait for confirmation
            this.selectionService.startSelection();

            // Listen for confirmation
            const handleConfirm = (items: SelectedItem[]) => {
                this.selectionService.offStateChanged(handleConfirm);
                resolve(items);
            };

            this.selectionService.onStateChanged((state) => {
                if (state.isLocked) {
                    handleConfirm(state.selectedItems);
                }
            });
        });
    }

    /**
     * Get current selection state
     */
    public getSelectionState() {
        return this.selectionService.getState();
    }

    /**
     * Initialize battle with selected items
     */
    public initializeBattle(
        selectedItems: SelectedItem[],
        battleState: BattleState
    ): void {
        console.log('[ItemManager] Initializing battle with items:', selectedItems.length);

        this.useService.setSelectedItems(selectedItems);
        this.useService.setBattleState(battleState);
    }

    /**
     * Use item during battle
     */
    public async useItem(itemId: string, targetPlayerId?: string): Promise<any> {
        console.log('[ItemManager] Using item:', itemId);

        const result = await this.useService.endDrag(targetPlayerId);

        if (result.success) {
            // Consume item from backpack
            await this.backpackService.useItem(itemId, 1);
        }

        return result;
    }

    /**
     * Get available items during battle
     */
    public getAvailableItems(): SelectedItem[] {
        return this.useService.getAvailableItems();
    }

    /**
     * Check if item can be used
     */
    public canUseItem(itemId: string): boolean {
        return this.useService.canUseItem(itemId);
    }

    /**
     * Handle battle end - return unused items
     */
    public async handleBattleEnd(winnerPlayerId: string, scores: Map<string, number>): Promise<void> {
        console.log('[ItemManager] Handling battle end...');

        const unusedItems = this.selectionService.getUnusedItems();

        // Return unused items to backpack (they weren't consumed)
        console.log(`[ItemManager] Returning ${unusedItems.length} unused items`);

        // Record win statistics
        const winnerItems = this.useService.getAvailableItems();
        winnerItems.forEach(item => {
            const score = scores.get(winnerPlayerId) || 0;
            this.backpackService.recordWinWithItem(item.itemId, score);
        });

        // Clear battle state
        this.useService.resetBattle();
        this.selectionService.clearSelection();
    }

    /**
     * Get backpack items
     */
    public async getBackpack(): Promise<BackpackItem[]> {
        return this.backpackService.getBackpack();
    }

    /**
     * Add item to backpack
     */
    public async addItem(
        itemId: string,
        itemType: ItemType,
        quantity: number,
        quality: ItemQuality = ItemQuality.COMMON
    ): Promise<void> {
        await this.backpackService.addItem(itemId, itemType, quantity, quality);
    }

    /**
     * Purchase item
     */
    public async purchaseItem(
        itemType: ItemType,
        quality: ItemQuality,
        currency: 'coins' | 'gems'
    ): Promise<void> {
        // Calculate cost based on quality
        const baseCost = 100;
        const qualityMultiplier = {
            [ItemQuality.COMMON]: 1,
            [ItemQuality.RARE]: 2,
            [ItemQuality.EPIC]: 5,
            [ItemQuality.LEGENDARY]: 10
        };

        const cost = baseCost * qualityMultiplier[quality];

        // Generate unique item ID
        const itemId = `${itemType}_${Date.now()}_${Math.random()}`;

        // Add to backpack
        await this.backpackService.addItem(itemId, itemType, 1, quality);

        console.log(`[ItemManager] Purchased ${itemType} (${quality}) for ${cost} ${currency}`);
    }

    /**
     * Get item statistics
     */
    public getItemStats(itemId: string) {
        return this.backpackService.getItemStats(itemId);
    }

    /**
     * Sort backpack by quality
     */
    public async sortBackpackByQuality(): Promise<BackpackItem[]> {
        return this.backpackService.sortByQuality();
    }

    /**
     * Sort backpack by type
     */
    public async sortBackpackByType(): Promise<BackpackItem[]> {
        return this.backpackService.sortByType();
    }

    /**
     * Check if player has item
     */
    public hasItem(itemId: string, quantity: number = 1): boolean {
        return this.backpackService.hasItem(itemId, quantity);
    }

    /**
     * Get total count of item type
     */
    public getTotalItemCount(itemType: ItemType): number {
        return this.backpackService.getTotalItemCount(itemType);
    }

    /**
     * Apply item effect to player (called by battle system)
     */
    public applyActiveEffect(
        player: BattlePlayer,
        effectType: string,
        baseValue: number
    ): number {
        // Check for active effects
        const effect = player.activeEffects.find(e => e.type === effectType);

        if (!effect) return baseValue;

        // Apply effect multiplier
        return baseValue * effect.value;
    }

    /**
     * Check if player has shield
     */
    public hasShield(player: BattlePlayer): boolean {
        return player.activeEffects.some(e => e.type === 'shield');
    }

    /**
     * Consume shield
     */
    public consumeShield(player: BattlePlayer): void {
        const index = player.activeEffects.findIndex(e => e.type === 'shield');
        if (index > -1) {
            player.activeEffects.splice(index, 1);
        }
    }

    /**
     * Check if player has combo protect
     */
    public hasComboProtect(player: BattlePlayer): boolean {
        return player.activeEffects.some(e => e.type === 'combo_protect');
    }

    /**
     * Consume combo protect
     */
    public consumeComboProtect(player: BattlePlayer): void {
        const index = player.activeEffects.findIndex(e => e.type === 'combo_protect');
        if (index > -1) {
            player.activeEffects.splice(index, 1);
        }
    }

    /**
     * Clean up expired effects
     */
    public cleanExpiredEffects(player: BattlePlayer): void {
        const now = Date.now();
        player.activeEffects = player.activeEffects.filter(e => e.endTime > now);
    }

    /**
     * Check if player is frozen
     */
    public isFrozen(player: BattlePlayer): boolean {
        if (player.isFrozen && player.freezeEndTime) {
            if (Date.now() < player.freezeEndTime) {
                return true;
            } else {
                // Unfreeze
                player.isFrozen = false;
                player.freezeEndTime = undefined;
            }
        }
        return false;
    }

    /**
     * Reset manager (for testing)
     */
    public async reset(): Promise<void> {
        this.useService.resetBattle();
        this.selectionService.clearSelection();
        await this.backpackService.clearBackpack();
    }
}
