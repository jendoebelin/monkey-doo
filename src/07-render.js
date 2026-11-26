// ===== 07 render: the park, the food, the flying objects, the monkey's hands, screen effects =====
const EMOJI_FONT = '"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';
const DISPLAY_FONT = '"Luckiest Guy","Bangers",Impact,"Arial Black",sans-serif';
function emoji(e, x, y, size) { ctx.font = `${Math.max(6, Math.round(size))}px ${EMOJI_FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(e, x, y); ctx.textBaseline = 'alphabetic'; }

function drawPoo(x, y, r, def, rot) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot || 0);
  const col = def.col, fx = def.fx;
  if (fx === 'fire') { for (let i = 0; i < 3; i++) { ctx.fillStyle = FIRE[i]; ctx.beginPath(); ctx.arc(frand(-r, r) * 0.3, r * 0.2, r * (1.25 - i * 0.2), 0, TAU); ctx.fill(); } }
  if (fx === 'gold' || fx === 'glitter') { ctx.fillStyle = fx === 'gold' ? 'rgba(255,240,150,.5)' : 'rgba(255,79,163,.35)'; ctx.beginPath(); ctx.arc(0, 0, r * 1.5, 0, TAU); ctx.fill(); }
  ctx.fillStyle = col; ctx.strokeStyle = INK; ctx.lineWidth = Math.max(1, r * 0.09);
  const tiers = [[0, 0.52, 1.0, 0.42], [0, 0.05, 0.74, 0.36], [0, -0.36, 0.48, 0.3]];
  for (const [tx, ty, tw, th] of tiers) { ctx.beginPath(); ctx.ellipse(tx * r, ty * r, tw * r, th * r, 0, 0, TAU); ctx.fill(); ctx.stroke(); }
  ctx.beginPath(); ctx.moveTo(-r * 0.2, -r * 0.6); ctx.quadraticCurveTo(r * 0.05, -r * 1.25, r * 0.3, -r * 0.95); ctx.quadraticCurveTo(r * 0.1, -r * 0.8, r * 0.22, -r * 0.55); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,.3)'; ctx.beginPath(); ctx.ellipse(-r * 0.35, r * 0.38, r * 0.2, r * 0.08, -0.3, 0, TAU); ctx.fill();
  if (r > 9) { for (const sx of [-0.22, 0.22]) { disc(sx * r, r * 0.02, r * 0.15, '#fff', INK); disc(sx * r + r * 0.03, r * 0.04, r * 0.06, INK); } }
  if (fx === 'ice') { ctx.fillStyle = 'rgba(255,255,255,.6)'; for (let i = 0; i < 4; i++) ctx.fillRect(sr(i, 1) * r - r / 2, sr(i, 2) * r - r / 2, r * 0.14, r * 0.14); }
  if (fx === 'glitter' || fx === 'gold') { for (let i = 0; i < 4; i++) star((sr(i, 3) - 0.5) * r * 1.8, (sr(i, 4) - 0.5) * r * 1.8, r * 0.22, fx === 'gold' ? '#fff' : GLITTER[i]); }
  if (fx === 'corn') { for (let i = 0; i < 6; i++) disc((sr(i, 5) - 0.5) * r * 1.3, (sr(i, 6) - 0.3) * r, r * 0.11, '#ffd23f'); }
  ctx.restore();
}

function drawBackdrop() {
  const hy = cam.hy, trip = G.tripT > 0;
  const sky = ctx.createLinearGradient(0, 0, 0, Math.max(1, hy));
  sky.addColorStop(0, trip ? '#b388ff' : '#58c4dd'); sky.addColorStop(1, trip ? '#ffd1f0' : '#d8f6e4');
  ctx.fillStyle = sky; ctx.fillRect(0, 0, W, Math.max(0, hy));
  const sun = proj(0.25, 6.5, 14); disc(sun.x, sun.y, cam.f * 0.07, '#fff3b0'); disc(sun.x, sun.y, cam.f * 0.05, '#ffd23f');
  // far hills and trees repeat forever so the look-around mode has a full circle of park
  const i0 = Math.floor((cam.yaw - cam.half - 0.4) / 0.31), i1 = Math.ceil((cam.yaw + cam.half + 0.4) / 0.31);
  ctx.fillStyle = '#6fbf73';
  for (let i = i0; i <= i1; i++) { const P = proj(i * 0.31 + 0.1, 0, 15), r = cam.f * (0.09 + 0.05 * sr(i, 1)); ctx.beginPath(); ctx.ellipse(P.x, hy + 2, r * 2.2, r, 0, Math.PI, 0); ctx.fill(); }
  for (let i = i0; i <= i1; i++) {
    const P = proj(i * 0.31, 0, 13), s = P.s * (0.8 + sr(i, 2) * 0.6);
    if (((i % 7) + 7) % 7 === 0) { // the zoo gate you escaped from
      ctx.fillStyle = '#8a5a2b'; ctx.fillRect(P.x - s * 1.6, P.y - s * 2.6, s * 0.3, s * 2.6); ctx.fillRect(P.x + s * 1.3, P.y - s * 2.6, s * 0.3, s * 2.6);
      ctx.fillStyle = '#ffd23f'; rr(P.x - s * 1.9, P.y - s * 3.3, s * 3.8, s * 0.9, s * 0.15); ctx.fill(); ctx.fillStyle = INK; ctx.font = `${Math.round(s * 0.62)}px ${DISPLAY_FONT}`; ctx.textAlign = 'center'; ctx.fillText('ZOO', P.x, P.y - s * 2.62);
    } else {
      ctx.fillStyle = '#6b4a2b'; ctx.fillRect(P.x - s * 0.12, P.y - s * 1.6, s * 0.24, s * 1.6);
      disc(P.x, P.y - s * 2.1, s * 0.95, sr(i, 3) > 0.5 ? '#2f8f55' : '#3aa565'); disc(P.x - s * 0.55, P.y - s * 1.7, s * 0.6, '#2f8f55'); disc(P.x + s * 0.6, P.y - s * 1.75, s * 0.55, '#3aa565');
    }
  }
  const g = ctx.createLinearGradient(0, hy, 0, H);
  g.addColorStop(0, trip ? '#ffb3e6' : '#8fd18a'); g.addColorStop(1, trip ? '#9d6bff' : '#4f9f5a');
  ctx.fillStyle = g; ctx.fillRect(0, hy, W, Math.max(0, H - hy));
  // the path people stroll along, plus depth stripes
  const yA = hy + CAM_H * cam.f / 9.6, yB = hy + CAM_H * cam.f / 3.1;
  ctx.fillStyle = trip ? '#ffe9a8' : '#e8d9a8'; ctx.fillRect(0, yA, W, yB - yA);
  ctx.fillStyle = 'rgba(0,0,0,.05)';
  for (const z of [2.2, 3.1, 4.4, 6.2, 9.6]) { const y = hy + CAM_H * cam.f / z; ctx.fillRect(0, y, W, Math.max(1, cam.f / z * 0.04)); }
}
function drawCanopy() {
  const grey = Style.id === 'sign';
  ctx.fillStyle = Pass.on ? (grey ? 'rgba(60,68,80,.82)' : 'rgba(18,99,63,.82)') : grey ? '#4a5361' : '#12633f';
  const n = Math.ceil(W / 46) + 2, off = ((cam.yaw * cam.f) % 46 + 46) % 46;
  const leaves = () => {
    ctx.moveTo(-60, -10);
    for (let i = -1; i < n; i++) { const x = i * 46 - off; ctx.quadraticCurveTo(x + 23, 46 + 16 * sr(i + Math.floor(cam.yaw * cam.f / 46), 7), x + 46, 8); }
    ctx.lineTo(W + 60, -10); ctx.closePath();
  };
  if (Style.id === 'paper') paperPiece(leaves, '#2f7d4f', 5); else { ctx.beginPath(); leaves(); ctx.fill(); }
}
function drawFood(f) {
  const s = foodScreen(f); if (s.x < -80 || s.x > W + 80) return;
  const rot = f.life - f.t < 1.5 ? Math.sin(G.t * 22) * 0.12 : 0, a = clamp((f.life - f.t) * 2, 0, 1);
  ctx.globalAlpha = a;
  if (f.vine) { ctx.strokeStyle = '#1f7a4d'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(s.x + (s.x - W / 2) * 0.04, 0); ctx.quadraticCurveTo(s.x + 14, s.y * 0.5, s.x, s.y - s.r * 0.8); ctx.stroke(); disc(s.x, s.y - s.r * 0.85, 5, '#2fa565'); }
  else { ctx.fillStyle = 'rgba(0,0,0,.25)'; const g = proj(f.th, 0, f.z); ctx.beginPath(); ctx.ellipse(g.x, g.y, s.r * 0.9, s.r * 0.25, 0, 0, TAU); ctx.fill(); }
  disc(s.x, s.y, s.r * 1.12, f.def.golden ? 'rgba(255,220,80,.85)' : f.def.buff ? 'rgba(255,79,163,.75)' : 'rgba(255,246,220,.8)', INK);
  ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(rot); emoji(f.def.e, 0, s.r * 0.06, s.r * 1.45); ctx.restore();
  if (f.def.golden) for (let i = 0; i < 3; i++) star(s.x + Math.cos(G.t * 3 + i * 2.1) * s.r * 1.3, s.y + Math.sin(G.t * 3 + i * 2.1) * s.r * 1.3, s.r * 0.25, '#fff');
  ctx.globalAlpha = 1;
}
function drawCloud(c) {
  const P = proj(c.th, 0.9, c.z); if (P.x < -300 || P.x > W + 300) return;
  const a = clamp(c.t * 3, 0, 1) * clamp((c.life - c.t), 0, 1) * 0.5, r = c.r * P.s;
  for (let i = 0; i < 7; i++) disc(P.x + Math.cos(i * 2.4 + G.t * 0.6 + c.seed) * r * 0.55, P.y + Math.sin(i * 1.7 + G.t * 0.8) * r * 0.3, r * (0.42 + 0.14 * sr(c.seed, i)), `rgba(169,194,63,${a})`);
}

function drawHands() {
  const kick = G.handKick, hx = Math.max(W * 0.5, Math.min(W * 0.74, W - 96)), hy = H - 62 - kick * 46, fur = '#6e4423', palm = '#d9a877';
  const arm = Math.max(34, Math.min(60, W * 0.075));
  ctx.lineWidth = 3;
  limb(hx + arm * 2.6, H + 30, hx + 8, hy + 18, arm, fur);                           // throwing arm
  disc(hx, hy + 10, arm * 0.7, palm, INK);
  const def = currentAmmo(), wait = def === NUGGET && G.nuggetT > 0;
  if (kick < 0.5) {
    if (wait) { ctx.globalAlpha = 0.5; drawPoo(hx, hy - 8, 12, NUGGET, 0); ctx.globalAlpha = 1; }
    else drawPoo(hx, hy - 14 + Math.sin(G.t * 4) * 2, def === NUGGET ? 16 : 25, def, Math.sin(G.t * 2) * 0.08);
  }
  for (let i = -1; i <= 1; i++) disc(hx + i * arm * 0.42, hy + 22, arm * 0.24, fur, INK);   // fingers curl over the front
}
function drawGut() {
  G.gutRects = [];
  const left = Math.max(16, W * 0.03), avail = Math.max(W * 0.5, Math.min(W * 0.74, W - 96)) - 50 - left;
  const r = clamp((avail / G.mods.gut - 6) / 2, 13, 22), x0 = left + r + 2, y = H - 20 - r;
  ctx.textAlign = 'left'; ctx.font = `15px ${DISPLAY_FONT}`; ctx.lineWidth = 3; ctx.strokeStyle = INK; ctx.fillStyle = '#fff6dc';
  const def = currentAmmo(), label = G.buffs.fever > 0 ? 'FEVER! HOLD TO HOSE' : def === NUGGET ? 'Dry Nugget (eat something!)' : def.poo;
  ctx.strokeText(label, left, y - r - 12); ctx.fillText(label, left, y - r - 12);
  for (let i = 0; i < G.mods.gut; i++) {
    const a = G.gut[i], x = x0 + i * (r * 2 + 6);
    ctx.lineWidth = 3;
    disc(x, y, r, a ? (a.def.golden ? '#ffb300' : i === 0 ? '#ffd23f' : '#fff6dc') : 'rgba(0,0,0,.3)', a ? INK : 'rgba(255,246,220,.4)');
    if (a) {
      emoji(a.def.e, x, y + 1, r * 1.15);
      ctx.font = `13px ${DISPLAY_FONT}`; ctx.textAlign = 'center'; ctx.fillStyle = INK; disc(x + r * 0.72, y + r * 0.72, 10, '#ff4fa3', INK); ctx.fillStyle = INK; ctx.fillText(String(a.n), x + r * 0.72, y + r * 0.72 + 5);
      G.gutRects.push({ x, y, r: r + 4, i });
    }
  }
  // active power timers, bottom right
  let by = y - r - 34; ctx.textAlign = 'left'; ctx.font = `16px ${DISPLAY_FONT}`;
  for (const k of ['triple', 'slow', 'fever']) if (G.buffs[k] > 0) { const t = BUFF_NAMES[k] + ' ' + Math.ceil(G.buffs[k]); ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.strokeText(t, left, by); ctx.fillStyle = '#ff4fa3'; ctx.fillText(t, left, by); by -= 22; }
}
function drawOverlays() {
  if (G.tsunami > 0) { const u = 1 - G.tsunami / 1.5, x = -W * 0.4 + u * W * 1.8; ctx.fillStyle = '#7a4a1a'; ctx.beginPath(); ctx.moveTo(x - W * 0.5, H); for (let i = 0; i <= 10; i++) ctx.lineTo(x - W * 0.5 + i * W * 0.05 + Math.sin(G.t * 12 + i) * 10, H * (0.25 + 0.1 * Math.sin(i * 1.3 + G.t * 6)) + i * i * H * 0.006); ctx.lineTo(x, H); ctx.closePath(); ctx.globalAlpha = 0.85; ctx.fill(); ctx.globalAlpha = 1; }
  for (const s of G.smears) { ctx.globalAlpha = clamp((s.life - s.t) * 1.2, 0, 0.92); blob(s.x * W, s.y * H + s.t * 14, s.r * Math.min(W, H), s.col, s.seed); }
  ctx.globalAlpha = 1;
  if (G.pieT > 0) { ctx.globalAlpha = clamp(G.pieT, 0, 0.94); for (let i = 0; i < 9; i++) blob(W * (0.2 + 0.6 * sr(i, 1)), H * (0.25 + 0.4 * sr(i, 2)) + (2.6 - G.pieT) * 30, Math.min(W, H) * (0.16 + 0.1 * sr(i, 3)), i % 3 ? '#fffdf5' : '#f6e6c8', i + 5); ctx.globalAlpha = 1; }
  if (G.tripT > 0) { const g = ctx.createLinearGradient(0, 0, W, H); const h = G.t * 120; for (let i = 0; i <= 4; i++) g.addColorStop(i / 4, `hsla(${(h + i * 70) % 360},90%,60%,${0.16 * Math.min(1, G.tripT)})`); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); }
  if (G.buffs.slow > 0) { ctx.fillStyle = 'rgba(120,60,160,.12)'; ctx.fillRect(0, 0, W, H); }
  let danger = 0, arrows = [];
  for (const p of G.people) if (p.def.threat && p.state === 'hunt') {
    danger = Math.max(danger, clamp((4.5 - p.z) / 3, 0, 1));
    const dx = angDiff(p.th, cam.yaw) * cam.f; if (Math.abs(dx) > W / 2) arrows.push([Math.sign(dx), p.z]);
  }
  if (danger > 0 || G.flash > 0) { const a = Math.max(danger * (0.25 + 0.12 * Math.sin(G.t * 10)), G.flash * 0.5); const g = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.3, W / 2, H / 2, Math.max(W, H) * 0.75); g.addColorStop(0, 'rgba(255,60,40,0)'); g.addColorStop(1, `rgba(255,60,40,${a})`); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); }
  for (const [side, z] of arrows) { const x = side > 0 ? W - 30 : 30, y = H * 0.5, a = 0.6 + 0.4 * Math.sin(G.t * (z < 5 ? 14 : 6)); ctx.globalAlpha = a; ctx.fillStyle = '#ff5340'; ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x + side * 16, y); ctx.lineTo(x - side * 12, y - 20); ctx.lineTo(x - side * 12, y + 20); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.globalAlpha = 1; emoji('🥅', x - side * 2, y + 40, 22); }
  if (G.stun > 0) { ctx.fillStyle = 'rgba(0,0,0,.45)'; ctx.fillRect(0, 0, W, H); ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.lineWidth = 2; for (let x = -H; x < W; x += 34) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + H, H); ctx.moveTo(x + H, 0); ctx.lineTo(x, H); ctx.stroke(); } }
  if (Input.cursorOn) { const c = Input.cursor; ctx.strokeStyle = INK; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(c.x, c.y, 18, 0, TAU); ctx.moveTo(c.x - 28, c.y); ctx.lineTo(c.x + 28, c.y); ctx.moveTo(c.x, c.y - 28); ctx.lineTo(c.x, c.y + 28); ctx.stroke(); ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 2.5; ctx.stroke(); }
}

function render() {
  if (G.state === 'lab') { Lab.render(); return; }
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  ctx.clearRect(0, 0, W, H);
  const playing = G.state !== 'menu';
  ctx.save();
  if (G.shake > 0) ctx.translate(frand(-1, 1) * G.shake * 9, frand(-1, 1) * G.shake * 9);
  if (!Pass.on) {
    if (Style.id === 'paper') drawPaperPark(); else drawBackdrop();
    if (Style.id === 'sign') {      // the sign world is grey: only food and what you fling have colour
      ctx.globalCompositeOperation = 'saturation';
      if (ctx.globalCompositeOperation === 'saturation') { ctx.fillStyle = '#808080'; ctx.fillRect(-20, -20, W + 40, H + 40); }
      ctx.globalCompositeOperation = 'source-over'; ctx.fillStyle = 'rgba(236,238,240,.38)'; ctx.fillRect(-20, -20, W + 40, H + 40);
    }
  }
  for (const d of G.decals) { const P = proj(d.th, 0, d.z); if (P.x < -200 || P.x > W + 200) continue; ctx.save(); ctx.translate(P.x, P.y); ctx.scale(1, 0.3); ctx.globalAlpha = 0.85; blob(0, 0, d.r * P.s, d.col, d.seed); ctx.restore(); }
  if (playing) Room.draw();
  const items = [];
  for (const p of G.people) items.push([p.z, 0, p]);
  for (const c of G.clouds) items.push([c.z - 0.01, 1, c]);
  for (const f of G.foods) if (!f.vine) items.push([f.z - 0.02, 2, f]);
  items.sort((a, b) => b[0] - a[0]);
  for (const [, kind, o] of items) { if (kind === 0) drawFigure(o); else if (kind === 1) drawCloud(o); else drawFood(o); }
  if (G.rollers) for (const r of G.rollers) { const P = proj(r.th, 0.3, r.z); drawPoo(P.x, P.y, P.s * 0.3, { col: r.col, fx: 'brick' }, G.t * 12 * r.dir); }
  drawCanopy();
  for (const f of G.foods) if (f.vine) drawFood(f);
  for (const s of G.shots) { const P = shotPos(s); const r = clamp(0.21 * P.s * s.size, 3, 30 * s.size + 8); if (s.mini && s.def.fx === 'squirt') disc(P.x, P.y, r * 0.6, s.def.col, INK); else drawPoo(P.x, P.y, r, s.def, s.rot); }
  for (const p of G.people) drawBubble(p);
  for (const e of G.eats) { const m = mouth(), u = clamp(e.t, 0, 1); emoji(e.def.e, lerp(e.x0, m.x, u), lerp(e.y0, m.y, u * u) - Math.sin(u * Math.PI) * 30, e.r * 1.5 * (1 - u * 0.5)); }
  for (const p of G.parts) {
    const a = clamp(1 - p.t / p.life, 0, 1); ctx.globalAlpha = a;
    if (p.kind === 'star') star(p.x, p.y, p.r * 1.6, p.col);
    else if (p.kind === 'shard') { ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.fillStyle = p.col; ctx.fillRect(-p.r, -p.r * 0.4, p.r * 2, p.r * 0.8); ctx.restore(); }
    else disc(p.x, p.y, p.r, p.col);
  }
  ctx.globalAlpha = 1;
  for (const t of G.texts) {
    ctx.globalAlpha = clamp(1.6 - t.t * 1.6, 0, 1); ctx.font = `${t.size}px ${DISPLAY_FONT}`; ctx.textAlign = 'center';
    let tw = ctx.measureText(t.text).width;
    if (tw > W - 20) { ctx.font = `${Math.max(11, Math.floor(t.size * (W - 20) / tw))}px ${DISPLAY_FONT}`; tw = ctx.measureText(t.text).width; }   // long callouts shrink to fit a phone
    const tx = clamp(t.x, tw / 2 + 8, Math.max(tw / 2 + 8, W - tw / 2 - 8));
    ctx.lineWidth = 4; ctx.strokeStyle = INK; ctx.strokeText(t.text, tx, t.y); ctx.fillStyle = t.col; ctx.fillText(t.text, tx, t.y);
  }
  ctx.globalAlpha = 1;
  if (playing) { drawHands(); drawGut(); }
  ctx.restore();
  if (playing) drawOverlays();
}
