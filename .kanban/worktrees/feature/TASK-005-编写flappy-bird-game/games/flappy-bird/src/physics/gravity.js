/**
 * Gravity Physics - Pure Functions
 * All functions are side-effect free and return new state objects.
 */

/**
 * Apply gravity to update bird velocity and position over a time step.
 * @param {{ velocityY: number, y: number }} bird - Bird state with vertical velocity and y position
 * @param {number} dt - Delta time in seconds
 * @param {{ gravity: number }} config - Physics config containing gravity acceleration
 * @returns {{ velocityY: number, y: number }} Updated bird state
 */
export function applyGravity(bird, dt, config) {
  const newVelocityY = bird.velocityY + config.gravity * dt;
  return {
    velocityY: newVelocityY,
    y: bird.y + newVelocityY * dt
  };
}

/**
 * Clamp vertical velocity to prevent exceeding maximum fall speed.
 * @param {number} velocity - Current vertical velocity
 * @param {number} maxSpeed - Maximum allowed fall speed (positive value)
 * @returns {number} Clamped velocity
 */
export function clampVelocity(velocity, maxSpeed) {
  if (velocity > maxSpeed) {
    return maxSpeed;
  }
  return velocity;
}

/**
 * Apply a jump impulse to the bird, instantly setting its vertical velocity.
 * @param {{ velocityY: number }} bird - Bird state
 * @param {number} jumpForce - Jump force (negative value = upward)
 * @returns {{ velocityY: number }} Updated bird state with jump applied
 */
export function applyJump(bird, jumpForce) {
  return {
    velocityY: jumpForce
  };
}
