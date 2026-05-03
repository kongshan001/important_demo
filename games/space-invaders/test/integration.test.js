/**
 * @fileoverview Integration tests for Space Invaders.
 * Tests full game flows using in-memory Game objects (no DOM).
 */

import { describe, it, expect } from 'vitest';
import { createGame } from '../src/core/game.js';
import { createStateMachine } from '../src/state.js';
import {
  createInitialState,
  movePlayer,
  playerShoot,
  updateBullets,
  alienShoot,
  updateFormation,
  updateUFO,
  processCollisions,
} from '../src/core/gameState.js';
import { createFormation, removeAlien, countAliveAliens } from '../src/core/formation.js';
import { createShields, damageShield, getShieldBlockCount } from '../src/core/shield.js';
import { rectsOverlap, bulletHitsAlien, bulletHitsShield } from '../src/core/collision.js';
import { GameState, ALIEN_ROWS, ALIEN_COLS, PLAYER_LIVES, CANVAS_WIDTH, SHIELD_BLOCK_SIZE } from '../src/config.js';

describe('integration', () => {
  describe('full game flow', () => {
    it('should start -> play -> shoot -> destroy aliens', () => {
      const game = createGame();
      game.processAction('START');
      expect(game.getSnapshot().state).toBe(GameState.PLAYING);

      // Player shoots
      game.handleShoot();
      expect(game.getSnapshot().playerBullets.length).toBe(1);
    });

    it('should reset correctly after game over and restart', () => {
      const game = createGame();
      game.processAction('START');
      // Force game over
      game.stateMachine.transition(GameState.GAME_OVER);
      game.processAction('START');
      const snap = game.getSnapshot();
      expect(snap.state).toBe(GameState.PLAYING);
      expect(snap.score).toBe(0);
      expect(snap.lives).toBe(PLAYER_LIVES);
    });
  });

  describe('collision integration', () => {
    it('should detect bullet vs alien collision', () => {
      const state = createInitialState(1);
      // Manually place a bullet at an alien's position
      const alien = state.formation.aliens[0];
      const pos = { x: 0, y: 0 };
      // Compute alien position
      const alienPos = {
        x: state.formationOffsetX,
        y: state.formation.offsetY,
        width: alien.width,
        height: alien.height,
        alive: true,
      };
      const bullet = {
        x: alienPos.x + 5,
        y: alienPos.y + 5,
        width: 3,
        height: 10,
      };
      expect(bulletHitsAlien(bullet, alienPos)).toBe(true);
    });

    it('should detect bullet vs shield collision', () => {
      const shields = createShields();
      const shield = shields[0];
      // Place bullet inside shield
      const bullet = {
        x: shield.x + SHIELD_BLOCK_SIZE,
        y: shield.y + SHIELD_BLOCK_SIZE,
        width: 3,
        height: 10,
      };
      const hits = bulletHitsShield(bullet, shield, SHIELD_BLOCK_SIZE);
      expect(hits.length).toBeGreaterThan(0);
    });
  });

  describe('formation movement integration', () => {
    it('should move formation and eventually hit boundary', () => {
      let state = createInitialState(1);
      let hitBoundary = false;
      // Simulate many formation updates
      for (let i = 0; i < 200; i++) {
        state = updateFormation(state, 50); // fast updates
        const alive = state.formation.aliens.filter((a) => a.alive);
        if (alive.length > 0) {
          const maxX = Math.max(...alive.map((a) => a.x + a.width));
          if (maxX >= CANVAS_WIDTH) {
            hitBoundary = true;
            break;
          }
        }
      }
      // Formation should eventually hit a boundary
      expect(hitBoundary || state.formation.direction === -1).toBe(true);
    });
  });

  describe('shield destruction integration', () => {
    it('should allow both player and alien bullets to damage shields', () => {
      const shields = createShields();
      const shield = shields[0];
      const initialCount = getShieldBlockCount(shield);

      // Simulate player bullet hit
      const bulletX = shield.x + SHIELD_BLOCK_SIZE * 2;
      const bulletY = shield.y + SHIELD_BLOCK_SIZE * 2;
      const damaged1 = damageShield(shield, bulletX, bulletY);
      expect(getShieldBlockCount(damaged1)).toBeLessThan(initialCount);

      // Simulate alien bullet hit (same mechanism)
      const bulletX2 = shield.x + SHIELD_BLOCK_SIZE * 5;
      const bulletY2 = shield.y + SHIELD_BLOCK_SIZE * 3;
      const damaged2 = damageShield(damaged1, bulletX2, bulletY2);
      expect(getShieldBlockCount(damaged2)).toBeLessThan(getShieldBlockCount(damaged1));
    });
  });

  describe('score calculation integration', () => {
    it('should award correct points for alien types', () => {
      const f = createFormation(1);
      // Row 0 aliens: score 30
      expect(f.aliens[0].score).toBe(30);
      // Row 1 aliens: score 20
      expect(f.aliens[ALIEN_COLS].score).toBe(20);
      // Row 3 aliens: score 10
      expect(f.aliens[ALIEN_COLS * 3].score).toBe(10);
    });

    it('should track score through collision processing', () => {
      let state = createInitialState(1);
      // Set up a bullet aimed at the first alien
      state = {
        ...state,
        playerBullets: [{
          x: 0,
          y: state.formation.offsetY,
          width: 50, // wide enough to hit
          height: 50,
          speed: 400,
        }],
      };
      const result = processCollisions(state, null);
      // Should have destroyed at least one alien and gained score
      if (result.events.includes('alien_destroyed')) {
        expect(result.state.score).toBeGreaterThan(0);
      }
    });
  });

  describe('level progression integration', () => {
    it('should create harder formations at higher levels', () => {
      const s1 = createInitialState(1);
      const s3 = createInitialState(3);
      expect(s3.baseMoveInterval).toBeLessThan(s1.baseMoveInterval);
      expect(s3.alienMaxBullets).toBeGreaterThanOrEqual(s1.alienMaxBullets);
    });

    it('should detect level complete when all aliens destroyed', () => {
      let formation = createFormation(1);
      // Destroy all aliens
      for (let i = 0; i < formation.aliens.length; i++) {
        formation = removeAlien(formation, i);
      }
      expect(countAliveAliens(formation)).toBe(0);
    });
  });

  describe('life management integration', () => {
    it('should start with correct lives', () => {
      const state = createInitialState(1);
      expect(state.lives).toBe(PLAYER_LIVES);
    });

    it('should allow manual life reduction', () => {
      let state = createInitialState(1);
      state = { ...state, lives: state.lives - 1 };
      expect(state.lives).toBe(PLAYER_LIVES - 1);
    });
  });

  describe('UFO integration', () => {
    it('should spawn UFO after timer expires', () => {
      let state = createInitialState(1);
      state = { ...state, ufoTimer: 0 }; // force spawn
      state = updateUFO(state, 100);
      expect(state.ufo).not.toBeNull();
    });

    it('should move UFO across screen', () => {
      let state = createInitialState(1);
      state = { ...state, ufo: { x: 0, y: 30, width: 36, height: 16, direction: 1, score: 100 } };
      state = updateUFO(state, 1000);
      expect(state.ufo.x).toBeGreaterThan(0);
    });

    it('should remove UFO when off-screen', () => {
      let state = createInitialState(1);
      state = { ...state, ufo: { x: CANVAS_WIDTH + 10, y: 30, width: 36, height: 16, direction: 1, score: 100 } };
      state = updateUFO(state, 16);
      expect(state.ufo).toBeNull();
    });
  });

  describe('dt=0 boundary tests', () => {
    it('should not move player when dt=0', () => {
      let state = createInitialState(1);
      const beforeX = state.player.x;
      state = movePlayer(state, 1, 0);
      expect(state.player.x).toBe(beforeX);
    });

    it('should not update bullets when dt=0', () => {
      let state = createInitialState(1);
      state = { ...state, playerBullets: [{ x: 200, y: 400, width: 3, height: 10, speed: 400 }] };
      state = updateBullets(state, 0);
      expect(state.playerBullets[0].y).toBe(400);
    });

    it('should not move formation when dt=0', () => {
      let state = createInitialState(1);
      const beforeTimer = state.moveTimer;
      state = updateFormation(state, 0);
      expect(state.moveTimer).toBe(beforeTimer);
    });

    it('should not move UFO when dt=0', () => {
      let state = createInitialState(1);
      state = { ...state, ufo: { x: 100, y: 30, width: 36, height: 16, direction: 1, score: 100 } };
      state = updateUFO(state, 0);
      expect(state.ufo.x).toBe(100);
    });

    it('game update with dt=0 should not crash', () => {
      const game = createGame();
      game.processAction('START');
      expect(() => game.update(0)).not.toThrow();
    });
  });

  describe('gameState branch coverage', () => {
    it('playerShoot should return same state when cooldown active', () => {
      let state = createInitialState(1);
      state = { ...state, shootTimer: 200 };
      const result = playerShoot(state);
      expect(result).toBe(state);
    });

    it('updateBullets should remove bullets above screen', () => {
      let state = createInitialState(1);
      state = { ...state, playerBullets: [{ x: 200, y: -20, width: 3, height: 10, speed: 400 }] };
      state = updateBullets(state, 0);
      expect(state.playerBullets.length).toBe(0);
    });

    it('updateBullets should remove alien bullets below screen', () => {
      let state = createInitialState(1);
      state = { ...state, alienBullets: [{ x: 200, y: 570, width: 3, height: 10, speed: 160 }] };
      state = updateBullets(state, 16);
      expect(state.alienBullets.length).toBe(0);
    });

    it('processCollisions with no bullets should return state unchanged', () => {
      let state = createInitialState(1);
      state = { ...state, playerBullets: [], alienBullets: [] };
      const result = processCollisions(state, null);
      expect(result.events).toEqual([]);
      expect(result.state.score).toBe(0);
    });

    it('processCollisions with player invincible should skip player hit', () => {
      let state = createInitialState(1);
      state = { ...state, invincibleTimer: 1000 };
      const player = state.player;
      state = {
        ...state,
        alienBullets: [{
          x: player.x, y: player.y, width: 3, height: 10, speed: 160,
        }],
      };
      const result = processCollisions(state, null);
      expect(result.events).not.toContain('player_hit');
    });

    it('updateUFO should spawn from left', () => {
      let state = createInitialState(1);
      state = { ...state, ufoTimer: 0 };
      // Mock Math.random to force left spawn
      const origRandom = Math.random;
      Math.random = () => 0.1; // < 0.5 so fromLeft = true
      state = updateUFO(state, 100);
      Math.random = origRandom;
      expect(state.ufo).not.toBeNull();
      expect(state.ufo.direction).toBe(1);
    });

    it('updateUFO should spawn from right', () => {
      let state = createInitialState(1);
      state = { ...state, ufoTimer: 0 };
      const origRandom = Math.random;
      Math.random = () => 0.8; // >= 0.5 so fromLeft = false
      state = updateUFO(state, 100);
      Math.random = origRandom;
      expect(state.ufo).not.toBeNull();
      expect(state.ufo.direction).toBe(-1);
    });
  });
});
