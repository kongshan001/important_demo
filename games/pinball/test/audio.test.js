/**
 * @fileoverview Unit tests for audio engine.
 * Audio tests verify the API structure since Web Audio API
 * is not available in Node.js test environment.
 */

import { describe, it, expect } from 'vitest';
import { createAudioEngine } from '../src/core/audio.js';

describe('createAudioEngine', () => {
  it('creates an audio engine with all methods', () => {
    const audio = createAudioEngine();
    expect(typeof audio.init).toBe('function');
    expect(typeof audio.playBumperHit).toBe('function');
    expect(typeof audio.playSlingshotHit).toBe('function');
    expect(typeof audio.playFlipper).toBe('function');
    expect(typeof audio.startPlungerCharge).toBe('function');
    expect(typeof audio.playPlungerLaunch).toBe('function');
    expect(typeof audio.playDrain).toBe('function');
    expect(typeof audio.playMilestone).toBe('function');
    expect(typeof audio.destroy).toBe('function');
  });

  it('init does not throw without AudioContext', () => {
    const audio = createAudioEngine();
    expect(() => audio.init()).not.toThrow();
  });

  it('playBumperHit does not throw without AudioContext', () => {
    const audio = createAudioEngine();
    expect(() => audio.playBumperHit()).not.toThrow();
  });

  it('playSlingshotHit does not throw without AudioContext', () => {
    const audio = createAudioEngine();
    expect(() => audio.playSlingshotHit()).not.toThrow();
  });

  it('playFlipper does not throw without AudioContext', () => {
    const audio = createAudioEngine();
    expect(() => audio.playFlipper()).not.toThrow();
  });

  it('startPlungerCharge does not throw without AudioContext', () => {
    const audio = createAudioEngine();
    expect(() => audio.startPlungerCharge()).not.toThrow();
  });

  it('playPlungerLaunch does not throw without AudioContext', () => {
    const audio = createAudioEngine();
    expect(() => audio.playPlungerLaunch()).not.toThrow();
  });

  it('playDrain does not throw without AudioContext', () => {
    const audio = createAudioEngine();
    expect(() => audio.playDrain()).not.toThrow();
  });

  it('playMilestone does not throw without AudioContext', () => {
    const audio = createAudioEngine();
    expect(() => audio.playMilestone()).not.toThrow();
  });

  it('destroy does not throw', () => {
    const audio = createAudioEngine();
    expect(() => audio.destroy()).not.toThrow();
  });

  it('can call multiple sound methods in sequence', () => {
    const audio = createAudioEngine();
    expect(() => {
      audio.init();
      audio.playBumperHit();
      audio.playSlingshotHit();
      audio.playFlipper();
      audio.playDrain();
      audio.playMilestone();
    }).not.toThrow();
  });
});
