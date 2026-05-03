/**
 * @fileoverview Collision detection and response functions.
 * All functions are pure -- no side effects.
 */

import {
  vec2, vecSub, vecAdd, vecScale, vecDot, vecLength, vecNormalize,
  vecDistance, vecPerp, vecReflect, vecLengthSq,
} from './physics.js';

import { RESTITUTION, BUMPER_SPEED_BOOST, SLINGSHOT_KICK_FORCE } from '../config.js';

// ---------------------------------------------------------------------------
// Circle vs Circle collision
// ---------------------------------------------------------------------------

/**
 * Check collision between two circles.
 * @param {{ x: number, y: number }} centerA - Center of circle A
 * @param {number} radiusA - Radius of circle A
 * @param {{ x: number, y: number }} centerB - Center of circle B
 * @param {number} radiusB - Radius of circle B
 * @returns {{ colliding: boolean, normal: { x: number, y: number }, depth: number }}
 */
export function circleVsCircle(centerA, radiusA, centerB, radiusB) {
  const diff = vecSub(centerA, centerB);
  const dist = vecLength(diff);
  const minDist = radiusA + radiusB;

  if (dist >= minDist || dist === 0) {
    return { colliding: false, normal: vec2(0, 0), depth: 0 };
  }

  const normal = vecNormalize(diff);
  const depth = minDist - dist;
  return { colliding: true, normal, depth };
}

// ---------------------------------------------------------------------------
// Circle vs Rectangle (Axis-Aligned) collision
// ---------------------------------------------------------------------------

/**
 * Check collision between a circle and an axis-aligned rectangle.
 * @param {{ x: number, y: number }} circleCenter
 * @param {number} circleRadius
 * @param {{ x: number, y: number, width: number, height: number }} rect
 * @returns {{ colliding: boolean, normal: { x: number, y: number }, depth: number }}
 */
export function circleVsRect(circleCenter, circleRadius, rect) {
  // Find the closest point on the rectangle to the circle center
  const closestX = clamp(circleCenter.x, rect.x, rect.x + rect.width);
  const closestY = clamp(circleCenter.y, rect.y, rect.y + rect.height);

  const diff = vecSub(circleCenter, vec2(closestX, closestY));
  const distSq = vecLengthSq(diff);

  if (distSq >= circleRadius * circleRadius) {
    return { colliding: false, normal: vec2(0, 0), depth: 0 };
  }

  const dist = Math.sqrt(distSq);
  if (dist === 0) {
    // Circle center is inside the rectangle -- push out along shortest axis
    const dxLeft = circleCenter.x - rect.x;
    const dxRight = rect.x + rect.width - circleCenter.x;
    const dyTop = circleCenter.y - rect.y;
    const dyBottom = rect.y + rect.height - circleCenter.y;
    const minD = Math.min(dxLeft, dxRight, dyTop, dyBottom);
    let normal;
    if (minD === dxLeft) normal = vec2(-1, 0);
    else if (minD === dxRight) normal = vec2(1, 0);
    else if (minD === dyTop) normal = vec2(0, -1);
    else normal = vec2(0, 1);
    return { colliding: true, normal, depth: circleRadius + minD };
  }

  const normal = vecNormalize(diff);
  const depth = circleRadius - dist;
  return { colliding: true, normal, depth };
}

// ---------------------------------------------------------------------------
// Circle vs Line Segment collision
// ---------------------------------------------------------------------------

/**
 * Check collision between a circle and a line segment.
 * @param {{ x: number, y: number }} circleCenter
 * @param {number} circleRadius
 * @param {{ x: number, y: number }} segA - Segment start
 * @param {{ x: number, y: number }} segB - Segment end
 * @returns {{ colliding: boolean, normal: { x: number, y: number }, depth: number }}
 */
export function circleVsSegment(circleCenter, circleRadius, segA, segB) {
  const seg = vecSub(segB, segA);
  const segLenSq = vecLengthSq(seg);

  if (segLenSq === 0) {
    // Degenerate segment (point)
    const dist = vecDistance(circleCenter, segA);
    if (dist >= circleRadius) return { colliding: false, normal: vec2(0, 0), depth: 0 };
    const normal = dist === 0 ? vec2(0, -1) : vecNormalize(vecSub(circleCenter, segA));
    return { colliding: true, normal, depth: circleRadius - dist };
  }

  // Project circle center onto segment
  const t = clamp(vecDot(vecSub(circleCenter, segA), seg) / segLenSq, 0, 1);
  const closest = vecAdd(segA, vecScale(seg, t));
  const diff = vecSub(circleCenter, closest);
  const distSq = vecLengthSq(diff);

  if (distSq >= circleRadius * circleRadius) {
    return { colliding: false, normal: vec2(0, 0), depth: 0 };
  }

  const dist = Math.sqrt(distSq);
  if (dist === 0) {
    // Push along segment perpendicular
    const normal = vecNormalize(vecPerp(seg));
    return { colliding: true, normal, depth: circleRadius };
  }

  const normal = vecNormalize(diff);
  const depth = circleRadius - dist;
  return { colliding: true, normal, depth };
}

// ---------------------------------------------------------------------------
// Circle vs Triangle collision
// ---------------------------------------------------------------------------

/**
 * Check collision between a circle and a triangle (3 vertices).
 * Tests against each edge of the triangle and checks if center is inside.
 * @param {{ x: number, y: number }} circleCenter
 * @param {number} circleRadius
 * @param {[{ x: number, y: number }, { x: number, y: number }, { x: number, y: number }]} vertices
 * @returns {{ colliding: boolean, normal: { x: number, y: number }, depth: number }}
 */
export function circleVsTriangle(circleCenter, circleRadius, vertices) {
  let minDepth = Infinity;
  let bestNormal = vec2(0, 0);
  let found = false;

  // Test against each edge
  for (let i = 0; i < 3; i++) {
    const a = vertices[i];
    const b = vertices[(i + 1) % 3];
    const result = circleVsSegment(circleCenter, circleRadius, a, b);
    if (result.colliding && result.depth < minDepth) {
      minDepth = result.depth;
      bestNormal = result.normal;
      found = true;
    }
  }

  // Also check if circle center is inside the triangle
  if (pointInTriangle(circleCenter, vertices)) {
    // Find the closest edge to push out
    for (let i = 0; i < 3; i++) {
      const a = vertices[i];
      const b = vertices[(i + 1) % 3];
      const edge = vecSub(b, a);
      const edgeNormal = vecNormalize(vecPerp(edge));
      // Make sure the normal points outward
      const centroid = vec2(
        (vertices[0].x + vertices[1].x + vertices[2].x) / 3,
        (vertices[0].y + vertices[1].y + vertices[2].y) / 3
      );
      const toCenter = vecSub(circleCenter, centroid);
      const sign = vecDot(edgeNormal, toCenter);
      const outwardNormal = sign >= 0 ? edgeNormal : vecScale(edgeNormal, -1);

      const dist = Math.abs(vecDot(vecSub(circleCenter, a), outwardNormal));
      if (dist < minDepth) {
        minDepth = dist + circleRadius;
        bestNormal = outwardNormal;
        found = true;
      }
    }
  }

  if (!found) {
    return { colliding: false, normal: vec2(0, 0), depth: 0 };
  }

  return { colliding: true, normal: bestNormal, depth: minDepth };
}

/**
 * Check if a point is inside a triangle using barycentric coordinates.
 * @param {{ x: number, y: number }} point
 * @param {[{ x: number, y: number }, { x: number, y: number }, { x: number, y: number }]} tri
 * @returns {boolean}
 */
export function pointInTriangle(point, tri) {
  const [a, b, c] = tri;
  const v0 = vecSub(c, a);
  const v1 = vecSub(b, a);
  const v2 = vecSub(point, a);

  const dot00 = vecDot(v0, v0);
  const dot01 = vecDot(v0, v1);
  const dot02 = vecDot(v0, v2);
  const dot11 = vecDot(v1, v1);
  const dot12 = vecDot(v1, v2);

  const inv = 1 / (dot00 * dot11 - dot01 * dot01);
  const u = (dot11 * dot02 - dot01 * dot12) * inv;
  const v = (dot00 * dot12 - dot01 * dot02) * inv;

  return u >= 0 && v >= 0 && (u + v) <= 1;
}

// ---------------------------------------------------------------------------
// Collision Response Functions
// ---------------------------------------------------------------------------

/**
 * Compute bounce velocity after collision with a static surface.
 * @param {{ x: number, y: number }} vel - Incoming velocity
 * @param {{ x: number, y: number }} normal - Collision normal (unit vector, pointing away from surface)
 * @param {number} restitution - Coefficient of restitution
 * @returns {{ x: number, y: number }}
 */
export function computeBounceVelocity(vel, normal, restitution) {
  const dot = vecDot(vel, normal);
  // Only bounce if moving toward the surface
  if (dot >= 0) return vel;
  return vecSub(vel, vecScale(normal, (1 + restitution) * dot));
}

/**
 * Compute bounce velocity for bumper collision (with speed boost).
 * @param {{ x: number, y: number }} vel - Incoming velocity
 * @param {{ x: number, y: number }} normal - Collision normal
 * @param {number} restitution - Coefficient of restitution
 * @param {number} speedBoost - Additional speed to add
 * @returns {{ x: number, y: number }}
 */
export function computeBumperBounce(vel, normal, restitution, speedBoost) {
  const bounced = computeBounceVelocity(vel, normal, restitution);
  const speed = vecLength(bounced);
  if (speed === 0) return vecScale(normal, speedBoost);
  const boosted = speed + speedBoost;
  return vecScale(vecNormalize(bounced), boosted);
}

/**
 * Compute bounce velocity for slingshot (directional kick).
 * @param {{ x: number, y: number }} vel - Incoming velocity
 * @param {{ x: number, y: number }} normal - Collision normal (kick direction)
 * @param {number} kickForce - Force of the kick
 * @returns {{ x: number, y: number }}
 */
export function computeSlingshotBounce(vel, normal, kickForce) {
  const kick = vecScale(normal, kickForce);
  return vecAdd(vel, kick);
}

/**
 * Compute flipper collision response.
 * Adds flipper angular momentum contribution to ball velocity.
 * @param {{ x: number, y: number }} vel - Ball velocity
 * @param {{ x: number, y: number }} normal - Collision normal
 * @param {number} restitution - Coefficient of restitution
 * @param {{ x: number, y: number }} contactPoint - Contact point on flipper
 * @param {{ x: number, y: number }} pivot - Flipper pivot point
 * @param {number} angularVelocity - Flipper angular velocity in radians/sec
 * @param {number} flipperRestitution - Extra restitution from flipper
 * @returns {{ x: number, y: number }}
 */
export function computeFlipperBounce(vel, normal, restitution, contactPoint, pivot, angularVelocity, flipperRestitution) {
  // Base bounce
  const bounced = computeBounceVelocity(vel, normal, restitution);

  // Flipper surface velocity at contact point
  const r = vecSub(contactPoint, pivot);
  // Tangent velocity = angular_velocity * r (perpendicular to radius)
  const tangentVel = vec2(-r.y * angularVelocity, r.x * angularVelocity);

  // Add flipper contribution
  const result = vecAdd(bounced, vecScale(tangentVel, flipperRestitution));
  return result;
}

// ---------------------------------------------------------------------------
// Utility
// ---------------------------------------------------------------------------

/**
 * Clamp a value between min and max.
 * @param {number} value
 * @param {number} min
 * @param {number} max
 * @returns {number}
 */
function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}
