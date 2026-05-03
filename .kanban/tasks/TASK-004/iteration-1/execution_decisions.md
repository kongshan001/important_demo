# Execution Decisions: TASK-004 编写打砖块游戏

## Decision 1: Pure function collision module

### Choice
Placed all collision detection logic (AABB, circle-rect, reflection, face detection) in a standalone collision.js with no class imports.

### Rationale
- Collision math is inherently stateless -- given positions and velocities, the result is deterministic
- Zero DOM dependency makes every function trivially unit-testable
- Game entity classes (Ball, Brick, Paddle) are passed as parameters, keeping the dependency graph clean (collision.js does not import entity modules)

## Decision 2: Position-based paddle reflection angle

### Choice
When the ball hits the paddle, the reflection angle is calculated from the ball's position relative to the paddle center, with a max deflection of 60 degrees from vertical.

### Rationale
- This is the standard breakout mechanic: hitting the edge sends the ball at a steep angle, hitting the center sends it nearly straight up
- Using `Math.sin`/`Math.cos` ensures the ball speed magnitude is preserved exactly
- A 60-degree max angle provides a good balance between control and challenge

## Decision 3: Swap-and-pop particle removal

### Choice
When removing dead particles from the ParticleSystem array, use swap-with-last-element then pop, rather than Array.splice.

### Rationale
- splice() is O(n) because it shifts all subsequent elements
- Swap-and-pop is O(1) and particle rendering order does not matter
- With up to 200 particles per frame, the performance difference is negligible but the pattern is good practice

## Decision 4: Timer-based powerup expiration in Game class

### Choice
Powerup duration is tracked via countdown timers (_widenTimer, _slowTimer) in the Game class, decremented by ~16.67ms per frame.

### Rationale
- Avoids using setTimeout/setInterval which can drift or accumulate with frame drops
- The game loop already controls the frame rate, so decrementing timers in the update step keeps everything synchronized
- When a timer expires, the effect is reversed immediately in the same frame's update cycle

## Decision 5: Combo system with time window

### Choice
A combo counter increments when bricks are destroyed within a 2-second window. The bonus is `baseScore * combo * 0.5`.

### Rationale
- Encourages aggressive play and creates exciting moments when multiple bricks are hit quickly
- The time window prevents the combo from persisting across slow sequences
- The multiplicative factor (0.5) means a 5x combo gives 2.5x bonus per brick, rewarding but not overpowering

## Decision 6: 3 levels with progressive difficulty

### Choice
Level 1: 5 rows with durability 1, ball speed 4.5, paddle width 130
Level 2: 6 rows with mixed durability 1-2, ball speed 5.5, paddle width 110
Level 3: 7 rows with mixed durability 2-3, ball speed 6.5, paddle width 90

### Rationale
- Three axes of difficulty increase (more bricks, faster ball, narrower paddle) creates clear progression
- Each level has a distinct visual pattern (oval, diamond, nested rectangles) for variety
- The difficulty curve is moderate -- level 3 is challenging but not unfair

## Decision 7: Overlay-based UI for non-playing states

### Choice
Use an HTML overlay div (positioned over the canvas) for Ready/Paused/GameOver/Win screens, rather than drawing text on the canvas.

### Rationale
- Cleaner typography with CSS than Canvas fillText
- Easier to style with the dark theme (background blur, glow effects)
- Click/tap events on the overlay naturally trigger game start
- The overlay is hidden during gameplay so it does not interfere with canvas interaction
