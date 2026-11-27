// Skyhook v3 — the archipelago. Islands with beaches, contour bands,
// palms and round trees, cliffs on the tall ones, and a little town
// with a hangar and a control tower beside the home runway. The
// delivery island sits far out; the mission rings arc away from home
// and sway and bob, so the pilot must time the pass. Clouds drift
// above the sea, whitecaps sparkle near shores, and gulls circle the
// home island. Everything is generated from one seed, so the world is
// identical for a given seed and the screenshots are reproducible.
import { CONFIG } from './config.js';
import { SeededRandom } from './random.js';

function smoothstep(edge0, edge1, x) {
  const t = Math.min(1, Math.max(0, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

export function buildWorld(seed) {
  const rng = new SeededRandom(seed);
  const home = { ...CONFIG.world.homeIsland, kind: 'home', palms: [], trees: [], cliffs: [], houses: [] };

  // Outlying islands, kept clear of the home island and of each other.
  const islands = [home];
  let guard = 0;
  while (islands.length <= CONFIG.world.islandCount && guard < 500) {
    guard++;
    const angle = rng.angle();
    const dist = rng.range(520, 1080);
    const x = Math.cos(angle) * dist;
    const z = Math.sin(angle) * dist;
    const radius = rng.range(95, 240);
    if (islands.some((is) => Math.hypot(is.x - x, is.z - z) < is.radius + radius + 130)) continue;
    islands.push({ x, z, radius, peak: rng.range(45, 160), kind: 'isle', palms: [], trees: [], cliffs: [], houses: [] });
  }

  // Delivery island: the farthest one, where the cargo goes.
  let delivery = islands[1];
  for (const is of islands) {
    if (is.kind === 'isle' && Math.hypot(is.x, is.z) > Math.hypot(delivery.x, delivery.z)) delivery = is;
  }
  delivery.kind = 'delivery';

  // Vegetation and cliffs: palms on the beach rim, round trees inland,
  // a cliff face on the tall islands.
  for (const is of islands) {
    const palms = Math.min(CONFIG.world.palmCount, Math.max(2, Math.round(is.radius / 55)));
    for (let i = 0; i < palms; i++) {
      const a = rng.angle();
      const r = is.radius * rng.range(0.62, 0.9);
      is.palms.push({ x: is.x + Math.cos(a) * r, z: is.z + Math.sin(a) * r, lean: rng.range(-0.3, 0.3), size: rng.range(0.8, 1.3) });
    }
    const trees = Math.min(CONFIG.world.treeCount, Math.max(3, Math.round(is.radius / 34)));
    for (let i = 0; i < trees; i++) {
      const a = rng.angle();
      const r = is.radius * rng.range(0.25, 0.6);
      is.trees.push({ x: is.x + Math.cos(a) * r, z: is.z + Math.sin(a) * r, size: rng.range(0.9, 1.5), hue: rng.pick(['#3f7a33', '#4d8a3a', '#35682c']) });
    }
    if (is.peak > 80) {
      const a = rng.angle();
      is.cliffs.push({ x: is.x + Math.cos(a) * is.radius * 0.5, z: is.z + Math.sin(a) * is.radius * 0.5, w: is.radius * rng.range(0.35, 0.55) });
    }
  }

  // The town: a row of small houses with warm windows along the home
  // island's south beach, clear of the runway strip, plus a hangar and
  // a control tower beside the runway.
  for (let i = 0; i < CONFIG.world.houseCount; i++) {
    const a = Math.PI * 0.5 + rng.range(-0.9, 0.9); // south side of home
    const r = home.radius * rng.range(0.55, 0.8);
    const x = home.x + Math.cos(a) * r;
    const z = home.z + Math.sin(a) * r;
    if (Math.abs(x - home.x) < 60 && z > -120) continue; // keep the runway clear
    home.houses.push({ x, z, w: rng.range(10, 18), h: rng.range(8, 13), roof: rng.pick(['#b0492f', '#8a4a2a', '#5a6e8a', '#7a5a3a']), lit: rng.next() > 0.35 });
  }
  home.hangar = { x: home.x + 52, z: home.z - 30 };
  home.tower = { x: home.x - 48, z: home.z + 20 };

  // Mission rings: a gentle arc from the home island out to sea. Each
  // ring sways sideways and bobs, with its own phase, so no two rings
  // move together and the pilot must fly the moving target.
  const rings = [];
  const ringBaseAngle = rng.range(-0.6, 0.6);
  for (let i = 0; i < CONFIG.world.ringCount; i++) {
    const d = 260 + i * 150;
    const a = ringBaseAngle + Math.sin(i * 0.9) * 0.35;
    rings.push({
      x: Math.sin(a) * d,
      z: Math.cos(a) * d,
      y: CONFIG.world.ringHeight + Math.sin(i * 1.3) * 14,
      radius: CONFIG.world.ringRadius,
      passed: false,
      phase: rng.range(0, Math.PI * 2),
      swaySpeed: rng.range(0.35, 0.6),
    });
  }
  const deliveryRing = {
    x: delivery.x,
    z: delivery.z,
    y: CONFIG.world.ringHeight + 10,
    radius: CONFIG.world.ringRadius + 6,
    passed: false,
    phase: rng.range(0, Math.PI * 2),
    swaySpeed: 0.45,
  };

  // Clouds drift slowly above the sea; whitecaps sparkle near shores;
  // gulls circle the home island at low altitude.
  const clouds = [];
  for (let i = 0; i < CONFIG.world.cloudCount; i++) {
    clouds.push({
      x: rng.range(-1150, 1150),
      z: rng.range(-1150, 1150),
      y: rng.range(120, 220),
      scale: rng.range(0.7, 1.9),
      drift: rng.range(1.5, 4),
      puffs: 3 + rng.int(0, 2),
    });
  }
  const whitecaps = [];
  for (let i = 0; i < 110; i++) {
    const is = rng.pick(islands);
    const a = rng.angle();
    const r = is.radius * rng.range(1.05, 1.6);
    whitecaps.push({ x: is.x + Math.cos(a) * r, z: is.z + Math.sin(a) * r, size: rng.range(2, 6) });
  }
  const birds = [];
  for (let i = 0; i < CONFIG.world.birdCount; i++) {
    birds.push({
      radius: rng.range(60, 160),
      height: rng.range(28, 70),
      speed: rng.range(0.15, 0.35),
      phase: rng.range(0, Math.PI * 2),
    });
  }

  return { seed, home, islands, rings, deliveryRing, delivery, clouds, whitecaps, birds };
}

// Where a ring actually is right now: it sways across its anchor line
// and bobs up and down, so the ring the pilot sees is the ring to fly.
export function ringPosition(ring, time) {
  const sway = Math.sin(time * ring.swaySpeed + ring.phase) * CONFIG.world.ringSway;
  const bob = Math.sin(time * ring.swaySpeed * 1.7 + ring.phase * 2) * CONFIG.world.ringBob;
  // Sway runs perpendicular to the ring's radial line from home.
  const len = Math.hypot(ring.x, ring.z) || 1;
  const px = -ring.z / len;
  const pz = ring.x / len;
  return { x: ring.x + px * sway, y: ring.y + bob, z: ring.z + pz * sway };
}

// Height of the ground (0 = sea) at a world position.
export function terrainHeight(world, x, z) {
  let h = 0;
  for (const is of world.islands) {
    const d = Math.hypot(x - is.x, z - is.z) / is.radius;
    if (d >= 1) continue;
    // Flat beach rim, rising green slope, peaked summit.
    const beach = smoothstep(1, 0.82, d);
    const slope = smoothstep(0.82, 0.25, d);
    h = Math.max(h, beach * 4 + slope * is.peak);
  }
  return h;
}

// The four corners of the home runway, in world coordinates.
export function runwayCorners(world) {
  const r = CONFIG.runway;
  const hw = r.width / 2;
  const hl = r.length / 2;
  const s = Math.sin(r.heading);
  const c = Math.cos(r.heading);
  const at = (along, across) => ({
    x: world.home.x + s * along + c * across,
    z: world.home.z + c * along - s * across,
  });
  return [at(-hl, -hw), at(hl, -hw), at(hl, hw), at(-hl, hw)];
}

// True when a point is over the runway strip (ignoring altitude).
export function overRunway(world, x, z) {
  const r = CONFIG.runway;
  const dx = x - world.home.x;
  const dz = z - world.home.z;
  const along = dx * Math.sin(r.heading) + dz * Math.cos(r.heading);
  const across = dx * Math.cos(r.heading) - dz * Math.sin(r.heading);
  return Math.abs(along) <= r.length / 2 && Math.abs(across) <= r.width / 2 + 6;
}

// Touchdown quality: how close the wheels met the centreline and the
// middle of the strip. Returns 0..1, 1 = dead centre.
export function touchdownQuality(world, x, z) {
  const r = CONFIG.runway;
  const dx = x - world.home.x;
  const dz = z - world.home.z;
  const along = dx * Math.sin(r.heading) + dz * Math.cos(r.heading);
  const across = dx * Math.cos(r.heading) - dz * Math.sin(r.heading);
  const acrossScore = Math.max(0, 1 - Math.abs(across) / (r.width / 2 + 4));
  const alongScore = Math.max(0, 1 - Math.abs(along) / (r.length / 2));
  return { across: acrossScore, along: alongScore, total: acrossScore * 0.65 + alongScore * 0.35 };
}
