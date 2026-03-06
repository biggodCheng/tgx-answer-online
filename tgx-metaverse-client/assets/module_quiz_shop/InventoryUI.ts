/**
 * InventoryUI - Client-side inventory interface
 * Displays player's owned items and allows equip/use/unequip operations
 */

import { tgxUIController, tgxUIMgr, tgxUIAlert, tgxUIWaiting } from "../../core_tgx/tgx";
import { GameUILayers } from "../../scripts/GameUILayers";
import { ShopUI } from "./ShopUI";
import { PtlGetInventory, PtlEquipItem, PtlUnequipItem, PtlGetShopCatalog } from "../../protocols/tsrpc/quizPk/Shop";
import { InventoryItem, ProductCategory } from "../../protocols/tsrpc/quizPk/types/Shop";

/**
 * InventoryUI Controller
 */
export class InventoryUI extends tgxUIController {
    private inventory: InventoryItem[] = [];
    private products: any[] = [];
    private selectedCategory: ProductCategory = ProductCategory.POWER_UPS;

    constructor() {
        super('ui_inventory/inventory', GameUILayers.POPUP, null);
    }

    protected onCreated(): void {
        // Setup UI event handlers
        this._setupCategoryTabs();
        this._setupNavigationButtons();

        // Load initial data
        this._loadInventoryData();
    }

    protected onShown(): void {
        // Refresh inventory when shown
        this._loadInventoryData();
    }

    /**
     * Load inventory and product catalog
     */
    private async _loadInventoryData(): Promise<void> {
        tgxUIWaiting.show('Loading inventory...');

        try {
            // Load inventory
            const inventoryResult = await PtlGetInventory.send({});
            if (inventoryResult.success && inventoryResult.inventory) {
                this.inventory = inventoryResult.inventory;
            }

            // Load product catalog for product details
            const catalogResult = await PtlGetShopCatalog.send({});
            if (catalogResult.success && catalogResult.catalog) {
                this.products = catalogResult.catalog.allProducts;
            }

            this._renderInventory();

        } catch (error) {
            console.error('[InventoryUI] Error loading inventory:', error);
            tgxUIAlert.show('Failed to load inventory');
        } finally {
            tgxUIWaiting.hide();
        }
    }

    /**
     * Setup category tabs
     */
    private _setupCategoryTabs(): void {
        const categories = [
            { category: ProductCategory.POWER_UPS, label: 'Power-ups' },
            { category: ProductCategory.AVATARS, label: 'Avatars' },
            { category: ProductCategory.FRAMES, label: 'Frames' },
            { category: ProductCategory.TICKETS, label: 'Tickets' }
        ];

        categories.forEach((cat) => {
            const tab = this.node.getChildByName(`tab_${cat.category}`);
            if (tab) {
                tab.off('click');
                tab.on('click', () => {
                    this.selectedCategory = cat.category;
                    this._updateCategoryTabs();
                    this._renderInventory();
                });
            }
        });

        this._updateCategoryTabs();
    }

    /**
     * Update category tab visual state
     */
    private _updateCategoryTabs(): void {
        const categories = [ProductCategory.POWER_UPS, ProductCategory.AVATARS, ProductCategory.FRAMES, ProductCategory.TICKETS];

        categories.forEach(cat => {
            const tab = this.node.getChildByName(`tab_${cat}`);
            if (tab) {
                const isSelected = cat === this.selectedCategory;
                // Update visual state
                tab.getComponentInChildren(cc.Sprite)?.setState(isSelected ? 1 : 0);
            }
        });
    }

    /**
     * Setup navigation buttons
     */
    private _setupNavigationButtons(): void {
        const shopBtn = this.node.getChildByName('btn_shop');
        shopBtn?.off('click');
        shopBtn?.on('click', () => {
            this.hide();
            tgxUIMgr.inst.showUI(ShopUI);
        });

        const closeBtn = this.node.getChildByName('btn_close');
        closeBtn?.off('click');
        closeBtn?.on('click', () => {
            this.hide();
        });
    }

    /**
     * Render inventory items
     */
    private _renderInventory(): void {
        // Filter inventory by selected category
        const filteredItems = this.inventory.filter(item => {
            const product = this.products.find(p => p.id === item.productId);
            return product && product.category === this.selectedCategory;
        });

        const scrollView = this.node.getChildByName('scroll_view');
        if (!scrollView) return;

        const content = scrollView.getComponentInChildren(cc.ScrollView)?.content;
        if (!content) return;

        // Clear existing items
        content.removeAllChildren();

        if (filteredItems.length === 0) {
            // Show empty state
            const emptyLabel = new cc.Node('empty');
            const emptyText = emptyLabel.addComponent(cc.Label);
            emptyText.string = 'No items in this category';
            emptyText.fontSize = 18;
            emptyText.color = cc.Color.GRAY;
            emptyLabel.setPosition(0, 0);
            content.addChild(emptyLabel);
            return;
        }

        // Render items
        filteredItems.forEach(item => {
            const itemNode = this._createInventoryItem(item);
            content.addChild(itemNode);
        });

        // Refresh content size
        content.getComponent(cc.Layout)?.updateLayout();
    }

    /**
     * Create inventory item node
     */
    private _createInventoryItem(inventoryItem: InventoryItem): cc.Node {
        const product = this.products.find(p => p.id === inventoryItem.productId);
        if (!product) return new cc.Node();

        const item = new cc.Node('inventory_item');
        item.addComponent(cc.Widget);

        // Item background
        const bg = item.addComponent(cc.Sprite);

        // Product icon
        const icon = new cc.Node('icon');
        icon.addComponent(cc.Sprite);
        icon.setPosition(-60, 0);
        item.addChild(icon);

        // Product name
        const nameLabel = new cc.Node('name');
        const nameText = nameLabel.addComponent(cc.Label);
        nameText.string = product.name;
        nameText.fontSize = 18;
        nameLabel.setPosition(-20, 15);
        item.addChild(nameLabel);

        // Quantity label (for stackable items)
        if (product.stackable) {
            const quantityLabel = new cc.Node('quantity');
            const quantityText = quantityLabel.addComponent(cc.Label);
            quantityText.string = `×${inventoryItem.quantity}`;
            quantityText.fontSize = 14;
            quantityLabel.setPosition(-20, -10);
            item.addChild(quantityLabel);
        }

        // Equipped status
        if (inventoryItem.equipped) {
            const equippedLabel = new cc.Node('equipped');
            const equippedText = equippedLabel.addComponent(cc.Label);
            equippedText.string = 'EQUIPPED';
            equippedText.fontSize = 12;
            equippedText.color = new cc.Color(0, 255, 0);
            equippedLabel.setPosition(30, 15);
            item.addChild(equippedLabel);
        }

        // Action button (equip/unequip/use)
        const actionBtn = new cc.Node('btn_action');
        actionBtn.addComponent(cc.Sprite);
        actionBtn.setPosition(60, 0);
        item.addChild(actionBtn);

        const actionLabel = new cc.Node('label');
        const actionText = actionLabel.addComponent(cc.Label);
        actionLabel.setPosition(0, 0);
        actionBtn.addChild(actionLabel);

        // Setup action based on product type
        if (product.category === ProductCategory.POWER_UPS || product.category === ProductCategory.TICKETS) {
            // Consumable items - show quantity and use button
            actionText.string = 'USE';
            actionBtn.off('click');
            actionBtn.on('click', () => {
                this._onUseItem(inventoryItem, product);
            });
        } else {
            // Equipable items (avatars, frames)
            if (inventoryItem.equipped) {
                actionText.string = 'UNEQUIP';
                actionBtn.off('click');
                actionBtn.on('click', () => {
                    this._onUnequipItem(inventoryItem);
                });
            } else {
                actionText.string = 'EQUIP';
                actionBtn.off('click');
                actionBtn.on('click', () => {
                    this._onEquipItem(inventoryItem);
                });
            }
        }

        return item;
    }

    /**
     * Handle equip item
     */
    private async _onEquipItem(inventoryItem: InventoryItem): Promise<void> {
        tgxUIWaiting.show('Equipping item...');

        try {
            const result = await PtlEquipItem.send({
                productId: inventoryItem.productId
            });

            if (result.success) {
                // Update local inventory state
                inventoryItem.equipped = true;
                this._renderInventory();
                tgxUIAlert.show('Item equipped successfully');
            } else {
                tgxUIAlert.show(`Failed to equip: ${result.error}`);
            }

        } catch (error) {
            console.error('[InventoryUI] Error equipping item:', error);
            tgxUIAlert.show('Failed to equip item');
        } finally {
            tgxUIWaiting.hide();
        }
    }

    /**
     * Handle unequip item
     */
    private async _onUnequipItem(inventoryItem: InventoryItem): Promise<void> {
        tgxUIWaiting.show('Unequipping item...');

        try {
            const result = await PtlUnequipItem.send({
                productId: inventoryItem.productId
            });

            if (result.success) {
                // Update local inventory state
                inventoryItem.equipped = false;
                this._renderInventory();
                tgxUIAlert.show('Item unequipped successfully');
            } else {
                tgxUIAlert.show(`Failed to unequip: ${result.error}`);
            }

        } catch (error) {
            console.error('[InventoryUI] Error unequipping item:', error);
            tgxUIAlert.show('Failed to unequip item');
        } finally {
            tgxUIWaiting.hide();
        }
    }

    /**
     * Handle use consumable item
     */
    private _onUseItem(inventoryItem: InventoryItem, product: any): void {
        if (inventoryItem.quantity <= 0) {
            tgxUIAlert.show('Item not available');
            return;
        }

        // Show item details
        const message = `${product.name}\n\n${product.description}\n\nUse this item?`;
        tgxUIAlert.show(message, true).onClick(async (confirmed: boolean) => {
            if (!confirmed) return;

            // Note: Using items during battle is handled by the battle system
            // This is just for using items outside of battle (if applicable)
            tgxUIAlert.show('This item can only be used during battle');
        });
    }
}
