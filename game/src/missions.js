// Skyhook v3 — the courier day, four missions with different goals:
// a timed ring course with a combo multiplier, a cargo pickup on the
// home runway, a delivery to the far island, and a timed night landing
// scored on touchdown accuracy. Tracks score, combo, the mission
// timer and the flash messages the HUD shows.
import { CONFIG } from './config.js';
import { ringPosition, touchdownQuality } from './world.js';

export const MISSION_NAMES = [
  'Ring course — beat the par time',
  'Cargo pickup — land and load',
  'Deliver the cargo to the far island',
  'Night landing — beat the clock, touch down on the lights',
];

export function createMissions(world) {
  return {
    stage: 0,
    ringsPassed: 0,
    combo: 0,
    bestCombo: 0,
    score: 0,
    elapsed: 0,
    stageTime: 0,
    nightTimer: 120, // seconds left once the night leg starts
    message: '',
    messageUntil: 0,
    landedOnce: false,
    cargoLoaded: false,
    delivered: false,
    nightLanded: false,
    touchdownLabel: '',
    world,
  };
}

export function missionObjective(m) {
  if (m.stage === 0) {
    const par = CONFIG.scoring.ringCoursePar;
    const left = Math.max(0, par - Math.floor(m.stageTime));
    return `MISSION 1 — ${MISSION_NAMES[0]}: ${m.ringsPassed} of ${m.world.rings.length} rings · par ${par}s · ${left}s to par`;
  }
  if (m.stage === 1) return `MISSION 2 — ${MISSION_NAMES[1]}: slow down, line up, touch down gently — the bowser refuels you`;
  if (m.stage === 2) return `MISSION 3 — ${MISSION_NAMES[2]}: fly the gold ring over the far island`;
  const t = Math.max(0, Math.ceil(m.nightTimer));
  return `MISSION 4 — Night landing: ${t}s left · follow the runway lights home`;
}

export function flashMessage(m, text, now, seconds) {
  m.message = text;
  m.messageUntil = now + (seconds || 2.4);
}

// Ring pass: the next ring in sequence, close in 3D to the plane. The
// ring's live position is used, so a moving ring must be flown, not
// aimed at where it was.
function ringReached(ring, plane, now) {
  const pos = ringPosition(ring, now);
  const dx = plane.x - pos.x;
  const dy = plane.alt - pos.y;
  const dz = plane.z - pos.z;
  return Math.sqrt(dx * dx + dy * dy + dz * dz) < ring.radius + 6;
}

function touchdownWord(q) {
  if (q >= 0.85) return 'PERFECT TOUCHDOWN';
  if (q >= 0.65) return 'GOOD TOUCHDOWN';
  if (q >= 0.4) return 'ROUGH TOUCHDOWN';
  return 'OFF-CENTRE TOUCHDOWN';
}

export function updateMissions(m, plane, events, dt, now, audio) {
  m.elapsed += dt;
  m.stageTime += dt;
  const S = CONFIG.scoring;

  if (m.stage === 3) m.nightTimer -= dt;

  if (m.stage === 0) {
    const next = m.world.rings[m.ringsPassed];
    if (next && ringReached(next, plane, now)) {
      next.passed = true;
      m.ringsPassed++;
      m.combo = Math.min(S.comboCap, m.combo + 1);
      m.bestCombo = Math.max(m.bestCombo, m.combo);
      const gain = S.ringBase * m.combo;
      m.score += gain;
      flashMessage(m, `RING ${m.ringsPassed}/${m.world.rings.length}  +${gain}  ·  COMBO x${m.combo}`, now);
      if (audio) audio.ringBlip(m.combo);
      if (m.ringsPassed >= m.world.rings.length) {
        const timeBonus = Math.max(0, Math.round((S.ringCoursePar - m.stageTime) * S.timeBonusPerSecond));
        m.score += timeBonus;
        flashMessage(m, `COURSE CLEAR — TIME BONUS +${timeBonus} · HEAD HOME AND LAND`, now, 3.5);
        if (audio) audio.landChime();
        m.stage = 1;
        m.stageTime = 0;
      }
    }
  }

  if (m.stage === 2) {
    const ring = m.world.deliveryRing;
    if (!ring.passed && ringReached(ring, plane, now)) {
      ring.passed = true;
      m.delivered = true;
      m.score += S.delivery;
      const fuelBonus = Math.round(plane.fuel * S.fuelBonusPerUnit);
      m.score += fuelBonus;
      flashMessage(m, `CARGO DELIVERED  +${S.delivery}  ·  FUEL BONUS +${fuelBonus}`, now, 4);
      if (audio) audio.victoryFanfare();
      // Dusk falls fast: mission 4 is a timed night landing.
      m.stage = 3;
      m.stageTime = 0;
      m.nightTimer = 120;
      flashMessage(m, 'DUSK FALLING — 120s TO LAND ON THE LIGHTS', now, 4);
    }
  }

  for (const ev of events) {
    if (ev === 'hard-landing') {
      flashMessage(m, `HARD LANDING — AIRFRAME DAMAGE +${CONFIG.flight.hardLandingDamage}%`, now, 3);
      if (audio) audio.crashThud();
    }
    if (ev === 'landed' && m.stage === 1) {
      m.landedOnce = true;
      m.cargoLoaded = true;
      const soft = plane.verticalSpeed >= -CONFIG.flight.hardLandingSink + 5;
      const gain = S.cargoLoaded + (soft ? S.softLandingBonus : 0);
      m.score += gain;
      flashMessage(m, soft ? `CARGO LOADED  +${gain} — SMOOTH TOUCHDOWN` : `CARGO LOADED  +${S.cargoLoaded}`, now, 3);
      if (audio) audio.landChime();
      m.stage = 2;
      m.stageTime = 0;
      flashMessage(m, 'CARGO LOADED — TAKE OFF AND DELIVER IT', now, 3.5);
    }
    if (ev === 'landed' && m.stage === 3) {
      m.nightLanded = true;
      const q = touchdownQuality(m.world, plane.x, plane.z);
      const soft = plane.verticalSpeed >= -CONFIG.flight.hardLandingSink + 5;
      const label = touchdownWord(q.total);
      m.touchdownLabel = label;
      const timeBonus = Math.max(0, Math.round(m.nightTimer * S.timeBonusPerSecond));
      const gain = S.nightLanding + (soft ? S.softLandingBonus : 0)
        + (q.total >= 0.85 ? S.perfectTouchdownBonus : 0) + timeBonus;
      const fuelBonus = Math.round(plane.fuel * S.fuelBonusPerUnit);
      m.score += gain + fuelBonus;
      flashMessage(m, `${label}  +${gain}  ·  TIME +${timeBonus} · FUEL +${fuelBonus}`, now, 4);
      if (audio) audio.victoryFanfare();
      return 'victory';
    }
    if (ev === 'takeoff' && m.stage === 1) {
      flashMessage(m, 'AIRBORNE — LINE UP FOR THE RUNWAY', now, 2.5);
    }
    if (ev === 'takeoff' && m.stage === 2) {
      flashMessage(m, 'CARGO ABOARD — FLY THE GOLD RING', now, 2.5);
    }
    if (ev === 'ditched') return 'ditched';
    if (ev === 'crashed-terrain') return 'crashed';
  }

  if (plane.fuel <= 0 && plane.alt <= 0.5 && (m.stage === 2 || m.stage === 3)) return 'out-of-fuel';
  return null;
}
