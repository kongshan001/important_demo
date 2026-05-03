/**
 * Collision Detection - Pure Functions
 * All functions are side-effect free. They take positions/sizes and return booleans.
 */

/**
 * Check if two axis-aligned rectangles intersect.
 * Each rect is { x, y, width, height } where (x,y) is the top-left corner.
 * @param {{ x: number, y: number, width: number, height: number }} a - First rectangle
 * @param {{ x: number, y: number, width: number, height: number }} b - Second rectangle
 * @returns {boolean} True if rectangles overlap
 */
export function rectIntersect(a, b) {
  const aRight = a.x + a.width;
  const aBottom = a.y + a.height;
  const bRight = b.x + b.width;
  const bBottom = b.y + b.height;

  return (
    a.x < bRight &&
    aRight > b.x &&
    a.y < bBottom &&
    aBottom > b.y
  );
}

/**
 * Check collision between bird and a pipe pair.
 * @param {{ x: number, y: number, width: number, height: number }} birdBox - Bird bounding box
 * @param {{ topPipe: { x: number, y: number, width: number, height: number }, bottomPipe: { x: number, y: number, width: number, height: number } }} pipe - Pipe pair
 * @returns {boolean} True if bird collides with either pipe
 */
export function birdPipeCollision(birdBox, pipe) {
  return (
    rectIntersect(birdBox, pipe.topPipe) ||
    rectIntersect(birdBox, pipe.bottomPipe)
  );
}

/**
 * Check collision between bird and canvas boundaries (ground and ceiling).
 * @param {{ x: number, y: number, width: number, height: number }} birdBox - Bird bounding box
 * @param {number} canvasHeight - Total canvas height
 * @param {number} groundHeight - Height of the ground area from the bottom
 * @returns {boolean} True if bird touches ground or goes above ceiling
 */
export function birdBoundaryCollision(birdBox, canvasHeight, groundHeight) {
  const groundY = canvasHeight - groundHeight;
  // Bird bottom edge touches or goes below ground
  if (birdBox.y + birdBox.height >= groundY) {
    return true;
  }
  // Bird top edge goes above ceiling
  if (birdBox.y <= 0) {
    return true;
  }
  return false;
}
