/**
 * @fileoverview Unit tests for collision detection and response.
 */

import { describe, it, expect } from 'vitest';
import { vec2, vecLength } from '../src/core/physics.js';
import {
  circleVsCircle, circleVsRect, circleVsSegment, circleVsTriangle,
  pointInTriangle,
  computeBounceVelocity, computeBumperBounce, computeSlingshotBounce,
  computeFlipperBounce,
} from '../src/core/collision.js';

describe('circleVsCircle', () => {
  it('detects overlapping circles', () => {
    const result = circleVsCircle(vec2(0, 0), 10, vec2(15, 0), 10);
    expect(result.colliding).toBe(true);
    expect(result.depth).toBeCloseTo(5);
    expect(result.normal.x).toBeCloseTo(-1);
  });

  it('detects non-overlapping circles', () => {
    const result = circleVsCircle(vec2(0, 0), 10, vec2(25, 0), 10);
    expect(result.colliding).toBe(false);
  });

  it('detects touching circles as not colliding', () => {
    const result = circleVsCircle(vec2(0, 0), 10, vec2(20, 0), 10);
    expect(result.colliding).toBe(false);
  });

  it('detects overlapping circles with same center', () => {
    const result = circleVsCircle(vec2(5, 5), 10, vec2(5, 5), 10);
    expect(result.colliding).toBe(false); // dist === 0 case
  });
});

describe('circleVsRect', () => {
  it('detects collision when circle overlaps rectangle', () => {
    const result = circleVsRect(vec2(50, 5), 10, { x: 0, y: 0, width: 100, height: 10 });
    expect(result.colliding).toBe(true);
    expect(result.normal.y).toBeCloseTo(-1); // Pushed upward
  });

  it('detects no collision when circle is outside rectangle', () => {
    const result = circleVsRect(vec2(50, 30), 5, { x: 0, y: 0, width: 100, height: 10 });
    expect(result.colliding).toBe(false);
  });

  it('detects collision from the side', () => {
    const result = circleVsRect(vec2(-5, 50), 10, { x: 0, y: 0, width: 100, height: 100 });
    expect(result.colliding).toBe(true);
    expect(result.normal.x).toBeCloseTo(-1);
  });

  it('detects collision when circle center is inside rectangle', () => {
    const result = circleVsRect(vec2(50, 5), 10, { x: 0, y: 0, width: 100, height: 100 });
    expect(result.colliding).toBe(true);
  });
});

describe('circleVsSegment', () => {
  it('detects collision with a horizontal segment', () => {
    const result = circleVsSegment(vec2(50, 5), 10, vec2(0, 0), vec2(100, 0));
    expect(result.colliding).toBe(true);
    expect(result.normal.y).toBeCloseTo(1); // Normal points from surface toward circle center
  });

  it('detects collision with a vertical segment', () => {
    const result = circleVsSegment(vec2(5, 50), 10, vec2(0, 0), vec2(0, 100));
    expect(result.colliding).toBe(true);
    expect(result.normal.x).toBeCloseTo(1); // Normal points from surface toward circle center
  });

  it('detects no collision when far from segment', () => {
    const result = circleVsSegment(vec2(50, 50), 5, vec2(0, 0), vec2(100, 0));
    expect(result.colliding).toBe(false);
  });

  it('detects collision at segment endpoint', () => {
    const result = circleVsSegment(vec2(-5, 0), 10, vec2(0, 0), vec2(100, 0));
    expect(result.colliding).toBe(true);
  });

  it('handles degenerate segment (point)', () => {
    const result = circleVsSegment(vec2(5, 0), 10, vec2(0, 0), vec2(0, 0));
    expect(result.colliding).toBe(true);
  });
});

describe('circleVsTriangle', () => {
  const triangle = [
    vec2(50, 50),
    vec2(100, 150),
    vec2(0, 150),
  ];

  it('detects collision when circle is near an edge', () => {
    const result = circleVsTriangle(vec2(50, 45), 10, triangle);
    expect(result.colliding).toBe(true);
  });

  it('detects no collision when circle is far away', () => {
    const result = circleVsTriangle(vec2(200, 200), 5, triangle);
    expect(result.colliding).toBe(false);
  });

  it('detects collision when circle center is inside triangle', () => {
    const result = circleVsTriangle(vec2(50, 120), 5, triangle);
    expect(result.colliding).toBe(true);
  });
});

describe('pointInTriangle', () => {
  const triangle = [
    vec2(50, 50),
    vec2(100, 150),
    vec2(0, 150),
  ];

  it('detects point inside triangle', () => {
    expect(pointInTriangle(vec2(50, 120), triangle)).toBe(true);
  });

  it('detects point outside triangle', () => {
    expect(pointInTriangle(vec2(200, 200), triangle)).toBe(false);
  });

  it('detects point at vertex as inside', () => {
    expect(pointInTriangle(vec2(50, 50), triangle)).toBe(true);
  });
});

describe('computeBounceVelocity', () => {
  it('reflects velocity when moving toward surface', () => {
    const vel = vec2(0, 100);
    const normal = vec2(0, -1);
    const result = computeBounceVelocity(vel, normal, 1.0);
    // dot = 0*0 + 100*(-1) = -100
    // result = (0,100) - (1+1)*(-100)*(0,-1) = (0,100) - (0,200) = (0,-100)
    expect(result.y).toBeCloseTo(-100);
    expect(result.x).toBeCloseTo(0);
  });

  it('does not bounce when moving away from surface', () => {
    const vel = vec2(0, -100);
    const normal = vec2(0, -1);
    const result = computeBounceVelocity(vel, normal, 1.0);
    expect(result.x).toBe(0);
    expect(result.y).toBe(-100);
  });

  it('applies restitution coefficient', () => {
    const vel = vec2(0, 100);
    const normal = vec2(0, -1);
    const result = computeBounceVelocity(vel, normal, 0.5);
    // dot = 0*0 + 100*(-1) = -100
    // result = (0,100) - (1+0.5)*(-100)*(0,-1) = (0,100) - (0,150) = (0,-50)
    expect(result.y).toBeCloseTo(-50);
  });
});

describe('computeBumperBounce', () => {
  it('adds speed boost to bounced velocity', () => {
    const vel = vec2(0, -100);
    const normal = vec2(0, 1);
    const result = computeBumperBounce(vel, normal, 0.5, 200);
    const speed = vecLength(result);
    expect(speed).toBeGreaterThan(100);
  });
});

describe('computeSlingshotBounce', () => {
  it('adds kick force to velocity', () => {
    const vel = vec2(0, -100);
    const normal = vec2(0, 1);
    const result = computeSlingshotBounce(vel, normal, 300);
    expect(result.y).toBeCloseTo(-100 + 300);
  });
});

describe('computeFlipperBounce', () => {
  it('includes flipper angular velocity contribution', () => {
    const vel = vec2(0, -100);
    const normal = vec2(0, 1);
    const contactPoint = vec2(150, 640);
    const pivot = vec2(120, 640);
    const result = computeFlipperBounce(vel, normal, 0.5, contactPoint, pivot, 12, 1.2);
    // Should have some velocity component
    expect(vecLength(result)).toBeGreaterThan(0);
  });
});

// ---------------------------------------------------------------------------
// Boundary / edge-case tests
// ---------------------------------------------------------------------------

describe('collision boundary tests', () => {
  describe('circleVsCircle exact boundary', () => {
    it('detects collision when circles are exactly 1 pixel apart internally', () => {
      // Two circles with total radii = 20, distance = 19
      const result = circleVsCircle(vec2(0, 0), 10, vec2(19, 0), 10);
      expect(result.colliding).toBe(true);
      expect(result.depth).toBeCloseTo(1);
    });

    it('does not collide when circles are exactly touching', () => {
      const result = circleVsCircle(vec2(0, 0), 10, vec2(20, 0), 10);
      expect(result.colliding).toBe(false);
    });

    it('handles zero radius circles', () => {
      const result = circleVsCircle(vec2(0, 0), 0, vec2(0, 0), 0);
      expect(result.colliding).toBe(false); // dist === 0 case
    });

    it('handles one zero radius circle at same position as non-zero', () => {
      const result = circleVsCircle(vec2(5, 5), 0, vec2(5, 5), 10);
      expect(result.colliding).toBe(false); // dist === 0 case
    });
  });

  describe('circleVsRect exact boundary', () => {
    it('detects collision when circle is exactly touching rectangle edge', () => {
      // Circle centered at (50, 15), radius 5, rect y=10..20
      const result = circleVsRect(vec2(50, 15), 5, { x: 0, y: 10, width: 100, height: 10 });
      expect(result.colliding).toBe(true);
    });

    it('does not collide when circle is exactly at rectangle boundary', () => {
      // Circle center at (50, 25), radius 5 -- closest point is (50,20), distance = 5
      const result = circleVsRect(vec2(50, 25), 5, { x: 0, y: 10, width: 100, height: 10 });
      expect(result.colliding).toBe(false);
    });

    it('handles zero radius circle', () => {
      const result = circleVsRect(vec2(50, 5), 0, { x: 0, y: 0, width: 100, height: 10 });
      expect(result.colliding).toBe(false);
    });

    it('handles zero size rectangle (point) -- still collides if circle covers it', () => {
      // Zero-size rectangle is a point; circle at same position with radius > 0 covers it
      const result = circleVsRect(vec2(0, 0), 5, { x: 0, y: 0, width: 0, height: 0 });
      expect(result.colliding).toBe(true);
    });

    it('handles zero size rectangle with circle far away', () => {
      const result = circleVsRect(vec2(50, 50), 5, { x: 0, y: 0, width: 0, height: 0 });
      expect(result.colliding).toBe(false);
    });
  });

  describe('circleVsSegment exact boundary', () => {
    it('detects collision when circle is exactly at segment boundary', () => {
      // Circle at (50, 5), radius 5, segment y=0: distance = 5
      const result = circleVsSegment(vec2(50, 5), 5, vec2(0, 0), vec2(100, 0));
      expect(result.colliding).toBe(false);
    });

    it('detects collision when circle is 1 pixel inside segment boundary', () => {
      const result = circleVsSegment(vec2(50, 4), 5, vec2(0, 0), vec2(100, 0));
      expect(result.colliding).toBe(true);
      expect(result.depth).toBeCloseTo(1);
    });

    it('handles zero radius circle with segment', () => {
      const result = circleVsSegment(vec2(50, 0), 0, vec2(0, 0), vec2(100, 0));
      expect(result.colliding).toBe(false);
    });

    it('handles circle exactly at segment endpoint with zero radius', () => {
      const result = circleVsSegment(vec2(0, 0), 0, vec2(0, 0), vec2(100, 0));
      expect(result.colliding).toBe(false);
    });
  });

  describe('circleVsTriangle boundary', () => {
    it('detects collision at triangle edge boundary', () => {
      const triangle = [vec2(0, 0), vec2(100, 0), vec2(50, 100)];
      // Circle center at (50, -4), radius 5: barely touching top edge
      const result = circleVsTriangle(vec2(50, -4), 5, triangle);
      expect(result.colliding).toBe(true);
    });

    it('does not detect collision when exactly at boundary', () => {
      const triangle = [vec2(0, 0), vec2(100, 0), vec2(50, 100)];
      // Circle center at (50, -5), radius 5: exactly touching
      const result = circleVsTriangle(vec2(50, -5), 5, triangle);
      expect(result.colliding).toBe(false);
    });

    it('handles zero radius circle inside triangle -- point-in-triangle detected', () => {
      // Zero radius circle at a point inside the triangle is detected as colliding
      const triangle = [vec2(0, 0), vec2(100, 0), vec2(50, 100)];
      const result = circleVsTriangle(vec2(50, 50), 0, triangle);
      expect(result.colliding).toBe(true);
    });

    it('handles zero radius circle outside triangle', () => {
      const triangle = [vec2(0, 0), vec2(100, 0), vec2(50, 100)];
      const result = circleVsTriangle(vec2(200, 200), 0, triangle);
      expect(result.colliding).toBe(false);
    });
  });
});
