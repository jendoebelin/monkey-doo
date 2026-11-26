// ===== 087 lab: the "Pick a look" screen. The same cast, acted out in every art style at once =====
const Lab = {
  cast: [], t: 0, cycle: -1,
  open() {
    G.state = 'lab'; show('hud', false); go('s-style'); this.t = 0; this.cycle = -1;
    this.cast = ['tourist', 'granny', 'keeper', 'clown', 'jogger', 'bride'].map((id, i) => { const p = makePerson(PERSON_BY_ID[id], { th: 0, z: 7, dir: i % 2 ? -1 : 1 }); G.people.pop(); p.alpha = 1; p.slot = i; return p; });
    this.mark();
  },
  mark() {    // keep every look control (menu button, comparison screen, pause screen) showing the current choice
    for (const b of document.querySelectorAll('[data-use]')) { const on = b.dataset.use === Style.id; b.disabled = on; b.textContent = on ? 'In use' : 'Use this'; }
    for (const b of document.querySelectorAll('[data-look]')) { const on = b.dataset.look === Style.id; b.classList.toggle('pink', on); b.classList.toggle('cream', !on); b.setAttribute('aria-pressed', String(on)); }
    $('m-style').textContent = 'Look: ' + Style.names[Style.id];
  },
  // An 8-second loop: stroll, get hit one after another, panic, reset. Each loop shows a different kind of ammo.
  update(dt) {
    G.t += dt; this.t += dt;
    const c = Math.floor(this.t / 8), k = this.t % 8, fresh = c !== this.cycle; this.cycle = c;
    for (const p of this.cast) {
      const f = p.fx;
      if (fresh) { p.state = p.def.threat ? 'hunt' : 'walk'; p.prev = p.state; p.pooed = 0; p.splats = []; p.shield = p.def.shield || 0; p.hit = false; p.sayT = 0; p.hitAt = -9; f.frozen = f.stuck = f.burn = f.sick = f.trip = f.gold = 0; f.glitter = false; }
      const at = 2 + p.slot * 0.5, kind = (c + p.slot) % 5;
      if (!p.hit && k >= at) {
        p.hit = true; p.hitAt = G.t; p.hitSide = p.slot % 2 ? 1 : -1; p.pooed = 1; p.shield = 0; p.prev = p.state; p.state = 'stagger';
        const col = ['#6b3f1d', '#ff4fa3', '#d6401b', '#7fbf2a', '#9fe3ff'][kind]; addSplat(p, col); addSplat(p, col);
        if (kind === 1) f.glitter = true; if (kind === 2) f.burn = 9; if (kind === 3) f.sick = 1; if (kind === 4) f.frozen = 1.4;
        if ((p.slot + c) % 2 === 0) speak(p);
      }
      if (f.frozen > 0) f.frozen -= dt;
      if (p.hit && k >= at + 0.45 && p.state === 'stagger' && f.frozen <= 0) p.state = 'flee';
      const wild = p.state === 'flee' || f.burn > 0, going = p.state !== 'stagger' && f.frozen <= 0;
      p.pk += ((wild ? 1 : 0) - p.pk) * Math.min(1, dt * 9); p.mv += ((going ? 1 : 0) - p.mv) * Math.min(1, dt * 7);
      if (going) p.phase += dt * (p.state === 'flee' ? 15 : 4 + p.v * 5);
      p.sayT -= dt;
    }
  },
  render() {
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0); ctx.clearRect(0, 0, W, H);
    const cr = cv.getBoundingClientRect(), yaw = cam.yaw, hy = cam.hy; cam.yaw = 0;
    for (const row of document.querySelectorAll('.lab-row')) {
      const r = row.getBoundingClientRect(), y0 = r.top - cr.top, h = r.height, st = row.dataset.style; if (h < 30) continue;
      ctx.save(); ctx.beginPath(); ctx.rect(0, y0, W, h); ctx.clip();
      const sky = { cartoon: '#bfeaf0', sign: '#d9dcdf', paper: '#e6d3ab' }[st], floor = { cartoon: '#e8d9a8', sign: '#b9bec4', paper: '#cdb588' }[st];
      ctx.fillStyle = sky; ctx.fillRect(0, y0, W, h); ctx.fillStyle = floor; ctx.fillRect(0, y0 + h * 0.8, W, h * 0.2);
      const z = 1.75 * cam.f / (h * 0.5), n = Math.max(2, Math.min(this.cast.length, Math.floor(W / (h * 0.36))));
      cam.hy = y0 + h * 0.9 - CAM_H * cam.f / z;
      for (let i = 0; i < n; i++) { const p = this.cast[i]; p.z = z; p.th = ((i + 0.5) / n - 0.5) * W / cam.f; drawFigure(p, st); }
      for (let i = 0; i < n; i++) drawBubble(this.cast[i], st, y0 + 62);
      ctx.restore();
    }
    cam.yaw = yaw; cam.hy = hy;
  },
};
