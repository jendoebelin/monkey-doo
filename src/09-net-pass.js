// ===== 09 net + passthrough: live multiplayer, camera passthrough, look-around aiming, boot =====
// All three are optional. If the device or the page can't do one, its switch stays off and the game is unchanged.

// ---------- Live Poo-Off ----------
// Everything travels as "presence" (each player publishes their own name, score and state), so it survives dropped
// messages. Transport is the Claude artifact room when the page is opened from its shared link; otherwise other tabs.
const Net = {
  kind: null, base: null, room: null, bc: null, hb: 0, id: 'p' + Math.random().toString(36).slice(2, 10), code: '', me: {}, peers: [], tabPeers: {},
  roundId: null, zapSeen: {}, zapN: 0, sendT: 0, sent: -1, unsub: null, starting: false,
  async init() {
    try { if (window.claude && window.claude.use) this.base = await window.claude.use('room'); } catch (e) { this.base = null; }
    this.kind = this.base ? 'room' : ('BroadcastChannel' in window ? 'tabs' : null);
    if (!this.kind) { $('m-live').disabled = true; $('m-live-note').textContent = 'Not available in this browser. Pass the Phone works everywhere.'; }
  },
  async open() {
    G.mode = 'live'; go('s-live'); $('live-status').textContent = 'Connecting…'; $('live-peers').textContent = '';
    await this.ready;
    if (G.mode !== 'live') return;
    $('live-name').value = store.get('name', 'Monkey ' + Math.floor(10 + Math.random() * 90));
    $('live-code').value = this.code || store.get('code', '') || Array.from({ length: 4 }, () => 'BCDFGHJKLMNPQRSTVWXZ'[Math.floor(Math.random() * 20)]).join('');
    $('live-status').textContent = this.kind === 'room'
      ? 'Share this page with your friends, then everyone joins the same room code.'
      : 'This copy is not on the shared link, so Live only reaches other tabs in this browser. Open the shared link on each phone, or use Pass the Phone.';
    await this.join($('live-code').value);
  },
  async join(raw) {
    const code = String(raw || '').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 8) || 'park';
    await this.leave(); this.code = code; store.set('code', code.toUpperCase()); $('live-code').value = code.toUpperCase();
    this.me = { n: this.myName(), s: 0, st: 'lobby' }; this.zapSeen = {}; this.peers = [];
    try {
      if (this.kind === 'room') {
        this.room = await this.base.join('doo-' + code);
        this.unsub = this.room.onPeers((ch) => this.onPeers(ch.peers.map((p) => Object.assign({ id: p.peer, me: p.isMe && p.sameTab }, p.presence || {}))), () => this.lost());
        await this.room.presence(this.me);
      } else {
        this.bc = new BroadcastChannel('mdoo-' + code); this.tabPeers = {};
        this.bc.onmessage = (e) => { const m = e.data; if (!m || !m.id || m.id === this.id) return; if (m.bye) delete this.tabPeers[m.id]; else this.tabPeers[m.id] = { p: m.p || {}, seen: Date.now() }; this.tabSync(); };
        this.hb = setInterval(() => { this.post(); this.tabSync(); }, 700); this.post(); this.tabSync();
      }
    } catch (e) { this.lost(); }
  },
  lost() { $('live-status').textContent = 'Could not connect to that room. Pass the Phone still works.'; this.renderLobby(); },
  post() { if (this.bc) try { this.bc.postMessage({ id: this.id, p: this.me }); } catch (e) { /* closed */ } },
  tabSync() {
    const now = Date.now(); for (const k in this.tabPeers) if (now - this.tabPeers[k].seen > 2600) delete this.tabPeers[k];
    this.onPeers([Object.assign({ id: this.id, me: true }, this.me)].concat(Object.entries(this.tabPeers).map(([id, v]) => Object.assign({ id, me: false }, v.p))));
  },
  set(patch) {
    Object.assign(this.me, patch);
    if (this.room) this.room.presence(patch).catch(() => {}); else if (this.bc) { this.post(); this.tabSync(); }
  },
  myName() { const n = ($('live-name').value || '').trim().slice(0, 16) || 'Monkey'; store.set('name', n); return n; },
  async leave() {
    if (this.unsub) { try { this.unsub(); } catch (e) { /* gone */ } this.unsub = null; }
    if (this.room) { try { await this.room.leave(); } catch (e) { /* gone */ } this.room = null; }
    if (this.bc) { try { this.bc.postMessage({ id: this.id, bye: true }); this.bc.close(); } catch (e) { /* gone */ } this.bc = null; }
    clearInterval(this.hb); this.peers = []; this.starting = false;
  },
  // Everything other players send is untrusted: coerce it before use and only ever render it as text.
  clean(p) {
    return { id: String(p.id), me: !!p.me, name: String(p.n || 'Monkey').slice(0, 16), score: Math.max(0, Math.min(9e7, Number(p.s) || 0)), st: ['lobby', 'play', 'done'].includes(p.st) ? p.st : 'lobby',
      r: p.r && typeof p.r === 'object' ? { id: String(p.r.id || ''), seed: (Number(p.r.seed) || 1) >>> 0, at: Number(p.r.at) || 0 } : null,
      z: p.z && typeof p.z === 'object' ? { n: Number(p.z.n) || 0, to: String(p.z.to || '') } : null };
  },
  onPeers(raw) {
    this.peers = raw.map((p) => this.clean(p));
    const mine = this.peers.find((p) => p.me); const myId = mine ? mine.id : this.id;
    for (const p of this.peers) {
      if (p.me) continue;
      if (p.z) { const seen = this.zapSeen[p.id]; this.zapSeen[p.id] = p.z.n; if (seen !== undefined && p.z.n > seen && (p.z.to === myId || p.z.to === '*') && G.state === 'play' && G.mode === 'live') { smearScreen(5); Sfx.splat(); Sfx.fart(); toast(p.name + ' smeared your screen!', 1600); } }
      else if (this.zapSeen[p.id] === undefined) this.zapSeen[p.id] = 0;
      if (p.r && p.r.id && p.r.id !== this.roundId && p.st === 'play' && G.mode === 'live' && G.state === 'menu' && !this.starting && Math.abs(Date.now() - p.r.at) < 15000) this.begin(p.r);
    }
    if (G.mode === 'live') { if (G.state === 'over') this.renderResults(); else if (G.state === 'menu') this.renderLobby(); }
  },
  renderLobby() {
    const ul = $('live-peers'); ul.textContent = '';
    for (const p of this.peers) { const li = el('li', p.me ? 'me' : ''); li.appendChild(el('span', 'n', p.name + (p.me ? ' (you)' : ''))); li.appendChild(el('span', 'v', p.st === 'play' ? 'flinging' : p.st === 'done' ? p.score.toLocaleString() : 'ready')); ul.appendChild(li); }
    const busy = this.peers.some((p) => !p.me && p.st === 'play');
    $('live-go').disabled = !this.peers.length || busy;
    $('live-go').textContent = busy ? 'Round in progress…' : this.peers.length > 1 ? 'Start round for all ' + this.peers.length : 'Start (waiting for friends)';
  },
  host() { const r = { id: Math.random().toString(36).slice(2, 9), seed: 1 + Math.floor(Math.random() * 4e9), at: Date.now() }; this.begin(r); },
  begin(r) {
    this.roundId = r.id; this.starting = true; this.sent = -1; this.set({ n: this.myName(), s: 0, st: 'play', r, z: { n: this.zapN, to: '' } });
    go(null); banner('GET READY', 'Live Poo-Off starts in 3…', 2400); Sfx.whistle();
    setTimeout(() => { this.starting = false; if (G.mode === 'live' && G.state === 'menu') startGame('live', r.seed); }, 2500);
  },
  tick(dt) {
    this.sendT -= dt;
    if (this.sendT <= 0 && this.sent !== G.score) { this.sendT = 0.35; this.sent = G.score; this.set({ s: G.score }); }
    const b = $('board'), rows = this.peers.filter((p) => p.st !== 'lobby').map((p) => ({ name: p.name, score: p.me ? G.score : p.score, me: p.me })).sort((a, c) => c.score - a.score).slice(0, 5);
    const key = rows.map((r) => r.name + r.score).join('|');
    if (key !== this.boardKey) { this.boardKey = key; b.textContent = ''; for (const r of rows) b.appendChild(el('div', r.me ? 'me' : '', r.name + '  ' + r.score.toLocaleString())); }
  },
  zap() {   // reward for a big combo: smear the leader's screen (or everyone's, if you are the leader)
    const others = this.peers.filter((p) => !p.me && p.st === 'play'); if (!others.length) return;
    const top = others.sort((a, b) => b.score - a.score)[0]; this.zapN++;
    this.set({ z: { n: this.zapN, to: top.score > G.score ? top.id : '*' } }); floatText(W / 2, H * 0.3, top.score > G.score ? 'SMEARED ' + top.name + '!' : 'SMEARED EVERYONE!', '#ff4fa3', 22);
  },
  finish() { this.set({ s: G.score, st: 'done' }); Sfx.fanfare(); $('over-again').textContent = 'Back to lobby'; this.renderResults(); go('s-over'); guardScreen('s-over'); },
  renderResults() {
    const rows = this.peers.filter((p) => p.st !== 'lobby' || p.me).map((p) => ({ name: p.name, score: p.me ? G.score : p.score, me: p.me, note: p.st === 'play' && !p.me ? '(still flinging)' : '' }));
    if (!rows.length) rows.push({ name: this.me.n || 'You', score: G.score, me: true });
    const waiting = rows.some((r) => r.note), top = [...rows].sort((a, b) => b.score - a.score)[0];
    $('over-title').textContent = waiting ? 'Time!' : top.me ? 'You win!' : top.name + ' wins';
    $('over-sub').textContent = waiting ? 'Waiting for the last few flings to land.' : rows.length > 1 ? 'Crowned ' + rankFor(top.score) + '.' : 'You were the only monkey here. Still counts.';
    $('over-score').textContent = G.score.toLocaleString(); scoreList($('over-list'), rows);
  },
  backToLobby() { clearWorld(); setState('menu'); this.set({ st: 'lobby', r: null }); go('s-live'); this.renderLobby(); },
};
function onComboMilestone(n) { if (G.mode === 'live' && n >= 6) Net.zap(); }

// ---------- camera passthrough ----------
const Pass = {
  on: false, stream: null,
  async enable() {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw new Error('no camera api');
    const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 } }, audio: false });
    const v = $('cam'); v.srcObject = s; v.hidden = false; try { await v.play(); } catch (e) { /* will start on next tap */ }
    this.stream = s; this.on = true;
  },
  disable() { if (this.stream) for (const t of this.stream.getTracks()) t.stop(); this.stream = null; this.on = false; const v = $('cam'); v.srcObject = null; v.hidden = true; },
};

// ---------- look-around aiming (motion sensors) ----------
// Works out where the back of the phone is pointing, so it behaves the same in portrait and landscape.
const Gyro = {
  on: false, yaw: 0, pitch: 0, zero: 0, got: false,
  onEvent(e) {
    if (e.alpha === null || e.beta === null || e.gamma === null) return;
    const a = e.alpha * Math.PI / 180, b = e.beta * Math.PI / 180, g = e.gamma * Math.PI / 180;
    const ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b), cg = Math.cos(g), sg = Math.sin(g);
    const fx = -(cg * sa * sb + ca * sg), fy = ca * cg * sb - sa * sg, fz = -cb * cg;
    const yaw = Math.atan2(fx, fy), pitch = Math.asin(clamp(fz, -1, 1));
    if (!Gyro.got) { Gyro.yaw = yaw; Gyro.pitch = pitch; Gyro.got = true; }
    else { Gyro.yaw += angDiff(yaw, Gyro.yaw) * 0.35; Gyro.pitch += (pitch - Gyro.pitch) * 0.35; }
  },
  async enable() {
    if (!('DeviceOrientationEvent' in window)) throw new Error('no motion api');
    if (typeof DeviceOrientationEvent.requestPermission === 'function') { const r = await DeviceOrientationEvent.requestPermission(); if (r !== 'granted') throw new Error('denied'); }
    this.got = false; window.addEventListener('deviceorientation', this.onEvent);
    await new Promise((res) => setTimeout(res, 1100));
    if (!this.got) { window.removeEventListener('deviceorientation', this.onEvent); throw new Error('no motion data'); }
    this.on = true; cam.wide = true; this.recenter();
  },
  disable() { window.removeEventListener('deviceorientation', this.onEvent); this.on = false; cam.wide = false; cam.yaw = 0; cam.pitch = 0; },
  recenter() { this.zero = this.yaw; },
  apply() { if (this.on) { cam.yaw = angDiff(this.yaw, this.zero); cam.pitch = clamp(this.pitch, -0.5, 0.6); } },
};

function wireToggles() {
  const tog = (id, noteId, obj, okText, failText) => {
    const b = $(id); let busy = false;
    b.addEventListener('click', async () => {
      if (busy) return; busy = true;
      if (obj.on) obj.disable();
      else {
        try { await obj.enable(); $(noteId).textContent = okText; }
        catch (e) { obj.disable(); $(noteId).textContent = failText; toast(failText); }
      }
      sync(); busy = false;
    });
  };
  // The three switches depend on each other (room targets needs the camera), so always show what is really on.
  const sync = () => {
    if (Room.on && !Pass.on) Room.disable();
    $('t-cam').setAttribute('aria-pressed', String(Pass.on)); $('t-gyro').setAttribute('aria-pressed', String(Gyro.on)); $('t-room').setAttribute('aria-pressed', String(Room.on));
  };
  tog('t-room', 't-room-note', Room, 'On. Walls smear and ledges catch drips right away. Object spotting is a one-time 20 MB download.', 'Room targets need the passthrough camera, which is not available in this view.');
  tog('t-cam', 't-cam-note', Pass, 'On. The park is now wherever you are standing.', 'No camera available in this view. Playing in the cartoon park.');
  tog('t-gyro', 't-gyro-note', Gyro, 'On. Hold the phone up like a camera and turn around.', 'No motion sensors available in this view. Aim by tapping.');
  $('t-snd').addEventListener('click', () => { Sfx.on = !Sfx.on; store.set('snd', Sfx.on); $('t-snd').setAttribute('aria-pressed', String(Sfx.on)); if (Sfx.on) { Sfx.init(); Sfx.fart(); } });
  $('t-snd').setAttribute('aria-pressed', String(Sfx.on));
  $('m-live').addEventListener('click', () => Net.open());
  $('live-join').addEventListener('click', () => Net.join($('live-code').value));
  $('live-name').addEventListener('change', () => Net.set({ n: Net.myName() }));
  $('live-go').addEventListener('click', () => Net.host());
  $('live-back').addEventListener('click', toMenu);
}

function boot() {
  resize(); window.addEventListener('resize', resize);
  if (window.ResizeObserver) new ResizeObserver(resize).observe(cv);
  wireMenus(); wireToggles(); Net.ready = Net.init();
  window.MonkeyDoo = { G, cam, FOODS, PEOPLE, spawnFood, digest, makePerson, FOOD_BY_ID, PERSON_BY_ID, spawnKeeper, fling, personBox, Net, Input, Gyro, Pass, Room, Lab, Style, step: (dt) => { if (G.state === 'play') update(dt); }, render, startGame, endRound, actAt };   // for tinkering and tests
  document.addEventListener('visibilitychange', () => { if (document.hidden && G.mode !== 'live') pause(); });
  requestAnimationFrame(frame);
}
const hot = window.claude && window.claude.hot;
if (hot && hot.ready) hot.ready(boot); else boot();
