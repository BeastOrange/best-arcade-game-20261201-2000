// Core constants and palette for LUMEN TIDE.

export const WIDTH = 960;
export const HEIGHT = 540;

export const PLAYER = {
  START_X: WIDTH * 0.5,
  START_Y: HEIGHT * 0.78,
  RADIUS: 11,
  SPEED: 390,
  MOUSE_EASE: 13,
  MARGIN_X: 26,
  MARGIN_TOP: 64,
  MARGIN_BOTTOM: 30,
  INVULN_DURATION: 2.0,
  TRAIL_MAX: 18,
  MAX_LIVES: 3,
};

export const SCORING = {
  MOTE_BASE: 10,
  COMBO_WINDOW: 2.5,
  COMBO_STEP: 5,
  MAX_MULTIPLIER: 8,
  GRAZE_DISTANCE: 24,
  GRAZE_POINTS: 25,
  NOVA_PER_SHARD: 5,
  MOTES_PER_WAVE: 15,
};

export const TIMING = {
  HIT_FLASH_DURATION: 0.35,
  SHAKE_DURATION: 0.32,
  WAVE_BANNER_DURATION: 2.2,
  NOVA_RING_DURATION: 0.65,
  MAX_DT: 0.05,
};

export const COLORS = {
  BG_TOP: '#050814',
  BG_BOTTOM: '#0b1026',
  NEBULA_CYAN: 'rgba(0, 210, 255, 0.12)',
  NEBULA_MAGENTA: 'rgba(190, 45, 255, 0.10)',
  NEBULA_AMBER: 'rgba(255, 175, 40, 0.07)',
  SHIP_FILL: '#0ff5ff',
  SHIP_CORE: '#e8ffff',
  SHIP_WING: '#0099cc',
  SHIP_TRAIL: '#00e5ff',
  MOTE_CORE: '#fff7c2',
  MOTE_GLOW: '#ffbe2e',
  MOTE_RING: '#ffdf6b',
  SHARD_FILL: '#ff2a55',
  SHARD_EDGE: '#ff7a98',
  SHARD_CHASER: '#ff6a00',
  SHARD_SPLITTER: '#d926ff',
  SHARD_SPLIT_CHILD: '#ff427b',
  GRAZE: '#5cf2ff',
  NOVA: '#6bfffa',
  TEXT_MAIN: '#f2f7ff',
  TEXT_DIM: '#8ba3c7',
  TEXT_GOLD: '#ffd54f',
  TEXT_DANGER: '#ff4d6d',
};

export const FOOTER_TEXT = 'Built for make.fun - https://make.fun/?ref=y06n3knp';
