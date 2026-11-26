// ===== 065 styles: the looks, and the one animation rig they all share =====
// Three permanent looks the player can switch between at any time: cartoon (drawn in 06), sign people and paper
// cut-outs (drawn here). poseOf() is the only place movement is worked out; every look draws from the pose it
// returns, so a change to how people move shows up in all three. A new character, prop or effect needs drawing
// in drawPerson (06) and in buildParts (here).
const PAPER = '#fbf6ea', SLATE = '#27303f';
const SIGN_CAPTIONS = ['CAUTION: WET', 'OUT OF ORDER', 'OCCUPIED', 'EMPLOYEES MUST WASH HANDS', 'SLIPPERY WHEN SOILED', 'PLEASE DO NOT FEED THE MONKEY',
  'THIS STALL IS CLOSED', 'NO SMOKING. NO FLINGING.', 'WASH HANDS. THEN WASH AGAIN.', 'CLEANUP ON AISLE YOU', 'NOW WASH YOUR EVERYTHING'];
const Style = {
  id: store.get('style', 'cartoon'),
  names: { cartoon: 'Cartoon', sign: 'Sign people', paper: 'Paper cut-outs' },
  set(id) { if (this.names[id]) { this.id = id; store.set('style', id); } },
};
if (!Style.names[Style.id]) Style.id = 'cartoon';
function drawFigure(p, st) { st = st || Style.id; if (st === 'cartoon') drawPerson(p); else drawStyled(p, st); }

// Where every joint is right now. fps > 0 snaps time to that frame rate for a stop-motion feel.
function poseOf(p, fps) {
  const b = personBox(p), u = b.h, d = p.def, f = p.fx, gold = f.gold > 0, frozen = f.frozen > 0;
  const T = fps ? Math.floor(G.t * fps) / fps : G.t, ph = fps ? Math.round(p.phase / 0.5) * 0.5 : p.phase;
  const still = frozen || gold, run = !still && (p.state === 'flee' || f.burn > 0);
  const pk = still ? 0 : (p.pk || 0), mv = still ? 0 : (p.mv === undefined ? 1 : p.mv);
  const sn = Math.sin(ph), cs = Math.cos(ph), gait = GAITS[d.id] || GAITS.walk;
  const front = p.state === 'hunt' || (p.state === 'stagger' && p.prev === 'hunt'), dir = front ? 0 : p.dir;
  const ht = T - (p.hitAt === undefined ? -9 : p.hitAt), hk = !still && ht >= 0 && ht < 1 ? Math.exp(-5 * ht) : 0;
  const bw = u * 0.105 * p.wide, hipY = -u * 0.46, shY = -u * 0.76, headY = -u * 0.885, hr = u * 0.092;
  const S = { b, u, d, f, L: p.look, gold, frozen, still, run, pk, mv, front, dir, T, ht, hk, bw, hipY, shY, headY, hr, frame: fps ? Math.floor(G.t * fps) : 0,
    far: clamp((13 - p.z) / 2, 0, 1), panic: pk > 0.5, shock: p.pooed > 0 || pk > 0.5 || p.state === 'stagger',
    breath: still ? 0 : Math.sin(T * 2 + p.id) * u * 0.004,
    bob: mv * Math.abs(cs) * u * gait.bob * (run ? 1.8 : 1) + (f.burn > 0 && !still ? Math.abs(sn) * u * 0.03 : 0),
    sway: still ? 0 : mv * sn * u * gait.sway + (f.trip > 0 ? Math.sin(T * 6) * u * 0.035 : 0) + (f.stuck > 0 ? Math.sin(T * 9) * u * 0.012 : 0),
    squash: still ? 1 : 1 + hk * 0.12 * Math.sin(ht * 22) + (f.stuck > 0 ? Math.sin(T * 9) * 0.035 : 0),
    droop: f.sick > 0 && !still ? u * 0.012 : 0,
    lookX: still || front ? 0 : dir * mv * (1 - pk) * hr * 0.2 };      // the face drifts toward where they are heading
  S.lean = still ? 0 : dir * mv * (run ? 0.13 : 0.035) - hk * 0.3 * Math.cos(ht * 15) * (p.hitSide || 1) + (f.sick > 0 ? Math.sin(T * 2.2 + p.id) * 0.05 : 0);
  S.headTilt = still ? 0 : -S.lean * 0.6 + sn * 0.035 * mv + (f.trip > 0 ? Math.sin(T * 6) * 0.2 : 0) + pk * Math.sin(ph * 2) * 0.06;
  const stride = u * (gait.stride || 0.06) * mv * (run ? 1.5 : 1), lift = u * gait.lift * mv * (run ? 1.9 : 1), ground = -u * 0.015;
  S.legs = [-1, 1].map((side) => {
    const s = side < 0 ? sn : -sn, c = side < 0 ? cs : -cs, hx = side * bw * 0.5 + S.sway * 0.6;
    let fx = side * bw * 0.42 + dir * s * stride, fy = ground - Math.max(0, c) * lift;
    if (front) { fx = side * bw * 0.55; fy = ground - Math.max(0, s) * lift * 1.2; }
    if (f.stuck > 0) { fx = side * bw * 0.6; fy = ground; }
    const up = ground - fy;
    return { hx, fx, fy, kx: (hx + fx) / 2 + (front ? side * (u * 0.02 + up * 1.2) : dir * (u * 0.04 + up * 2)), ky: (hipY + fy) / 2 - up * 0.6 };
  });
  S.hands = [-1, 1].map((side) => {
    let c;
    if (p.state === 'pose' && d.prop === 'selfie') c = side > 0 ? [bw + u * 0.14, shY - u * 0.08] : [-bw - u * 0.07, shY - u * 0.03 + Math.sin(T * 5) * u * 0.012];
    else if (p.state === 'pose' && d.prop === 'camera') c = [side * bw * 0.5, headY + hr * 0.6];
    else if (d.prop === 'phone' && side < 0) c = [-bw * 0.9, headY + hr * 0.4];
    else if (d.prop === 'cart') c = [side * bw * 1.2, hipY - u * 0.02];
    else if (d.prop === 'dumbbell' && side > 0) c = [bw + u * 0.1, shY - u * 0.08 + Math.sin(T * 4 + p.id) * u * 0.06];
    else if (d.prop === 'net' && side > 0) c = [bw * 1.5, shY + u * 0.14];
    else if (d.prop === 'umbrella' && side < 0) c = [-bw * 1.3, shY + u * 0.12];
    else if (d.shieldKind === 'box' && p.shield > 0) c = [side * (bw + u * 0.08) + Math.sin(T * 3 + side) * u * 0.02, shY + u * 0.03 + Math.cos(T * 2.3 + side * 2) * u * 0.06];
    else if (f.sick > 0) c = [side * bw * 0.4, hipY - u * 0.1];
    else if (d.id === 'jogger') c = [side * (bw + u * 0.02), shY + u * 0.15 - side * sn * u * 0.07 * mv];
    else if (front) c = [side * (bw + u * 0.035), hipY + u * 0.02 - side * sn * u * 0.035 * mv];
    else c = [side * (bw + u * 0.03) + dir * side * sn * u * gait.arm * mv, hipY + u * 0.02 - Math.abs(sn) * u * 0.02 * mv];
    const w = f.trip > 0 ? [side * (bw + u * 0.13), shY - u * 0.04 + side * Math.sin(T * 6) * u * 0.17]
      : [side * (bw + u * 0.12 + Math.sin(ph * 1.7 + side) * u * 0.045), shY - u * 0.2 + Math.cos(ph * 2.1 + side * 1.3) * u * 0.07];
    return [lerp(c[0], w[0], pk), lerp(c[1], w[1], pk)];
  });
  return S;
}

// Turns a pose into a back-to-front list of flat shapes. Both new looks share this geometry and differ in how the
// shapes are painted: 'fill' and 'line' are body pieces, the rest ('detail', 'ink', 'text') sit on top untreated.
function buildParts(p, S, st) {
  const { u, d, f, L, bw, hipY, shY, headY, hr, T } = S, sign = st === 'sign', parts = [];
  const inUpper = (fn) => { ctx.save(); ctx.translate(S.sway, hipY); ctx.rotate(S.lean); ctx.translate(0, -hipY + S.breath); fn(); ctx.restore(); };
  const inHead = (fn) => inUpper(() => { ctx.translate(0, headY + hr); ctx.rotate(S.headTilt); ctx.translate(0, -headY - hr + S.droop); fn(); });
  const box = (x, y, w, h, r) => { if (ctx.roundRect) ctx.roundRect(x, y, w, h, Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2)); else ctx.rect(x, y, w, h); };
  let [top, bottom] = (OUTFIT[d.outfit] || OUTFIT.sport)(L);
  if (d.outfit === 'sport' || d.outfit === 'tank') bottom = L.pants;
  let skin = f.sick > 0 ? '#a9c77a' : d.outfit === 'stripe' ? '#f7f7f7' : d.outfit === 'clown' ? '#fbeee6' : L.skin, hair = L.hair;
  if (S.gold) { top = '#f2c200'; bottom = '#d9a900'; skin = '#ffe066'; hair = '#c99a00'; }
  const body = S.gold ? '#e0b000' : S.frozen ? '#6ea8cf' : f.sick > 0 ? '#6f9a2e' : SLATE;       // sign people are one colour; only your ammo changes it
  const C = (paperCol) => (sign ? body : paperCol), white = sign ? '#ffffff' : PAPER;
  const fill = (col, path) => parts.push({ t: 'fill', col, path });
  const line = (col, w, path) => parts.push({ t: 'line', col, w, path });
  const detail = (col, path) => parts.push({ t: 'detail', col, path });
  const ink = (col, w, path, dash) => parts.push({ t: 'ink', col, w, path, dash });
  const limbW = u * (sign ? 0.085 : 0.068) * Math.sqrt(p.wide), [hl, hrr] = S.hands;
  const skirt = d.outfit === 'gown' || d.outfit === 'floral', dress = sign && ['gown', 'floral', 'cardigan', 'crop'].includes(d.outfit);
  const bare = d.outfit === 'sport' || d.outfit === 'tank' || d.outfit === 'crop';

  if (!sign) line('#d9b98a', u * 0.03, () => { ctx.moveTo(0, -u * 0.12); ctx.lineTo(0, u * 0.13); });       // the stick the puppet is held by
  // behind the body
  if (d.prop === 'net') {
    const x = bw * 1.5, y = shY + u * 0.14;
    line(C('#8a5a2b'), u * 0.024, () => inUpper(() => { ctx.moveTo(x - u * 0.03, y + u * 0.2); ctx.lineTo(x + u * 0.1, y - u * 0.5); }));
    line(C('#efe7d2'), u * 0.022, () => inUpper(() => { ctx.ellipse(x + u * 0.135, y - u * 0.64, u * 0.12, u * 0.15, 0.2, 0, TAU); }));
  }
  if (d.prop === 'umbrella') {
    const open = p.shield > 0, x = -bw * 1.3;
    line(C('#666666'), u * 0.018, () => inUpper(() => { ctx.moveTo(x, shY + u * 0.12); ctx.lineTo(x, shY - u * (open ? 0.42 : 0.2)); }));
    fill(C(open ? '#e84393' : '#8c2f5c'), () => inUpper(() => { if (open) ctx.arc(x + bw * 1.2, shY - u * 0.4, u * 0.3, Math.PI, 0); else { ctx.moveTo(x - u * 0.03, shY - u * 0.2); ctx.lineTo(x + u * 0.03, shY - u * 0.2); ctx.lineTo(x, shY - u * 0.42); } ctx.closePath(); }));
  }
  if (d.hat === 'bob' || d.hat === 'bun' || (!sign && L.style === 1)) fill(C(hair), () => inHead(() => ctx.arc(0, headY - hr * 0.1, hr * 1.24, 0, TAU)));
  // legs
  const legCol = C(d.outfit === 'hazmat' ? top : d.outfit === 'banana' ? '#3b3b3b' : bare || skirt ? skin : bottom);
  for (const lg of S.legs) {
    line(legCol, limbW, () => { ctx.moveTo(lg.hx, hipY); ctx.lineTo(lg.kx, lg.ky); ctx.lineTo(lg.fx, lg.fy); });
    if (!sign) fill(S.gold ? '#c99a00' : d.outfit === 'clown' ? '#e63946' : d.outfit === 'sport' ? '#ffffff' : '#2a1c12', () => ctx.ellipse(lg.fx + S.dir * limbW * 0.4, lg.fy + limbW * 0.1, limbW * (d.outfit === 'clown' ? 1.5 : 0.95), limbW * (d.outfit === 'clown' ? 0.8 : 0.55), 0, 0, TAU));
  }
  if (!sign && skirt) { const k = d.outfit === 'gown' ? 2.3 : 1.6, yb = -u * (d.outfit === 'gown' ? 0.03 : 0.2), o = S.sway * 0.6; fill(top, () => { ctx.moveTo(-bw + o, hipY - u * 0.05); ctx.lineTo(bw + o, hipY - u * 0.05); ctx.lineTo(bw * k + o, yb); ctx.lineTo(-bw * k + o, yb); ctx.closePath(); }); }
  else if (!sign && bare) fill(bottom, () => box(-bw + S.sway * 0.6, hipY - u * 0.03, bw * 2, u * 0.12, u * 0.02));
  // arms and torso
  const armCol = C(bare || d.outfit === 'hawaii' ? skin : top), armW = limbW * 0.82;
  const arm = (side, h) => {
    const sx = side * bw * (sign ? 1.14 : 0.95), sy = shY + u * 0.03;
    line(armCol, armW, () => inUpper(() => { ctx.moveTo(sx, sy); ctx.lineTo((sx + h[0]) / 2 + side * u * 0.06, (sy + h[1]) / 2 + u * 0.05); ctx.lineTo(h[0], h[1]); }));
    if (!sign) fill(skin, () => inUpper(() => ctx.arc(h[0], h[1], armW * 0.62, 0, TAU)));
  };
  arm(-1, hl);
  if (dress) fill(body, () => inUpper(() => { ctx.moveTo(-bw * 0.85, shY); ctx.lineTo(bw * 0.85, shY); ctx.lineTo(bw * 2.1, hipY + u * 0.17); ctx.lineTo(-bw * 2.1, hipY + u * 0.17); ctx.closePath(); }));
  else if (d.outfit === 'banana') fill(C('#ffd93b'), () => inUpper(() => ctx.ellipse(0, -u * 0.6, bw * 1.7, u * 0.42, 0, 0, TAU)));
  else fill(C(top), () => inUpper(() => box(-bw, shY, bw * 2, hipY - shY + u * 0.035, u * 0.05)));
  // what tells the characters apart
  if (d.outfit === 'suit') { detail(white, () => inUpper(() => { ctx.moveTo(-bw * 0.4, shY + u * 0.005); ctx.lineTo(bw * 0.4, shY + u * 0.005); ctx.lineTo(0, shY + u * 0.14); ctx.closePath(); })); detail(sign ? body : L.a, () => inUpper(() => ctx.rect(-u * 0.013, shY + u * 0.02, u * 0.026, u * 0.15))); }
  if (d.outfit === 'stripe') for (let i = 0; i < 4; i++) detail(sign ? white : '#15151a', () => inUpper(() => ctx.rect(-bw * 0.94, shY + u * (0.035 + i * 0.07), bw * 1.88, u * 0.028)));
  if (d.outfit === 'hawaii' || d.outfit === 'floral' || d.outfit === 'clown') for (let i = 0; i < 6; i++) detail(sign ? white : i % 2 ? L.b : PAPER, () => inUpper(() => ctx.arc((sr(p.id, i) - 0.5) * bw * 1.5, shY + u * 0.05 + sr(p.id, i + 9) * u * 0.2, u * 0.017, 0, TAU)));
  if (d.outfit === 'apron') detail(white, () => inUpper(() => box(-bw * 0.72, shY + u * 0.07, bw * 1.44, u * 0.27, u * 0.02)));
  if (d.outfit === 'flannel' && !sign) for (let i = 1; i < 4; i++) ink('rgba(0,0,0,.3)', u * 0.012, () => inUpper(() => { ctx.moveTo(-bw, shY + i * u * 0.075); ctx.lineTo(bw, shY + i * u * 0.075); ctx.moveTo(-bw + i * bw * 0.5, shY); ctx.lineTo(-bw + i * bw * 0.5, hipY); }));
  if (d.outfit === 'riot' || d.outfit === 'khaki') parts.push({ t: 'text', draw: () => inUpper(() => { ctx.fillStyle = white; ctx.font = `bold ${Math.round(u * 0.05)}px sans-serif`; ctx.textAlign = 'center'; ctx.fillText('ZOO', 0, shY + u * 0.12); }) });
  if (d.sash) ink(sign ? white : '#d62828', u * 0.035, () => inUpper(() => { ctx.moveTo(-bw * 0.9, shY + u * 0.03); ctx.lineTo(bw * 0.9, hipY - u * 0.01); }));
  arm(1, hrr);
  // head, hair, hats. The sign figure's head floats above the shoulders, like the one on the door.
  const hY = headY - (sign ? hr * 0.24 : 0), hR = hr * (sign ? 1.08 : 1.03), ht = hY - hr * 0.55;
  if (d.outfit === 'hazmat') { fill(C(top), () => inHead(() => box(-hr * 1.35, hY - hr * 1.4, hr * 2.7, hr * 2.8, hr * 0.8))); detail(sign ? white : '#9fd8e8', () => inHead(() => box(-hr * 0.95, hY - hr * 0.7, hr * 1.9, hr * 1.2, hr * 0.3))); }
  else {
    fill(C(skin), () => inHead(() => ctx.arc(0, hY, hR, 0, TAU)));
    if (!sign && d.outfit !== 'banana' && (L.style !== 3 || d.hat)) fill(hair, () => inHead(() => { ctx.arc(0, hY - hr * 0.15, hR * 1.02, Math.PI * 1.06, Math.PI * 1.94); ctx.closePath(); }));
    if (d.hat === 'bun') fill(C(hair), () => inHead(() => ctx.arc(0, hY - hr * 1.15, hr * 0.44, 0, TAU)));
    const hat = (w, hh, brim, col) => { fill(C(col), () => inHead(() => box(-hr * w, ht - hr * hh, hr * w * 2, hr * hh + hr * 0.1, hr * 0.25))); fill(C(col), () => inHead(() => box(-hr * brim, ht - hr * 0.14, hr * brim * 2, hr * 0.3, hr * 0.14))); };
    if (d.hat === 'bucket') hat(0.85, 0.7, 1.3, '#f2efe4');
    if (d.hat === 'safari') hat(0.8, 0.65, 1.6, '#cdb97c');
    if (d.hat === 'top') hat(0.7, 1.5, 1.25, '#15151a');
    if (d.hat === 'paper') hat(0.8, 0.6, 0.85, '#ffffff');
    if (d.hat === 'helmet') fill(C('#1b1e26'), () => inHead(() => { ctx.arc(0, hY - hr * 0.1, hr * 1.18, Math.PI, 0); ctx.closePath(); }));
    if (d.hat === 'beret') fill(C('#15151a'), () => inHead(() => ctx.ellipse(hr * 0.2, ht - hr * 0.2, hr * 1.08, hr * 0.44, -0.2, 0, TAU)));
    if (d.hat === 'beanie') { fill(C(L.b), () => inHead(() => { ctx.arc(0, hY - hr * 0.3, hR * 1.02, Math.PI, 0); ctx.closePath(); })); fill(C(L.a), () => inHead(() => ctx.arc(0, hY - hr * 1.38, hr * 0.22, 0, TAU))); }
    if (d.hat === 'band') detail(sign ? white : L.b, () => inHead(() => ctx.rect(-hR, hY - hr * 0.62, hR * 2, hr * 0.26)));
    if (d.hat === 'wig') for (let i = 0; i < 5; i++) fill(C(['#ff595e', '#ffca3a', '#8ac926', '#1982c4', '#f15bb5'][i]), () => inHead(() => ctx.arc(Math.cos(Math.PI + i / 4 * Math.PI) * hr * 1.05, hY - hr * 0.2 + Math.sin(Math.PI + i / 4 * Math.PI) * hr * 0.95, hr * 0.5, 0, TAU)));
    if (d.hat === 'veil') detail('rgba(255,255,255,.62)', () => inHead(() => { ctx.moveTo(-hr, hY - hr * 0.8); ctx.lineTo(hr, hY - hr * 0.8); ctx.lineTo(hr * 1.9, shY + u * 0.2); ctx.lineTo(-hr * 1.9, shY + u * 0.2); ctx.closePath(); }));
    if (!sign && !S.gold) {    // paper puppets get googly eyes and a marker mouth; sign people stay faceless
      const ex = hr * 0.4, ey = hY - hr * 0.08, jig = S.mv + S.pk * 2 + S.hk * 4;
      const px = Math.sin(T * 7 + p.id) * hr * 0.07 * jig + S.dir * hr * 0.05, py = hr * 0.08 + Math.cos(T * 9 + p.id * 2) * hr * 0.05 * jig;
      for (const sx of [-ex, ex]) { detail('#ffffff', () => inHead(() => ctx.arc(sx, ey, hr * 0.29, 0, TAU))); ink(INK, Math.max(1, u * 0.006), () => inHead(() => ctx.arc(sx, ey, hr * 0.29, 0, TAU))); detail(INK, () => inHead(() => ctx.arc(sx + clamp(px, -hr * 0.13, hr * 0.13), ey + clamp(py, -hr * 0.13, hr * 0.13), hr * 0.14, 0, TAU))); }
      const yap = Math.abs(Math.sin(T * 13 + p.id));
      if (S.shock) detail('#5a1a1a', () => inHead(() => ctx.ellipse(0, hY + hr * 0.52, hr * (0.2 + yap * 0.06), hr * (0.16 + (S.panic || p.sayT > 0 ? yap * 0.16 : 0.08)), 0, 0, TAU)));
      else ink(INK, Math.max(1.2, u * 0.01), () => inHead(() => ctx.arc(0, hY + hr * 0.3, hr * 0.32, 0.15 * Math.PI, 0.85 * Math.PI)));
      if (d.outfit === 'clown') detail('#e63946', () => inHead(() => ctx.arc(0, hY + hr * 0.16, hr * 0.2, 0, TAU)));
      if (d.beard) detail(hair, () => inHead(() => { ctx.arc(0, hY + hr * 0.3, hR * 0.98, 0.08 * Math.PI, 0.92 * Math.PI); ctx.lineTo(0, hY + hr * 1.5); ctx.closePath(); }));
    }
  }
  // in front
  if (d.prop === 'camera') { const cy = p.state === 'pose' ? hY : shY + u * 0.11; fill(C('#2b2b33'), () => inUpper(() => box(-u * 0.055, cy - u * 0.033, u * 0.11, u * 0.07, u * 0.012))); detail(sign ? white : '#9fd8e8', () => inUpper(() => ctx.arc(0, cy, u * 0.022, 0, TAU))); }
  if (d.prop === 'phone') detail(sign ? white : '#15151a', () => inUpper(() => box(hl[0] - u * 0.017, hl[1] - u * 0.045, u * 0.034, u * 0.066, u * 0.006)));
  if (d.prop === 'selfie' && !S.panic) { line(C('#bbbbbb'), u * 0.014, () => inUpper(() => { ctx.moveTo(hrr[0], hrr[1]); ctx.lineTo(hrr[0] + u * 0.1, hrr[1] - u * 0.22); })); fill(C('#15151a'), () => inUpper(() => box(hrr[0] + u * 0.07, hrr[1] - u * 0.31, u * 0.065, u * 0.1, u * 0.01))); }
  if (d.prop === 'dumbbell') { line(C('#888888'), u * 0.022, () => inUpper(() => { ctx.moveTo(hrr[0] - u * 0.06, hrr[1]); ctx.lineTo(hrr[0] + u * 0.06, hrr[1]); })); for (const s of [-1, 1]) fill(C('#333333'), () => inUpper(() => ctx.arc(hrr[0] + s * u * 0.065, hrr[1], u * 0.034, 0, TAU))); }
  if (d.prop === 'bouquet' && !S.panic) for (let i = 0; i < 5; i++) detail(sign ? white : ['#ff8fab', '#ffffff', '#ffc2d1'][i % 3], () => inUpper(() => ctx.arc(hrr[0] + (sr(p.id, i) - 0.5) * u * 0.08, hrr[1] - u * 0.03 - sr(p.id, i + 5) * u * 0.05, u * 0.024, 0, TAU)));
  if (d.prop === 'cart') {
    fill(C('#e63946'), () => inUpper(() => box(-bw * 3, hipY - u * 0.05, bw * 6, u * 0.3, u * 0.02)));
    for (const s of [-1, 1]) fill(C('#333333'), () => ctx.arc(s * bw * 2.2 + S.sway, -u * 0.07, u * 0.07, 0, TAU));
    parts.push({ t: 'text', draw: () => inUpper(() => { ctx.fillStyle = white; ctx.font = `bold ${Math.round(u * 0.07)}px sans-serif`; ctx.textAlign = 'center'; ctx.fillText('HOT DOGS', 0, hipY + u * 0.13); }) });
  }
  if (d.prop === 'shield' && p.shield > 0) { detail('rgba(190,225,238,.45)', () => inUpper(() => box(-bw * 1.7, shY - u * 0.05, bw * 3.4, u * 0.62, u * 0.03))); ink(sign ? white : INK, Math.max(1.5, u * 0.012), () => inUpper(() => box(-bw * 1.7, shY - u * 0.05, bw * 3.4, u * 0.62, u * 0.03))); }
  if (d.shieldKind === 'box' && p.shield > 0) ink(sign ? SLATE : 'rgba(255,255,255,.7)', Math.max(1.5, u * 0.012), () => ctx.rect(-bw * 2.2, -u * 1.04, bw * 4.4, u * 1.04), [u * 0.03, u * 0.03]);
  if (!sign) for (const s of [-1, 1]) { detail('#b8862b', () => inUpper(() => ctx.arc(s * bw * 0.95, shY + u * 0.03, u * 0.012, 0, TAU))); detail('#b8862b', () => ctx.arc(s * bw * 0.5 + S.sway * 0.6, hipY, u * 0.012, 0, TAU)); }   // brass fasteners
  return parts;
}

function paintFlat(pt) {
  if (pt.t === 'text') { pt.draw(); return; }
  ctx.beginPath(); pt.path();
  if (pt.t === 'fill' || pt.t === 'detail') { ctx.fillStyle = pt.col; ctx.fill(); return; }
  ctx.strokeStyle = pt.col; ctx.lineWidth = pt.w; if (pt.dash) ctx.setLineDash(pt.dash); ctx.stroke(); if (pt.dash) ctx.setLineDash([]);
}
function paintParts(parts, st, S, p) {
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const edge = (pt, col, grow) => {     // the same shape, a little bigger: the white keyline or the torn paper border
    ctx.beginPath(); pt.path(); ctx.fillStyle = col; ctx.strokeStyle = col;
    if (pt.t === 'fill') { ctx.lineWidth = grow * 2; ctx.fill(); ctx.stroke(); } else { ctx.lineWidth = pt.w + grow * 2; ctx.stroke(); }
  };
  if (st === 'sign') {
    const ko = Math.max(1.5, S.u * 0.011);
    for (const pt of parts) if (pt.t === 'fill' || pt.t === 'line') edge(pt, '#ffffff', ko);      // one white outline around the whole figure
    for (const pt of parts) paintFlat(pt);
    return;
  }
  const sh = Math.max(2, S.u * 0.016), bd = Math.max(1.5, S.u * 0.011);
  let i = 0;
  for (const pt of parts) {
    if (pt.t !== 'fill' && pt.t !== 'line') { paintFlat(pt); continue; }
    ctx.save(); ctx.translate((sr(S.frame + p.id, i) - 0.5) * 1.8, (sr(S.frame + p.id, i + 40) - 0.5) * 1.8); i++;      // each piece sits slightly differently every frame
    ctx.save(); ctx.translate(sh * 0.8, sh * 1.2); edge(pt, 'rgba(20,12,4,.22)', bd); ctx.restore();                   // the shadow it casts on the pieces below
    edge(pt, PAPER, bd); paintFlat(pt);
    ctx.restore();
  }
}
// Everything you did to them. Always in full colour, whatever the look.
function styledFx(p, S, st) {
  const { u, f, bw, hipY, shY, headY, hr } = S;
  ctx.save(); ctx.translate(S.sway, hipY); ctx.rotate(S.lean); ctx.translate(0, -hipY + S.breath);
  for (const s of p.splats) {
    const x = s.u * bw * 2.4, y = -s.v * u, r = s.r * u;
    if (st === 'paper') { ctx.globalAlpha *= 0.3; blob(x, y, r * 1.22, s.col, s.seed + 1); ctx.globalAlpha /= 0.3; }       // ink bleeding into the paper
    blob(x, y, r, s.col, s.seed);
  }
  if (f.glitter) for (let i = 0; i < 7; i++) { const tw = Math.sin(S.T * 7 + i * 2.1 + p.id); if (tw > 0.2) star((sr(p.id, i + 20) - 0.5) * bw * 3, -sr(p.id, i + 30) * u, u * 0.03 * tw, GLITTER[i % GLITTER.length]); }
  if (f.burn > 0) for (let i = 0; i < 5; i++) { const x = (i - 2) * bw * 0.6, fh = u * (0.14 + 0.1 * Math.sin(S.T * 17 + i * 1.7)); ctx.fillStyle = FIRE[i % 4]; ctx.beginPath(); ctx.moveTo(x - u * 0.045, shY + u * 0.1); ctx.quadraticCurveTo(x, shY - fh * 2.4, x + u * 0.045, shY + u * 0.1); ctx.fill(); }
  if (f.sick > 0) { ctx.strokeStyle = '#b6f04a'; ctx.lineWidth = u * 0.012; for (let i = -1; i <= 1; i++) { ctx.beginPath(); for (let k = 0; k <= 6; k++) ctx[k ? 'lineTo' : 'moveTo'](i * hr * 1.1 + Math.sin(S.T * 5 + k + i) * hr * 0.25, headY - hr * 1.5 - k * hr * 0.22); ctx.stroke(); } }
  if (S.frozen) { ctx.fillStyle = 'rgba(159,227,255,.5)'; ctx.strokeStyle = '#e8fbff'; ctx.lineWidth = Math.max(2, u * 0.02); rr(-bw * 2, -u * 1.06, bw * 4, u * 1.08, u * 0.05); ctx.fill(); ctx.stroke(); ctx.fillStyle = 'rgba(255,255,255,.6)'; ctx.fillRect(-bw * 1.5, -u * 0.95, bw * 0.4, u * 0.5); }
  if (S.gold) { ctx.fillStyle = 'rgba(255,255,255,.4)'; ctx.fillRect(-bw * 0.6, shY, bw * 0.35, u * 0.25); }
  ctx.restore();
}
function drawStyled(p, st) {
  const S = poseOf(p, st === 'paper' ? 10 : 0), b = S.b, u = S.u, sign = st === 'sign';
  if (b.x < -b.w * 3 || b.x > W + b.w * 3) return;
  ctx.save(); ctx.translate(b.x, b.y); ctx.globalAlpha = p.alpha * S.far;
  ctx.fillStyle = 'rgba(0,0,0,.22)'; ctx.beginPath(); ctx.ellipse(0, 0, S.bw * 2, u * 0.028, 0, 0, TAU); ctx.fill();
  if (S.f.stuck > 0) { ctx.fillStyle = '#e0a020'; ctx.beginPath(); ctx.ellipse(0, 0, S.bw * 2.6, u * 0.04, 0, 0, TAU); ctx.fill(); }
  if (!sign) ctx.rotate((sr(S.frame + p.id, 99) - 0.5) * 0.035);          // a hand moved it, so it is never quite straight
  ctx.scale(2 - S.squash, S.squash); ctx.translate(0, -S.bob);
  if (sign && S.d.threat && p.state !== 'flee') {                       // enforcement wears the prohibition ring
    ctx.lineWidth = u * 0.055; ctx.strokeStyle = '#ffffff'; ctx.beginPath(); ctx.arc(0, -u * 0.52, u * 0.6, 0, TAU); ctx.stroke();
    ctx.lineWidth = u * 0.04; ctx.strokeStyle = '#d62828'; ctx.beginPath(); ctx.arc(0, -u * 0.52, u * 0.6, 0, TAU); ctx.stroke();
  }
  paintParts(buildParts(p, S, st), st, S, p);
  styledFx(p, S, st);
  if (sign) {
    const top = S.headY - S.hr * 2.4;
    if (S.ht >= 0 && S.ht < 0.9 && !S.still) {                          // hazard triangle pops when they are hit
      const k = Math.min(1, S.ht * 8), r = u * 0.085 * k;
      ctx.lineJoin = 'round'; ctx.lineWidth = u * 0.016; ctx.fillStyle = '#ffd23f'; ctx.strokeStyle = SLATE;
      ctx.beginPath(); ctx.moveTo(0, top - r * 1.6); ctx.lineTo(r, top); ctx.lineTo(-r, top); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = SLATE; ctx.font = `bold ${Math.round(r * 1.2)}px sans-serif`; ctx.textAlign = 'center'; ctx.fillText('!', 0, top - r * 0.22);
    } else if (p.state === 'flee') {                                    // then they follow the exit sign
      const w = u * 0.2, h = u * 0.085, d = p.dir;
      ctx.fillStyle = '#ffffff'; rr(-w / 2 - 2, top - h - 2, w + 4, h + 4, h * 0.25); ctx.fill(); ctx.fillStyle = '#1e8a4c'; rr(-w / 2, top - h, w, h, h * 0.2); ctx.fill();
      ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.moveTo(d * w * 0.38, top - h / 2); ctx.lineTo(d * w * 0.12, top - h * 0.85); ctx.lineTo(d * w * 0.12, top - h * 0.62); ctx.lineTo(-d * w * 0.32, top - h * 0.62); ctx.lineTo(-d * w * 0.32, top - h * 0.38); ctx.lineTo(d * w * 0.12, top - h * 0.38); ctx.lineTo(d * w * 0.12, top - h * 0.15); ctx.closePath(); ctx.fill();
    }
  }
  ctx.restore();
}
