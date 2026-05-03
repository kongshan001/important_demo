/**
 * powerup.test.js - Tests for Powerup class and helpers
 */

import { describe, it, expect } from 'vitest';
import {
  Powerup,
  PowerupType,
  maybeDropPowerup,
  powerupHitsPaddle,
  powerupOffScreen,
  applyPowerup,
} from '../src/core/powerup.js';
import { Ball } from '../src/core/ball.js';
import { Paddle } from '../src/core/paddle.js';
import { CANVAS_HEIGHT, PADDLE_WIDEN_FACTOR } from '../src/config.js';

describe('Powerup', () => {
  it('stores properties', () => {
    const p = new Powerup(100, 200, PowerupType.WIDEN);
    expect(p.x).toBe(100);
    expect(p.y).toBe(200);
    expect(p.type).toBe(PowerupType.WIDEN);
    expect(p.active).toBe(true);
  });

  it('update() moves powerup downward', () => {
    const p = new Powerup(100, 200, PowerupType.SLOW);
    const oldY = p.y;
    p.update();
    expect(p.y).toBeGreaterThan(oldY);
  });

  it('has correct color per type', () => {
    const w = new Powerup(0, 0, PowerupType.WIDEN);
    expect(w.color).toBe('#50fa7b');

    const m = new Powerup(0, 0, PowerupType.MULTIBALL);
    expect(m.color).toBe('#ff79c6');

    const s = new Powerup(0, 0, PowerupType.SLOW);
    expect(s.color).toBe('#8be9fd');
  });

  it('left/right/top/bottom getters', () => {
    const p = new Powerup(100, 200, PowerupType.WIDEN);
    expect(p.left).toBe(100 - 14);
    expect(p.right).toBe(100 + 14);
    expect(p.top).toBe(200 - 8);
    expect(p.bottom).toBe(200 + 8);
  });
});

describe('maybeDropPowerup', () => {
  it('returns a Powerup sometimes', () => {
    let dropped = 0;
    for (let i = 0; i < 200; i++) {
      const p = maybeDropPowerup(100, 100);
      if (p) dropped++;
    }
    // Should drop ~15% of the time (POWERUP_DROP_CHANCE = 0.15)
    expect(dropped).toBeGreaterThan(10);
    expect(dropped).toBeLessThan(60);
  });

  it('returned powerup has correct position', () => {
    // Force a drop by trying many times
    let p = null;
    for (let i = 0; i < 1000 && !p; i++) {
      p = maybeDropPowerup(250, 180);
    }
    if (p) {
      expect(p.x).toBe(250);
      expect(p.y).toBe(180);
      expect([PowerupType.WIDEN, PowerupType.MULTIBALL, PowerupType.SLOW]).toContain(p.type);
    }
  });
});

describe('powerupHitsPaddle', () => {
  it('detects overlap with paddle', () => {
    const paddle = new Paddle(400, 560, 120);
    const p = new Powerup(400, paddle.top, PowerupType.WIDEN);
    expect(powerupHitsPaddle(p, paddle)).toBe(true);
  });

  it('does not hit when powerup is above paddle', () => {
    const paddle = new Paddle(400, 560, 120);
    const p = new Powerup(400, 100, PowerupType.WIDEN);
    expect(powerupHitsPaddle(p, paddle)).toBe(false);
  });

  it('does not hit when powerup is off to the side', () => {
    const paddle = new Paddle(400, 560, 120);
    const p = new Powerup(100, 560, PowerupType.WIDEN);
    expect(powerupHitsPaddle(p, paddle)).toBe(false);
  });
});

describe('powerupOffScreen', () => {
  it('detects when below canvas', () => {
    const p = new Powerup(400, CANVAS_HEIGHT + 50, PowerupType.WIDEN);
    expect(powerupOffScreen(p, CANVAS_HEIGHT)).toBe(true);
  });

  it('does not flag when still on screen', () => {
    const p = new Powerup(400, 300, PowerupType.WIDEN);
    expect(powerupOffScreen(p, CANVAS_HEIGHT)).toBe(false);
  });
});

describe('applyPowerup', () => {
  it('WIDEN increases paddle width', () => {
    const paddle = new Paddle(400, 560, 120);
    let widenDuration = 0;
    applyPowerup(PowerupType.WIDEN, {
      paddle,
      balls: [],
      callbacks: { onWiden: (d) => { widenDuration = d; }, onSlow: () => {}, onMultiball: () => {} },
    });
    expect(paddle.width).toBe(120 * PADDLE_WIDEN_FACTOR);
    expect(widenDuration).toBeGreaterThan(0);
  });

  it('MULTIBALL splits each active ball into 3', () => {
    const paddle = new Paddle(400, 560, 120);
    const balls = [new Ball(400, 300, 2, -3)];
    const originalCount = balls.length;

    applyPowerup(PowerupType.MULTIBALL, {
      paddle,
      balls,
      callbacks: { onWiden: () => {}, onSlow: () => {}, onMultiball: () => {} },
    });

    // Original + 2 clones = 3 per original ball
    expect(balls.length).toBe(originalCount + 2);
  });

  it('MULTIBALL does not clone inactive balls', () => {
    const paddle = new Paddle(400, 560, 120);
    const ball = new Ball(400, 300, 2, -3);
    ball.active = false;
    const balls = [ball];

    applyPowerup(PowerupType.MULTIBALL, {
      paddle,
      balls,
      callbacks: { onWiden: () => {}, onSlow: () => {}, onMultiball: () => {} },
    });

    expect(balls.length).toBe(1); // no clones
  });

  it('SLOW reduces ball speed', () => {
    const paddle = new Paddle(400, 560, 120);
    const balls = [new Ball(400, 300, 3, -4)]; // speed 5
    const originalSpeed = balls[0].speed;

    let slowDuration = 0;
    applyPowerup(PowerupType.SLOW, {
      paddle,
      balls,
      callbacks: { onWiden: () => {}, onSlow: (d) => { slowDuration = d; }, onMultiball: () => {} },
    });

    expect(balls[0].speed).toBeLessThan(originalSpeed);
    expect(slowDuration).toBeGreaterThan(0);
  });
});
