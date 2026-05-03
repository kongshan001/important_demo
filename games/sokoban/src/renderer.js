/**
 * @fileoverview Canvas renderer for Sokoban.
 * Handles all drawing: grid, walls, floor, targets, boxes, player, particles, overlays.
 * Dark theme with neon-style colors.
 */

import {
  RENDER, ANIM, WALL_3D, GAME_STATE,
  BOX_RENDER, PLAYER_RENDER, TARGET_RENDER,
  LEVEL_SELECT_LAYOUT, OVERLAY, FADE,
} from './config.js';

/**
 * Create a renderer bound to a canvas element.
 *
 * @param {HTMLCanvasElement} canvas - The game canvas.
 * @returns {{ draw, drawLevelSelect, drawPauseOverlay, drawLevelCompleteOverlay,
 *             resize, getCanvasSize, clear, drawFade }}
 */
export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  let canvasWidth = canvas.width;
  let canvasHeight = canvas.height;
  let pulsePhase = 0;

  // Fade transition state
  let fadeAlpha = 0;
  let fadeDirection = 0; // 0 = none, 1 = fading out, -1 = fading in
  let fadeCallback = null;

  /**
   * Resize canvas to fit the given level dimensions.
   * @param {number} gridWidth - Number of columns.
   * @param {number} gridHeight - Number of rows.
   */
  function resize(gridWidth, gridHeight) {
    canvasWidth = gridWidth * RENDER.CELL_SIZE + RENDER.CANVAS_PADDING * 2;
    canvasHeight = gridHeight * RENDER.CELL_SIZE + RENDER.CANVAS_PADDING * 2;
    canvas.width = canvasWidth;
    canvas.height = canvasHeight;
  }

  /**
   * Get current canvas dimensions.
   * @returns {{ width: number, height: number }}
   */
  function getCanvasSize() {
    return { width: canvasWidth, height: canvasHeight };
  }

  /**
   * Clear the canvas with background color.
   */
  function clear() {
    ctx.fillStyle = RENDER.BG_COLOR;
    ctx.fillRect(0, 0, canvasWidth, canvasHeight);
  }

  /**
   * Start a fade-out transition.
   * @param {function} [callback] - Function to call when fade-out completes.
   */
  function startFadeOut(callback) {
    fadeAlpha = 0;
    fadeDirection = 1;
    fadeCallback = callback || null;
  }

  /**
   * Start a fade-in transition.
   */
  function startFadeIn() {
    fadeAlpha = 1;
    fadeDirection = -1;
  }

  /**
   * Check if a fade transition is in progress.
   * @returns {boolean}
   */
  function isFading() {
    return fadeDirection !== 0;
  }

  /**
   * Draw the main game scene.
   * @param {object} snapshot - Game snapshot from controller.getSnapshot().
   * @param {object} animState - Animation state { moveProgress, movingPlayer, movingBox }.
   * @param {Array} particles - Particle array from particle system.
   * @param {number} dt - Delta time for animations.
   */
  function draw(snapshot, animState = {}, particles = [], dt = 0) {
    if (!snapshot || !snapshot.gameState) return;

    pulsePhase += dt * ANIM.TARGET_PULSE_SPEED;

    const gs = snapshot.gameState;
    const cellSize = RENDER.CELL_SIZE;
    const pad = RENDER.CANVAS_PADDING;

    clear();

    // Draw floor tiles
    drawFloors(gs, pad, cellSize);

    // Draw targets with pulse
    drawTargets(gs, pad, cellSize);

    // Draw walls with 3D effect
    drawWalls(gs, pad, cellSize);

    // Draw boxes
    drawBoxes(gs, pad, cellSize, animState);

    // Draw player
    drawPlayer(gs, pad, cellSize, animState);

    // Draw particles
    drawParticles(particles, pad, cellSize);

    // Draw fade overlay if active
    updateAndDrawFade(dt);
  }

  /**
   * Draw floor tiles.
   */
  function drawFloors(gs, pad, cellSize) {
    ctx.fillStyle = RENDER.FLOOR_COLOR;
    for (let y = 0; y < gs.height; y++) {
      for (let x = 0; x < gs.width; x++) {
        if (!gs.walls.has(`${x},${y}`)) {
          // Only draw floor if not a wall
          ctx.fillStyle = RENDER.FLOOR_COLOR;
          ctx.fillRect(pad + x * cellSize, pad + y * cellSize, cellSize, cellSize);
          // Subtle grid line
          ctx.strokeStyle = RENDER.GRID_LINE_COLOR;
          ctx.strokeRect(pad + x * cellSize, pad + y * cellSize, cellSize, cellSize);
        }
      }
    }
  }

  /**
   * Draw target positions with pulsing glow.
   */
  function drawTargets(gs, pad, cellSize) {
    for (const key of gs.targets) {
      const [x, y] = key.split(',').map(Number);
      const cx = pad + x * cellSize + cellSize / 2;
      const cy = pad + y * cellSize + cellSize / 2;
      const pulseAlpha = RENDER.TARGET_GLOW_ALPHA * (0.5 + 0.5 * Math.sin(pulsePhase));
      const radius = cellSize * TARGET_RENDER.BASE_RADIUS_RATIO
        + cellSize * TARGET_RENDER.PULSE_RADIUS_RATIO * Math.sin(pulsePhase);

      // Outer glow
      ctx.beginPath();
      ctx.arc(cx, cy, radius + TARGET_RENDER.GLOW_EXTRA, 0, Math.PI * 2);
      ctx.fillStyle = TARGET_RENDER.OUTER_COLOR_TEMPLATE.replace('%s', String(pulseAlpha * 0.3));
      ctx.fill();

      // Inner dot
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.fillStyle = TARGET_RENDER.INNER_COLOR_TEMPLATE.replace('%s', String(pulseAlpha));
      ctx.fill();
    }
  }

  /**
   * Draw walls with 3D bevel effect.
   */
  function drawWalls(gs, pad, cellSize) {
    for (const key of gs.walls) {
      const [x, y] = key.split(',').map(Number);
      const px = pad + x * cellSize;
      const py = pad + y * cellSize;
      const depth = WALL_3D.DEPTH;

      // Main wall face
      ctx.fillStyle = RENDER.WALL_COLOR;
      ctx.fillRect(px, py, cellSize, cellSize);

      // Top highlight
      ctx.fillStyle = WALL_3D.HIGHLIGHT;
      ctx.fillRect(px, py, cellSize, depth);

      // Left highlight
      ctx.fillRect(px, py, depth, cellSize);

      // Bottom shadow
      ctx.fillStyle = WALL_3D.SHADOW;
      ctx.fillRect(px, py + cellSize - depth, cellSize, depth);

      // Right shadow
      ctx.fillRect(px + cellSize - depth, py, depth, cellSize);

      // Border
      ctx.strokeStyle = RENDER.WALL_BORDER_COLOR;
      ctx.strokeRect(px, py, cellSize, cellSize);
    }
  }

  /**
   * Draw boxes with color distinction for on-target vs off-target.
   */
  function drawBoxes(gs, pad, cellSize, animState) {
    const margin = BOX_RENDER.MARGIN;
    const detailOffset = BOX_RENDER.INNER_DETAIL_OFFSET;
    const detailInset = BOX_RENDER.INNER_DETAIL_INSET;

    for (const box of gs.boxPositions) {
      let bx = box.x;
      let by = box.y;

      // Apply animation offset if this box is animating
      if (animState.movingBox && animState.moveProgress < 1) {
        const mb = animState.movingBox;
        if (mb.toX === box.x && mb.toY === box.y) {
          const progress = easeOutQuad(animState.moveProgress);
          bx = mb.fromX + (mb.toX - mb.fromX) * progress;
          by = mb.fromY + (mb.toY - mb.fromY) * progress;
        }
      }

      const onTarget = gs.targets.has(`${box.x},${box.y}`);
      const px = pad + bx * cellSize + margin;
      const py = pad + by * cellSize + margin;
      const size = cellSize - margin * 2;

      ctx.fillStyle = onTarget ? RENDER.BOX_ON_TARGET_COLOR : RENDER.BOX_COLOR;
      ctx.fillRect(px, py, size, size);

      // Box inner detail
      ctx.strokeStyle = onTarget ? BOX_RENDER.ON_TARGET_STROKE : BOX_RENDER.OFF_TARGET_STROKE;
      ctx.lineWidth = BOX_RENDER.LINE_WIDTH;
      ctx.strokeRect(px + detailOffset, py + detailOffset, size - detailInset, size - detailInset);
      ctx.lineWidth = 1;

      // Cross mark
      ctx.strokeStyle = onTarget ? BOX_RENDER.ON_TARGET_CROSS : BOX_RENDER.OFF_TARGET_CROSS;
      ctx.beginPath();
      ctx.moveTo(px + detailOffset, py + detailOffset);
      ctx.lineTo(px + size - detailOffset, py + size - detailOffset);
      ctx.moveTo(px + size - detailOffset, py + detailOffset);
      ctx.lineTo(px + detailOffset, py + size - detailOffset);
      ctx.stroke();
    }
  }

  /**
   * Draw the player character.
   */
  function drawPlayer(gs, pad, cellSize, animState) {
    let px = gs.playerPos.x;
    let py = gs.playerPos.y;

    // Apply animation offset
    if (animState.movingPlayer && animState.moveProgress < 1) {
      const mp = animState.movingPlayer;
      const progress = easeOutQuad(animState.moveProgress);
      px = mp.fromX + (mp.toX - mp.fromX) * progress;
      py = mp.fromY + (mp.toY - mp.fromY) * progress;
    }

    const cx = pad + px * cellSize + cellSize / 2;
    const cy = pad + py * cellSize + cellSize / 2;
    const radius = cellSize * PLAYER_RENDER.RADIUS_RATIO;

    // Glow
    ctx.beginPath();
    ctx.arc(cx, cy, radius + PLAYER_RENDER.GLOW_EXTRA, 0, Math.PI * 2);
    ctx.fillStyle = PLAYER_RENDER.GLOW_COLOR;
    ctx.fill();

    // Body
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.fillStyle = RENDER.PLAYER_COLOR;
    ctx.fill();
    ctx.strokeStyle = RENDER.PLAYER_BORDER_COLOR;
    ctx.lineWidth = PLAYER_RENDER.BORDER_WIDTH;
    ctx.stroke();
    ctx.lineWidth = 1;

    // Eyes
    const eyeOffset = radius * PLAYER_RENDER.EYE_OFFSET_RATIO;
    const eyeRadius = radius * PLAYER_RENDER.EYE_RADIUS_RATIO;
    ctx.fillStyle = PLAYER_RENDER.EYE_COLOR;
    ctx.beginPath();
    ctx.arc(cx - eyeOffset, cy - eyeOffset * PLAYER_RENDER.EYE_Y_OFFSET_RATIO, eyeRadius, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(cx + eyeOffset, cy - eyeOffset * PLAYER_RENDER.EYE_Y_OFFSET_RATIO, eyeRadius, 0, Math.PI * 2);
    ctx.fill();
  }

  /**
   * Draw particles.
   */
  function drawParticles(particles, pad, cellSize) {
    for (const p of particles) {
      ctx.globalAlpha = p.alpha;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  /**
   * Update and draw fade overlay transition.
   * @param {number} dt - Delta time in ms.
   */
  function updateAndDrawFade(dt) {
    if (fadeDirection === 0) return;

    const fadeSpeed = dt / FADE.LEVEL_FADE_DURATION;

    if (fadeDirection === 1) {
      // Fading out
      fadeAlpha += fadeSpeed;
      if (fadeAlpha >= 1) {
        fadeAlpha = 1;
        fadeDirection = -1; // Switch to fading in
        if (fadeCallback) {
          fadeCallback();
          fadeCallback = null;
        }
      }
    } else if (fadeDirection === -1) {
      // Fading in
      fadeAlpha -= fadeSpeed;
      if (fadeAlpha <= 0) {
        fadeAlpha = 0;
        fadeDirection = 0; // Done
      }
    }

    if (fadeAlpha > 0) {
      ctx.fillStyle = `rgba(0, 0, 0, ${fadeAlpha})`;
      ctx.fillRect(0, 0, canvasWidth, canvasHeight);
    }
  }

  /**
   * Draw a lock icon using canvas primitives (no Unicode emoji).
   * @param {number} cx - Center x.
   * @param {number} cy - Center y.
   * @param {number} size - Icon size.
   * @param {string} color - Icon color.
   */
  function drawLockIcon(cx, cy, size, color) {
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = 2;

    const bodyWidth = size * 0.7;
    const bodyHeight = size * 0.5;
    const arcRadius = size * 0.25;
    const bodyY = cy - size * 0.05;

    // Shackle (top arc)
    ctx.beginPath();
    ctx.arc(cx, bodyY, arcRadius, Math.PI, 0);
    ctx.stroke();

    // Body (bottom rectangle)
    const bodyTop = bodyY;
    ctx.fillRect(cx - bodyWidth / 2, bodyTop, bodyWidth, bodyHeight);
    ctx.strokeRect(cx - bodyWidth / 2, bodyTop, bodyWidth, bodyHeight);

    // Keyhole
    ctx.fillStyle = '#0a0a1e';
    ctx.beginPath();
    ctx.arc(cx, bodyTop + bodyHeight * 0.35, size * 0.08, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(cx - size * 0.03, bodyTop + bodyHeight * 0.35, size * 0.06, bodyHeight * 0.3);

    ctx.lineWidth = 1;
  }

  /**
   * Draw the level select overlay.
   * @param {Array} levels - Level info array from game.getLevels().
   */
  function drawLevelSelect(levels) {
    clear();

    const layout = LEVEL_SELECT_LAYOUT;

    // Title
    ctx.fillStyle = layout.TITLE_COLOR;
    ctx.font = layout.TITLE_FONT;
    ctx.textAlign = 'center';
    ctx.fillText('SELECT LEVEL', canvasWidth / 2, layout.TITLE_Y);

    // Level buttons
    const cols = layout.COLS;
    const btnSize = layout.BTN_SIZE;
    const gap = layout.GAP;
    const startX = (canvasWidth - cols * (btnSize + gap) + gap) / 2;
    const startY = layout.START_Y;

    for (let i = 0; i < levels.length; i++) {
      const col = i % cols;
      const row = Math.floor(i / cols);
      const bx = startX + col * (btnSize + gap);
      const by = startY + row * (btnSize + gap);

      const level = levels[i];

      // Button background
      ctx.fillStyle = level.unlocked ? layout.BTN_BG_UNLOCKED : layout.BTN_BG_LOCKED;
      ctx.fillRect(bx, by, btnSize, btnSize);
      ctx.strokeStyle = level.unlocked ? layout.BTN_BORDER_UNLOCKED : layout.BTN_BORDER_LOCKED;
      ctx.lineWidth = 2;
      ctx.strokeRect(bx, by, btnSize, btnSize);
      ctx.lineWidth = 1;

      // Level number
      ctx.fillStyle = level.unlocked ? layout.TEXT_UNLOCKED : layout.TEXT_LOCKED;
      ctx.font = layout.LEVEL_NUM_FONT;
      ctx.textAlign = 'center';
      ctx.fillText(String(level.id), bx + btnSize / 2, by + btnSize / 2 + layout.LEVEL_NUM_Y_OFFSET);

      // Best score
      if (level.best !== null) {
        ctx.fillStyle = layout.BEST_SCORE_COLOR;
        ctx.font = layout.BEST_SCORE_FONT;
        ctx.fillText(String(level.best), bx + btnSize / 2, by + btnSize / 2 + layout.BEST_SCORE_Y_OFFSET);
      }

      // Lock icon for locked levels (canvas-drawn, not Unicode emoji)
      if (!level.unlocked) {
        drawLockIcon(bx + btnSize / 2, by + btnSize / 2 + layout.LOCK_Y_OFFSET, btnSize * 0.4, layout.LOCK_COLOR);
      }
    }

    // Instructions
    ctx.fillStyle = layout.INSTRUCTION_COLOR;
    ctx.font = layout.INSTRUCTION_FONT;
    ctx.textAlign = 'center';
    ctx.fillText('Press number key or click to select', canvasWidth / 2, canvasHeight - layout.INSTRUCTION_Y_OFFSET);
  }

  /**
   * Draw a pause overlay.
   */
  function drawPauseOverlay() {
    ctx.fillStyle = OVERLAY.PAUSE_BG;
    ctx.fillRect(0, 0, canvasWidth, canvasHeight);
    ctx.fillStyle = OVERLAY.PAUSE_TEXT_COLOR;
    ctx.font = OVERLAY.PAUSE_TITLE_FONT;
    ctx.textAlign = 'center';
    ctx.fillText('PAUSED', canvasWidth / 2, canvasHeight / 2);
    ctx.font = OVERLAY.PAUSE_HINT_FONT;
    ctx.fillStyle = OVERLAY.PAUSE_HINT_COLOR;
    ctx.fillText('Press P to resume', canvasWidth / 2, canvasHeight / 2 + OVERLAY.PAUSE_HINT_Y_OFFSET);
  }

  /**
   * Draw a level complete overlay.
   * @param {number} moves - Number of moves taken.
   * @param {number|null} best - Best score for this level.
   */
  function drawLevelCompleteOverlay(moves, best = null) {
    ctx.fillStyle = OVERLAY.COMPLETE_BG;
    ctx.fillRect(0, 0, canvasWidth, canvasHeight);

    ctx.fillStyle = OVERLAY.COMPLETE_TITLE_COLOR;
    ctx.font = OVERLAY.COMPLETE_TITLE_FONT;
    ctx.textAlign = 'center';
    ctx.fillText('LEVEL COMPLETE!', canvasWidth / 2, canvasHeight / 2 + OVERLAY.COMPLETE_TITLE_Y_OFFSET);

    ctx.fillStyle = OVERLAY.COMPLETE_INFO_COLOR;
    ctx.font = OVERLAY.COMPLETE_INFO_FONT;
    ctx.fillText(`Moves: ${moves}`, canvasWidth / 2, canvasHeight / 2 + OVERLAY.COMPLETE_INFO_Y_OFFSET);

    if (best !== null) {
      ctx.fillStyle = OVERLAY.COMPLETE_BEST_COLOR;
      ctx.fillText(`Best: ${best}`, canvasWidth / 2, canvasHeight / 2 + OVERLAY.COMPLETE_BEST_Y_OFFSET);
    }

    ctx.fillStyle = OVERLAY.COMPLETE_HINT_COLOR;
    ctx.font = OVERLAY.COMPLETE_HINT_FONT;
    ctx.fillText('Press ESC for level select or ENTER for next', canvasWidth / 2, canvasHeight / 2 + OVERLAY.COMPLETE_HINT_Y_OFFSET);
  }

  return {
    draw,
    drawLevelSelect,
    drawPauseOverlay,
    drawLevelCompleteOverlay,
    resize,
    getCanvasSize,
    clear,
    startFadeOut,
    startFadeIn,
    isFading,
  };
}

/**
 * Ease-out quadratic easing.
 * @param {number} t - Progress [0, 1].
 * @returns {number}
 */
function easeOutQuad(t) {
  return t * (2 - t);
}
