// Skyhook v3 — wind and gusts. A steady trade wind blows across the
// archipelago, and gusts swell and fade on a slow cycle, pushing the
// plane sideways and rocking it. The pilot reads the strength on the
// HUD's wind dial and crabs into the wind to hold the line through a
// ring.
import { CONFIG } from './config.js';
import { SeededRandom } from './random.js';

export function createWind(seed) {
  const rng = new SeededRandom(`wind-${seed}`);
  return {
    baseDirection: CONFIG.wind.baseDirection + rng.range(-0.25, 0.25),
    baseSpeed: CONFIG.wind.baseSpeed + rng.range(-1.5, 1.5),
    // Each gust has its own phase so the pattern never repeats exactly.
    gustPhase: rng.range(0, Math.PI * 2),
    gustPhase2: rng.range(0, Math.PI * 2),
    // Current values, updated every frame by updateWind.
    direction: CONFIG.wind.baseDirection,
    speed: CONFIG.wind.baseSpeed,
    gusting: false,
  };
}

// Smooth gust envelope: two slow sines layered, 0 at calm, 1 at peak.
export function updateWind(wind, time) {
  const p = CONFIG.wind.gustPeriod;
  const swell = (Math.sin((time / p) * Math.PI * 2 + wind.gustPhase) + 1) / 2;
  const ripple = (Math.sin((time / (p * 0.37)) * Math.PI * 2 + wind.gustPhase2) + 1) / 2;
  const envelope = swell * 0.75 + ripple * 0.25;
  wind.speed = wind.baseSpeed + envelope * CONFIG.wind.gustPeak;
  // The wind veers a little as it gusts, so a gust also yaws the nose.
  wind.direction = wind.baseDirection + Math.sin(time * 0.11 + wind.gustPhase) * 0.22;
  wind.gusting = envelope > 0.62;
  return wind;
}

// World-space drift the wind applies to the plane this frame, in world
// units per second. Crosswind (perpendicular to the heading) pushes the
// plane sideways; a headwind trims a little speed, a tailwind adds it.
export function windDrift(wind, heading) {
  const wx = Math.sin(wind.direction) * wind.speed;
  const wz = Math.cos(wind.direction) * wind.speed;
  const fx = Math.sin(heading);
  const fz = Math.cos(heading);
  // Sideways component, scaled down so it is a fight, not a shove.
  const sideX = wx - fx * (wx * fx + wz * fz);
  const sideZ = wz - fz * (wx * fx + wz * fz);
  const along = wx * fx + wz * fz;
  return {
    x: sideX * CONFIG.wind.driftScale,
    z: sideZ * CONFIG.wind.driftScale,
    headwind: -along, // positive = into the wind
  };
}

// Crosswind component in knots, for the HUD: positive = from the right.
export function crosswindKnots(wind, heading) {
  const rel = wind.direction - heading;
  return Math.sin(rel) * wind.speed;
}

export function windCompassLabel(wind) {
  const deg = ((wind.direction * 180) / Math.PI % 360 + 360) % 360;
  const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  return `${dirs[Math.round(deg / 45) % 8]} ${String(Math.round(deg)).padStart(3, '0')}°`;
}
