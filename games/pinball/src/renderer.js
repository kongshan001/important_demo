/**
 * @fileoverview Canvas renderer.
 * Receives snapshot data and renders the pinball table with neon theme.
 */

import {
  CANVAS_WIDTH, CANVAS_HEIGHT,
  BG_COLOR, BALL_COLOR, BALL_GLOW_COLOR,
  WALL_COLOR, PLUNGER_COLOR, PLUNGER_CHARGE_COLOR,
  BUMPER_COLOR, SLINGSHOT_COLOR,
  NEON_GLOW_INTENSITY, NEON_GLOW_LARGE,
  TEXT_COLOR, SUBTEXT_COLOR,
  OVERLAY_BG_OPACITY, BLINK_INTERVAL,
  SCORE_FLOAT_COLOR, COMBO_TEXT_COLOR, PARTICLE_SPARK_COLOR,
  GameState,
  RENDERER,
} from './config.js';

/**
 * Create a renderer.
 * @param {HTMLCanvasElement} canvas
 * @returns {{ render: (snapshot: object) => void }}
 */
export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');

  /**
   * Render a full game frame from a snapshot.
   * @param {object} snapshot
   */
  function render(snapshot) {
    ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    // Background
    drawBackground();

    // Game elements (only when playing or in related states)
    if (snapshot.state !== GameState.READY) {
      drawWalls(snapshot.walls);
      drawSlingshots(snapshot.slingshots);
      drawBumpers(snapshot.bumpers);
      drawFlippers(snapshot);
      drawBalls(snapshot);
      drawPlunger(snapshot.plunger);
      drawParticles(snapshot.particles);
    }

    // Overlays
    drawOverlay(snapshot);
  }

  /**
   * Draw dark background.
   */
  function drawBackground() {
    ctx.fillStyle = BG_COLOR;
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    // Subtle grid lines for depth
    ctx.strokeStyle = RENDERER.GRID_COLOR;
    ctx.lineWidth = RENDERER.GRID_LINE_WIDTH;
    for (let x = 0; x < CANVAS_WIDTH; x += RENDERER.GRID_SPACING) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, CANVAS_HEIGHT);
      ctx.stroke();
    }
    for (let y = 0; y < CANVAS_HEIGHT; y += RENDERER.GRID_SPACING) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(CANVAS_WIDTH, y);
      ctx.stroke();
    }
  }

  /**
   * Draw walls.
   * @param {Array} walls
   */
  function drawWalls(walls) {
    if (!walls) return;
    for (const wall of walls) {
      ctx.save();
      ctx.shadowColor = WALL_COLOR;
      ctx.shadowBlur = NEON_GLOW_INTENSITY;
      ctx.fillStyle = wall.color || WALL_COLOR;
      ctx.fillRect(wall.x, wall.y, wall.width, wall.height);
      ctx.restore();
    }
  }

  /**
   * Draw bumpers with glow.
   * @param {Array} bumpers
   */
  function drawBumpers(bumpers) {
    if (!bumpers) return;
    for (const bumper of bumpers) {
      ctx.save();
      const isFlashing = bumper.flashTimer > 0;
      const color = isFlashing ? bumper.hitColor : bumper.color;
      const glow = isFlashing ? NEON_GLOW_LARGE : NEON_GLOW_INTENSITY;

      ctx.shadowColor = color;
      ctx.shadowBlur = glow;
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(bumper.x, bumper.y, bumper.radius, 0, Math.PI * 2);
      ctx.fill();

      // Inner highlight
      ctx.shadowBlur = 0;
      ctx.fillStyle = isFlashing ? RENDERER.BUMPER_FLASH_HIGHLIGHT : RENDERER.BUMPER_NORMAL_HIGHLIGHT;
      ctx.beginPath();
      ctx.arc(
        bumper.x - bumper.radius * RENDERER.BUMPER_HIGHLIGHT_OFFSET_RATIO,
        bumper.y - bumper.radius * RENDERER.BUMPER_HIGHLIGHT_OFFSET_RATIO,
        bumper.radius * RENDERER.BUMPER_HIGHLIGHT_RADIUS_RATIO,
        0, Math.PI * 2
      );
      ctx.fill();

      ctx.restore();
    }
  }

  /**
   * Draw slingshots as triangles.
   * @param {Array} slingshots
   */
  function drawSlingshots(slingshots) {
    if (!slingshots) return;
    for (const sling of slingshots) {
      ctx.save();
      const isFlashing = sling.flashTimer > 0;
      const color = isFlashing ? sling.hitColor : sling.color;

      ctx.shadowColor = color;
      ctx.shadowBlur = NEON_GLOW_INTENSITY;
      ctx.fillStyle = color;
      ctx.globalAlpha = RENDERER.SLINGSHOT_FILL_ALPHA;
      ctx.beginPath();
      ctx.moveTo(sling.vertices[0].x, sling.vertices[0].y);
      ctx.lineTo(sling.vertices[1].x, sling.vertices[1].y);
      ctx.lineTo(sling.vertices[2].x, sling.vertices[2].y);
      ctx.closePath();
      ctx.fill();

      ctx.globalAlpha = 1;
      ctx.strokeStyle = color;
      ctx.lineWidth = RENDERER.SLINGSHOT_STROKE_WIDTH;
      ctx.stroke();
      ctx.restore();
    }
  }

  /**
   * Draw flippers.
   * @param {object} snapshot
   */
  function drawFlippers(snapshot) {
    drawFlipper(snapshot.leftFlipper);
    drawFlipper(snapshot.rightFlipper);
  }

  /**
   * Draw a single flipper as a rotated rounded rectangle.
   * @param {object} flipperSnap
   */
  function drawFlipper(flipperSnap) {
    if (!flipperSnap) return;
    ctx.save();

    const { pivotX, pivotY, angle, length, width, color } = flipperSnap;

    ctx.translate(pivotX, pivotY);
    ctx.rotate(angle);

    ctx.shadowColor = color;
    ctx.shadowBlur = NEON_GLOW_INTENSITY;
    ctx.fillStyle = color;

    // Draw rounded rectangle
    const r = width / 2;
    ctx.beginPath();
    ctx.moveTo(0, -r);
    ctx.lineTo(length - r, -r);
    ctx.arc(length - r, 0, r, -Math.PI / 2, Math.PI / 2);
    ctx.lineTo(0, r);
    ctx.arc(0, 0, r, Math.PI / 2, -Math.PI / 2);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
  }

  /**
   * Draw balls with trails and glow.
   * @param {object} snapshot
   */
  function drawBalls(snapshot) {
    const allBalls = [...(snapshot.balls || [])];
    if (snapshot.waitingBall && snapshot.waitingBall.active) {
      allBalls.push(snapshot.waitingBall);
    }

    for (const ball of allBalls) {
      if (!ball.active) continue;

      // Trail
      if (ball.trail && ball.trail.length > 1) {
        for (let i = 0; i < ball.trail.length; i++) {
          const alpha = (i / ball.trail.length) * RENDERER.BALL_TRAIL_MAX_ALPHA;
          const size = ball.radius * (i / ball.trail.length);
          ctx.fillStyle = `rgba(${RENDERER.BALL_TRAIL_COLOR_R}, ${RENDERER.BALL_TRAIL_COLOR_G}, ${RENDERER.BALL_TRAIL_COLOR_B}, ${alpha})`;
          ctx.beginPath();
          ctx.arc(ball.trail[i].x, ball.trail[i].y, size, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Ball glow
      ctx.save();
      ctx.shadowColor = ball.glowColor || BALL_GLOW_COLOR;
      ctx.shadowBlur = NEON_GLOW_INTENSITY;

      // Ball body
      ctx.fillStyle = ball.color || BALL_COLOR;
      ctx.beginPath();
      ctx.arc(ball.x, ball.y, ball.radius, 0, Math.PI * 2);
      ctx.fill();

      // Highlight
      ctx.shadowBlur = 0;
      ctx.fillStyle = RENDERER.BALL_HIGHLIGHT_COLOR;
      ctx.beginPath();
      ctx.arc(
        ball.x - ball.radius * RENDERER.BALL_HIGHLIGHT_OFFSET_RATIO,
        ball.y - ball.radius * RENDERER.BALL_HIGHLIGHT_OFFSET_RATIO,
        ball.radius * RENDERER.BALL_HIGHLIGHT_RADIUS_RATIO,
        0, Math.PI * 2
      );
      ctx.fill();

      ctx.restore();
    }
  }

  /**
   * Draw plunger lane and charge indicator.
   * @param {object} plungerSnap
   */
  function drawPlunger(plungerSnap) {
    if (!plungerSnap) return;
    ctx.save();

    const { centerX, laneX, laneWidth, charging, chargeRatio, ballStartY, color, chargeColor } = plungerSnap;

    // Plunger lane background
    ctx.fillStyle = RENDERER.PLUNGER_LANE_BG_COLOR;
    ctx.fillRect(laneX, 0, laneWidth, CANVAS_HEIGHT);

    // Plunger visual
    const plungerY = ballStartY + RENDERER.PLUNGER_Y_OFFSET;
    const plungerHeight = RENDERER.PLUNGER_BASE_HEIGHT + chargeRatio * RENDERER.PLUNGER_CHARGE_HEIGHT;
    ctx.shadowColor = charging ? chargeColor : color;
    ctx.shadowBlur = charging ? NEON_GLOW_LARGE : NEON_GLOW_INTENSITY;
    ctx.fillStyle = charging ? chargeColor : color;
    ctx.fillRect(centerX - RENDERER.PLUNGER_HALF_WIDTH, plungerY - plungerHeight / 2, RENDERER.PLUNGER_HALF_WIDTH * 2, plungerHeight);

    // Charge bar
    if (charging) {
      const barHeight = RENDERER.CHARGE_BAR_HEIGHT;
      const barWidth = RENDERER.CHARGE_BAR_WIDTH;
      const barX = centerX + RENDERER.CHARGE_BAR_X_OFFSET;
      const barY = plungerY - barHeight / 2;
      ctx.fillStyle = RENDERER.CHARGE_BAR_BG_COLOR;
      ctx.fillRect(barX, barY, barWidth, barHeight);
      ctx.fillStyle = chargeColor;
      ctx.fillRect(barX, barY + barHeight * (1 - chargeRatio), barWidth, barHeight * chargeRatio);
    }

    ctx.restore();
  }

  /**
   * Draw particles (sparks and floats).
   * @param {Array} particles
   */
  function drawParticles(particles) {
    if (!particles) return;
    for (const p of particles) {
      if (!p.active) continue;
      const alpha = Math.max(0, p.life / p.maxLife);

      if (p.type === 'spark') {
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = p.color || PARTICLE_SPARK_COLOR;
        ctx.shadowColor = p.color || PARTICLE_SPARK_COLOR;
        ctx.shadowBlur = RENDERER.SPARK_GLOW_BLUR;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * alpha, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      } else if (p.type === 'float' || p.type === 'combo') {
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.font = p.type === 'combo' ? RENDERER.FONT_COMBO : RENDERER.FONT_FLOAT;
        ctx.fillStyle = p.color || SCORE_FLOAT_COLOR;
        ctx.shadowColor = p.color;
        ctx.shadowBlur = RENDERER.FLOAT_GLOW_BLUR;
        ctx.textAlign = 'center';
        ctx.fillText(p.text, p.x, p.y);
        ctx.restore();
      }
    }
  }

  /**
   * Draw state overlays (READY, PAUSED, GAME_OVER, LEVEL_COMPLETE).
   * @param {object} snapshot
   */
  function drawOverlay(snapshot) {
    const state = snapshot.state;

    if (state === GameState.READY) {
      drawCenterOverlay('PINBALL', 'Press ENTER to start', 'A/D or Arrows: Flippers | Space/Down: Plunger | P: Pause');
    } else if (state === GameState.PAUSED) {
      drawCenterOverlay('PAUSED', 'Press P to resume');
    } else if (state === GameState.GAME_OVER) {
      drawCenterOverlay('GAME OVER', `Score: ${snapshot.score}`, 'Press ENTER to restart');
    } else if (state === GameState.LEVEL_COMPLETE) {
      drawCenterOverlay(`LEVEL ${snapshot.currentLevel} COMPLETE!`, `Score: ${snapshot.score}`);
    }

    // HUD during play
    if (state === GameState.PLAYING || state === GameState.LEVEL_COMPLETE || state === GameState.PAUSED) {
      drawHUD(snapshot);
    }
  }

  /**
   * Draw centered overlay text.
   * @param {string} title
   * @param {string} [subtitle]
   * @param {string} [hint]
   */
  function drawCenterOverlay(title, subtitle, hint) {
    ctx.save();

    // Dark overlay
    ctx.fillStyle = `rgba(${RENDERER.OVERLAY_BG_COLOR_R}, ${RENDERER.OVERLAY_BG_COLOR_G}, ${RENDERER.OVERLAY_BG_COLOR_B}, ${OVERLAY_BG_OPACITY})`;
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    const centerY = CANVAS_HEIGHT / 2;

    // Title
    ctx.font = RENDERER.FONT_TITLE;
    ctx.fillStyle = TEXT_COLOR;
    ctx.shadowColor = TEXT_COLOR;
    ctx.shadowBlur = RENDERER.OVERLAY_TITLE_GLOW;
    ctx.textAlign = 'center';
    ctx.fillText(title, CANVAS_WIDTH / 2, centerY + RENDERER.OVERLAY_CENTER_Y_OFFSET_TITLE);

    // Subtitle
    if (subtitle) {
      ctx.font = RENDERER.FONT_SUBTITLE;
      ctx.fillStyle = SUBTEXT_COLOR;
      ctx.shadowBlur = RENDERER.OVERLAY_SUBTITLE_GLOW;
      ctx.fillText(subtitle, CANVAS_WIDTH / 2, centerY + RENDERER.OVERLAY_CENTER_Y_OFFSET_SUBTITLE);
    }

    // Hint
    if (hint) {
      ctx.font = RENDERER.FONT_HINT;
      ctx.fillStyle = SUBTEXT_COLOR;
      ctx.shadowBlur = RENDERER.OVERLAY_HINT_GLOW;
      ctx.fillText(hint, CANVAS_WIDTH / 2, centerY + RENDERER.OVERLAY_CENTER_Y_OFFSET_HINT);
    }

    ctx.restore();
  }

  /**
   * Draw HUD elements on canvas during gameplay.
   * @param {object} snapshot
   */
  function drawHUD(snapshot) {
    ctx.save();

    // Combo indicator
    if (snapshot.comboActive) {
      const blink = Math.floor(Date.now() / BLINK_INTERVAL) % 2;
      if (blink) {
        ctx.font = RENDERER.FONT_HUD_COMBO;
        ctx.fillStyle = COMBO_TEXT_COLOR;
        ctx.shadowColor = COMBO_TEXT_COLOR;
        ctx.shadowBlur = RENDERER.HUD_COMBO_GLOW;
        ctx.textAlign = 'center';
        ctx.fillText(`COMBO x${snapshot.comboMultiplier}`, CANVAS_WIDTH / 2, 30);
      }
    }

    ctx.restore();
  }

  return { render };
}
