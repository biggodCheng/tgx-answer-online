import { ItemType, ItemQuality, SelectedItem, ItemSelectionState } from './ItemTypes';
import { BackpackService } from './BackpackService';
import { getItemConfig } from './ItemConfig';

/**
 * Item Selection Service
 * Manages item selection before battle with countdown timer
 */
export class ItemSelectionService {
    private static instance: ItemSelectionService;
    private backpackService: BackpackService;
    private state: ItemSelectionState;
    private countdownInterval?: number;
    private selectionStartTime: number = 0;
    private readonly SELECTION_TIME = 10; // 10 seconds
    private readonly MAX_SELECTIONS = 3;
    private stateChangeCallbacks: Array<(state: ItemSelectionState) => void> = [];

    private constructor() {
        this.backpackService = BackpackService.getInstance();
        this.state = {
            selectedItems: [],
            countdown: this.SELECTION_TIME,
            maxSelections: this.MAX_SELECTIONS,
            isLocked: false
        };
    }

    public static getInstance(): ItemSelectionService {
        if (!ItemSelectionService.instance) {
            ItemSelectionService.instance = new ItemSelectionService();
        }
        return ItemSelectionService.instance;
    }

    /**
     * Subscribe to state changes
     */
    public onStateChanged(callback: (state: ItemSelectionState) => void): void {
        this.stateChangeCallbacks.push(callback);
    }

    /**
     * Unsubscribe from state changes
     */
    public offStateChanged(callback: (state: ItemSelectionState) => void): void {
        const index = this.stateChangeCallbacks.indexOf(callback);
        if (index > -1) {
            this.stateChangeCallbacks.splice(index, 1);
        }
    }

    /**
     * Notify state change subscribers
     */
    private notifyStateChanged(): void {
        this.stateChangeCallbacks.forEach(callback => callback({ ...this.state }));
    }

    /**
     * Start item selection phase
     */
    public async startSelection(): Promise<ItemSelectionState> {
        // Reset state
        this.state.selectedItems = [];
        this.state.countdown = this.SELECTION_TIME;
        this.state.isLocked = false;
        this.selectionStartTime = Date.now();

        // Start countdown
        this.startCountdown();

        // Notify listeners
        this.notifyStateChanged();

        return { ...this.state };
    }

    /**
     * Start countdown timer
     */
    private startCountdown(): void {
        if (this.countdownInterval) {
            clearInterval(this.countdownInterval);
        }

        this.countdownInterval = window.setInterval(() => {
            const elapsed = Date.now() - this.selectionStartTime;
            const remaining = Math.max(0, this.SELECTION_TIME - Math.floor(elapsed / 1000));

            this.state.countdown = remaining;
            this.notifyStateChanged();

            if (remaining <= 0) {
                this.lockSelection();
            }
        }, 100); // Update every 100ms for smooth countdown
    }

    /**
     * Lock selection when time runs out or user confirms
     */
    private lockSelection(): void {
        if (this.countdownInterval) {
            clearInterval(this.countdownInterval);
            this.countdownInterval = undefined;
        }

        this.state.isLocked = true;
        this.state.countdown = 0;
        this.notifyStateChanged();
    }

    /**
     * Select an item for battle
     */
    public async selectItem(itemId: string, itemType: ItemType, quality: ItemQuality): Promise<void> {
        if (this.state.isLocked) {
            throw new Error('Selection is locked. Cannot add more items.');
        }

        if (this.state.selectedItems.length >= this.MAX_SELECTIONS) {
            throw new Error(`Maximum ${this.MAX_SELECTIONS} items allowed.`);
        }

        // Check if already selected
        if (this.state.selectedItems.some(item => item.itemId === itemId)) {
            throw new Error('Item already selected.');
        }

        // Check if player has the item
        const hasItem = this.backpackService.hasItem(itemId);
        if (!hasItem) {
            throw new Error('Item not available in backpack.');
        }

        // Get item config
        const config = getItemConfig(itemType);

        // Create selected item
        const selectedItem: SelectedItem = {
            itemId,
            itemType,
            quality,
            battlePosition: this.state.selectedItems.length + 1,
            isUsed: false,
            config
        };

        this.state.selectedItems.push(selectedItem);
        this.notifyStateChanged();
    }

    /**
     * Deselect an item
     */
    public deselectItem(itemId: string): void {
        if (this.state.isLocked) {
            throw new Error('Selection is locked. Cannot remove items.');
        }

        const index = this.state.selectedItems.findIndex(item => item.itemId === itemId);
        if (index > -1) {
            this.state.selectedItems.splice(index, 1);

            // Reassign positions
            this.state.selectedItems.forEach((item, idx) => {
                item.battlePosition = idx + 1;
            });

            this.notifyStateChanged();
        }
    }

    /**
     * Confirm selection and lock
     */
    public async confirmSelection(): Promise<SelectedItem[]> {
        this.lockSelection();
        return [...this.state.selectedItems];
    }

    /**
     * Cancel selection
     */
    public cancelSelection(): void {
        if (this.countdownInterval) {
            clearInterval(this.countdownInterval);
            this.countdownInterval = undefined;
        }

        this.state.selectedItems = [];
        this.state.countdown = this.SELECTION_TIME;
        this.state.isLocked = false;
        this.notifyStateChanged();
    }

    /**
     * Get current state
     */
    public getState(): ItemSelectionState {
        return { ...this.state };
    }

    /**
     * Get selected items
     */
    public getSelectedItems(): SelectedItem[] {
        return [...this.state.selectedItems];
    }

    /**
     * Check if selection is full
     */
    public isSelectionFull(): boolean {
        return this.state.selectedItems.length >= this.MAX_SELECTIONS;
    }

    /**
     * Check if selection is locked
     */
    public isLocked(): boolean {
        return this.state.isLocked;
    }

    /**
     * Get remaining time
     */
    public getRemainingTime(): number {
        return this.state.countdown;
    }

    /**
     * Mark item as used during battle
     */
    public markItemAsUsed(itemId: string): void {
        const item = this.state.selectedItems.find(i => i.itemId === itemId);
        if (item) {
            item.isUsed = true;
        }
    }

    /**
     * Get unused items (for return after battle)
     */
    public getUnusedItems(): SelectedItem[] {
        return this.state.selectedItems.filter(item => !item.isUsed);
    }

    /**
     * Clear selection (after battle ends)
     */
    public clearSelection(): void {
        if (this.countdownInterval) {
            clearInterval(this.countdownInterval);
            this.countdownInterval = undefined;
        }

        this.state.selectedItems = [];
        this.state.countdown = this.SELECTION_TIME;
        this.state.isLocked = false;
        this.notifyStateChanged();
    }

    /**
     * Destroy service
     */
    public destroy(): void {
        if (this.countdownInterval) {
            clearInterval(this.countdownInterval);
        }
        this.stateChangeCallbacks = [];
    }
}
