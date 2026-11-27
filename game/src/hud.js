// Skyhook v3 — the lit HUD: altitude and speed readouts, a compass
// tape, score and fuel with a segmented bar, a wind dial with an
// arrow and a gust warning, an attitude indicator (artificial horizon
// that pitches and banks with the plane), throttle and damage gauges,
// the combo badge, the mission objective line, flash messages, a live
// minimap of the archipelago, and the controls hint.
import { CONFIG } from './config.js';
import { missionObjective } from './missions.js';
import { windCompassLabel, crosswindKnots } from './wind.js';
import { ringPosition } from './world.js';
import { roundRect } from './projection.js';

const { width: W, height: H } = CONFIG.canvas;

function headingLabel(deg) {
  const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  return dirs[Math.round(deg / 45) % 8];
}

// Artificial horizon: a small round gauge whose horizon line pitches
// and rolls with the plane, with a fixed aircraft symbol in the middle.
function drawAttitude(ctx, game) {
  const { plane } = game;
  const cx = 92;
  const cy = H - 118;
  const r = 52;
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.clip();
  ctx.translate(cx, cy);
  ctx.rotate(-plane.bank * 0.9);
  const pitchOff = Math.max(-r, Math.min(r, plane.pitch * 120));
  ctx.translate(0, pitchOff);
  ctx.fillStyle = '#3a6ea8';
  ctx.fillRect(-r - 4, -r - 4, (r + 4) * 2, r + 4);
  ctx.fillStyle = '#7a5a34';
  ctx.fillRect(-r - 4, 0, (r + 4) * 2, r + 4);
  ctx.strokeStyle = '#f5e6c8';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-r - 4, 0);
  ctx.lineTo(r + 4, 0);
  ctx.stroke();
  ctx.restore();
  // Gauge rim and fixed aircraft symbol.
  ctx.strokeStyle = 'rgba(245, 230, 200, 0.8)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#ffd94a';
  ctx.beginPath();
  ctx.moveTo(cx, cy - 4);
  ctx.lineTo(cx + 16, cy + 4);
  ctx.lineTo(cx + 6, cy + 4);
  ctx.lineTo(cx, cy + 1);
  ctx.lineTo(cx - 6, cy + 4);
  ctx.lineTo(cx - 16, cy + 4);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#f5e6c8';
  ctx.font = 'bold 11px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('ATTITUDE', cx, cy + r + 14);
}

// Minimap: the archipelago from above — islands, town, runway, rings,
// delivery island and the plane, with the next target ringed.
function drawMinimap(ctx, game) {
  const { world, plane, missions } = game;
  const mw = 200;
  const mh = 150;
  const mx = W - mw - 16;
  const my = H - mh - 16;
  const scale = mw / CONFIG.world.size;
  const toMap = (x, z) => ({ x: mx + mw / 2 + x * scale, y: my + mh / 2 + z * scale });

  ctx.fillStyle = 'rgba(12, 18, 30, 0.6)';
  roundRect(ctx, mx, my, mw, mh, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(245, 230, 200, 0.4)';
  ctx.lineWidth = 1;
  ctx.stroke();

  for (const is of world.islands) {
    const c = toMap(is.x, is.z);
    const r = Math.max(2, is.radius * scale);
    ctx.fillStyle = is.kind === 'delivery' ? '#6d9a52' : '#5d8a4a';
    ctx.beginPath();
    ctx.ellipse(c.x, c.y, r, r * 0.8, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Town as a warm dot on the home island.
  const town = toMap(world.home.x, world.home.z + 90);
  ctx.fillStyle = '#ffd94a';
  ctx.beginPath();
  ctx.arc(town.x, town.y, 2.5, 0, Math.PI * 2);
  ctx.fill();
  // Runway as a pale strip on the home island.
  const rc = toMap(world.home.x, world.home.z);
  ctx.strokeStyle = '#f5f0dc';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(rc.x, rc.y - 9);
  ctx.lineTo(rc.x, rc.y + 9);
  ctx.stroke();
  // Rings: the next one ringed in gold, passed ones green.
  world.rings.forEach((ring, i) => {
    const pos = ringPosition(ring, game.time);
    const c = toMap(pos.x, pos.z);
    ctx.strokeStyle = ring.passed ? '#7ee787' : i === missions.ringsPassed ? '#ffd94a' : '#7fd4ff';
    ctx.lineWidth = i === missions.ringsPassed ? 2.5 : 1.2;
    ctx.beginPath();
    ctx.arc(c.x, c.y, i === missions.ringsPassed ? 6 : 3.5, 0, Math.PI * 2);
    ctx.stroke();
  });
  if (missions.stage >= 2) {
    const d = toMap(world.deliveryRing.x, world.deliveryRing.z);
    ctx.strokeStyle = '#ffd94a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(d.x, d.y, 6, 0, Math.PI * 2);
    ctx.stroke();
  }
  // The plane: a small triangle pointing along its heading.
  const pc = toMap(plane.x, plane.z);
  ctx.save();
  ctx.translate(pc.x, pc.y);
  ctx.rotate(plane.heading);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(0, -7);
  ctx.lineTo(5, 5);
  ctx.lineTo(-5, 5);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  // North tick and label.
  ctx.fillStyle = '#f5e6c8';
  ctx.font = 'bold 11px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('N ↑', mx + 8, my + 14);
}

export function drawHUD(ctx, game) {
  const { plane, missions, time, wind } = game;
  const deg = ((plane.heading * 180) / Math.PI % 360 + 360) % 360;

  ctx.fillStyle = 'rgba(12, 18, 30, 0.55)';
  ctx.fillRect(0, 0, W, 64);
  ctx.fillStyle = '#f5e6c8';
  ctx.textAlign = 'left';
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillText(`ALT ${Math.round(plane.alt * 10)} FT`, 18, 28);
  ctx.fillText(`SPD ${Math.round(plane.speed)} KT`, 18, 54);
  // Compass tape across the top centre.
  ctx.textAlign = 'center';
  ctx.font = 'bold 17px system-ui, sans-serif';
  ctx.fillText(`${headingLabel(deg)}  ${String(Math.round(deg)).padStart(3, '0')}°`, W / 2, 28);
  ctx.strokeStyle = 'rgba(245, 230, 200, 0.7)';
  ctx.beginPath();
  ctx.moveTo(W / 2 - 150, 40);
  ctx.lineTo(W / 2 + 150, 40);
  ctx.stroke();
  for (let off = -150; off <= 150; off += 15) {
    const h = ((deg + off * 0.6) % 360 + 360) % 360;
    const major = Math.round(h) % 45 === 0;
    ctx.beginPath();
    ctx.moveTo(W / 2 + off, 40);
    ctx.lineTo(W / 2 + off, 40 + (major ? 10 : 5));
    ctx.stroke();
  }
  // Score, fuel and throttle on the right.
  ctx.textAlign = 'right';
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillText(`SCORE ${missions.score}`, W - 18, 28);
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillStyle = plane.fuel < 20 ? '#ff6b5e' : '#f5e6c8';
  ctx.fillText(`FUEL ${Math.round(plane.fuel)}%`, W - 18, 54);
  // Segmented fuel bar.
  for (let i = 0; i < 10; i++) {
    const on = plane.fuel > i * 10;
    ctx.fillStyle = on ? (plane.fuel < 20 ? '#ff6b5e' : '#7ee787') : 'rgba(255, 255, 255, 0.18)';
    ctx.fillRect(W - 168 + i * 15.4, 62, 13, 8);
  }
  if (plane.refuelling) {
    ctx.fillStyle = '#7ee787';
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.fillText('REFUELLING…', W - 18, 84);
  }
  // Wind dial: direction, speed, gust warning, and a crosswind arrow.
  if (wind) {
    ctx.textAlign = 'right';
    ctx.font = 'bold 14px system-ui, sans-serif';
    ctx.fillStyle = wind.gusting ? '#ffb347' : '#cfe3f5';
    const gust = wind.gusting ? ' · GUST!' : '';
    ctx.fillText(`WIND ${windCompassLabel(wind)} ${Math.round(wind.speed)} KT${gust}`, W - 18, 104);
    // Crosswind arrow under the wind line: points where the wind pushes.
    const cross = crosswindKnots(wind, plane.heading);
    const ax = W - 60;
    const ay = 126;
    ctx.strokeStyle = 'rgba(207, 227, 245, 0.8)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(ax, ay, 12, 0, Math.PI * 2);
    ctx.stroke();
    ctx.save();
    ctx.translate(ax, ay);
    ctx.rotate(Math.atan2(cross, 8));
    ctx.fillStyle = '#ffd94a';
    ctx.beginPath();
    ctx.moveTo(0, -9);
    ctx.lineTo(4, 4);
    ctx.lineTo(-4, 4);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = '#cfe3f5';
    ctx.font = '11px system-ui, sans-serif';
    ctx.fillText(`X-WIND ${cross >= 0 ? '+' : ''}${Math.round(cross)} KT`, W - 82, 130);
  }
  // Combo badge under the score when a streak is running.
  if (missions.combo > 1) {
    ctx.textAlign = 'right';
    ctx.fillStyle = '#ffd94a';
    ctx.font = 'bold 18px system-ui, sans-serif';
    ctx.fillText(`COMBO x${missions.combo}`, W - 18, 150);
  }
  // Throttle bar, bottom left, next to the attitude indicator.
  ctx.textAlign = 'left';
  ctx.fillStyle = '#f5e6c8';
  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.fillText('THR', 168, H - 44);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
  ctx.fillRect(168, H - 36, 150, 10);
  ctx.fillStyle = '#ffd94a';
  ctx.fillRect(168, H - 36, 150 * plane.throttle, 10);
  // Damage gauge, bottom left above the throttle.
  if (plane.damage > 0) {
    ctx.fillStyle = '#ff6b5e';
    ctx.font = 'bold 14px system-ui, sans-serif';
    ctx.fillText(`DAMAGE ${Math.round(plane.damage)}%`, 168, H - 60);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
    ctx.fillRect(168, H - 54, 150, 8);
    ctx.fillStyle = '#ff6b5e';
    ctx.fillRect(168, H - 54, 150 * (plane.damage / 100), 8);
  }
  // Attitude indicator, bottom left.
  drawAttitude(ctx, game);
  // Objective line under the top bar.
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fff3c4';
  ctx.font = 'bold 17px system-ui, sans-serif';
  ctx.fillText(missionObjective(missions), W / 2, 92);
  // Flash message, centre screen.
  if (missions.message && time < missions.messageUntil) {
    ctx.fillStyle = '#ffd94a';
    ctx.font = 'bold 26px system-ui, sans-serif';
    ctx.fillText(missions.message, W / 2, 150);
  }
  // Low-fuel warning blink.
  if (plane.fuel < 20 && plane.fuel > 0 && Math.floor(time * 2) % 2 === 0) {
    ctx.fillStyle = '#ff6b5e';
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.fillText('LOW FUEL — LAND ON THE RUNWAY TO REFUEL', W / 2, H - 90);
  }
  // Night-landing countdown, big and red when it runs low.
  if (missions.stage === 3 && game.state === 'playing') {
    const t = Math.max(0, Math.ceil(missions.nightTimer));
    ctx.fillStyle = t < 30 ? '#ff6b5e' : '#fff3c4';
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.fillText(`LAND IN ${t}s`, W / 2, 120);
  }
  // Minimap, bottom right.
  drawMinimap(ctx, game);
  // Controls hint, faint, bottom centre.
  ctx.fillStyle = 'rgba(245, 230, 200, 0.6)';
  ctx.font = '13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('W/S throttle · A/D or mouse steer · I/K pitch · P pause · M mute', W / 2, H - 14);
}
