import { _decorator, Component, Node, ScrollView, Prefab, instantiate, Button, Label, Sprite, UITransform, Vec3, Tween, tween, UIOpacity } from 'cc';
import { BackpackItem, ItemType, ItemQuality } from './ItemTypes';
import { BackpackService } from './BackpackService';
import { getItemConfig, getItemsByTargetType } from './ItemConfig';
import { QUALITY_COLORS } from './ItemTypes';

const { ccclass, property } = _decorator;

/**
 * Backpack Item UI Component
 */
@ccclass('BackpackItemUI')
export class BackpackItemUI extends Component {
    @property(Sprite)
    iconSprite: Sprite = null!;

    @property(Label)
    nameLabel: Label = null!;

    @property(Label)
    quantityLabel: Label = null!;

    @property(Label)
    qualityLabel: Label = null!;

    @property(Button)
    useButton: Button = null!;

    @property(Button)
    infoButton: Button = null!;

    private backpackItem?: BackpackItem;
    private onUseClick?: (item: BackpackItem) => void;
    private onInfoClick?: (item: BackpackItem) => void;

    onLoad() {
        if (this.useButton) {
            this.useButton.node.on(Button.EventType.CLICK, this.onUseButtonClick, this);
        }
        if (this.infoButton) {
            this.infoButton.node.on(Button.EventType.CLICK, this.onInfoButtonClick, this);
        }
    }

    public setItem(item: BackpackItem, onUse?: (item: BackpackItem) => void, onInfo?: (item: BackpackItem) => void): void {
        this.backpackItem = item;
        this.onUseClick = onUse;
        this.onInfoClick = onInfo;

        // Update UI
        this.updateUI();
    }

    private updateUI(): void {
        if (!this.backpackItem) return;

        const config = getItemConfig(this.backpackItem.itemType);

        if (this.nameLabel) {
            this.nameLabel.string = config.name;
        }

        if (this.quantityLabel) {
            this.quantityLabel.string = `x${this.backpackItem.quantity}`;
        }

        if (this.qualityLabel) {
            const qualityNames = {
                [ItemQuality.COMMON]: 'Common',
                [ItemQuality.RARE]: 'Rare',
                [ItemQuality.EPIC]: 'Epic',
                [ItemQuality.LEGENDARY]: 'Legendary'
            };
            this.qualityLabel.string = qualityNames[this.backpackItem.quality];
            this.qualityLabel.color = new Vec3(
                ...this.hexToRgb(QUALITY_COLORS[this.backpackItem.quality])
            ) as any;
        }

        if (this.useButton) {
            this.useButton.node.active = this.backpackItem.quantity > 0;
        }
    }

    private onUseButtonClick(): void {
        if (this.onUseClick && this.backpackItem) {
            this.onUseClick(this.backpackItem);
        }
    }

    private onInfoButtonClick(): void {
        if (this.onInfoClick && this.backpackItem) {
            this.onInfoClick(this.backpackItem);
        }
    }

    private hexToRgb(hex: string): [number, number, number] {
        const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
        return result ? [
            parseInt(result[1], 16),
            parseInt(result[2], 16),
            parseInt(result[3], 16)
        ] : [255, 255, 255];
    }

    public playSelectAnimation(): void {
        tween(this.node)
            .to(0.1, { scale: new Vec3(1.1, 1.1, 1) })
            .to(0.1, { scale: new Vec3(1, 1, 1) })
            .start();
    }

    public setHighlighted(isHighlighted: boolean): void {
        const opacity = this.node.getComponent(UIOpacity);
        if (opacity) {
            tween(opacity)
                .to(0.2, { opacity: isHighlighted ? 255 : 150 })
                .start();
        }
    }
}

/**
 * Main Backpack View
 */
@ccclass('BackpackView')
export class BackpackView extends Component {
    @property(ScrollView)
    scrollView: ScrollView = null!;

    @property(Prefab)
    itemPrefab: Prefab = null!;

    @property(Node)
    filterContainer: Node = null!;

    @property(Button)
    filterAllButton: Button = null!;

    @property(Button)
    filterSelfButton: Button = null!;

    @property(Button)
    filterOpponentButton: Button = null!;

    @property(Node)
    itemDetailPanel: Node = null!;

    @property(Label)
    detailNameLabel: Label = null!;

    @property(Label)
    detailDescLabel: Label = null!;

    @property(Label)
    detailQualityLabel: Label = null!;

    @property(Label)
    detailQuantityLabel: Label = null!;

    @property(Button)
    detailCloseButton: Button = null!;

    private backpackService: BackpackService;
    private items: BackpackItem[] = [];
    private currentFilter: 'all' | 'self' | 'opponent' = 'all';

    onLoad() {
        this.backpackService = BackpackService.getInstance();

        // Setup filter buttons
        if (this.filterAllButton) {
            this.filterAllButton.node.on(Button.EventType.CLICK, () => this.setFilter('all'), this);
        }
        if (this.filterSelfButton) {
            this.filterSelfButton.node.on(Button.EventType.CLICK, () => this.setFilter('self'), this);
        }
        if (this.filterOpponentButton) {
            this.filterOpponentButton.node.on(Button.EventType.CLICK, () => this.setFilter('opponent'), this);
        }

        if (this.detailCloseButton) {
            this.detailCloseButton.node.on(Button.EventType.CLICK, this.hideDetailPanel, this);
        }

        // Hide detail panel initially
        if (this.itemDetailPanel) {
            this.itemDetailPanel.active = false;
        }
    }

    protected async onEnable(): Promise<void> {
        await this.loadBackpack();
    }

    /**
     * Load backpack items
     */
    private async loadBackpack(): Promise<void> {
        this.items = await this.backpackService.getBackpack();
        this.displayItems();
    }

    /**
     * Display items in scroll view
     */
    private displayItems(): void {
        if (!this.scrollView || !this.itemPrefab) return;

        const content = this.scrollView.content;
        content.removeAllChildren();

        const filteredItems = this.getFilteredItems();

        filteredItems.forEach((item, index) => {
            const itemNode = instantiate(this.itemPrefab);
            const itemUI = itemNode.getComponent(BackpackItemUI);

            if (itemUI) {
                itemUI.setItem(item,
                    (clickedItem) => this.onItemUse(clickedItem),
                    (infoItem) => this.showItemDetail(infoItem)
                );
            }

            content.addChild(itemNode);
        });
    }

    /**
     * Get filtered items based on current filter
     */
    private getFilteredItems(): BackpackItem[] {
        if (this.currentFilter === 'all') {
            return this.items;
        }

        const targetType = this.currentFilter === 'self' ? 'self' : 'opponent';
        const targetTypes = getItemsByTargetType(targetType);
        const targetTypeSet = new Set(targetTypes.map(t => t.type));

        return this.items.filter(item => targetTypeSet.has(item.itemType));
    }

    /**
     * Set filter
     */
    private setFilter(filter: 'all' | 'self' | 'opponent'): void {
        this.currentFilter = filter;
        this.displayItems();
    }

    /**
     * Handle item use click
     */
    private onItemUse(item: BackpackItem): void {
        // Emit event for item selection
        this.node.emit('item-selected', item);
    }

    /**
     * Show item detail panel
     */
    private showItemDetail(item: BackpackItem): void {
        if (!this.itemDetailPanel) return;

        const config = getItemConfig(item.itemType);

        if (this.detailNameLabel) {
            this.detailNameLabel.string = config.name;
        }

        if (this.detailDescLabel) {
            this.detailDescLabel.string = config.description;
        }

        if (this.detailQualityLabel) {
            const qualityNames = {
                [ItemQuality.COMMON]: 'Common',
                [ItemQuality.RARE]: 'Rare',
                [ItemQuality.EPIC]: 'Epic',
                [ItemQuality.LEGENDARY]: 'Legendary'
            };
            this.detailQualityLabel.string = qualityNames[item.quality];
        }

        if (this.detailQuantityLabel) {
            this.detailQuantityLabel.string = `Quantity: ${item.quantity}`;
        }

        this.itemDetailPanel.active = true;

        // Animate in
        tween(this.itemDetailPanel)
            .set({ scale: new Vec3(0.8, 0.8, 1) })
            .to(0.2, { scale: new Vec3(1, 1, 1) })
            .start();
    }

    /**
     * Hide detail panel
     */
    private hideDetailPanel(): void {
        if (!this.itemDetailPanel) return;

        tween(this.itemDetailPanel)
            .to(0.2, { scale: new Vec3(0.8, 0.8, 1) })
            .call(() => {
                this.itemDetailPanel.active = false;
            })
            .start();
    }

    /**
     * Refresh backpack display
     */
    public async refresh(): Promise<void> {
        await this.loadBackpack();
    }
}
