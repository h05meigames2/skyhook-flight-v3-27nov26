// Skyhook v3 — keyboard + mouse input. Keys are the primary controls;
// the mouse steers toward the cursor and the wheel works the throttle.
// Clicking the on-screen throttle also works: the canvas reports the
// pointer position, and the game reads it for steering.
export function createInput(canvas) {
  const input = {
    keys: new Set(),
    // Per-frame requests, consumed by the physics step.
    throttleDelta: 0,
    bankInput: 0,
    pitchInput: 0,
    mouseX: 0.5,
    mouseY: 0.5,
    mouseActive: false,
    pressed: new Set(),
  };

  window.addEventListener('keydown', (e) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
    if (!e.repeat) input.pressed.add(e.code);
    input.keys.add(e.code);
  });
  window.addEventListener('keyup', (e) => input.keys.delete(e.code));
  window.addEventListener('blur', () => input.keys.clear());

  canvas.addEventListener('mousemove', (e) => {
    const rect = canvas.getBoundingClientRect();
    input.mouseX = (e.clientX - rect.left) / rect.width;
    input.mouseY = (e.clientY - rect.top) / rect.height;
    input.mouseActive = true;
  });
  canvas.addEventListener('mouseleave', () => {
    input.mouseActive = false;
  });
  canvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    input.throttleDelta += e.deltaY < 0 ? 0.12 : -0.12;
  }, { passive: false });

  // Fold the held keys into one bank / pitch / throttle request per frame.
  // The throttle request scales by dt, so holding W spools the engine
  // up in about two seconds whatever the frame rate.
  input.poll = (dt) => {
    const step = dt || 0.016;
    const held = (code) => input.keys.has(code);
    let throttle = 0;
    if (held('KeyW') || held('ArrowUp')) throttle += 0.55;
    if (held('KeyS') || held('ArrowDown')) throttle -= 0.7;
    input.throttleDelta += throttle * step;

    let bank = 0;
    if (held('KeyA') || held('ArrowLeft')) bank -= 1;
    if (held('KeyD') || held('ArrowRight')) bank += 1;
    if (bank === 0 && input.mouseActive) bank = (input.mouseX - 0.5) * 2.4;
    input.bankInput = bank;

    // Pitch: I/K keys, or the mouse's vertical position when steering
    // with the mouse (cursor high = climb, low = descend).
    let pitch = 0;
    if (held('KeyI')) pitch += 1;
    if (held('KeyK')) pitch -= 1;
    if (pitch === 0 && input.mouseActive && Math.abs(input.bankInput) > 0.05) {
      pitch = (0.5 - input.mouseY) * 1.1;
    }
    input.pitchInput = pitch;
  };

  input.consumePressed = () => {
    const out = new Set(input.pressed);
    input.pressed.clear();
    return out;
  };

  input.consumeThrottleDelta = () => {
    const d = input.throttleDelta;
    input.throttleDelta = 0;
    return d;
  };

  return input;
}
