// Skyhook v3 — the ground and the sea: water with a sun-glitter
// path, drifting cloud shadows and whitecaps; islands drawn in
// contour bands (sand, light grass, dark grass, rock peak) with palms,
// round trees, cliff faces and, on the home island, a little town
// whose windows light up at dusk, a hangar and a control tower; and
// the home runway with threshold bars, numbers, touchdown-zone
// stripes, PAPI lights and glowing edge lights, plus gulls circling
// the home island.
import { CONFIG } from './config.js';
import { mix3, mixHex, phaseDark } from './color.js';
import { project } from './projection.js';
import { terrainHeight, runwayCorners } from './world.js';

const { width: W, height: H } = CONFIG.canvas;
const P = CONFIG.palette;

export function drawSea(ctx, world, plane, time, phase) {
  const g = ctx.createLinearGradient(0, CONFIG.camera.horizonY, 0, H);
  g.addColorStop(0, mix3(P.seaFar, P.duskSeaFar, P.nightSeaFar, phase));
  g.addColorStop(1, mix3(P.seaNear, P.duskSeaNear, P.nightSeaNear, phase));
  ctx.fillStyle = g;
  ctx.fillRect(0, CONFIG.camera.horizonY, W, H - CONFIG.camera.horizonY);
  // Haze band where the sea meets the sky.
  ctx.fillStyle = `rgba(247, 200, 115, ${0.25 * (1 - phaseDark(phase))})`;
  ctx.fillRect(0, CONFIG.camera.horizonY - 4, W, 10);
  // Sun glitter path on the water, widening toward the camera.
  ctx.fillStyle = `rgba(255, 205, 120, ${0.35 * (1 - phaseDark(phase) * 0.8)})`;
  for (let i = 0; i < 26; i++) {
    const x = W * 0.36 + Math.sin(i * 12.9898 + time * 0.4) * (30 + i * 7);
    const y = CONFIG.camera.horizonY + 26 + i * 16;
    ctx.fillRect(x, y, 26 - i * 0.6, 2);
  }
  // Cloud shadows drifting across the sea.
  ctx.fillStyle = `rgba(10, 20, 40, ${0.16 * (1 - phaseDark(phase) * 0.5)})`;
  for (const cl of world.clouds) {
    const driftX = cl.x + Math.sin(time * 0.02 + cl.y) * cl.drift * 4;
    const p = project(plane, driftX, 0, cl.z);
    if (!p || p.sy < CONFIG.camera.horizonY) continue;
    const w = 110 * cl.scale * p.s;
    const h = w * 0.28;
    if (w < 5) continue;
    ctx.beginPath();
    ctx.ellipse(p.sx, p.sy, w, h, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Whitecaps near shores.
  ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
  for (const cap of world.whitecaps) {
    const p = project(plane, cap.x, 0, cap.z);
    if (!p || p.sy < CONFIG.camera.horizonY) continue;
    ctx.beginPath();
    ctx.ellipse(p.sx, p.sy, cap.size * p.s, cap.size * p.s * 0.3, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawPalm(ctx, x, y, size, lean) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(lean);
  ctx.strokeStyle = '#5a3d24';
  ctx.lineWidth = Math.max(1.5, size * 0.9);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0, -size * 7);
  ctx.stroke();
  ctx.fillStyle = '#3f7a33';
  for (let i = 0; i < 5; i++) {
    const a = -Math.PI / 2 + (i - 2) * 0.5;
    ctx.beginPath();
    ctx.ellipse(Math.cos(a) * size * 3.4, -size * 7 + Math.sin(a) * size * 3.4, size * 3.6, size * 1.2, a, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawTree(ctx, x, y, size, hue) {
  ctx.strokeStyle = '#4a3220';
  ctx.lineWidth = Math.max(1.5, size * 0.7);
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x, y - size * 5);
  ctx.stroke();
  ctx.fillStyle = hue;
  ctx.beginPath();
  ctx.arc(x, y - size * 7, size * 3.4, 0, Math.PI * 2);
  ctx.arc(x - size * 2.4, y - size * 5, size * 2.2, 0, Math.PI * 2);
  ctx.arc(x + size * 2.4, y - size * 5, size * 2.2, 0, Math.PI * 2);
  ctx.fill();
}

function drawHouse(ctx, x, y, w, h, roof, lit, phase) {
  // Walls.
  ctx.fillStyle = mixHex('#f2e6c8', '#8a7a68', phaseDark(phase) * 0.7);
  ctx.fillRect(x - w / 2, y - h, w, h);
  // Roof.
  ctx.fillStyle = mixHex(roof, '#3a2c24', phaseDark(phase) * 0.6);
  ctx.beginPath();
  ctx.moveTo(x - w / 2 - 2, y - h);
  ctx.lineTo(x, y - h - w * 0.45);
  ctx.lineTo(x + w / 2 + 2, y - h);
  ctx.closePath();
  ctx.fill();
  // Lit window once dusk falls.
  if (lit && phase > 0.7) {
    ctx.fillStyle = `rgba(255, 205, 110, ${Math.min(1, (phase - 0.7) * 1.6)})`;
    ctx.fillRect(x - w * 0.22, y - h * 0.75, w * 0.2, h * 0.35);
    ctx.fillRect(x + w * 0.05, y - h * 0.75, w * 0.2, h * 0.35);
  }
}

export function drawIslands(ctx, world, plane, phase) {
  const dark = phaseDark(phase);
  const sorted = [...world.islands].sort((a, b) => {
    const da = Math.hypot(a.x - plane.x, a.z - plane.z);
    const db = Math.hypot(b.x - plane.x, b.z - plane.z);
    return db - da;
  });
  for (const is of sorted) {
    const p = project(plane, is.x, 0, is.z);
    if (!p) continue;
    const rx = is.radius * p.s;
    const ry = rx * 0.34;
    if (rx < 3 || p.sy < CONFIG.camera.horizonY - 30) continue;
    // Contour bands: sand rim, light grass, dark grass, inner rise.
    ctx.fillStyle = mixHex(P.sand, '#8a7a68', dark * 0.6);
    ctx.beginPath();
    ctx.ellipse(p.sx, p.sy, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = mixHex(P.grassLight, '#3d5a34', dark * 0.6);
    ctx.beginPath();
    ctx.ellipse(p.sx, p.sy - ry * 0.06, rx * 0.88, ry * 0.86, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = is.kind === 'delivery'
      ? mixHex(P.deliveryGreen, '#3d5a34', dark * 0.6)
      : mixHex(P.grass, '#2c4a26', dark * 0.6);
    ctx.beginPath();
    ctx.ellipse(p.sx, p.sy - ry * 0.1, rx * 0.68, ry * 0.68, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = mixHex(P.grassDark, '#24351e', dark * 0.6);
    ctx.beginPath();
    ctx.ellipse(p.sx, p.sy - ry * 0.14, rx * 0.42, ry * 0.42, 0, 0, Math.PI * 2);
    ctx.fill();
    // Cliff face on the tall islands: a grey-brown slab on the slope.
    for (const cliff of is.cliffs) {
      const cp = project(plane, cliff.x, is.peak * 0.45, cliff.z);
      if (!cp) continue;
      const cw = cliff.w * cp.s;
      if (cw < 3) continue;
      ctx.fillStyle = mixHex(P.rock, '#4a4038', dark * 0.5);
      ctx.beginPath();
      ctx.moveTo(cp.sx - cw / 2, cp.sy + cw * 0.22);
      ctx.lineTo(cp.sx - cw * 0.28, cp.sy - cw * 0.5);
      ctx.lineTo(cp.sx + cw * 0.3, cp.sy - cw * 0.42);
      ctx.lineTo(cp.sx + cw / 2, cp.sy + cw * 0.22);
      ctx.closePath();
      ctx.fill();
    }
    // Mountain: a shaded dome rising from the island, with a rock cap.
    const peak = project(plane, is.x, is.peak, is.z);
    if (peak && peak.sy < p.sy) {
      const baseW = rx * 0.42;
      const baseY = p.sy - ry * 0.1;
      ctx.fillStyle = mixHex(P.grassDark, '#24351e', dark * 0.6);
      ctx.beginPath();
      ctx.moveTo(p.sx - baseW, baseY);
      ctx.quadraticCurveTo(p.sx, peak.sy - (baseY - peak.sy) * 0.12, p.sx + baseW, baseY);
      ctx.closePath();
      ctx.fill();
      // Sunlit slope on the left half of the dome.
      ctx.fillStyle = `rgba(255, 220, 150, ${0.18 * (1 - dark)})`;
      ctx.beginPath();
      ctx.moveTo(p.sx - baseW, baseY);
      ctx.quadraticCurveTo(p.sx, peak.sy - (baseY - peak.sy) * 0.12, p.sx, peak.sy);
      ctx.lineTo(p.sx, baseY);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = mixHex(P.rock, '#5a5048', dark * 0.5);
      ctx.beginPath();
      ctx.moveTo(peak.sx - baseW * 0.22, peak.sy + (baseY - peak.sy) * 0.3);
      ctx.lineTo(peak.sx, peak.sy);
      ctx.lineTo(peak.sx + baseW * 0.22, peak.sy + (baseY - peak.sy) * 0.3);
      ctx.closePath();
      ctx.fill();
    }
    // Round trees inland, palms on the beach rim.
    for (const tree of is.trees) {
      const tp = project(plane, tree.x, 0, tree.z);
      if (!tp || tp.sy < CONFIG.camera.horizonY) continue;
      const size = Math.max(2, 5 * tp.s * tree.size);
      if (size < 2.5) continue;
      drawTree(ctx, tp.sx, tp.sy, size, tree.hue);
    }
    for (const palm of is.palms) {
      const pp = project(plane, palm.x, 0, palm.z);
      if (!pp || pp.sy < CONFIG.camera.horizonY) continue;
      const size = Math.max(2, 5 * pp.s * palm.size);
      if (size < 2.5) continue;
      drawPalm(ctx, pp.sx, pp.sy, size, palm.lean);
    }
    // The town on the home island: houses, a hangar and a tower.
    if (is.kind === 'home') {
      for (const house of is.houses) {
        const hp = project(plane, house.x, 0, house.z);
        if (!hp || hp.sy < CONFIG.camera.horizonY) continue;
        const w = Math.max(3, house.w * hp.s);
        const h = Math.max(2.5, house.h * hp.s);
        if (w < 3) continue;
        drawHouse(ctx, hp.sx, hp.sy, w, h, house.roof, house.lit, phase);
      }
      const hg = project(plane, is.hangar.x, 0, is.hangar.z);
      if (hg && hg.sy >= CONFIG.camera.horizonY) {
        const w = Math.max(6, 34 * hg.s);
        const h = Math.max(5, 16 * hg.s);
        ctx.fillStyle = mixHex('#7a8894', '#3a4250', dark * 0.6);
        ctx.fillRect(hg.sx - w / 2, hg.sy - h, w, h);
        ctx.fillStyle = mixHex('#5a6672', '#2c323e', dark * 0.6);
        ctx.beginPath();
        ctx.arc(hg.sx, hg.sy - h, w * 0.5, Math.PI, 0);
        ctx.fill();
        ctx.fillStyle = '#c0392b';
        ctx.font = `bold ${Math.max(8, Math.round(10 * hg.s))}px system-ui, sans-serif`;
        ctx.textAlign = 'center';
        ctx.fillText('SKYHOOK AIR', hg.sx, hg.sy - h - 4);
      }
      const tw = project(plane, is.tower.x, 22, is.tower.z);
      if (tw) {
        const w = Math.max(2, 5 * tw.s);
        ctx.strokeStyle = mixHex('#8a94a0', '#4a5060', dark * 0.6);
        ctx.lineWidth = Math.max(1.5, w);
        ctx.beginPath();
        ctx.moveTo(tw.sx, tw.sy + 22 * tw.s);
        ctx.lineTo(tw.sx, tw.sy);
        ctx.stroke();
        ctx.fillStyle = mixHex('#c8d2dc', '#6a7484', dark * 0.6);
        ctx.fillRect(tw.sx - w * 1.4, tw.sy - 6 * tw.s, w * 2.8, 6 * tw.s);
        if (phase > 0.9) {
          ctx.fillStyle = `rgba(255, 90, 70, ${0.5 + 0.5 * Math.sin(performance.now() / 300)})`;
          ctx.beginPath();
          ctx.arc(tw.sx, tw.sy - 8 * tw.s, Math.max(2, 3 * tw.s), 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
    if (is.kind === 'delivery' && p.sx > 70 && p.sx < W - 70) {
      ctx.fillStyle = '#fff3c4';
      ctx.font = `bold ${Math.max(11, Math.round(13 * p.s))}px system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.lineWidth = 3;
      ctx.strokeStyle = 'rgba(20, 30, 50, 0.7)';
      ctx.strokeText('DELIVERY ISLAND', p.sx, p.sy - ry - 10);
      ctx.fillText('DELIVERY ISLAND', p.sx, p.sy - ry - 10);
    }
  }
}

export function drawRunway(ctx, world, plane, time, phase) {
  const dark = phaseDark(phase);
  const corners = runwayCorners(world).map((c) => project(plane, c.x, 0, c.z));
  if (corners.some((c) => !c)) return;
  ctx.fillStyle = P.runway;
  ctx.beginPath();
  ctx.moveTo(corners[0].sx, corners[0].sy);
  for (let i = 1; i < 4; i++) ctx.lineTo(corners[i].sx, corners[i].sy);
  ctx.closePath();
  ctx.fill();
  // Centreline dashes.
  ctx.strokeStyle = P.runwayLine;
  ctx.lineWidth = Math.max(1, 2.5 * corners[0].s);
  ctx.setLineDash([14, 12]);
  ctx.beginPath();
  const a = project(plane, world.home.x, 0, world.home.z - CONFIG.runway.length / 2 + 6);
  const b = project(plane, world.home.x, 0, world.home.z + CONFIG.runway.length / 2 - 6);
  if (a && b) {
    ctx.moveTo(a.sx, a.sy);
    ctx.lineTo(b.sx, b.sy);
    ctx.stroke();
  }
  ctx.setLineDash([]);
  // Threshold bars at both ends, and the runway number 09.
  for (const end of [-1, 1]) {
    const z0 = world.home.z + end * (CONFIG.runway.length / 2 - 4);
    for (let i = -2; i <= 2; i++) {
      const p1 = project(plane, world.home.x + i * 4 - 2, 0, z0 - end * 5);
      const p2 = project(plane, world.home.x + i * 4 + 2, 0, z0 - end * 5);
      if (!p1 || !p2) continue;
      ctx.fillStyle = P.runwayLine;
      ctx.fillRect(Math.min(p1.sx, p2.sx), Math.min(p1.sy, p2.sy), Math.abs(p2.sx - p1.sx) + 1, Math.max(1.5, 6 * p1.s));
    }
  }
  const num = project(plane, world.home.x, 0, world.home.z - CONFIG.runway.length / 2 + 26);
  if (num && num.s > 0.25) {
    ctx.fillStyle = P.runwayLine;
    ctx.font = `bold ${Math.max(10, Math.round(16 * num.s))}px system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText('09', num.sx, num.sy);
  }
  // Touchdown-zone stripes (two pairs of bars each side).
  for (const end of [-1, 1]) {
    for (const off of [28, 48]) {
      const z0 = world.home.z + end * off;
      for (const side of [-1, 1]) {
        const p1 = project(plane, world.home.x + side * 6 - 3, 0, z0);
        const p2 = project(plane, world.home.x + side * 6 + 3, 0, z0);
        if (!p1 || !p2) continue;
        ctx.fillStyle = P.runwayLine;
        ctx.fillRect(Math.min(p1.sx, p2.sx), Math.min(p1.sy, p2.sy), Math.abs(p2.sx - p1.sx) + 1, Math.max(1.5, 10 * p1.s));
      }
    }
  }
  // PAPI lights beside the threshold: two red, two white when on glide.
  for (let i = 0; i < 4; i++) {
    const lp = project(plane, world.home.x - CONFIG.runway.width / 2 - 8, 0, world.home.z + CONFIG.runway.length / 2 - 30 - i * 7);
    if (!lp) continue;
    const r = Math.max(2, 4 * lp.s);
    ctx.fillStyle = i < 2 ? '#ff5a4a' : '#ffffff';
    ctx.beginPath();
    ctx.arc(lp.sx, lp.sy, r, 0, Math.PI * 2);
    ctx.fill();
    if (phase > 0.7) {
      ctx.fillStyle = `rgba(255, 220, 110, ${0.25 * phase})`;
      ctx.beginPath();
      ctx.arc(lp.sx, lp.sy, r * 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Runway edge lights: always drawn, but they glow once dusk falls.
  const glow = 0.25 + dark * 0.75;
  const edgeCount = 9;
  for (let side = -1; side <= 1; side += 2) {
    for (let i = 0; i < edgeCount; i++) {
      const along = -CONFIG.runway.length / 2 + (i / (edgeCount - 1)) * CONFIG.runway.length;
      const lp = project(plane, world.home.x + side * (CONFIG.runway.width / 2 + 2), 0, world.home.z + along);
      if (!lp) continue;
      const r = Math.max(1.5, 3.5 * lp.s);
      ctx.fillStyle = `rgba(255, 220, 110, ${glow})`;
      ctx.beginPath();
      ctx.arc(lp.sx, lp.sy, r, 0, Math.PI * 2);
      ctx.fill();
      if (phase > 0.8) {
        ctx.fillStyle = `rgba(255, 220, 110, ${0.25 * (phase - 0.8)})`;
        ctx.beginPath();
        ctx.arc(lp.sx, lp.sy, r * 3, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  // Threshold lights (green) and the rotating beacon on the home island.
  if (phase > 0.3) {
    const th = project(plane, world.home.x, 2, world.home.z + CONFIG.runway.length / 2);
    if (th) {
      ctx.fillStyle = '#7ee787';
      ctx.beginPath();
      ctx.arc(th.sx, th.sy, Math.max(2, 4 * th.s), 0, Math.PI * 2);
      ctx.fill();
    }
    const beacon = project(plane, world.home.x + 40, 26, world.home.z - 40);
    if (beacon) {
      const blink = (Math.sin(time * 4) + 1) / 2;
      ctx.fillStyle = `rgba(255, 90, 70, ${0.35 + blink * 0.65})`;
      ctx.beginPath();
      ctx.arc(beacon.sx, beacon.sy, Math.max(2, 5 * beacon.s), 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

// Gulls circling the home island at low altitude.
export function drawBirds(ctx, world, plane, time) {
  ctx.strokeStyle = 'rgba(40, 40, 50, 0.7)';
  ctx.lineWidth = 2;
  for (const bird of world.birds) {
    const a = time * bird.speed + bird.phase;
    const x = world.home.x + Math.cos(a) * bird.radius;
    const z = world.home.z + Math.sin(a) * bird.radius;
    const p = project(plane, x, bird.height, z);
    if (!p || p.s < 0.3) continue;
    const flap = Math.sin(time * 6 + bird.phase * 5) * 3 * p.s;
    const w = 7 * p.s;
    ctx.beginPath();
    ctx.moveTo(p.sx - w, p.sy - flap);
    ctx.quadraticCurveTo(p.sx, p.sy + 2 * p.s, p.sx + w, p.sy - flap);
    ctx.stroke();
  }
}
