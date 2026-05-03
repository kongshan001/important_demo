/**
 * @fileoverview Pure game state management.
 * Functions that create and manipulate game state immutably.
 */

import {
  CANVAS_WIDTH,
  CANVAS_HEIGHT,
  PLAYER_WIDTH,
  PLAYER_HEIGHT,
  PLAYER_LIVES,
  PLAYER_SPEED,
  PLAYER_BOTTOM_OFFSET,
  SHOOT_COOLDOWN,
  ALIEN_ROWS,
  ALIEN_COLS,
  ALIEN_MOVE_INTERVAL,
  ALIEN_BULLET_SPEED,
  ALIEN_BULLET_WIDTH,
  ALIEN_BULLET_HEIGHT,
  ALIEN_MAX_BULLETS,
  ALIEN_SHOOT_INTERVAL,
  ALIEN_SHOOT_CHANCE,
  ALIEN_BULLET_INCREASE_PER_LEVEL,
  ALIEN_MAX_BULLETS_CAP,
  BULLET_WIDTH,
  BULLET_HEIGHT,
  BULLET_SPEED,
  UFO_SPEED,
  UFO_WIDTH,
  UFO_HEIGHT,
  UFO_SPAWN_INTERVAL_MIN,
  UFO_SPAWN_INTERVAL_MAX,
  UFO_SCORES,
  UFO_Y_OFFSET,
  LEVEL_SPEED_MULTIPLIER,
  LEVEL_BULLET_INCREASE,
  LEVEL_COMPLETE_DURATION,
  HIGH_SCORE_KEY,
  SHIELD_BLOCK_SIZE,
} from '../config.js';

import { createFormation, getAlienScreenPosition, getFormationSpeed, moveFormation, dropFormation, removeAlien, countAliveAliens, getBottomRowAliens } from './formation.js';
import { createShields, damageShield } from './shield.js';
import { bulletHitsAlien, bulletHitsPlayer, bulletHitsShield, alienReachBottom } from './collision.js';

/**
 * Create initial game state.
 * @param {number} [level=1] - Starting level
 * @returns {object} Initial game state
 */
export function createInitialState(level = 1) {
  const playerX = (CANVAS_WIDTH - PLAYER_WIDTH) / 2;
  const playerY = CANVAS_HEIGHT - PLAYER_BOTTOM_OFFSET;

  // Load high score
  let highScore = 0;
  try {
    const stored = typeof localStorage !== 'undefined' ? localStorage.getItem(HIGH_SCORE_KEY) : null;
    if (stored) highScore = parseInt(stored, 10) || 0;
  } catch (e) { /* noop */ }

  return {
    player: {
      x: playerX,
      y: playerY,
      width: PLAYER_WIDTH,
      height: PLAYER_HEIGHT,
    },
    formation: createFormation(level),
    formationOffsetX: 0,
    shields: createShields(),
    playerBullets: [],
    alienBullets: [],
    ufo: null,
    ufoTimer: randomUFOInterval(),
    score: 0,
    highScore,
    lives: PLAYER_LIVES,
    level,
    moveTimer: 0,
    shootTimer: 0,
    alienShootTimer: 0,
    invincibleTimer: 0,
    levelCompleteTimer: 0,
    alienMaxBullets: Math.min(ALIEN_MAX_BULLETS + (level - 1) * ALIEN_BULLET_INCREASE_PER_LEVEL, ALIEN_MAX_BULLETS_CAP),
    baseMoveInterval: ALIEN_MOVE_INTERVAL * Math.pow(LEVEL_SPEED_MULTIPLIER, level - 1),
  };
}

/**
 * Generate a random UFO spawn interval.
 * @returns {number} Milliseconds until next UFO
 */
function randomUFOInterval() {
  return UFO_SPAWN_INTERVAL_MIN + Math.random() * (UFO_SPAWN_INTERVAL_MAX - UFO_SPAWN_INTERVAL_MIN);
}

/**
 * Move the player ship.
 * @param {object} state - Current game state
 * @param {number} direction - -1 for left, 1 for right
 * @param {number} dt - Delta time in ms
 * @returns {object} New state
 */
export function movePlayer(state, direction, dt) {
  const newX = state.player.x + direction * PLAYER_SPEED * (dt / 1000);
  const clampedX = Math.max(0, Math.min(CANVAS_WIDTH - PLAYER_WIDTH, newX));
  return {
    ...state,
    player: { ...state.player, x: clampedX },
  };
}

/**
 * Fire a player bullet.
 * @param {object} state - Current game state
 * @returns {object} New state
 */
export function playerShoot(state) {
  if (state.shootTimer > 0) return state;
  const bullet = {
    x: state.player.x + (PLAYER_WIDTH - BULLET_WIDTH) / 2,
    y: state.player.y - BULLET_HEIGHT,
    width: BULLET_WIDTH,
    height: BULLET_HEIGHT,
    speed: BULLET_SPEED,
  };
  return {
    ...state,
    playerBullets: [...state.playerBullets, bullet],
    shootTimer: SHOOT_COOLDOWN,
  };
}

/**
 * Update bullet positions and remove off-screen bullets.
 * @param {object} state - Current game state
 * @param {number} dt - Delta time in ms
 * @returns {object} New state
 */
export function updateBullets(state, dt) {
  const dtSec = dt / 1000;

  const playerBullets = state.playerBullets
    .map((b) => ({ ...b, y: b.y - b.speed * dtSec }))
    .filter((b) => b.y + b.height > 0);

  const alienBullets = state.alienBullets
    .map((b) => ({ ...b, y: b.y + b.speed * dtSec }))
    .filter((b) => b.y < CANVAS_HEIGHT);

  return { ...state, playerBullets, alienBullets };
}

/**
 * Process alien shooting logic.
 * @param {object} state - Current game state
 * @param {number} dt - Delta time in ms
 * @returns {object} New state
 */
export function alienShoot(state, dt) {
  let newAlienBullets = state.alienBullets;
  let newShootTimer = state.alienShootTimer + dt;

  if (newShootTimer >= ALIEN_SHOOT_INTERVAL) {
    newShootTimer = 0;

    if (newAlienBullets.length < state.alienMaxBullets) {
      const bottomAliens = getBottomRowAliens(state.formation);
      if (bottomAliens.length > 0 && Math.random() < ALIEN_SHOOT_CHANCE * bottomAliens.length) {
        // Pick a random bottom-row alien
        const shooter = bottomAliens[Math.floor(Math.random() * bottomAliens.length)];
        const pos = getAlienScreenPosition(shooter.alien, state.formationOffsetX, state.formation.offsetY);
        const bullet = {
          x: pos.x + shooter.alien.width / 2 - ALIEN_BULLET_WIDTH / 2,
          y: pos.y + shooter.alien.height,
          width: ALIEN_BULLET_WIDTH,
          height: ALIEN_BULLET_HEIGHT,
          speed: ALIEN_BULLET_SPEED,
        };
        newAlienBullets = [...newAlienBullets, bullet];
      }
    }
  }

  return { ...state, alienBullets: newAlienBullets, alienShootTimer: newShootTimer };
}

/**
 * Move the formation.
 * @param {object} state - Current game state
 * @param {number} dt - Delta time in ms
 * @returns {object} New state
 */
export function updateFormation(state, dt) {
  const moveInterval = getFormationSpeed(state.formation, state.baseMoveInterval);
  let newTimer = state.moveTimer + dt;
  let formation = state.formation;
  let offsetX = state.formationOffsetX;

  if (newTimer >= moveInterval) {
    newTimer = 0;
    const result = moveFormation(formation, offsetX);
    formation = result.newFormation;
    offsetX = result.newOffsetX;

    if (result.shouldDrop) {
      formation = dropFormation(formation);
    }
  }

  // Update alien screen positions
  formation.aliens = formation.aliens.map((alien) => {
    if (!alien.alive) return alien;
    const pos = getAlienScreenPosition(alien, offsetX, formation.offsetY);
    return { ...alien, x: pos.x, y: pos.y };
  });

  return { ...state, formation, formationOffsetX: offsetX, moveTimer: newTimer };
}

/**
 * Update UFO state.
 * @param {object} state - Current game state
 * @param {number} dt - Delta time in ms
 * @returns {object} New state
 */
export function updateUFO(state, dt) {
  const dtSec = dt / 1000;
  let ufo = state.ufo;
  let ufoTimer = state.ufoTimer - dt;

  // Spawn UFO
  if (!ufo && ufoTimer <= 0) {
    const fromLeft = Math.random() < 0.5;
    ufo = {
      x: fromLeft ? -UFO_WIDTH : CANVAS_WIDTH,
      y: UFO_Y_OFFSET,
      width: UFO_WIDTH,
      height: UFO_HEIGHT,
      direction: fromLeft ? 1 : -1,
      score: UFO_SCORES[Math.floor(Math.random() * UFO_SCORES.length)],
    };
    ufoTimer = randomUFOInterval();
  }

  // Move UFO
  if (ufo) {
    ufo = { ...ufo, x: ufo.x + ufo.direction * UFO_SPEED * dtSec };
    // Remove if off-screen
    if ((ufo.direction === 1 && ufo.x > CANVAS_WIDTH) || (ufo.direction === -1 && ufo.x < -UFO_WIDTH)) {
      ufo = null;
    }
  }

  return { ...state, ufo, ufoTimer };
}

/**
 * Check and process all collisions.
 * Returns { state, events } where events describe what happened.
 * @param {object} state - Current game state
 * @param {object} particleSystem - Particle system for effects
 * @returns {{ state: object, events: Array<string> }}
 */
export function processCollisions(state, particleSystem) {
  let { formation, playerBullets, alienBullets, shields, ufo, score, highScore, lives, player } = state;
  const events = [];

  // Update screen positions for collision checks
  const aliveAliens = formation.aliens.map((alien, index) => {
    if (!alien.alive) return null;
    const pos = getAlienScreenPosition(alien, state.formationOffsetX, formation.offsetY);
    return { ...alien, x: pos.x, y: pos.y, index };
  }).filter(Boolean);

  // Player bullets vs aliens
  const remainingPlayerBullets = [];
  for (const bullet of playerBullets) {
    let hit = false;
    for (const alien of aliveAliens) {
      if (bulletHitsAlien(bullet, alien)) {
        formation = removeAlien(formation, alien.index);
        score += alien.score;
        highScore = Math.max(highScore, score);
        events.push('alien_destroyed');
        if (particleSystem) {
          particleSystem.addExplosion(alien.x + alien.width / 2, alien.y + alien.height / 2, alien.color);
        }
        hit = true;
        break;
      }
    }

    // Player bullet vs UFO
    if (!hit && ufo && bulletHitsAlien(bullet, ufo)) {
      score += ufo.score;
      highScore = Math.max(highScore, score);
      events.push('ufo_destroyed');
      if (particleSystem) {
        particleSystem.addUFOExplosion(ufo.x + ufo.width / 2, ufo.y + ufo.height / 2);
        particleSystem.addScorePopup(ufo.x + ufo.width / 2, ufo.y, ufo.score);
      }
      ufo = null;
      hit = true;
    }

    // Player bullet vs shields
    if (!hit) {
      let shieldHit = false;
      shields = shields.map((shield) => {
        const hits = bulletHitsShield(bullet, shield, SHIELD_BLOCK_SIZE);
        if (hits.length > 0) {
          shieldHit = true;
          let damaged = shield;
          for (const h of hits) {
            const hitX = shield.x + h.col * SHIELD_BLOCK_SIZE + SHIELD_BLOCK_SIZE / 2;
            const hitY = shield.y + h.row * SHIELD_BLOCK_SIZE + SHIELD_BLOCK_SIZE / 2;
            damaged = damageShield(damaged, hitX, hitY);
          }
          if (particleSystem) {
            particleSystem.addShieldSparks(bullet.x + bullet.width / 2, bullet.y);
          }
          return damaged;
        }
        return shield;
      });
      if (shieldHit) hit = true;
    }

    if (!hit) {
      remainingPlayerBullets.push(bullet);
    }
  }
  playerBullets = remainingPlayerBullets;

  // Alien bullets vs player
  const remainingAlienBullets = [];
  let playerHit = false;
  for (const bullet of alienBullets) {
    let hit = false;

    // vs shields
    shields = shields.map((shield) => {
      const hits = bulletHitsShield(bullet, shield, SHIELD_BLOCK_SIZE);
      if (hits.length > 0) {
        hit = true;
        let damaged = shield;
        for (const h of hits) {
          const hitX = shield.x + h.col * SHIELD_BLOCK_SIZE + SHIELD_BLOCK_SIZE / 2;
          const hitY = shield.y + h.row * SHIELD_BLOCK_SIZE + SHIELD_BLOCK_SIZE / 2;
          damaged = damageShield(damaged, hitX, hitY);
        }
        if (particleSystem) {
          particleSystem.addShieldSparks(bullet.x + bullet.width / 2, bullet.y + bullet.height);
        }
        return damaged;
      }
      return shield;
    });

    // vs player
    if (!hit && state.invincibleTimer <= 0 && bulletHitsPlayer(bullet, player)) {
      hit = true;
      playerHit = true;
      events.push('player_hit');
      if (particleSystem) {
        particleSystem.addPlayerExplosion(player.x + player.width / 2, player.y + player.height / 2);
      }
    }

    if (!hit) {
      remainingAlienBullets.push(bullet);
    }
  }
  alienBullets = remainingAlienBullets;

  // Aliens reaching bottom
  if (alienReachBottom(aliveAliens, CANVAS_HEIGHT - PLAYER_BOTTOM_OFFSET)) {
    events.push('aliens_reached_bottom');
    lives = 0;
  }

  if (playerHit) {
    lives -= 1;
  }

  return {
    state: {
      ...state,
      formation,
      playerBullets,
      alienBullets,
      shields,
      ufo,
      score,
      highScore,
      lives,
    },
    events,
  };
}
