/**
 * Renderer Module
 * Handles all Canvas drawing: bird, pipes, ground, background, particles, UI.
 * Rendering logic is strictly separated from game logic.
 */
import {
  CANVAS_WIDTH, CANVAS_HEIGHT, GROUND_HEIGHT,
  BIRD_COLOR, BIRD_OUTLINE_COLOR, BIRD_EYE_COLOR, BIRD_PUPIL_COLOR, BIRD_BEAK_COLOR,
  PIPE_COLOR_TOP, PIPE_COLOR_BOTTOM, PIPE_OUTLINE_COLOR,
  PIPE_CAP_HEIGHT, PIPE_CAP_OVERHANG,
  GROUND_COLOR, GROUND_STRIPE_COLOR, GROUND_TOP_COLOR,
  SCORE_FONT, SCORE_COLOR, SCORE_SHADOW_COLOR,
  HINT_FONT, HINT_COLOR,
  GAME_OVER_FONT, GAME_OVER_COLOR,
  GAME_OVER_SCORE_FONT, GAME_OVER_SCORE_COLOR,
  RESTART_HINT_FONT, RESTART_HINT_COLOR,
  STATE_WAITING, STATE_PLAYING, STATE_GAME_OVER
} from './config.js';
import { drawSky, drawStars, drawMoon, drawClouds, drawCityscape } from './background.js';

/**
 * Render the complete game scene in correct layer order.
 * @param {CanvasRenderingContext2D} ctx
 * @param {object} scene - Scene data containing all renderable objects
 */
export function renderScene(ctx, scene) {
  ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

  // Layer 1: Background (sky, stars, moon, clouds, cityscape)
  drawSky(ctx, CANVAS_WIDTH, CANVAS_HEIGHT);
  drawStars(ctx, CANVAS_WIDTH, CANVAS_HEIGHT, scene.scrollOffset, scene.time);
  drawMoon(ctx, CANVAS_WIDTH, CANVAS_HEIGHT);
  drawClouds(ctx, CANVAS_WIDTH, CANVAS_HEIGHT, scene.scrollOffset);
  drawCityscape(ctx, CANVAS_WIDTH, CANVAS_HEIGHT, scene.scrollOffset);

  // Layer 2: Pipes
  if (scene.pipes) {
    for (const pipe of scene.pipes) {
      drawPipe(ctx, pipe);
    }
  }

  // Layer 3: Ground
  if (scene.ground) {
    drawGround(ctx, scene.ground);
  }

  // Layer 4: Bird
  if (scene.bird) {
    drawBird(ctx, scene.bird);
  }

  // Layer 5: Particles
  if (scene.particleSystem) {
    scene.particleSystem.render(ctx);
  }

  // Layer 6: UI overlays
  drawUI(ctx, scene);
}

/**
 * Draw the bird with rotation and body details.
 * @param {CanvasRenderingContext2D} ctx
 * @param {{ x: number, y: number, width: number, height: number, rotation: number }} bird
 */
export function drawBird(ctx, bird) {
  ctx.save();
  ctx.translate(bird.x + bird.width / 2, bird.y + bird.height / 2);
  ctx.rotate(bird.rotation);

  // Body
  ctx.fillStyle = BIRD_COLOR;
  ctx.strokeStyle = BIRD_OUTLINE_COLOR;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(0, 0, bird.width / 2, bird.height / 2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Eye
  ctx.fillStyle = BIRD_EYE_COLOR;
  ctx.beginPath();
  ctx.arc(bird.width / 4, -bird.height / 6, 4, 0, Math.PI * 2);
  ctx.fill();
  // Pupil
  ctx.fillStyle = BIRD_PUPIL_COLOR;
  ctx.beginPath();
  ctx.arc(bird.width / 4 + 1, -bird.height / 6, 2, 0, Math.PI * 2);
  ctx.fill();

  // Beak
  ctx.fillStyle = BIRD_BEAK_COLOR;
  ctx.beginPath();
  ctx.moveTo(bird.width / 2 - 2, -2);
  ctx.lineTo(bird.width / 2 + 8, 2);
  ctx.lineTo(bird.width / 2 - 2, 5);
  ctx.closePath();
  ctx.fill();

  // Wing
  ctx.fillStyle = BIRD_OUTLINE_COLOR;
  ctx.beginPath();
  ctx.ellipse(-4, 3, 8, 5, -0.3, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

/**
 * Draw a pipe pair with gradient and cap decorations.
 * @param {CanvasRenderingContext2D} ctx
 * @param {import('./core/pipe.js').Pipe} pipe
 */
export function drawPipe(ctx, pipe) {
  const topBox = pipe.getTopPipeBox();
  const bottomBox = pipe.getBottomPipeBox();

  // Top pipe body
  const topGradient = ctx.createLinearGradient(topBox.x, 0, topBox.x + topBox.width, 0);
  topGradient.addColorStop(0, PIPE_COLOR_TOP);
  topGradient.addColorStop(0.5, PIPE_COLOR_BOTTOM);
  topGradient.addColorStop(1, PIPE_COLOR_TOP);
  ctx.fillStyle = topGradient;
  ctx.fillRect(topBox.x, topBox.y, topBox.width, topBox.height);

  // Top pipe cap
  ctx.fillStyle = PIPE_OUTLINE_COLOR;
  ctx.fillRect(
    topBox.x - PIPE_CAP_OVERHANG,
    topBox.height - PIPE_CAP_HEIGHT,
    topBox.width + PIPE_CAP_OVERHANG * 2,
    PIPE_CAP_HEIGHT
  );
  // Cap highlight
  ctx.fillStyle = PIPE_COLOR_TOP;
  ctx.fillRect(
    topBox.x - PIPE_CAP_OVERHANG + 2,
    topBox.height - PIPE_CAP_HEIGHT + 2,
    topBox.width + PIPE_CAP_OVERHANG * 2 - 4,
    PIPE_CAP_HEIGHT - 4
  );

  // Bottom pipe body
  const bottomGradient = ctx.createLinearGradient(bottomBox.x, 0, bottomBox.x + bottomBox.width, 0);
  bottomGradient.addColorStop(0, PIPE_COLOR_TOP);
  bottomGradient.addColorStop(0.5, PIPE_COLOR_BOTTOM);
  bottomGradient.addColorStop(1, PIPE_COLOR_TOP);
  ctx.fillStyle = bottomGradient;
  ctx.fillRect(bottomBox.x, bottomBox.y, bottomBox.width, bottomBox.height);

  // Bottom pipe cap
  ctx.fillStyle = PIPE_OUTLINE_COLOR;
  ctx.fillRect(
    bottomBox.x - PIPE_CAP_OVERHANG,
    bottomBox.y,
    bottomBox.width + PIPE_CAP_OVERHANG * 2,
    PIPE_CAP_HEIGHT
  );
  // Cap highlight
  ctx.fillStyle = PIPE_COLOR_TOP;
  ctx.fillRect(
    bottomBox.x - PIPE_CAP_OVERHANG + 2,
    bottomBox.y + 2,
    bottomBox.width + PIPE_CAP_OVERHANG * 2 - 4,
    PIPE_CAP_HEIGHT - 4
  );
}

/**
 * Draw the scrolling ground.
 * @param {CanvasRenderingContext2D} ctx
 * @param {{ y: number, height: number, scrollOffset: number }} ground
 */
export function drawGround(ctx, ground) {
  // Grass top strip
  ctx.fillStyle = GROUND_TOP_COLOR;
  ctx.fillRect(0, ground.y, CANVAS_WIDTH, 6);

  // Ground body
  ctx.fillStyle = GROUND_COLOR;
  ctx.fillRect(0, ground.y + 6, CANVAS_WIDTH, ground.height - 6);

  // Scrolling stripe pattern
  ctx.fillStyle = GROUND_STRIPE_COLOR;
  const stripeWidth = 24;
  const offset = ground.scrollOffset % stripeWidth;
  for (let x = -offset; x < CANVAS_WIDTH + stripeWidth; x += stripeWidth) {
    ctx.fillRect(x, ground.y + 12, stripeWidth / 2, 4);
    ctx.fillRect(x + stripeWidth / 4, ground.y + 24, stripeWidth / 2, 4);
  }
}

/**
 * Draw UI elements based on game state.
 * @param {CanvasRenderingContext2D} ctx
 * @param {object} scene
 */
export function drawUI(ctx, scene) {
  const state = scene.state;

  if (state === STATE_PLAYING || state === STATE_GAME_OVER) {
    drawScore(ctx, scene.score);
  }

  if (state === STATE_WAITING) {
    drawStartHint(ctx);
  }

  if (state === STATE_GAME_OVER) {
    drawGameOver(ctx, scene.score, scene.highScore);
  }
}

/**
 * Draw the current score at the top center.
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} score
 */
export function drawScore(ctx, score) {
  const text = String(score);
  ctx.font = SCORE_FONT;
  ctx.textAlign = 'center';
  // Shadow
  ctx.fillStyle = SCORE_SHADOW_COLOR;
  ctx.fillText(text, CANVAS_WIDTH / 2 + 2, 62);
  // Text
  ctx.fillStyle = SCORE_COLOR;
  ctx.fillText(text, CANVAS_WIDTH / 2, 60);
}

/**
 * Draw "Click or press Space to start" hint.
 * @param {CanvasRenderingContext2D} ctx
 */
export function drawStartHint(ctx) {
  ctx.font = HINT_FONT;
  ctx.textAlign = 'center';
  ctx.fillStyle = HINT_COLOR;
  ctx.fillText('Click or Press Space', CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 + 80);
}

/**
 * Draw game over overlay with score and high score.
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} score
 * @param {number} highScore
 */
export function drawGameOver(ctx, score, highScore) {
  // Semi-transparent overlay
  ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

  // Game Over text
  ctx.font = GAME_OVER_FONT;
  ctx.textAlign = 'center';
  ctx.fillStyle = GAME_OVER_COLOR;
  ctx.fillText('GAME OVER', CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 - 40);

  // Score
  ctx.font = GAME_OVER_SCORE_FONT;
  ctx.fillStyle = GAME_OVER_SCORE_COLOR;
  ctx.fillText('Score: ' + score, CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 + 10);

  // High score
  ctx.fillText('Best: ' + highScore, CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 + 45);

  // Restart hint
  ctx.font = RESTART_HINT_FONT;
  ctx.fillStyle = RESTART_HINT_COLOR;
  ctx.fillText('Click to Restart', CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 + 90);
}
