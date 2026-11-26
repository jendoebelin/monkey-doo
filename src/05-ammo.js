// ===== 05 ammo: food on the vines, eating, flinging, and what every kind of poo does =====
const FOOD_Z = 3;
function spawnFood(id) {
  const lvl = intensity();
  const def = id ? FOOD_BY_ID[id] : wpick(FOODS.filter((f) => f.min <= lvl), (f) => (f.w <= 5 ? f.w * G.mods.luck : f.w));
  const span = Math.max(0.1, (W / 2 - 46) / cam.f);
  const th = cam.wide ? rand(-Math.PI, Math.PI) : rand(-span, span);
  for (const o of G.foods) if (o.vine && Math.abs(angDiff(o.th, th)) < 0.1) return null;   // keep vines from overlapping
  const f = { id: G.nextId++, def, th, z: FOOD_Z, y: rand(1.72, 2.12), vine: true, t: 0, life: rand(7, 10), sway: rand(TAU), vy: 0, grow: 0 };
  G.foods.push(f); return f;
}
function dropFoods(p) {
  const list = Array.isArray(p.def.drops) ? p.def.drops : Array.from({ length: p.def.drops }, () => null);
  list.forEach((id, i) => {
    const lvl = intensity();
    const def = id ? FOOD_BY_ID[id] : wpick(FOODS.filter((f) => f.min <= lvl && !f.golden), (f) => f.w);
    G.foods.push({ id: G.nextId++, def, th: p.th + (i - (list.length - 1) / 2) * 0.5 / p.z, z: Math.max(2.6, p.z - 0.3), y: p.h * 0.6, vine: false, t: 0, life: 7, sway: 0, vy: rand(2, 3.5), grow: 1 });
  });
}
function foodScreen(f) {
  const P = proj(f.th + (f.vine ? Math.sin(G.t * 1.7 + f.sway) * 0.012 : 0), f.y, f.z);
  return { x: P.x, y: P.y, r: (f.vine ? 0.15 : 0.2) * P.s * Math.min(1, f.grow) };
}
function foodAt(x, y) {
  let best = null, bd = 1e9;
  for (const f of G.foods) {
    const s = foodScreen(f), d = Math.hypot(x - s.x, y - s.y);
    if (d < Math.max(30, s.r * 1.45) && d < bd) { bd = d; best = f; }
  }
  return best;
}
const mouth = () => ({ x: W * 0.4, y: H + 10 });
function eat(f) {
  if (!f.def.buff && G.gut.length >= G.mods.gut) { toast("Gut's full. Fling something first!", 1300); Sfx.bonk(); return false; }
  const s = foodScreen(f);
  G.foods.splice(G.foods.indexOf(f), 1);
  G.eats.push({ def: f.def, x0: s.x, y0: s.y, t: 0, r: s.r });
  Sfx.chomp(); G.stats.eaten++;
  return true;
}
function digest(def) {
  if (def.buff) {
    G.buffs[def.buff] = def.dur; banner(BUFF_NAMES[def.buff], def.desc, 1500); Sfx.ding();
    if (def.buff === 'fever') Sfx.fart(true);
    return;
  }
  G.gut.push({ def, n: def.shots + G.mods.bonusShots }); Sfx.plop();
  const m = mouth(); floatText(m.x, m.y - 110, def.poo + '!', '#fff6dc', 18);
}
function cycleAmmo(i) { if (i > 0 && i < G.gut.length) { const [a] = G.gut.splice(i, 1); G.gut.unshift(a); Sfx.tick(); } }

// ---------- flinging ----------
function currentAmmo() { return G.buffs.fever > 0 ? FOOD_BY_ID.banana : G.gut.length ? G.gut[0].def : NUGGET; }
function fling(sx, sy, auto) {
  if (G.stun > 0) return false;
  let def;
  if (G.buffs.fever > 0) def = FOOD_BY_ID.banana;
  else if (G.gut.length) { const a = G.gut[0]; def = a.def; if (auto && def.fx !== 'squirt') return false; a.n--; if (a.n <= 0) G.gut.shift(); }
  else { if (G.nuggetT > 0 || auto) return false; def = NUGGET; G.nuggetT = G.mods.nuggetCd; }
  const n = 1 + G.mods.extra + (G.buffs.triple > 0 ? 2 : 0);
  for (let i = 0; i < n; i++) {
    const off = (i - (n - 1) / 2) * Math.max(46, W * 0.11);
    launch(def, sx + off, sy - Math.abs(off) * 0.15);
  }
  G.stats.flung++; G.stats.fav[def.poo] = (G.stats.fav[def.poo] || 0) + 1;
  G.handKick = 1;
  if (def.fx === 'squirt') Sfx.squirt(); else { Sfx.fling(); if (Math.random() < 0.3) Sfx.fart(); }
  return true;
}
function launch(def, sx, sy) {
  const hit = personAt(sx, sy);
  let z = hit ? hit.z : sy > cam.hy + 6 ? clamp(CAM_H * cam.f / (sy - cam.hy), 1.6, 12) : 11;
  const w = unproj(sx, sy, z);
  const s = { def, th0: cam.yaw + (sx - W / 2) / cam.f * 0.15, y0: 0.42, z0: 0.75, th1: w.th, y1: w.y, z1: z, t: 0, rot: frand(TAU), size: 1, mini: def.fx === 'squirt' };
  s.dur = (s.mini ? 0.14 : 0.2) + z * (s.mini ? 0.03 : 0.045);
  if (def.fx === 'homing') {
    let best = hit, bd = 1e9;
    if (!best) for (const p of G.people) { if (p.gone || p.state === 'flee') continue; const b = personBox(p), d = Math.hypot(b.x - sx, b.y - b.h / 2 - sy); if (d < bd) { bd = d; best = p; } }
    s.home = best;
  }
  G.shots.push(s);
}
function npcShot(from, to) {
  G.shots.push({ def: FOOD_BY_ID.shroom, npc: true, th0: from.th, y0: from.h * 0.7, z0: from.z, th1: to.th, y1: to.h * 0.65, z1: to.z, t: 0, dur: 0.4, rot: 0, size: 0.8, home: to, minor: true });
}
function miniShot(def, th0, y0, z0, th1, y1, z1, o = {}) {
  G.shots.push(Object.assign({ def, th0, y0, z0, th1, y1, z1, t: 0, dur: 0.22, rot: frand(TAU), size: 0.55, mini: true, minor: true }, o));
}
function shotPos(s) {
  const u = clamp(s.t, 0, 1), arc = s.npc || s.minor ? 0.4 : 0.35 + s.z1 * 0.07;
  return proj(lerp(s.th0, s.th1, u), lerp(s.y0, s.y1, u) + Math.sin(Math.PI * u) * arc, lerp(s.z0, s.z1, u));
}
function updateShots(dt) {
  const landed = [];
  for (const s of G.shots) {
    s.t += dt / s.dur; s.rot += dt * 14;
    if (s.home && !s.home.gone) { s.th1 = s.home.th; s.z1 = s.home.z; s.y1 = s.home.h * 0.65; }
    if (s.def.fx === 'cluster' && !s.minor && s.t >= 0.55) {
      s.dead = true; const u = 0.55;
      const th = lerp(s.th0, s.th1, u), y = lerp(s.y0, s.y1, u) + 0.5, z = lerp(s.z0, s.z1, u);
      for (let i = 0; i < 6; i++) miniShot(s.def, th, y, z, s.th1 + frand(-1.5, 1.5) / s.z1, clamp(s.y1 + frand(-0.6, 0.6), 0.05, 1.8), s.z1 + frand(-0.8, 0.8), { dur: 0.2 + i * 0.03, fx: 'plain' });
      Sfx.fart(); const P = proj(th, y, z); burst(P.x, P.y, 8, '#c8d38a', { g: 0, max: 90, r1: 9, l1: 0.6 });
    } else if (s.t >= 1) { s.dead = true; landed.push(s); }
  }
  G.shots = G.shots.filter((s) => !s.dead);
  for (const s of landed) land(s);
}

function land(s) {
  const P = proj(s.th1, s.y1, s.z1);
  let p = s.home && !s.home.gone ? s.home : personAt(P.x, P.y, s.skip);
  if (s.exclude && p && s.exclude.includes(p.id)) p = null;
  const def = s.def, fx = s.fx || def.fx, th = p ? p.th : s.th1, z = p ? p.z : s.z1;
  const quiet = !!s.minor;
  const room = !p && !s.npc && Room.land(P.x, P.y, def, s);      // passthrough: it hit the real room instead
  const ground = () => { if (room) return; if (s.y1 < 0.3 && s.z1 < 11.5) addDecal(s.th1, s.z1, def.col, s.mini ? 0.16 : undefined); burst(P.x, P.y, s.mini ? 3 : 7, def.col, { max: 150 }); if (!quiet) Sfx.splat(); };
  const R = (r) => r * G.mods.splash;
  const boom = (r, cols, kind) => { const px = cam.f / z * R(r); burst(P.x, P.y, 34, cols, { max: px * 2.4, min: px * 0.5, kind: kind || 'blob', r1: 8, g: 200 }); G.shake = Math.max(G.shake, 0.5); };
  if (s.npc) { if (p && p.fx.trip <= 0) hitPerson(p, 1, def, { quiet: true }); return; }
  switch (fx) {
    case 'plain': case 'squirt': case 'homing':
      if (p) { hitPerson(p, 1, def, { quiet }); if (G.mods.spicy > 0 && !quiet && Math.random() < G.mods.spicy) { boom(1.1, FIRE); Sfx.boom(); peopleNear(th, z, R(1.1), (q) => { if (q !== p) hitPerson(q, 1, def, { quiet: true }); ignite(q); }); } }
      else ground();
      break;
    case 'fire':
      boom(1.5, FIRE); Sfx.boom(); G.flash = 0.5; addDecal(th, z, '#2a1a12', 0.6);
      peopleNear(th, z, R(1.5), (q) => { hitPerson(q, 1, def, { quiet: true }); ignite(q); });
      break;
    case 'glitter':
      boom(1.8, GLITTER, 'star'); Sfx.sparkle(); Sfx.splat(); addDecal(th, z, '#ff4fa3', 0.6);
      peopleNear(th, z, R(1.8), (q) => { if (hitPerson(q, 1, def, { quiet: true })) glitterize(q); });
      break;
    case 'sick':
      if (p) { if (hitPerson(p, 1, def)) infect(p, 0); } else ground();
      break;
    case 'corn':
      if (p) hitPerson(p, 1, def); else ground();
      burst(P.x, P.y, 18, ['#ffd23f', '#f2b600'], { max: 520, min: 260, up: 20, g: 300, r1: 4 });
      peopleNear(th, z, R(2.6), (q) => { if (q !== p) later(0.12, () => hitPerson(q, 1, def, { quiet: true })); });
      break;
    case 'brick': {
      if (!p) { ground(); G.shake = 0.4; break; }
      hitPerson(p, 2, def); G.shake = 0.5;
      let l = 0, r = 0; peopleNear(th, z, 4.5, (q) => { if (q !== p) (angDiff(q.th, th) > 0 ? r++ : l++); });
      const dir = r >= l ? 1 : -1;
      peopleNear(th, z, 4.5, (q) => { const d = angDiff(q.th, th) * dir; if (q !== p && d > 0 && Math.abs(q.z - z) < 1.3) later(d * z * 0.09, () => { if (hitPerson(q, 1, def, { quiet: true })) Sfx.bonk(); }); });
      G.rollers = G.rollers || []; G.rollers.push({ th, z, dir, t: 0, col: def.col });
      break; }
    case 'ice':
      boom(1.6, ['#dff6ff', '#9fe3ff', '#ffffff'], 'shard'); Sfx.freeze(); addDecal(th, z, '#bfefff', 0.7);
      peopleNear(th, z, R(1.6), (q) => { freeze(q); const b = personBox(q); floatText(b.x, b.y - b.h, 'FROZEN', '#9fe3ff', 14); });
      break;
    case 'bounce': {
      if (!p) { ground(); break; }
      hitPerson(p, 1, def, { quiet }); Sfx.bonk();
      const left = s.chain === undefined ? 3 : s.chain, ex = (s.exclude || []).concat(p.id);
      if (left > 0) {
        let n = null, nd = 5;
        for (const q of G.people) { if (q.gone || ex.includes(q.id) || Math.abs(q.z - z) > 3.5) continue; const d = latDist(th, z, q); if (d < nd) { nd = d; n = q; } }
        if (n) miniShot(def, th, p.h * 0.8, z, n.th, n.h * 0.7, n.z, { chain: left - 1, exclude: ex, home: n, size: 0.8, dur: 0.26 });
      }
      break; }
    case 'cloud':
      G.clouds.push({ th, z, r: R(1.7), t: 0, life: 7, col: '#a9c23f', seed: frand(100) }); Sfx.fart(true); if (p) hitPerson(p, 1, def);
      break;
    case 'sticky':
      boom(1.6, ['#e0a020', '#ffcf5a']); Sfx.splat(); addDecal(th, z, '#e0a020', 0.8);
      if (p) hitPerson(p, 1, def, { quiet: true });
      peopleNear(th, z, R(1.6), (q) => { if (!q.def.immune) { q.fx.stuck = 5; if (q.state === 'flee') q.state = 'walk'; } });
      break;
    case 'cannon':
      if (p) { hitPerson(p, 3, def, { pierce: true }); Sfx.boom(); G.shake = 0.7; peopleNear(th, z, R(1), (q) => { if (q !== p) hitPerson(q, 1, def, { quiet: true, pierce: true }); }); } else { ground(); G.shake = 0.4; }
      break;
    case 'trip':
      if (p && !p.def.immune) { hitPerson(p, 1, def); p.fx.trip = 8; p.state = 'walk'; G.tripT = 3; Sfx.sparkle(); speak(p, pick(['I can taste colours!', 'We are all monkeys, man.', 'The poop... it speaks to me.', 'Join us!'])); }
      else if (p) hitPerson(p, 1, def); else ground();
      break;
    case 'wave':
      G.tsunami = 1.5; Sfx.wave(); G.shake = 1; banner('TACO TSUNAMI!', 'Nobody is safe.', 1500);
      for (const q of G.people) { const d = Math.abs(angDiff(q.th, cam.yaw)); later(0.25 + Math.min(1.1, d * 0.5 + (q.z - 2) * 0.06), () => hitPerson(q, 2, def, { quiet: true, pierce: true })); }
      break;
    case 'gold':
      if (p) {
        const b = personBox(p); p.fx.gold = 4.5; p.fx.burn = p.fx.sick = p.fx.trip = 0; p.state = 'statue'; G.stats.hits++;
        addScore(p.def.pts * 10, b.x, b.y - b.h * 0.8, 'SOLID GOLD', '#fff3a0'); bumpCombo(); Sfx.gold(); G.flash = 0.6;
        burst(b.x, b.y - b.h / 2, 30, ['#ffd23f', '#fff3a0'], { kind: 'star', max: 360, g: 150 }); feed('Gilded ' + p.name + ', ' + p.title + '. Priceless.');
      } else { ground(); if (!room) { Sfx.sad(); feed('You wasted the Golden Nugget. On the floor.'); } }
      break;
    default: if (p) hitPerson(p, 1, def); else ground();
  }
}

function updateWorldBits(dt) {
  for (const f of G.foods) {
    f.t += dt; f.grow = Math.min(1, f.grow + dt * 4);
    if (!f.vine) { f.vy -= 9 * dt; f.y += f.vy * dt; if (f.y < 0.2) { f.y = 0.2; f.vy = f.vy < -1.5 ? -f.vy * 0.4 : 0; } }
    if (G.mods.magnet && f.life - f.t < 0.6 && G.gut.length < G.mods.gut) eat(f);
  }
  G.foods = G.foods.filter((f) => f.t < f.life);
  for (const e of G.eats) { e.t += dt * 3.6; if (e.t >= 1 && !e.done) { e.done = true; digest(e.def); } }
  G.eats = G.eats.filter((e) => !e.done);
  for (const c of G.clouds) {
    c.t += dt;
    peopleNear(c.th, c.z, c.r, (p) => { if (p.cloudCd <= 0 && !p.def.immune) { p.cloudCd = 1.6; hitPerson(p, 1, FOOD_BY_ID.egg, { quiet: true }); } });
  }
  G.clouds = G.clouds.filter((c) => c.t < c.life);
  if (G.rollers) { for (const r of G.rollers) { r.t += dt; r.th += r.dir * 4 / r.z * dt; } G.rollers = G.rollers.filter((r) => r.t < 1.1); }
  for (const t of G.timers) t.t -= dt;
  const due = G.timers.filter((t) => t.t <= 0); G.timers = G.timers.filter((t) => t.t > 0);
  for (const t of due) if (G.state === 'play') t.fn();
  G.tsunami = Math.max(0, G.tsunami - dt);
}
