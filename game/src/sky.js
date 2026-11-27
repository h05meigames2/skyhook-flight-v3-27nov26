// Skyhook v3 — the sky: a three-stage gradient (golden hour, dusk,
// night), a low sun that sinks as the day fades, a moon and stars
// once night falls, thin cirrus streaks high up, and clouds drawn as
// clusters of puffs with a lit top and a shaded underside, so they
// read as volume rather than flat blobs.
import { CONFIG } from './config.js';
import { mix3, phaseDark } from './color.js';
import { project } from './projection.js';

const { width: W, height: H } = CONFIG.canvas;
const P = CONFIG.palette;

export function drawSky(ctx, time, phase) {
  const g = ctx.createLinearGradient(0, 0, 0, CONFIG.camera.horizonY + 40);
  g.addColorStop(0, mix3(P.skyTop, P.duskTop, P.nightTop, phase));
  g.addColorStop(0.55, mix3(P.skyMid, P.duskMid, P.nightMid, phase));
  g.addColorStop(1, mix3(P.skyLow, P.duskLow, P.nightLow, phase));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, CONFIG.camera.horizonY + 40);

  // Cirrus streaks high up, catching the low sun.
  ctx.strokeStyle = `rgba(255, 240, 220, ${0.35 * (1 - phaseDark(phase))})`;
  ctx.lineWidth = 2;
  for (let i = 0; i < 6; i++) {
    const y = 60 + i * 34;
    const x0 = (i * 263 + time * 2) % (W + 200) - 100;
    ctx.beginPath();
    ctx.moveTo(x0, y);
    ctx.quadraticCurveTo(x0 + 120, y - 8, x0 + 260, y + 4);
    ctx.stroke();
  }

  // Low sun, slightly left of centre, sinking as the phase deepens.
  const sunX = W * 0.36;
  const sunY = CONFIG.camera.horizonY - 72 + Math.sin(time * 0.1) * 2 + phase * 34;
  if (phase < 1.6) {
    const halo = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 170);
    halo.addColorStop(0, `rgba(255, 214, 130, ${0.9 * (1 - phase * 0.4)})`);
    halo.addColorStop(0.35, `rgba(255, 179, 71, ${0.45 * (1 - phase * 0.4)})`);
    halo.addColorStop(1, 'rgba(255, 179, 71, 0)');
    ctx.fillStyle = halo;
    ctx.fillRect(sunX - 180, sunY - 180, 360, 360);
    ctx.fillStyle = P.sunCore;
    ctx.beginPath();
    ctx.arc(sunX, sunY, Math.max(8, 30 - phase * 8), 0, Math.PI * 2);
    ctx.fill();
  }

  // Moon and stars once night falls.
  if (phase > 1.1) {
    const moonX = W * 0.72;
    const moonY = 120;
    ctx.fillStyle = `rgba(235, 240, 255, ${Math.min(1, phase - 1.1)})`;
    ctx.beginPath();
    ctx.arc(moonX, moonY, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = `rgba(200, 210, 240, ${Math.min(1, phase - 1.1) * 0.8})`;
    ctx.beginPath();
    ctx.arc(moonX - 7, moonY - 4, 5, 0, Math.PI * 2);
    ctx.arc(moonX + 6, moonY + 7, 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = `rgba(255, 255, 255, ${(phase - 1.1) * 0.9})`;
    for (let i = 0; i < 70; i++) {
      const x = (i * 197.3) % W;
      const y = (i * 89.7) % 220;
      const tw = 0.5 + 0.5 * Math.sin(time * 2 + i);
      ctx.globalAlpha = tw * Math.min(1, phase - 1.1);
      ctx.fillRect(x, y, 2, 2);
    }
    ctx.globalAlpha = 1;
  }
}

// Clouds with volume: a shaded underside ellipse, then lit puffs on
// top, so each cloud reads as a solid shape in the light.
export function drawClouds(ctx, world, plane, time, phase) {
  const dark = phaseDark(phase);
  for (const cl of world.clouds) {
    const driftX = cl.x + Math.sin(time * 0.02 + cl.y) * cl.drift * 4;
    const p = project(plane, driftX, cl.y, cl.z);
    if (!p) continue;
    const w = 90 * cl.scale * p.s;
    const h = 22 * cl.scale * p.s;
    if (w < 4) continue;
    // Shaded underside.
    ctx.fillStyle = `rgba(120, 110, 140, ${0.26 * (1 - dark * 0.6)})`;
    ctx.beginPath();
    ctx.ellipse(p.sx, p.sy + h * 0.35, w, h * 0.8, 0, 0, Math.PI * 2);
    ctx.fill();
    // Lit puffs.
    ctx.fillStyle = `rgba(255, 244, 224, ${0.9 * (1 - dark * 0.55)})`;
    ctx.beginPath();
    ctx.ellipse(p.sx, p.sy, w, h, 0, 0, Math.PI * 2);
    for (let i = 0; i < cl.puffs; i++) {
      const off = (i - (cl.puffs - 1) / 2) * w * 0.55;
      ctx.ellipse(p.sx + off, p.sy - h * 0.25 + (i % 2) * h * 0.2, w * 0.55, h * 0.85, 0, 0, Math.PI * 2);
    }
    ctx.fill();
    // Warm rim where the sun catches the edge.
    ctx.strokeStyle = `rgba(255, 200, 120, ${0.5 * (1 - dark)})`;
    ctx.lineWidth = Math.max(1, 2 * p.s);
    ctx.beginPath();
    ctx.ellipse(p.sx, p.sy, w, h, 0, Math.PI * 1.05, Math.PI * 1.95);
    ctx.stroke();
  }
}
