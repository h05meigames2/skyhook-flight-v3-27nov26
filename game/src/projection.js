// Skyhook v3 — the chase camera's projection and a small drawing
// helper. project() turns a world point into screen space from the
// plane's heading and altitude; it returns null when the point is
// behind the camera. The horizon sits at CONFIG.camera.horizonY and
// the plane at planeScreenY, so the sky and the target ahead fill the
// frame.
import { CONFIG } from './config.js';

const { width: W } = CONFIG.canvas;

export function project(plane, x, y, z) {
  const dx = x - plane.x;
  const dz = z - plane.z;
  const s = Math.sin(plane.heading);
  const c = Math.cos(plane.heading);
  const f = dx * s + dz * c;
  if (f < 3) return null;
  const r = dx * c - dz * s;
  const scale = CONFIG.camera.focal / f;
  return {
    sx: W / 2 + r * scale,
    sy: CONFIG.camera.horizonY + (plane.alt - y) * scale * 0.85,
    s: scale,
    f,
  };
}

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
