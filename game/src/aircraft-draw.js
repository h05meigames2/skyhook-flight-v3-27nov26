// Skyhook v3 — the bush plane, drawn from behind and above in chase
// view, banking with turns. A cream high-wing with a red cheatline, a
// cargo pod under the belly once the cargo is aboard, a spinning prop
// disc with a spinner cone, red and green wingtip nav lights with a
// blinking white strobe, a tail stripe, and a landing-light beam once
// dusk falls. The plane's shadow falls on the ground below it.
import { CONFIG } from './config.js';
import { project, roundRect } from './projection.js';
import { terrainHeight } from './world.js';

const { width: W } = CONFIG.canvas;

export function drawPlane(ctx, plane, time, phase, cargoLoaded) {
  const cx = W / 2;
  const cy = CONFIG.camera.planeScreenY + Math.sin(time * 2.2) * 2 - plane.pitch * 60;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(plane.bank * 0.9);
  // Landing-light beam once dusk falls, shining ahead (up-screen).
  if (phase > 0.8) {
    const beam = ctx.createLinearGradient(0, -60, 0, -260);
    beam.addColorStop(0, `rgba(255, 240, 190, ${0.35 * (phase - 0.8)})`);
    beam.addColorStop(1, 'rgba(255, 240, 190, 0)');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(-8, -58);
    ctx.lineTo(8, -58);
    ctx.lineTo(46, -260);
    ctx.lineTo(-46, -260);
    ctx.closePath();
    ctx.fill();
  }
  // Propeller blur at the nose (top of the sprite, away from the camera).
  const spin = Math.sin(time * 40) * 4;
  ctx.fillStyle = 'rgba(220, 220, 220, 0.35)';
  ctx.beginPath();
  ctx.ellipse(0, -66, 26 + spin, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(200, 200, 200, 0.5)';
  ctx.beginPath();
  ctx.ellipse(0, -66, 5, 24, 0.3, 0, Math.PI * 2);
  ctx.fill();
  // Spinner cone.
  ctx.fillStyle = '#c0392b';
  ctx.beginPath();
  ctx.arc(0, -66, 5, 0, Math.PI * 2);
  ctx.fill();
  // Wings: wide, white with red tips and a shaded underside.
  ctx.fillStyle = '#e8e2d2';
  roundRect(ctx, -105, -14, 210, 26, 12);
  ctx.fill();
  ctx.fillStyle = '#f2ede2';
  roundRect(ctx, -105, -18, 210, 26, 12);
  ctx.fill();
  ctx.fillStyle = '#c0392b';
  roundRect(ctx, -105, -18, 22, 26, 10);
  ctx.fill();
  roundRect(ctx, 83, -18, 22, 26, 10);
  ctx.fill();
  // Wing struts.
  ctx.strokeStyle = '#8a7a5a';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-14, 6);
  ctx.lineTo(-52, -14);
  ctx.moveTo(14, 6);
  ctx.lineTo(52, -14);
  ctx.stroke();
  // Fuselage: cream body with shading and a red cheatline, tapering
  // to the nose.
  const body = ctx.createLinearGradient(-16, 0, 16, 0);
  body.addColorStop(0, '#e8dcc0');
  body.addColorStop(0.5, '#f7f1de');
  body.addColorStop(1, '#e0d4b4');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(-16, 34);
  ctx.quadraticCurveTo(-20, -30, -9, -62);
  ctx.lineTo(9, -62);
  ctx.quadraticCurveTo(20, -30, 16, 34);
  ctx.quadraticCurveTo(0, 42, -16, 34);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#c0392b';
  ctx.fillRect(-16, 2, 32, 7);
  // Cargo pod under the belly once the cargo is aboard.
  if (cargoLoaded) {
    ctx.fillStyle = '#8a6a3a';
    roundRect(ctx, -10, 30, 20, 16, 5);
    ctx.fill();
    ctx.fillStyle = '#ffd94a';
    ctx.fillRect(-10, 34, 20, 3);
  }
  // Cockpit windows with a glint.
  ctx.fillStyle = '#20344d';
  ctx.beginPath();
  ctx.ellipse(-6, -34, 5, 9, -0.2, 0, Math.PI * 2);
  ctx.ellipse(6, -34, 5, 9, 0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
  ctx.beginPath();
  ctx.ellipse(-7, -37, 2, 4, -0.2, 0, Math.PI * 2);
  ctx.fill();
  // Tail: vertical fin with a red stripe and horizontal stabilizer.
  ctx.fillStyle = '#c0392b';
  ctx.beginPath();
  ctx.moveTo(-4, 30);
  ctx.lineTo(-4, 58);
  ctx.lineTo(4, 58);
  ctx.lineTo(4, 30);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#f2ede2';
  ctx.fillRect(-4, 44, 8, 4);
  ctx.fillStyle = '#f2ede2';
  roundRect(ctx, -42, 26, 84, 12, 5);
  ctx.fill();
  // Registration on the wing.
  ctx.fillStyle = '#7a1f16';
  ctx.font = 'bold 11px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('SKYHOOK 3', 0, 2);
  // Wingtip nav lights: red left, green right, white strobe blinking.
  ctx.fillStyle = '#ff3b30';
  ctx.beginPath();
  ctx.arc(-106, -5, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#34d17b';
  ctx.beginPath();
  ctx.arc(106, -5, 4, 0, Math.PI * 2);
  ctx.fill();
  if (Math.sin(time * 5) > 0.6) {
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(0, 58, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
    ctx.beginPath();
    ctx.arc(0, 58, 9, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function drawPlaneShadow(ctx, world, plane) {
  const ground = terrainHeight(world, plane.x, plane.z);
  const p = project(plane, plane.x, ground, plane.z);
  if (!p || plane.alt <= 1) return;
  const size = Math.max(4, 46 * p.s);
  ctx.fillStyle = `rgba(0, 0, 0, ${Math.min(0.35, 90 / Math.max(plane.alt, 10))})`;
  ctx.beginPath();
  ctx.ellipse(p.sx, p.sy, size, size * 0.3, 0, 0, Math.PI * 2);
  ctx.fill();
}
