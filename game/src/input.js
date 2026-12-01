// Keyboard and mouse input manager mapped to 960x540 canvas space.

import { WIDTH, HEIGHT } from './config.js';

export function createInput(canvas) {
  const keysDown = new Set();
  const justPressed = new Set();

  const state = {
    mouseX: WIDTH * 0.5,
    mouseY: HEIGHT * 0.78,
    mouseActive: false,
    clicked: false,
  };

  function toCanvasCoords(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    return {
      x: ((clientX - rect.left) / rect.width) * WIDTH,
      y: ((clientY - rect.top) / rect.height) * HEIGHT,
    };
  }

  function onKeyDown(e) {
    const code = e.code;
    if (
      code === 'Space' ||
      code === 'ArrowUp' ||
      code === 'ArrowDown' ||
      code === 'ArrowLeft' ||
      code === 'ArrowRight'
    ) {
      e.preventDefault();
    }
    if (!keysDown.has(code)) {
      justPressed.add(code);
    }
    keysDown.add(code);

    if (isMoveKey(code)) {
      state.mouseActive = false;
    }
  }

  function onKeyUp(e) {
    keysDown.delete(e.code);
  }

  function onPointerMove(e) {
    const pos = toCanvasCoords(e.clientX, e.clientY);
    if (!pos) return;
    state.mouseX = pos.x;
    state.mouseY = pos.y;
    state.mouseActive = true;
  }

  function onMouseDown(e) {
    if (e.button !== 0) return;
    const pos = toCanvasCoords(e.clientX, e.clientY);
    if (pos) {
      state.mouseX = pos.x;
      state.mouseY = pos.y;
    }
    state.clicked = true;
  }

  function onBlur() {
    keysDown.clear();
    justPressed.clear();
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', onBlur);
  canvas.addEventListener('mousemove', onPointerMove);
  canvas.addEventListener('mousedown', onMouseDown);

  return {
    getMoveVector() {
      let dx = 0;
      let dy = 0;
      if (keysDown.has('ArrowLeft') || keysDown.has('KeyA')) dx -= 1;
      if (keysDown.has('ArrowRight') || keysDown.has('KeyD')) dx += 1;
      if (keysDown.has('ArrowUp') || keysDown.has('KeyW')) dy -= 1;
      if (keysDown.has('ArrowDown') || keysDown.has('KeyS')) dy += 1;
      if (dx !== 0 && dy !== 0) {
        const inv = 1 / Math.SQRT2;
        dx *= inv;
        dy *= inv;
      }
      return { dx, dy };
    },
    getMouseTarget() {
      return state.mouseActive ? { x: state.mouseX, y: state.mouseY } : null;
    },
    consumeAction(code) {
      return justPressed.delete(code);
    },
    consumeClick() {
      const was = state.clicked;
      state.clicked = false;
      return was;
    },
    hasAnyGesture() {
      return justPressed.size > 0 || state.clicked;
    },
    endFrame() {
      justPressed.clear();
      state.clicked = false;
    },
  };
}

function isMoveKey(code) {
  return (
    code === 'ArrowLeft' ||
    code === 'ArrowRight' ||
    code === 'ArrowUp' ||
    code === 'ArrowDown' ||
    code === 'KeyA' ||
    code === 'KeyD' ||
    code === 'KeyW' ||
    code === 'KeyS'
  );
}
