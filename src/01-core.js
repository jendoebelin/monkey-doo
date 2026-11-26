// ===== 01 core: helpers, seeded random, storage, sound =====
// Nothing in this file knows about screens or touch. A cabinet or pinball port keeps it as is.
const TAU = Math.PI * 2;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, t) => a + (b - a) * t;
const angDiff = (a, b) => { let d = (a - b) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };
const $ = (id) => document.getElementById(id);

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
let rng = Math.random;                       // gameplay randomness (seeded per round so every player gets the same crowd)
const rand = (a = 1, b) => (b === undefined ? rng() * a : a + rng() * (b - a));
const pick = (arr) => arr[Math.floor(rng() * arr.length)];
const chance = (p) => rng() < p;
const frand = (a = 1, b) => (b === undefined ? Math.random() * a : a + Math.random() * (b - a)); // cosmetic only
const fpick = (arr) => arr[Math.floor(Math.random() * arr.length)];
function wpick(items, weightOf) {
  let total = 0;
  for (const it of items) total += weightOf(it);
  let r = rng() * total;
  for (const it of items) { r -= weightOf(it); if (r <= 0) return it; }
  return items[items.length - 1];
}

const store = {
  get(k, d) { try { const v = localStorage.getItem('mdoo.' + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem('mdoo.' + k, JSON.stringify(v)); } catch (e) { /* private mode: fine */ } },
};

// ---------- Sound: everything is synthesized, no audio files ----------
const Sfx = {
  ctx: null, on: store.get('snd', true), master: null, nbuf: null,
  init() {
    if (this.ctx || !this.on) { if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume().catch(() => {}); return; }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.master = this.ctx.createGain(); this.master.gain.value = 0.5; this.master.connect(this.ctx.destination);
      const len = this.ctx.sampleRate; this.nbuf = this.ctx.createBuffer(1, len, len);
      const d = this.nbuf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    } catch (e) { this.ctx = null; }
  },
  tone(f0, f1, dur, type = 'sine', vol = 0.3, delay = 0) {
    const c = this.ctx; if (!c || !this.on) return;
    const t = c.currentTime + delay, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(Math.max(20, f0), t);
    o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g); g.connect(this.master); o.start(t); o.stop(t + dur + 0.02);
  },
  noise(dur, vol = 0.3, f0 = 1200, f1 = 200, q = 1, delay = 0) {
    const c = this.ctx; if (!c || !this.on) return;
    const t = c.currentTime + delay, s = c.createBufferSource(), fl = c.createBiquadFilter(), g = c.createGain();
    s.buffer = this.nbuf; s.loop = true; fl.type = 'lowpass'; fl.Q.value = q;
    fl.frequency.setValueAtTime(f0, t); fl.frequency.exponentialRampToValueAtTime(Math.max(40, f1), t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    s.connect(fl); fl.connect(g); g.connect(this.master); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.02);
  },
  fling() { this.noise(0.16, 0.14, 2600, 500, 2); this.tone(260, 520, 0.12, 'triangle', 0.08); },
  splat() { this.noise(0.22, 0.45, 900, 90, 3); this.tone(160, 50, 0.16, 'sine', 0.35); },
  squirt() { this.noise(0.07, 0.16, 1800, 400, 6); },
  fart(big) {
    const d = big ? 0.7 : frand(0.18, 0.4), f = big ? 70 : frand(80, 150);
    this.tone(f, f * frand(0.5, 0.8), d, 'sawtooth', 0.22); this.tone(f * 1.52, f * 0.7, d * 0.9, 'square', 0.07);
  },
  chomp() { this.noise(0.06, 0.3, 3000, 800, 1); this.noise(0.06, 0.3, 2400, 700, 1, 0.1); this.tone(300, 180, 0.08, 'square', 0.05, 0.02); },
  plop() { this.tone(420, 110, 0.14, 'sine', 0.3); },
  boom() { this.noise(0.6, 0.6, 700, 50, 1); this.tone(110, 28, 0.5, 'sine', 0.5); },
  sparkle() { for (let i = 0; i < 6; i++) this.tone(1200 + i * 280 + frand(200), 2400 + i * 200, 0.12, 'triangle', 0.09, i * 0.045); },
  freeze() { this.tone(1800, 600, 0.35, 'triangle', 0.16); this.noise(0.3, 0.12, 6000, 3000, 8); },
  bonk() { this.tone(500, 240, 0.1, 'square', 0.16); },
  ding() { this.tone(880, 880, 0.12, 'triangle', 0.2); this.tone(1320, 1320, 0.22, 'triangle', 0.2, 0.09); },
  scream() { const f = frand(600, 1000); this.tone(f, f * 1.5, 0.12, 'sawtooth', 0.05); this.tone(f * 1.5, f * 0.7, 0.3, 'sawtooth', 0.05, 0.12); },
  whistle() { this.tone(1900, 2100, 0.14, 'square', 0.1); this.tone(1900, 2100, 0.3, 'square', 0.1, 0.18); },
  ouch() { this.tone(300, 80, 0.5, 'sawtooth', 0.3); this.noise(0.4, 0.3, 500, 80, 1); },
  fanfare() { [523, 659, 784, 1047].forEach((f, i) => this.tone(f, f, 0.22, 'square', 0.12, i * 0.11)); },
  sad() { [392, 349, 311, 262].forEach((f, i) => this.tone(f, f * 0.97, 0.3, 'triangle', 0.18, i * 0.2)); },
  tick() { this.tone(1000, 1000, 0.05, 'square', 0.08); },
  gold() { [1047, 1319, 1568, 2093].forEach((f, i) => this.tone(f, f, 0.3, 'sine', 0.16, i * 0.07)); },
  wave() { this.noise(1.4, 0.5, 300, 1800, 1); this.tone(60, 120, 1.2, 'sawtooth', 0.2); },
  buzz() { if (navigator.vibrate) { try { navigator.vibrate(30); } catch (e) { /* no haptics */ } } },
};

// ---------- tiny DOM helpers ----------
function show(id, on = true) { const e = $(id); if (e) e.hidden = !on; }
function el(tag, cls, text) { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; }
let toastTimer = 0;
function toast(msg, ms = 2600) {
  const t = $('toast'); t.textContent = msg; t.hidden = false;
  clearTimeout(toastTimer); toastTimer = setTimeout(() => { t.hidden = true; }, ms);
}
let bannerTimer = 0;
function banner(big, small, ms = 1800) {
  const b = $('banner'); b.textContent = big;
  if (small) b.appendChild(el('small', '', small));
  b.hidden = true; void b.offsetWidth; b.hidden = false;
  clearTimeout(bannerTimer); bannerTimer = setTimeout(() => { b.hidden = true; }, ms);
}
function feed(msg) {
  const f = $('feed'); f.appendChild(el('div', '', msg));
  while (f.children.length > 4) f.removeChild(f.firstChild);
  setTimeout(() => { if (f.firstChild) f.removeChild(f.firstChild); }, 4200);
}
