/**
 * TransactionHistoryUI - Client-side transaction history interface
 * Displays player's transaction history with refund options
 */

import { tgxUIController, tgxUIMgr, tgxUIAlert, tgxUIWaiting } from "../../core_tgx/tgx";
import { GameUILayers } from "../../scripts/GameUILayers";
import { ShopUI } from "./ShopUI";
import { PtlGetTransactionHistory, PtlRefundPurchase } from "../../protocols/tsrpc/quizPk/Shop";
import { Transaction, TransactionType, CurrencyType } from "../../protocols/tsrpc/quizPk/types/Shop";

/**
 * TransactionHistoryUI Controller
 */
export class TransactionHistoryUI extends tgxUIController {
    private transactions: Transaction[] = [];

    constructor() {
        super('ui_transaction_history/transaction_history', GameUILayers.POPUP, null);
    }

    protected onCreated(): void {
        // Setup UI event handlers
        this._setupNavigationButtons();

        // Load initial data
        this._loadTransactionHistory();
    }

    protected onShown(): void {
        // Refresh transactions when shown
        this._loadTransactionHistory();
    }

    /**
     * Load transaction history
     */
    private async _loadTransactionHistory(): Promise<void> {
        tgxUIWaiting.show('Loading transactions...');

        try {
            const result = await PtlGetTransactionHistory.send({
                limit: 50
            });

            if (result.success && result.transactions) {
                this.transactions = result.transactions;
                this._renderTransactions();
            }

        } catch (error) {
            console.error('[TransactionHistoryUI] Error loading transactions:', error);
            tgxUIAlert.show('Failed to load transaction history');
        } finally {
            tgxUIWaiting.hide();
        }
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
     * Render transaction list
     */
    private _renderTransactions(): void {
        const scrollView = this.node.getChildByName('scroll_view');
        if (!scrollView) return;

        const content = scrollView.getComponentInChildren(cc.ScrollView)?.content;
        if (!content) return;

        // Clear existing items
        content.removeAllChildren();

        if (this.transactions.length === 0) {
            // Show empty state
            const emptyLabel = new cc.Node('empty');
            const emptyText = emptyLabel.addComponent(cc.Label);
            emptyText.string = 'No transactions yet';
            emptyText.fontSize = 18;
            emptyText.color = cc.Color.GRAY;
            emptyLabel.setPosition(0, 0);
            content.addChild(emptyLabel);
            return;
        }

        // Render transactions
        this.transactions.forEach(transaction => {
            const transactionNode = this._createTransactionItem(transaction);
            content.addChild(transactionNode);
        });

        // Refresh content size
        content.getComponent(cc.Layout)?.updateLayout();
    }

    /**
     * Create transaction item node
     */
    private _createTransactionItem(transaction: Transaction): cc.Node {
        const item = new cc.Node('transaction_item');
        item.addComponent(cc.Widget);

        // Transaction type icon
        const typeIcon = new cc.Node('type_icon');
        typeIcon.addComponent(cc.Sprite);
        typeIcon.setPosition(-80, 0);
        item.addChild(typeIcon);

        // Transaction description
        const descLabel = new cc.Node('description');
        const descText = descLabel.addComponent(cc.Label);
        descText.string = this._getTransactionDescription(transaction);
        descText.fontSize = 14;
        descText.overflow = cc.Label Overflow.SHRINK;
        descText.width = 150;
        descLabel.setPosition(0, 10);
        item.addChild(descLabel);

        // Amount label
        const amountLabel = new cc.Node('amount');
        const amountText = amountLabel.addComponent(cc.Label);
        const amount = transaction.amount;
        const currencySymbol = transaction.currencyType === CurrencyType.COINS ? '💰' : '💎';
        amountText.string = `${amount >= 0 ? '+' : ''}${amount} ${currencySymbol}`;
        amountText.fontSize = 16;
        amountText.color = amount >= 0 ? new cc.Color(0, 255, 0) : new cc.Color(255, 0, 0);
        amountLabel.setPosition(0, -15);
        item.addChild(amountLabel);

        // Timestamp label
        const timeLabel = new cc.Node('timestamp');
        const timeText = timeLabel.addComponent(cc.Label);
        timeText.string = this._formatTimestamp(transaction.timestamp);
        timeText.fontSize = 12;
        timeText.color = cc.Color.GRAY;
        timeLabel.setPosition(80, 0);
        item.addChild(timeLabel);

        // Refund button (if applicable)
        const canRefund = this._canRefundTransaction(transaction);
        if (canRefund) {
            const refundBtn = new cc.Node('btn_refund');
            refundBtn.addComponent(cc.Sprite);
            refundBtn.setPosition(80, -20);
            item.addChild(refundBtn);

            const refundLabel = new cc.Node('label');
            const refundText = refundLabel.addComponent(cc.Label);
            refundText.string = 'Refund';
            refundText.fontSize = 10;
            refundLabel.setPosition(0, 0);
            refundBtn.addChild(refundLabel);

            refundBtn.off('click');
            refundBtn.on('click', () => {
                this._onRefundTransaction(transaction);
            });
        }

        return item;
    }

    /**
     * Get transaction description
     */
    private _getTransactionDescription(transaction: Transaction): string {
        switch (transaction.type) {
            case TransactionType.PURCHASE:
                return `Purchase: ${transaction.productName || 'Unknown'}`;
            case TransactionType.REFUND:
                return `Refund: ${transaction.productName || 'Unknown'}`;
            case TransactionType.EARN_COINS:
            case TransactionType.EARN_GEMS:
                return 'Earned';
            case TransactionType.BATTLE_REWARD:
                return 'Battle Reward';
            case TransactionType.DAILY_BONUS:
                return 'Daily Bonus';
            case TransactionType.GIFT:
                return 'Gift Received';
            default:
                return 'Unknown Transaction';
        }
    }

    /**
     * Format timestamp
     */
    private _formatTimestamp(timestamp: number): string {
        const date = new Date(timestamp);
        const now = new Date();
        const diffMs = now.getTime() - date.getTime();
        const diffMins = Math.floor(diffMs / 60000);
        const diffHours = Math.floor(diffMs / 3600000);
        const diffDays = Math.floor(diffMs / 86400000);

        if (diffMins < 1) {
            return 'Just now';
        } else if (diffMins < 60) {
            return `${diffMins}m ago`;
        } else if (diffHours < 24) {
            return `${diffHours}h ago`;
        } else if (diffDays < 7) {
            return `${diffDays}d ago`;
        } else {
            return date.toLocaleDateString();
        }
    }

    /**
     * Check if transaction can be refunded
     */
    private _canRefundTransaction(transaction: Transaction): boolean {
        if (transaction.type !== TransactionType.PURCHASE) {
            return false;
        }

        if (!transaction.refundableUntil) {
            return false;
        }

        return Date.now() < transaction.refundableUntil;
    }

    /**
     * Handle refund transaction
     */
    private async _onRefundTransaction(transaction: Transaction): Promise<void> {
        const timeLeft = Math.ceil((transaction.refundableUntil! - Date.now()) / 60000);
        const message = `Refund ${transaction.productName}?\n\nRefund window closes in ${timeLeft} minutes.`;

        tgxUIAlert.show(message, true).onClick(async (confirmed: boolean) => {
            if (!confirmed) return;

            tgxUIWaiting.show('Processing refund...');

            try {
                const result = await PtlRefundPurchase.send({
                    transactionId: transaction.id
                });

                if (result.success) {
                    tgxUIAlert.show(`Refunded ${result.refundedAmount} ${transaction.currencyType}`);
                    // Reload transactions
                    this._loadTransactionHistory();
                } else {
                    tgxUIAlert.show(`Refund failed: ${result.error}`);
                }

            } catch (error) {
                console.error('[TransactionHistoryUI] Error refunding:', error);
                tgxUIAlert.show('Failed to process refund');
            } finally {
                tgxUIWaiting.hide();
            }
        });
    }
}
