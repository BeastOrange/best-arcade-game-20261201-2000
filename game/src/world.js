// World simulation: entities, wave progression, spawning patterns, collisions, graze, combo, and nova.

import { WIDTH, HEIGHT, PLAYER, SCORING, TIMING, COLORS } from './config.js';
import { clamp, distSq } from './random.js';

export function makeShardVertices(rng, radius, spikes = 10) {
  const verts = [];
  const count = spikes % 2 === 0 ? spikes : spikes + 1;
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2 + rng.range(-0.14, 0.14);
    const jitter = i % 2 === 0 ? rng.range(0.95, 1.25) : rng.range(0.45, 0.68);
    verts.push({
      x: Math.cos(angle) * radius * jitter,
      y: Math.sin(angle) * radius * jitter,
    });
  }
  return verts;
}

export function createStars(rng) {
  const layers = [
    { count: 55, speed: 18, size: 1.1, alpha: 0.45, color: '#9ec5ff' },
    { count: 40, speed: 42, size: 1.6, alpha: 0.7, color: '#d6e9ff' },
    { count: 22, speed: 84, size: 2.2, alpha: 0.9, color: '#fff3d1' },
  ];
  const stars = [];
  for (const layer of layers) {
    for (let i = 0; i < layer.count; i++) {
      stars.push({
        x: rng.range(0, WIDTH),
        y: rng.range(0, HEIGHT),
        speed: layer.speed,
        size: layer.size,
        alpha: layer.alpha * rng.range(0.65, 1.0),
        color: layer.color,
        phase: rng.range(0, Math.PI * 2),
      });
    }
  }
  return stars;
}

export function createWorld(rng) {
  return {
    rng,
    time: 0,
    score: 0,
    motesCollected: 0,
    wave: 1,
    lives: PLAYER.MAX_LIVES,
    combo: 0,
    comboTimer: 0,
    multiplier: 1,
    novaReady: true,
    novaRings: [],
    invulnTimer: 0,
    hitFlash: 0,
    shakeTimer: 0,
    shakeStrength: 0,
    waveBannerTimer: TIMING.WAVE_BANNER_DURATION,
    waveBannerText: 'WAVE 1',
    waveSubText: 'SALVAGE FIELD ACTIVE',
    moteSpawnTimer: 0.4,
    shardSpawnTimer: 0.9,
    player: {
      x: PLAYER.START_X,
      y: PLAYER.START_Y,
      vx: 0,
      vy: 0,
      radius: PLAYER.RADIUS,
      bank: 0,
      trail: [],
    },
    stars: createStars(rng),
    motes: [],
    shards: [],
    particles: [],
    popups: [],
  };
}

export function computeMultiplier(combo) {
  return Math.min(SCORING.MAX_MULTIPLIER, 1 + Math.floor(combo / SCORING.COMBO_STEP));
}

export function spawnParticles(world, x, y, color, count, speedMin, speedMax, sizeMin = 1.8, sizeMax = 4.2, life = 0.55) {
  const { rng, particles } = world;
  for (let i = 0; i < count; i++) {
    const angle = rng.range(0, Math.PI * 2);
    const speed = rng.range(speedMin, speedMax);
    particles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      size: rng.range(sizeMin, sizeMax),
      color,
      life,
      maxLife: life,
    });
  }
}

export function addPopup(world, x, y, text, color, scale = 1) {
  world.popups.push({
    x: clamp(x, 60, WIDTH - 60),
    y: clamp(y, 55, HEIGHT - 40),
    vy: -42,
    text,
    color,
    scale,
    life: 0.95,
    maxLife: 0.95,
  });
}

function spawnMotePattern(world) {
  const { rng, motes, wave } = world;
  const speed = 105 + Math.min(wave - 1, 8) * 10;
  const pattern = rng.int(0, 3);
  const centerX = rng.range(90, WIDTH - 90);

  if (pattern === 0) {
    // Sine wave ribbon of 5 motes
    const count = 5;
    for (let i = 0; i < count; i++) {
      const offset = (i - 2) * 28;
      motes.push({
        x: clamp(centerX + offset, 40, WIDTH - 40),
        y: -20 - i * 32,
        vx: 0,
        vy: speed,
        radius: 9,
        phase: i * 0.7,
        amp: 26,
        freq: 2.6,
        baseX: clamp(centerX + offset, 40, WIDTH - 40),
      });
    }
  } else if (pattern === 1) {
    // Chevron V formation
    const offsets = [
      { dx: 0, dy: 0 },
      { dx: -34, dy: -28 },
      { dx: 34, dy: -28 },
      { dx: -68, dy: -56 },
      { dx: 68, dy: -56 },
    ];
    for (const o of offsets) {
      const x = clamp(centerX + o.dx, 38, WIDTH - 38);
      motes.push({
        x,
        y: -22 + o.dy,
        vx: 0,
        vy: speed * 1.05,
        radius: 9,
        phase: rng.range(0, Math.PI * 2),
        amp: 8,
        freq: 2.0,
        baseX: x,
      });
    }
  } else if (pattern === 2) {
    // Twin vertical streams
    const spread = rng.range(90, 170);
    const leftX = clamp(centerX - spread * 0.5, 42, WIDTH - 42);
    const rightX = clamp(centerX + spread * 0.5, 42, WIDTH - 42);
    for (let i = 0; i < 3; i++) {
      motes.push({
        x: leftX,
        y: -20 - i * 38,
        vx: 0,
        vy: speed,
        radius: 9,
        phase: i * 0.5,
        amp: 12,
        freq: 2.2,
        baseX: leftX,
      });
      motes.push({
        x: rightX,
        y: -20 - i * 38,
        vx: 0,
        vy: speed,
        radius: 9,
        phase: i * 0.5 + Math.PI,
        amp: 12,
        freq: 2.2,
        baseX: rightX,
      });
    }
  } else {
    // Diamond cluster
    const offsets = [
      { dx: 0, dy: 0 },
      { dx: -30, dy: -26 },
      { dx: 30, dy: -26 },
      { dx: 0, dy: -52 },
    ];
    for (const o of offsets) {
      const x = clamp(centerX + o.dx, 38, WIDTH - 38);
      motes.push({
        x,
        y: -22 + o.dy,
        vx: 0,
        vy: speed * 0.95,
        radius: 9.5,
        phase: 0,
        amp: 0,
        freq: 0,
        baseX: x,
      });
    }
  }
}

function spawnShard(world) {
  const { rng, shards, wave } = world;
  const speedScale = 1 + (wave - 1) * 0.13;
  const roll = rng.next();

  let kind = 'normal';
  if (wave >= 5 && roll < 0.22) {
    kind = 'splitter';
  } else if (wave >= 3 && roll < 0.48) {
    kind = 'chaser';
  }

  const radius = kind === 'splitter' ? 17 : kind === 'chaser' ? 13 : rng.range(12, 16);
  const x = rng.range(36, WIDTH - 36);
  const vy =
    kind === 'chaser'
      ? rng.range(135, 170) * speedScale
      : kind === 'splitter'
        ? rng.range(120, 155) * speedScale
        : rng.range(145, 205) * speedScale;
  const vx = kind === 'normal' ? rng.range(-38, 38) : 0;

  shards.push({
    kind,
    x,
    y: -radius - 12,
    vx,
    vy,
    gravity: 0,
    radius,
    angle: rng.range(0, Math.PI * 2),
    spin: rng.range(-2.4, 2.4),
    vertices: makeShardVertices(rng, radius, kind === 'splitter' ? 12 : 10),
    grazed: false,
    splitDone: false,
  });
}

export function triggerNova(world, audio) {
  if (!world.novaReady) return false;
  world.novaReady = false;
  const cleared = world.shards.length;
  const bonus = cleared * SCORING.NOVA_PER_SHARD;
  world.score += bonus;

  for (const s of world.shards) {
    spawnParticles(world, s.x, s.y, COLORS.NOVA, 12, 60, 230, 2, 4.5, 0.55);
  }
  world.shards.length = 0;

  world.novaRings.push({
    x: world.player.x,
    y: world.player.y,
    life: TIMING.NOVA_RING_DURATION,
    maxLife: TIMING.NOVA_RING_DURATION,
  });

  if (bonus > 0) {
    addPopup(world, world.player.x, world.player.y - 24, `NOVA +${bonus}`, COLORS.NOVA, 1.25);
  } else {
    addPopup(world, world.player.x, world.player.y - 24, 'NOVA BURST', COLORS.NOVA, 1.15);
  }
  audio.playNova();
  return true;
}

export function updateBackgroundStars(stars, dt, speedFactor = 1) {
  for (const s of stars) {
    s.y += s.speed * speedFactor * dt;
    if (s.y > HEIGHT + 4) {
      s.y = -4;
    }
  }
}

export function updateWorld(world, input, audio, dt) {
  world.time += dt;

  // Timers
  if (world.comboTimer > 0) {
    world.comboTimer = Math.max(0, world.comboTimer - dt);
    if (world.comboTimer === 0) {
      world.combo = 0;
      world.multiplier = 1;
    }
  }
  if (world.invulnTimer > 0) world.invulnTimer = Math.max(0, world.invulnTimer - dt);
  if (world.hitFlash > 0) world.hitFlash = Math.max(0, world.hitFlash - dt);
  if (world.shakeTimer > 0) world.shakeTimer = Math.max(0, world.shakeTimer - dt);
  if (world.waveBannerTimer > 0) world.waveBannerTimer = Math.max(0, world.waveBannerTimer - dt);

  updateBackgroundStars(world.stars, dt, 1 + (world.wave - 1) * 0.08);

  // Player movement
  const p = world.player;
  const prevX = p.x;
  const prevY = p.y;
  const move = input.getMoveVector();
  const mouseTarget = input.getMouseTarget();

  if (move.dx !== 0 || move.dy !== 0) {
    p.x += move.dx * PLAYER.SPEED * dt;
    p.y += move.dy * PLAYER.SPEED * dt;
  } else if (mouseTarget) {
    const ease = 1 - Math.exp(-PLAYER.MOUSE_EASE * dt);
    p.x += (mouseTarget.x - p.x) * ease;
    p.y += (mouseTarget.y - p.y) * ease;
  }

  p.x = clamp(p.x, PLAYER.MARGIN_X, WIDTH - PLAYER.MARGIN_X);
  p.y = clamp(p.y, PLAYER.MARGIN_TOP, HEIGHT - PLAYER.MARGIN_BOTTOM);
  p.vx = (p.x - prevX) / Math.max(dt, 0.001);
  p.vy = (p.y - prevY) / Math.max(dt, 0.001);
  const targetBank = clamp(p.vx / 480, -0.42, 0.42);
  p.bank += (targetBank - p.bank) * Math.min(1, dt * 12);

  p.trail.unshift({ x: p.x, y: p.y + 10 });
  if (p.trail.length > PLAYER.TRAIL_MAX) p.trail.pop();

  if (world.rng.chance(0.7)) {
    world.particles.push({
      x: p.x + world.rng.range(-3, 3),
      y: p.y + 13,
      vx: world.rng.range(-18, 18),
      vy: world.rng.range(60, 115),
      size: world.rng.range(1.5, 3.0),
      color: COLORS.SHIP_TRAIL,
      life: 0.24,
      maxLife: 0.24,
    });
  }

  // Nova
  if (input.consumeAction('Space')) {
    triggerNova(world, audio);
  }

  // Spawners
  world.moteSpawnTimer -= dt;
  if (world.moteSpawnTimer <= 0) {
    spawnMotePattern(world);
    world.moteSpawnTimer = Math.max(1.05, 2.25 - (world.wave - 1) * 0.14);
  }

  world.shardSpawnTimer -= dt;
  if (world.shardSpawnTimer <= 0) {
    spawnShard(world);
    const waveRamp = Math.max(0.24, 0.85 - (world.wave - 1) * 0.075);
    world.shardSpawnTimer = waveRamp * world.rng.range(0.75, 1.2);
  }

  // Update motes & collect
  for (let i = world.motes.length - 1; i >= 0; i--) {
    const m = world.motes[i];
    m.y += m.vy * dt;
    if (m.amp > 0) {
      m.x = clamp(m.baseX + Math.sin(world.time * m.freq + m.phase) * m.amp, 24, WIDTH - 24);
    }
    const collectDist = p.radius + m.radius + 5;
    if (distSq(p.x, p.y, m.x, m.y) <= collectDist * collectDist) {
      world.motesCollected += 1;
      world.combo = world.comboTimer > 0 ? world.combo + 1 : 1;
      world.comboTimer = SCORING.COMBO_WINDOW;
      world.multiplier = computeMultiplier(world.combo);
      const pts = SCORING.MOTE_BASE * world.multiplier;
      world.score += pts;

      spawnParticles(world, m.x, m.y, COLORS.MOTE_GLOW, 10, 45, 165, 2, 4, 0.45);
      addPopup(world, m.x, m.y - 10, `+${pts}`, COLORS.TEXT_GOLD, world.multiplier >= 4 ? 1.1 : 0.95);
      audio.playCollect(world.combo);

      const nextWave = Math.floor(world.motesCollected / SCORING.MOTES_PER_WAVE) + 1;
      if (nextWave > world.wave) {
        world.wave = nextWave;
        world.novaReady = true;
        world.waveBannerTimer = TIMING.WAVE_BANNER_DURATION;
        world.waveBannerText = `WAVE ${world.wave}`;
        world.waveSubText =
          world.wave === 3
            ? 'CHASER SHARDS INBOUND'
            : world.wave === 5
              ? 'SPLITTER SHARDS INBOUND'
              : 'NOVA RECHARGED';
        audio.playWaveUp();
      }
      world.motes.splice(i, 1);
      continue;
    }
    if (m.y > HEIGHT + 24) {
      world.motes.splice(i, 1);
    }
  }

  // Update shards, graze & collisions
  for (let i = world.shards.length - 1; i >= 0; i--) {
    const s = world.shards[i];
    if (s.kind === 'chaser') {
      const dx = p.x - s.x;
      const desiredVx = clamp(dx * 1.4, -135, 135);
      s.vx += (desiredVx - s.vx) * Math.min(1, dt * 2.2);
    }
    if (s.gravity) {
      s.vy += s.gravity * dt;
    }
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    s.angle += s.spin * dt;

    if (s.x < 16) {
      s.x = 16;
      s.vx = Math.abs(s.vx);
    } else if (s.x > WIDTH - 16) {
      s.x = WIDTH - 16;
      s.vx = -Math.abs(s.vx);
    }

    // Splitter fracture when passing the bottom edge
    if (s.kind === 'splitter' && !s.splitDone && s.y >= HEIGHT - 4) {
      s.splitDone = true;
      spawnParticles(world, s.x, HEIGHT - 6, COLORS.SHARD_SPLITTER, 14, 60, 200, 2, 4.5, 0.5);
      for (const dir of [-1, 1]) {
        const childRadius = 9;
        world.shards.push({
          kind: 'child',
          x: clamp(s.x + dir * 10, 20, WIDTH - 20),
          y: HEIGHT - 8,
          vx: dir * world.rng.range(125, 175),
          vy: -world.rng.range(240, 295),
          gravity: 225,
          radius: childRadius,
          angle: world.rng.range(0, Math.PI * 2),
          spin: dir * 5.2,
          vertices: makeShardVertices(world.rng, childRadius, 6),
          grazed: false,
          splitDone: true,
        });
      }
      world.shards.splice(i, 1);
      continue;
    }

    const d2 = distSq(p.x, p.y, s.x, s.y);
    const hitDist = p.radius + s.radius - 3;
    const grazeDist = p.radius + s.radius + SCORING.GRAZE_DISTANCE;

    if (d2 <= hitDist * hitDist) {
      if (world.invulnTimer <= 0) {
        world.lives -= 1;
        world.combo = 0;
        world.comboTimer = 0;
        world.multiplier = 1;
        world.invulnTimer = PLAYER.INVULN_DURATION;
        world.hitFlash = TIMING.HIT_FLASH_DURATION;
        world.shakeTimer = TIMING.SHAKE_DURATION;
        world.shakeStrength = 10;
        spawnParticles(world, p.x, p.y, COLORS.SHARD_FILL, 22, 80, 280, 2.5, 5, 0.6);
        spawnParticles(world, s.x, s.y, '#ffffff', 10, 50, 180, 1.5, 3, 0.4);
        audio.playHit();
        world.shards.splice(i, 1);
        if (world.lives <= 0) {
          return 'gameover';
        }
        continue;
      }
    } else if (!s.grazed && d2 <= grazeDist * grazeDist) {
      s.grazed = true;
      world.score += SCORING.GRAZE_POINTS;
      spawnParticles(world, (p.x + s.x) * 0.5, (p.y + s.y) * 0.5, COLORS.GRAZE, 8, 40, 150, 1.5, 3.2, 0.35);
      addPopup(world, p.x, p.y - 20, `+${SCORING.GRAZE_POINTS} GRAZE`, COLORS.GRAZE, 0.95);
      audio.playGraze();
    }

    if (s.y > HEIGHT + 36) {
      world.shards.splice(i, 1);
    }
  }

  // Particles
  for (let i = world.particles.length - 1; i >= 0; i--) {
    const pt = world.particles[i];
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.vx *= Math.pow(0.25, dt);
    pt.vy *= Math.pow(0.25, dt);
    pt.life -= dt;
    if (pt.life <= 0) world.particles.splice(i, 1);
  }

  // Popups
  for (let i = world.popups.length - 1; i >= 0; i--) {
    const pop = world.popups[i];
    pop.y += pop.vy * dt;
    pop.life -= dt;
    if (pop.life <= 0) world.popups.splice(i, 1);
  }

  // Nova rings
  for (let i = world.novaRings.length - 1; i >= 0; i--) {
    const ring = world.novaRings[i];
    ring.life -= dt;
    if (ring.life <= 0) world.novaRings.splice(i, 1);
  }

  return 'playing';
}
