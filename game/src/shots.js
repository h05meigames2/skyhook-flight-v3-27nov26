// Skyhook v3 — deterministic screenshot staging.
// ?shot=cover|rings|cargo|night&seed=1 puts the game into a fixed,
// photogenic state so the screenshots are real renders of the game's
// own code, taken the same way every time. The cover lines the plane,
// the next ring and the home runway up in one frame; the other shots
// show the ring course, the dusk delivery and the night landing.
import { CONFIG } from './config.js';
import { createAircraft } from './aircraft.js';
import { ringPosition } from './world.js';
import { spawnRingBurst, updateParticles } from './particles.js';

function placeBefore(game, target, distance, alt, heading) {
  const { plane } = game;
  plane.x = target.x - Math.sin(heading) * distance;
  plane.z = target.z - Math.cos(heading) * distance;
  plane.alt = alt;
  plane.heading = heading;
}

export function stageShot(game, shot) {
  const { world, plane, missions } = game;
  if (shot === 'cover') {
    // Golden hour: the plane, the first glowing ring and the home
    // runway lined up in one frame, islands and sun ahead, HUD lit.
    const pos = ringPosition(world.rings[0], 6.5);
    const dir = Math.atan2(pos.x, pos.z); // from home toward the ring
    const heading = dir + Math.PI; // fly back toward home: ring, then runway
    placeBefore(game, pos, 200, pos.y, heading);
    // Step sideways so the ring and the runway read as two separate
    // targets in the frame instead of one hiding behind the other.
    const perpX = Math.cos(heading);
    const perpZ = -Math.sin(heading);
    plane.x += perpX * 70;
    plane.z += perpZ * 70;
    plane.pitch = 0.02;
    plane.bank = 0.14;
    plane.speed = 98;
    plane.throttle = 0.75;
    plane.fuel = 92;
    plane.airborne = true;
    missions.score = 0;
    game.dayPhase = 0.35;
    game.state = 'playing';
    game.time = 6.5;
    return;
  }
  if (shot === 'rings') {
    // Mid-course: two rings flown with a combo running, a golden burst
    // still sparkling at the next ring, the HUD fully lit with the
    // wind readout, the attitude gauge and the minimap.
    const next = world.rings[2];
    const prev = world.rings[1];
    world.rings[0].passed = true;
    prev.passed = true;
    missions.ringsPassed = 2;
    missions.combo = 2;
    missions.bestCombo = 2;
    missions.score = 300;
    const nextPos = ringPosition(next, 6.5);
    spawnRingBurst(game.particles, nextPos.x, nextPos.y, nextPos.z);
    // Let the burst expand a little first, so it reads as a spray of
    // sparks around the ring instead of one solid ball at its centre.
    updateParticles(game.particles, 0.45);
    const headingToRing = Math.atan2(next.x - prev.x, next.z - prev.z);
    plane.x = prev.x + Math.sin(headingToRing) * 60;
    plane.z = prev.z + Math.cos(headingToRing) * 60;
    plane.alt = next.y;
    plane.heading = headingToRing;
    plane.pitch = 0.02;
    plane.bank = 0.18;
    plane.speed = 96;
    plane.throttle = 0.72;
    plane.fuel = 78;
    plane.airborne = true;
    game.dayPhase = 0.3;
    game.state = 'playing';
    game.time = 6.5;
    return;
  }
  if (shot === 'cargo') {
    // Dusk delivery: cargo aboard, the gold delivery ring glowing over
    // the far island, town windows lit below, sun low on the horizon.
    const ring = world.deliveryRing;
    const pos = ringPosition(ring, 8.0);
    const dir = Math.atan2(world.delivery.x, world.delivery.z);
    placeBefore(game, pos, 220, pos.y, dir);
    plane.pitch = 0.02;
    plane.bank = 0.1;
    plane.speed = 102;
    plane.throttle = 0.78;
    plane.fuel = 55;
    plane.airborne = true;
    missions.stage = 2;
    missions.ringsPassed = CONFIG.world.ringCount;
    missions.cargoLoaded = true;
    missions.score = 950;
    missions.elapsed = 190;
    world.rings.forEach((r) => { r.passed = true; });
    game.dayPhase = 1.0;
    game.state = 'playing';
    game.time = 8.0;
    return;
  }
  if (shot === 'night') {
    // Night landing: deep dusk sky, runway edge lights glowing, PAPI
    // and beacon on, the plane on final approach from a three-quarter
    // angle so the lit strip reads diagonally, with the landing light
    // beam ahead and the minimap showing home dead ahead.
    Object.assign(plane, createAircraft());
    plane.x = -150;
    plane.z = -380;
    plane.alt = 55;
    plane.heading = 0.38;
    plane.pitch = -0.03;
    plane.bank = 0.12;
    plane.speed = 82;
    plane.throttle = 0.5;
    plane.fuel = 22;
    plane.airborne = true;
    missions.stage = 3;
    missions.ringsPassed = CONFIG.world.ringCount;
    missions.score = 1450;
    missions.elapsed = 231;
    missions.delivered = true;
    missions.cargoLoaded = true;
    missions.nightTimer = 64;
    world.rings.forEach((r) => { r.passed = true; });
    world.deliveryRing.passed = true;
    game.dayPhase = 1.7;
    game.state = 'playing';
    game.time = 12.0;
  }
}
