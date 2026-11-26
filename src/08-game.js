// ===== 08 game: controls, the main loop, waves, modes and menus =====
// Input turns touch, mouse, keyboard and gamepad into three verbs: press(x,y), hold, cycle.
// A cabinet with a joystick and one button already works through the gamepad path.
const Input = { cursor: { x: 0, y: 0 }, cursorOn: false, held: false, hx: 0, hy: 0, keys: {}, padPrev: {}, padRepeat: 0 };
function actAt(x, y) {
  if (G.state !== 'play') return;
  for (const r of G.gutRects) if (Math.hypot(x - r.x, y - r.y) <= r.r) { cycleAmmo(r.i); return; }
  const f = foodAt(x, y);
  if (f) { eat(f); return; }
  fling(x, y, false);
}
function pt(e) { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }
cv.addEventListener('pointerdown', (e) => {
  e.preventDefault(); Sfx.init(); Input.cursorOn = false;
  const [x, y] = pt(e); Input.held = true; Input.hx = x; Input.hy = y; actAt(x, y);
  try { cv.setPointerCapture(e.pointerId); } catch (err) { /* older browsers */ }
});
cv.addEventListener('pointermove', (e) => { if (Input.held) { const [x, y] = pt(e); Input.hx = x; Input.hy = y; } });
for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) cv.addEventListener(ev, () => { Input.held = false; });
cv.addEventListener('contextmenu', (e) => e.preventDefault());
window.addEventListener('keydown', (e) => {
  if (e.target && e.target.tagName === 'INPUT') return;
  const k = e.key.toLowerCase(); if (Input.keys[k]) return; Input.keys[k] = true;
  if (G.state === 'play') {
    if (k === ' ' || k === 'enter') { e.preventDefault(); Sfx.init(); cursorPress(); }
    if (k === 'q' || k === 'tab' || k === 'shift') { e.preventDefault(); cycleAmmo(1); }
    if (k === 'escape' || k === 'p') pause();
    if (k.startsWith('arrow') || 'wasd'.includes(k)) { e.preventDefault(); showCursor(); }
  } else if (G.state === 'paused' && (k === 'escape' || k === 'p')) resume();
});
window.addEventListener('keyup', (e) => { const k = e.key.toLowerCase(); Input.keys[k] = false; if (k === ' ' || k === 'enter') Input.held = false; });
function showCursor() { if (!Input.cursorOn) { Input.cursorOn = true; Input.cursor.x = W / 2; Input.cursor.y = H * 0.5; } }
function cursorPress() { showCursor(); Input.held = true; Input.hx = Input.cursor.x; Input.hy = Input.cursor.y; actAt(Input.hx, Input.hy); }
function pollControls(dt) {
  const k = Input.keys; let dx = (k.arrowright || k.d ? 1 : 0) - (k.arrowleft || k.a ? 1 : 0), dy = (k.arrowdown || k.s ? 1 : 0) - (k.arrowup || k.w ? 1 : 0);
  let pad = null;
  try { const pads = navigator.getGamepads ? navigator.getGamepads() : []; for (const p of pads) if (p && p.connected) { pad = p; break; } } catch (e) { pad = null; }
  if (pad) {
    const ax = pad.axes[0] || 0, ay = pad.axes[1] || 0, b = (i) => !!(pad.buttons[i] && pad.buttons[i].pressed), was = Input.padPrev;
    if (Math.abs(ax) > 0.2) dx += ax; if (Math.abs(ay) > 0.2) dy += ay;
    dx += (b(15) ? 1 : 0) - (b(14) ? 1 : 0); dy += (b(13) ? 1 : 0) - (b(12) ? 1 : 0);
    const edge = (i) => b(i) && !was[i];
    if (G.state === 'play') {
      if (edge(0)) { Sfx.init(); cursorPress(); } else if (!b(0) && was[0]) Input.held = false;
      if (edge(1) || edge(2) || edge(5)) cycleAmmo(1);
      if (edge(9)) pause();
    } else {   // menus: stick or d-pad moves focus, A presses
      Input.padRepeat -= dt;
      const btns = [...document.querySelectorAll('.screen:not([hidden]) button:not([disabled])')];
      if (btns.length && Math.abs(dy) > 0.5 && Input.padRepeat <= 0) { Input.padRepeat = 0.22; const i = btns.indexOf(document.activeElement); btns[(i + (dy > 0 ? 1 : btns.length - 1) + (i < 0 && dy < 0 ? 1 : 0)) % btns.length].focus(); }
      if (edge(0)) { Sfx.init(); const a = document.activeElement; (btns.includes(a) ? a : btns[0])?.click(); }
      if (edge(9) && G.state === 'paused') resume();
    }
    for (let i = 0; i < 16; i++) was[i] = b(i);
  }
  if ((dx || dy) && G.state === 'play') {
    showCursor(); const sp = Math.max(W, H) * 0.9 * dt;
    Input.cursor.x = clamp(Input.cursor.x + dx * sp, 8, W - 8); Input.cursor.y = clamp(Input.cursor.y + dy * sp, 60, H - 8);
    if (Input.held && Input.cursorOn) { Input.hx = Input.cursor.x; Input.hy = Input.cursor.y; }
  }
}

// ---------- screens ----------
function go(id) { for (const s of document.querySelectorAll('.screen')) s.hidden = s.id !== id; if (id) { const s = $(id); s.scrollTop = 0; } }
function setState(s) {
  G.state = s; const inGame = s === 'play' || s === 'paused' || s === 'break';
  show('hud', inGame); show('h-lives', G.mode === 'solo'); show('board', inGame && G.mode === 'live');
  if (s === 'play') { go(null); wakeLock(); }
}
let wl = null;
function wakeLock() { try { if (navigator.wakeLock && !wl) navigator.wakeLock.request('screen').then((l) => { wl = l; l.addEventListener('release', () => { wl = null; }); }).catch(() => {}); } catch (e) { /* optional */ } }
const hudCache = {};
function hudSet(id, text) { if (hudCache[id] !== text) { hudCache[id] = text; const e = $(id); (e.querySelector('b') || e).textContent = text; } }
function updateHud() {
  hudSet('h-score', G.score.toLocaleString());
  const m = comboMult(); show('h-combo', G.combo >= 2); hudSet('h-combo', 'x' + m + '  ' + G.combo);
  const t = Math.max(0, Math.ceil(G.time)); hudSet('h-time', Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0'));
  $('h-time').classList.toggle('low', t <= 10);
  if (hudCache.wave !== G.wave + G.mode) { hudCache.wave = G.wave + G.mode; $('h-wave').textContent = G.mode === 'solo' ? 'Wave ' + G.wave : 'Time'; }
  if (G.mode === 'solo') hudSet('h-lives', G.lives > 3 ? '🍌 x' + G.lives : '🍌'.repeat(Math.max(0, G.lives)) || '💀');
  if (t <= 5 && t !== hudCache.tick) { hudCache.tick = t; if (t > 0) Sfx.tick(); }
}

// ---------- rounds ----------
function startGame(mode, seed) {
  G.mode = mode; rng = seed ? mulberry32(seed) : Math.random;
  G.score = 0; G.combo = 0; G.lives = 3; G.wave = 1; G.mods = freshMods(); G.taken = {}; G.stats = freshStats(); G.gut = [];
  G.buffs = { triple: 0, slow: 0, fever: 0 }; G.t = 0; G.invuln = 0; G.stun = 0; G.pieT = 0; G.tripT = 0; G.tsunami = 0; G.rollers = [];
  clearWorld(); Room.reset(); if (cam.wide) Gyro.recenter(); else { cam.yaw = 0; cam.pitch = 0; } camUpdate();
  beginWave(); setState('play');
}
function beginWave() {
  G.roundLen = G.mode === 'solo' ? 40 : 75; G.time = G.roundLen;
  G.spawnT = 0.2; G.keeperT = G.mode === 'solo' ? rand(5, 9) : 16; G.foodT = 0.8; G.event = null; G.eventT = 0;
  G.eventAt = G.mode === 'solo' ? (G.wave >= 2 ? rand(7, 14) : 0) : 20;
  G.shots = []; G.timers = [];
  spawnFood('banana'); spawnFood('banana'); spawnFood(G.wave % 2 ? 'chili' : 'cupcake');
  for (let i = 0; i < 3; i++) { const p = spawnCivilian(); if (!cam.wide) p.th = rand(-cam.half * 0.7, cam.half * 0.7); }
  banner(G.mode === 'solo' ? 'WAVE ' + G.wave : 'FLING!', G.wave === 1 ? 'Tap food to eat. Tap people to ruin their day.' : '', 1700);
  if (G.wave > 1) Sfx.ding();
}
function spawner(dt) {
  const lvl = intensity(), k = cam.wide ? 2.4 : clamp(cam.half / 0.38, 0.8, 2.2), ev = G.event && G.eventT > 0;
  G.spawnT -= dt;
  if (G.spawnT <= 0) {
    G.spawnT = (ev ? G.event.rate : Math.max(0.45, 1.5 - lvl * 0.11)) / Math.pow(k, 0.7) * rand(0.7, 1.3);
    if (liveCount() < Math.min(26, (6 + lvl * 1.6) * k)) { if (ev && G.event.id === 'raid') spawnKeeper(); else spawnCivilian(); }
  }
  if (lvl >= 2) { G.keeperT -= dt; if (G.keeperT <= 0) { G.keeperT = Math.max(3.2, 12 - lvl * 0.9) * rand(0.8, 1.2); spawnKeeper(); } }
  G.foodT -= dt;
  if (G.foodT <= 0) {
    G.foodT = 1.5 / (G.mods.foodRate * (ev && G.event.food || 1)) * rand(0.7, 1.3) / (cam.wide ? 2 : 1);
    if (G.foods.filter((f) => f.vine).length < (cam.wide ? 12 : 5)) spawnFood();
  }
  if (G.eventT > 0) { G.eventT -= dt; if (G.eventT <= 0) G.event = null; }
  else if (G.eventAt > 0 && G.roundLen - G.time >= G.eventAt) {
    G.event = pick(EVENTS.filter((e) => (e.min || 0) <= lvl)); G.eventT = 12; G.eventAt = G.mode === 'solo' ? 0 : G.eventAt + 26;
    banner(G.event.name, G.event.sub, 2200); Sfx.whistle();
  }
}
function update(dt) {
  const sdt = dt * (G.buffs.slow > 0 ? 0.4 : 1);
  G.t += dt; G.time -= dt;
  for (const k in G.buffs) G.buffs[k] = Math.max(0, G.buffs[k] - dt);
  G.nuggetT = Math.max(0, G.nuggetT - dt); G.invuln = Math.max(0, G.invuln - dt); G.stun = Math.max(0, G.stun - dt);
  if (G.combo > 0) { G.comboT -= dt; if (G.comboT <= 0) G.combo = 0; }
  spawner(sdt); updatePeople(sdt); updateShots(dt); updateWorldBits(sdt); updateFx(dt); Room.update(dt);
  if (Input.held && (G.buffs.fever > 0 || (G.gut.length && G.gut[0].def.fx === 'squirt'))) {
    G.sprayT -= dt; if (G.sprayT <= 0) { G.sprayT = 0.075; fling(Input.hx + frand(-8, 8), Input.hy + frand(-8, 8), true); }
  }
  if (G.mode === 'live') Net.tick(dt);
  updateHud();
  if (G.state === 'play' && G.time <= 0) { if (G.mode === 'solo') showBreak(); else endRound(); }
}
function pause() {
  if (G.state !== 'play') return;
  setState('paused'); go('s-pause'); quitArmed(false);
  $('pause-score').textContent = 'Score so far: ' + G.score.toLocaleString() + (G.mode === 'solo' ? ' on wave ' + G.wave : '');
}
function resume() { if (G.state === 'paused') setState('play'); }

// A screen that appears while the player is still mashing the glass stays locked until they have had at least
// minMs to look at it AND have stopped tapping for quietMs. Every tap while locked restarts the quiet timer.
function guardScreen(id, minMs = 1200, quietMs = 550) {
  const sec = $(id), bar = sec.querySelector('.guard i'), t0 = performance.now(); let last = t0;
  sec.classList.add('locked'); sec.guardPoke = () => { last = performance.now(); };
  const tick = () => {
    const now = performance.now(), need = Math.max(t0 + minMs, last + quietMs);
    if (bar) bar.style.transform = 'scaleX(' + clamp(1 - (need - now) / minMs, 0, 1) + ')';
    if (now >= need || sec.hidden) { sec.classList.remove('locked'); sec.guardPoke = null; return; }
    setTimeout(tick, 60);
  };
  tick();
}
function wireGuards() {
  for (const id of ['s-break', 's-over', 's-handoff']) {
    const sec = $(id);
    sec.addEventListener('click', (e) => { if (sec.classList.contains('locked')) { e.stopPropagation(); e.preventDefault(); if (sec.guardPoke) sec.guardPoke(); } }, true);
    sec.addEventListener('pointerdown', () => { if (sec.guardPoke) sec.guardPoke(); }, true);
  }
}
let quitTimer = 0;
function quitArmed(on) {
  const b = $('p-quit'); clearTimeout(quitTimer); b.classList.toggle('sure', on);
  b.textContent = on ? 'Tap again to end this run' : 'Quit to menu';
  if (on) quitTimer = setTimeout(() => quitArmed(false), 3500);
}

// ---------- solo: mutation pick between waves ----------
function showBreak() {
  setState('break'); Sfx.fanfare();
  $('break-title').textContent = 'Wave ' + G.wave + ' survived';
  $('break-sub').textContent = 'Bathroom break. Pick a mutation, then get back out there.';
  const box = $('break-picks'); box.textContent = '';
  const pool = MUTATIONS.filter((m) => (G.taken[m.id] || 0) < (m.max || 99)), picks = [];
  while (picks.length < 3 && pool.length) picks.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
  for (const m of picks) {
    const b = el('button', 'card'); b.type = 'button';
    b.appendChild(el('span', 'ico', m.e)); const tx = el('span'); tx.appendChild(el('h3', '', m.name)); tx.appendChild(el('p', '', m.desc)); b.appendChild(tx);
    b.addEventListener('click', () => { m.apply(G.mods, G); G.taken[m.id] = (G.taken[m.id] || 0) + 1; G.wave++; beginWave(); setState('play'); });
    box.appendChild(b);
  }
  go('s-break'); guardScreen('s-break');
}

// ---------- end of round, per mode ----------
const rankFor = (score) => RANKS.reduce((r, [min, name]) => (score >= min ? name : r), RANKS[0][1]);
function statTiles() {
  const s = G.stats, box = $('over-stats'); box.textContent = '';
  const fav = Object.entries(s.fav).sort((a, b) => b[1] - a[1])[0];
  const rows = [['People ruined', s.hits], ['Flings', s.flung], ['Best combo', s.maxCombo], ['Snacks eaten', s.eaten], ['Glittered', s.glittered], ['Infected', s.infected], ['Shattered', s.frozen], ['Times netted', s.netted], ['Signature move', fav ? fav[0] : 'None']];
  if (s.walls || s.real || s.ledges) rows.push(['Walls redecorated', s.walls], ['Ledges draped', s.ledges], ['Real things hit', s.real]);
  for (const [k, v] of rows) { const d = el('div'); d.appendChild(document.createTextNode(k + ': ')); d.appendChild(el('b', '', String(v))); box.appendChild(d); }
}
function scoreList(listEl, rows) {   // rows: [{name, score, me, note}]
  listEl.textContent = '';
  rows.sort((a, b) => b.score - a.score).forEach((r, i) => {
    const li = el('li', r.me ? 'me' : ''); li.appendChild(el('span', '', (i + 1) + '.'));
    li.appendChild(el('span', 'n', r.name + (r.note ? ' ' + r.note : ''))); li.appendChild(el('span', 'v', r.score.toLocaleString())); listEl.appendChild(li);
  });
}
function endRound() {
  if (G.state === 'over') return;
  setState('over'); G.shots = []; G.timers = [];
  $('over-score').textContent = G.score.toLocaleString(); statTiles(); $('over-list').textContent = '';
  if (G.mode === 'solo') {
    const best = store.get('best', 0), isBest = G.score > best; if (isBest) store.set('best', G.score);
    $('over-title').textContent = 'Caught on wave ' + G.wave; Sfx.sad();
    $('over-sub').textContent = 'Rank: ' + rankFor(G.score) + (isBest ? '. New personal best!' : '. Best: ' + Math.max(best, G.score).toLocaleString());
    $('over-again').textContent = 'Escape again'; show('over-again', true); go('s-over'); guardScreen('s-over'); refreshBest();
  } else if (G.mode === 'party') {
    const P = G.party; P.scores[P.i] = G.score; P.i++; Sfx.fanfare();
    if (P.i < P.names.length) showHandoff();
    else {
      const rows = P.names.map((n, i) => ({ name: n, score: P.scores[i] })), top = [...rows].sort((a, b) => b.score - a.score)[0];
      $('over-title').textContent = top.name + ' wins'; $('over-sub').textContent = 'Crowned ' + rankFor(top.score) + '. Everyone else has to wash their hands.';
      $('over-score').textContent = top.score.toLocaleString(); scoreList($('over-list'), rows);
      $('over-again').textContent = 'Rematch'; go('s-over'); guardScreen('s-over');
    }
  } else { Net.finish(); }
}

// ---------- pass the phone ----------
G.party = { names: ['Monkey 1', 'Monkey 2'], scores: [], i: 0, seed: 1 };
function renderPartyNames() {
  const box = $('party-names'); box.textContent = '';
  G.party.names.forEach((n, i) => {
    const inp = el('input'); inp.type = 'text'; inp.maxLength = 14; inp.value = n; inp.id = 'party-name-' + i; inp.setAttribute('aria-label', 'Player ' + (i + 1) + ' name');
    inp.addEventListener('input', () => { G.party.names[i] = inp.value.trim() || 'Monkey ' + (i + 1); }); box.appendChild(inp);
  });
}
function showHandoff() {
  const P = G.party; setState('menu');
  $('hand-title').textContent = 'Pass the phone to ' + P.names[P.i];
  $('hand-sub').textContent = P.i === 0 ? '75 seconds. No lives. Getting netted costs 500 points.' : 'Score to beat: ' + Math.max(...P.scores.slice(0, P.i)).toLocaleString();
  scoreList($('hand-scores'), P.names.slice(0, P.i).map((n, i) => ({ name: n, score: P.scores[i] })));
  go('s-handoff'); if (P.i > 0) guardScreen('s-handoff');
}
function refreshBest() { const b = store.get('best', 0); $('m-best').textContent = b ? 'Personal best: ' + b.toLocaleString() + ' (' + rankFor(b) + ')' : 'No one has been ruined yet.'; }

function wireMenus() {
  for (const b of document.querySelectorAll('[data-go]')) b.addEventListener('click', () => go(b.dataset.go));
  document.addEventListener('click', (e) => { if (e.target.closest('button')) { Sfx.init(); Sfx.tick(); } }, true);
  $('m-solo').addEventListener('click', () => startGame('solo'));
  $('m-party').addEventListener('click', () => { renderPartyNames(); go('s-party'); });
  $('m-how').addEventListener('click', () => go('s-how'));
  $('m-menu-food').addEventListener('click', () => go('s-food'));
  $('m-style').addEventListener('click', () => Lab.open());
  $('style-back').addEventListener('click', () => { setState('menu'); go('s-menu'); });
  for (const b of document.querySelectorAll('[data-use]')) b.addEventListener('click', () => { Style.set(b.dataset.use); Lab.mark(); toast(Style.names[Style.id] + ' it is. Start a round to play with it.', 2200); });
  $('m-style').textContent = 'Look: ' + Style.names[Style.id];
  $('party-more').addEventListener('click', () => { if (G.party.names.length < 6) { G.party.names.push('Monkey ' + (G.party.names.length + 1)); renderPartyNames(); } });
  $('party-less').addEventListener('click', () => { if (G.party.names.length > 2) { G.party.names.pop(); renderPartyNames(); } });
  $('party-go').addEventListener('click', () => { G.party.scores = []; G.party.i = 0; G.party.seed = 1 + Math.floor(Math.random() * 1e9); G.mode = 'party'; showHandoff(); });
  $('hand-go').addEventListener('click', () => startGame('party', G.party.seed));
  $('b-pause').addEventListener('click', pause);
  $('p-resume').addEventListener('click', resume);
  $('p-quit').addEventListener('click', () => { if ($('p-quit').classList.contains('sure')) { quitArmed(false); toMenu(); } else quitArmed(true); });
  wireGuards();
  for (const [id, name] of Object.entries(Style.names)) {      // change the look without leaving the run
    const b = el('button', 'btn sm cream', name); b.type = 'button'; b.dataset.look = id;
    b.addEventListener('click', () => { Style.set(id); Lab.mark(); });
    $('pause-looks').appendChild(b);
  }
  Lab.mark();
  $('over-menu').addEventListener('click', toMenu);
  $('over-again').addEventListener('click', () => { if (G.mode === 'solo') startGame('solo'); else if (G.mode === 'party') $('party-go').click(); else Net.backToLobby(); });
  const fl = $('food-list');
  for (const f of FOODS) { const d = el('div'); d.appendChild(document.createTextNode(f.e + ' ' + f.food + ' → ')); d.appendChild(el('b', '', f.buff ? BUFF_NAMES[f.buff] : f.poo)); d.appendChild(el('div', 'muted', f.desc)); fl.appendChild(d); }
  refreshBest();
}
function toMenu() {
  if (G.mode === 'solo' && G.state !== 'menu' && G.score > store.get('best', 0)) store.set('best', G.score);   // a run you walk away from still counts
  if (G.mode === 'live') Net.leave(); clearWorld(); G.mode = 'solo'; setState('menu'); go('s-menu'); refreshBest();
}

let lastTs = 0;
function frame(ts) {
  const dt = Math.min(0.05, (ts - lastTs) / 1000 || 0); lastTs = ts;
  pollControls(dt); Gyro.apply(); camUpdate();
  if (G.state === 'play') update(dt); else if (G.state === 'lab') Lab.update(dt);
  render();
  requestAnimationFrame(frame);
}
