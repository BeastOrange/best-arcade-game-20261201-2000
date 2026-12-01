// Reproducible staged states for automated screenshots (?shot=start|play|end&seed=N).

import { WIDTH, HEIGHT, COLORS, SCORING } from './config.js';
import { createRng } from './random.js';
import { createWorld, makeShardVertices, spawnParticles, addPopup } from './world.js';

function stepShotParticles(world, dt) {
  for (const pt of world.particles) {
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.life -= dt * 0.5;
  }
}

export function getShotParams() {
  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  if (!shot) return null;
  const seed = Number(params.get('seed') ?? '1') || 1;
  return { shot, seed };
}

export function buildShotState(shot, seed) {
  const rng = createRng(seed);
  const world = createWorld(rng);

  if (shot === 'start') {
    world.time = 1.2;
    // Ambient background motes and shards behind the title screen
    for (let i = 0; i < 6; i++) {
      world.motes.push({
        x: rng.range(70, WIDTH - 70),
        y: rng.range(70, HEIGHT - 70),
        vx: 0,
        vy: 0,
        radius: 9,
        phase: i,
        amp: 0,
        freq: 0,
        baseX: 0,
      });
    }
    for (let i = 0; i < 5; i++) {
      const r = rng.range(13, 16);
      world.shards.push({
        kind: 'normal',
        x: rng.range(60, WIDTH - 60),
        y: rng.range(60, HEIGHT - 60),
        vx: 0,
        vy: 0,
        radius: r,
        angle: rng.range(0, Math.PI * 2),
        spin: 0,
        vertices: makeShardVertices(rng, r, 7),
        grazed: false,
      });
    }
    return { world, mode: 'title', bestScore: 18720 };
  }

  if (shot === 'end') {
    world.time = 42.5;
    world.score = 18720;
    world.wave = 6;
    world.motesCollected = 87;
    world.lives = 0;
    world.combo = 0;
    world.multiplier = 1;
    world.novaReady = false;
    world.waveBannerTimer = 0;
    for (let i = 0; i < 8; i++) {
      const r = rng.range(12, 16);
      world.shards.push({
        kind: i % 3 === 0 ? 'chaser' : 'normal',
        x: rng.range(80, WIDTH - 80),
        y: rng.range(90, HEIGHT - 70),
        vx: 0,
        vy: 0,
        radius: r,
        angle: rng.range(0, Math.PI * 2),
        spin: 0,
        vertices: makeShardVertices(rng, r, 7),
        grazed: false,
      });
    }
    return { world, mode: 'gameover', bestScore: 18720 };
  }

  // Busy mid-game shots
  if (seed === 1) {
    world.time = 18.4;
    world.score = 12450;
    world.wave = 4;
    world.motesCollected = 52;
    world.lives = 2;
    world.combo = 26;
    world.multiplier = 6;
    world.comboTimer = SCORING.COMBO_WINDOW * 0.78;
    world.novaReady = true;
    world.waveBannerTimer = 0;

    world.player.x = 310;
    world.player.y = 325;
    world.player.bank = -0.18;
    for (let i = 0; i < 14; i++) {
      world.player.trail.push({
        x: 310 + i * 3.8,
        y: 335 + i * 9.5,
      });
    }

    // Arc + cluster of glowing sun-motes
    const moteCoords = [
      [345, 240],
      [395, 200],
      [445, 165],
      [215, 195],
      [255, 145],
      [630, 260],
      [680, 225],
      [730, 190],
      [510, 345],
      [815, 315],
    ];
    for (let i = 0; i < moteCoords.length; i++) {
      const [mx, my] = moteCoords[i];
      world.motes.push({
        x: mx,
        y: my,
        vx: 0,
        vy: 130,
        radius: 9.5,
        phase: i * 0.7,
        amp: 0,
        freq: 0,
        baseX: mx,
      });
    }

    // Mix of normal and chaser shards
    const shardSpecs = [
      { kind: 'normal', x: 145, y: 120, r: 15 },
      { kind: 'chaser', x: 245, y: 315, r: 14 },
      { kind: 'normal', x: 425, y: 270, r: 16 },
      { kind: 'chaser', x: 560, y: 170, r: 14 },
      { kind: 'normal', x: 695, y: 385, r: 15 },
      { kind: 'normal', x: 840, y: 145, r: 14 },
      { kind: 'chaser', x: 185, y: 410, r: 13 },
      { kind: 'normal', x: 480, y: 445, r: 15 },
    ];
    for (const sp of shardSpecs) {
      world.shards.push({
        kind: sp.kind,
        x: sp.x,
        y: sp.y,
        vx: 0,
        vy: 170,
        radius: sp.r,
        angle: rng.range(0, Math.PI * 2),
        spin: 0,
        vertices: makeShardVertices(rng, sp.r, 10),
        grazed: false,
      });
    }

    spawnParticles(world, 332, 286, COLORS.MOTE_GLOW, 18, 45, 165, 2, 4.5, 0.6);
    spawnParticles(world, 272, 316, COLORS.GRAZE, 16, 40, 150, 1.8, 3.8, 0.5);
    stepShotParticles(world, 0.16);
    addPopup(world, 336, 258, '+60', COLORS.TEXT_GOLD, 1.15);
    addPopup(world, 248, 274, '+25 GRAZE', COLORS.GRAZE, 1.0);

    return { world, mode: 'playing', bestScore: 18720 };
  }

  // seed !== 1 (e.g. seed=2): Wave 5/6 intense action with splitters + nova ring
  world.time = 29.7;
  world.score = 21840;
  world.wave = 5;
  world.motesCollected = 69;
  world.lives = 3;
  world.combo = 36;
  world.multiplier = 8;
  world.comboTimer = SCORING.COMBO_WINDOW * 0.9;
  world.novaReady = false;
  world.waveBannerTimer = 0;

  world.player.x = 610;
  world.player.y = 310;
  world.player.bank = 0.22;
  for (let i = 0; i < 15; i++) {
    world.player.trail.push({
      x: 610 - i * 4.5,
      y: 320 + i * 9.0,
    });
  }

  world.novaRings.push({
    x: 610,
    y: 310,
    life: 0.55,
    maxLife: 0.65,
  });

  const moteCoords2 = [
    [540, 215],
    [575, 175],
    [610, 135],
    [645, 175],
    [680, 215],
    [220, 260],
    [255, 295],
    [290, 330],
    [820, 240],
  ];
  for (let i = 0; i < moteCoords2.length; i++) {
    const [mx, my] = moteCoords2[i];
    world.motes.push({
      x: mx,
      y: my,
      vx: 0,
      vy: 145,
      radius: 9.5,
      phase: i * 0.6,
      amp: 0,
      freq: 0,
      baseX: mx,
    });
  }

  const shardSpecs2 = [
    { kind: 'splitter', x: 375, y: 210, r: 17 },
    { kind: 'splitter', x: 750, y: 380, r: 17 },
    { kind: 'chaser', x: 525, y: 350, r: 14 },
    { kind: 'chaser', x: 710, y: 245, r: 14 },
    { kind: 'normal', x: 150, y: 170, r: 15 },
    { kind: 'normal', x: 420, y: 420, r: 14 },
    { kind: 'child', x: 320, y: 470, r: 9 },
    { kind: 'child', x: 420, y: 455, r: 9 },
    { kind: 'normal', x: 865, y: 155, r: 15 },
  ];
  for (const sp of shardSpecs2) {
    world.shards.push({
      kind: sp.kind,
      x: sp.x,
      y: sp.y,
      vx: 0,
      vy: 190,
      radius: sp.r,
      angle: rng.range(0, Math.PI * 2),
      spin: 0,
      vertices: makeShardVertices(rng, sp.r, sp.kind === 'splitter' ? 12 : 10),
      grazed: false,
    });
  }

  spawnParticles(world, 610, 270, COLORS.MOTE_GLOW, 18, 45, 165, 2, 4.5, 0.55);
  spawnParticles(world, 560, 330, COLORS.NOVA, 16, 45, 175, 2, 4.2, 0.55);
  stepShotParticles(world, 0.16);
  addPopup(world, 595, 245, '+80', COLORS.TEXT_GOLD, 1.2);
  addPopup(world, 535, 310, '+25 GRAZE', COLORS.GRAZE, 1.0);

  return { world, mode: 'playing', bestScore: 21840 };
}
