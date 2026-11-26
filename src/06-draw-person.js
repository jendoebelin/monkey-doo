// ===== 06 draw-person: every human is drawn from parts, so no two look alike =====
const INK = '#22140a';
const sr = (seed, i) => { const x = Math.sin(seed * 12.9898 + i * 78.233) * 43758.5453; return x - Math.floor(x); };
function rr(x, y, w, h, r) {
  r = Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2);
  ctx.beginPath(); ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y); ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r); ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h); ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r); ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y); ctx.closePath();
}
function limb(x1, y1, x2, y2, w, col) {
  const keep = ctx.lineWidth, edge = Math.max(2, Math.min(5, w * 0.16));
  ctx.lineCap = 'round'; ctx.strokeStyle = INK; ctx.lineWidth = w + edge; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
  ctx.strokeStyle = col; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
  ctx.lineWidth = keep;
}
// A bendy two-part limb: a curve from joint to tip that bows through (kx, ky), so knees and elbows read without hard corners.
function limb2(x1, y1, kx, ky, x2, y2, w, col) {
  const keep = ctx.lineWidth, edge = Math.max(2, Math.min(5, w * 0.16)), cx = kx * 2 - (x1 + x2) / 2, cy = ky * 2 - (y1 + y2) / 2;
  ctx.lineCap = 'round';
  for (const [c, lw] of [[INK, w + edge], [col, w]]) { ctx.strokeStyle = c; ctx.lineWidth = lw; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.quadraticCurveTo(cx, cy, x2, y2); ctx.stroke(); }
  ctx.lineWidth = keep;
}
// How each kind of person carries themselves. Fractions of body height: step length, foot lift, bounce, arm swing, hip sway.
const GAITS = {
  walk:    { stride: 0.07,  lift: 0.035, bob: 0.012, arm: 0.05,  sway: 0.006 },
  jogger:  { stride: 0.1,   lift: 0.085, bob: 0.03,  arm: 0,     sway: 0.004 },
  granny:  { stride: 0.03,  lift: 0.01,  bob: 0.004, arm: 0.015, sway: 0.012 },
  gym:     { stride: 0.06,  lift: 0.03,  bob: 0.01,  arm: 0.03,  sway: 0.022 },
  clown:   { stride: 0.06,  lift: 0.06,  bob: 0.022, arm: 0.07,  sway: 0.02 },
  influ:   { stride: 0.065, lift: 0.03,  bob: 0.01,  arm: 0.06,  sway: 0.016 },
  mime:    { stride: 0.085, lift: 0.07,  bob: 0.006, arm: 0.03,  sway: 0.004 },
  bride:   { stride: 0.03,  lift: 0.01,  bob: 0.004, arm: 0.01,  sway: 0.008 },
  vendor:  { stride: 0.04,  lift: 0.02,  bob: 0.006, arm: 0,     sway: 0.004 },
  mascot:  { stride: 0.05,  lift: 0.04,  bob: 0.018, arm: 0.06,  sway: 0.02 },
  keeper:  { stride: 0,     lift: 0.05,  bob: 0.014, arm: 0.03,  sway: 0.02 },
  riot:    { stride: 0,     lift: 0.035, bob: 0.01,  arm: 0.02,  sway: 0.026 },
  hazmat:  { stride: 0,     lift: 0.055, bob: 0.016, arm: 0.03,  sway: 0.02 },
};
function disc(x, y, r, fill, stroke) { ctx.beginPath(); ctx.arc(x, y, Math.max(0.1, r), 0, TAU); if (fill) { ctx.fillStyle = fill; ctx.fill(); } if (stroke) { ctx.strokeStyle = stroke; ctx.stroke(); } }
function blob(x, y, r, col, seed) {
  const n = 9, px = [], py = [];
  for (let i = 0; i < n; i++) { const a = i / n * TAU, rad = r * (0.72 + 0.5 * sr(seed, i)); px.push(x + Math.cos(a) * rad); py.push(y + Math.sin(a) * rad * 0.9); }
  ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo((px[n - 1] + px[0]) / 2, (py[n - 1] + py[0]) / 2);
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; ctx.quadraticCurveTo(px[i], py[i], (px[i] + px[j]) / 2, (py[i] + py[j]) / 2); }   // rounded, not polygonal
  ctx.closePath(); ctx.fill();
  ctx.fillRect(x - r * 0.18 + (sr(seed, 11) - 0.5) * r, y, r * 0.2, r * (0.9 + sr(seed, 12)));   // the drip
  ctx.fillStyle = 'rgba(255,255,255,.22)'; ctx.beginPath(); ctx.arc(x - r * 0.25, y - r * 0.3, r * 0.18, 0, TAU); ctx.fill();
}
const OUTFIT = {
  hawaii: (L) => [L.a, '#e9dcc0'], sport: (L) => [L.a, '#22252e'], suit: () => ['#2b2f3a', '#2b2f3a'], crop: () => ['#ff7ab8', '#dfe7f5'],
  cardigan: () => ['#c9a0dc', '#f0e6d2'], apron: (L) => [L.a, '#3b3b3b'], stripe: () => ['#f4f4f4', '#15151a'], floral: () => ['#b08ad6', '#b08ad6'],
  tank: (L) => [L.a, '#22252e'], clown: () => ['#ffd23f', '#1982c4'], flannel: () => ['#b23a2e', '#2d3a5a'], gown: () => ['#ffffff', '#ffffff'],
  banana: () => ['#ffd93b', '#3b3b3b'], khaki: () => ['#b8a26a', '#8a7748'], riot: () => ['#2a2f3a', '#1b1e26'], hazmat: () => ['#f2d21b', '#f2d21b'],
};

function drawPerson(p) {
  const b = personBox(p);
  if (b.x < -b.w * 3 || b.x > W + b.w * 3) return;
  const u = b.h, d = p.def, L = p.look, f = p.fx, gold = f.gold > 0, frozen = f.frozen > 0;
  const far = clamp((13 - p.z) / 2, 0, 1);
  const lw = Math.max(1.2, u * 0.011);
  let [top, bottom] = (OUTFIT[d.outfit] || OUTFIT.sport)(L);
  if (!OUTFIT[d.outfit] || d.outfit === 'hawaii' || d.outfit === 'sport' || d.outfit === 'tank') bottom = d.outfit === 'hawaii' ? bottom : L.pants;
  let skin = f.sick > 0 ? '#a9c77a' : d.outfit === 'stripe' ? '#f7f7f7' : d.outfit === 'clown' ? '#fbeee6' : L.skin;
  let hair = L.hair;
  if (gold) { top = '#f2c200'; bottom = '#d9a900'; skin = '#ffe066'; hair = '#c99a00'; }
  // Pose: a few eased numbers drive the whole rig, so states blend into each other instead of snapping.
  const still = frozen || gold, run = !still && (p.state === 'flee' || f.burn > 0);
  const pk = still ? 0 : (p.pk || 0);                       // 0 calm .. 1 panicking
  const mv = still ? 0 : (p.mv === undefined ? 1 : p.mv);   // 0 standing .. 1 moving
  const ph = p.phase, sn = Math.sin(ph), cs = Math.cos(ph), gait = GAITS[d.id] || GAITS.walk;
  const front = p.state === 'hunt' || (p.state === 'stagger' && p.prev === 'hunt');   // walking at the camera, not across it
  const dir = front ? 0 : p.dir;
  const ht = G.t - (p.hitAt === undefined ? -9 : p.hitAt), hk = !still && ht >= 0 && ht < 1 ? Math.exp(-5 * ht) : 0;   // recoil spring after a hit
  const breath = still ? 0 : Math.sin(G.t * 2 + p.id) * u * 0.004;
  const bob = mv * Math.abs(cs) * u * gait.bob * (run ? 1.8 : 1) + (f.burn > 0 && !still ? Math.abs(sn) * u * 0.03 : 0);
  const sway = still ? 0 : mv * sn * u * gait.sway + (f.trip > 0 ? Math.sin(G.t * 6) * u * 0.035 : 0) + (f.stuck > 0 ? Math.sin(G.t * 9) * u * 0.012 : 0);
  const lean = still ? 0 : dir * mv * (run ? 0.13 : 0.035) - hk * 0.3 * Math.cos(ht * 15) * (p.hitSide || 1) + (f.sick > 0 ? Math.sin(G.t * 2.2 + p.id) * 0.05 : 0);
  const squash = still ? 1 : 1 + hk * 0.12 * Math.sin(ht * 22) + (f.stuck > 0 ? Math.sin(G.t * 9) * 0.035 : 0);
  const headTilt = still ? 0 : -lean * 0.6 + sn * 0.035 * mv + (f.trip > 0 ? Math.sin(G.t * 6) * 0.2 : 0) + pk * Math.sin(ph * 2) * 0.06;
  const lookX = still || front ? 0 : dir * mv * (1 - pk) * u * 0.092 * 0.2;
  const bw = u * 0.105 * p.wide;                       // half torso width
  const hipY = -u * 0.46, shY = -u * 0.76, headY = -u * 0.885, hr = u * 0.092;

  ctx.save(); ctx.translate(b.x, b.y); ctx.globalAlpha = p.alpha * far; ctx.lineWidth = lw; ctx.lineJoin = 'round';
  ctx.fillStyle = 'rgba(0,0,0,.28)'; ctx.beginPath(); ctx.ellipse(0, 0, bw * 2, u * 0.03, 0, 0, TAU); ctx.fill();
  if (f.stuck > 0) { ctx.fillStyle = '#e0a020'; ctx.beginPath(); ctx.ellipse(0, 0, bw * 2.6, u * 0.04, 0, 0, TAU); ctx.fill(); }
  ctx.scale(2 - squash, squash); ctx.translate(0, -bob);

  // --- props behind the body (drawn later, once the torso transform is set) ---
  const backProps = () => {
  if (d.prop === 'net') { const up = p.state === 'hunt' ? Math.sin(G.t * 5 + p.phase) * 0.15 : 0.5; ctx.save(); ctx.translate(bw * 1.5, shY + u * 0.1); ctx.rotate(0.35 + up); limb(0, u * 0.25, 0, -u * 0.5, u * 0.018, '#8a5a2b'); ctx.strokeStyle = INK; ctx.lineWidth = lw * 1.5; ctx.fillStyle = 'rgba(255,255,255,.28)'; ctx.beginPath(); ctx.ellipse(0, -u * 0.62, u * 0.13, u * 0.15, 0, 0, TAU); ctx.fill(); ctx.stroke(); ctx.restore(); ctx.lineWidth = lw; }
  if (d.prop === 'umbrella') { const open = p.shield > 0; ctx.save(); ctx.translate(-bw * 1.3, shY); limb(0, u * 0.12, 0, -u * (open ? 0.42 : 0.2), u * 0.012, '#555'); ctx.fillStyle = open ? '#e84393' : '#8c2f5c'; ctx.strokeStyle = INK; ctx.beginPath(); if (open) { ctx.arc(bw * 1.2, -u * 0.4, u * 0.3, Math.PI, 0); } else { ctx.moveTo(-u * 0.03, -u * 0.2); ctx.lineTo(u * 0.03, -u * 0.2); ctx.lineTo(0, -u * 0.42); } ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore(); }
  };

  // --- legs: rubber-hose limbs with a knee, feet that lift and plant ---
  const skirt = d.outfit === 'gown' || d.outfit === 'floral', suitAll = d.outfit === 'hazmat' || d.outfit === 'banana';
  const legW = u * 0.06 * Math.sqrt(p.wide);
  const stride = u * (gait.stride || 0.06) * mv * (run ? 1.5 : 1), lift = u * gait.lift * mv * (run ? 1.9 : 1);
  const legCol = suitAll ? (d.outfit === 'banana' ? '#3b3b3b' : top) : d.outfit === 'sport' || d.outfit === 'tank' || d.outfit === 'crop' ? skin : bottom;
  const shoeCol = gold ? '#c99a00' : d.outfit === 'clown' ? '#e63946' : d.outfit === 'sport' ? '#ffffff' : suitAll ? legCol : '#2a1c12';
  const leg = (side, s, c) => {
    const hx = side * bw * 0.5 + sway * 0.6, ground = -u * 0.015;
    let fx = side * bw * 0.42 + dir * s * stride, fy = ground - Math.max(0, c) * lift;
    if (front) { fx = side * bw * 0.55; fy = ground - Math.max(0, s) * lift * 1.2; }
    if (f.stuck > 0) { fx = side * bw * 0.6; fy = ground; }
    const up = ground - fy;                                   // how far this foot is off the floor
    const kx = (hx + fx) / 2 + (front ? side * (u * 0.012 + up * 0.9) : dir * (u * 0.03 + up * 1.6)), ky = (hipY + fy) / 2 - up * 0.5;
    limb2(hx, hipY, kx, ky, fx, fy, legW, legCol);
    const big = d.outfit === 'clown' ? 1.6 : 1;
    ctx.fillStyle = shoeCol; ctx.strokeStyle = INK; ctx.lineWidth = lw; ctx.beginPath();
    ctx.ellipse(fx + (front ? 0 : dir * legW * 0.4 * big), fy + legW * 0.12, legW * 0.95 * big, legW * 0.55 * big, 0, 0, TAU); ctx.fill(); ctx.stroke();
  };
  leg(-1, sn, cs); leg(1, -sn, -cs);
  ctx.save(); ctx.translate(sway * 0.6, 0);
  if (skirt) { ctx.fillStyle = top; ctx.strokeStyle = INK; ctx.beginPath(); ctx.moveTo(-bw, hipY - u * 0.05); ctx.lineTo(bw, hipY - u * 0.05); ctx.lineTo(bw * (d.outfit === 'gown' ? 2.3 : 1.6), -u * (d.outfit === 'gown' ? 0.03 : 0.2)); ctx.lineTo(-bw * (d.outfit === 'gown' ? 2.3 : 1.6), -u * (d.outfit === 'gown' ? 0.03 : 0.2)); ctx.closePath(); ctx.fill(); ctx.stroke(); }
  else if (legCol === skin) { ctx.fillStyle = bottom; ctx.strokeStyle = INK; rr(-bw, hipY - u * 0.03, bw * 2, u * 0.11, u * 0.02); ctx.fill(); ctx.stroke(); }

  ctx.restore();

  // --- arms and torso: everything above the hips sways, leans and recoils together ---
  ctx.translate(sway, hipY); ctx.rotate(lean); ctx.translate(0, -hipY + breath);
  const armW = u * 0.05 * Math.sqrt(p.wide), armCol = d.outfit === 'tank' || d.outfit === 'crop' || d.outfit === 'hawaii' ? skin : top;
  const panic = pk > 0.5;
  const hand = (side) => {
    let c;   // where this hand rests when calm
    if (p.state === 'pose' && d.prop === 'selfie') c = side > 0 ? [bw + u * 0.14, shY - u * 0.08] : [-bw - u * 0.07, shY - u * 0.03 + Math.sin(G.t * 5) * u * 0.012];
    else if (p.state === 'pose' && d.prop === 'camera') c = [side * bw * 0.5, headY + hr * 0.6];
    else if (d.prop === 'phone' && side < 0) c = [-bw * 0.9, headY + hr * 0.4];
    else if (d.prop === 'cart') c = [side * bw * 1.2, hipY - u * 0.02];
    else if (d.prop === 'dumbbell' && side > 0) c = [bw + u * 0.1, shY - u * 0.08 + Math.sin(G.t * 4 + p.id) * u * 0.06];
    else if (d.prop === 'net' && side > 0) c = [bw * 1.5, shY + u * 0.14];
    else if (d.prop === 'umbrella' && side < 0) c = [-bw * 1.3, shY + u * 0.12];
    else if (d.shieldKind === 'box' && p.shield > 0) c = [side * (bw + u * 0.08) + Math.sin(G.t * 3 + side) * u * 0.02, shY + u * 0.03 + Math.cos(G.t * 2.3 + side * 2) * u * 0.06];   // feeling the invisible wall
    else if (f.sick > 0) c = [side * bw * 0.4, hipY - u * 0.1];                                                    // clutching the stomach
    else if (d.id === 'jogger') c = [side * (bw + u * 0.02), shY + u * 0.15 - side * sn * u * 0.07 * mv];             // pumping elbows
    else if (front) c = [side * (bw + u * 0.035), hipY + u * 0.02 - side * sn * u * 0.035 * mv];
    else c = [side * (bw + u * 0.03) + dir * side * sn * u * gait.arm * mv, hipY + u * 0.02 - Math.abs(sn) * u * 0.02 * mv];
    const w = f.trip > 0 ? [side * (bw + u * 0.13), shY - u * 0.04 + side * Math.sin(G.t * 6) * u * 0.17]         // dancing
      : [side * (bw + u * 0.12 + Math.sin(ph * 1.7 + side) * u * 0.045), shY - u * 0.2 + Math.cos(ph * 2.1 + side * 1.3) * u * 0.07];   // flailing
    return [lerp(c[0], w[0], pk), lerp(c[1], w[1], pk)];
  };
  const hl = hand(-1), hrr = hand(1);
  const arm = (side, h) => { const sx = side * bw, sy = shY + u * 0.02; limb2(sx, sy, (sx + h[0]) / 2 + side * u * 0.07, (sy + h[1]) / 2 + u * 0.055, h[0], h[1], armW, armCol); };
  backProps();
  arm(-1, hl);
  ctx.strokeStyle = INK; ctx.lineWidth = lw; ctx.fillStyle = top;
  if (d.outfit === 'banana') { ctx.beginPath(); ctx.ellipse(0, -u * 0.6, bw * 1.7, u * 0.42, 0, 0, TAU); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#5a3a1c'; ctx.fillRect(-u * 0.015, -u * 1.05, u * 0.03, u * 0.05); }
  else { rr(-bw, shY, bw * 2, hipY - shY + u * 0.02, u * 0.04); ctx.fill(); ctx.stroke(); }
  // outfit details
  if (d.outfit === 'suit') { ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(-bw * 0.4, shY); ctx.lineTo(bw * 0.4, shY); ctx.lineTo(0, shY + u * 0.14); ctx.closePath(); ctx.fill(); ctx.fillStyle = L.a; ctx.fillRect(-u * 0.012, shY + u * 0.02, u * 0.024, u * 0.14); }
  if (d.outfit === 'hawaii' || d.outfit === 'floral' || d.outfit === 'clown') { for (let i = 0; i < 6; i++) disc((sr(p.id, i) - 0.5) * bw * 1.6, shY + u * 0.04 + sr(p.id, i + 9) * u * 0.22, u * 0.016, i % 2 ? L.b : '#fff'); }
  if (d.outfit === 'stripe') { ctx.fillStyle = '#15151a'; for (let i = 0; i < 4; i++) ctx.fillRect(-bw + lw, shY + u * (0.03 + i * 0.07), bw * 2 - lw * 2, u * 0.03); }
  if (d.outfit === 'flannel') { ctx.strokeStyle = 'rgba(0,0,0,.35)'; ctx.lineWidth = u * 0.012; for (let i = 1; i < 4; i++) { ctx.beginPath(); ctx.moveTo(-bw, shY + i * u * 0.075); ctx.lineTo(bw, shY + i * u * 0.075); ctx.moveTo(-bw + i * bw * 0.5, shY); ctx.lineTo(-bw + i * bw * 0.5, hipY); ctx.stroke(); } ctx.lineWidth = lw; }
  if (d.outfit === 'apron') { ctx.fillStyle = '#fff'; rr(-bw * 0.75, shY + u * 0.06, bw * 1.5, u * 0.3, u * 0.02); ctx.fill(); }
  if (d.outfit === 'khaki') { ctx.fillStyle = '#8a7748'; ctx.fillRect(-bw * 0.7, shY + u * 0.07, bw * 0.5, u * 0.05); ctx.fillRect(bw * 0.2, shY + u * 0.07, bw * 0.5, u * 0.05); }
  if (d.outfit === 'riot') { ctx.fillStyle = '#fff'; ctx.font = `bold ${Math.round(u * 0.05)}px sans-serif`; ctx.textAlign = 'center'; ctx.fillText('ZOO', 0, shY + u * 0.12); }
  if (d.sash) { ctx.strokeStyle = '#d62828'; ctx.lineWidth = u * 0.035; ctx.beginPath(); ctx.moveTo(-bw, shY + u * 0.02); ctx.lineTo(bw, hipY); ctx.stroke(); ctx.lineWidth = lw; }
  arm(1, hrr);
  disc(hl[0], hl[1], armW * 0.6, skin, INK); disc(hrr[0], hrr[1], armW * 0.6, skin, INK);

  // --- head: counter-tilts against the body, droops when sick, bobs when dancing ---
  ctx.save(); ctx.translate(0, headY + hr); ctx.rotate(headTilt); ctx.translate(0, -headY - hr + (f.sick > 0 && !still ? u * 0.012 : 0));
  ctx.lineWidth = lw;
  if (d.outfit === 'hazmat') { ctx.fillStyle = top; ctx.strokeStyle = INK; rr(-hr * 1.35, headY - hr * 1.4, hr * 2.7, hr * 2.8, hr * 0.8); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#9fd8e8'; rr(-hr * 0.95, headY - hr * 0.7, hr * 1.9, hr * 1.2, hr * 0.3); ctx.fill(); ctx.stroke(); }
  else {
    if (d.hat === 'bob' || d.hat === 'bun' || L.style === 1) { disc(0, headY - hr * 0.1, hr * 1.22, hair, INK); }
    disc(0, headY, hr, skin, INK);
    if (d.outfit !== 'banana') {
      ctx.fillStyle = hair; ctx.beginPath();
      if (d.hat === 'bob') { ctx.arc(0, headY - hr * 0.2, hr * 1.25, Math.PI * 1.05, Math.PI * 1.95); ctx.lineTo(hr * 1.3, headY + hr * 0.5); ctx.lineTo(hr * 0.75, headY - hr * 0.2); ctx.lineTo(-hr * 0.2, headY - hr * 0.75); ctx.lineTo(-hr * 1.3, headY + hr * 0.2); }
      else if (L.style === 2 && !d.hat) { ctx.arc(0, headY - hr * 0.3, hr * 0.5, 0, TAU); }
      else ctx.arc(0, headY - hr * 0.15, hr * 1.02, Math.PI * 1.08, Math.PI * 1.92);
      ctx.closePath(); if (L.style !== 3 || d.hat) { ctx.fill(); }
      if (d.hat === 'bun') disc(0, headY - hr * 1.15, hr * 0.42, hair, INK);
    }
    // face
    const shock = p.pooed > 0 || panic || p.state === 'stagger', ey = headY - hr * 0.08, ex = hr * 0.38;
    if (!gold) {
      ctx.save(); ctx.translate(lookX, 0);                    // the face drifts toward where they are heading
      const blink = !frozen && ((G.t * 0.31 + p.id * 0.173) % 1) < 0.035, talk = p.sayT > 0 && !frozen;
      if (f.trip > 0) { for (const sx of [-ex, ex]) { for (let i = 3; i > 0; i--) disc(sx, ey, hr * 0.1 * i, ['#ff4fa3', '#ffd23f', '#7df9ff'][(i + Math.floor(G.t * 8)) % 3]); } }
      else if (shock) { disc(-ex, ey, hr * 0.25, '#fff', INK); disc(ex, ey, hr * 0.25, '#fff', INK); disc(-ex, ey, hr * 0.08, INK); disc(ex, ey, hr * 0.08, INK); }
      else if (blink) { ctx.strokeStyle = INK; ctx.beginPath(); ctx.moveTo(-ex - hr * 0.12, ey); ctx.lineTo(-ex + hr * 0.12, ey); ctx.moveTo(ex - hr * 0.12, ey); ctx.lineTo(ex + hr * 0.12, ey); ctx.stroke(); }
      else { disc(-ex, ey, hr * 0.1, INK); disc(ex, ey, hr * 0.1, INK); }
      ctx.strokeStyle = INK; ctx.fillStyle = '#5a1a1a'; ctx.beginPath();
      const yap = Math.abs(Math.sin(G.t * 13 + p.id));
      if (shock) { ctx.ellipse(0, headY + hr * 0.48, hr * (0.22 + (talk || panic ? yap * 0.07 : 0.04)), hr * (0.2 + (talk || panic ? yap * 0.16 : 0.12)), 0, 0, TAU); ctx.fill(); }
      else if (talk) { ctx.ellipse(0, headY + hr * 0.4, hr * 0.2, hr * (0.05 + yap * 0.16), 0, 0, TAU); ctx.fill(); }
      else { ctx.arc(0, headY + hr * 0.3, hr * 0.3, 0.15 * Math.PI, 0.85 * Math.PI); }
      ctx.stroke();
      if (d.beard) { ctx.fillStyle = hair; ctx.beginPath(); ctx.arc(0, headY + hr * 0.25, hr * 0.98, 0.05 * Math.PI, 0.95 * Math.PI); ctx.lineTo(0, headY + hr * 1.5); ctx.closePath(); ctx.fill(); disc(0, headY + hr * 0.5, hr * 0.16, '#5a1a1a'); }
      if (d.outfit === 'clown') disc(0, headY + hr * 0.12, hr * 0.22, '#e63946', INK);
      if (d.outfit === 'stripe') { disc(-ex, ey + hr * 0.42, hr * 0.1, '#e63946'); disc(ex, ey + hr * 0.42, hr * 0.1, '#e63946'); }
      if (run && pk > 0.6) { for (const sx of [-1, 1]) { const k = (G.t * 2.2 + p.id * 0.37 + (sx > 0 ? 0.5 : 0)) % 1; ctx.globalAlpha *= 1 - k; disc(sx * hr * (1.1 + k * 0.7), headY - hr * 0.5 + k * k * hr * 1.4, hr * 0.11, '#9fe3ff'); ctx.globalAlpha /= 1 - k; } }   // flying sweat
      ctx.restore();
    }
    // hats
    ctx.strokeStyle = INK; ctx.lineWidth = lw; const ht = headY - hr * 0.55;
    const brim = (w, hh, col, bw2) => { ctx.fillStyle = col; rr(-hr * w, ht - hr * hh, hr * w * 2, hr * hh, hr * 0.25); ctx.fill(); ctx.stroke(); rr(-hr * bw2, ht - hr * 0.16, hr * bw2 * 2, hr * 0.26, hr * 0.12); ctx.fill(); ctx.stroke(); };
    if (d.hat === 'bucket') brim(0.85, 0.7, '#f2efe4', 1.3);
    if (d.hat === 'safari') brim(0.8, 0.65, '#cdb97c', 1.55);
    if (d.hat === 'top') brim(0.7, 1.5, '#15151a', 1.25);
    if (d.hat === 'paper') brim(0.8, 0.6, '#fff', 0.85);
    if (d.hat === 'helmet') { ctx.fillStyle = '#1b1e26'; ctx.beginPath(); ctx.arc(0, headY - hr * 0.1, hr * 1.15, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.fillStyle = 'rgba(159,216,232,.55)'; rr(-hr * 1.05, headY - hr * 0.15, hr * 2.1, hr * 0.75, hr * 0.2); ctx.fill(); ctx.stroke(); }
    if (d.hat === 'band') { ctx.fillStyle = L.b; ctx.fillRect(-hr, headY - hr * 0.62, hr * 2, hr * 0.26); }
    if (d.hat === 'beret') { ctx.fillStyle = '#15151a'; ctx.beginPath(); ctx.ellipse(hr * 0.2, ht - hr * 0.2, hr * 1.05, hr * 0.42, -0.2, 0, TAU); ctx.fill(); ctx.stroke(); }
    if (d.hat === 'beanie') { ctx.fillStyle = L.b; ctx.beginPath(); ctx.arc(0, headY - hr * 0.3, hr * 1.02, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke(); disc(0, headY - hr * 1.35, hr * 0.2, L.a, INK); }
    if (d.hat === 'wig') { for (let i = 0; i < 5; i++) disc(Math.cos(Math.PI + i / 4 * Math.PI) * hr * 1.05, headY - hr * 0.2 + Math.sin(Math.PI + i / 4 * Math.PI) * hr * 0.95, hr * 0.48, ['#ff595e', '#ffca3a', '#8ac926', '#1982c4', '#f15bb5'][i], INK); }
    if (d.hat === 'veil') { ctx.fillStyle = 'rgba(255,255,255,.6)'; ctx.beginPath(); ctx.moveTo(-hr, headY - hr * 0.8); ctx.lineTo(hr, headY - hr * 0.8); ctx.lineTo(hr * 1.9, shY + u * 0.2); ctx.lineTo(-hr * 1.9, shY + u * 0.2); ctx.closePath(); ctx.fill(); }
  }

  ctx.restore();

  // --- props in front ---
  ctx.strokeStyle = INK; ctx.lineWidth = lw;
  if (d.prop === 'camera') { const cy = p.state === 'pose' ? headY : shY + u * 0.1; ctx.fillStyle = '#2b2b33'; rr(-u * 0.05, cy - u * 0.03, u * 0.1, u * 0.065, u * 0.01); ctx.fill(); ctx.stroke(); disc(0, cy, u * 0.022, '#9fd8e8', INK); if (p.state === 'pose' && Math.sin(G.t * 9 + p.id) > 0.93) disc(0, cy, u * 0.09, 'rgba(255,255,255,.8)'); }
  if (d.prop === 'phone') { ctx.fillStyle = '#15151a'; rr(hl[0] - u * 0.015, hl[1] - u * 0.04, u * 0.03, u * 0.06, u * 0.006); ctx.fill(); }
  if (d.prop === 'selfie' && !panic) { limb(hrr[0], hrr[1], hrr[0] + u * 0.1, hrr[1] - u * 0.22, u * 0.01, '#bbb'); ctx.fillStyle = '#15151a'; rr(hrr[0] + u * 0.07, hrr[1] - u * 0.3, u * 0.06, u * 0.09, u * 0.01); ctx.fill(); ctx.stroke(); }
  if (d.prop === 'dumbbell') { limb(hrr[0] - u * 0.06, hrr[1], hrr[0] + u * 0.06, hrr[1], u * 0.014, '#888'); disc(hrr[0] - u * 0.06, hrr[1], u * 0.03, '#333', INK); disc(hrr[0] + u * 0.06, hrr[1], u * 0.03, '#333', INK); }
  if (d.prop === 'bouquet' && !panic) { for (let i = 0; i < 5; i++) disc(hrr[0] + (sr(p.id, i) - 0.5) * u * 0.08, hrr[1] - u * 0.03 - sr(p.id, i + 5) * u * 0.05, u * 0.022, ['#ff8fab', '#fff', '#ffc2d1'][i % 3], INK); }
  if (d.prop === 'cart') { ctx.fillStyle = '#e63946'; rr(-bw * 3, hipY - u * 0.05, bw * 6, u * 0.3, u * 0.02); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#fff'; ctx.font = `bold ${Math.round(u * 0.07)}px sans-serif`; ctx.textAlign = 'center'; ctx.fillText('HOT DOGS', 0, hipY + u * 0.13); disc(-bw * 2.2, -u * 0.07, u * 0.07, '#333', INK); disc(bw * 2.2, -u * 0.07, u * 0.07, '#333', INK); }
  if (d.prop === 'shield' && p.shield > 0) { ctx.fillStyle = 'rgba(180,220,235,.5)'; rr(-bw * 1.7, shY - u * 0.05, bw * 3.4, u * 0.62, u * 0.03); ctx.fill(); ctx.stroke(); }
  if (d.shieldKind === 'box' && p.shield > 0) { ctx.strokeStyle = `rgba(255,255,255,${0.35 + 0.2 * Math.sin(G.t * 6)})`; ctx.setLineDash([u * 0.03, u * 0.03]); ctx.strokeRect(-bw * 2.2, -u * 1.02, bw * 4.4, u * 1.02); ctx.setLineDash([]); }

  // --- what you did to them ---
  for (const s of p.splats) blob(s.u * bw * 2.4, -s.v * u, s.r * u, s.col, s.seed);
  if (f.glitter) { for (let i = 0; i < 7; i++) { const tw = Math.sin(G.t * 7 + i * 2.1 + p.id); if (tw > 0.2) star((sr(p.id, i + 20) - 0.5) * bw * 3, -sr(p.id, i + 30) * u, u * 0.03 * tw, GLITTER[i % GLITTER.length]); } }
  if (f.burn > 0) { for (let i = 0; i < 5; i++) { const fx2 = (i - 2) * bw * 0.6, fh = u * (0.14 + 0.1 * Math.sin(G.t * 17 + i * 1.7)); ctx.fillStyle = FIRE[i % 4]; ctx.beginPath(); ctx.moveTo(fx2 - u * 0.045, shY + u * 0.1); ctx.quadraticCurveTo(fx2, shY - fh * 2.4, fx2 + u * 0.045, shY + u * 0.1); ctx.fill(); } }
  if (f.sick > 0) { ctx.strokeStyle = '#b6f04a'; ctx.lineWidth = u * 0.012; for (let i = -1; i <= 1; i++) { ctx.beginPath(); for (let k = 0; k <= 6; k++) ctx[k ? 'lineTo' : 'moveTo'](i * hr * 1.1 + Math.sin(G.t * 5 + k + i) * hr * 0.25, headY - hr * 1.3 - k * hr * 0.22); ctx.stroke(); } }
  if (frozen) { ctx.fillStyle = 'rgba(159,227,255,.55)'; ctx.strokeStyle = '#e8fbff'; ctx.lineWidth = lw * 2; rr(-bw * 2, -u * 1.03, bw * 4, u * 1.05, u * 0.05); ctx.fill(); ctx.stroke(); ctx.fillStyle = 'rgba(255,255,255,.6)'; ctx.fillRect(-bw * 1.5, -u * 0.95, bw * 0.4, u * 0.5); }
  if (gold) { ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fillRect(-bw * 0.6, shY, bw * 0.35, u * 0.25); }
  ctx.restore();
}
function star(x, y, r, col) {
  ctx.fillStyle = col; ctx.beginPath();
  for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, rad = i % 2 ? r * 0.35 : r; ctx[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * rad, y + Math.sin(a) * rad); }
  ctx.closePath(); ctx.fill();
}
function drawBubble(p, st, minY) {
  st = st || Style.id; const plate = st === 'sign';        // sign people speak in wayfinding plates, paper people in scraps
  if (p.sayT <= 0 || !p.say) return;
  const b = personBox(p); if (b.x < -60 || b.x > W + 60) return;
  const fs = clamp(b.h * 0.075, 11, 17);
  ctx.font = `800 ${fs}px ${getComputedStyleFont()}`; ctx.textAlign = 'center';
  const words = (plate ? p.say.toUpperCase() : p.say).split(' '), lines = []; let cur = '';
  for (const w of words) { if (ctx.measureText(cur + ' ' + w).width > 150 && cur) { lines.push(cur); cur = w; } else cur = cur ? cur + ' ' + w : w; }
  lines.push(cur);
  const bw = Math.max(...lines.map((l) => ctx.measureText(l).width)) + 16, bh = lines.length * fs * 1.2 + 10;
  const x = clamp(b.x, bw / 2 + 6, W - bw / 2 - 6), y = Math.max((minY === undefined ? 70 : minY) + bh, b.y - b.h - (plate ? b.h * 0.2 : 0) - 12);
  ctx.globalAlpha = clamp(p.sayT * 3, 0, 1); ctx.fillStyle = plate ? SLATE : st === 'paper' ? PAPER : '#fff'; ctx.strokeStyle = plate ? '#fff' : INK; ctx.lineWidth = plate ? 3 : 2;
  rr(x - bw / 2, y - bh, bw, bh, 9); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x - 6, y - 1); ctx.lineTo(x + 6, y - 1); ctx.lineTo(clamp(b.x, x - bw / 2 + 8, x + bw / 2 - 8), y + 9); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = plate ? '#fff' : INK; lines.forEach((l, i) => ctx.fillText(l, x, y - bh + 6 + fs * (i + 0.9) * 1.1));
  ctx.globalAlpha = 1;
}
let _font = null;
function getComputedStyleFont() { return _font || (_font = '"Nunito", "Trebuchet MS", system-ui, sans-serif'); }
