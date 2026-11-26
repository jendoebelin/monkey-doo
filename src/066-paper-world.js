// ===== 066 paper world: the park as a cut-paper diorama, for the paper cut-outs look =====
// Every piece is a flat sheet with a torn white edge and a shadow on the sheet behind it. Layers slide past each
// other at different speeds when you look around, like a pop-up book.
function paperPiece(path, col, sh = 4, bd = 2.5) {
  ctx.lineJoin = 'round';
  if (sh) { ctx.save(); ctx.translate(sh * 0.7, sh); ctx.beginPath(); path(); ctx.fillStyle = 'rgba(20,12,4,.2)'; ctx.fill(); ctx.restore(); }
  ctx.beginPath(); path(); ctx.fillStyle = PAPER; ctx.strokeStyle = PAPER; ctx.lineWidth = bd * 2; ctx.fill(); ctx.stroke();
  ctx.beginPath(); path(); ctx.fillStyle = col; ctx.fill();
}
function drawPaperPark() {
  const hy = cam.hy, f = cam.f, tick = Math.floor(G.t * 10);          // the same stop-motion clock the puppets move on
  ctx.fillStyle = G.tripT > 0 ? '#e7c8f2' : '#bfe0df'; ctx.fillRect(0, 0, W, H);                    // sky sheet
  // sun: a star of rays with a disc glued on top, turned a notch every few frames
  const sun = proj(0.25, 6.5, 14), turn = Math.floor(tick / 5) * 0.09;
  paperPiece(() => { for (let i = 0; i < 20; i++) { const a = i / 20 * TAU + turn, r = f * (i % 2 ? 0.066 : 0.105); ctx[i ? 'lineTo' : 'moveTo'](sun.x + Math.cos(a) * r, sun.y + Math.sin(a) * r); } ctx.closePath(); }, '#f6c544', 3);
  paperPiece(() => ctx.arc(sun.x, sun.y, f * 0.058, 0, TAU), '#ffe08a', 2);
  // clouds drift by one small step at a time
  const drift = tick * 0.0006, c0 = Math.floor((cam.yaw - drift - cam.half - 0.5) / 0.47), c1 = Math.ceil((cam.yaw - drift + cam.half + 0.5) / 0.47);
  for (let i = c0; i <= c1; i++) {
    if (sr(i, 5) < 0.45) continue;
    const P = proj(i * 0.47 + drift, 4.6 + sr(i, 6) * 2.4, 14), r = f * (0.03 + sr(i, 7) * 0.016);
    paperPiece(() => { for (const [dx, dy, k] of [[-1.5, 0.25, 0.8], [-0.5, -0.3, 1.1], [0.6, -0.1, 1], [1.5, 0.3, 0.75]]) { ctx.moveTo(P.x + dx * r + k * r, P.y + dy * r); ctx.arc(P.x + dx * r, P.y + dy * r, k * r, 0, TAU); } }, '#ffffff', 3, 0);
  }
  // a ridge of hills: one wavy sheet. `slide` < 1 makes distant layers move less than near ones.
  const ridge = (col, base, amp, freq, slide, seed) => paperPiece(() => {
    ctx.moveTo(-10, H + 10);
    for (let x = -10; x <= W + 30; x += 26) { const wx = cam.yaw * slide + (x - W / 2) / f; ctx.lineTo(x, hy - f * (base + amp * (Math.sin(wx * freq + seed) * 0.6 + Math.sin(wx * freq * 2.3 + seed * 3) * 0.4))); }
    ctx.lineTo(W + 10, H + 10); ctx.closePath();
  }, col, 4);
  ridge(G.tripT > 0 ? '#c9a6ef' : '#a9cfa0', 0.07, 0.035, 2.3, 0.45, 1.3);
  // trees and the zoo gate stand between the two ridges
  const i0 = Math.floor((cam.yaw - cam.half - 0.4) / 0.31), i1 = Math.ceil((cam.yaw + cam.half + 0.4) / 0.31);
  for (let i = i0; i <= i1; i++) {
    const P = proj(i * 0.31, 0, 13), s = P.s * (0.8 + sr(i, 2) * 0.6);
    if (((i % 7) + 7) % 7 === 0) {
      paperPiece(() => { ctx.rect(P.x - s * 1.6, P.y - s * 2.6, s * 0.3, s * 2.7); ctx.rect(P.x + s * 1.3, P.y - s * 2.6, s * 0.3, s * 2.7); }, '#8a5a2b', 3, 1.5);
      paperPiece(() => ctx.rect(P.x - s * 1.9, P.y - s * 3.3, s * 3.8, s * 0.9), '#f6c544', 3, 1.5);
      ctx.fillStyle = INK; ctx.font = `${Math.round(s * 0.62)}px ${DISPLAY_FONT}`; ctx.textAlign = 'center'; ctx.fillText('ZOO', P.x, P.y - s * 2.62);
    } else {
      paperPiece(() => ctx.rect(P.x - s * 0.12, P.y - s * 1.5, s * 0.24, s * 1.6), '#8a5a2b', 2, 1.5);
      if (sr(i, 3) > 0.5) paperPiece(() => { ctx.moveTo(P.x, P.y - s * 3.3); ctx.lineTo(P.x + s * 0.95, P.y - s * 1.1); ctx.lineTo(P.x - s * 0.95, P.y - s * 1.1); ctx.closePath(); }, '#3f9a5f', 3, 1.5);
      else paperPiece(() => { ctx.arc(P.x, P.y - s * 2.1, s * 0.95, 0, TAU); ctx.moveTo(P.x - s * 0.1, P.y - s * 1.6); ctx.arc(P.x - s * 0.6, P.y - s * 1.6, s * 0.55, 0, TAU); ctx.moveTo(P.x + s * 1.2, P.y - s * 1.7); ctx.arc(P.x + s * 0.65, P.y - s * 1.7, s * 0.55, 0, TAU); }, '#57ab6c', 3, 1.5);
    }
  }
  ridge(G.tripT > 0 ? '#b58ae8' : '#86bd80', 0.012, 0.016, 3.7, 0.8, 4.1);
  // the ground sheet and the path strip glued across it, each with a slightly uneven cut
  const wavy = (y, amp, seed) => { for (let x = -10; x <= W + 30; x += 30) ctx.lineTo(x, y + Math.sin((cam.yaw * f + x) * 0.021 + seed) * amp); };
  paperPiece(() => { ctx.moveTo(-10, H + 10); wavy(hy + f * 0.012, 2.5, 0.7); ctx.lineTo(W + 10, H + 10); ctx.closePath(); }, G.tripT > 0 ? '#a57be0' : '#7cb878', 4);
  const yA = hy + CAM_H * f / 9.6, yB = hy + CAM_H * f / 3.1;
  paperPiece(() => { ctx.moveTo(-10, yB); wavy(yA, 2, 2.1); ctx.lineTo(W + 10, yB); for (let x = W + 30; x >= -10; x -= 30) ctx.lineTo(x, yB + Math.sin((cam.yaw * f + x) * 0.017 + 5) * 3); ctx.closePath(); }, '#e6d2a2', 3);
}
