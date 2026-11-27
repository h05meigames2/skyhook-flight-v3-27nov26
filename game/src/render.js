// Skyhook v3 — everything the player sees, in draw order: sky and
// clouds, sea, islands and town, runway, mission rings, particles,
// the plane and its shadow, gulls, then the lit HUD and the state
// panels. The chase view is the plane's own projection, so the
// aircraft, the next ring and the runway ahead always read in frame.
import { CONFIG } from './config.js';
import { project } from './projection.js';
import { drawSky, drawClouds } from './sky.js';
import { drawSea, drawIslands, drawRunway, drawBirds } from './terrain.js';
import { drawPlane, drawPlaneShadow } from './aircraft-draw.js';
import { drawHUD } from './hud.js';
import { drawTitle, drawPaused, drawGameOver, drawVictory } from './screens.js';
import { ringPosition } from './world.js';

const { width: W } = CONFIG.canvas;
const P = CONFIG.palette;

function drawRing(ctx, ring, plane, color, pulse, time) {
  const pos = ringPosition(ring, time);
  const p = project(plane, pos.x, pos.y, pos.z);
  if (!p) return;
  const rx = ring.radius * p.s;
  const ry = rx * 0.92;
  if (rx < 2) return;
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(2, 5 * p.s);
  ctx.shadowColor = color;
  ctx.shadowBlur = 14 + pulse * 8;
  ctx.beginPath();
  ctx.ellipse(p.sx, p.sy, rx, ry, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
  // Distance readout under the next ring.
  if (color === P.ringNext) {
    ctx.fillStyle = '#fff3c4';
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`${Math.round(p.f)} m`, p.sx, p.sy + ry + 20);
  }
}

function drawRings(ctx, world, missions, plane, time) {
  const pulse = (Math.sin(time * 3) + 1) / 2;
  // Rings belong to the ring course (stage 0). Once that is done they
  // leave the sky, so the delivery and the night landing read clean.
  if (missions.stage === 0) {
    world.rings.forEach((ring, i) => {
      const color = ring.passed ? P.ringDone : i === missions.ringsPassed ? P.ringNext : P.ringIdle;
      drawRing(ctx, ring, plane, color, pulse, time);
    });
  }
  if (missions.stage === 2) drawRing(ctx, world.deliveryRing, plane, P.ringNext, pulse, time);
}

function drawParticles(ctx, particles, plane) {
  for (const p of particles.list) {
    const sp = project(plane, p.x, p.y, p.z);
    if (!sp) continue;
    const r = Math.max(1, p.size * sp.s * p.life);
    if (p.kind === 'gold') ctx.fillStyle = `rgba(255, 217, 74, ${Math.min(1, p.life)})`;
    else if (p.kind === 'smoke') ctx.fillStyle = `rgba(60, 55, 50, ${Math.min(0.55, p.life * 0.6)})`;
    else if (p.kind === 'splash') ctx.fillStyle = `rgba(240, 248, 255, ${Math.min(0.9, p.life)})`;
    else ctx.fillStyle = `rgba(220, 205, 180, ${Math.min(0.7, p.life)})`;
    ctx.beginPath();
    ctx.arc(sp.sx, sp.sy, r, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function render(ctx, game) {
  const { world, plane, time, dayPhase } = game;
  drawSky(ctx, time, dayPhase);
  drawClouds(ctx, world, plane, time, dayPhase);
  drawSea(ctx, world, plane, time, dayPhase);
  drawIslands(ctx, world, plane, dayPhase);
  drawRunway(ctx, world, plane, time, dayPhase);
  drawRings(ctx, world, game.missions, plane, time);
  drawParticles(ctx, game.particles, plane);
  drawPlaneShadow(ctx, world, plane);
  drawPlane(ctx, plane, time, dayPhase, game.missions.cargoLoaded);
  drawBirds(ctx, world, plane, time);
  if (game.state === 'playing' || game.state === 'paused') drawHUD(ctx, game);
  if (game.state === 'title') { drawHUD(ctx, game); drawTitle(ctx, game); }
  if (game.state === 'paused') drawPaused(ctx);
  if (game.state === 'gameover') drawGameOver(ctx, game, game.crashReason || 'The plane came down hard.');
  if (game.state === 'victory') drawVictory(ctx, game);
}
