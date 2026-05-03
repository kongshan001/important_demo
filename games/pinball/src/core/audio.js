/**
 * @fileoverview Audio engine using Web Audio API.
 * Generates synthesized sound effects without external audio files.
 */

import {
  AUDIO_MASTER_VOLUME,
  AUDIO_BUMPER_FREQ, AUDIO_BUMPER_DURATION,
  AUDIO_SLINGSHOT_FREQ, AUDIO_SLINGSHOT_DURATION,
  AUDIO_FLIPPER_FREQ, AUDIO_FLIPPER_DURATION,
  AUDIO_PLUNGER_START_FREQ, AUDIO_PLUNGER_END_FREQ,
  AUDIO_PLUNGER_LAUNCH_FREQ, AUDIO_PLUNGER_LAUNCH_DURATION,
  AUDIO_DRAIN_START_FREQ, AUDIO_DRAIN_END_FREQ, AUDIO_DRAIN_DURATION,
  AUDIO_MILESTONE_FREQS, AUDIO_MILESTONE_NOTE_DURATION,
} from '../config.js';

/**
 * Create an audio engine.
 * @returns {object} Audio engine
 */
export function createAudioEngine() {
  let ctx = null;
  let masterGain = null;
  let plungerOsc = null;
  let plungerGain = null;

  /**
   * Ensure AudioContext is initialized.
   * Must be called from a user gesture handler.
   */
  function ensureContext() {
    if (ctx) return;
    try {
      const AudioContextClass = typeof AudioContext !== 'undefined' ? AudioContext :
        (typeof window !== 'undefined' && window.webkitAudioContext) ? window.webkitAudioContext : null;
      if (!AudioContextClass) return;
      ctx = new AudioContextClass();
      masterGain = ctx.createGain();
      masterGain.gain.value = AUDIO_MASTER_VOLUME;
      masterGain.connect(ctx.destination);
    } catch (e) {
      // Audio not available
    }
  }

  /**
   * Play a simple tone.
   * @param {number} frequency - Frequency in Hz
   * @param {number} duration - Duration in seconds
   * @param {'sine'|'square'|'triangle'|'sawtooth'} [waveform]
   * @param {number} [volume]
   */
  function playTone(frequency, duration, waveform, volume) {
    ensureContext();
    if (!ctx) return;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = waveform || 'sine';
    osc.frequency.value = frequency;
    gain.gain.value = volume || 1;
    gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + duration);
    osc.connect(gain);
    gain.connect(masterGain);
    osc.start(ctx.currentTime);
    osc.stop(ctx.currentTime + duration);
  }

  return {
    /**
     * Initialize audio context (must be called from user gesture).
     */
    init() {
      ensureContext();
    },

    /**
     * Play bumper hit sound (short high tone).
     */
    playBumperHit() {
      playTone(AUDIO_BUMPER_FREQ, AUDIO_BUMPER_DURATION, 'sine', 0.8);
    },

    /**
     * Play slingshot hit sound (medium tone).
     */
    playSlingshotHit() {
      playTone(AUDIO_SLINGSHOT_FREQ, AUDIO_SLINGSHOT_DURATION, 'triangle', 0.6);
    },

    /**
     * Play flipper activation sound (low mechanical tone).
     */
    playFlipper() {
      playTone(AUDIO_FLIPPER_FREQ, AUDIO_FLIPPER_DURATION, 'square', 0.3);
    },

    /**
     * Start plunger charge sound (rising pitch).
     */
    startPlungerCharge() {
      ensureContext();
      if (!ctx) return;

      plungerOsc = ctx.createOscillator();
      plungerGain = ctx.createGain();
      plungerOsc.type = 'sawtooth';
      plungerOsc.frequency.value = AUDIO_PLUNGER_START_FREQ;
      plungerGain.gain.value = 0.2;
      plungerOsc.frequency.linearRampToValueAtTime(
        AUDIO_PLUNGER_END_FREQ,
        ctx.currentTime + 2
      );
      plungerOsc.connect(plungerGain);
      plungerGain.connect(masterGain);
      plungerOsc.start(ctx.currentTime);
    },

    /**
     * Stop plunger charge and play launch sound.
     */
    playPlungerLaunch() {
      if (plungerOsc) {
        try {
          plungerGain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.05);
          plungerOsc.stop(ctx.currentTime + 0.05);
        } catch (e) { /* noop */ }
        plungerOsc = null;
        plungerGain = null;
      }
      playTone(AUDIO_PLUNGER_LAUNCH_FREQ, AUDIO_PLUNGER_LAUNCH_DURATION, 'sine', 0.7);
    },

    /**
     * Play drain sound (descending tone).
     */
    playDrain() {
      ensureContext();
      if (!ctx) return;

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = AUDIO_DRAIN_START_FREQ;
      osc.frequency.linearRampToValueAtTime(
        AUDIO_DRAIN_END_FREQ,
        ctx.currentTime + AUDIO_DRAIN_DURATION
      );
      gain.gain.value = 0.5;
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + AUDIO_DRAIN_DURATION);
      osc.connect(gain);
      gain.connect(masterGain);
      osc.start(ctx.currentTime);
      osc.stop(ctx.currentTime + AUDIO_DRAIN_DURATION);
    },

    /**
     * Play score milestone sound (ascending notes).
     */
    playMilestone() {
      ensureContext();
      if (!ctx) return;

      AUDIO_MILESTONE_FREQS.forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.value = freq;
        gain.gain.value = 0.5;
        gain.gain.exponentialRampToValueAtTime(
          0.01,
          ctx.currentTime + (i + 1) * AUDIO_MILESTONE_NOTE_DURATION
        );
        osc.connect(gain);
        gain.connect(masterGain);
        osc.start(ctx.currentTime + i * AUDIO_MILESTONE_NOTE_DURATION);
        osc.stop(ctx.currentTime + (i + 1) * AUDIO_MILESTONE_NOTE_DURATION);
      });
    },

    /**
     * Clean up audio resources.
     */
    destroy() {
      if (plungerOsc) {
        try {
          plungerOsc.stop();
        } catch (e) { /* noop */ }
        plungerOsc = null;
        plungerGain = null;
      }
      if (ctx) {
        ctx.close();
        ctx = null;
        masterGain = null;
      }
    },
  };
}
