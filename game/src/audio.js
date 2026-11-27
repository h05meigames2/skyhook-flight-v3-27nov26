// Skyhook v3 — synthesized WebAudio: a low engine hum that follows
// the throttle, a wind rush that rises with the gusts, a stall
// warble, plus short tones for rings (higher with the combo), landings
// and the delivery. Everything is guarded: no gesture, no
// AudioContext, no sound, no crash.
export function createAudio() {
  const audio = {
    ctx: null,
    engineOsc: null,
    engineOsc2: null,
    engineGain: null,
    windGain: null,
    muted: false,
  };

  audio.ensure = () => {
    if (audio.ctx || audio.muted) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      audio.ctx = new AC();
      // Engine: two detuned saws through a lowpass, so the hum has body.
      audio.engineOsc = audio.ctx.createOscillator();
      audio.engineOsc.type = 'sawtooth';
      audio.engineOsc.frequency.value = 55;
      audio.engineOsc2 = audio.ctx.createOscillator();
      audio.engineOsc2.type = 'sawtooth';
      audio.engineOsc2.frequency.value = 58;
      const filter = audio.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 320;
      audio.engineGain = audio.ctx.createGain();
      audio.engineGain.gain.value = 0;
      audio.engineOsc.connect(filter);
      audio.engineOsc2.connect(filter);
      filter.connect(audio.engineGain);
      audio.engineGain.connect(audio.ctx.destination);
      audio.engineOsc.start();
      audio.engineOsc2.start();
      // Wind rush: filtered noise whose level follows the gust strength.
      const buffer = audio.ctx.createBuffer(1, audio.ctx.sampleRate, audio.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      const noise = audio.ctx.createBufferSource();
      noise.buffer = buffer;
      noise.loop = true;
      const noiseFilter = audio.ctx.createBiquadFilter();
      noiseFilter.type = 'bandpass';
      noiseFilter.frequency.value = 700;
      audio.windGain = audio.ctx.createGain();
      audio.windGain.gain.value = 0;
      noise.connect(noiseFilter);
      noiseFilter.connect(audio.windGain);
      audio.windGain.connect(audio.ctx.destination);
      noise.start();
    } catch (err) {
      audio.ctx = null;
    }
  };

  audio.setEngine = (throttle, speed, gust) => {
    if (!audio.ctx || !audio.engineOsc || audio.muted) return;
    try {
      const t = audio.ctx.currentTime;
      const freq = 48 + throttle * 70 + speed * 0.25;
      audio.engineOsc.frequency.setTargetAtTime(freq, t, 0.08);
      audio.engineOsc2.frequency.setTargetAtTime(freq * 1.02, t, 0.08);
      audio.engineGain.gain.setTargetAtTime(0.02 + throttle * 0.05, t, 0.1);
      if (audio.windGain) {
        audio.windGain.gain.setTargetAtTime(Math.min(0.05, (gust || 0) * 0.002), t, 0.2);
      }
    } catch (err) { /* audio is cosmetic; never break the game */ }
  };

  function tone(freq, dur, type, vol) {
    if (!audio.ctx || audio.muted) return;
    try {
      const osc = audio.ctx.createOscillator();
      const gain = audio.ctx.createGain();
      osc.type = type || 'sine';
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(vol || 0.12, audio.ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, audio.ctx.currentTime + dur);
      osc.connect(gain);
      gain.connect(audio.ctx.destination);
      osc.start();
      osc.stop(audio.ctx.currentTime + dur);
    } catch (err) { /* cosmetic */ }
  }

  // Ring blip climbs a little with the combo, so a streak sounds like one.
  audio.ringBlip = (combo) => {
    const base = 780 + Math.min(combo || 1, 5) * 60;
    tone(base, 0.18, 'sine', 0.14);
    setTimeout(() => tone(base * 1.5, 0.16, 'sine', 0.1), 70);
  };
  audio.landChime = () => { tone(523, 0.22, 'triangle', 0.14); setTimeout(() => tone(784, 0.3, 'triangle', 0.14), 120); };
  audio.victoryFanfare = () => {
    [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, 0.35, 'triangle', 0.15), i * 140));
  };
  audio.crashThud = () => { tone(70, 0.5, 'sawtooth', 0.2); tone(45, 0.6, 'sine', 0.18); };
  audio.warningBeep = () => tone(220, 0.12, 'square', 0.08);
  audio.stallWarble = () => tone(180, 0.25, 'square', 0.06);

  audio.setMuted = (muted) => {
    audio.muted = muted;
    if (audio.engineGain && audio.ctx) {
      try { audio.engineGain.gain.setTargetAtTime(muted ? 0 : 0.04, audio.ctx.currentTime, 0.05); } catch (err) { /* cosmetic */ }
    }
  };

  return audio;
}
