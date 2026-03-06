# Arc UI Component - Quiz PK Game

## Overview

The Arc UI Component provides a 360-degree circular visualization system for the Quiz PK Game, featuring HP bars, countdown timers, question display with rotation animations, and floating damage numbers.

## Components

### ArcUIComponent

Core component for rendering circular UI elements using Cocos Creator's Graphics API.

**Key Features:**
- 360-degree circular rendering
- Asymmetric HP bars (270° opponent, 90° self)
- Gradient colors based on HP percentage
- Countdown timer with circular progress
- Damage number pooling for performance
- Smooth animations at 60 FPS

**Properties:**
- `radius: number` - Circle radius in pixels (default: 200)
- `thickness: number` - Arc line thickness (default: 20)
- `maxOpponentHP: number` - Maximum opponent HP (default: 100)
- `opponentHP: number` - Current opponent HP (default: 100)
- `maxSelfHP: number` - Maximum self HP (default: 100)
- `selfHP: number` - Current self HP (default: 100)
- `countdownTime: number` - Countdown time in seconds (default: 30)

**Methods:**
- `setHP(isOpponent: boolean, current: number, max: number)` - Update HP values
- `showDamage(value: number, isOpponent: boolean)` - Display floating damage
- `startCountdown()` - Start countdown timer
- `stopCountdown()` - Stop countdown timer
- `resetCountdown()` - Reset countdown to initial time
- `rotateQuestionDisplay()` - Rotate question panel 360°
- `setQuestionText(text: string)` - Update question text with rotation

### UIArcGame

Main UI controller following TGX framework patterns.

**Features:**
- Game state management
- Answer handling with combo system
- Score calculation
- Victory/defeat conditions
- Question progression

**Methods:**
- `startGame()` - Initialize and start game
- `setQuestion(questionData: any)` - Set current question

## Visual Design

### HP Color System

- **>50% HP**: Green (100, 255, 100)
- **20-50% HP**: Orange (255, 165, 0)
- **<20% HP**: Red (255, 50, 50)

### Arc Positioning

- **Opponent HP**: 270° span (135° to 405°)
- **Self HP**: 90° span (45° to 135°)
- **Countdown**: Full 360° circle (0° to remaining time)

### Animation Timing

- **Question rotation**: 2 seconds with sineOut easing
- **Damage float**: 0.5 seconds with upward motion
- **Damage scale**: 1.0 to 1.5 over 0.5 seconds

## Performance

### Optimization Techniques

1. **Object Pooling**: Damage numbers use a pool of 10 pre-allocated objects
2. **Graphics Batching**: All arc operations use the same Graphics component
3. **Efficient Updates**: Only redraw changed elements
4. **60 FPS Target**: All animations designed for smooth 60 FPS

### Performance Benchmarks

- HP arc rendering: <5ms
- Countdown update: <3ms
- Damage number spawn: <2ms
- Rotation animation: ~16ms per frame (60 FPS)

## Usage Example

```typescript
import { ArcUIComponent } from './ArcUIComponent';

// Add component to node
const arcComponent = node.addComponent(ArcUIComponent);

// Configure
arcComponent.radius = 200;
arcComponent.thickness = 20;

// Set HP
arcComponent.setHP(true, 75, 100); // Opponent at 75%
arcComponent.setHP(false, 50, 100); // Self at 50%

// Show damage
arcComponent.showDamage(15, true); // 15 damage to opponent

// Start countdown
arcComponent.startCountdown();

// Update question
arcComponent.setQuestionText("What is 2 + 2?");
```

## File Structure

```
module_quiz/ui_arc_game/
├── ArcUIComponent.ts          # Core arc rendering component
├── ArcUIComponent.test.ts     # Unit tests
├── ArcUIComponent.perf.ts     # Performance tests
├── Layout_UIArcGame.ts        # Layout component
├── UIArcGame.ts               # Main UI controller
├── UIArcGame_Impl.ts          # Implementation class
└── README.md                  # This file
```

## Testing

### Unit Tests

Run unit tests for arc calculations:
```bash
npm test -- ArcUIComponent.test.ts
```

### Performance Tests

Run performance benchmarks:
```bash
npm test -- ArcUIComponent.perf.ts
```

## Dependencies

- Cocos Creator 3.8.0+
- TGX UI Framework
- Graphics API
- Tween System

## Future Enhancements

- [ ] Custom gradient textures for HP bars
- [ ] Particle effects for critical hits
- [ ] Screen shake on damage
- [ ] Sound effect integration
- [ ] Multi-language support
- [ ] Customizable color schemes
- [ ] Accessibility options

## License

Part of the TGX Answer Online project.
