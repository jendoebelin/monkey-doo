// ===== 04 people: spawning the crowd, how they move, what happens when they get hit =====
function makePerson(def, o = {}) {
  const dir = o.dir || (chance(0.5) ? 1 : -1);
  const z = o.z || (def.threat ? rand(9.5, 11) : rand(3.4, 9));
  let th;
  if (o.th !== undefined) th = o.th;
  else if (cam.wide) th = rand(-Math.PI, Math.PI);
  else th = def.threat ? rand(-cam.half * 0.6, cam.half * 0.6) : -dir * (cam.half + 0.5 / z);
  const p = {
    id: G.nextId++, def, th, z, dir, v: rand(def.v[0], def.v[1]), h: rand(1.55, 1.95), wide: (def.wide || 1) * rand(0.9, 1.12),
    hp: def.hp + (def.threat ? Math.floor(intensity() / 5) : 0), shield: def.shield || 0, pooed: 0, splats: [],
    state: def.threat ? 'hunt' : 'walk', st: 0, phase: rand(TAU), alpha: 0, gone: false, arc: rand(1.6, 3.4), poseT: rand(2, 6),
    fx: { frozen: 0, stuck: 0, burn: 0, sick: 0, sickTick: 0, trip: 0, tripTick: 0, glitter: false, gold: 0 },
    say: '', sayT: 0, cloudCd: 0, pk: 0, mv: 1, hitAt: -9, hitSide: 1,
    look: { skin: pick(SKIN), hair: pick(HAIR), a: pick(BRIGHT), b: pick(BRIGHT), pants: pick(['#2d3a5a', '#3b3b3b', '#5a4632', '#1f4d3a', '#6b6b7a']), style: Math.floor(rand(4)) },
    name: pick(FIRST), title: def.w >= 9 ? pick(TITLES) : def.label,
  };
  if (def.id === 'brenda') p.name = pick(['Brenda', 'Karen', 'Linda', 'Debbie', 'Sheila']);
  G.people.push(p);
  return p;
}
function spawnCivilian() {
  const lvl = intensity();
  let def;
  if (G.event && G.eventT > 0) def = PERSON_BY_ID[pick(G.event.types)];
  else def = wpick(PEOPLE.filter((d) => d.w > 0 && d.min <= lvl), (d) => d.w);
  return makePerson(def);
}
function spawnKeeper() {
  const lvl = intensity();
  const id = lvl >= 6 && chance(0.3) ? 'hazmat' : lvl >= 4 && chance(0.35) ? 'riot' : 'keeper';
  const p = makePerson(PERSON_BY_ID[id]);
  p.v *= 1 + Math.min(0.9, lvl * 0.07);
  if (cam.wide || chance(0.25)) Sfx.whistle();
  return p;
}
const liveCount = () => G.people.reduce((n, p) => n + (p.gone || p.state === 'flee' ? 0 : 1), 0);

function speak(p, text) { p.say = text || (Style.id === 'sign' && Math.random() < 0.45 ? fpick(SIGN_CAPTIONS) : fpick(p.def.q)); p.sayT = 2.2; }
function personBox(p) {
  const P = proj(p.th, 0, p.z), w = p.h * 0.44 * p.wide * P.s * (p.def.prop === 'cart' ? 1.5 : 1), hgt = p.h * P.s;
  return { x: P.x, y: P.y, w, h: hgt, s: P.s };
}
// Front-most person under a screen point, or null.
function personAt(x, y, skip) {
  let best = null;
  for (const p of G.people) {
    if (p.gone || p.alpha < 0.3 || p === skip) continue;
    const b = personBox(p), pad = Math.max(8, b.w * 0.14);
    if (Math.abs(x - b.x) <= b.w / 2 + pad && y <= b.y + pad * 0.5 && y >= b.y - b.h - pad) { if (!best || p.z < best.z) best = p; }
  }
  return best;
}
// lateral distance (world units) between a point and a person
const latDist = (th, z, p) => Math.abs(angDiff(p.th, th)) * ((z + p.z) / 2);
function peopleNear(th, z, r, fn) {
  for (const p of G.people) { if (!p.gone && p.alpha > 0.3 && Math.abs(p.z - z) <= r && latDist(th, z, p) <= r) fn(p); }
}

function flee(p) {
  if (p.state === 'flee') return;
  p.state = 'flee'; p.st = 0; p.fx.stuck = 0;
  if (!cam.wide && Math.abs(p.th) < cam.half * 0.3) p.dir = chance(0.5) ? 1 : -1;
}
function addSplat(p, col, big) {
  p.splats.push({ u: frand(-0.3, 0.3), v: frand(0.3, 0.92), r: (big ? 0.13 : 0.08) * frand(0.8, 1.3), col, seed: frand(1000) });
  if (p.splats.length > 9) p.splats.shift();
}

// The one place a person takes a hit. Returns true if it landed (not blocked).
function hitPerson(p, dmg, ammo, o = {}) {
  if (p.gone || p.fx.gold) return false;
  const b = personBox(p), cx = b.x, cy = b.y - b.h * 0.7;
  if (p.shield > 0 && !o.pierce) {
    p.shield--; Sfx.bonk(); floatText(cx, cy, p.def.shieldKind === 'box' ? 'INVISIBLE BOX!' : 'BLOCKED!', '#fff', 18);
    burst(cx, cy, 8, ammo.col, { max: 200 });
    if (p.shield === 0) { p.shieldBroke = 1; speak(p); }
    return false;
  }
  if (o.pierce) p.shield = 0;
  let mult = ammo.weak ? 0.5 : 1;
  if (p.fx.frozen > 0) { p.fx.frozen = 0; mult *= 3; G.stats.frozen++; burst(cx, cy, 22, ['#dff6ff', '#9fe3ff', '#fff'], { kind: 'shard', max: 380 }); Sfx.freeze(); floatText(cx, cy - 26, 'SHATTERED! x3', '#9fe3ff', 20); }
  if (p.fx.glitter) mult *= 2;
  if (p.def.threat) dmg += G.mods.keeperDmg;
  const first = p.pooed === 0;
  p.hitAt = G.t; p.hitSide = Math.random() < 0.5 ? -1 : 1;
  p.hp -= dmg; p.pooed++; addSplat(p, ammo.col, dmg > 1);
  burst(cx, cy, o.quiet ? 5 : 12, ammo.col, { max: 240 });
  if (!o.quiet) { Sfx.splat(); Sfx.buzz(); }
  if (!o.free) { addScore((first ? p.def.pts : p.def.pts * 0.35) * mult, cx, cy - 10, first ? '' : '', first ? '#ffd23f' : '#ffe9a0'); bumpCombo(); }
  if (G.mods.glam > 0 && !p.fx.glitter && Math.random() < G.mods.glam) glitterize(p);
  if (first) {
    G.stats.hits++; speak(p); if (Math.random() < 0.5) Sfx.scream();
    if (Math.random() < 0.45) feed(ammoVerb(ammo) + ' ' + p.name + ', ' + p.title);
    if (p.def.drops) dropFoods(p);
    if (p.def.snitch) later(1.2, () => { if (G.state === 'play') { spawnKeeper(); feed(p.name + ' called the manager.'); } });
    if (p.def.pie) later(0.5, () => { if (G.state === 'play') { G.pieT = 2.6; Sfx.splat(); floatText(W / 2, H * 0.4, 'PIE TO THE FACE!', '#fff', 26); } });
  }
  if (p.hp <= 0) flee(p);
  else { p.prev = p.state === 'stagger' ? p.prev : p.state; p.state = 'stagger'; p.st = 0; if (p.def.threat) p.z = Math.min(11, p.z + 1.3); }
  return true;
}
function ammoVerb(a) {
  return { fire: 'Scorched', glitter: 'Bedazzled', sick: 'Infected', ice: 'Flash-froze', trip: 'Enlightened', gold: 'Gilded', cannon: 'Cannonballed', wave: 'Tsunamied', sticky: 'Glued' }[a.fx] || pick(['Splatted', 'Nailed', 'Decorated', 'Anointed', 'Ruined', 'Christened']);
}
function glitterize(p) {
  if (p.fx.glitter || p.fx.gold) return;
  p.fx.glitter = true; G.stats.glittered++;
  const b = personBox(p); burst(b.x, b.y - b.h * 0.6, 14, GLITTER, { kind: 'star', max: 220, g: 200 });
}
function infect(p, chain) {
  if (p.gone || p.fx.sick > 0 || p.def.immune || p.fx.gold) return false;
  p.fx.sick = 0.01; p.fx.sickTick = 1.1; p.chain = chain || 0; G.stats.infected++;
  return true;
}
function ignite(p) { if (!p.def.immune && !p.fx.gold && p.fx.frozen <= 0) { p.fx.burn = 2.6; if (p.state !== 'flee') p.dir = chance(0.5) ? 1 : -1; } }
function freeze(p) { if (!p.def.immune && !p.fx.gold) { p.fx.frozen = 5; p.fx.burn = 0; } }

function updatePeople(dt) {
  for (const p of G.people) {
    if (p.gone) continue;
    p.alpha = Math.min(1, p.alpha + dt * 2.5); p.st += dt; p.sayT -= dt; p.cloudCd -= dt;
    const f = p.fx;
    // eased animation drivers (read by the drawing code): panic amount and moving amount
    const wild = p.state === 'flee' || f.burn > 0 || f.stuck > 0 || f.trip > 0;
    const going = (p.state === 'walk' || p.state === 'hunt' || p.state === 'flee' || p.state === 'leave') && f.stuck <= 0;
    p.pk += ((wild ? 1 : 0) - p.pk) * Math.min(1, dt * 9); p.mv += ((going ? 1 : 0) - p.mv) * Math.min(1, dt * 7);
    if (f.gold > 0) { f.gold -= dt; if (f.gold <= 0) { const b = personBox(p); burst(b.x, b.y - b.h / 2, 26, ['#ffd23f', '#fff3a0', '#c99a00'], { kind: 'star', max: 320 }); p.gone = true; } continue; }
    if (f.frozen > 0) { f.frozen -= dt; continue; }
    if (f.sick > 0) {
      f.sick += dt; f.sickTick -= dt;
      if (f.sickTick <= 0) {
        f.sickTick = 1.1; let near = null, nd = 1.7;
        for (const q of G.people) { if (q === p || q.gone || q.fx.sick > 0 || q.def.immune || Math.abs(q.z - p.z) > 1.6) continue; const d = latDist(p.th, p.z, q); if (d < nd) { nd = d; near = q; } }
        if (near && infect(near, p.chain + 1)) {
          const b = personBox(near); addScore(60 + 30 * Math.min(8, near.chain), b.x, b.y - b.h, 'SPREAD', '#b6f04a'); bumpCombo(); addSplat(near, '#7fbf2a');
          burst(b.x, b.y - b.h * 0.7, 8, '#b6f04a', { max: 160, g: 100 }); if (near.pooed === 0) { near.pooed = 1; G.stats.hits++; }
        }
      }
      if (f.sick > 6 && p.state !== 'flee') { const b = personBox(p); burst(b.x + p.dir * b.w * 0.4, b.y - b.h * 0.8, 16, ['#b6f04a', '#7fbf2a', '#e0c060'], { max: 300, up: 0 }); Sfx.fart(); flee(p); }
    }
    if (f.trip > 0) {
      f.trip -= dt; f.tripTick -= dt;
      if (f.tripTick <= 0) {
        f.tripTick = 0.85; let t = null, td = 5;
        for (const q of G.people) { if (q === p || q.gone || q.fx.trip > 0 || q.fx.gold || Math.abs(q.z - p.z) > 4) continue; const d = latDist(p.th, p.z, q); if (d < td) { td = d; t = q; } }
        if (t) npcShot(p, t);
      }
      if (f.trip <= 0) flee(p);
      p.phase += dt * 9; continue;
    }
    if (f.burn > 0) { f.burn -= dt; if (f.burn <= 0 && p.state !== 'flee') { p.hp -= 1; if (p.hp <= 0) flee(p); } if (Math.random() < dt * 2) p.dir *= -1; }
    if (f.stuck > 0) { f.stuck -= dt; p.phase += dt * 14; if (f.stuck <= 0 && p.hp <= 0) flee(p); continue; }

    let sp = p.v * (f.sick > 0 ? 0.55 : 1) * (f.burn > 0 ? 2.6 : 1);
    if (p.state === 'stagger') { if (p.st > 0.35) { p.state = p.prev || 'walk'; p.st = 0; } continue; }
    if (p.state === 'pose') { if (p.st > p.poseLen) { p.state = 'walk'; p.poseT = rand(3, 7); } continue; }
    if (p.state === 'walk') {
      p.th += p.dir * sp / p.z * dt; p.arc -= sp / p.z * dt; p.phase += dt * (4 + sp * 5);
      if (p.def.pause && f.burn <= 0) { p.poseT -= dt; if (p.poseT <= 0 && Math.abs(angDiff(p.th, cam.yaw)) < cam.half * 0.8) { p.state = 'pose'; p.st = 0; p.poseLen = rand(1.4, 3) * p.def.pause * 2; } }
      if (cam.wide) { if (p.arc <= 0) p.state = 'leave'; }
      else if (Math.abs(p.th) > cam.half + 0.7 / p.z + 0.05) p.gone = true;
    } else if (p.state === 'hunt') {
      p.z -= sp * dt; p.phase += dt * (4 + sp * 5);
      if (!cam.wide) p.th += clamp(-p.th, -0.5, 0.5) * 0.25 * dt; else if (f.burn > 0) p.th += p.dir * sp / p.z * dt;
      if (p.z <= 1.45) netted(p);
    } else if (p.state === 'flee' || p.state === 'leave') {
      const k = p.state === 'flee' ? 2.4 : 1;
      p.th += p.dir * p.v * k / p.z * dt; p.z += (p.state === 'flee' ? 1.7 : 1.1) * dt; p.phase += dt * (p.state === 'flee' ? 16 : 7);
      if (p.z > 13 || (!cam.wide && Math.abs(p.th) > cam.half + 0.7 / p.z + 0.05)) p.gone = true;
    }
  }
  G.people = G.people.filter((p) => !p.gone);
}

function netted(p) {
  flee(p); p.z = 2.2;
  if (G.invuln > 0) return;
  G.invuln = 2.2; G.shake = 1; G.flash = 1; G.stats.netted++; Sfx.ouch(); Sfx.buzz(); G.combo = 0;
  for (const q of G.people) if (q.def.threat && q.state === 'hunt') q.z = Math.min(11, q.z + 4);
  if (G.mode === 'solo') {
    G.lives--; banner('NETTED!', G.lives > 0 ? G.lives + (G.lives === 1 ? ' strike left' : ' strikes left') : 'Back to the enclosure.');
    if (G.lives <= 0) later(0.9, () => endRound());
  } else { G.score = Math.max(0, G.score - 500); G.stun = 2; banner('NETTED!', 'Minus 500 and a two-second time-out.'); }
}
