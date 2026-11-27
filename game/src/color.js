// Skyhook v3 — colour helpers. The day runs on one phase number:
// 0 = golden hour, 1 = dusk, 2 = deep night. mix3 blends a colour
// through its day, dusk and night values in one call.
export function mixHex(a, b, t) {
  const pa = parseInt(a.slice(1), 16);
  const pb = parseInt(b.slice(1), 16);
  const r = Math.round(((pa >> 16) & 255) * (1 - t) + ((pb >> 16) & 255) * t);
  const g = Math.round(((pa >> 8) & 255) * (1 - t) + ((pb >> 8) & 255) * t);
  const bl = Math.round((pa & 255) * (1 - t) + (pb & 255) * t);
  return `rgb(${r}, ${g}, ${bl})`;
}

// Blend day -> dusk -> night as the phase runs 0 to 2.
export function mix3(day, dusk, night, phase) {
  if (phase <= 1) return mixHex(day, dusk, phase);
  return mixHex(dusk, night, phase - 1);
}

// How dark the world is: 0 at golden hour, 1 at deep night.
export function phaseDark(phase) {
  return Math.min(1, phase / 2);
}
