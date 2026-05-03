/**
 * collision.js - Pure collision detection functions
 *
 * Every export is a pure function with no side-effects, making
 * them straightforward to unit-test.
 */

import { CANVAS_WIDTH, CANVAS_HEIGHT, BALL_RADIUS } from '../config.js';

// ── AABB helpers ────────────────────────────────────────

/**
 * Test axis-aligned bounding-box overlap between two rectangles.
 */
export function aabbOverlap(a, b) {
  return (
    a.x < b.x + b.width &&
    a.x + a.width > b.x &&
    a.y < b.y + b.height &&
    a.y + a.height > b.y
  );
}

/**
 * Circle-vs-axis-aligned-rectangle overlap test.
 * The rect is defined by {x, y, width, height} (top-left origin).
 * The circle is defined by {cx, cy, radius}.
 */
export function circleRectOverlap(cx, cy, radius, rx, ry, rw, rh) {
  const nearestX = clamp(cx, rx, rx + rw);
  const nearestY = clamp(cy, ry, ry + rh);
  const dx = cx - nearestX;
  const dy = cy - nearestY;
  return (dx * dx + dy * dy) <= (radius * radius);
}

// ── Ball vs boundaries ──────────────────────────────────

/**
 * Reflect ball velocity against canvas walls.
 * Returns an object {left, right, top, bottom} indicating which wall was hit.
 */
export function reflectBallWalls(ball) {
  const hit = { left: false, right: false, top: false, bottom: false };
  const r = ball.radius;

  // Left wall
  if (ball.x - r <= 0) {
    ball.x = r;
    ball.vx = Math.abs(ball.vx);
    hit.left = true;
  }
  // Right wall
  if (ball.x + r >= CANVAS_WIDTH) {
    ball.x = CANVAS_WIDTH - r;
    ball.vx = -Math.abs(ball.vx);
    hit.right = true;
  }
  // Top wall
  if (ball.y - r <= 0) {
    ball.y = r;
    ball.vy = Math.abs(ball.vy);
    hit.top = true;
  }
  // Bottom - ball lost
  if (ball.y - r > CANVAS_HEIGHT) {
    hit.bottom = true;
  }
  return hit;
}

// ── Ball vs paddle ──────────────────────────────────────

/**
 * Check ball-paddle collision.  If colliding, reflect ball velocity
 * based on where the ball hit the paddle (left -> angle left,
 * center -> straight up, right -> angle right).
 *
 * @returns {boolean} true if collision occurred
 */
export function reflectBallPaddle(ball, paddle) {
  // Only consider when ball is moving downward
  if (ball.vy <= 0) return false;

  const px = paddle.left;
  const py = paddle.top;
  const pw = paddle.width;
  const ph = paddle.height;

  if (!circleRectOverlap(ball.x, ball.y, ball.radius, px, py, pw, ph)) {
    return false;
  }

  // Position on paddle: -1 (far left) to +1 (far right)
  const relX = (ball.x - paddle.x) / (paddle.width / 2);
  const clampedRel = clamp(relX, -1, 1);

  // Max bounce angle from vertical (in radians)
  const maxAngle = Math.PI / 3; // 60 degrees

  const angle = clampedRel * maxAngle;
  const speed = ball.speed;

  ball.vx = Math.sin(angle) * speed;
  ball.vy = -Math.cos(angle) * speed;

  // Push ball above paddle so it does not get stuck
  ball.y = py - ball.radius;

  return true;
}

// ── Ball vs brick ───────────────────────────────────────

/**
 * Determine the collision face between a circle (ball) and a
 * rectangle (brick).  Returns 'top' | 'bottom' | 'left' | 'right'.
 *
 * The approach: find the nearest point on the rect to the ball center,
 * then check which edge that point is closest to.
 */
export function getCollisionFace(cx, cy, rx, ry, rw, rh) {
  const nearestX = clamp(cx, rx, rx + rw);
  const nearestY = clamp(cy, ry, ry + rh);

  // Overlap distances to each edge
  const dLeft = Math.abs(cx - rx);
  const dRight = Math.abs(cx - (rx + rw));
  const dTop = Math.abs(cy - ry);
  const dBottom = Math.abs(cy - (ry + rh));

  // If center is inside the rect, use edge distances directly
  if (cx >= rx && cx <= rx + rw && cy >= ry && cy <= ry + rh) {
    const minD = Math.min(dLeft, dRight, dTop, dBottom);
    if (minD === dTop) return 'top';
    if (minD === dBottom) return 'bottom';
    if (minD === dLeft) return 'left';
    return 'right';
  }

  // Outside: determine based on nearest point position
  const dx = cx - nearestX;
  const dy = cy - nearestY;

  // Direction from nearest point to center
  if (Math.abs(dx) > Math.abs(dy)) {
    return dx > 0 ? 'left' : 'right';
  }
  return dy > 0 ? 'top' : 'bottom';
}

/**
 * Reflect ball velocity based on collision face.
 */
export function reflectByFace(ball, face) {
  switch (face) {
    case 'top':
    case 'bottom':
      ball.vy = -ball.vy;
      break;
    case 'left':
    case 'right':
      ball.vx = -ball.vx;
      break;
  }
}

/**
 * Full ball-brick collision test + resolution.
 *
 * @returns {{hit: boolean, destroyed: boolean}}
 */
export function ballBrickCollision(ball, brick) {
  if (!brick.alive) return { hit: false, destroyed: false };

  if (!circleRectOverlap(ball.x, ball.y, ball.radius, brick.x, brick.y, brick.width, brick.height)) {
    return { hit: false, destroyed: false };
  }

  const face = getCollisionFace(ball.x, ball.y, brick.x, brick.y, brick.width, brick.height);
  reflectByFace(ball, face);

  const destroyed = brick.hit();
  return { hit: true, destroyed };
}

// ── Utility ─────────────────────────────────────────────

function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val));
}
