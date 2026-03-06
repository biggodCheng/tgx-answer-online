import { SelectedItem, DragItemUse, ItemUseResult, BattleImpact } from './ItemTypes';
import { BackpackService } from './BackpackService';
import { ITEM_CONFIGS } from './ItemConfig';

/**
 * Battle Player Interface (simplified for integration)
 */
export interface BattlePlayer {
    playerId: string;
    health: number;
    maxHealth: number;
    energy: number;
    maxEnergy: number;
    combo: number;
    score: number;
    activeEffects: ActiveEffect[];
    isFrozen: boolean;
    freezeEndTime?: number;
    answerSpeedMultiplier: number;
}

/**
 * Active Effect on Player
 */
export interface ActiveEffect {
    type: string;
    value: number;
    duration: number;
    endTime: number;
}

/**
 * Question Interface
 */
export interface QuestionOption {
    id: string;
    text: string;
    isCorrect: boolean;
    isDisabled?: boolean;
}

export interface Question {
    id: string;
    text: string;
    options: QuestionOption[];
    timeLimit: number;
}

/**
 * Battle State Interface
 */
export interface BattleState {
    questionTimer: number;
    currentQuestion?: Question;
    players: Map<string, BattlePlayer>;
}

/**
 * Item Use Service
 * Manages drag-to-use mechanics and item effects
 */
export class ItemUseService {
    private static instance: ItemUseService;
    private backpackService: BackpackService;
    private dragState?: DragItemUse;
    private selectedItems: SelectedItem[] = [];
    private battleState?: BattleState;
    private useCallbacks: Array<(result: ItemUseResult) => void> = [];

    private constructor() {
        this.backpackService = BackpackService.getInstance();
    }

    public static getInstance(): ItemUseService {
        if (!ItemUseService.instance) {
            ItemUseService.instance = new ItemUseService();
        }
        return ItemUseService.instance;
    }

    /**
     * Set selected items for battle
     */
    public setSelectedItems(items: SelectedItem[]): void {
        this.selectedItems = items;
    }

    /**
     * Set battle state
     */
    public setBattleState(state: BattleState): void {
        this.battleState = state;
    }

    /**
     * Subscribe to item use events
     */
    public onItemUsed(callback: (result: ItemUseResult) => void): void {
        this.useCallbacks.push(callback);
    }

    /**
     * Start dragging an item
     */
    public startDrag(item: SelectedItem, startPos: { x: number; y: number }): void {
        this.dragState = {
            itemId: item.itemId,
            startPos,
            currentPos: startPos,
            isValidDrop: false
        };
    }

    /**
     * Update drag position
     */
    public updateDrag(position: { x: number; y: number }, targetArea?: string): void {
        if (!this.dragState) return;

        this.dragState.currentPos = position;
        this.dragState.isValidDrop = this.isValidDropTarget(position, targetArea);
    }

    /**
     * Check if drop target is valid
     */
    private isValidDropTarget(position: { x: number; y: number }, targetArea?: string): boolean {
        const item = this.selectedItems.find(i => i.itemId === this.dragState?.itemId);
        if (!item) return false;

        const config = ITEM_CONFIGS[item.itemType];

        // Self-targeted items can be dropped anywhere
        if (config.targetType === 'self') {
            return true;
        }

        // Opponent-targeted items need to be dropped on opponent area
        if (config.targetType === 'opponent') {
            return targetArea === 'opponent';
        }

        // Both items can be dropped anywhere
        return true;
    }

    /**
     * End drag and use item if valid
     */
    public async endDrag(targetPlayerId?: string): Promise<ItemUseResult> {
        if (!this.dragState) {
            return {
                success: false,
                itemId: '',
                effectApplied: false,
                remainingUses: 0,
                battleImpact: {},
                errorMessage: 'No drag in progress'
            };
        }

        const item = this.selectedItems.find(i => i.itemId === this.dragState?.itemId);
        if (!item) {
            this.clearDrag();
            return {
                success: false,
                itemId: this.dragState.itemId,
                effectApplied: false,
                remainingUses: 0,
                battleImpact: {},
                errorMessage: 'Item not found'
            };
        }

        // Check if already used
        if (item.isUsed) {
            this.clearDrag();
            return {
                success: false,
                itemId: item.itemId,
                effectApplied: false,
                remainingUses: 0,
                battleImpact: {},
                errorMessage: 'Item already used'
            };
        }

        // Check if valid drop
        if (!this.dragState.isValidDrop) {
            this.clearDrag();
            return {
                success: false,
                itemId: item.itemId,
                effectApplied: false,
                remainingUses: 1,
                battleImpact: {},
                errorMessage: 'Invalid drop target'
            };
        }

        // Apply item effect
        const result = await this.applyItemEffect(item, targetPlayerId);

        // Mark item as used
        item.isUsed = true;

        // Notify callbacks
        this.useCallbacks.forEach(callback => callback(result));

        this.clearDrag();
        return result;
    }

    /**
     * Cancel drag
     */
    public cancelDrag(): void {
        this.clearDrag();
    }

    /**
     * Clear drag state
     */
    private clearDrag(): void {
        this.dragState = undefined;
    }

    /**
     * Get current drag state
     */
    public getDragState(): DragItemUse | undefined {
        return this.dragState ? { ...this.dragState } : undefined;
    }

    /**
     * Apply item effect based on type
     */
    private async applyItemEffect(item: SelectedItem, targetPlayerId?: string): Promise<ItemUseResult> {
        if (!this.battleState) {
            return {
                success: false,
                itemId: item.itemId,
                effectApplied: false,
                remainingUses: 1,
                battleImpact: {},
                errorMessage: 'Battle state not set'
            };
        }

        const config = ITEM_CONFIGS[item.itemType];
        const players = Array.from(this.battleState.players.values());
        const currentPlayer = players[0]; // Assuming player 1 is current
        const opponent = players[1]; // Assuming player 2 is opponent

        const impact: BattleImpact = {};

        try {
            switch (item.itemType) {
                case 'double_score':
                    this.applyDoubleScore(currentPlayer);
                    break;

                case 'combo_protect':
                    this.applyComboProtect(currentPlayer);
                    break;

                case 'speed_boost':
                    this.applySpeedBoost(currentPlayer);
                    break;

                case 'shield':
                    this.applyShield(currentPlayer);
                    break;

                case 'freeze':
                    if (opponent) {
                        this.applyFreeze(opponent);
                    }
                    break;

                case 'time_extend':
                    this.applyTimeExtend();
                    break;

                case 'answer_reveal':
                    if (this.battleState.currentQuestion) {
                        this.applyAnswerReveal(this.battleState.currentQuestion);
                    }
                    break;

                case 'damage_boost':
                    this.applyDamageBoost(currentPlayer);
                    break;

                case 'energy_restore':
                    const energyRestored = this.applyEnergyRestore(currentPlayer);
                    impact.energyChange = energyRestored;
                    break;
            }

            return {
                success: true,
                itemId: item.itemId,
                effectApplied: true,
                remainingUses: 0,
                battleImpact: impact
            };
        } catch (error) {
            return {
                success: false,
                itemId: item.itemId,
                effectApplied: false,
                remainingUses: 1,
                battleImpact: {},
                errorMessage: error instanceof Error ? error.message : 'Unknown error'
            };
        }
    }

    /**
     * Apply Double Score effect
     */
    private applyDoubleScore(player: BattlePlayer): void {
        player.activeEffects.push({
            type: 'double_score',
            value: 2.0,
            duration: 1,
            endTime: Date.now() + 60000 // 1 minute or until next answer
        });
    }

    /**
     * Apply Combo Protect effect
     */
    private applyComboProtect(player: BattlePlayer): void {
        player.activeEffects.push({
            type: 'combo_protect',
            value: 1.0,
            duration: 1,
            endTime: Date.now() + 60000
        });
    }

    /**
     * Apply Speed Boost effect
     */
    private applySpeedBoost(player: BattlePlayer): void {
        player.answerSpeedMultiplier *= 1.5;
        player.activeEffects.push({
            type: 'speed_boost',
            value: 1.5,
            duration: 1,
            endTime: Date.now() + 60000
        });
    }

    /**
     * Apply Shield effect
     */
    private applyShield(player: BattlePlayer): void {
        player.activeEffects.push({
            type: 'shield',
            value: 1.0,
            duration: 1,
            endTime: Date.now() + 60000
        });
    }

    /**
     * Apply Freeze effect
     */
    private applyFreeze(opponent: BattlePlayer): void {
        opponent.isFrozen = true;
        opponent.freezeEndTime = Date.now() + 3000; // 3 seconds
    }

    /**
     * Apply Time Extend effect
     */
    private applyTimeExtend(): void {
        if (this.battleState) {
            this.battleState.questionTimer += 5;
        }
    }

    /**
     * Apply Answer Reveal effect
     */
    private applyAnswerReveal(question: Question): void {
        const wrongAnswers = question.options.filter(opt => !opt.isCorrect && !opt.isDisabled);
        if (wrongAnswers.length > 0) {
            const toRemove = wrongAnswers[Math.floor(Math.random() * wrongAnswers.length)];
            toRemove.isDisabled = true;
        }
    }

    /**
     * Apply Damage Boost effect
     */
    private applyDamageBoost(player: BattlePlayer): void {
        player.activeEffects.push({
            type: 'damage_boost',
            value: 1.5,
            duration: 1,
            endTime: Date.now() + 60000
        });
    }

    /**
     * Apply Energy Restore effect
     */
    private applyEnergyRestore(player: BattlePlayer): number {
        const restoreAmount = 30;
        player.energy = Math.min(player.maxEnergy, player.energy + restoreAmount);
        return restoreAmount;
    }

    /**
     * Check if item can be used
     */
    public canUseItem(itemId: string): boolean {
        const item = this.selectedItems.find(i => i.itemId === itemId);
        return item ? !item.isUsed : false;
    }

    /**
     * Get available items (not used yet)
     */
    public getAvailableItems(): SelectedItem[] {
        return this.selectedItems.filter(item => !item.isUsed);
    }

    /**
     * Reset for new battle
     */
    public resetBattle(): void {
        this.selectedItems = [];
        this.battleState = undefined;
        this.clearDrag();
    }
}
