// ===== 03 state: camera, projection, the game object, score, particles =====
// World space: th = angle around the monkey (radians), z = distance, y = height. The monkey's eyes sit at CAM_H.
const cv = $('cv');
const ctx = cv.getContext('2d');
let W = 320, H = 480, DPR = 1;
const CAM_H = 1.0;
const cam = { yaw: 0, pitch: 0, f: 400, hy: 200, half: 0.5, wide: false };

function resize() {
  DPR = Math.min(window.devicePixelRatio || 1, 2);
  W = Math.max(200, cv.clientWidth); H = Math.max(200, cv.clientHeight);
  cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR);
  camUpdate();
}
function camUpdate() {
  cam.f = H * 0.85;
  cam.hy = H * 0.5 + cam.pitch * cam.f;
  cam.half = cam.wide ? Math.PI : W / 2 / cam.f + 0.08;
}
function proj(th, y, z) {
  return { x: W / 2 + angDiff(th, cam.yaw) * cam.f, y: cam.hy - (y - CAM_H) * cam.f / z, s: cam.f / z };
}
function unproj(x, y, z) {
  return { th: cam.yaw + (x - W / 2) / cam.f, y: CAM_H - (y - cam.hy) * z / cam.f };
}

function freshMods() {
  return { gut: 4, nuggetCd: 0.8, extra: 0, splash: 1, bonusShots: 0, spicy: 0, glam: 0, comboTime: 3, luck: 1, magnet: false, keeperDmg: 0, foodRate: 1 };
}
const G = {
  state: 'menu',          // menu | play | paused | break | over
  mode: 'solo',           // solo | party | live
  t: 0, time: 0, wave: 1, score: 0, combo: 0, comboT: 0, lives: 3,
  people: [], foods: [], shots: [], parts: [], texts: [], decals: [], clouds: [], timers: [], eats: [], smears: [],
  gut: [], mods: freshMods(), taken: {}, buffs: { triple: 0, slow: 0, fever: 0 },
  nuggetT: 0, sprayT: 0, spawnT: 0, keeperT: 0, foodT: 0, event: null, eventT: 0, eventAt: 0,
  invuln: 0, stun: 0, shake: 0, pieT: 0, tripT: 0, flash: 0, tsunami: 0, handKick: 0,
  stats: null, nextId: 1, gutRects: [], demo: false,
};
function freshStats() { return { hits: 0, flung: 0, eaten: 0, glittered: 0, infected: 0, frozen: 0, maxCombo: 0, netted: 0, walls: 0, ledges: 0, real: 0, fav: {} }; }
const intensity = () => (G.mode === 'solo' ? G.wave : 1 + Math.floor((G.roundLen - G.time) / 14));
const later = (t, fn) => G.timers.push({ t, fn });

// ---------- score and combo ----------
const comboMult = () => Math.min(8, 1 + Math.floor(G.combo / 5));
function addScore(pts, x, y, label, col) {
  const got = Math.round(pts * comboMult() / 10) * 10;
  G.score += got;
  floatText(x, y, (label ? label + ' ' : '') + '+' + got, col || '#ffd23f', got >= 1000 ? 30 : got >= 300 ? 24 : 18);
  return got;
}
function bumpCombo() {
  const before = G.combo; G.combo++; G.comboT = G.mods.comboTime;
  if (G.combo > G.stats.maxCombo) G.stats.maxCombo = G.combo;
  for (const [n, text] of CALLOUTS) if (before < n && G.combo >= n) { banner(text, 'x' + comboMult() + ' multiplier'); Sfx.fanfare(); onComboMilestone(n); }
}

// ---------- particles, floating text, decals (screen-space, cosmetic only) ----------
function burst(x, y, n, col, o = {}) {
  if (G.parts.length > 420) n = Math.ceil(n / 3);
  for (let i = 0; i < n; i++) {
    const a = frand(TAU), sp = frand(o.min || 40, o.max || 260);
    G.parts.push({
      x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - (o.up || 60), g: o.g === undefined ? 520 : o.g,
      r: frand(o.r0 || 2, o.r1 || 6), col: Array.isArray(col) ? fpick(col) : col, t: 0, life: frand(o.l0 || 0.35, o.l1 || 0.8),
      kind: o.kind || 'blob', rot: frand(TAU), vr: frand(-8, 8),
    });
  }
}
const GLITTER = ['#ff4fa3', '#ffd23f', '#7df9ff', '#b388ff', '#ffffff', '#7CFC00'];
const FIRE = ['#ff5a1f', '#ffb300', '#ffe066', '#d6401b'];
function floatText(x, y, text, col, size) {
  G.texts.push({ x: clamp(x, 50, W - 50), y, text, col: col || '#fff', size: size || 18, t: 0 });
  if (G.texts.length > 24) G.texts.shift();
}
function addDecal(th, z, col, r) {
  G.decals.push({ th, z, col, r: r || frand(0.25, 0.45), seed: frand(1000) });
  if (G.decals.length > 46) G.decals.shift();
}
function clearWorld() {
  G.people = []; G.foods = []; G.shots = []; G.parts = []; G.texts = []; G.decals = []; G.clouds = []; G.timers = []; G.eats = []; G.smears = [];
}

// Every frame: advance cosmetics. dt is real time (not slowed by Prune Time).
function updateFx(dt) {
  for (const p of G.parts) { p.t += dt; p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt; }
  G.parts = G.parts.filter((p) => p.t < p.life);
  for (const t of G.texts) { t.t += dt; t.y -= 46 * dt; }
  G.texts = G.texts.filter((t) => t.t < 1.1);
  for (const s of G.smears) s.t += dt;
  G.smears = G.smears.filter((s) => s.t < s.life);
  G.shake = Math.max(0, G.shake - dt * 2.5);
  G.flash = Math.max(0, G.flash - dt * 3);
  G.handKick = Math.max(0, G.handKick - dt * 5);
  G.pieT = Math.max(0, G.pieT - dt);
  G.tripT = Math.max(0, G.tripT - dt);
}
function smearScreen(n, col) {
  for (let i = 0; i < n; i++) G.smears.push({ x: frand(0.1, 0.9), y: frand(0.15, 0.8), r: frand(0.1, 0.22), col: col || '#6b3f1d', t: 0, life: frand(2.6, 4), seed: frand(1000) });
}
