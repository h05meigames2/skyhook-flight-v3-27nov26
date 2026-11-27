// Skyhook v3 — the bush plane: throttle, banking turns, pitch, fuel
// burn, stall, wind drift, refuelling on the runway, and damage. A
// hard touchdown bends the airframe instead of ending the run: damage
// piles up, the plane flies a little worse, and at 100% the courier
// run is over. What happens when it meets terrain, sea or runway is
// reported as events for the mission layer.
import { CONFIG } from './config.js';
import { terrainHeight, overRunway } from './world.js';
import { windDrift } from './wind.js';

export function createAircraft() {
  return {
    x: 0,
    z: -CONFIG.runway.length / 2 + 10, // on the strip, near its south end
    alt: 0,
    heading: CONFIG.runway.heading,
    pitch: 0,
    bank: 0,
    speed: 0,
    throttle: 0,
    fuel: CONFIG.flight.fuelCapacity,
    damage: 0,
    airborne: false,
    verticalSpeed: 0,
    refuelling: false,
  };
}

export function resetAircraftOnRunway(plane) {
  const fresh = createAircraft();
  Object.assign(plane, fresh);
}

// One physics step. Returns a list of events for the mission layer:
// 'takeoff', 'landed', 'hard-landing', 'crashed-terrain', 'ditched'.
// `wind` is the live wind model; the gusts push the plane sideways and
// a headwind trims a little speed, so holding a line takes work.
export function updateAircraft(plane, input, world, wind, dt) {
  const F = CONFIG.flight;
  const events = [];

  // Throttle: W/S or Up/Down keys, mouse wheel, or the on-screen keys.
  // throttleDelta is already a per-frame amount (keys scale by dt in
  // poll, the wheel adds a fixed notch), so it is used as-is.
  plane.throttle = clamp(plane.throttle + input.throttleDelta, 0, 1);
  if (plane.fuel <= 0) plane.throttle = 0;

  // Damage makes the old airframe slower: every 25% costs ~5% of top speed.
  const topSpeed = F.maxSpeed * (1 - plane.damage * 0.002);

  // Speed chases the throttle, with drag pulling it back down.
  const targetSpeed = plane.throttle * topSpeed;
  plane.speed += (targetSpeed - plane.speed) * Math.min(1, (plane.throttle > 0 ? F.accel / F.maxSpeed : F.drag * 3) * dt * 3);
  plane.speed = Math.max(0, plane.speed - F.drag * plane.speed * dt * 0.4);

  // Banking: A/D or arrow keys (mouse steers toward the cursor too).
  const bankTarget = clamp(input.bankInput, -1, 1) * F.maxBank;
  plane.bank += (bankTarget - plane.bank) * Math.min(1, F.bankRate * dt);
  const turnRate = -plane.bank * F.turnAuthority * (plane.speed / F.maxSpeed + 0.25);
  plane.heading += turnRate * dt;

  // Pitch: pitch up climbs when there is speed, pitch down dives.
  const pitchTarget = clamp(input.pitchInput, -1, 1) * F.maxPitch;
  plane.pitch += (pitchTarget - plane.pitch) * Math.min(1, F.pitchRate * dt);
  let climb = Math.sin(plane.pitch) * plane.speed * F.climbFactor;
  // Stall sink only bites once the plane is actually flying: a plane
  // rolling on the runway must not sink through the strip.
  if (plane.airborne && plane.speed < F.stallSpeed && plane.alt > 2) climb -= F.sinkOnStall * (1 - plane.speed / F.stallSpeed);
  plane.verticalSpeed = climb;
  plane.alt += climb * dt;

  // Move forward along the heading.
  plane.x += Math.sin(plane.heading) * plane.speed * dt;
  plane.z += Math.cos(plane.heading) * plane.speed * dt;

  // Wind: gusts push the plane sideways once it is airborne, and a
  // headwind costs a little ground speed. Never while it is on the
  // ground: the alt is the terrain height there, so a parked plane
  // would otherwise slide sideways down the island slope.
  if (plane.airborne && wind) {
    const drift = windDrift(wind, plane.heading);
    plane.x += drift.x * dt;
    plane.z += drift.z * dt;
    plane.speed = Math.max(0, plane.speed - drift.headwind * 0.02 * dt);
  }

  // Stay inside the charted sea.
  const half = CONFIG.world.size / 2;
  plane.x = clamp(plane.x, -half, half);
  plane.z = clamp(plane.z, -half, half);

  // Fuel burns with throttle; a dry tank means gliding home.
  if (plane.throttle > 0 && plane.alt > 0) {
    plane.fuel = Math.max(0, plane.fuel - F.fuelBurnPerSecond * (0.35 + plane.throttle) * dt);
  }

  // Refuel while parked on the runway with the engine near idle.
  plane.refuelling = false;
  if (!plane.airborne && overRunway(world, plane.x, plane.z) && plane.throttle < 0.15 && plane.fuel < F.fuelCapacity) {
    plane.fuel = Math.min(F.fuelCapacity, plane.fuel + F.refuelPerSecond * dt);
    plane.refuelling = true;
  }

  // Ground contact.
  const ground = terrainHeight(world, plane.x, plane.z);
  if (plane.alt <= ground) {
    plane.alt = ground;
    if (ground <= 0.5 && !overRunway(world, plane.x, plane.z)) {
      events.push('ditched');
      return events;
    }
    if (!plane.airborne && plane.speed < 5 && plane.throttle < 0.1) {
      // Parked on the ground, nothing to report.
    } else if (overRunway(world, plane.x, plane.z)) {
      const hard = plane.verticalSpeed < -F.hardLandingSink || plane.speed > F.landingSpeedMax + 30;
      if (hard) {
        events.push('hard-landing');
        plane.damage = Math.min(100, plane.damage + F.hardLandingDamage);
        if (plane.damage >= 100) {
          events.push('crashed-terrain');
          return events;
        }
      }
      events.push('landed');
    } else if (ground > 0.5) {
      // Grass, not runway: a bush plane can taxi slowly across it,
      // but arriving from the air fast or steep is a crash.
      if (plane.airborne && (plane.speed > 60 || plane.verticalSpeed < -F.hardLandingSink)) {
        events.push('crashed-terrain');
        return events;
      }
      // Grass drag: the wheels bog down and the speed scrubs off.
      plane.speed = Math.max(0, plane.speed - 60 * dt);
    } else {
      events.push('ditched');
      return events;
    }
    plane.airborne = false;
  } else if (plane.alt > 2 && !plane.airborne) {
    plane.airborne = true;
    events.push('takeoff');
  }

  return events;
}

export function applyDamage(plane, amount) {
  plane.damage = Math.min(100, plane.damage + amount);
  return plane.damage >= 100;
}

function clamp(v, min, max) {
  return Math.min(max, Math.max(min, v));
}
