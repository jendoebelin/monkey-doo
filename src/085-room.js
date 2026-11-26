// ===== 085 room targets: in passthrough, the real room becomes a target =====
// Two layers, both running entirely on the device (no camera frame ever leaves it):
//  1. Surfaces. A tiny edge map of the camera picture, refreshed several times a second. Plain areas act as walls
//     (poo slides down and smears), strong horizontal lines act as ledges, banisters and table edges (it piles up
//     and drips over the far side).
//  2. Things. An optional object recognizer (downloaded once, when the switch is turned on) that names real
//     people, pets and furniture so they score as targets.
const THINGS = {   // class name from the recognizer: [what we call it, points, things to say]
  person: ['a real human', 300, ['A REAL ONE! They will never know.', 'Do not tell them.', 'Technically assault. Virtually fine.']],
  cat: ['the cat', 250, ['The cat is judging you.', 'Nine lives, one stain.']],
  dog: ['the dog', 250, ['Still a good boy.', 'The dog is weirdly into it.']],
  bird: ['the bird', 250, ['Revenge for every windshield.']],
  toilet: ['the toilet', 1000, ['Finally. Where it belongs.']],
  couch: ['the couch', 200, ['Flip the cushion. Nobody will know.']],
  bed: ['the bed', 200, ['Sleep tight.']],
  chair: ['a chair', 120, ['Reserved seating.']],
  tv: ['the TV', 300, ['Now streaming in brown-ray.']],
  laptop: ['the laptop', 250, ['Have you tried turning it off and wiping it?']],
  'dining table': ['the table', 150, ['Dinner is served.']],
  'potted plant': ['the plant', 150, ['Fertilizer. You are welcome.']],
  refrigerator: ['the fridge', 200, ['Best before: never.']],
  'cell phone': ['a phone', 200, ['One new notification.']],
  'teddy bear': ['the teddy', 250, ['Not Mr. Snuggles!']],
  sink: ['the sink', 150, ['Close enough.']],
  book: ['a book', 100, ['A real page-turner.']],
  cup: ['a cup', 150, ['Do not drink that.']],
  bottle: ['a bottle', 120, ['Message in a bottle.']],
  clock: ['the clock', 150, ['It is poo o\'clock.']],
  vase: ['the vase', 180, ['It was ugly anyway.']],
  keyboard: ['the keyboard', 200, ['Ctrl. Alt. Defile.']],
  backpack: ['a backpack', 120, ['Surprise for later.']],
  car: ['a car', 250, ['Pigeons do this for free.']],
};
const ROOM_LIBS = [
  ['https://cdn.jsdelivr.net/npm/@tensorflow/tfjs@4.22.0/dist/tf.min.js', 'sha384-vE8hbVJ4lezako5rlvE7bY0BVzWlFhZncPlckrqNwcUQpVtgbENTgZ8TBbnPjZre'],
  ['https://cdn.jsdelivr.net/npm/@tensorflow-models/coco-ssd@2.2.3/dist/coco-ssd.min.js', 'sha384-7qLdgfEQyO9ZQi9ArRHigK+IBto4XPk468jAqc+fnsXaZIcMAhQeLwzggRK7aESl'],
];
function addScript(src, integrity) {
  return new Promise((res, rej) => {
    const s = document.createElement('script'); s.src = src; s.async = true; s.crossOrigin = 'anonymous'; if (integrity) s.integrity = integrity;
    s.onload = () => res(); s.onerror = () => rej(new Error('could not load ' + src)); document.head.appendChild(s);
  });
}
const boxIou = (a, b) => {
  const x = Math.max(a[0], b[0]), y = Math.max(a[1], b[1]), w = Math.min(a[0] + a[2], b[0] + b[2]) - x, h = Math.min(a[1] + a[3], b[1] + b[3]) - y;
  if (w <= 0 || h <= 0) return 0; const i = w * h; return i / (a[2] * a[3] + b[2] * b[3] - i);
};

const Room = {
  on: false, gw: 64, gh: 0, cvs: null, c2: null, gray: null, eh: null, tex: null, thr: 80, scanT: 0, crop: null,
  marks: [], drops: [], things: [], model: null, ml: 'idle', detBusy: false, detT: 0, nextId: 1,
  get live() { return this.on && Pass.on; },
  async enable() {
    if (!Pass.on) await Pass.enable();          // throws if there is no camera: the switch then stays off
    this.on = true; this.reset(); this.loadModel();
  },
  disable() { this.on = false; this.marks = []; this.drops = []; this.things = []; },
  reset() { this.marks = []; this.drops = []; for (const t of this.things) { t.splats = []; t.scored = false; } },
  async loadModel() {
    if (this.ml !== 'idle') return;
    this.ml = 'loading';
    try {
      for (const [src, sri] of ROOM_LIBS) await addScript(src, sri);
      this.model = await window.cocoSsd.load({ base: 'lite_mobilenet_v2' });
      this.ml = 'ready'; if (this.on) toast('Object spotting ready. People, pets and furniture now count.', 3200);
    } catch (e) { this.ml = 'failed'; if (this.on) toast('Object spotting could not load. Walls and ledges still work.', 3200); }
  },

  // ---------- layer 1: the edge map ----------
  scan() {
    const v = $('cam'); if (!v.videoWidth) return;
    const gw = this.gw, gh = Math.max(16, Math.round(gw * H / W));
    if (!this.cvs) { this.cvs = document.createElement('canvas'); this.c2 = this.cvs.getContext('2d', { willReadFrequently: true }); }
    if (this.gh !== gh || !this.eh) { this.gh = gh; this.cvs.width = gw; this.cvs.height = gh; this.gray = new Float32Array(gw * gh); this.eh = new Float32Array(gw * gh); this.tex = new Float32Array(gw * gh); }
    const sc = Math.max(W / v.videoWidth, H / v.videoHeight), sw = W / sc, sh = H / sc;     // same crop the on-screen video uses
    this.crop = { sx: (v.videoWidth - sw) / 2, sy: (v.videoHeight - sh) / 2, sc };
    let d;
    try { this.c2.drawImage(v, this.crop.sx, this.crop.sy, sw, sh, 0, 0, gw, gh); d = this.c2.getImageData(0, 0, gw, gh).data; } catch (e) { return; }
    const g = this.gray, eh = this.eh, tex = this.tex;
    for (let i = 0, n = gw * gh; i < n; i++) g[i] = d[i * 4] * 0.3 + d[i * 4 + 1] * 0.59 + d[i * 4 + 2] * 0.11;
    let sum = 0, n = 0;
    for (let y = 1; y < gh - 1; y++) for (let x = 1; x < gw - 1; x++) {
      const i = y * gw + x;
      const gy = g[i + gw - 1] + 2 * g[i + gw] + g[i + gw + 1] - g[i - gw - 1] - 2 * g[i - gw] - g[i - gw + 1];
      const gx = g[i - gw + 1] + 2 * g[i + 1] + g[i + gw + 1] - g[i - gw - 1] - 2 * g[i - 1] - g[i + gw - 1];
      const ay = Math.abs(gy), ax = Math.abs(gx), h = ay > ax * 1.3 ? ay : 0;       // keep only edges that run sideways
      eh[i] = eh[i] * 0.5 + h * 0.5; tex[i] = tex[i] * 0.5 + (ax + ay) * 0.5; sum += eh[i]; n++;
    }
    this.thr = Math.max(70, sum / n * 3.5);
  },
  cell(x, y) { return [Math.round(x / W * (this.gw - 1)), Math.round(y / H * (this.gh - 1))]; },
  // A ledge is a sideways line at least 4 cells long with something plain above it (a wall behind a banister, air over
  // a table edge). Busy texture like carpet or leaves has lines everywhere and is not a ledge. Returns the screen y of
  // the line, or 0 when there is none at this point.
  ledgeAt(x, y) {
    if (!this.eh) return 0; const [gx, gy] = this.cell(x, y), gw = this.gw, eh = this.eh;
    if (gx < 2 || gx > gw - 3 || gy < 6 || gy > this.gh - 4) return 0;
    for (let row = gy - 1; row <= gy + 2; row++) {
      let run = 0, strength = 0, above = 0;
      for (let dx = -2; dx <= 2; dx++) { const e = eh[row * gw + gx + dx]; if (e > this.thr) run++; strength += e; above += eh[(row - 3) * gw + gx + dx] + eh[(row - 4) * gw + gx + dx] + eh[(row - 5) * gw + gx + dx]; }
      if (run >= 4 && above / 15 < this.thr * 0.45) {
        let best = row, bs = strength;     // slide on to the strongest row of this line so the pile sits right on it
        for (let r2 = row + 1; r2 <= row + 2 && r2 < this.gh - 1; r2++) { let s2 = 0; for (let dx = -2; dx <= 2; dx++) s2 += eh[r2 * gw + gx + dx]; if (s2 > bs) { bs = s2; best = r2; } }
        return (best + 0.5) / this.gh * H;
      }
    }
    return 0;
  },
  smoothAt(x, y) {    // little texture around this point: probably a wall, a door or a cabinet front
    if (!this.tex) return true; const [gx, gy] = this.cell(x, y), gw = this.gw; let s = 0, n = 0;
    for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) { const X = gx + dx, Y = gy + dy; if (X < 0 || Y < 0 || X >= gw || Y >= this.gh) continue; s += this.tex[Y * gw + X]; n++; }
    return n ? s / n < 45 : true;
  },
  pos(m) { return { x: W / 2 + angDiff(m.th, cam.yaw) * cam.f, y: cam.hy - m.el * cam.f }; },   // marks stay put as you look around

  // ---------- a shot arrived and no cartoon person was under it ----------
  land(sx, sy, def, s) {
    if (!this.live) return false;
    const mini = !!(s.mini || s.minor), t = this.thingAt(sx, sy);
    if (t) { this.hitThing(t, sx, sy, def, mini); return true; }
    const smooth = this.smoothAt(sx, sy);
    const m = { th: cam.yaw + (sx - W / 2) / cam.f, el: (cam.hy - sy) / cam.f, col: def.col, fx: def.fx, r: (mini ? 8 : 17) * (0.85 + Math.random() * 0.4),
      v: (smooth ? 0.36 : 0.1) * (mini ? 0.6 : 1), slid: 0, state: 'slide', t: 0, life: 18, seed: Math.random() * 1000, pts: !mini, drapeT: 0 };
    m.top = m.el;
    this.marks.push(m); if (this.marks.length > 70) this.marks.shift();
    burst(sx, sy, mini ? 3 : 9, def.col, { max: 170 });
    if (!mini) { Sfx.splat(); addScore(10, sx, sy - 14, smooth ? 'WALL' : 'SPLAT', '#ffe9a0'); G.stats.walls++; }
    const ly = this.ledgeAt(sx, sy); if (ly) this.drape(m, sx, ly);
    return true;
  },
  drape(m, x, y) {
    m.state = 'drape'; m.v = 0; m.drapeT = 0; m.el = (cam.hy - y) / cam.f; if (m.top < m.el) m.top = m.el;
    for (let i = 0; i < 3; i++) this.drops.push({ th: m.th + (Math.random() - 0.5) * m.r * 1.8 / cam.f, el: m.el - m.r * 0.5 / cam.f, vy: 0, fell: 0, col: m.col, r: m.r * (0.2 + Math.random() * 0.14), wait: 0.25 + i * 0.3 });
    if (m.pts) { m.pts = false; addScore(100, x, y - 22, 'OVER THE EDGE!', '#ff4fa3'); bumpCombo(); Sfx.plop(); G.stats.ledges++; }
  },
  update(dt) {
    if (!this.live) return;
    this.scanT -= dt; if (this.scanT <= 0) { this.scanT = 0.16; this.scan(); }
    for (const m of this.marks) {
      m.t += dt;
      if (m.state === 'drape') { m.drapeT += dt; continue; }
      if (m.state !== 'slide') continue;
      const step = m.v * dt; m.el -= step * H / cam.f; m.slid += step; m.v *= Math.exp(-1.3 * dt);
      const P = this.pos(m), ly = P.x > 0 && P.x < W && P.y > 0 && P.y < H ? this.ledgeAt(P.x, P.y + m.r * 0.3) : 0;
      if (ly) this.drape(m, P.x, ly);
      else if (m.v < 0.012 || P.y > H + 40) { m.state = 'stuck'; if (m.pts && m.slid > 0.15) { addScore(40, P.x, P.y - 16, 'SKID MARK!', '#ffe9a0'); } m.pts = false; }
    }
    this.marks = this.marks.filter((m) => m.t < m.life);
    for (const d of this.drops) {
      if (d.wait > 0) { d.wait -= dt; continue; }
      d.vy += 1.5 * dt; const step = d.vy * dt; d.el -= step * H / cam.f; d.fell += step;
      const P = this.pos(d);
      if (P.y > H + 20) d.dead = true;
      else if (d.fell > 0.07 && P.x > 0 && P.x < W && this.ledgeAt(P.x, P.y)) {     // it landed on the next thing down
        d.dead = true; burst(P.x, P.y, 4, d.col, { max: 110 });
        this.marks.push({ th: d.th, el: d.el, top: d.el, col: d.col, fx: 'plain', r: d.r * 2.2, v: 0, slid: 0, state: 'stuck', t: 0, life: 12, seed: Math.random() * 1000, pts: false, drapeT: 0 });
      }
    }
    this.drops = this.drops.filter((d) => !d.dead);
    // layer 2
    const now = performance.now();
    for (const t of this.things) for (let i = 0; i < 4; i++) t.box[i] += (t.to[i] - t.box[i]) * Math.min(1, dt * 10);
    this.things = this.things.filter((t) => now - t.seen < 1600);
    this.detT -= dt; if (this.model && !this.detBusy && this.detT <= 0) this.detect();
  },

  // ---------- layer 2: recognised things ----------
  detect() {
    const v = $('cam'), c = this.crop; if (!v.videoWidth || !c) return;
    this.detBusy = true;
    this.model.detect(v, 10, 0.45).then((preds) => {
      const now = performance.now(), used = new Set();
      for (const d of preds) {
        const b = [(d.bbox[0] - c.sx) * c.sc, (d.bbox[1] - c.sy) * c.sc, d.bbox[2] * c.sc, d.bbox[3] * c.sc];
        if (b[2] < 26 || b[3] < 26 || b[0] + b[2] < 0 || b[0] > W || b[1] + b[3] < 0 || b[1] > H) continue;
        let best = null, bi = 0.2;
        for (const t of this.things) { if (t.cls !== d.class || used.has(t.id)) continue; const i = boxIou(t.to, b); if (i > bi) { bi = i; best = t; } }
        if (best) { best.to = b; best.seen = now; used.add(best.id); }
        else { const t = { id: this.nextId++, cls: d.class, box: b.slice(), to: b, seen: now, scored: false, splats: [] }; this.things.push(t); used.add(t.id); }
      }
    }).catch(() => {}).then(() => { this.detBusy = false; this.detT = 0.45; });
  },
  thingAt(x, y) {
    let best = null, ba = 1e12;
    for (const t of this.things) {
      const [bx, by, bw, bh] = t.box;
      if (x < bx + bw * 0.05 || x > bx + bw * 0.95 || y < by + bh * 0.05 || y > by + bh * 0.95) continue;
      if (bw * bh < ba) { ba = bw * bh; best = t; }       // the smallest box under the point is the most specific thing
    }
    return best;
  },
  hitThing(t, x, y, def, mini) {
    const [bx, by, bw, bh] = t.box, info = THINGS[t.cls] || ['the ' + t.cls, 120, ['Direct hit on the ' + t.cls + '.']];
    t.splats.push({ u: (x - bx) / bw, v: (y - by) / bh, r: mini ? 8 : 16 + Math.random() * 6, col: def.col, seed: Math.random() * 1000 });
    if (t.splats.length > 12) t.splats.shift();
    burst(x, y, mini ? 4 : 12, def.col, { max: 220 });
    if (mini) return;
    Sfx.splat(); Sfx.buzz();
    const gold = def.fx === 'gold', first = !t.scored; t.scored = true;
    addScore((first ? info[1] : info[1] * 0.25) * (gold ? 10 : 1), x, y - 18, first ? (gold ? 'SOLID GOLD ' : 'HIT ') + info[0].toUpperCase() + '!' : '', first ? '#ff4fa3' : '#ffe9a0');
    bumpCombo();
    if (first) { G.stats.real++; feed(fpick(info[2])); if (gold) Sfx.gold(); else if (Math.random() < 0.5) Sfx.fart(); }
  },

  // ---------- drawing (behind the cartoon crowd: these are on the real room) ----------
  draw() {
    if (!this.live) return;
    for (const t of this.things) {
      const [x, y, w, h] = t.box, c = Math.min(w, h) * 0.18, info = THINGS[t.cls];
      ctx.lineCap = 'round';
      for (const [col, lw] of [[INK, 6], [t.scored ? 'rgba(255,246,220,.75)' : '#ffd23f', 3]]) {
        ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.beginPath();
        for (const [cx, cy, sx, sy] of [[x, y, 1, 1], [x + w, y, -1, 1], [x, y + h, 1, -1], [x + w, y + h, -1, -1]]) { ctx.moveTo(cx + sx * c, cy); ctx.lineTo(cx, cy); ctx.lineTo(cx, cy + sy * c); }
        ctx.stroke();
      }
      if (!t.scored) {
        const label = (info ? info[0] : 'the ' + t.cls).toUpperCase() + '  ' + (info ? info[1] : 120);
        ctx.font = `14px ${DISPLAY_FONT}`; ctx.textAlign = 'left'; ctx.lineWidth = 4; ctx.strokeStyle = INK; ctx.strokeText(label, x + 4, Math.max(74, y - 7)); ctx.fillStyle = '#ffd23f'; ctx.fillText(label, x + 4, Math.max(74, y - 7));
      }
      for (const s of t.splats) { const px = x + s.u * w, py = y + s.v * h; blob(px, py + 1, s.r * 1.1, 'rgba(34,20,10,.5)', s.seed); blob(px, py, s.r, s.col, s.seed); }
    }
    for (const m of this.marks) {
      const P = this.pos(m); if (P.x < -80 || P.x > W + 80) continue;
      const topY = cam.hy - m.top * cam.f, r = m.r;
      ctx.globalAlpha = clamp((m.life - m.t) / 2.5, 0, 1) * 0.94;
      if (P.y - topY > 4) {      // the streak it left on the way down
        const wob = (i) => (sr(m.seed, i) - 0.5) * r * 0.5;
        ctx.fillStyle = 'rgba(34,20,10,.45)'; ctx.beginPath(); ctx.moveTo(P.x - r * 0.34, topY); ctx.lineTo(P.x + r * 0.34, topY); ctx.lineTo(P.x + r * 0.82, P.y); ctx.lineTo(P.x - r * 0.82, P.y); ctx.closePath(); ctx.fill();
        ctx.fillStyle = m.col; ctx.beginPath(); ctx.moveTo(P.x - r * 0.26, topY);
        ctx.quadraticCurveTo(P.x - r * 0.4 + wob(1), (topY + P.y) / 2, P.x - r * 0.7, P.y); ctx.lineTo(P.x + r * 0.7, P.y);
        ctx.quadraticCurveTo(P.x + r * 0.4 + wob(2), (topY + P.y) / 2, P.x + r * 0.26, topY); ctx.closePath(); ctx.fill();
        blob(P.x, topY, r * 0.75, m.col, m.seed + 3);
      }
      if (m.state === 'drape') {  // a pile sitting on the ledge with drips hanging off the near side
        const k = Math.min(1, m.drapeT * 1.6);
        ctx.fillStyle = 'rgba(34,20,10,.5)'; ctx.beginPath(); ctx.ellipse(P.x, P.y - r * 0.1, r * 1.62, r * 0.66, 0, 0, TAU); ctx.fill();
        ctx.fillStyle = m.col;
        for (let i = 0; i < 3; i++) { const dx = (sr(m.seed, i) - 0.5) * r * 2.3, len = r * (0.7 + sr(m.seed, i + 5) * 1.7) * k, w = r * (0.26 + sr(m.seed, i + 9) * 0.14); ctx.fillRect(P.x + dx - w / 2, P.y - r * 0.1, w, len); ctx.beginPath(); ctx.arc(P.x + dx, P.y - r * 0.1 + len, w * 0.62, 0, TAU); ctx.fill(); }
        ctx.beginPath(); ctx.ellipse(P.x, P.y - r * 0.18, r * 1.5, r * 0.55, 0, 0, TAU); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,.25)'; ctx.beginPath(); ctx.ellipse(P.x - r * 0.5, P.y - r * 0.36, r * 0.4, r * 0.12, 0, 0, TAU); ctx.fill();
      } else { blob(P.x, P.y + 1, r * 1.1, 'rgba(34,20,10,.5)', m.seed); blob(P.x, P.y, r, m.col, m.seed); }
      if (m.fx === 'glitter' || m.fx === 'gold') for (let i = 0; i < 4; i++) { const tw = Math.sin(G.t * 7 + i * 2 + m.seed); if (tw > 0.1) star(P.x + (sr(m.seed, i + 20) - 0.5) * r * 2.6, P.y + (sr(m.seed, i + 30) - 0.5) * r * 2, r * 0.3 * tw, m.fx === 'gold' ? '#fff3a0' : GLITTER[i]); }
      if (m.fx === 'fire' && m.t < 3) for (let i = 0; i < 3; i++) { const fx2 = (i - 1) * r * 0.6, fh = r * (1.1 + 0.6 * Math.sin(G.t * 17 + i * 1.7)) * (1 - m.t / 3); ctx.fillStyle = FIRE[i]; ctx.beginPath(); ctx.moveTo(P.x + fx2 - r * 0.35, P.y); ctx.quadraticCurveTo(P.x + fx2, P.y - fh * 2, P.x + fx2 + r * 0.35, P.y); ctx.fill(); }
      if (m.fx === 'ice') { ctx.fillStyle = 'rgba(255,255,255,.8)'; for (let i = 0; i < 3; i++) { const ix = P.x + (i - 1) * r * 0.6; ctx.beginPath(); ctx.moveTo(ix - r * 0.14, P.y + r * 0.4); ctx.lineTo(ix + r * 0.14, P.y + r * 0.4); ctx.lineTo(ix, P.y + r * (1 + sr(m.seed, i))); ctx.closePath(); ctx.fill(); } }
    }
    ctx.globalAlpha = 1;
    for (const d of this.drops) { if (d.wait > 0) continue; const P = this.pos(d); ctx.fillStyle = d.col; ctx.beginPath(); ctx.ellipse(P.x, P.y, d.r * 0.8, d.r * (1 + Math.min(1.2, d.vy * 2)), 0, 0, TAU); ctx.fill(); }
  },
};
