/**
 * ShopUI - Client-side shop interface
 * Displays product catalog, handles purchases, and manages currency display
 */

import { tgxUIController, tgxUIMgr, tgxUIAlert, tgxUIWaiting } from "../../core_tgx/tgx";
import { GameUILayers } from "../../scripts/GameUILayers";
import { InventoryUI } from "./InventoryUI";
import { TransactionHistoryUI } from "./TransactionHistoryUI";
import { PtlGetShopCatalog, PtlPurchaseProduct, PtlGetBalance, PtlGetInventory } from "../../protocols/tsrpc/quizPk/Shop";
import { Product, ProductCategory, CurrencyType, ProductRarity } from "../../protocols/tsrpc/quizPk/types/Shop";

/**
 * ShopUI Controller
 */
export class ShopUI extends tgxUIController {
    private shopCatalog: any = null;
    private playerBalance: any = null;
    private playerInventory: any[] = [];
    private selectedCategory: ProductCategory = ProductCategory.POWER_UPS;
    private selectedCurrency: CurrencyType = CurrencyType.COINS;

    constructor() {
        super('ui_shop/shop', GameUILayers.POPUP, null);
    }

    protected onCreated(): void {
        // Setup UI event handlers
        this._setupCategoryTabs();
        this._setupCurrencyToggle();
        this._setupPurchaseButtons();
        this._setupNavigationButtons();

        // Load initial data
        this._loadShopData();
    }

    protected onShown(): void {
        // Refresh shop data when shown
        this._loadShopData();
    }

    /**
     * Load shop catalog and player data
     */
    private async _loadShopData(): Promise<void> {
        tgxUIWaiting.show('Loading shop...');

        try {
            // Load shop catalog
            const catalogResult = await PtlGetShopCatalog.send({});
            if (catalogResult.success && catalogResult.catalog) {
                this.shopCatalog = catalogResult.catalog;
                this._renderShopCatalog();
            }

            // Load player balance
            const balanceResult = await PtlGetBalance.send({});
            if (balanceResult.success && balanceResult.balance) {
                this.playerBalance = balanceResult.balance;
                this._updateBalanceDisplay();
            }

            // Load player inventory
            const inventoryResult = await PtlGetInventory.send({});
            if (inventoryResult.success && inventoryResult.inventory) {
                this.playerInventory = inventoryResult.inventory;
            }

        } catch (error) {
            console.error('[ShopUI] Error loading shop data:', error);
            tgxUIAlert.show('Failed to load shop data');
        } finally {
            tgxUIWaiting.hide();
        }
    }

    /**
     * Setup category tabs
     */
    private _setupCategoryTabs(): void {
        // Category buttons
        const categories = [
            { category: ProductCategory.POWER_UPS, label: 'Power-ups' },
            { category: ProductCategory.AVATARS, label: 'Avatars' },
            { category: ProductCategory.FRAMES, label: 'Frames' },
            { category: ProductCategory.TICKETS, label: 'Tickets' }
        ];

        categories.forEach((cat, index) => {
            const tab = this.node.getChildByName(`tab_${cat.category}`);
            if (tab) {
                tab.off('click');
                tab.on('click', () => {
                    this.selectedCategory = cat.category;
                    this._updateCategoryTabs();
                    this._renderShopCatalog();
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
                // Update visual state (highlight selected tab)
                tab.getComponentInChildren(cc.Sprite)?.setState(isSelected ? 1 : 0);
            }
        });
    }

    /**
     * Setup currency toggle (coins/gems)
     */
    private _setupCurrencyToggle(): void {
        const coinsBtn = this.node.getChildByName('btn_coins');
        const gemsBtn = this.node.getChildByName('btn_gems');

        coinsBtn?.off('click');
        coinsBtn?.on('click', () => {
            this.selectedCurrency = CurrencyType.COINS;
            this._updateCurrencyToggle();
            this._renderShopCatalog();
        });

        gemsBtn?.off('click');
        gemsBtn?.on('click', () => {
            this.selectedCurrency = CurrencyType.GEMS;
            this._updateCurrencyToggle();
            this._renderShopCatalog();
        });

        this._updateCurrencyToggle();
    }

    /**
     * Update currency toggle visual state
     */
    private _updateCurrencyToggle(): void {
        const coinsBtn = this.node.getChildByName('btn_coins');
        const gemsBtn = this.node.getChildByName('btn_gems');

        coinsBtn?.getComponentInChildren(cc.Sprite)?.setState(
            this.selectedCurrency === CurrencyType.COINS ? 1 : 0
        );
        gemsBtn?.getComponentInChildren(cc.Sprite)?.setState(
            this.selectedCurrency === CurrencyType.GEMS ? 1 : 0
        );
    }

    /**
     * Setup purchase buttons
     */
    private _setupPurchaseButtons(): void {
        // Purchase button event will be attached dynamically when rendering products
    }

    /**
     * Setup navigation buttons
     */
    private _setupNavigationButtons(): void {
        const inventoryBtn = this.node.getChildByName('btn_inventory');
        inventoryBtn?.off('click');
        inventoryBtn?.on('click', () => {
            this.hide();
            tgxUIMgr.inst.showUI(InventoryUI);
        });

        const historyBtn = this.node.getChildByName('btn_history');
        historyBtn?.off('click');
        historyBtn?.on('click', () => {
            this.hide();
            tgxUIMgr.inst.showUI(TransactionHistoryUI);
        });

        const closeBtn = this.node.getChildByName('btn_close');
        closeBtn?.off('click');
        closeBtn?.on('click', () => {
            this.hide();
        });
    }

    /**
     * Render shop catalog
     */
    private _renderShopCatalog(): void {
        if (!this.shopCatalog || !this.shopCatalog.currentRotation) {
            return;
        }

        const products = this.shopCatalog.currentRotation.products.filter(
            (p: Product) => p.category === this.selectedCategory
        );

        const scrollView = this.node.getChildByName('scroll_view');
        if (!scrollView) return;

        const content = scrollView.getComponentInChildren(cc.ScrollView)?.content;
        if (!content) return;

        // Clear existing items
        content.removeAllChildren();

        // Render products
        products.forEach((product: Product) => {
            const item = this._createProductItem(product);
            content.addChild(item);
        });

        // Refresh content size
        content.getComponent(cc.Layout)?.updateLayout();
    }

    /**
     * Create product item node
     */
    private _createProductItem(product: Product): cc.Node {
        const item = new cc.Node('product_item');
        item.addComponent(cc.Widget);

        // Product background (based on rarity)
        const bg = item.addComponent(cc.Sprite);
        // Set rarity color
        let rarityColor = cc.Color.WHITE;
        switch (product.rarity) {
            case ProductRarity.COMMON:
                rarityColor = new cc.Color(200, 200, 200);
                break;
            case ProductRarity.RARE:
                rarityColor = new cc.Color(100, 150, 255);
                break;
            case ProductRarity.LEGENDARY:
                rarityColor = new cc.Color(255, 215, 0);
                break;
        }

        // Product icon
        const icon = new cc.Node('icon');
        icon.addComponent(cc.Sprite);
        icon.setPosition(0, 20);
        item.addChild(icon);

        // Product name
        const nameLabel = new cc.Node('name');
        const nameText = nameLabel.addComponent(cc.Label);
        nameText.string = product.name;
        nameText.fontSize = 16;
        nameLabel.setPosition(0, -20);
        item.addChild(nameLabel);

        // Price label
        const priceLabel = new cc.Node('price');
        const priceText = priceLabel.addComponent(cc.Label);
        const price = this.selectedCurrency === CurrencyType.COINS ? product.priceCoins : product.priceGems;
        const currencySymbol = this.selectedCurrency === CurrencyType.COINS ? '💰' : '💎';
        priceText.string = price ? `${price} ${currencySymbol}` : 'N/A';
        priceText.fontSize = 14;
        priceLabel.setPosition(0, -40);
        item.addChild(priceLabel);

        // Purchase button
        const purchaseBtn = new cc.Node('btn_purchase');
        purchaseBtn.addComponent(cc.Sprite);
        purchaseBtn.setPosition(60, 0);
        item.addChild(purchaseBtn);

        const purchaseLabel = new cc.Node('label');
        const purchaseText = purchaseLabel.addComponent(cc.Label);
        purchaseText.string = 'Buy';
        purchaseLabel.setPosition(0, 0);
        purchaseBtn.addChild(purchaseLabel);

        // Setup purchase button click handler
        purchaseBtn.off('click');
        purchaseBtn.on('click', () => {
            this._onPurchaseProduct(product);
        });

        return item;
    }

    /**
     * Handle product purchase
     */
    private async _onPurchaseProduct(product: Product): Promise<void> {
        // Check if player has sufficient balance
        const price = this.selectedCurrency === CurrencyType.COINS ? product.priceCoins : product.priceGems;

        if (!price) {
            tgxUIAlert.show('This product cannot be purchased with selected currency');
            return;
        }

        const currentBalance = this.selectedCurrency === CurrencyType.COINS
            ? this.playerBalance?.coins || 0
            : this.playerBalance?.gems || 0;

        if (currentBalance < price) {
            tgxUIAlert.show('Insufficient balance');
            return;
        }

        // Confirm purchase
        const currencyName = this.selectedCurrency === CurrencyType.COINS ? 'coins' : 'gems';
        tgxUIAlert.show(
            `Purchase ${product.name} for ${price} ${currencyName}?`,
            true
        ).onClick(async (confirmed: boolean) => {
            if (!confirmed) return;

            tgxUIWaiting.show('Processing purchase...');

            try {
                const result = await PtlPurchaseProduct.send({
                    productId: product.id,
                    currencyType: this.selectedCurrency
                });

                if (result.success) {
                    // Update balance
                    if (result.newBalance) {
                        this.playerBalance = result.newBalance;
                        this._updateBalanceDisplay();
                    }

                    // Update inventory
                    if (result.inventoryItem) {
                        this.playerInventory.push(result.inventoryItem);
                    }

                    tgxUIAlert.show(`Successfully purchased ${product.name}`);
                } else {
                    tgxUIAlert.show(`Purchase failed: ${result.error}`);
                }

            } catch (error) {
                console.error('[ShopUI] Error purchasing product:', error);
                tgxUIAlert.show('Failed to complete purchase');
            } finally {
                tgxUIWaiting.hide();
            }
        });
    }

    /**
     * Update balance display
     */
    private _updateBalanceDisplay(): void {
        const coinsLabel = this.node.getChildByName('lbl_coins');
        const gemsLabel = this.node.getChildByName('lbl_gems');

        if (coinsLabel) {
            const coinsText = coinsLabel.getComponent(cc.Label);
            if (coinsText) {
                coinsText.string = `${this.playerBalance?.coins || 0}`;
            }
        }

        if (gemsLabel) {
            const gemsText = gemsLabel.getComponent(cc.Label);
            if (gemsText) {
                gemsText.string = `${this.playerBalance?.gems || 0}`;
            }
        }
    }
}
