// Entrypoint, game loop, and state machine for LUMEN TIDE.

import { TIMING, WIDTH, HEIGHT } from './config.js';
import { createRng } from './random.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { createWorld, makeShardVertices, updateBackgroundStars, updateWorld } from './world.js';
import { renderFrame } from './render.js';
import { getShotParams, buildShotState } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const input = createInput(canvas);
const audio = createAudio();

let mode = 'title'; // 'title' | 'playing' | 'paused' | 'gameover'
let bestScore = 0;
let sessionSeed = 1;
let world = buildTitleWorld();

function buildTitleWorld() {
  const rng = createRng(2026);
  const w = createWorld(rng);
  for (let i = 0; i < 6; i++) {
    w.motes.push({
      x: rng.range(80, WIDTH - 80),
      y: rng.range(60, HEIGHT - 60),
      vx: 0,
      vy: 42,
      radius: 9,
      phase: i,
      amp: 0,
      freq: 0,
      baseX: 0,
    });
  }
  for (let i = 0; i < 4; i++) {
    const r = rng.range(12, 16);
    w.shards.push({
      kind: 'normal',
      x: rng.range(70, WIDTH - 70),
      y: rng.range(60, HEIGHT - 60),
      vx: 0,
      vy: 64,
      radius: r,
      angle: rng.range(0, Math.PI * 2),
      spin: rng.range(-1.4, 1.4),
      vertices: makeShardVertices(rng, r, 7),
      grazed: false,
    });
  }
  return w;
}

function startNewGame() {
  audio.unlock();
  sessionSeed += 1;
  world = createWorld(createRng(Date.now() ^ sessionSeed));
  mode = 'playing';
  audio.setBassLoop(true);
}

const shotParams = getShotParams();
if (shotParams) {
  const staged = buildShotState(shotParams.shot, shotParams.seed);
  world = staged.world;
  mode = staged.mode;
  bestScore = staged.bestScore;
  renderFrame(ctx, world, mode, bestScore, audio.isMuted());
} else {
  let lastTs = performance.now();

  function tick(now) {
    const dt = Math.min(TIMING.MAX_DT, Math.max(0, (now - lastTs) / 1000));
    lastTs = now;

    if (input.hasAnyGesture()) {
      audio.unlock();
    }

    if (input.consumeAction('KeyM')) {
      audio.toggleMute();
    }

    if (mode === 'title') {
      world.time += dt;
      updateBackgroundStars(world.stars, dt, 0.65);
      for (const m of world.motes) {
        m.y += m.vy * dt;
        if (m.y > HEIGHT + 20) m.y = -20;
      }
      for (const s of world.shards) {
        s.y += s.vy * dt;
        s.angle += s.spin * dt;
        if (s.y > HEIGHT + 25) s.y = -25;
      }
      if (input.consumeAction('Enter') || input.consumeClick()) {
        startNewGame();
      }
    } else if (mode === 'playing') {
      if (input.consumeAction('KeyP')) {
        mode = 'paused';
        audio.setBassLoop(false);
      } else {
        const nextMode = updateWorld(world, input, audio, dt);
        if (nextMode === 'gameover') {
          mode = 'gameover';
          bestScore = Math.max(bestScore, world.score);
          audio.setBassLoop(false);
          audio.playGameOver();
        }
      }
    } else if (mode === 'paused') {
      if (input.consumeAction('KeyP')) {
        mode = 'playing';
        audio.setBassLoop(true);
      }
    } else if (mode === 'gameover') {
      world.time += dt;
      updateBackgroundStars(world.stars, dt, 0.35);
      if (input.consumeAction('Enter') || input.consumeClick()) {
        startNewGame();
      }
    }

    input.endFrame();
    renderFrame(ctx, world, mode, bestScore, audio.isMuted());
    requestAnimationFrame(tick);
  }

  requestAnimationFrame(tick);
}
