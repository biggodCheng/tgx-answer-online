# Item System Documentation

Comprehensive item management system for Quiz PK Game with 9 unique item types, quality tiers, and drag-to-use mechanics.

## Features

- **Backpack Management**: Full inventory system with item storage and management
- **Item Selection**: 10-second countdown phase to select up to 3 items before battle
- **Drag-to-Use Mechanics**: Intuitive drag-and-drop interface for using items during battle
- **9 Item Types**: Unique items with various effects for strategic gameplay
- **Quality System**: 4-tier quality system (Common/Rare/Epic/Legendary) with scaling effects
- **Battle Integration**: Seamless integration with battle flow and damage calculations

## Item Types

### 1. Double Score
- **Effect**: Score 2x points on next correct answer
- **Target**: Self
- **Duration**: 1 answer
- **Quality Bonus**: Increased score multiplier

### 2. Combo Protect
- **Effect**: Protect combo from resetting on wrong answer
- **Target**: Self
- **Duration**: 1 wrong answer
- **Quality Bonus**: Protects multiple combo resets

### 3. Speed Boost
- **Effect**: 50% faster answer speed bonus
- **Target**: Self
- **Duration**: 1 answer
- **Quality Bonus**: Increased speed multiplier

### 4. Shield
- **Effect**: Block next damage dealt to you
- **Target**: Self
- **Duration**: 1 damage instance
- **Quality Bonus**: Blocks multiple damage instances

### 5. Freeze
- **Effect**: Freeze opponent for 3 seconds
- **Target**: Opponent
- **Duration**: 3 seconds
- **Quality Bonus**: Longer freeze duration

### 6. Time Extend
- **Effect**: Add 5 seconds to current question timer
- **Target**: Self
- **Duration**: Instant
- **Quality Bonus**: More time added

### 7. Answer Reveal
- **Effect**: Remove one wrong answer from options
- **Target**: Self
- **Duration**: Instant
- **Quality Bonus**: Remove multiple wrong answers

### 8. Damage Boost
- **Effect**: Deal 50% more damage on next correct answer
- **Target**: Self
- **Duration**: 1 answer
- **Quality Bonus**: Increased damage multiplier

### 9. Energy Restore
- **Effect**: Instantly restore 30 energy
- **Target**: Self
- **Duration**: Instant
- **Quality Bonus**: More energy restored

## Quality Tiers

| Quality | Multiplier | Color | Special Effect |
|---------|-----------|-------|----------------|
| Common | 1.0x | White | None |
| Rare | 1.2x | Blue | None |
| Epic | 1.5x | Purple | None |
| Legendary | 2.0x | Gold | Special bonus effect |

## Architecture

### Services

#### BackpackService
Manages player's item inventory with local storage persistence.

```typescript
// Get backpack items
const items = await BackpackService.getInstance().getBackpack();

// Add item
await BackpackService.getInstance().addItem(itemId, itemType, quantity, quality);

// Use item
await BackpackService.getInstance().useItem(itemId, quantity);
```

#### ItemSelectionService
Handles item selection phase with countdown timer.

```typescript
// Start selection
await ItemSelectionService.getInstance().startSelection();

// Select item
await ItemSelectionService.getInstance().selectItem(itemId, itemType, quality);

// Confirm selection
const selectedItems = await ItemSelectionService.getInstance().confirmSelection();
```

#### ItemUseService
Manages drag-to-use mechanics and item effects during battle.

```typescript
// Set battle state
ItemUseService.getInstance().setBattleState(battleState);

// Start drag
ItemUseService.getInstance().startDrag(item, startPos);

// End drag and use item
const result = await ItemUseService.getInstance().endDrag(targetPlayerId);
```

#### ItemManager
Central coordinator for all item system operations.

```typescript
// Initialize
await ItemManager.getInstance().initialize();

// Start item selection
const selectedItems = await ItemManager.getInstance().startItemSelection();

// Initialize battle
ItemManager.getInstance().initializeBattle(selectedItems, battleState);

// Use item
const result = await ItemManager.getInstance().useItem(itemId, targetPlayerId);

// Handle battle end
await ItemManager.getInstance().handleBattleEnd(winnerPlayerId, scores);
```

### UI Components

#### BackpackView
Main inventory UI with filtering and item details.

**Features:**
- Scrollable item list
- Filter by target type (self/opponent)
- Item detail panel
- Quality-based color coding

#### ItemSelectionView
Item selection interface with countdown.

**Features:**
- 10-second countdown timer
- Max 3 item selection
- Visual slot system
- Auto-fill button

#### ItemBattleView
In-battle item usage interface.

**Features:**
- Draggable item icons
- Drop target zones
- Visual feedback
- Use result messages

## Integration with Battle System

### Pre-Battle Phase

1. Player enters match
2. Item selection UI appears
3. Player has 10 seconds to select up to 3 items
4. Selection is confirmed and locked
5. Battle begins with selected items

### During Battle

1. Items appear as draggable icons
2. Player drags item to target zone
3. Visual feedback shows valid drop zones
4. Item effect is applied
5. Item is consumed and marked as used
6. Remaining items stay available

### Post-Battle

1. Unused items are returned to backpack
2. Used items are consumed
3. Statistics are recorded
4. Items are cleared for next battle

## Item Effects in Damage Calculation

Items modify damage calculations through active effects:

```typescript
// Example damage calculation with items
function calculateDamage(baseDamage: number, speed: number, combo: number, player: BattlePlayer): number {
    let damage = (baseDamage * 0.5) + (speed * 0.2) + (combo * 0.3);

    // Apply damage boost
    damage = ItemManager.getInstance().applyActiveEffect(player, 'damage_boost', damage);

    // Apply double score
    const score = ItemManager.getInstance().applyActiveEffect(player, 'double_score', baseScore);

    return damage;
}
```

## Data Persistence

Items are stored in localStorage with the following structure:

```typescript
{
    backpack: Map<string, BackpackItem>,
    itemStats: Map<string, ItemStats>
}
```

## Usage Example

### Complete Battle Flow with Items

```typescript
// 1. Initialize item system
await ItemManager.getInstance().initialize();

// 2. Start item selection
const selectedItems = await ItemManager.getInstance().startItemSelection();

// 3. Setup battle state
const battleState: BattleState = {
    questionTimer: 15,
    currentQuestion: question,
    players: new Map([
        ['player1', player1],
        ['player2', player2]
    ])
};

// 4. Initialize battle with items
ItemManager.getInstance().initializeBattle(selectedItems, battleState);

// 5. During battle - use item
const result = await ItemManager.getInstance().useItem(itemId, 'player2');

// 6. Apply item effects in damage calculation
const hasShield = ItemManager.getInstance().hasShield(opponent);
if (hasShield && damage > 0) {
    ItemManager.getInstance().consumeShield(opponent);
    damage = 0;
}

// 7. Handle battle end
await ItemManager.getInstance().handleBattleEnd(winnerId, finalScores);
```

## File Structure

```
item/
├── ItemTypes.ts           # Type definitions and interfaces
├── ItemConfig.ts          # Item configuration database
├── BackpackService.ts     # Inventory management service
├── ItemSelectionService.ts # Selection phase service
├── ItemUseService.ts      # Battle item usage service
├── ItemManager.ts         # Central coordinator
├── BackpackView.ts        # Inventory UI
├── ItemSelectionView.ts   # Selection UI
├── ItemBattleView.ts      # Battle usage UI
├── index.ts               # Module exports
└── README.md             # This file
```

## Testing

### Manual Testing Checklist

- [ ] Add item to backpack
- [ ] Remove item from backpack
- [ ] Sort items by quality
- [ ] Sort items by type
- [ ] Select 3 items within 10 seconds
- [ ] Attempt to select more than 3 items (should fail)
- [ ] Drag item to valid target zone
- [ ] Drag item to invalid target zone (should fail)
- [ ] Use all 9 item types
- [ ] Verify item effects are applied
- [ ] Check item consumption after battle
- [ ] Verify unused items are returned
- [ ] Test quality tier effects
- [ ] Verify localStorage persistence

## Performance Considerations

- Item state updates are batched to minimize render cycles
- Drag operations use clone nodes to avoid layout thrashing
- Local storage operations are debounced
- Effect cleanup runs periodically to prevent memory leaks

## Future Enhancements

- Item crafting system
- Item trading between players
- Limited edition seasonal items
- Item sets with bonus effects
- Item rental system
- Leaderboard for item usage statistics

## Troubleshooting

### Items not appearing in backpack
- Check localStorage is enabled
- Verify BackpackService initialization
- Check for console errors

### Item selection not working
- Verify countdown timer hasn't expired
- Check if selection is locked
- Ensure item quantity > 0

### Drag-to-use not responding
- Check ItemUseService is initialized
- Verify battle state is set
- Ensure item hasn't been used already

### Item effects not applying
- Verify battle state includes players
- Check effect hasn't expired
- Review console for error messages
