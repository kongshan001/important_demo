/**
 * @fileoverview Unit tests for 2D vector and physics utilities.
 */

import { describe, it, expect } from 'vitest';
import {
  vec2, vecAdd, vecSub, vecScale, vecDot, vecLength, vecLengthSq,
  vecNormalize, vecPerp, vecDistance, vecReflect, vecRotate,
  vecClampLength, vecLerp,
  integratePosition, integrateVelocity, applyGravity, applyFriction,
  bounceResponse,
} from '../src/core/physics.js';

describe('vec2', () => {
  it('creates a vector with default values', () => {
    const v = vec2();
    expect(v.x).toBe(0);
    expect(v.y).toBe(0);
  });

  it('creates a vector with given values', () => {
    const v = vec2(3, 4);
    expect(v.x).toBe(3);
    expect(v.y).toBe(4);
  });
});

describe('vecAdd', () => {
  it('adds two vectors', () => {
    const result = vecAdd(vec2(1, 2), vec2(3, 4));
    expect(result.x).toBe(4);
    expect(result.y).toBe(6);
  });
});

describe('vecSub', () => {
  it('subtracts two vectors', () => {
    const result = vecSub(vec2(5, 7), vec2(2, 3));
    expect(result.x).toBe(3);
    expect(result.y).toBe(4);
  });
});

describe('vecScale', () => {
  it('scales a vector by a scalar', () => {
    const result = vecScale(vec2(2, 3), 3);
    expect(result.x).toBe(6);
    expect(result.y).toBe(9);
  });

  it('handles zero scalar', () => {
    const result = vecScale(vec2(5, 5), 0);
    expect(result.x).toBe(0);
    expect(result.y).toBe(0);
  });
});

describe('vecDot', () => {
  it('computes dot product', () => {
    expect(vecDot(vec2(1, 2), vec2(3, 4))).toBe(11);
  });

  it('returns 0 for perpendicular vectors', () => {
    expect(vecDot(vec2(1, 0), vec2(0, 1))).toBe(0);
  });
});

describe('vecLength', () => {
  it('computes length', () => {
    expect(vecLength(vec2(3, 4))).toBe(5);
  });

  it('returns 0 for zero vector', () => {
    expect(vecLength(vec2(0, 0))).toBe(0);
  });
});

describe('vecLengthSq', () => {
  it('computes squared length', () => {
    expect(vecLengthSq(vec2(3, 4))).toBe(25);
  });
});

describe('vecNormalize', () => {
  it('normalizes a vector', () => {
    const result = vecNormalize(vec2(3, 4));
    expect(result.x).toBeCloseTo(0.6);
    expect(result.y).toBeCloseTo(0.8);
  });

  it('returns zero vector for zero input', () => {
    const result = vecNormalize(vec2(0, 0));
    expect(result.x).toBe(0);
    expect(result.y).toBe(0);
  });
});

describe('vecPerp', () => {
  it('returns perpendicular vector', () => {
    const result = vecPerp(vec2(1, 0));
    expect(result.x).toBeCloseTo(0);
    expect(result.y).toBeCloseTo(1);
  });
});

describe('vecDistance', () => {
  it('computes distance between two points', () => {
    expect(vecDistance(vec2(0, 0), vec2(3, 4))).toBe(5);
  });
});

describe('vecReflect', () => {
  it('reflects a vector about a normal', () => {
    const v = vec2(1, -1);
    const n = vec2(0, 1);
    const result = vecReflect(v, n);
    expect(result.x).toBeCloseTo(1);
    expect(result.y).toBeCloseTo(1);
  });
});

describe('vecRotate', () => {
  it('rotates a vector by 90 degrees', () => {
    const result = vecRotate(vec2(1, 0), Math.PI / 2);
    expect(result.x).toBeCloseTo(0);
    expect(result.y).toBeCloseTo(1);
  });

  it('rotates a vector by 180 degrees', () => {
    const result = vecRotate(vec2(1, 0), Math.PI);
    expect(result.x).toBeCloseTo(-1);
    expect(result.y).toBeCloseTo(0);
  });
});

describe('vecClampLength', () => {
  it('does not modify vector under max length', () => {
    const v = vec2(3, 4); // length 5
    const result = vecClampLength(v, 10);
    expect(result.x).toBe(3);
    expect(result.y).toBe(4);
  });

  it('clamps vector to max length', () => {
    const v = vec2(30, 40); // length 50
    const result = vecClampLength(v, 10);
    expect(vecLength(result)).toBeCloseTo(10);
  });
});

describe('vecLerp', () => {
  it('interpolates at t=0', () => {
    const result = vecLerp(vec2(0, 0), vec2(10, 20), 0);
    expect(result.x).toBe(0);
    expect(result.y).toBe(0);
  });

  it('interpolates at t=1', () => {
    const result = vecLerp(vec2(0, 0), vec2(10, 20), 1);
    expect(result.x).toBe(10);
    expect(result.y).toBe(20);
  });

  it('interpolates at t=0.5', () => {
    const result = vecLerp(vec2(0, 0), vec2(10, 20), 0.5);
    expect(result.x).toBe(5);
    expect(result.y).toBe(10);
  });
});

describe('integratePosition', () => {
  it('updates position based on velocity and dt', () => {
    const result = integratePosition(vec2(10, 20), vec2(100, 50), 0.5);
    expect(result.x).toBe(60);
    expect(result.y).toBe(45);
  });
});

describe('integrateVelocity', () => {
  it('updates velocity based on acceleration and dt', () => {
    const result = integrateVelocity(vec2(0, 0), vec2(10, 20), 2);
    expect(result.x).toBe(20);
    expect(result.y).toBe(40);
  });
});

describe('applyGravity', () => {
  it('adds downward velocity', () => {
    const result = applyGravity(vec2(0, 0), 400, 0.5);
    expect(result.x).toBe(0);
    expect(result.y).toBe(200);
  });
});

describe('applyFriction', () => {
  it('reduces velocity by friction factor', () => {
    const result = applyFriction(vec2(100, 100), 0.9);
    expect(result.x).toBe(90);
    expect(result.y).toBe(90);
  });
});

describe('bounceResponse', () => {
  it('reflects velocity with restitution', () => {
    const vel = vec2(0, 100);
    const normal = vec2(0, -1);
    const result = bounceResponse(vel, normal, 0.6);
    expect(result.x).toBeCloseTo(0);
    expect(result.y).toBeCloseTo(-60);
  });
});
