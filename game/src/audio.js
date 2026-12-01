// Procedural WebAudio synthesizer for LUMEN TIDE (oscillators + synthesized noise only).

export function createAudio() {
  let ctx = null;
  let masterGain = null;
  let noiseBuffer = null;
  let muted = false;
  let bassTimer = null;
  let bassStep = 0;
  let playingActive = false;

  function ensureContext() {
    if (ctx) return true;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return false;
    ctx = new AudioCtx();
    masterGain = ctx.createGain();
    masterGain.gain.value = muted ? 0 : 0.42;
    masterGain.connect(ctx.destination);
    noiseBuffer = buildNoiseBuffer(ctx);
    return true;
  }

  function buildNoiseBuffer(audioCtx) {
    const length = Math.floor(audioCtx.sampleRate * 0.35);
    const buffer = audioCtx.createBuffer(1, length, audioCtx.sampleRate);
    const data = buffer.getChannelData(0);
    // Deterministic pseudo-noise sequence for crisp hit burst.
    let seed = 0x13579bdf;
    for (let i = 0; i < length; i++) {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      data[i] = (seed / 4294967296) * 2 - 1;
    }
    return buffer;
  }

  function unlock() {
    if (!ensureContext()) return;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
  }

  function toggleMute() {
    muted = !muted;
    if (masterGain && ctx) {
      masterGain.gain.setTargetAtTime(muted ? 0 : 0.42, ctx.currentTime, 0.02);
    }
    return muted;
  }

  function playTone(freq, endFreq, duration, type, gainPeak, delay = 0) {
    if (!ctx || muted || ctx.state !== 'running') return;
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), t0 + duration);
    }
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.linearRampToValueAtTime(gainPeak, t0 + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
    osc.connect(gain);
    gain.connect(masterGain);
    osc.start(t0);
    osc.stop(t0 + duration + 0.02);
  }

  function playCollect(comboCount) {
    unlock();
    const step = Math.min(comboCount, 35);
    const baseFreq = 460 * Math.pow(1.022, step);
    playTone(baseFreq, baseFreq * 1.38, 0.11, 'sine', 0.22);
    playTone(baseFreq * 1.5, baseFreq * 2.0, 0.08, 'triangle', 0.1, 0.018);
  }

  function playGraze() {
    unlock();
    playTone(980, 1480, 0.075, 'triangle', 0.11);
  }

  function playHit() {
    unlock();
    if (!ctx || muted || ctx.state !== 'running') return;
    const t0 = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(620, t0);
    filter.frequency.exponentialRampToValueAtTime(110, t0 + 0.28);
    filter.Q.value = 1.4;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.45, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.3);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(masterGain);
    src.start(t0);
    src.stop(t0 + 0.31);

    playTone(135, 42, 0.28, 'sawtooth', 0.26);
  }

  function playWaveUp() {
    unlock();
    const notes = [440, 554.37, 659.25, 880];
    notes.forEach((n, idx) => {
      playTone(n, n * 1.02, 0.14, 'triangle', 0.18, idx * 0.065);
    });
  }

  function playNova() {
    unlock();
    playTone(180, 760, 0.22, 'sawtooth', 0.2);
    playTone(540, 120, 0.42, 'sine', 0.28, 0.04);
  }

  function playGameOver() {
    unlock();
    const notes = [392, 349.23, 293.66, 220];
    notes.forEach((n, idx) => {
      playTone(n, n * 0.92, 0.26, 'sawtooth', 0.17, idx * 0.13);
    });
  }

  function setBassLoop(active) {
    playingActive = active;
    if (active && bassTimer === null) {
      const pattern = [55, 55, 65.41, 73.42, 55, 55, 82.41, 65.41];
      bassTimer = window.setInterval(() => {
        if (!playingActive || !ctx || muted || ctx.state !== 'running') return;
        const freq = pattern[bassStep % pattern.length];
        bassStep++;
        const t0 = ctx.currentTime;
        const osc = ctx.createOscillator();
        const filter = ctx.createBiquadFilter();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, t0);
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(210, t0);
        gain.gain.setValueAtTime(0.0001, t0);
        gain.gain.linearRampToValueAtTime(0.11, t0 + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.24);
        osc.connect(filter);
        filter.connect(gain);
        gain.connect(masterGain);
        osc.start(t0);
        osc.stop(t0 + 0.26);
      }, 280);
    } else if (!active && bassTimer !== null) {
      window.clearInterval(bassTimer);
      bassTimer = null;
      bassStep = 0;
    }
  }

  return {
    unlock,
    toggleMute,
    isMuted: () => muted,
    playCollect,
    playGraze,
    playHit,
    playWaveUp,
    playNova,
    playGameOver,
    setBassLoop,
  };
}
