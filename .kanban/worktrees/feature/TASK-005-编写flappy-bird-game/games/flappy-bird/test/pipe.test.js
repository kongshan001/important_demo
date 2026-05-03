/**
 * Unit tests for Pipe and PipeManager classes.
 */
import { describe, it, expect } from 'vitest';
import { Pipe, PipeManager } from '../src/core/pipe.js';

describe('Pipe', () => {
  it('should initialize with correct position and gap', () => {
    const pipe = new Pipe(400, 300, 140);
    expect(pipe.x).toBe(400);
    expect(pipe.gapCenter).toBe(300);
    expect(pipe.gapSize).toBe(140);
    expect(pipe.scored).toBe(false);
  });

  it('should scroll left on update', () => {
    const pipe = new Pipe(400, 300, 140);
    pipe.update(1, 150);
    expect(pipe.x).toBe(250);
  });

  it('should be detected as off-screen when past left edge', () => {
    const pipe = new Pipe(-60, 300, 140);
    expect(pipe.isOffScreen()).toBe(true);
  });

  it('should not be off-screen when still visible', () => {
    const pipe = new Pipe(100, 300, 140);
    expect(pipe.isOffScreen()).toBe(false);
  });

  it('should return correct top pipe bounding box', () => {
    const pipe = new Pipe(200, 250, 140);
    const topBox = pipe.getTopPipeBox();
    expect(topBox.x).toBe(200);
    expect(topBox.y).toBe(0);
    expect(topBox.height).toBe(250 - 70); // gapCenter - gapSize/2 = 180
  });

  it('should return correct bottom pipe bounding box', () => {
    const pipe = new Pipe(200, 250, 140);
    const bottomBox = pipe.getBottomPipeBox();
    expect(bottomBox.x).toBe(200);
    expect(bottomBox.y).toBe(250 + 70); // gapCenter + gapSize/2 = 320
  });

  it('should generate valid gap center within canvas bounds', () => {
    // Test indirectly through PipeManager
    const pm = new PipeManager();
    pm._spawnPipe(400, 140);
    expect(pm.pipes.length).toBe(1);
    const pipe = pm.pipes[0];
    // Gap center should be within reasonable bounds
    expect(pipe.gapCenter - pipe.gapSize / 2).toBeGreaterThan(50);
    expect(pipe.gapCenter + pipe.gapSize / 2).toBeLessThan(600 - 60 - 20);
  });
});

describe('PipeManager', () => {
  it('should start with no pipes', () => {
    const pm = new PipeManager();
    expect(pm.pipes.length).toBe(0);
    expect(pm.score).toBe(0);
  });

  it('should generate pipes when update is called', () => {
    const pm = new PipeManager();
    // Run several frames to trigger pipe generation
    for (let i = 0; i < 120; i++) {
      pm.update(1 / 60, 0);
    }
    expect(pm.pipes.length).toBeGreaterThan(0);
  });

  it('should scroll all pipes on update', () => {
    const pm = new PipeManager();
    pm._spawnPipe(400, 140);
    const initialX = pm.pipes[0].x;
    pm.update(1 / 60, 0);
    expect(pm.pipes[0].x).toBeLessThan(initialX);
  });

  it('should recycle off-screen pipes during update', () => {
    const pm = new PipeManager();
    // Place a pipe off-screen to the left
    pm._spawnPipe(-100, 140);
    expect(pm.pipes[0].isOffScreen()).toBe(true);
    // update() filters out off-screen pipes; it may also spawn new ones
    pm.update(1 / 60, 0);
    // The off-screen pipe should be gone (new ones may have been spawned)
    const hasOffscreenPipe = pm.pipes.some(p => p.x === -100);
    expect(hasOffscreenPipe).toBe(false);
  });

  it('should detect when bird passes a pipe for scoring', () => {
    const pm = new PipeManager();
    pm._spawnPipe(50, 140); // pipe at x=50, width=52, so right edge at 102
    const bird = { x: 110 }; // bird is past the pipe
    const scored = pm.checkScore(bird);
    expect(scored).toBe(1);
    expect(pm.pipes[0].scored).toBe(true);
  });

  it('should not re-score an already scored pipe', () => {
    const pm = new PipeManager();
    pm._spawnPipe(50, 140);
    const bird = { x: 110 };
    pm.checkScore(bird);
    const scoredAgain = pm.checkScore(bird);
    expect(scoredAgain).toBe(0);
  });

  it('should not score when bird has not passed pipe', () => {
    const pm = new PipeManager();
    pm._spawnPipe(200, 140);
    const bird = { x: 80 };
    const scored = pm.checkScore(bird);
    expect(scored).toBe(0);
  });

  it('should reset to initial state', () => {
    const pm = new PipeManager();
    pm._spawnPipe(400, 140);
    pm.score = 5;
    pm.reset();
    expect(pm.pipes.length).toBe(0);
    expect(pm.score).toBe(0);
  });
});
