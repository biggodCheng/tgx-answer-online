/**
 * Item System Module
 * Provides comprehensive item management for quiz PK battles
 *
 * Features:
 * - Backpack inventory management
 * - Item selection with 10s countdown
 * - Drag-to-use mechanics
 * - 9 unique item types with various effects
 * - Quality tier system
 */

// Types and Interfaces
export * from './ItemTypes';

// Item Configuration
export * from './ItemConfig';

// Services
export { BackpackService } from './BackpackService';
export { ItemSelectionService } from './ItemSelectionService';
export { ItemUseService, BattlePlayer, Question, BattleState } from './ItemUseService';

// UI Components
export { BackpackView, BackpackItemUI } from './BackpackView';
export { ItemSelectionView, SelectableItemUI, SelectedSlotUI } from './ItemSelectionView';
export { ItemBattleView, DraggableItem, DropTargetZone } from './ItemBattleView';
