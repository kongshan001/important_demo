/**
 * Background Rendering Module
 * Draws layered background with parallax scrolling: sky, stars, moon, clouds, cityscape.
 */
import {
  CANVAS_WIDTH, CANVAS_HEIGHT,
  BG_COLOR_TOP, BG_COLOR_BOTTOM,
  STAR_COUNT, STAR_COLOR,
  MOON_COLOR, MOON_X, MOON_Y, MOON_RADIUS,
  CLOUD_COLOR,
  CITYSCAPE_COLOR, CITYSCAPE_PARALLAX_SPEED, CLOUD_PARALLAX_SPEED
} from './config.js';

/** Pre-generated star positions (normalized 0-1) */
const _starPositions = [];
for (let i = 0; i < STAR_COUNT; i++) {
  _starPositions.push({
    x: Math.random(),
    y: Math.random() * 0.6, // stars in upper 60%
    size: 0.5 + Math.random() * 1.5,
    twinkleSpeed: 1 + Math.random() * 3,
    twinkleOffset: Math.random() * Math.PI * 2
  });
}

/**
 * Simple deterministic hash for consistent window patterns.
 * Returns a value between 0 and 1.
 * @param {number} a
 * @param {number} b
 * @returns {number}
 */
function deterministicRandom(a, b) {
  const n = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453;
  return n - Math.floor(n);
}

/** Pre-generated cloud shapes */
const _cloudShapes = [];
for (let i = 0; i < 5; i++) {
  _cloudShapes.push({
    x: Math.random() * CANVAS_WIDTH * 1.5,
    y: 50 + Math.random() * 200,
    width: 60 + Math.random() * 100,
    height: 20 + Math.random() * 30
  });
}

/**
 * Draw the night sky gradient background.
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} width - Canvas width
 * @param {number} height - Canvas height
 */
export function drawSky(ctx, width, height) {
  const gradient = ctx.createLinearGradient(0, 0, 0, height);
  gradient.addColorStop(0, BG_COLOR_TOP);
  gradient.addColorStop(1, BG_COLOR_BOTTOM);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, width, height);
}

/**
 * Draw twinkling stars in the sky.
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} width - Canvas width
 * @param {number} _height - Canvas height (unused but kept for API consistency)
 * @param {number} offset - Scroll offset for subtle movement
 * @param {number} time - Total elapsed time for twinkling animation
 */
export function drawStars(ctx, width, _height, offset, time) {
  for (const star of _starPositions) {
    const x = (star.x * width + offset * 0.05) % width;
    const y = star.y * CANVAS_HEIGHT;
    // Twinkle effect: vary opacity with sine wave
    const twinkle = 0.4 + 0.6 * Math.abs(Math.sin(time * star.twinkleSpeed + star.twinkleOffset));
    ctx.globalAlpha = twinkle;
    ctx.fillStyle = STAR_COLOR;
    ctx.beginPath();
    ctx.arc(x, y, star.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

/**
 * Draw a glowing moon.
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} _width - Canvas width (unused)
 * @param {number} _height - Canvas height (unused)
 */
export function drawMoon(ctx, _width, _height) {
  // Moon glow
  const glowGradient = ctx.createRadialGradient(
    MOON_X, MOON_Y, MOON_RADIUS * 0.5,
    MOON_X, MOON_Y, MOON_RADIUS * 2
  );
  glowGradient.addColorStop(0, 'rgba(255, 255, 220, 0.15)');
  glowGradient.addColorStop(1, 'rgba(255, 255, 220, 0)');
  ctx.fillStyle = glowGradient;
  ctx.beginPath();
  ctx.arc(MOON_X, MOON_Y, MOON_RADIUS * 2, 0, Math.PI * 2);
  ctx.fill();

  // Moon body
  ctx.fillStyle = MOON_COLOR;
  ctx.beginPath();
  ctx.arc(MOON_X, MOON_Y, MOON_RADIUS, 0, Math.PI * 2);
  ctx.fill();

  // Crescent shadow for a crescent moon effect
  ctx.fillStyle = BG_COLOR_TOP;
  ctx.beginPath();
  ctx.arc(MOON_X + 10, MOON_Y - 5, MOON_RADIUS * 0.85, 0, Math.PI * 2);
  ctx.fill();
}

/**
 * Draw cityscape silhouette (slow parallax layer).
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} width - Canvas width
 * @param {number} height - Canvas height
 * @param {number} offset - Scroll offset
 */
export function drawCityscape(ctx, width, height, offset) {
  ctx.fillStyle = CITYSCAPE_COLOR;
  const baseY = height - 120;
  const buildings = [
    { x: 0, w: 40, h: 80 },
    { x: 50, w: 30, h: 110 },
    { x: 90, w: 50, h: 60 },
    { x: 150, w: 35, h: 95 },
    { x: 195, w: 45, h: 130 },
    { x: 250, w: 30, h: 70 },
    { x: 290, w: 55, h: 100 },
    { x: 355, w: 40, h: 85 },
    { x: 400, w: 50, h: 115 },
    { x: 460, w: 35, h: 75 },
    { x: 505, w: 45, h: 105 },
    { x: 560, w: 40, h: 90 },
    { x: 610, w: 55, h: 125 },
    { x: 675, w: 30, h: 65 },
    { x: 715, w: 50, h: 95 },
    { x: 775, w: 40, h: 80 },
    { x: 825, w: 35, h: 110 },
    { x: 870, w: 50, h: 70 },
    { x: 930, w: 45, h: 100 },
    { x: 985, w: 40, h: 85 },
  ];

  const scrollX = (offset * CITYSCAPE_PARALLAX_SPEED) % width;

  for (let bi = 0; bi < buildings.length; bi++) {
    const b = buildings[bi];
    const x = ((b.x - scrollX) % (width + 100) + width + 100) % (width + 100) - 50;
    ctx.fillRect(x, baseY - b.h, b.w, b.h + 120);
    // Window dots (deterministic pattern based on building index and position)
    ctx.fillStyle = 'rgba(255, 220, 100, 0.3)';
    let wi = 0;
    for (let wy = baseY - b.h + 10; wy < baseY - 10; wy += 18) {
      for (let wx = x + 6; wx < x + b.w - 6; wx += 12) {
        if (deterministicRandom(bi, wi) > 0.4) {
          ctx.fillRect(wx, wy, 5, 8);
        }
        wi++;
      }
    }
    ctx.fillStyle = CITYSCAPE_COLOR;
  }
}

/**
 * Draw clouds (medium speed parallax layer).
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} width - Canvas width
 * @param {number} _height - Canvas height (unused)
 * @param {number} offset - Scroll offset
 */
export function drawClouds(ctx, width, _height, offset) {
  ctx.fillStyle = CLOUD_COLOR;
  const scrollX = (offset * CLOUD_PARALLAX_SPEED) % (width * 1.5);

  for (const cloud of _cloudShapes) {
    const x = ((cloud.x - scrollX) % (width * 1.5) + width * 1.5) % (width * 1.5) - 50;
    ctx.beginPath();
    ctx.ellipse(x, cloud.y, cloud.width / 2, cloud.height / 2, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}
