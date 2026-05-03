/**
 * input.js - Unified input manager
 *
 * Aggregates keyboard, mouse, and touch events into a single
 * per-frame input snapshot that the game loop can query.
 */

export class InputManager {
  constructor(canvas) {
    this.canvas = canvas;

    /** @type {Set<string>} currently-held keys */
    this.keys = new Set();

    /** @type {number|null} latest mouse/touch X in canvas coords, or null */
    this.pointerX = null;

    /** True on the frame after a single-press action (space, P, ESC) */
    this._actionPressed = false;
    this._pausePressed = false;

    // Keyboard
    this._onKeyDown = (e) => {
      if (['ArrowLeft', 'ArrowRight', 'Space', 'KeyP', 'Escape'].includes(e.code)) {
        e.preventDefault();
      }
      if (!this.keys.has(e.code)) {
        // First press (not repeat)
        if (e.code === 'Space') this._actionPressed = true;
        if (e.code === 'KeyP' || e.code === 'Escape') this._pausePressed = true;
      }
      this.keys.add(e.code);
    };

    this._onKeyUp = (e) => {
      this.keys.delete(e.code);
    };

    // Mouse / touch -> pointer
    this._onMouseMove = (e) => {
      this.pointerX = this._canvasX(e);
    };

    this._onTouchMove = (e) => {
      e.preventDefault();
      if (e.touches.length > 0) {
        this.pointerX = this._canvasX(e.touches[0]);
      }
    };

    this._onTouchStart = (e) => {
      if (e.touches.length > 0) {
        this.pointerX = this._canvasX(e.touches[0]);
        this._actionPressed = true;
      }
    };

    this._onMouseClick = () => {
      this._actionPressed = true;
    };

    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup', this._onKeyUp);
    canvas.addEventListener('mousemove', this._onMouseMove);
    canvas.addEventListener('click', this._onMouseClick);
    canvas.addEventListener('touchmove', this._onTouchMove, { passive: false });
    canvas.addEventListener('touchstart', this._onTouchStart, { passive: false });
  }

  /** Convert page event to canvas coordinate X. */
  _canvasX(event) {
    const rect = this.canvas.getBoundingClientRect();
    const scaleX = this.canvas.width / rect.width;
    return (event.clientX - rect.left) * scaleX;
  }

  /** Per-frame query: is left movement requested? */
  get left() { return this.keys.has('ArrowLeft') || this.keys.has('KeyA'); }

  /** Per-frame query: is right movement requested? */
  get right() { return this.keys.has('ArrowRight') || this.keys.has('KeyD'); }

  /**
   * Consume the "action" press (space / click / tap).
   * Returns true only once per press.
   */
  consumeAction() {
    if (this._actionPressed) {
      this._actionPressed = false;
      return true;
    }
    return false;
  }

  /** Consume the "pause" press (P / ESC). */
  consumePause() {
    if (this._pausePressed) {
      this._pausePressed = false;
      return true;
    }
    return false;
  }

  /** Call at the END of each frame to reset single-frame flags. */
  endFrame() {
    // Action and pause are consumed explicitly, but we reset pointer
    // state can remain persistent across frames.
  }

  /** Clean up event listeners. */
  destroy() {
    window.removeEventListener('keydown', this._onKeyDown);
    window.removeEventListener('keyup', this._onKeyUp);
    this.canvas.removeEventListener('mousemove', this._onMouseMove);
    this.canvas.removeEventListener('click', this._onMouseClick);
    this.canvas.removeEventListener('touchmove', this._onTouchMove);
    this.canvas.removeEventListener('touchstart', this._onTouchStart);
  }
}
