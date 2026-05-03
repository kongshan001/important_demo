/**
 * @fileoverview 2D vector math and physics utilities.
 * All functions are pure -- no side effects.
 */

/**
 * Create a 2D vector.
 * @param {number} [x=0]
 * @param {number} [y=0]
 * @returns {{ x: number, y: number }}
 */
export function vec2(x = 0, y = 0) {
  return { x, y };
}

/**
 * Add two vectors.
 * @param {{ x: number, y: number }} a
 * @param {{ x: number, y: number }} b
 * @returns {{ x: number, y: number }}
 */
export function vecAdd(a, b) {
  return { x: a.x + b.x, y: a.y + b.y };
}

/**
 * Subtract vector b from vector a.
 * @param {{ x: number, y: number }} a
 * @param {{ x: number, y: number }} b
 * @returns {{ x: number, y: number }}
 */
export function vecSub(a, b) {
  return { x: a.x - b.x, y: a.y - b.y };
}

/**
 * Multiply a vector by a scalar.
 * @param {{ x: number, y: number }} v
 * @param {number} s
 * @returns {{ x: number, y: number }}
 */
export function vecScale(v, s) {
  return { x: v.x * s, y: v.y * s };
}

/**
 * Compute the dot product of two vectors.
 * @param {{ x: number, y: number }} a
 * @param {{ x: number, y: number }} b
 * @returns {number}
 */
export function vecDot(a, b) {
  return a.x * b.x + a.y * b.y;
}

/**
 * Compute the length (magnitude) of a vector.
 * @param {{ x: number, y: number }} v
 * @returns {number}
 */
export function vecLength(v) {
  return Math.sqrt(v.x * v.x + v.y * v.y);
}

/**
 * Compute the squared length of a vector (avoids sqrt).
 * @param {{ x: number, y: number }} v
 * @returns {number}
 */
export function vecLengthSq(v) {
  return v.x * v.x + v.y * v.y;
}

/**
 * Normalize a vector to unit length. Returns zero vector if input is zero.
 * @param {{ x: number, y: number }} v
 * @returns {{ x: number, y: number }}
 */
export function vecNormalize(v) {
  const len = vecLength(v);
  if (len === 0) return vec2(0, 0);
  return { x: v.x / len, y: v.y / len };
}

/**
 * Get the perpendicular (normal) vector, rotated 90 degrees counter-clockwise.
 * @param {{ x: number, y: number }} v
 * @returns {{ x: number, y: number }}
 */
export function vecPerp(v) {
  return { x: -v.y, y: v.x };
}

/**
 * Compute the distance between two points.
 * @param {{ x: number, y: number }} a
 * @param {{ x: number, y: number }} b
 * @returns {number}
 */
export function vecDistance(a, b) {
  return vecLength(vecSub(a, b));
}

/**
 * Reflect a vector about a normal.
 * @param {{ x: number, y: number }} v - Incoming vector
 * @param {{ x: number, y: number }} n - Normal vector (should be unit)
 * @returns {{ x: number, y: number }}
 */
export function vecReflect(v, n) {
  const d = vecDot(v, n);
  return vecSub(v, vecScale(n, 2 * d));
}

/**
 * Rotate a vector by an angle in radians.
 * @param {{ x: number, y: number }} v
 * @param {number} angle - Angle in radians
 * @returns {{ x: number, y: number }}
 */
export function vecRotate(v, angle) {
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  return {
    x: v.x * cos - v.y * sin,
    y: v.x * sin + v.y * cos,
  };
}

/**
 * Clamp a vector's length to a maximum.
 * @param {{ x: number, y: number }} v
 * @param {number} maxLen
 * @returns {{ x: number, y: number }}
 */
export function vecClampLength(v, maxLen) {
  const lenSq = vecLengthSq(v);
  if (lenSq <= maxLen * maxLen) return v;
  const len = Math.sqrt(lenSq);
  return vecScale(v, maxLen / len);
}

/**
 * Linearly interpolate between two vectors.
 * @param {{ x: number, y: number }} a
 * @param {{ x: number, y: number }} b
 * @param {number} t - Interpolation factor [0, 1]
 * @returns {{ x: number, y: number }}
 */
export function vecLerp(a, b, t) {
  return {
    x: a.x + (b.x - a.x) * t,
    y: a.y + (b.y - a.y) * t,
  };
}

/**
 * Integrate position using Euler method.
 * position += velocity * dt
 * @param {{ x: number, y: number }} pos - Current position
 * @param {{ x: number, y: number }} vel - Current velocity
 * @param {number} dt - Delta time in seconds
 * @returns {{ x: number, y: number }} New position
 */
export function integratePosition(pos, vel, dt) {
  return vecAdd(pos, vecScale(vel, dt));
}

/**
 * Integrate velocity using Euler method.
 * velocity += acceleration * dt
 * @param {{ x: number, y: number }} vel - Current velocity
 * @param {{ x: number, y: number }} acc - Acceleration
 * @param {number} dt - Delta time in seconds
 * @returns {{ x: number, y: number }} New velocity
 */
export function integrateVelocity(vel, acc, dt) {
  return vecAdd(vel, vecScale(acc, dt));
}

/**
 * Apply gravity to velocity.
 * @param {{ x: number, y: number }} vel - Current velocity
 * @param {number} gravity - Gravitational acceleration (positive = downward)
 * @param {number} dt - Delta time in seconds
 * @returns {{ x: number, y: number }} New velocity
 */
export function applyGravity(vel, gravity, dt) {
  return { x: vel.x, y: vel.y + gravity * dt };
}

/**
 * Apply friction to velocity (scalar damping).
 * @param {{ x: number, y: number }} vel
 * @param {number} friction - Friction coefficient (0.98 means 2% speed loss)
 * @returns {{ x: number, y: number }}
 */
export function applyFriction(vel, friction) {
  return vecScale(vel, friction);
}

/**
 * Compute bounce response.
 * Reflects velocity about the collision normal and applies restitution.
 * @param {{ x: number, y: number }} vel - Incoming velocity
 * @param {{ x: number, y: number }} normal - Collision normal (unit vector)
 * @param {number} restitution - Coefficient of restitution
 * @returns {{ x: number, y: number }}
 */
export function bounceResponse(vel, normal, restitution) {
  const reflected = vecReflect(vel, normal);
  return vecScale(reflected, restitution);
}
