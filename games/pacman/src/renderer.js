/**
 * @fileoverview Canvas renderer for Pac-Man.
 * Draws maze walls, dots, power pellets, Pac-Man, ghosts, particles,
 * and overlay screens. All colors/sizes read from config.js.
 */

import {
  RENDER,
  ANIM,
  THEME,
  OVERLAY,
  UI_TEXT,
  CELL,
  GHOST_PERSONALITY,
  GHOST_MODE,
  GAME_STATE,
} from './config.js';

/**
 * Create a renderer bound to a canvas element.
 *
 * @param {HTMLCanvasElement} canvas
 * @returns {{ draw, resize }}
 */
export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  let animTime = 0;

  /**
   * Resize canvas to match game dimensions.
   * @param {number} width - Pixel width.
   * @param {number} height - Pixel height.
   */
  function resize(width, height) {
    canvas.width = width;
    canvas.height = height;
  }

  /**
   * Main draw function - renders the entire frame.
   * @param {object} snapshot - Game snapshot from getSnapshot().
   * @param {number} dt - Delta time in ms.
   */
  function draw(snapshot, dt) {
    animTime += dt;
    const { state, maze, gameState, particles } = snapshot;

    if (!state || !maze) return;

    // Clear canvas
    ctx.fillStyle = RENDER.BG_COLOR;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.save();
    ctx.translate(RENDER.CANVAS_PADDING, RENDER.CANVAS_PADDING);

    drawMaze(maze);
    drawDots(state, maze);
    drawPacman(state, dt);
    drawGhosts(state, dt);
    drawParticles(particles);
    drawOverlays(snapshot);

    ctx.restore();
  }

  /**
   * Draw maze walls.
   * @param {{ walls: Set<string>, width: number, height: number }} maze
   */
  function drawMaze(maze) {
    ctx.fillStyle = RENDER.WALL_COLOR;
    for (const key of maze.walls) {
      const parts = key.split(',');
      const x = parseInt(parts[0], 10);
      const y = parseInt(parts[1], 10);

      const px = x * RENDER.CELL_SIZE;
      const py = y * RENDER.CELL_SIZE;
      const cs = RENDER.CELL_SIZE;
      const r = RENDER.WALL_CORNER_RADIUS;

      // Draw rounded wall block
      ctx.beginPath();
      ctx.moveTo(px + r, py);
      ctx.lineTo(px + cs - r, py);
      ctx.arcTo(px + cs, py, px + cs, py + r, r);
      ctx.lineTo(px + cs, py + cs - r);
      ctx.arcTo(px + cs, py + cs, px + cs - r, py + cs, r);
      ctx.lineTo(px + r, py + cs);
      ctx.arcTo(px, py + cs, px, py + cs - r, r);
      ctx.lineTo(px, py + r);
      ctx.arcTo(px, py, px + r, py, r);
      ctx.closePath();
      ctx.fill();

      // Subtle border
      ctx.strokeStyle = RENDER.WALL_BORDER_COLOR;
      ctx.lineWidth = 1;
      ctx.stroke();
    }

    // Draw ghost door
    if (maze.ghostDoorPositions) {
      ctx.fillStyle = RENDER.GHOST_DOOR_COLOR;
      for (const door of maze.ghostDoorPositions) {
        ctx.fillRect(
          door.x * RENDER.CELL_SIZE,
          door.y * RENDER.CELL_SIZE + RENDER.CELL_SIZE / 2 - 2,
          RENDER.CELL_SIZE,
          RENDER.GHOST_DOOR_HEIGHT,
        );
      }
    }
  }

  /**
   * Draw dots and power pellets.
   * @param {object} state - Game state.
   * @param {object} maze - Parsed maze data.
   */
  function drawDots(state, maze) {
    // Small dots
    ctx.fillStyle = RENDER.DOT_COLOR;
    for (const key of state.dots) {
      const parts = key.split(',');
      const x = parseInt(parts[0], 10);
      const y = parseInt(parts[1], 10);
      const cx = x * RENDER.CELL_SIZE + RENDER.CELL_SIZE / 2;
      const cy = y * RENDER.CELL_SIZE + RENDER.CELL_SIZE / 2;

      ctx.beginPath();
      ctx.arc(cx, cy, RENDER.DOT_RADIUS, 0, Math.PI * 2);
      ctx.fill();
    }

    // Power pellets with pulsing animation
    const pulseScale = 1 + RENDER.POWER_PELLET_PULSE_SCALE * Math.sin(animTime * RENDER.POWER_PELLET_PULSE_SPEED);
    for (const key of state.powerPellets) {
      const parts = key.split(',');
      const x = parseInt(parts[0], 10);
      const y = parseInt(parts[1], 10);
      const cx = x * RENDER.CELL_SIZE + RENDER.CELL_SIZE / 2;
      const cy = y * RENDER.CELL_SIZE + RENDER.CELL_SIZE / 2;

      // Glow
      ctx.save();
      ctx.globalAlpha = RENDER.POWER_PELLET_GLOW_ALPHA_MIN + RENDER.POWER_PELLET_GLOW_ALPHA_RANGE * Math.sin(animTime * RENDER.POWER_PELLET_PULSE_SPEED);
      ctx.fillStyle = RENDER.DOT_COLOR;
      ctx.beginPath();
      ctx.arc(cx, cy, RENDER.POWER_PELLET_RADIUS * pulseScale * RENDER.POWER_PELLET_GLOW_RADIUS_MULT, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Core
      ctx.fillStyle = RENDER.DOT_COLOR;
      ctx.beginPath();
      ctx.arc(cx, cy, RENDER.POWER_PELLET_RADIUS * pulseScale, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  /**
   * Draw Pac-Man with mouth animation.
   * @param {object} state - Game state.
   * @param {number} dt - Delta time.
   */
  function drawPacman(state, dt) {
    const pac = state.pacman;
    const cx = pac.x * RENDER.CELL_SIZE + RENDER.CELL_SIZE / 2;
    const cy = pac.y * RENDER.CELL_SIZE + RENDER.CELL_SIZE / 2;
    const radius = RENDER.CELL_SIZE * RENDER.PACMAN_RADIUS_RATIO;

    // Mouth animation
    const mouthAngle = RENDER.PACMAN_MOUTH_MAX * Math.abs(Math.sin(animTime * RENDER.PACMAN_MOUTH_SPEED));

    // Direction angle
    let angle = 0;
    if (pac.dir.x === 1) angle = 0;
    else if (pac.dir.x === -1) angle = Math.PI;
    else if (pac.dir.y === -1) angle = -Math.PI / 2;
    else if (pac.dir.y === 1) angle = Math.PI / 2;

    ctx.save();
    ctx.fillStyle = RENDER.PACMAN_COLOR;
    ctx.beginPath();
    ctx.arc(cx, cy, radius, angle + mouthAngle, angle + Math.PI * 2 - mouthAngle);
    ctx.lineTo(cx, cy);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  /**
   * Draw all ghosts.
   * @param {object} state - Game state.
   * @param {number} dt - Delta time.
   */
  function drawGhosts(state, dt) {
    for (const ghost of state.ghosts) {
      drawGhost(ghost, dt);
    }
  }

  /**
   * Draw a single ghost.
   * @param {object} ghost - Ghost state.
   * @param {number} dt - Delta time.
   */
  function drawGhost(ghost, dt) {
    const cx = ghost.x * RENDER.CELL_SIZE + RENDER.CELL_SIZE / 2;
    const cy = ghost.y * RENDER.CELL_SIZE + RENDER.CELL_SIZE / 2;
    const size = RENDER.CELL_SIZE * RENDER.GHOST_BODY_RATIO;

    // Determine color
    let color = RENDER.GHOST_COLORS[ghost.personality] || RENDER.GHOST_FALLBACK_COLOR;
    if (ghost.mode === GHOST_MODE.FRIGHTENED) {
      const remaining = ghost.frightenedTimer || 0;
      if (remaining < RENDER.GHOST_FLASH_THRESHOLD) {
        // Flashing between blue and white
        color = Math.floor(animTime / RENDER.GHOST_FLASH_INTERVAL) % 2 === 0 ? RENDER.GHOST_SCARED_COLOR : RENDER.GHOST_FLASH_COLOR;
      } else {
        color = RENDER.GHOST_SCARED_COLOR;
      }
    } else if (ghost.mode === GHOST_MODE.EATEN) {
      // Just draw eyes
      drawGhostEyes(cx, cy, ghost.dir);
      return;
    }

    // Body: rounded top + wavy bottom
    const bodyOffsetY = size * RENDER.GHOST_BODY_Y_OFFSET;
    const bottomY = cy + size * RENDER.GHOST_BOTTOM_Y_OFFSET;

    ctx.save();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(cx, cy - bodyOffsetY, size, Math.PI, 0, false);

    // Wavy bottom
    const waveWidth = (size * 2) / RENDER.GHOST_WAVE_COUNT;
    ctx.lineTo(cx + size, bottomY);
    for (let i = RENDER.GHOST_WAVE_COUNT; i > 0; i--) {
      const wx = cx - size + waveWidth * i;
      const wy = bottomY + (i % 2 === 0 ? RENDER.GHOST_WAVE_HEIGHT_UP : RENDER.GHOST_WAVE_HEIGHT_DOWN);
      ctx.lineTo(wx, wy);
    }
    ctx.lineTo(cx - size, bottomY);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Eyes
    if (ghost.mode !== GHOST_MODE.FRIGHTENED) {
      drawGhostEyes(cx, cy - bodyOffsetY, ghost.dir);
    } else {
      // Frightened eyes: simple dots
      ctx.fillStyle = RENDER.GHOST_FRIGHTENED_EYE_COLOR;
      ctx.beginPath();
      ctx.arc(cx - RENDER.GHOST_EYE_SPACING, cy - size * RENDER.GHOST_FRIGHTENED_EYE_Y_RATIO, RENDER.GHOST_FRIGHTENED_EYE_SIZE, 0, Math.PI * 2);
      ctx.arc(cx + RENDER.GHOST_EYE_SPACING, cy - size * RENDER.GHOST_FRIGHTENED_EYE_Y_RATIO, RENDER.GHOST_FRIGHTENED_EYE_SIZE, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  /**
   * Draw ghost eyes looking in a direction.
   * @param {number} cx - Center x.
   * @param {number} cy - Center y.
   * @param {{x:number,y:number}} dir - Direction the ghost is facing.
   */
  function drawGhostEyes(cx, cy, dir) {
    const spacing = RENDER.GHOST_EYE_SPACING;
    const pupilOffset = RENDER.GHOST_PUPIL_OFFSET;

    // Eye whites
    ctx.fillStyle = RENDER.GHOST_WHITE_COLOR;
    ctx.beginPath();
    ctx.arc(cx - spacing, cy, RENDER.GHOST_EYE_RADIUS, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(cx + spacing, cy, RENDER.GHOST_EYE_RADIUS, 0, Math.PI * 2);
    ctx.fill();

    // Pupils
    ctx.fillStyle = RENDER.GHOST_PUPIL_COLOR;
    const dx = (dir.x || 0) * pupilOffset;
    const dy = (dir.y || 0) * pupilOffset;
    ctx.beginPath();
    ctx.arc(cx - spacing + dx, cy + dy, RENDER.GHOST_PUPIL_RADIUS, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(cx + spacing + dx, cy + dy, RENDER.GHOST_PUPIL_RADIUS, 0, Math.PI * 2);
    ctx.fill();
  }

  /**
   * Draw particles.
   * @param {Array} particles - Active particles.
   */
  function drawParticles(particles) {
    for (const p of particles) {
      const alpha = Math.max(0, 1 - p.age / p.lifetime);

      if (p.type === 'scoreFloat') {
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = p.color;
        ctx.font = OVERLAY.SCORE_FONT;
        ctx.textAlign = 'center';
        ctx.fillText(String(p.score), p.x, p.y);
        ctx.restore();
      } else {
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * alpha, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
  }

  /**
   * Draw overlay screens based on game state.
   * @param {object} snapshot
   */
  function drawOverlays(snapshot) {
    const { gameState } = snapshot;

    switch (gameState) {
      case GAME_STATE.READY:
        drawReadyScreen();
        break;
      case GAME_STATE.DYING:
        drawDyingOverlay(snapshot);
        break;
      case GAME_STATE.GAME_OVER:
        drawGameOverScreen();
        break;
      case GAME_STATE.PAUSED:
        drawPausedScreen();
        break;
      case GAME_STATE.LEVEL_COMPLETE:
        drawLevelCompleteScreen();
        break;
      default:
        break;
    }
  }

  /**
   * Draw the READY! overlay.
   */
  function drawReadyScreen() {
    ctx.save();
    ctx.fillStyle = `rgba(0, 0, 0, ${OVERLAY.BG_ALPHA_LIGHT})`;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = OVERLAY.TITLE_COLOR;
    ctx.font = OVERLAY.TITLE_FONT;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(UI_TEXT.READY_TEXT, canvas.width / 2 - RENDER.CANVAS_PADDING, canvas.height / 2 - RENDER.CANVAS_PADDING);
    ctx.restore();
  }

  /**
   * Draw dying overlay (Pac-Man shrinking).
   */
  function drawDyingOverlay(snapshot) {
    const pac = snapshot.state.pacman;
    const cx = pac.x * RENDER.CELL_SIZE + RENDER.CELL_SIZE / 2;
    const cy = pac.y * RENDER.CELL_SIZE + RENDER.CELL_SIZE / 2;
    const progress = Math.min(1, snapshot.dyingProgress);
    const radius = RENDER.CELL_SIZE * RENDER.PACMAN_RADIUS_RATIO * (1 - progress);

    if (radius > 0) {
      ctx.save();
      ctx.fillStyle = RENDER.PACMAN_COLOR;
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  /**
   * Draw Game Over screen.
   */
  function drawGameOverScreen() {
    ctx.save();
    ctx.fillStyle = `rgba(0, 0, 0, ${OVERLAY.BG_ALPHA})`;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = OVERLAY.TITLE_COLOR;
    ctx.font = OVERLAY.TITLE_FONT;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(UI_TEXT.GAME_OVER_TEXT, canvas.width / 2 - RENDER.CANVAS_PADDING, canvas.height / 2 - RENDER.CANVAS_PADDING - 20);

    ctx.fillStyle = OVERLAY.HINT_COLOR;
    ctx.font = OVERLAY.HINT_FONT;
    ctx.fillText(UI_TEXT.PRESS_ENTER_HINT, canvas.width / 2 - RENDER.CANVAS_PADDING, canvas.height / 2 - RENDER.CANVAS_PADDING + 20);
    ctx.restore();
  }

  /**
   * Draw Paused screen.
   */
  function drawPausedScreen() {
    ctx.save();
    ctx.fillStyle = `rgba(0, 0, 0, ${OVERLAY.BG_ALPHA})`;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = OVERLAY.TITLE_COLOR;
    ctx.font = OVERLAY.TITLE_FONT;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(UI_TEXT.PAUSED_TEXT, canvas.width / 2 - RENDER.CANVAS_PADDING, canvas.height / 2 - RENDER.CANVAS_PADDING);
    ctx.restore();
  }

  /**
   * Draw Level Complete screen.
   */
  function drawLevelCompleteScreen() {
    ctx.save();
    ctx.fillStyle = `rgba(0, 0, 0, ${OVERLAY.BG_ALPHA_LIGHT})`;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = THEME.SUCCESS;
    ctx.font = OVERLAY.TITLE_FONT;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(UI_TEXT.LEVEL_COMPLETE_TEXT, canvas.width / 2 - RENDER.CANVAS_PADDING, canvas.height / 2 - RENDER.CANVAS_PADDING);
    ctx.restore();
  }

  return {
    draw,
    resize,
  };
}
