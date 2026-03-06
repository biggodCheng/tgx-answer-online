/**
 * EconomyService - Manages player currency balances and transactions
 */

import {
    CurrencyType,
    CurrencyBalance,
    Transaction,
    TransactionType,
    SHOP_CONFIG
} from '../shared/protocols/quizPk/types/Shop';

/**
 * EconomyService - Handles currency operations and transaction history
 */
export class EconomyService {
    private playerBalances: Map<string, CurrencyBalance> = new Map();
    private playerTransactions: Map<string, Transaction[]> = new Map();

    /**
     * Get player's currency balance
     */
    getBalance(playerId: string): CurrencyBalance {
        let balance = this.playerBalances.get(playerId);

        if (!balance) {
            // Create new account with initial balance
            balance = {
                coins: SHOP_CONFIG.INITIAL_BALANCE.coins,
                gems: SHOP_CONFIG.INITIAL_BALANCE.gems,
                lastUpdated: Date.now()
            };
            this.playerBalances.set(playerId, balance);

            // Record initial balance transaction
            this._addTransaction({
                id: this._generateTransactionId(),
                playerId,
                type: TransactionType.EARN_COINS,
                currencyType: CurrencyType.COINS,
                amount: SHOP_CONFIG.INITIAL_BALANCE.coins,
                productName: 'Initial Balance',
                timestamp: Date.now()
            });

            this._addTransaction({
                id: this._generateTransactionId(),
                playerId,
                type: TransactionType.EARN_GEMS,
                currencyType: CurrencyType.GEMS,
                amount: SHOP_CONFIG.INITIAL_BALANCE.gems,
                productName: 'Initial Balance',
                timestamp: Date.now()
            });
        }

        return balance;
    }

    /**
     * Check if player has sufficient balance
     */
    hasBalance(playerId: string, currencyType: CurrencyType, amount: number): boolean {
        const balance = this.getBalance(playerId);

        if (currencyType === CurrencyType.COINS) {
            return balance.coins >= amount;
        } else {
            return balance.gems >= amount;
        }
    }

    /**
     * Deduct currency from player balance
     */
    deductBalance(
        playerId: string,
        currencyType: CurrencyType,
        amount: number,
        productId?: string,
        productName?: string
    ): { success: boolean; newBalance?: CurrencyBalance; error?: string } {
        const balance = this.getBalance(playerId);

        if (!this.hasBalance(playerId, currencyType, amount)) {
            return { success: false, error: 'Insufficient balance' };
        }

        // Deduct amount
        if (currencyType === CurrencyType.COINS) {
            balance.coins -= amount;
        } else {
            balance.gems -= amount;
        }

        balance.lastUpdated = Date.now();

        // Record transaction
        this._addTransaction({
            id: this._generateTransactionId(),
            playerId,
            type: TransactionType.PURCHASE,
            currencyType,
            amount: -amount,
            productId,
            productName,
            timestamp: Date.now(),
            refundableUntil: Date.now() + SHOP_CONFIG.REFUND_WINDOW
        });

        return { success: true, newBalance: { ...balance } };
    }

    /**
     * Add currency to player balance
     */
    addBalance(
        playerId: string,
        currencyType: CurrencyType,
        amount: number,
        transactionType: TransactionType,
        productName?: string
    ): { success: boolean; newBalance?: CurrencyBalance; error?: string } {
        const balance = this.getBalance(playerId);

        if (amount <= 0) {
            return { success: false, error: 'Amount must be positive' };
        }

        // Add amount
        if (currencyType === CurrencyType.COINS) {
            balance.coins += amount;
        } else {
            balance.gems += amount;
        }

        balance.lastUpdated = Date.now();

        // Record transaction
        this._addTransaction({
            id: this._generateTransactionId(),
            playerId,
            type: transactionType,
            currencyType,
            amount,
            productName,
            timestamp: Date.now()
        });

        return { success: true, newBalance: { ...balance } };
    }

    /**
     * Refund a purchase (within 5 minutes)
     */
    refundPurchase(transactionId: string): { success: boolean; newBalance?: CurrencyBalance; error?: string } {
        // Find the transaction
        const allTransactions = Array.from(this.playerTransactions.values()).flat();
        const purchaseTransaction = allTransactions.find(t => t.id === transactionId);

        if (!purchaseTransaction) {
            return { success: false, error: 'Transaction not found' };
        }

        // Check if within refund window
        if (!purchaseTransaction.refundableUntil || Date.now() > purchaseTransaction.refundableUntil) {
            return { success: false, error: 'Refund window expired (5 minutes)' };
        }

        // Check if already refunded
        const playerId = purchaseTransaction.playerId;
        const transactions = this.playerTransactions.get(playerId) || [];
        const alreadyRefunded = transactions.some(
            t => t.type === TransactionType.REFUND && t.productId === purchaseTransaction.productId
        );

        if (alreadyRefunded) {
            return { success: false, error: 'Already refunded' };
        }

        // Process refund
        const balance = this.getBalance(playerId);
        const refundAmount = Math.abs(purchaseTransaction.amount);

        if (purchaseTransaction.currencyType === CurrencyType.COINS) {
            balance.coins += refundAmount;
        } else {
            balance.gems += refundAmount;
        }

        balance.lastUpdated = Date.now();

        // Record refund transaction
        this._addTransaction({
            id: this._generateTransactionId(),
            playerId,
            type: TransactionType.REFUND,
            currencyType: purchaseTransaction.currencyType,
            amount: refundAmount,
            productId: purchaseTransaction.productId,
            productName: `Refund: ${purchaseTransaction.productName}`,
            timestamp: Date.now()
        });

        return { success: true, newBalance: { ...balance } };
    }

    /**
     * Get transaction history for a player
     */
    getTransactionHistory(playerId: string, limit: number = 50): Transaction[] {
        const transactions = this.playerTransactions.get(playerId) || [];

        // Sort by timestamp descending (newest first)
        return transactions
            .sort((a, b) => b.timestamp - a.timestamp)
            .slice(0, limit);
    }

    /**
     * Get transactions that can be refunded
     */
    getRefundableTransactions(playerId: string): Transaction[] {
        const transactions = this.playerTransactions.get(playerId) || [];
        const now = Date.now();

        return transactions.filter(t =>
            t.type === TransactionType.PURCHASE &&
            t.refundableUntil &&
            t.refundableUntil > now
        );
    }

    /**
     * Award battle rewards
     */
    awardBattleReward(
        playerId: string,
        result: 'victory' | 'defeat' | 'draw',
        combo: number,
        is2v2: boolean,
        rescued: boolean = false
    ): { success: boolean; coinsEarned?: number; newBalance?: CurrencyBalance } {
        let baseCoins = 0;

        // Base rewards
        switch (result) {
            case 'victory':
                baseCoins = 100;
                break;
            case 'draw':
                baseCoins = 50;
                break;
            case 'defeat':
                baseCoins = 20;
                break;
        }

        // Combo bonus
        if (combo >= 3) {
            baseCoins += 20;
        }

        // 2v2 rescue bonus
        if (is2v2 && rescued) {
            baseCoins += 20;
        }

        // Add coins
        const result = this.addBalance(
            playerId,
            CurrencyType.COINS,
            baseCoins,
            TransactionType.BATTLE_REWARD,
            `Battle ${result}`
        );

        if (result.success && result.newBalance) {
            return { success: true, coinsEarned: baseCoins, newBalance: result.newBalance };
        }

        return { success: false };
    }

    /**
     * Award daily bonus
     */
    awardDailyBonus(playerId: string): { success: boolean; coinsEarned?: number; newBalance?: CurrencyBalance } {
        // Check if already claimed today
        const transactions = this.playerTransactions.get(playerId) || [];
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        const alreadyClaimed = transactions.some(t => {
            if (t.type === TransactionType.DAILY_BONUS) {
                const transactionDate = new Date(t.timestamp);
                transactionDate.setHours(0, 0, 0, 0);
                return transactionDate.getTime() === today.getTime();
            }
            return false;
        });

        if (alreadyClaimed) {
            return { success: false, error: 'Daily bonus already claimed' };
        }

        // Award daily bonus (100 coins)
        const result = this.addBalance(
            playerId,
            CurrencyType.COINS,
            100,
            TransactionType.DAILY_BONUS,
            'Daily Login Bonus'
        );

        if (result.success && result.newBalance) {
            return { success: true, coinsEarned: 100, newBalance: result.newBalance };
        }

        return { success: false };
    }

    /**
     * Clean up old transactions (keep last 1000 per player)
     */
    cleanupOldTransactions(playerId?: string): void {
        const playersToClean = playerId ? [playerId] : Array.from(this.playerTransactions.keys());

        playersToClean.forEach(pid => {
            const transactions = this.playerTransactions.get(pid);

            if (transactions && transactions.length > 1000) {
                // Keep newest 1000
                const sorted = transactions.sort((a, b) => b.timestamp - a.timestamp);
                this.playerTransactions.set(pid, sorted.slice(0, 1000));
            }
        });
    }

    /**
     * Add transaction to history
     */
    private _addTransaction(transaction: Transaction): void {
        const playerId = transaction.playerId;
        let transactions = this.playerTransactions.get(playerId);

        if (!transactions) {
            transactions = [];
            this.playerTransactions.set(playerId, transactions);
        }

        transactions.push(transaction);

        // Cleanup if too many
        if (transactions.length > 1000) {
            this.cleanupOldTransactions(playerId);
        }
    }

    /**
     * Generate unique transaction ID
     */
    private _generateTransactionId(): string {
        return `txn_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    }
}

// Export singleton instance
export const economyService = new EconomyService();
