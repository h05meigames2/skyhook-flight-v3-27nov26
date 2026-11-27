// Skyhook v3 — shared tuning for the bush-pilot courier game: world
// shape, flight physics, wind, scoring and the day-to-dusk palette.
// One place for every magic number so the tuning reads as a design.
export const CONFIG = {
  canvas: { width: 1280, height: 800 },
  // Chase camera: focal length for the projection, horizon line, and
  // where the plane sits on screen (low, so the sky and the target
  // ahead fill the frame).
  camera: { focal: 520, horizonY: 330, planeScreenY: 545 },
  // World: an archipelago 2400 x 2400 units, sea at height 0.
  world: {
    size: 2400,
    homeIsland: { x: 0, z: 0, radius: 300, peak: 110 },
    islandCount: 8,
    cloudCount: 18,
    ringCount: 6,
    ringRadius: 20,
    ringHeight: 55,
    // Moving rings: sideways sway and vertical bob, in world units.
    ringSway: 26,
    ringBob: 7,
    palmCount: 6,
    treeCount: 9,
    houseCount: 14,
    birdCount: 7,
  },
  // Runway on the home island, pointing north (+z).
  runway: { length: 180, width: 20, heading: 0 },
  // Wind: a steady trade wind plus gusts that build and fade.
  wind: {
    baseDirection: 4.1, // radians, blowing from the north-west
    baseSpeed: 7, // knots of steady wind
    gustPeak: 16, // knots at the top of a gust
    gustPeriod: 9, // seconds per gust swell
    driftScale: 0.55, // world units per second per knot of crosswind
  },
  // Flight model: speeds in knots, altitudes in feet-ish units.
  flight: {
    maxSpeed: 150,
    cruiseSpeed: 110,
    stallSpeed: 38,
    accel: 26,
    drag: 0.12,
    maxBank: 0.85,
    bankRate: 2.6,
    turnAuthority: 0.55,
    maxPitch: 0.34,
    pitchRate: 1.2,
    climbFactor: 0.9,
    sinkOnStall: 14,
    fuelCapacity: 100,
    fuelBurnPerSecond: 0.5,
    refuelPerSecond: 22, // parked on the runway, the bowser fills the tank
    landingSpeedMax: 95,
    landingSinkMax: 9,
    hardLandingSink: 14,
    hardLandingDamage: 30, // damage points added by a hard touchdown
  },
  scoring: {
    ringBase: 100, // times the combo (1x, 2x, 3x ...) up to the cap
    comboCap: 5,
    ringCoursePar: 150, // seconds; beating par pays a time bonus
    timeBonusPerSecond: 2,
    cargoLoaded: 250,
    delivery: 400,
    nightLanding: 350,
    softLandingBonus: 200,
    perfectTouchdownBonus: 150,
    fuelBonusPerUnit: 4,
  },
  // Golden-hour palette, fading through dusk into night as the run
  // goes on. The sun sinks, the town windows light up, the runway
  // lights take over.
  palette: {
    skyTop: '#2e4a7a',
    skyMid: '#e8905a',
    skyLow: '#f7c873',
    duskTop: '#1b2340',
    duskMid: '#7a4a6e',
    duskLow: '#e0784a',
    nightTop: '#0a0f24',
    nightMid: '#232a4a',
    nightLow: '#3a2c4e',
    sunCore: '#fff3c4',
    sunGlow: '#ffb347',
    seaFar: '#3f6d8e',
    seaNear: '#2c5a7d',
    duskSeaFar: '#2c3d5e',
    duskSeaNear: '#1e2c48',
    nightSeaFar: '#16223c',
    nightSeaNear: '#0e1729',
    sand: '#e8cf9a',
    grass: '#5d8a4a',
    grassDark: '#43683a',
    grassLight: '#7ba75e',
    rock: '#8a7a68',
    runway: '#3a3a40',
    runwayLine: '#f5f0dc',
    ringNext: '#ffd94a',
    ringDone: '#7ee787',
    ringIdle: '#7fd4ff',
    deliveryGreen: '#6d9a52',
  },
};
