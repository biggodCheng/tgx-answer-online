import { _decorator, Component, Node, Prefab, instantiate, Vec3, UITransform, input, Input, EventTouch, Sprite, Label, tween, Vec2, Camera, UITransform } from 'cc';
import { ItemUseService, BattlePlayer, Question } from './ItemUseService';
import { SelectedItem } from './ItemTypes';
import { getItemConfig } from './ItemConfig';

const { ccclass, property } = _decorator;

/**
 * Draggable Item Component
 */
@ccclass('DraggableItem')
export class DraggableItem extends Component {
    @property(Node)
    dragIcon: Node = null!;

    @property(Sprite)
    itemSprite: Sprite = null!;

    @property(Label)
    nameLabel: Label = null!;

    private selectedItem?: SelectedItem;
    private isDragging: boolean = false;
    private originalPosition: Vec3 = new Vec3();
    private originalParent: Node | null = null;
    private dragClone?: Node;
    private onDragStart?: (item: SelectedItem) => void;
    private onDragEnd?: (item: SelectedItem, position: Vec2) => void;
    private onDragCancel?: () => void;

    onLoad() {
        // Register touch events
        this.node.on(Node.EventType.TOUCH_START, this.onTouchStart, this);
        this.node.on(Node.EventType.TOUCH_MOVE, this.onTouchMove, this);
        this.node.on(Node.EventType.TOUCH_END, this.onTouchEnd, this);
        this.node.on(Node.EventType.TOUCH_CANCEL, this.onTouchCancel, this);
    }

    public setItem(
        item: SelectedItem,
        onDragStart?: (item: SelectedItem) => void,
        onDragEnd?: (item: SelectedItem, position: Vec2) => void,
        onDragCancel?: () => void
    ): void {
        this.selectedItem = item;
        this.onDragStart = onDragStart;
        this.onDragEnd = onDragEnd;
        this.onDragCancel = onDragCancel;

        // Update UI
        if (this.nameLabel) {
            this.nameLabel.string = item.config.name;
        }

        // Set used state
        this.node.active = !item.isUsed;

        if (item.isUsed) {
            this.node.getComponent(UIOpacity)?.setEnabled(false);
        }
    }

    private onTouchStart(event: EventTouch): void {
        if (!this.selectedItem || this.selectedItem.isUsed) return;

        this.isDragging = true;
        this.originalPosition = this.node.getPosition();
        this.originalParent = this.node.parent;

        // Create drag clone
        this.createDragClone();

        if (this.onDragStart) {
            this.onDragStart(this.selectedItem);
        }
    }

    private onTouchMove(event: EventTouch): void {
        if (!this.isDragging || !this.dragClone) return;

        const location = event.getUILocation();
        this.updateDragPosition(location);
    }

    private onTouchEnd(event: EventTouch): void {
        if (!this.isDragging) return;

        const location = event.getUILocation();
        this.finishDrag(location);
    }

    private onTouchCancel(event: EventTouch): void {
        if (!this.isDragging) return;

        this.cancelDrag();
    }

    private createDragClone(): void {
        if (!this.originalParent) return;

        // Create clone for dragging
        this.dragClone = instantiate(this.node);
        this.dragClone.parent = this.originalParent;
        this.dragClone.setPosition(this.originalPosition);

        // Make it semi-transparent
        const opacity = this.dragClone.getComponent(UIOpacity);
        if (opacity) {
            opacity.opacity = 180;
        }

        // Hide original
        this.node.active = false;
    }

    private updateDragPosition(location: Vec2): void {
        if (!this.dragClone) return;

        // Convert screen position to world position
        const camera = Camera.main;
        if (!camera) return;

        const worldPos = camera.uiToWorld(location);
        this.dragClone.setWorldPosition(worldPos);
    }

    private finishDrag(location: Vec2): void {
        if (!this.selectedItem) return;

        if (this.onDragEnd) {
            this.onDragEnd(this.selectedItem, location);
        }

        this.cleanupDrag();
    }

    private cancelDrag(): void {
        if (this.onDragCancel) {
            this.onDragCancel();
        }

        this.cleanupDrag();
    }

    private cleanupDrag(): void {
        this.isDragging = false;

        // Remove drag clone
        if (this.dragClone) {
            this.dragClone.destroy();
            this.dragClone = undefined;
        }

        // Show original
        this.node.active = true;
    }

    public markAsUsed(): void {
        this.node.active = false;
    }
}

/**
 * Drop Target Zone
 */
@ccclass('DropTargetZone')
export class DropTargetZone extends Component {
    @property(Node)
    highlightNode: Node = null!;

    @property(string)
    targetType: 'self' | 'opponent' = 'self';

    private isHighlighted: boolean = false;

    onLoad() {
        if (this.highlightNode) {
            this.highlightNode.active = false;
        }
    }

    public setHighlighted(highlighted: boolean): void {
        this.isHighlighted = highlighted;

        if (this.highlightNode) {
            this.highlightNode.active = highlighted;
        }

        // Scale animation
        if (highlighted) {
            tween(this.node)
                .to(0.2, { scale: new Vec3(1.1, 1.1, 1) })
                .start();
        } else {
            tween(this.node)
                .to(0.2, { scale: new Vec3(1, 1, 1) })
                .start();
        }
    }

    public containsPoint(worldPos: Vec3): boolean {
        const transform = this.node.getComponent(UITransform);
        if (!transform) return false;

        const nodePos = this.node.getWorldPosition();
        const size = transform.contentSize;

        return worldPos.x >= nodePos.x - size.width / 2 &&
               worldPos.x <= nodePos.x + size.width / 2 &&
               worldPos.y >= nodePos.y - size.height / 2 &&
               worldPos.y <= nodePos.y + size.height / 2;
    }
}

/**
 * Item Battle View
 * Main UI for in-battle item usage
 */
@ccclass('ItemBattleView')
export class ItemBattleView extends Component {
    @property(Node)
    itemSlotsContainer: Node = null!;

    @property(Prefab)
    itemSlotPrefab: Prefab = null!;

    @property(Node)
    selfDropZone: Node = null!;

    @property(Node)
    opponentDropZone: Node = null!;

    @property(Label)
    useResultLabel: Label = null!;

    private itemUseService: ItemUseService;
    private selectedItems: SelectedItem[] = [];
    private itemSlots: DraggableItem[] = [];
    private dropZones: DropTargetZone[] = [];

    onLoad() {
        this.itemUseService = ItemUseService.getInstance();

        // Create drop zones
        this.setupDropZones();

        // Subscribe to item use events
        this.itemUseService.onItemUsed(this.onItemUsed.bind(this));
    }

    /**
     * Setup drop zones
     */
    private setupDropZones(): void {
        if (this.selfDropZone) {
            const selfZone = this.selfDropZone.getComponent(DropTargetZone);
            if (selfZone) {
                this.dropZones.push(selfZone);
            }
        }

        if (this.opponentDropZone) {
            const opponentZone = this.opponentDropZone.getComponent(DropTargetZone);
            if (opponentZone) {
                this.dropZones.push(opponentZone);
            }
        }
    }

    /**
     * Initialize with selected items
     */
    public initialize(selectedItems: SelectedItem[]): void {
        this.selectedItems = selectedItems;
        this.itemUseService.setSelectedItems(selectedItems);
        this.createItemSlots();
    }

    /**
     * Create item slot buttons
     */
    private createItemSlots(): void {
        if (!this.itemSlotsContainer || !this.itemSlotPrefab) return;

        this.itemSlotsContainer.removeAllChildren();
        this.itemSlots = [];

        this.selectedItems.forEach(item => {
            const slotNode = instantiate(this.itemSlotPrefab);
            const draggableItem = slotNode.getComponent(DraggableItem);

            if (draggableItem) {
                draggableItem.setItem(
                    item,
                    this.onItemDragStart.bind(this),
                    this.onItemDragEnd.bind(this),
                    this.onItemDragCancel.bind(this)
                );

                this.itemSlots.push(draggableItem);
            }

            this.itemSlotsContainer.addChild(slotNode);
        });
    }

    /**
     * Handle item drag start
     */
    private onItemDragStart(item: SelectedItem): void {
        this.itemUseService.startDrag(item, { x: 0, y: 0 });

        // Highlight valid drop zones
        const config = item.config;
        this.dropZones.forEach(zone => {
            if (config.targetType === 'self' && zone.targetType === 'self') {
                zone.setHighlighted(true);
            } else if (config.targetType === 'opponent' && zone.targetType === 'opponent') {
                zone.setHighlighted(true);
            } else if (config.targetType === 'both') {
                zone.setHighlighted(true);
            }
        });
    }

    /**
     * Handle item drag end
     */
    private async onItemDragEnd(item: SelectedItem, location: Vec2): Promise<void> {
        // Check drop zones
        const camera = Camera.main;
        if (!camera) return;

        const worldPos = camera.uiToWorld(location);
        let droppedInZone = false;

        for (const zone of this.dropZones) {
            if (zone.containsPoint(worldPos)) {
                // Determine target player ID based on zone
                const targetPlayerId = zone.targetType === 'opponent' ? 'opponent' : 'self';

                // Use item
                const result = await this.itemUseService.endDrag(targetPlayerId);

                if (result.success) {
                    this.showUseResult(`Used ${item.config.name}!`, true);
                    this.markItemAsUsed(item.itemId);
                    droppedInZone = true;
                } else {
                    this.showUseResult(result.errorMessage || 'Failed to use item', false);
                }

                break;
            }
        }

        if (!droppedInZone) {
            this.itemUseService.cancelDrag();
        }

        // Clear all highlights
        this.dropZones.forEach(zone => zone.setHighlighted(false));
    }

    /**
     * Handle item drag cancel
     */
    private onItemDragCancel(): void {
        this.itemUseService.cancelDrag();

        // Clear all highlights
        this.dropZones.forEach(zone => zone.setHighlighted(false));
    }

    /**
     * Handle item used event
     */
    private onItemUsed(result: any): void {
        console.log('[ItemBattleView] Item used:', result);
    }

    /**
     * Mark item as used
     */
    private markItemAsUsed(itemId: string): void {
        const slot = this.itemSlots.find(s => {
            const item = s['selectedItem'] as SelectedItem;
            return item && item.itemId === itemId;
        });

        if (slot) {
            slot.markAsUsed();
        }
    }

    /**
     * Show use result message
     */
    private showUseResult(message: string, success: boolean): void {
        if (!this.useResultLabel) return;

        this.useResultLabel.string = message;
        this.useResultLabel.color = success ? new Vec3(0, 255, 0) as any : new Vec3(255, 0, 0) as any;

        // Animate in
        tween(this.useResultLabel.node)
            .set({ scale: new Vec3(0.5, 0.5, 1) })
            .to(0.2, { scale: new Vec3(1.2, 1.2, 1) })
            .to(0.1, { scale: new Vec3(1, 1, 1) })
            .delay(1.5)
            .to(0.2, { scale: new Vec3(0, 0, 1) })
            .start();
    }

    /**
     * Check if any items are still available
     */
    public hasAvailableItems(): boolean {
        return this.selectedItems.some(item => !item.isUsed);
    }

    /**
     * Get unused items for return
     */
    public getUnusedItems(): SelectedItem[] {
        return this.selectedItems.filter(item => !item.isUsed);
    }
}
