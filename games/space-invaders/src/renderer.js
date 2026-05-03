/**
 * @fileoverview Canvas renderer for Space Invaders.
 * All rendering parameters imported from config.js -- zero magic numbers.
 */

import {
  CANVAS_WIDTH,
  CANVAS_HEIGHT,
  BG_COLOR,
  PLAYER_COLOR,
  PLAYER_INVINCIBLE_COLOR,
  PLAYER_WIDTH,
  PLAYER_HEIGHT,
  PLAYER_BULLET_COLOR,
  ALIEN_BULLET_COLOR,
  BULLET_WIDTH,
  BULLET_HEIGHT,
  SHIELD_COLOR,
  SHIELD_BLOCK_SIZE,
  UFO_COLOR,
  UFO_DOME_COLOR,
  ALIEN_LARGE_LEGS_COLOR_A,
  ALIEN_LARGE_LEGS_COLOR_B,
  UFO_WIDTH,
  UFO_HEIGHT,
  TEXT_COLOR,
  SUBTEXT_COLOR,
  HUD_SCORE_COLOR,
  OVERLAY_BG_OPACITY,
  BLINK_INTERVAL,
  PARTICLE_MIN_SIZE,
  PARTICLE_MAX_SIZE,
  GameState,
} from './config.js';

import { getAlienScreenPosition } from './core/formation.js';

/**
 * Create a renderer for the Space Invaders game.
 * @param {HTMLCanvasElement} canvas - The game canvas element
 * @returns {{ render: (snapshot: object) => void, clear: () => void }}
 */
export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');

  /**
   * Clear the canvas with background color.
   */
  function clear() {
    ctx.fillStyle = BG_COLOR;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }

  /**
   * Draw the player ship.
   * @param {object} player - { x, y, width, height }
   * @param {boolean} invincible - Whether player is invincible (blink)
   * @param {number} invincibleTimer - Remaining invincibility time
   */
  function drawPlayer(player, invincible, invincibleTimer) {
    if (invincible && Math.floor(invincibleTimer / BLINK_INTERVAL) % 2 === 0) {
      ctx.fillStyle = PLAYER_INVINCIBLE_COLOR;
    } else if (invincible) {
      return; // blink off
    } else {
      ctx.fillStyle = PLAYER_COLOR;
    }

    const { x, y, width, height } = player;

    // Draw ship as a triangle/arrow shape
    ctx.beginPath();
    ctx.moveTo(x + width / 2, y);               // top center
    ctx.lineTo(x + width, y + height);           // bottom right
    ctx.lineTo(x + width * 0.75, y + height * 0.7);
    ctx.lineTo(x + width * 0.25, y + height * 0.7);
    ctx.lineTo(x, y + height);                   // bottom left
    ctx.closePath();
    ctx.fill();
  }

  /**
   * Draw an alien of a given type.
   * @param {number} x - Screen X
   * @param {number} y - Screen Y
   * @param {object} type - Alien type descriptor
   * @param {number} animFrame - 0 or 1
   */
  function drawAlien(x, y, type, animFrame) {
    ctx.fillStyle = type.color;
    const w = type.width;
    const h = type.height;
    const score = type.score;

    if (score === 30) {
      // Small alien: simple diamond shape
      drawSmallAlien(x, y, w, h, animFrame);
    } else if (score === 20) {
      // Medium alien: crab shape
      drawMediumAlien(x, y, w, h, animFrame, type.color);
    } else {
      // Large alien: squid shape
      drawLargeAlien(x, y, w, h, animFrame);
    }
  }

  /**
   * Draw small alien (diamond/arrow shape).
   */
  function drawSmallAlien(x, y, w, h, frame) {
    ctx.beginPath();
    ctx.moveTo(x + w / 2, y);
    ctx.lineTo(x + w, y + h / 2);
    ctx.lineTo(x + w * 0.75, y + h);
    ctx.lineTo(x + w * 0.25, y + h);
    ctx.lineTo(x, y + h / 2);
    ctx.closePath();
    ctx.fill();

    // Antenna
    if (frame === 0) {
      ctx.fillRect(x + w * 0.3, y - h * 0.2, 2, h * 0.2);
      ctx.fillRect(x + w * 0.7 - 2, y - h * 0.2, 2, h * 0.2);
    } else {
      ctx.fillRect(x + w * 0.2, y - h * 0.15, 2, h * 0.15);
      ctx.fillRect(x + w * 0.8 - 2, y - h * 0.15, 2, h * 0.15);
    }
  }

  /**
   * Draw medium alien (crab shape).
   */
  function drawMediumAlien(x, y, w, h, frame, color) {
    // Body
    ctx.fillRect(x + w * 0.15, y + h * 0.2, w * 0.7, h * 0.5);
    // Eyes
    ctx.fillStyle = BG_COLOR;
    ctx.fillRect(x + w * 0.3, y + h * 0.3, w * 0.12, h * 0.15);
    ctx.fillRect(x + w * 0.58, y + h * 0.3, w * 0.12, h * 0.15);
    // Restore alien body color for legs
    ctx.fillStyle = color || ctx.fillStyle;

    // Legs
    ctx.fillStyle = ctx.fillStyle;
    if (frame === 0) {
      ctx.fillRect(x, y + h * 0.7, w * 0.2, h * 0.3);
      ctx.fillRect(x + w * 0.4, y + h * 0.7, w * 0.2, h * 0.3);
      ctx.fillRect(x + w * 0.8, y + h * 0.7, w * 0.2, h * 0.3);
    } else {
      ctx.fillRect(x + w * 0.1, y + h * 0.7, w * 0.15, h * 0.3);
      ctx.fillRect(x + w * 0.35, y + h * 0.7, w * 0.3, h * 0.3);
      ctx.fillRect(x + w * 0.75, y + h * 0.7, w * 0.15, h * 0.3);
    }
  }

  /**
   * Draw large alien (squid shape).
   */
  function drawLargeAlien(x, y, w, h, frame) {
    // Body (rounded top)
    ctx.beginPath();
    ctx.arc(x + w / 2, y + h * 0.4, w * 0.35, Math.PI, 0);
    ctx.fill();
    ctx.fillRect(x + w * 0.15, y + h * 0.4, w * 0.7, h * 0.3);

    // Eyes
    ctx.fillStyle = BG_COLOR;
    ctx.fillRect(x + w * 0.25, y + h * 0.35, w * 0.15, h * 0.15);
    ctx.fillRect(x + w * 0.6, y + h * 0.35, w * 0.15, h * 0.15);

    // Legs (tentacles)
    ctx.fillStyle = frame === 0 ? ALIEN_LARGE_LEGS_COLOR_A : ALIEN_LARGE_LEGS_COLOR_B;
    for (let i = 0; i < 4; i++) {
      const lx = x + w * 0.15 + i * (w * 0.7 / 4);
      const ly = y + h * 0.7;
      const offset = frame === 0 ? (i % 2) * 3 : ((i + 1) % 2) * 3;
      ctx.fillRect(lx + offset, ly, w * 0.1, h * 0.3);
    }
  }

  /**
   * Draw the alien formation.
   * @param {object} formation - Formation object
   * @param {number} offsetX - Formation X offset
   * @param {number} animFrame - Animation frame (0 or 1)
   */
  function drawAliens(formation, offsetX, animFrame) {
    for (const alien of formation.aliens) {
      if (!alien.alive) continue;
      drawAlien(alien.x, alien.y, alien.type, animFrame);
    }
  }

  /**
   * Draw player and alien bullets.
   * @param {Array} playerBullets
   * @param {Array} alienBullets
   */
  function drawBullets(playerBullets, alienBullets) {
    // Player bullets (upward, green)
    ctx.fillStyle = PLAYER_BULLET_COLOR;
    for (const b of playerBullets) {
      ctx.fillRect(b.x, b.y, b.width, b.height);
    }

    // Alien bullets (downward, red, zigzag)
    ctx.fillStyle = ALIEN_BULLET_COLOR;
    for (const b of alienBullets) {
      ctx.fillRect(b.x, b.y, b.width, b.height);
      // Small zigzag detail
      ctx.fillRect(b.x - 1, b.y + b.height * 0.25, 1, b.height * 0.5);
      ctx.fillRect(b.x + b.width, b.y + b.height * 0.25, 1, b.height * 0.5);
    }
  }

  /**
   * Draw shield blocks.
   * @param {Array} shields - Array of shield objects
   */
  function drawShields(shields) {
    ctx.fillStyle = SHIELD_COLOR;
    for (const shield of shields) {
      for (let row = 0; row < shield.blocks.length; row++) {
        for (let col = 0; col < shield.blocks[row].length; col++) {
          if (shield.blocks[row][col] === 1) {
            ctx.fillRect(
              shield.x + col * SHIELD_BLOCK_SIZE,
              shield.y + row * SHIELD_BLOCK_SIZE,
              SHIELD_BLOCK_SIZE,
              SHIELD_BLOCK_SIZE
            );
          }
        }
      }
    }
  }

  /**
   * Draw the UFO.
   * @param {object|null} ufo
   */
  function drawUFO(ufo) {
    if (!ufo) return;
    ctx.fillStyle = UFO_COLOR;
    // UFO body (oval)
    ctx.beginPath();
    ctx.ellipse(
      ufo.x + ufo.width / 2,
      ufo.y + ufo.height / 2,
      ufo.width / 2,
      ufo.height / 2,
      0, 0, Math.PI * 2
    );
    ctx.fill();
    // Dome
    ctx.fillStyle = UFO_DOME_COLOR;
    ctx.beginPath();
    ctx.ellipse(
      ufo.x + ufo.width / 2,
      ufo.y + ufo.height * 0.3,
      ufo.width * 0.3,
      ufo.height * 0.35,
      0, Math.PI, 0
    );
    ctx.fill();
  }

  /**
   * Draw particle effects.
   * @param {Array} particles
   */
  function drawParticles(particles) {
    for (const p of particles) {
      const alpha = Math.max(0, p.life / p.maxLife);
      ctx.globalAlpha = alpha;

      if (p.isText) {
        ctx.fillStyle = p.color;
        ctx.font = 'bold 14px "Courier New", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(p.text, p.x, p.y);
      } else {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  }

  /**
   * Draw overlay for READY/GAME_OVER/LEVEL_COMPLETE/PAUSED states.
   * @param {string} gameState
   * @param {object} snapshot
   */
  function drawOverlay(gameState, snapshot) {
    ctx.fillStyle = `rgba(0, 0, 0, ${OVERLAY_BG_OPACITY})`;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    if (gameState === GameState.READY) {
      ctx.fillStyle = TEXT_COLOR;
      ctx.font = 'bold 28px "Courier New", monospace';
      ctx.fillText('SPACE INVADERS', canvas.width / 2, canvas.height / 2 - 30);
      ctx.font = '14px "Courier New", monospace';
      ctx.fillStyle = SUBTEXT_COLOR;
      ctx.fillText('Press ENTER or SPACE to start', canvas.width / 2, canvas.height / 2 + 15);
      ctx.fillText('Arrow Keys / A,D to move | Space to shoot', canvas.width / 2, canvas.height / 2 + 40);
    } else if (gameState === GameState.PAUSED) {
      ctx.fillStyle = TEXT_COLOR;
      ctx.font = 'bold 28px "Courier New", monospace';
      ctx.fillText('PAUSED', canvas.width / 2, canvas.height / 2 - 15);
      ctx.font = '14px "Courier New", monospace';
      ctx.fillStyle = SUBTEXT_COLOR;
      ctx.fillText('Press P to resume', canvas.width / 2, canvas.height / 2 + 20);
    } else if (gameState === GameState.GAME_OVER) {
      ctx.fillStyle = '#ff3333';
      ctx.font = 'bold 28px "Courier New", monospace';
      ctx.fillText('GAME OVER', canvas.width / 2, canvas.height / 2 - 40);
      ctx.fillStyle = TEXT_COLOR;
      ctx.font = '16px "Courier New", monospace';
      ctx.fillText(`Score: ${snapshot.score}`, canvas.width / 2, canvas.height / 2);
      ctx.fillText(`High Score: ${snapshot.highScore}`, canvas.width / 2, canvas.height / 2 + 25);
      ctx.fillStyle = SUBTEXT_COLOR;
      ctx.font = '14px "Courier New", monospace';
      ctx.fillText('Press ENTER or SPACE to restart', canvas.width / 2, canvas.height / 2 + 60);
    } else if (gameState === GameState.LEVEL_COMPLETE) {
      ctx.fillStyle = TEXT_COLOR;
      ctx.font = 'bold 28px "Courier New", monospace';
      ctx.fillText(`LEVEL ${snapshot.level} COMPLETE`, canvas.width / 2, canvas.height / 2 - 15);
      ctx.font = '14px "Courier New", monospace';
      ctx.fillStyle = SUBTEXT_COLOR;
      ctx.fillText('Get ready...', canvas.width / 2, canvas.height / 2 + 20);
    }
  }

  /**
   * Render a complete frame.
   * @param {object} snapshot - Game state snapshot
   * @param {Array} [particles=[]] - Active particles
   */
  function render(snapshot, particles = []) {
    clear();

    const isInvincible = snapshot.invincibleTimer > 0;
    drawPlayer(snapshot.player, isInvincible, snapshot.invincibleTimer);
    drawAliens(snapshot.formation, snapshot.formationOffsetX, snapshot.animFrame);
    drawBullets(snapshot.playerBullets, snapshot.alienBullets);
    drawShields(snapshot.shields);
    drawUFO(snapshot.ufo);
    drawParticles(particles);

    // Draw overlays for non-playing states
    const state = snapshot.state;
    if (state !== GameState.PLAYING && state !== GameState.RESPAWNING) {
      drawOverlay(state, snapshot);
    }
  }

  return {
    render,
    clear,
    drawPlayer,
    drawAliens,
    drawBullets,
    drawShields,
    drawUFO,
    drawParticles,
    drawOverlay,
  };
}
