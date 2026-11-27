// Skyhook v3 — game loop and states: title, playing, paused, game
// over, victory. Boots the world from ?seed= (default: a fresh seed
// per load), stages a deterministic screenshot scene for ?shot=, and
// runs the physics + wind + missions + particles + renderer every
// animation frame. The day fades toward dusk as the run goes on, and
// turns to night on the final leg home.
import { CONFIG } from './config.js';
import { buildWorld, ringPosition } from './world.js';
import { createAircraft, resetAircraftOnRunway, updateAircraft, applyDamage } from './aircraft.js';
import { createMissions, updateMissions } from './missions.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { createWind, updateWind } from './wind.js';
import { createParticles, updateParticles, spawnRingBurst, spawnDust, spawnSmoke, spawnSplash } from './particles.js';
import { render } from './render.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('stage');
const ctx = canvas.getContext('2d');
canvas.width = CONFIG.canvas.width;
canvas.height = CONFIG.canvas.height;

const params = new URLSearchParams(window.location.search);
const seed = params.get('seed') || String(Math.floor(Math.random() * 100000));
const world = buildWorld(seed);
const plane = createAircraft();
const missions = createMissions(world);
const input = createInput(canvas);
const audio = createAudio();
const wind = createWind(seed);
const particles = createParticles();

const game = {
  world,
  plane,
  missions,
  input,
  audio,
  wind,
  particles,
  state: 'title',
  time: 0,
  dayPhase: 0.25, // 0 = golden hour, 1 = dusk, 2 = deep night
  crashReason: '',
};

function startRun() {
  resetAircraftOnRunway(plane);
  const fresh = createMissions(world);
  Object.assign(missions, fresh);
  world.rings.forEach((r) => { r.passed = false; });
  world.deliveryRing.passed = false;
  particles.list.length = 0;
  // Reset the per-run trackers too: without this, a restarted run
  // never pops a ring burst (prevRingsPassed stays at 6) and the
  // night-clock warning never fires again.
  prevRingsPassed = 0;
  game._clockWarned = false;
  game._beeped = 0;
  game._stalled = 0;
  game.dayPhase = 0.25;
  game.state = 'playing';
  game.crashReason = '';
}

function endRun(reason, text) {
  game.state = 'gameover';
  game.crashReason = text;
  audio.crashThud();
  if (reason === 'crashed') applyDamage(plane, 100);
  if (reason === 'ditched') spawnSplash(particles, plane.x, 0, plane.z);
}

function handleKeys() {
  const pressed = input.consumePressed();
  for (const code of pressed) {
    if (code === 'Enter') {
      audio.ensure();
      if (game.state === 'title' || game.state === 'gameover' || game.state === 'victory') startRun();
    }
    if (code === 'KeyR') {
      if (game.state !== 'title') startRun();
    }
    if (code === 'KeyP') {
      if (game.state === 'playing') game.state = 'paused';
      else if (game.state === 'paused') game.state = 'playing';
    }
    if (code === 'KeyM') {
      audio.ensure();
      audio.setMuted(!audio.muted);
    }
    if (code === 'Space') {
      audio.ensure();
      if (game.state === 'title') startRun();
    }
  }
}

let last = performance.now();
let prevRingsPassed = 0;
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  game.time += dt;
  input.poll(dt);
  handleKeys();
  updateWind(wind, game.time);
  if (!game.frozen) updateParticles(particles, dt);

  // The day fades slowly through the courier run, then falls fast
  // into night on the final leg home.
  if (game.state === 'playing' && !game.frozen) {
    const rate = missions.stage === 3 ? 0.012 : 0.002;
    game.dayPhase = Math.min(2, game.dayPhase + dt * rate);
  }

  if (game.state === 'playing' && !game.frozen) {
    const throttleDelta = input.consumeThrottleDelta();
    const events = updateAircraft(plane, {
      throttleDelta,
      bankInput: input.bankInput,
      pitchInput: input.pitchInput,
    }, world, wind, dt);
    const outcome = updateMissions(missions, plane, events, dt, game.time, audio);
    audio.setEngine(plane.throttle, plane.speed, wind.speed);
    // A ring just flown: pop a golden burst where it was.
    if (missions.ringsPassed > prevRingsPassed) {
      const ring = world.rings[missions.ringsPassed - 1];
      if (ring) {
        const pos = ringPosition(ring, game.time);
        spawnRingBurst(particles, pos.x, pos.y, pos.z);
      }
      prevRingsPassed = missions.ringsPassed;
    }
    if (events.includes('landed')) spawnDust(particles, plane.x, plane.alt, plane.z);
    // A damaged airframe trails smoke while it flies.
    if (plane.damage >= 30 && plane.airborne && Math.random() < 0.35) {
      spawnSmoke(particles, plane.x, plane.alt, plane.z);
    }
    // Stall warning: slow and sinking with the nose up.
    if (plane.airborne && plane.speed < CONFIG.flight.stallSpeed && plane.pitch > 0.15) {
      if (!game._stalled || game.time - game._stalled > 1.2) {
        audio.stallWarble();
        game._stalled = game.time;
      }
    }
    if (outcome === 'victory') {
      game.state = 'victory';
    } else if (outcome === 'ditched') {
      endRun('ditched', 'Ditched in the sea — the courier run ends here.');
    } else if (outcome === 'crashed') {
      endRun('crashed', plane.damage >= 100
        ? 'Airframe damage hit 100% — the old plane gave up.'
        : 'Hit the mountainside. The island keeps the cargo.');
    } else if (outcome === 'out-of-fuel') {
      endRun('crashed', 'Out of fuel over open water.');
    }
    if (plane.fuel < 20 && plane.fuel > 0 && Math.floor(game.time * 2) % 2 === 0) {
      // Low-fuel beep, once per blink cycle.
      if (!game._beeped || game.time - game._beeped > 1) {
        audio.warningBeep();
        game._beeped = game.time;
      }
    }
    if (missions.stage === 3 && missions.nightTimer <= 0 && !game._clockWarned) {
      game._clockWarned = true;
      missions.message = 'CLOCK RUN OUT — LAND ANYWAY, NO TIME BONUS';
      missions.messageUntil = game.time + 3;
    }
  } else {
    input.consumeThrottleDelta();
  }

  render(ctx, game);
  requestAnimationFrame(frame);
}

// Staged screenshot mode: freeze the world into a fixed scene, and hold
// the physics still so the frame the browser captures is the staged one.
const shot = params.get('shot');
if (shot) {
  stageShot(game, shot);
  game.frozen = true;
}

window.__skyhook = game;
requestAnimationFrame(frame);
