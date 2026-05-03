import {
  RENDER, THEME, GAME_STATE, UI_TEXT, PATTERN_THEMES, ANIM,
} from './config.js';

/**
 * Get the canvas pixel position for a grid cell center.
 * @param {number} row
 * @param {number} col
 * @returns {{x: number, y: number}}
 */
function tileCenter(row, col) {
  const step = RENDER.TILE_SIZE + RENDER.TILE_GAP;
  return {
    x: RENDER.BORDER_PADDING + col * step + RENDER.TILE_SIZE / 2,
    y: RENDER.BORDER_PADDING + row * step + RENDER.TILE_SIZE / 2,
  };
}

/**
 * Draw a rounded rectangle on the canvas context.
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} x
 * @param {number} y
 * @param {number} w
 * @param {number} h
 * @param {number} r - border radius
 */
function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

/**
 * Create a Canvas renderer.
 * @param {HTMLCanvasElement} canvas
 * @returns {{ draw, resize }}
 */
export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  let time = 0;

  /**
   * Resize canvas to fit the grid.
   * @param {number} cols
   * @param {number} rows
   */
  function resize(cols, rows) {
    const width = RENDER.BORDER_PADDING * 2 + cols * (RENDER.TILE_SIZE + RENDER.TILE_GAP) - RENDER.TILE_GAP;
    const height = RENDER.BORDER_PADDING * 2 + rows * (RENDER.TILE_SIZE + RENDER.TILE_GAP) - RENDER.TILE_GAP;
    canvas.width = width;
    canvas.height = height;
  }

  /**
   * Main draw function.
   * @param {object} snapshot - game snapshot
   * @param {string} fsmState - FSM state
   * @param {object} particles - particle system
   * @param {number} dt - delta time in ms
   */
  function draw(snapshot, fsmState, particles, dt) {
    time += dt;

    // Clear
    ctx.fillStyle = THEME.CANVAS_BG;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    if (!snapshot) {
      drawOverlay(UI_TEXT.READY_TITLE, UI_TEXT.READY_SUB);
      return;
    }

    // Draw grid tiles
    drawTiles(snapshot);

    // Draw selection highlight
    if (snapshot.selected) {
      drawSelection(snapshot.selected, time);
    }

    // Draw hint highlight
    if (snapshot.hintHighlight) {
      drawHintHighlight(snapshot.hintHighlight);
    }

    // Draw match path
    if (snapshot.matchedPath) {
      drawPath(snapshot.matchedPath);
    }

    // Draw removing tiles animation
    if (snapshot.removingTiles) {
      drawRemovingTiles(snapshot.removingTiles, time);
    }

    // Draw particles
    if (particles) {
      drawParticles(particles.getParticles());
    }

    // Draw overlays for non-playing states
    if (fsmState === GAME_STATE.READY) {
      drawOverlay(UI_TEXT.READY_TITLE, UI_TEXT.READY_SUB);
    } else if (fsmState === GAME_STATE.PAUSED) {
      drawPauseOverlay();
    } else if (fsmState === GAME_STATE.GAME_OVER) {
      drawOverlay(UI_TEXT.GAME_OVER_TITLE, UI_TEXT.GAME_OVER_SUB_PREFIX + snapshot.score);
    } else if (fsmState === GAME_STATE.LEVEL_COMPLETE) {
      drawOverlay(
        UI_TEXT.LEVEL_COMPLETE_TITLE_PREFIX + snapshot.level + UI_TEXT.LEVEL_COMPLETE_TITLE_SUFFIX,
        UI_TEXT.LEVEL_COMPLETE_SCORE_PREFIX + snapshot.score + '  ' + UI_TEXT.LEVEL_COMPLETE_TIME_BONUS_PREFIX + snapshot.timeBonus
      );
    }
  }

  /**
   * Draw all tiles in the grid.
   * @param {object} snapshot
   */
  function drawTiles(snapshot) {
    const { grid, rows, cols } = snapshot;
    const patterns = PATTERN_THEMES.emoji;

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const type = grid[r][c];
        if (type === 0) continue;

        const step = RENDER.TILE_SIZE + RENDER.TILE_GAP;
        const x = RENDER.BORDER_PADDING + c * step;
        const y = RENDER.BORDER_PADDING + r * step;

        // Tile background
        ctx.fillStyle = THEME.TILE_BG;
        roundRect(ctx, x, y, RENDER.TILE_SIZE, RENDER.TILE_SIZE, RENDER.TILE_RADIUS);
        ctx.fill();

        // Tile border
        ctx.strokeStyle = THEME.TILE_BORDER;
        ctx.lineWidth = 1;
        roundRect(ctx, x, y, RENDER.TILE_SIZE, RENDER.TILE_SIZE, RENDER.TILE_RADIUS);
        ctx.stroke();

        // Pattern character
        const pattern = patterns[(type - 1) % patterns.length];
        ctx.fillStyle = THEME.TEXT_PRIMARY;
        ctx.font = RENDER.FONT_SIZE_TILE + 'px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        const center = tileCenter(r, c);
        ctx.fillText(pattern, center.x, center.y);
      }
    }
  }

  /**
   * Draw selection highlight with pulsing animation.
   * @param {{row:number, col:number}} selected
   * @param {number} t - time accumulator
   */
  function drawSelection(selected, t) {
    const step = RENDER.TILE_SIZE + RENDER.TILE_GAP;
    const x = RENDER.BORDER_PADDING + selected.col * step;
    const y = RENDER.BORDER_PADDING + selected.row * step;

    const pulse = 0.5 + 0.5 * Math.sin(t * ANIM.SELECTION_PULSE_SPEED / 1000);
    ctx.strokeStyle = THEME.SELECTED_BORDER;
    ctx.lineWidth = RENDER.SELECTION_BORDER_WIDTH + pulse * 2;
    roundRect(ctx, x - 2, y - 2, RENDER.TILE_SIZE + 4, RENDER.TILE_SIZE + 4, RENDER.TILE_RADIUS + 2);
    ctx.stroke();
  }

  /**
   * Draw hint highlight.
   * @param {object} hint - { posA, posB, path }
   */
  function drawHintHighlight(hint) {
    const positions = [hint.posA, hint.posB];
    const step = RENDER.TILE_SIZE + RENDER.TILE_GAP;

    for (const pos of positions) {
      const x = RENDER.BORDER_PADDING + pos.col * step;
      const y = RENDER.BORDER_PADDING + pos.row * step;
      ctx.fillStyle = 'rgba(106, 180, 255, 0.2)';
      roundRect(ctx, x, y, RENDER.TILE_SIZE, RENDER.TILE_SIZE, RENDER.TILE_RADIUS);
      ctx.fill();
    }
  }

  /**
   * Draw the connection path between matched tiles.
   * @param {{row:number, col:number}[]} path
   */
  function drawPath(path) {
    if (!path || path.length < 2) return;

    // Glow layer
    ctx.strokeStyle = THEME.PATH_GLOW;
    ctx.lineWidth = RENDER.PATH_GLOW_WIDTH;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    const start = tileCenter(path[0].row, path[0].col);
    ctx.moveTo(start.x, start.y);
    for (let i = 1; i < path.length; i++) {
      const p = tileCenter(path[i].row, path[i].col);
      ctx.lineTo(p.x, p.y);
    }
    ctx.stroke();

    // Main line
    ctx.strokeStyle = THEME.PATH_COLOR;
    ctx.lineWidth = RENDER.PATH_LINE_WIDTH;
    ctx.beginPath();
    ctx.moveTo(start.x, start.y);
    for (let i = 1; i < path.length; i++) {
      const p = tileCenter(path[i].row, path[i].col);
      ctx.lineTo(p.x, p.y);
    }
    ctx.stroke();
  }

  /**
   * Draw removing tile animation (scale down + fade out).
   * @param {{row:number, col:number}[]} tiles
   * @param {number} t - time
   */
  function drawRemovingTiles(tiles, t) {
    // The actual animation timing is managed by the game controller
    // Here we just draw a fading version
    const step = RENDER.TILE_SIZE + RENDER.TILE_GAP;
    ctx.globalAlpha = 0.3;
    for (const pos of tiles) {
      const x = RENDER.BORDER_PADDING + pos.col * step;
      const y = RENDER.BORDER_PADDING + pos.row * step;
      ctx.fillStyle = THEME.SELECTED_BORDER;
      roundRect(ctx, x + 4, y + 4, RENDER.TILE_SIZE - 8, RENDER.TILE_SIZE - 8, RENDER.TILE_RADIUS);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  /**
   * Draw particles.
   * @param {object[]} particleList
   */
  function drawParticles(particleList) {
    for (const p of particleList) {
      ctx.globalAlpha = p.alpha;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  /**
   * Draw a centered overlay with title and subtitle.
   * @param {string} title
   * @param {string} sub
   */
  function drawOverlay(title, sub) {
    ctx.fillStyle = THEME.OVERLAY_BG;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = THEME.TEXT_ACCENT;
    ctx.font = 'bold ' + RENDER.FONT_SIZE_OVERLAY_TITLE + 'px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(title, canvas.width / 2, canvas.height / 2 - 30);

    if (sub) {
      ctx.fillStyle = THEME.TEXT_PRIMARY;
      ctx.font = RENDER.FONT_SIZE_OVERLAY_SUB + 'px sans-serif';
      ctx.fillText(sub, canvas.width / 2, canvas.height / 2 + 20);
    }
  }

  /**
   * Draw pause overlay.
   */
  function drawPauseOverlay() {
    ctx.fillStyle = THEME.PAUSED_OVERLAY;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = THEME.TEXT_ACCENT;
    ctx.font = 'bold ' + RENDER.FONT_SIZE_OVERLAY_TITLE + 'px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(UI_TEXT.PAUSED_TITLE, canvas.width / 2, canvas.height / 2 - 20);

    ctx.fillStyle = THEME.TEXT_PRIMARY;
    ctx.font = RENDER.FONT_SIZE_OVERLAY_SUB + 'px sans-serif';
    ctx.fillText(UI_TEXT.PAUSED_SUB, canvas.width / 2, canvas.height / 2 + 20);
  }

  return {
    draw,
    resize,
  };
}
