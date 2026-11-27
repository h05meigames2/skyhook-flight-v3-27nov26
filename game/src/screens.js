// Skyhook v3 — the full-screen panels: title, pause, crash and
// victory. The title sells the whole courier day at a glance; the
// victory panel breaks the score down so the run reads as a story.
import { CONFIG } from './config.js';
import { roundRect } from './projection.js';

const { width: W, height: H } = CONFIG.canvas;

function overlayPanel(ctx, title, lines, accent) {
  ctx.fillStyle = 'rgba(10, 14, 24, 0.62)';
  ctx.fillRect(0, 0, W, H);
  // The panel sizes itself to its lines, so no line ever spills
  // past the border: title at 210, lines from 270, 32 px apart.
  const panelH = 170 + (lines.length - 1) * 32;
  ctx.fillStyle = 'rgba(12, 18, 30, 0.88)';
  ctx.strokeStyle = accent;
  ctx.lineWidth = 2;
  roundRect(ctx, W / 2 - 330, 140, 660, panelH, 16);
  ctx.fill();
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = accent;
  ctx.font = 'bold 46px system-ui, sans-serif';
  ctx.fillText(title, W / 2, 210);
  ctx.fillStyle = '#f5e6c8';
  ctx.font = '18px system-ui, sans-serif';
  lines.forEach((line, i) => ctx.fillText(line, W / 2, 270 + i * 32));
}

export function drawTitle(ctx, game) {
  overlayPanel(ctx, 'SKYHOOK', [
    'Bush-pilot courier over a golden-hour archipelago.',
    '',
    'Mission 1 — RING COURSE: fly 6 moving rings, beat the par time,',
    '  build a combo — each ring pays more than the last.',
    'Mission 2 — CARGO PICKUP: land on the home runway, load up,',
    '  refuel at the bowser while you are parked.',
    'Mission 3 — DELIVERY: fly the gold ring over the far island.',
    'Mission 4 — NIGHT LANDING: 120 seconds to touch down on the',
    '  lit runway — centreline and softness decide the bonus.',
    '',
    'Hard landings bend the airframe — damage slows you down.',
    'W/S throttle · A/D or mouse steer · I/K pitch',
    'P pause · M mute · R restart',
    '',
    'Press ENTER to take off',
  ], '#ffd94a');
}

export function drawPaused(ctx) {
  overlayPanel(ctx, 'PAUSED', ['Press P to keep flying.', 'M mute · R restart from the runway.'], '#7fd4ff');
}

export function drawGameOver(ctx, game, reason) {
  overlayPanel(ctx, 'CRASHED', [
    reason,
    '',
    `Score: ${game.missions.score}`,
    `Rings flown: ${game.missions.ringsPassed} of ${game.world.rings.length} · Best combo x${game.missions.bestCombo}`,
    `Damage: ${Math.round(game.plane.damage)}% · Fuel left: ${Math.round(game.plane.fuel)}%`,
    '',
    'Press R or ENTER to try again',
  ], '#ff6b5e');
}

export function drawVictory(ctx, game) {
  const fuelBonus = Math.round(game.plane.fuel * CONFIG.scoring.fuelBonusPerUnit);
  overlayPanel(ctx, 'DELIVERED!', [
    'Cargo delivered — and a night landing on the lit runway.',
    '',
    `Score: ${game.missions.score}  (${game.missions.touchdownLabel || 'Night landing'})`,
    `Rings ${game.missions.ringsPassed}/${game.world.rings.length} · Best combo x${game.missions.bestCombo}`,
    `Time: ${Math.round(game.missions.elapsed)}s · Fuel left: ${Math.round(game.plane.fuel)}% (+${fuelBonus})`,
    `Damage: ${Math.round(game.plane.damage)}%`,
    '',
    'Press R or ENTER to fly again',
  ], '#7ee787');
}
