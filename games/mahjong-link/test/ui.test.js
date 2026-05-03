// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { createUI } from '../src/ui.js';
import { GAME_STATE } from '../src/config.js';

function createMockDOM() {
  const elements = {};
  const ids = [
    'level-display', 'score-display', 'timer-display', 'combo-display',
    'hints-left', 'shuffles-left', 'btn-hint', 'btn-shuffle', 'btn-pause', 'btn-reset',
  ];
  for (const id of ids) {
    elements[id] = { textContent: '', disabled: false, addEventListener: vi.fn() };
  }
  return elements;
}

describe('ui.js', () => {
  let ui;
  let mockElements;

  beforeEach(() => {
    mockElements = createMockDOM();
    const origGetElementById = document.getElementById;
    document.getElementById = vi.fn((id) => {
      const elMap = {
        'level-display': mockElements['level-display'],
        'score-display': mockElements['score-display'],
        'timer-display': mockElements['timer-display'],
        'combo-display': mockElements['combo-display'],
        'hints-left': mockElements['hints-left'],
        'shuffles-left': mockElements['shuffles-left'],
        'btn-hint': mockElements['btn-hint'],
        'btn-shuffle': mockElements['btn-shuffle'],
        'btn-pause': mockElements['btn-pause'],
        'btn-reset': mockElements['btn-reset'],
      };
      return elMap[id] || null;
    });
    ui = createUI();
    ui.init();
  });

  describe('init', () => {
    it('should initialize DOM element references', () => {
      expect(document.getElementById).toHaveBeenCalledWith('level-display');
      expect(document.getElementById).toHaveBeenCalledWith('score-display');
    });
  });

  describe('update', () => {
    it('should update level display', () => {
      ui.update({ level: 3, score: 500, timeLeft: 45.3, combo: 2, hintsLeft: 1, shufflesLeft: 0 }, GAME_STATE.PLAYING);
      expect(mockElements['level-display'].textContent).toBe('3');
    });

    it('should update score display', () => {
      ui.update({ level: 1, score: 1200, timeLeft: 60, combo: 0, hintsLeft: 3, shufflesLeft: 2 }, GAME_STATE.PLAYING);
      expect(mockElements['score-display'].textContent).toBe('1200');
    });

    it('should update timer with ceiling', () => {
      ui.update({ level: 1, score: 0, timeLeft: 45.7, combo: 0, hintsLeft: 3, shufflesLeft: 2 }, GAME_STATE.PLAYING);
      expect(mockElements['timer-display'].textContent).toBe('46');
    });

    it('should update combo display', () => {
      ui.update({ level: 1, score: 0, timeLeft: 60, combo: 5, hintsLeft: 3, shufflesLeft: 2 }, GAME_STATE.PLAYING);
      expect(mockElements['combo-display'].textContent).toBe('5');
    });

    it('should disable hint button when no hints left', () => {
      ui.update({ level: 1, score: 0, timeLeft: 60, combo: 0, hintsLeft: 0, shufflesLeft: 2 }, GAME_STATE.PLAYING);
      expect(mockElements['btn-hint'].disabled).toBe(true);
    });

    it('should disable shuffle button when not playing', () => {
      ui.update({ level: 1, score: 0, timeLeft: 60, combo: 0, hintsLeft: 3, shufflesLeft: 2 }, GAME_STATE.PAUSED);
      expect(mockElements['btn-shuffle'].disabled).toBe(true);
    });

    it('should handle null snapshot', () => {
      ui.update(null, GAME_STATE.READY);
      expect(mockElements['score-display'].textContent).toBe('0');
      expect(mockElements['timer-display'].textContent).toBe('180');
    });
  });

  describe('bindButtons', () => {
    it('should bind click handlers to buttons', () => {
      const mockGame = { processAction: vi.fn() };
      ui.bindButtons(mockGame);
      expect(mockElements['btn-hint'].addEventListener).toHaveBeenCalledWith('click', expect.any(Function));
      expect(mockElements['btn-shuffle'].addEventListener).toHaveBeenCalledWith('click', expect.any(Function));
      expect(mockElements['btn-pause'].addEventListener).toHaveBeenCalledWith('click', expect.any(Function));
      expect(mockElements['btn-reset'].addEventListener).toHaveBeenCalledWith('click', expect.any(Function));
    });
  });
});
