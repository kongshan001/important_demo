/**
 * Input Manager
 * Unified abstraction for keyboard, mouse click, and touch events.
 */

export class InputManager {
  /**
   * @param {HTMLCanvasElement} canvas - The game canvas element
   */
  constructor(canvas) {
    this._canvas = canvas;
    this._jumpRequested = false;
    this._boundHandlers = {};

    this._onKeydown = this._onKeydown.bind(this);
    this._onClick = this._onClick.bind(this);
    this._onTouchStart = this._onTouchStart.bind(this);
  }

  /**
   * Bind all input event listeners.
   */
  bind() {
    this._boundHandlers.keydown = this._onKeydown;
    this._boundHandlers.click = this._onClick;
    this._boundHandlers.touchstart = this._onTouchStart;

    document.addEventListener('keydown', this._boundHandlers.keydown);
    this._canvas.addEventListener('click', this._boundHandlers.click);
    this._canvas.addEventListener('touchstart', this._boundHandlers.touchstart, { passive: false });
  }

  /**
   * Unbind all input event listeners.
   */
  unbind() {
    document.removeEventListener('keydown', this._boundHandlers.keydown);
    this._canvas.removeEventListener('click', this._boundHandlers.click);
    this._canvas.removeEventListener('touchstart', this._boundHandlers.touchstart);
  }

  /**
   * Check if a jump has been requested since last consumption.
   * @returns {boolean}
   */
  isJumpRequested() {
    return this._jumpRequested;
  }

  /**
   * Consume (acknowledge and reset) the jump request.
   */
  consumeJump() {
    this._jumpRequested = false;
  }

  /**
   * Handle keydown events - space bar triggers jump.
   * @param {KeyboardEvent} e
   * @private
   */
  _onKeydown(e) {
    if (e.code === 'Space' || e.key === ' ') {
      e.preventDefault();
      this._jumpRequested = true;
    }
  }

  /**
   * Handle mouse click events.
   * @param {MouseEvent} _e
   * @private
   */
  _onClick(_e) {
    this._jumpRequested = true;
  }

  /**
   * Handle touch start events.
   * @param {TouchEvent} e
   * @private
   */
  _onTouchStart(e) {
    e.preventDefault();
    this._jumpRequested = true;
  }
}
