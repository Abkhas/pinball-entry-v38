// CRUMB & CROWN — input: keyboard AND mouse. Z / Left = left flipper,
// Slash / Right = right flipper, Space = plunger / start, N = nudge,
// S = swap. Mouse: click left/right half = flippers, drag down on the
// plunger lane and release = launch. Every control also works by touch.
import { ensureAudio } from './audio.js';

export function makeInput() {
  return {
    leftHeld: false, rightHeld: false, upperHeld: false,
    spaceHeld: false, spacePressed: false,
    nudgePressed: false, swapPressed: false,
    mouseLeft: false, mouseRight: false,
    plungerDrag: null,
    anyKey: false,
  };
}

export function bindInput(input, canvas, hooks) {
  const down = (e) => {
    if (e.repeat) return;
    ensureAudio();
    input.anyKey = true;
    switch (e.code) {
      case 'KeyZ': case 'ArrowLeft': input.leftHeld = true; hooks.onFlipper('left', true); break;
      case 'Slash': case 'ArrowRight': input.rightHeld = true; hooks.onFlipper('right', true); break;
      case 'KeyX': case 'ArrowUp': input.upperHeld = true; hooks.onFlipper('upper', true); break;
      case 'Space': input.spaceHeld = true; input.spacePressed = true; hooks.onSpace(true); e.preventDefault(); break;
      case 'KeyN': input.nudgePressed = true; hooks.onNudge(); break;
      case 'KeyS': input.swapPressed = true; hooks.onSwap(); break;
      case 'Enter': hooks.onSpace(true); break;
      default: break;
    }
  };
  const up = (e) => {
    switch (e.code) {
      case 'KeyZ': case 'ArrowLeft': input.leftHeld = false; hooks.onFlipper('left', false); break;
      case 'Slash': case 'ArrowRight': input.rightHeld = false; hooks.onFlipper('right', false); break;
      case 'KeyX': case 'ArrowUp': input.upperHeld = false; hooks.onFlipper('upper', false); break;
      case 'Space': input.spaceHeld = false; hooks.onSpace(false); break;
      default: break;
    }
  };
  window.addEventListener('keydown', down);
  window.addEventListener('keyup', up);

  const pos = (e) => {
    const r = canvas.getBoundingClientRect();
    return {
      x: (e.clientX - r.left) * (canvas.width / r.width),
      y: (e.clientY - r.top) * (canvas.height / r.height),
    };
  };
  canvas.addEventListener('pointerdown', (e) => {
    ensureAudio();
    const p = pos(e);
    if (p.x > 1440) { hooks.onPlungerDown(); input.plungerDrag = p; return; }
    if (p.x < 800) { input.mouseLeft = true; hooks.onFlipper('left', true); }
    else { input.mouseRight = true; hooks.onFlipper('right', true); }
  });
  canvas.addEventListener('pointerup', (e) => {
    const p = pos(e);
    if (input.plungerDrag) { hooks.onPlungerUp(); input.plungerDrag = null; return; }
    if (input.mouseLeft) { input.mouseLeft = false; hooks.onFlipper('left', false); }
    if (input.mouseRight) { input.mouseRight = false; hooks.onFlipper('right', false); }
    void p;
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!input.plungerDrag) return;
    const p = pos(e);
    hooks.onPlungerDrag(Math.max(0, Math.min(1, (p.y - 200) / 600)));
  });
}
