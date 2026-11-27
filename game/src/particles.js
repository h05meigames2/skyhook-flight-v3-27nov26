// Skyhook v3 — particles in world space. Flying a ring pops a spray
// of golden sparks at the ring's position; landing kicks up dust on
// the runway; a damaged airframe trails smoke; ditching throws up a
// white splash. Particles live about a second and fade out.
export function createParticles() {
  return { list: [] };
}

export function spawnRingBurst(particles, x, y, z) {
  for (let i = 0; i < 30; i++) {
    const a = (i / 30) * Math.PI * 2;
    const speed = 14 + (i % 5) * 6;
    particles.list.push({
      x, y, z,
      vx: Math.cos(a) * speed,
      vy: Math.sin(a * 1.7) * speed * 0.7,
      vz: Math.sin(a) * speed,
      life: 1,
      decay: 1.1 + (i % 4) * 0.25,
      size: 2.5 + (i % 3),
      kind: 'gold',
    });
  }
}

export function spawnDust(particles, x, y, z) {
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2 + 0.4;
    particles.list.push({
      x, y: y + 1, z,
      vx: Math.cos(a) * 9,
      vy: 2 + (i % 3),
      vz: Math.sin(a) * 9,
      life: 1,
      decay: 0.9 + (i % 3) * 0.2,
      size: 4 + (i % 4) * 2,
      kind: 'dust',
    });
  }
}

export function spawnSmoke(particles, x, y, z) {
  particles.list.push({
    x, y, z,
    vx: (Math.random() - 0.5) * 4,
    vy: 6 + Math.random() * 4,
    vz: (Math.random() - 0.5) * 4,
    life: 1,
    decay: 0.8,
    size: 6 + Math.random() * 4,
    kind: 'smoke',
  });
}

export function spawnSplash(particles, x, y, z) {
  for (let i = 0; i < 22; i++) {
    const a = (i / 22) * Math.PI * 2;
    const speed = 10 + (i % 4) * 5;
    particles.list.push({
      x, y, z,
      vx: Math.cos(a) * speed,
      vy: 12 + (i % 5) * 4,
      vz: Math.sin(a) * speed,
      life: 1,
      decay: 1.4,
      size: 3 + (i % 3) * 2,
      kind: 'splash',
    });
  }
}

export function updateParticles(particles, dt) {
  const list = particles.list;
  for (let i = list.length - 1; i >= 0; i--) {
    const p = list[i];
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.z += p.vz * dt;
    p.vy -= 6 * dt;
    p.life -= p.decay * dt;
    if (p.life <= 0) list.splice(i, 1);
  }
}
