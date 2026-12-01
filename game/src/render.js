// Pure canvas 2D renderer for LUMEN TIDE (background, entities, HUD, overlays).

import { WIDTH, HEIGHT, COLORS, FOOTER_TEXT, SCORING, TIMING } from './config.js';

const FONT_UI = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';
const FONT_MONO = '"Consolas", "SFMono-Regular", ui-monospace, monospace';

export function renderFrame(ctx, world, mode, bestScore, muted = false) {
  ctx.save();

  // Screen shake when hit
  if (world.shakeTimer > 0 && mode === 'playing') {
    const mag = world.shakeStrength * (world.shakeTimer / TIMING.SHAKE_DURATION);
    const sx = Math.sin(world.time * 73) * mag;
    const sy = Math.cos(world.time * 97) * mag;
    ctx.translate(sx, sy);
  }

  drawBackdrop(ctx, world);

  if (mode === 'title') {
    drawTitleBackdropEntities(ctx, world);
    drawTitleScreen(ctx, world.time, bestScore);
    ctx.restore();
    return;
  }

  // Gameplay entities
  drawNovaRings(ctx, world.novaRings);
  drawShipTrail(ctx, world.player);
  drawMotes(ctx, world.motes, world.time);
  drawShards(ctx, world.shards, world.time);
  drawPlayer(ctx, world.player, world.invulnTimer, world.time);
  drawParticles(ctx, world.particles);
  drawPopups(ctx, world.popups);

  if (world.hitFlash > 0) {
    const alpha = 0.42 * (world.hitFlash / TIMING.HIT_FLASH_DURATION);
    ctx.fillStyle = `rgba(255, 36, 72, ${alpha.toFixed(3)})`;
    ctx.fillRect(-16, -16, WIDTH + 32, HEIGHT + 32);
  }

  drawHud(ctx, world, muted);

  if (mode === 'playing' && world.waveBannerTimer > 0) {
    drawWaveBanner(ctx, world);
  } else if (mode === 'paused') {
    drawPauseOverlay(ctx);
  } else if (mode === 'gameover') {
    drawGameOverOverlay(ctx, world, bestScore);
  }

  ctx.restore();
}

function drawBackdrop(ctx, world) {
  const grad = ctx.createLinearGradient(0, 0, 0, HEIGHT);
  grad.addColorStop(0, COLORS.BG_TOP);
  grad.addColorStop(1, COLORS.BG_BOTTOM);
  ctx.fillStyle = grad;
  ctx.fillRect(-16, -16, WIDTH + 32, HEIGHT + 32);

  // Soft drifting nebula blooms
  const drift = world.time * 6;
  drawNebula(ctx, 210 + Math.sin(drift * 0.04) * 30, 150, 260, COLORS.NEBULA_CYAN);
  drawNebula(ctx, 730 + Math.cos(drift * 0.03) * 35, 340, 310, COLORS.NEBULA_MAGENTA);
  drawNebula(ctx, 480, 250 + Math.sin(drift * 0.025) * 25, 220, COLORS.NEBULA_AMBER);

  // Subtle horizontal salvage lane grid lines
  ctx.strokeStyle = 'rgba(110, 175, 255, 0.045)';
  ctx.lineWidth = 1;
  for (let x = 120; x < WIDTH; x += 120) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, HEIGHT);
    ctx.stroke();
  }

  // Parallax starfield
  for (const s of world.stars) {
    const twinkle = 0.75 + 0.25 * Math.sin(world.time * 2.4 + s.phase);
    ctx.globalAlpha = s.alpha * twinkle;
    ctx.fillStyle = s.color;
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawNebula(ctx, x, y, radius, color) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, radius);
  g.addColorStop(0, color);
  g.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
}

function drawTitleBackdropEntities(ctx, world) {
  ctx.save();
  ctx.globalAlpha = 0.45;
  drawMotes(ctx, world.motes, world.time);
  drawShards(ctx, world.shards, world.time);
  ctx.restore();
}

function drawNovaRings(ctx, rings) {
  for (const r of rings) {
    const progress = 1 - r.life / r.maxLife;
    const radius = 24 + progress * 980;
    const alpha = Math.max(0, 1 - progress);
    ctx.save();
    ctx.strokeStyle = COLORS.NOVA;
    ctx.globalAlpha = alpha * 0.9;
    ctx.lineWidth = 8 * (1 - progress) + 2;
    ctx.shadowColor = COLORS.NOVA;
    ctx.shadowBlur = 24;
    ctx.beginPath();
    ctx.arc(r.x, r.y, radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}

function drawShipTrail(ctx, player) {
  const trail = player.trail;
  if (trail.length < 2) return;
  ctx.save();
  for (let i = 1; i < trail.length; i++) {
    const a = trail[i - 1];
    const b = trail[i];
    const t = 1 - i / trail.length;
    ctx.strokeStyle = COLORS.SHIP_TRAIL;
    ctx.globalAlpha = t * 0.5;
    ctx.lineWidth = t * 7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
  }
  ctx.restore();
}

function drawPlayer(ctx, player, invulnTimer, time) {
  if (invulnTimer > 0 && Math.floor(invulnTimer * 14) % 2 === 1) {
    return;
  }
  ctx.save();
  ctx.translate(player.x, player.y);
  ctx.rotate(player.bank);

  // Invulnerability shield halo
  if (invulnTimer > 0) {
    ctx.strokeStyle = 'rgba(15, 245, 255, 0.55)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(0, 0, 21, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Thruster glow
  const flicker = 7 + Math.sin(time * 48) * 3;
  const flame = ctx.createLinearGradient(0, 10, 0, 14 + flicker);
  flame.addColorStop(0, '#ffffff');
  flame.addColorStop(0.5, '#00e5ff');
  flame.addColorStop(1, 'rgba(0, 229, 255, 0)');
  ctx.fillStyle = flame;
  ctx.beginPath();
  ctx.moveTo(-4.5, 10);
  ctx.lineTo(4.5, 10);
  ctx.lineTo(0, 15 + flicker);
  ctx.closePath();
  ctx.fill();

  // Outer wing silhouette
  ctx.shadowColor = COLORS.SHIP_FILL;
  ctx.shadowBlur = 16;
  ctx.fillStyle = COLORS.SHIP_WING;
  ctx.beginPath();
  ctx.moveTo(0, -17);
  ctx.lineTo(14, 12);
  ctx.lineTo(5, 8);
  ctx.lineTo(0, 13);
  ctx.lineTo(-5, 8);
  ctx.lineTo(-14, 12);
  ctx.closePath();
  ctx.fill();

  // Primary bright hull
  ctx.fillStyle = COLORS.SHIP_FILL;
  ctx.beginPath();
  ctx.moveTo(0, -17);
  ctx.lineTo(8.5, 9);
  ctx.lineTo(0, 5);
  ctx.lineTo(-8.5, 9);
  ctx.closePath();
  ctx.fill();

  // Core cockpit highlight
  ctx.shadowBlur = 0;
  ctx.fillStyle = COLORS.SHIP_CORE;
  ctx.beginPath();
  ctx.moveTo(0, -9);
  ctx.lineTo(3.2, 2);
  ctx.lineTo(0, 0);
  ctx.lineTo(-3.2, 2);
  ctx.closePath();
  ctx.fill();

  ctx.restore();
}

function drawMotes(ctx, motes, time) {
  for (const m of motes) {
    const pulse = 1 + 0.12 * Math.sin(time * 7 + m.phase);
    ctx.save();
    ctx.translate(m.x, m.y);

    // Outer halo
    const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, m.radius * 2.2 * pulse);
    glow.addColorStop(0, 'rgba(255, 224, 102, 0.85)');
    glow.addColorStop(0.45, 'rgba(255, 178, 36, 0.32)');
    glow.addColorStop(1, 'rgba(255, 178, 36, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, m.radius * 2.2 * pulse, 0, Math.PI * 2);
    ctx.fill();

    // Gold disc
    ctx.fillStyle = COLORS.MOTE_GLOW;
    ctx.beginPath();
    ctx.arc(0, 0, m.radius * 0.85, 0, Math.PI * 2);
    ctx.fill();

    // Crisp rim
    ctx.strokeStyle = COLORS.MOTE_RING;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(0, 0, m.radius * pulse, 0, Math.PI * 2);
    ctx.stroke();

    // Hot white-gold center
    ctx.fillStyle = COLORS.MOTE_CORE;
    ctx.beginPath();
    ctx.arc(-1.5, -1.5, m.radius * 0.36, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }
}

function drawShards(ctx, shards, time) {
  for (const s of shards) {
    ctx.save();
    ctx.translate(s.x, s.y);
    ctx.rotate(s.angle);

    let fill = COLORS.SHARD_FILL;
    let edge = COLORS.SHARD_EDGE;
    if (s.kind === 'chaser') {
      fill = COLORS.SHARD_CHASER;
      edge = '#ffd089';
    } else if (s.kind === 'splitter') {
      fill = COLORS.SHARD_SPLITTER;
      edge = '#ff94ff';
    } else if (s.kind === 'child') {
      fill = COLORS.SHARD_SPLIT_CHILD;
      edge = '#ffc2d4';
    }

    ctx.shadowColor = fill;
    ctx.shadowBlur = s.kind === 'splitter' ? 18 : 12;
    ctx.fillStyle = fill;
    ctx.strokeStyle = edge;
    ctx.lineWidth = 1.8;

    ctx.beginPath();
    s.vertices.forEach((v, idx) => {
      if (idx === 0) ctx.moveTo(v.x, v.y);
      else ctx.lineTo(v.x, v.y);
    });
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Inner core detail
    ctx.shadowBlur = 0;
    ctx.fillStyle = 'rgba(18, 4, 16, 0.72)';
    ctx.beginPath();
    const coreR = s.radius * (0.36 + 0.05 * Math.sin(time * 9));
    ctx.arc(0, 0, coreR, 0, Math.PI * 2);
    ctx.fill();

    if (s.kind === 'chaser') {
      ctx.fillStyle = '#fff0c2';
      ctx.beginPath();
      ctx.arc(0, 0, 2.5, 0, Math.PI * 2);
      ctx.fill();
    } else if (s.kind === 'splitter') {
      ctx.strokeStyle = '#ffd1ff';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(-s.radius * 0.55, 0);
      ctx.lineTo(s.radius * 0.55, 0);
      ctx.stroke();
    }

    ctx.restore();
  }
}

function drawParticles(ctx, particles) {
  for (const pt of particles) {
    const alpha = Math.max(0, pt.life / pt.maxLife);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = pt.color;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, pt.size * (0.4 + 0.6 * alpha), 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawPopups(ctx, popups) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const pop of popups) {
    const alpha = Math.min(1, (pop.life / pop.maxLife) * 1.4);
    ctx.globalAlpha = alpha;
    ctx.font = `700 ${Math.round(14 * pop.scale)}px ${FONT_UI}`;
    ctx.fillStyle = '#04060d';
    ctx.fillText(pop.text, pop.x + 1, pop.y + 1);
    ctx.fillStyle = pop.color;
    ctx.fillText(pop.text, pop.x, pop.y);
  }
  ctx.restore();
}

function drawMiniShip(ctx, x, y, active) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = active ? COLORS.SHIP_FILL : 'rgba(139, 163, 199, 0.25)';
  ctx.strokeStyle = active ? '#b8ffff' : 'rgba(139, 163, 199, 0.4)';
  ctx.lineWidth = 1.2;
  if (active) {
    ctx.shadowColor = COLORS.SHIP_FILL;
    ctx.shadowBlur = 8;
  }
  ctx.beginPath();
  ctx.moveTo(0, -9);
  ctx.lineTo(8, 7);
  ctx.lineTo(0, 4);
  ctx.lineTo(-8, 7);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawHud(ctx, world, muted) {
  ctx.save();

  // Top bar soft scrim
  const topGrad = ctx.createLinearGradient(0, 0, 0, 74);
  topGrad.addColorStop(0, 'rgba(4, 6, 15, 0.78)');
  topGrad.addColorStop(1, 'rgba(4, 6, 15, 0)');
  ctx.fillStyle = topGrad;
  ctx.fillRect(0, 0, WIDTH, 74);

  // Top-left: Lives as small ship icons
  ctx.fillStyle = COLORS.TEXT_DIM;
  ctx.font = `700 11px ${FONT_UI}`;
  ctx.textAlign = 'left';
  ctx.fillText('LIVES', 22, 20);
  for (let i = 0; i < 3; i++) {
    drawMiniShip(ctx, 30 + i * 24, 38, i < world.lives);
  }

  // Top-center: Big SCORE & Combo meter underneath
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.TEXT_DIM;
  ctx.font = `700 11px ${FONT_UI}`;
  ctx.fillText('SCORE', WIDTH * 0.5, 16);

  ctx.fillStyle = COLORS.TEXT_MAIN;
  ctx.font = `800 30px ${FONT_MONO}`;
  ctx.shadowColor = 'rgba(0, 229, 255, 0.45)';
  ctx.shadowBlur = 10;
  ctx.fillText(String(world.score), WIDTH * 0.5, 42);
  ctx.shadowBlur = 0;

  // Combo meter under score
  const barW = 132;
  const barH = 6;
  const barX = WIDTH * 0.5 - barW * 0.5;
  const barY = 58;
  const comboRatio = world.comboTimer > 0 ? world.comboTimer / SCORING.COMBO_WINDOW : 0;

  ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
  ctx.fillRect(barX, barY, barW, barH);
  if (comboRatio > 0) {
    ctx.fillStyle = world.multiplier >= 5 ? COLORS.TEXT_GOLD : COLORS.SHIP_FILL;
    ctx.fillRect(barX, barY, barW * comboRatio, barH);
  }
  ctx.fillStyle = world.multiplier > 1 ? COLORS.TEXT_GOLD : COLORS.TEXT_DIM;
  ctx.font = `700 12px ${FONT_UI}`;
  ctx.fillText(`COMBO x${world.multiplier}`, WIDTH * 0.5, 53);

  // Top-right: WAVE n
  ctx.textAlign = 'right';
  ctx.fillStyle = COLORS.TEXT_DIM;
  ctx.font = `700 11px ${FONT_UI}`;
  ctx.fillText('SALVAGE SECTOR', WIDTH - 22, 18);

  ctx.fillStyle = COLORS.SHIP_FILL;
  ctx.font = `800 22px ${FONT_UI}`;
  ctx.fillText(`WAVE ${world.wave}`, WIDTH - 22, 42);

  // Bottom-left: NOVA status
  ctx.textAlign = 'left';
  const novaColor = world.novaReady ? COLORS.NOVA : COLORS.TEXT_DIM;
  ctx.fillStyle = world.novaReady ? 'rgba(107, 255, 250, 0.14)' : 'rgba(139, 163, 199, 0.08)';
  ctx.strokeStyle = world.novaReady ? 'rgba(107, 255, 250, 0.65)' : 'rgba(139, 163, 199, 0.25)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.roundRect(18, HEIGHT - 36, 174, 24, 6);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = novaColor;
  ctx.font = `700 12px ${FONT_UI}`;
  ctx.fillText(world.novaReady ? 'NOVA READY  [SPACE]' : 'NOVA CHARGING', 28, HEIGHT - 20);

  // Bottom-right: M mute - P pause
  ctx.textAlign = 'right';
  ctx.fillStyle = muted ? COLORS.TEXT_DANGER : COLORS.TEXT_DIM;
  ctx.font = `600 12px ${FONT_UI}`;
  const controlsLabel = muted ? '[MUTED]  M mute - P pause' : 'M mute - P pause';
  ctx.fillText(controlsLabel, WIDTH - 20, HEIGHT - 19);

  ctx.restore();
}

function drawWaveBanner(ctx, world) {
  const t = world.waveBannerTimer / TIMING.WAVE_BANNER_DURATION;
  const alpha = t > 0.8 ? (1 - t) / 0.2 : Math.min(1, t / 0.35);
  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  ctx.fillStyle = 'rgba(5, 10, 24, 0.68)';
  ctx.fillRect(0, HEIGHT * 0.38, WIDTH, 92);

  ctx.shadowColor = COLORS.SHIP_FILL;
  ctx.shadowBlur = 18;
  ctx.fillStyle = COLORS.TEXT_MAIN;
  ctx.font = `800 40px ${FONT_UI}`;
  ctx.fillText(world.waveBannerText, WIDTH * 0.5, HEIGHT * 0.44);

  ctx.shadowBlur = 0;
  ctx.fillStyle = COLORS.TEXT_GOLD;
  ctx.font = `700 14px ${FONT_UI}`;
  ctx.fillText(world.waveSubText, WIDTH * 0.5, HEIGHT * 0.51);
  ctx.restore();
}

function drawTitleScreen(ctx, time, bestScore) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  // Subtle dark center vignette for legibility
  const vignette = ctx.createRadialGradient(WIDTH * 0.5, HEIGHT * 0.48, 80, WIDTH * 0.5, HEIGHT * 0.5, 520);
  vignette.addColorStop(0, 'rgba(6, 10, 24, 0.82)');
  vignette.addColorStop(1, 'rgba(4, 6, 14, 0.45)');
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  // Logo
  const titleGrad = ctx.createLinearGradient(WIDTH * 0.3, 80, WIDTH * 0.7, 150);
  titleGrad.addColorStop(0, '#5ff7ff');
  titleGrad.addColorStop(0.5, '#ffffff');
  titleGrad.addColorStop(1, '#ffd54f');
  ctx.shadowColor = 'rgba(0, 229, 255, 0.65)';
  ctx.shadowBlur = 24;
  ctx.fillStyle = titleGrad;
  ctx.font = `900 66px ${FONT_UI}`;
  ctx.fillText('LUMEN TIDE', WIDTH * 0.5, 118);

  // Subtitle
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#9fd6ff';
  ctx.font = `600 18px ${FONT_UI}`;
  ctx.fillText('a neon salvage arcade', WIDTH * 0.5, 162);

  // Controls & rules card
  const cardW = 540;
  const cardH = 178;
  const cardX = (WIDTH - cardW) * 0.5;
  const cardY = 196;
  ctx.fillStyle = 'rgba(10, 18, 40, 0.84)';
  ctx.strokeStyle = 'rgba(0, 229, 255, 0.35)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(cardX, cardY, cardW, cardH, 12);
  ctx.fill();
  ctx.stroke();

  const rows = [
    ['STEER', 'Mouse move, Arrow keys, or WASD'],
    ['SALVAGE', 'Collect gold sun-motes (+10 x combo, up to x8)'],
    ['GRAZE', 'Skim within 24px of void shards (+25 GRAZE)'],
    ['NOVA', 'Spacebar — clear all shards once per wave'],
    ['SYSTEM', 'P pause   ·   M mute audio'],
  ];

  ctx.textAlign = 'left';
  rows.forEach(([label, desc], i) => {
    const ry = cardY + 30 + i * 30;
    ctx.fillStyle = COLORS.TEXT_GOLD;
    ctx.font = `800 13px ${FONT_MONO}`;
    ctx.fillText(label, cardX + 28, ry);
    ctx.fillStyle = COLORS.TEXT_MAIN;
    ctx.font = `500 14px ${FONT_UI}`;
    ctx.fillText(desc, cardX + 124, ry);
  });

  // Start prompt
  ctx.textAlign = 'center';
  const pulse = 0.72 + 0.28 * Math.sin(time * 4.5);
  ctx.globalAlpha = pulse;
  ctx.fillStyle = COLORS.SHIP_FILL;
  ctx.font = `800 22px ${FONT_UI}`;
  ctx.fillText('PRESS ENTER / CLICK TO PLAY', WIDTH * 0.5, 418);
  ctx.globalAlpha = 1;

  // Best score
  ctx.fillStyle = COLORS.TEXT_GOLD;
  ctx.font = `700 14px ${FONT_MONO}`;
  ctx.fillText(`BEST SCORE: ${bestScore}`, WIDTH * 0.5, 458);

  // Plain-text footer
  ctx.fillStyle = COLORS.TEXT_DIM;
  ctx.font = `500 12px ${FONT_MONO}`;
  ctx.fillText(FOOTER_TEXT, WIDTH * 0.5, HEIGHT - 22);

  ctx.restore();
}

function drawPauseOverlay(ctx) {
  ctx.save();
  ctx.fillStyle = 'rgba(4, 6, 16, 0.72)';
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = COLORS.TEXT_MAIN;
  ctx.font = `800 44px ${FONT_UI}`;
  ctx.fillText('PAUSED', WIDTH * 0.5, HEIGHT * 0.44);

  ctx.fillStyle = COLORS.SHIP_FILL;
  ctx.font = `700 17px ${FONT_UI}`;
  ctx.fillText('PRESS P TO RESUME', WIDTH * 0.5, HEIGHT * 0.54);
  ctx.restore();
}

function drawGameOverOverlay(ctx, world, bestScore) {
  ctx.save();
  ctx.fillStyle = 'rgba(4, 6, 16, 0.82)';
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  const cardW = 480;
  const cardH = 330;
  const cardX = (WIDTH - cardW) * 0.5;
  const cardY = (HEIGHT - cardH) * 0.5;

  ctx.fillStyle = 'rgba(12, 16, 36, 0.92)';
  ctx.strokeStyle = 'rgba(255, 77, 109, 0.55)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(cardX, cardY, cardW, cardH, 14);
  ctx.fill();
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  ctx.shadowColor = 'rgba(255, 77, 109, 0.6)';
  ctx.shadowBlur = 18;
  ctx.fillStyle = COLORS.TEXT_DANGER;
  ctx.font = `900 44px ${FONT_UI}`;
  ctx.fillText('GAME OVER', WIDTH * 0.5, cardY + 52);
  ctx.shadowBlur = 0;

  ctx.fillStyle = COLORS.TEXT_DIM;
  ctx.font = `700 13px ${FONT_UI}`;
  ctx.fillText('FINAL SCORE', WIDTH * 0.5, cardY + 102);

  ctx.fillStyle = COLORS.TEXT_GOLD;
  ctx.font = `900 54px ${FONT_MONO}`;
  ctx.fillText(String(world.score), WIDTH * 0.5, cardY + 148);

  ctx.fillStyle = COLORS.TEXT_MAIN;
  ctx.font = `700 18px ${FONT_UI}`;
  ctx.fillText(`WAVE REACHED ${world.wave}   ·   MOTES ${world.motesCollected}`, WIDTH * 0.5, cardY + 210);

  ctx.fillStyle = COLORS.TEXT_DIM;
  ctx.font = `700 13px ${FONT_MONO}`;
  ctx.fillText(`BEST SCORE: ${Math.max(bestScore, world.score)}`, WIDTH * 0.5, cardY + 244);

  ctx.fillStyle = COLORS.SHIP_FILL;
  ctx.font = `800 18px ${FONT_UI}`;
  ctx.fillText('PRESS ENTER TO RETRY', WIDTH * 0.5, cardY + 290);

  ctx.restore();
}
