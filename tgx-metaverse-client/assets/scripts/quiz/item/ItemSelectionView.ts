import { _decorator, Component, Node, Label, Button, Prefab, instantiate, ScrollView, Vec3, Tween, tween, Sprite, UITransform } from 'cc';
import { ItemSelectionService } from './ItemSelectionService';
import { ItemType, ItemQuality, ItemSelectionState, SelectedItem } from './ItemTypes';
import { BackpackService } from './BackpackService';
import { getItemConfig } from './ItemConfig';
import { QUALITY_COLORS } from './ItemTypes';

const { ccclass, property } = _decorator;

/**
 * Selectable Item UI Component
 */
@ccclass('SelectableItemUI')
export class SelectableItemUI extends Component {
    @property(Sprite)
    iconSprite: Sprite = null!;

    @property(Label)
    nameLabel: Label = null!;

    @property(Label)
    quantityLabel: Label = null!;

    @property(Label)
    qualityLabel: Label = null!;

    @property(Node)
    selectedIndicator: Node = null!;

    @property(Node)
    disabledOverlay: Node = null!;

    private itemData?: { itemId: string; itemType: ItemType; quality: ItemQuality; quantity: number };
    private isSelected: boolean = false;
    private isDisabled: boolean = false;
    private onSelect?: (itemId: string, itemType: ItemType, quality: ItemQuality) => void;
    private onDeselect?: (itemId: string) => void;

    onLoad() {
        this.node.on(Node.EventType.TOUCH_END, this.onClick, this);
    }

    public setItem(
        itemId: string,
        itemType: ItemType,
        quality: ItemQuality,
        quantity: number,
        onSelect?: (itemId: string, itemType: ItemType, quality: ItemQuality) => void,
        onDeselect?: (itemId: string) => void
    ): void {
        this.itemData = { itemId, itemType, quality, quantity };
        this.onSelect = onSelect;
        this.onDeselect = onDeselect;

        this.updateUI();
    }

    private updateUI(): void {
        if (!this.itemData) return;

        const config = getItemConfig(this.itemData.itemType);

        if (this.nameLabel) {
            this.nameLabel.string = config.name;
        }

        if (this.quantityLabel) {
            this.quantityLabel.string = `x${this.itemData.quantity}`;
        }

        if (this.qualityLabel) {
            const qualityNames = {
                [ItemQuality.COMMON]: 'Common',
                [ItemQuality.RARE]: 'Rare',
                [ItemQuality.EPIC]: 'Epic',
                [ItemQuality.LEGENDARY]: 'Legendary'
            };
            this.qualityLabel.string = qualityNames[this.itemData.quality];
        }

        this.updateSelectionState();
    }

    private onClick(): void {
        if (this.isDisabled || !this.itemData) return;

        if (this.isSelected) {
            this.deselect();
        } else {
            this.select();
        }
    }

    public select(): void {
        if (this.isDisabled || this.isSelected || !this.itemData) return;

        this.isSelected = true;
        this.updateSelectionState();

        if (this.onSelect) {
            this.onSelect(this.itemData.itemId, this.itemData.itemType, this.itemData.quality);
        }
    }

    public deselect(): void {
        if (!this.isSelected || !this.itemData) return;

        this.isSelected = false;
        this.updateSelectionState();

        if (this.onDeselect) {
            this.onDeselect(this.itemData.itemId);
        }
    }

    public setDisabled(disabled: boolean): void {
        this.isDisabled = disabled;
        if (this.disabledOverlay) {
            this.disabledOverlay.active = disabled;
        }
    }

    private updateSelectionState(): void {
        if (this.selectedIndicator) {
            this.selectedIndicator.active = this.isSelected;
        }
    }

    public playSelectAnimation(): void {
        tween(this.node)
            .to(0.1, { scale: new Vec3(1.1, 1.1, 1) })
            .to(0.1, { scale: new Vec3(1, 1, 1) })
            .start();
    }
}

/**
 * Selected Slot UI Component
 */
@ccclass('SelectedSlotUI')
export class SelectedSlotUI extends Component {
    @property(Sprite)
    iconSprite: Sprite = null!;

    @property(Label)
    nameLabel: Label = null!;

    @property(Node)
    emptyPlaceholder: Node = null!;

    @property(Button)
    removeButton: Button = null!;

    private slotIndex: number = 0;
    private item?: SelectedItem;
    private onRemove?: (slotIndex: number) => void;

    onLoad() {
        if (this.removeButton) {
            this.removeButton.node.on(Button.EventType.CLICK, this.onRemoveClick, this);
        }
    }

    public setSlot(index: number, onRemove?: (slotIndex: number) => void): void {
        this.slotIndex = index;
        this.onRemove = onRemove;
    }

    public setItem(item: SelectedItem | null): void {
        this.item = item || undefined;

        if (item) {
            if (this.emptyPlaceholder) {
                this.emptyPlaceholder.active = false;
            }
            if (this.nameLabel) {
                this.nameLabel.string = item.config.name;
            }
            if (this.removeButton) {
                this.removeButton.node.active = true;
            }
        } else {
            if (this.emptyPlaceholder) {
                this.emptyPlaceholder.active = true;
            }
            if (this.nameLabel) {
                this.nameLabel.string = '';
            }
            if (this.removeButton) {
                this.removeButton.node.active = false;
            }
        }
    }

    private onRemoveClick(): void {
        if (this.onRemove) {
            this.onRemove(this.slotIndex);
        }
    }
}

/**
 * Item Selection View
 * Main UI for item selection before battle
 */
@ccclass('ItemSelectionView')
export class ItemSelectionView extends Component {
    @property(Label)
    countdownLabel: Label = null!;

    @property(Label)
    selectionCountLabel: Label = null!;

    @property(ScrollView)
    itemScrollView: ScrollView = null!;

    @property(Prefab)
    selectableItemPrefab: Prefab = null!;

    @property(Node)
    selectedSlotsContainer: Node = null!;

    @property(Prefab)
    selectedSlotPrefab: Prefab = null!;

    @property(Button)
    confirmButton: Button = null!;

    @property(Button)
    autoFillButton: Button = null!;

    @property(Label)
    statusLabel: Label = null!;

    private selectionService: ItemSelectionService;
    private backpackService: BackpackService;
    private selectableItems: Map<string, SelectableItemUI> = new Map();
    private selectedSlots: SelectedSlotUI[] = [];

    onLoad() {
        this.selectionService = ItemSelectionService.getInstance();
        this.backpackService = BackpackService.getInstance();

        // Setup buttons
        if (this.confirmButton) {
            this.confirmButton.node.on(Button.EventType.CLICK, this.onConfirmClick, this);
        }
        if (this.autoFillButton) {
            this.autoFillButton.node.on(Button.EventType.CLICK, this.onAutoFillClick, this);
        }

        // Create selected slots
        this.createSelectedSlots();

        // Subscribe to state changes
        this.selectionService.onStateChanged(this.onSelectionStateChanged.bind(this));
    }

    protected async onEnable(): Promise<void> {
        // Start selection phase
        await this.selectionService.startSelection();
        await this.loadAvailableItems();
    }

    protected onDisable(): void {
        // Cancel selection when view is disabled
        this.selectionService.cancelSelection();
    }

    /**
     * Create selected item slots
     */
    private createSelectedSlots(): void {
        if (!this.selectedSlotsContainer || !this.selectedSlotPrefab) return;

        this.selectedSlotsContainer.removeAllChildren();
        this.selectedSlots = [];

        for (let i = 0; i < 3; i++) {
            const slotNode = instantiate(this.selectedSlotPrefab);
            const slotUI = slotNode.getComponent(SelectedSlotUI);

            if (slotUI) {
                slotUI.setSlot(i, this.onRemoveSelectedItem.bind(this));
            }

            this.selectedSlotsContainer.addChild(slotNode);
            this.selectedSlots.push(slotUI);
        }
    }

    /**
     * Load available items from backpack
     */
    private async loadAvailableItems(): Promise<void> {
        if (!this.itemScrollView || !this.selectableItemPrefab) return;

        const content = this.itemScrollView.content;
        content.removeAllChildren();
        this.selectableItems.clear();

        const items = await this.backpackService.getBackpack();

        items.forEach(item => {
            if (item.quantity > 0) {
                const itemNode = instantiate(this.selectableItemPrefab);
                const itemUI = itemNode.getComponent(SelectableItemUI);

                if (itemUI) {
                    itemUI.setItem(
                        item.itemId,
                        item.itemType,
                        item.quality,
                        item.quantity,
                        this.onItemSelect.bind(this),
                        this.onItemDeselect.bind(this)
                    );

                    this.selectableItems.set(item.itemId, itemUI);
                }

                content.addChild(itemNode);
            }
        });
    }

    /**
     * Handle selection state change
     */
    private onSelectionStateChanged(state: ItemSelectionState): void {
        // Update countdown
        if (this.countdownLabel) {
            this.countdownLabel.string = `${state.countdown}s`;
        }

        // Update selection count
        if (this.selectionCountLabel) {
            this.selectionCountLabel.string = `${state.selectedItems.length}/${state.maxSelections}`;
        }

        // Update selected slots
        this.updateSelectedSlots(state.selectedItems);

        // Update confirm button
        if (this.confirmButton) {
            this.confirmButton.interactable = state.selectedItems.length > 0;
        }

        // Update status
        if (this.statusLabel) {
            if (state.isLocked) {
                this.statusLabel.string = 'Selection confirmed!';
            } else if (state.countdown <= 3) {
                this.statusLabel.string = 'Hurry up!';
            } else {
                this.statusLabel.string = 'Select your items';
            }
        }

        // Update item states
        this.updateItemStates(state);
    }

    /**
     * Update selected slots display
     */
    private updateSelectedSlots(selectedItems: SelectedItem[]): void {
        this.selectedSlots.forEach((slot, index) => {
            const item = selectedItems.find(i => i.battlePosition === index + 1);
            slot.setItem(item || null);
        });
    }

    /**
     * Update item states (selected/disabled)
     */
    private updateItemStates(state: ItemSelectionState): void {
        const selectedIds = new Set(state.selectedItems.map(i => i.itemId));

        this.selectableItems.forEach((itemUI, itemId) => {
            const isSelected = selectedIds.has(itemId);
            const isFull = state.isLocked || state.selectedItems.length >= state.maxSelections;

            if (isSelected) {
                itemUI.select();
            } else {
                itemUI.deselect();
            }

            itemUI.setDisabled(isFull && !isSelected);
        });
    }

    /**
     * Handle item select
     */
    private async onItemSelect(itemId: string, itemType: ItemType, quality: ItemQuality): Promise<void> {
        try {
            await this.selectionService.selectItem(itemId, itemType, quality);
        } catch (error) {
            console.error('[ItemSelectionView] Failed to select item:', error);
        }
    }

    /**
     * Handle item deselect
     */
    private onItemDeselect(itemId: string): void {
        try {
            this.selectionService.deselectItem(itemId);
        } catch (error) {
            console.error('[ItemSelectionView] Failed to deselect item:', error);
        }
    }

    /**
     * Handle remove from selected slot
     */
    private onRemoveSelectedItem(slotIndex: number): void {
        const state = this.selectionService.getState();
        const item = state.selectedItems.find(i => i.battlePosition === slotIndex + 1);
        if (item) {
            this.selectionService.deselectItem(item.itemId);
        }
    }

    /**
     * Handle confirm button click
     */
    private async onConfirmClick(): Promise<void> {
        try {
            const selectedItems = await this.selectionService.confirmSelection();

            // Notify game manager
            this.node.emit('items-confirmed', selectedItems);

            // Hide view after short delay
            this.scheduleOnce(() => {
                this.node.active = false;
            }, 0.5);
        } catch (error) {
            console.error('[ItemSelectionView] Failed to confirm selection:', error);
        }
    }

    /**
     * Handle auto-fill button click
     */
    private async onAutoFillClick(): Promise<void> {
        const state = this.selectionService.getState();

        if (state.isLocked) return;

        // Get available items
        const items = await this.backpackService.getBackpack();
        const availableItems = items.filter(item => item.quantity > 0);

        // Select first 3 available items
        for (const item of availableItems) {
            if (state.selectedItems.length >= state.maxSelections) break;

            try {
                await this.selectionService.selectItem(item.itemId, item.itemType, item.quality);
            } catch (error) {
                // Skip if already selected or other error
                continue;
            }
        }
    }
}
