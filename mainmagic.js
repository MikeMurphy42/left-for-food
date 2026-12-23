'use strict';
// MAIN MAGIC: permanent weapon slots (bolt, voltage, lightning, fireball, implosion, explosion).
// The equipped one auto-casts when its own cooldown is ready. Tap MAGIC (or Q/E) to swap to the next one you own;
// a swap to a ready weapon fires it at once, so cycling weapons = faster casting. Unlock + level them in the shop (MAIN tab).
(function () {
  const W = {
    bolt: {nm: 'Magic Bolt', cd: .55, dmg: 14, col: '#c9a0ff', ic: 'i_orbit_spears', price: 0, ds: 'Fast glowing bolt at the nearest zombie. Lv3 and Lv5 add a bolt.'},
    voltage: {nm: 'Voltage', cd: 2.2, dmg: 34, col: '#7be8ff', ic: 'i_lightning', price: 150, ds: 'A piercing laser beam that cuts through every zombie in a line.'},
    lightning: {nm: 'Lightning', cd: 1.3, dmg: 26, col: '#ffe96b', ic: 'lightning_a', price: 200, ds: 'Chain lightning that jumps from zombie to zombie.'},
    fireball: {nm: 'Fireball', cd: 1.9, dmg: 40, col: '#ff8a3d', ic: 'i_pipe_bomb', price: 250, ds: 'A slow fireball that explodes and sets zombies on fire.'},
    implosion: {nm: 'Implosion', cd: 4.6, dmg: 8, col: '#a35bff', ic: 'i_perk_magnet', price: 350, ds: 'A black vortex that drags zombies into a pile. Follow it with Explosion!'},
    explosion: {nm: 'Explosion', cd: 3.4, dmg: 70, col: '#ff5a3a', ic: 'i_perk_damage', price: 350, ds: 'A huge blast on the thickest crowd. 50% stronger right after an Implosion.'},
  };
  const ORDER = ['bolt', 'voltage', 'lightning', 'fireball', 'implosion', 'explosion'];
  window.MAINMAGIC = W;
  if (!save.mw) save.mw = {bolt: 1}; if (!save.mw.bolt) save.mw.bolt = 1;
  const lvl = k => save.mw[k] || 0, own = () => ORDER.filter(k => lvl(k) > 0);
  const dmgOf = k => W[k].dmg * (1 + .25 * (lvl(k) - 1)) * (P.dmgM || 1) * (1 + .1 * (save.PK ? save.PK.magic || 0 : 0));
  const cdOf = k => W[k].cd * (1 - .03 * Math.min(4, lvl(k) - 1)) * (1 - .02 * (save.PK ? save.PK.cd || 0 : 0));
  let cur = ORDER.includes(save.mwCur) && lvl(save.mwCur) ? save.mwCur : 'bolt';
  let cds = {}, lock = 0, shots = [], beams = [], vort = [], lastImplo = -9, tmr = {};
  const live = () => Zs.filter(z => !z.dead && Math.abs(z.x - P.x) < 640 && Math.abs(z.y - P.y) < 400);
  const org = () => ({x: P.x, y: P.y - 46});
  function nearest(zs) { let b = null, bd = 1e12; for (const z of zs) { const d = (z.x - P.x) ** 2 + (z.y - P.y) ** 2; if (d < bd) { bd = d; b = z; } } return b; }
  function densest(zs, r) { let b = null, bn = -1; for (const z of zs) { let n = 0; for (const o of zs) if ((o.x - z.x) ** 2 + (o.y - z.y) ** 2 < r * r) n++; if (n > bn) { bn = n; b = z; } } return b; }
  const cen = z => ({x: z.x, y: z.y - 26});

  function cast(k) {
    const zs = live(); if (!zs.length) return false;
    const o = org(), L = lvl(k), d = dmgOf(k);
    if (k === 'bolt') {
      const t = cen(nearest(zs)), a0 = Math.atan2(t.y - o.y, t.x - o.x), n = 1 + (L >= 3) + (L >= 5);
      for (let i = 0; i < n; i++) { const a = a0 + (i - (n - 1) / 2) * .16; shots.push({k, x: o.x, y: o.y, vx: Math.cos(a) * 640, vy: Math.sin(a) * 640, t: 0, life: 1.1, dmg: d, col: W.bolt.col, r: 10}); }
      sfx('zap', .22); fx({k: 'glow', x: o.x, y: o.y, s: 70, d: .15, col: 'rgba(200,150,255,1)'});
    } else if (k === 'fireball') {
      const t = cen(nearest(zs)), a = Math.atan2(t.y - o.y, t.x - o.x);
      shots.push({k, x: o.x, y: o.y, vx: Math.cos(a) * 380, vy: Math.sin(a) * 380, t: 0, life: 1.6, dmg: d, col: W.fireball.col, r: 16, rad: 95 + 8 * L});
      sfx('whoosh', .35);
    } else if (k === 'voltage') {
      const t = cen(nearest(zs)), a = Math.atan2(t.y - o.y, t.x - o.x), ca = Math.cos(a), sa = Math.sin(a), len = 640;
      for (const z of Zs) { if (z.dead) continue; const px = z.x - o.x, py = z.y - 26 - o.y, tt = px * ca + py * sa; if (tt < 0 || tt > len) continue; const dd = Math.abs(-px * sa + py * ca); if (dd < z.r + 16 + 3 * L) { hitZ(z, d, {stun: .25}, ca * 60, sa * 60); sparks(z.x, z.y - 26, 4, 'rgba(140,240,255,1)', 260); } }
      beams.push({x: o.x, y: o.y, a, len, t: 0, d: .28, col: W.voltage.col, w: 16 + 3 * L}); sfx('zap', .5); shake(.15);
    } else if (k === 'lightning') {
      let z = nearest(zs), pts = [o], hit = new Set(), pulled = G.t - lastImplo < 2.5, n = 4 + L + (pulled ? 3 : 0), x = o.x, y = o.y;
      for (let i = 0; i < n && z; i++) { const c = cen(z); pts.push(c); hit.add(z); hitZ(z, d * (1 - .06 * i), {stun: .15}, 0, 0); sparks(c.x, c.y, 4, 'rgba(255,240,140,1)', 240); let nx = null, bd = (pulled ? 270 : 210) ** 2; for (const q of Zs) { if (q.dead || hit.has(q)) continue; const dd = (q.x - z.x) ** 2 + (q.y - z.y) ** 2; if (dd < bd) { bd = dd; nx = q; } } z = nx; }
      beams.push({pts, t: 0, d: .3, col: W.lightning.col, bolt: 1}); sfx('zap', .45);
    } else if (k === 'implosion') {
      const t = densest(zs, 170), c = cen(t); vort.push({x: c.x, y: c.y, t: 0, d: .9, r: 250 + 15 * L, dmg: d}); lastImplo = G.t; sfx('level', .35); shake(.2);
      fx({k: 'glow', x: c.x, y: c.y, s: 260, d: .5, col: 'rgba(150,70,255,1)'});
    } else if (k === 'explosion') {
      const t = densest(zs, 150), c = cen(t), combo = G.t - lastImplo < 3.2, m = combo ? 1.5 : 1;
      boom(c.x, c.y, (130 + 10 * L) * (combo ? 1.2 : 1), d * m, {big: true, noScorch: false}); exps.push({x: c.x, y: c.y, r: (130 + 10 * L) * (combo ? 1.2 : 1), t: 0, d: .5});
      if (combo) { textFx(c.x, c.y - 70, 'COMBO!', '#ffdd55', 26); lastImplo = -9; }
    }
    return true;
  }
  function tryCast(k) { if ((cds[k] || 0) > 0 || lock > 0) return false; if (!cast(k)) return false; window.__castT = .42; if (lastK && lastK !== k && G.t - lastT < 2.5) { if (!(weave > 0)) textFx(P.x, P.y - 120, 'SPELL WEAVE', '#ffe0ff', 17); weave = 3; } lastK = k; lastT = G.t; cds[k] = cdOf(k); lock = .16; if (typeof P !== 'undefined') P.aimT = .15; return true; }

  const _u = update;
  update = function (dt) {
    _u(dt);
    if (G.state !== 'play') return;
    for (const k of ORDER) if (cds[k] > 0) cds[k] -= dt; if (lock > 0) lock -= dt;
    tryCast(cur);
    for (let i = shots.length - 1; i >= 0; i--) {
      const s = shots[i]; s.t += dt; s.x += s.vx * dt; s.y += s.vy * dt; let dead = s.t > s.life;
      if (!dead) for (const z of Zs) { if (z.dead) continue; const dx = z.x - s.x, dy = z.y - 26 - s.y; if (dx * dx + dy * dy < (z.r + s.r) ** 2) { if (s.k === 'fireball') { boom(s.x, s.y, s.rad, s.dmg * (z.slow > 0 ? 1.25 : 1), {small: false, noScorch: true}); stBlast(s.x, s.y, s.rad, {fire: 1}); } else { hitZ(z, s.dmg, null, s.vx * .05, s.vy * .05); sparks(s.x, s.y, 5, 'rgba(210,160,255,1)', 220); } dead = true; break; } }
      if (dead && s.k === 'fireball' && s.t > s.life) boom(s.x, s.y, s.rad, s.dmg * .6, {small: true});
      if (dead) shots.splice(i, 1); else if (s.k === 'fireball' && Math.random() < .6) fx({k: 'spk', x: s.x, y: s.y, vx: R(-40, 40), vy: R(-40, 40), d: R(.2, .35), col: 'rgba(255,150,60,1)'});
    }
    for (let i = beams.length - 1; i >= 0; i--) { beams[i].t += dt; if (beams[i].t > beams[i].d) beams.splice(i, 1); }
    for (let i = vort.length - 1; i >= 0; i--) {
      const v = vort[i]; v.t += dt;
      for (const z of Zs) { if (z.dead) continue; const dx = v.x - z.x, dy = v.y - 26 - z.y, dd = Math.hypot(dx, dy); if (dd < v.r && dd > 4) { const f = Math.min(dd, 620 * dt * (1 - dd / v.r * .4)); z.x += dx / dd * f; z.y += dy / dd * f; z.vx *= .5; z.vy *= .5; } }
      if (!v.hit && v.t > v.d * .5) { v.hit = 1; for (const z of Zs) if (!z.dead && Math.hypot(z.x - v.x, z.y - 26 - v.y) < v.r) hitZ(z, v.dmg, {slow: 1.2}, 0, 0, true); }
      if (v.t > v.d) vort.splice(i, 1);
    }
  };

  // ---- SPELL TEAMWORK: works between every spell, fusion, ammo, bomb and Main Magic (they all just set statuses on zombies)
  const near = (z, r, f) => { for (const q of Zs) if (q !== z && !q.dead && (q.x - z.x) ** 2 + (q.y - z.y) ** 2 < r * r) f(q); };
  const pop = (z, txt, col) => { if (txt) textFx(z.x, z.y - 70, txt, col || '#fff', 15); };
  let weave = 0, lastK = '', lastT = -9;
  const _zh = zHit;
  zHit = function (z, dmg, kx, ky, tag) {
    if (!z.dead && G.state === 'play') {
      const ready = !(z.cx > 0); let m = 1, label = '', col = '#fff';
      if (z.stun > 0) m *= 1.2;                                                   // 1 shocked zombies conduct: +20% from everything
      if (z.burn > 0 && z.psn > 0) { m *= 1.25; }                                 // 2 toxic fumes burn hotter
      if (z.frz > 0 && dmg >= 30) { m *= 1.4; z.frz = 0; if (ready) { label = 'SHATTER'; col = '#bfefff'; sparks(z.x, z.y - 30, 10, 'rgba(190,240,255,1)', 300); z.cx = .8; } } // 3 heavy hit shatters ice
      if (z.frz > 0 && z.stun > 0 && ready) { m *= 1.3; z.cx = .8; label = 'SUPERCONDUCT'; col = '#9fe8ff'; let t = null, bd = 130 * 130; near(z, 130, q => { const dd = (q.x - z.x) ** 2 + (q.y - z.y) ** 2; if (dd < bd) { bd = dd; t = q; } }); if (t) { t.stun = Math.max(t.stun || 0, .6); fx({k: 'glow', x: t.x, y: t.y - 30, s: 60, d: .2, col: 'rgba(140,230,255,1)'}); t.hp -= dmg * .4; t.flash = .1; } } // 4 frozen+shocked
      if (z.slow > 0 && z.burn > 0 && ready) { z.slow = 0; z.burn = 0; z.cx = 1; label = 'STEAM'; col = '#dfe9f2'; near(z, 70, q => { q.hp -= 14 * (P.dmgM || 1); q.flash = .1; }); puffSmoke(z.x, z.y - 20, 2, false); } // 5 cold meets fire
      if (z.burn > 0 && z.stun > 0 && ready) { z.cx = 1; label = 'OVERLOAD'; col = '#ffd24d'; boom(z.x, z.y - 20, 70, 26 * (P.dmgM || 1), {small: true, noScorch: true, hurtP: false}); } // 6 fire + shock pops
      if (z.psn > 0 && z.stun > 0 && ready && !z.nv) { z.nv = 1; z.stun += .4; label = 'NERVE TOXIN'; col = '#9bff7a'; } // 7 poison + shock paralyses longer
      if (z.slow > 0) m *= 1.1;                                                   // 8 slowed zombies are easy targets
      if (weave > 0) m *= 1.15;                                                   // 9 Spell Weave
      if (label) pop(z, label, col);
      dmg *= m;
    }
    const r = _zh(z, dmg, kx, ky, tag);
    if (z.hp <= 0 && !z._dh && G.state === 'play') {
      z._dh = 1;
      if (z.burn > 0) { near(z, 115, q => { q.burn = Math.max(q.burn || 0, 1.8); q.burnD = Math.max(q.burnD || 0, 8); }); fx({k: 'ring', x: z.x, y: z.y, r0: 20, r1: 115, d: .35, col: 'rgba(255,140,50,.8)'}); }                 // 10 burning corpses spread fire
      if (z.psn > 0) near(z, 105, q => { q.psn = Math.max(q.psn || 0, 2.5); q.psnD = Math.max(q.psnD || 0, 6); });                                                                                                   // 11 poison cloud spreads
      if (z.frz > 0) near(z, 105, q => { q.slow = Math.max(q.slow || 0, 1.6); });                                                                                                                                      // 12 frozen death chills neighbours
      if (z.stun > 0) { let t = null, bd = 140 * 140; near(z, 140, q => { const dd = (q.x - z.x) ** 2 + (q.y - z.y) ** 2; if (dd < bd) { bd = dd; t = q; } }); if (t) { t.stun = Math.max(t.stun || 0, .5); t.hp -= 22 * (P.dmgM || 1); t.flash = .1; fx({k: 'glow', x: t.x, y: t.y - 30, s: 70, d: .2, col: 'rgba(255,240,140,1)'}); } } // 13 shocked death arcs onward
      if (z.slow > 0 && z.burn > 0) near(z, 60, q => { q.slow = Math.max(q.slow || 0, .8); });
    }
    return r;
  };
  // 14 every explosion (bombs, spells, fusions) is stronger on a flammable or gassy crowd
  const _bm = boom;
  boom = function (x, y, r, dmg, o) {
    let nb = 0, np = 0, ns = 0;
    for (const z of Zs) if (!z.dead && (z.x - x) ** 2 + (z.y - y) ** 2 < r * r) { if (z.burn > 0) nb++; if (z.psn > 0) np++; if (z.slow > 0 || z.frz > 0) ns++; }
    if (nb >= 3) dmg *= 1.3; if (np >= 3) dmg *= 1.25; if (ns >= 4) dmg *= 1.2;   // burning crowd, gas, packed-together crowd
    if (np >= 3 && nb >= 1 && !(o && o.small)) { dmg *= 1.2; textFx(x, y - 80, 'GAS IGNITES', '#ffb35a', 16); }
    return _bm(x, y, r, dmg, o);
  };
  let spT = 0;
  const _u2 = update;
  update = function (dt) {
    _u2(dt);
    if (G.state !== 'play') return;
    if (weave > 0) weave -= dt;
    for (const z of Zs) if (z.cx > 0) z.cx -= dt;
    spT -= dt; if (spT > 0) return; spT = .5;                                          // 15 live fire spreads between close neighbours
    let n = 0;
    for (const z of Zs) { if (z.dead || !(z.burn > .6) || ++n > 25) continue; near(z, 75, q => { if (!(q.burn > 0) && Math.random() < .35) { q.burn = 1.8; q.burnD = Math.max(q.burnD || 0, 8); fx({k: 'glow', x: q.x, y: q.y - 30, s: 60, d: .25, col: 'rgba(255,140,50,1)'}); } }); }
    n = 0;
    for (const z of Zs) { if (z.dead || !(z.psn > .6) || ++n > 20) continue; near(z, 55, q => { if (!(q.psn > 0) && Math.random() < .2) { q.psn = 1.6; q.psnD = Math.max(q.psnD || 0, 5); } }); } // 16 poison creeps through a pack
  };
  const _nr = newRun; newRun = function () { _nr.apply(this, arguments); cds = {}; shots = []; beams = []; vort = []; lock = 0; lastImplo = -9; if (!own().includes(cur)) cur = 'bolt'; magicBtn(); };

  const _da = drawAbilFx;
  drawAbilFx = function () {
    _da();
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (const v of vort) { const u = v.t / v.d, r = v.r * (1 - .75 * u * u); for (let j = 0; j < 3; j++) { ctx.globalAlpha = .5 * (1 - u * .5); ctx.strokeStyle = j % 2 ? '#d9b0ff' : '#8a4bff'; ctx.lineWidth = 5; ctx.beginPath(); ctx.ellipse(v.x, v.y, r * (1 - j * .25), r * (1 - j * .25) * .72, G.t * (6 + j) * (j % 2 ? 1 : -1) * .5, 0, 4.4); ctx.stroke(); } const g = ctx.createRadialGradient(v.x, v.y, 0, v.x, v.y, r * .5); g.addColorStop(0, 'rgba(255,255,255,.7)'); g.addColorStop(1, 'rgba(120,50,255,0)'); ctx.globalAlpha = .8; ctx.fillStyle = g; ctx.fillRect(v.x - r, v.y - r, r * 2, r * 2); }
    for (const s of shots) { const g = ctx.createRadialGradient(s.x, s.y, 0, s.x, s.y, s.r * 2.6); g.addColorStop(0, '#fff'); g.addColorStop(.35, s.col); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.globalAlpha = 1; ctx.fillStyle = g; ctx.fillRect(s.x - s.r * 3, s.y - s.r * 3, s.r * 6, s.r * 6); const m = Math.hypot(s.vx, s.vy); ctx.globalAlpha = .45; ctx.strokeStyle = s.col; ctx.lineWidth = s.r; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(s.x, s.y); ctx.lineTo(s.x - s.vx / m * s.r * 3.5, s.y - s.vy / m * s.r * 3.5); ctx.stroke(); }
    for (const b of beams) {
      const u = b.t / b.d, al = 1 - u; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      if (b.bolt) { for (const pass of [[b.col, 10], ['#fff', 3]]) { ctx.globalAlpha = al; ctx.strokeStyle = pass[0]; ctx.lineWidth = pass[1] * al + 1; ctx.beginPath(); for (let i = 0; i < b.pts.length - 1; i++) { const p = b.pts[i], q = b.pts[i + 1], n = 7; if (!i) ctx.moveTo(p.x, p.y); for (let j = 1; j <= n; j++) { const f = j / n, jx = j < n ? (Math.random() - .5) * 26 : 0, jy = j < n ? (Math.random() - .5) * 26 : 0; ctx.lineTo(p.x + (q.x - p.x) * f + jx, p.y + (q.y - p.y) * f + jy); } } ctx.stroke(); } }
      else { const ex = b.x + Math.cos(b.a) * b.len, ey = b.y + Math.sin(b.a) * b.len; for (const pass of [[b.col, b.w * 1.8, .4], [b.col, b.w, .8], ['#fff', b.w * .35, 1]]) { ctx.globalAlpha = al * pass[2]; ctx.strokeStyle = pass[0]; ctx.lineWidth = pass[1] * (.5 + .5 * al); ctx.beginPath(); ctx.moveTo(b.x, b.y); ctx.lineTo(ex, ey); ctx.stroke(); } }
    }
    ctx.restore();
  };


  // ===== GEMINI SPELL ART (LFF_Magic_FX_v1): sprites drawn over the glow =====
  const FXR = [[0, 0, 135, 131], [137, 0, 140, 138], [279, 0, 169, 156], [450, 0, 173, 174], [625, 0, 178, 179], [805, 0, 178, 178], [985, 0, 136, 176], [1123, 0, 171, 179], [0, 181, 163, 178], [165, 181, 179, 178], [346, 181, 151, 151], [499, 181, 174, 173], [675, 181, 170, 173], [847, 181, 144, 146], [993, 181, 172, 165], [1167, 181, 172, 176], [0, 361, 138, 141], [140, 361, 165, 163], [307, 361, 183, 179], [492, 361, 171, 169], [665, 361, 156, 157], [823, 361, 156, 157], [981, 361, 156, 157], [1139, 361, 156, 165], [0, 542, 156, 165], [158, 542, 114, 117], [274, 542, 150, 155], [426, 542, 147, 150], [575, 542, 128, 130], [705, 542, 147, 152], [854, 542, 164, 163]];
  const FXI = new Image(); let fxOk = false; FXI.onload = () => { fxOk = true; };
  FXI.src = (/github\.io|localhost|127\.0\.0\.1/.test(location.host) ? '' : 'https://mikemurphy42.github.io/left-for-food/') + 'art/gem/LFF_Magic_FX_v1.webp';
  const spr = (i, x, y, size, rot, al) => { if (!fxOk) return; const r = FXR[i]; if (!r) return; const sc = size / Math.max(r[2], r[3]); ctx.save(); ctx.translate(x, y); if (rot) ctx.rotate(rot); ctx.globalAlpha = al == null ? 1 : al; ctx.drawImage(FXI, r[0], r[1], r[2], r[3], -r[2] * sc / 2, -r[3] * sc / 2, r[2] * sc, r[3] * sc); ctx.restore(); };
  const exps = [];
  const _fxu = update; update = function (dt) { _fxu(dt); for (let i = exps.length - 1; i >= 0; i--) { exps[i].t += dt; if (exps[i].t > exps[i].d) exps.splice(i, 1); } };
  const _da2 = drawAbilFx;
  drawAbilFx = function () {
    _da2();
    if (!fxOk) return;
    for (const v of vort) { const u = v.t / v.d, r = v.r * (1 - .75 * u * u); spr(13 + (u > .66 ? 2 : u > .33 ? 1 : 0), v.x, v.y, r * 2.1, G.t * 5, .85 * (1 - u * .4)); }
    for (const s of shots) { if (s.k === 'bolt') spr((s.t * 14 | 0) % 3, s.x, s.y, 56, s.t * 8, 1); else if (s.k === 'fireball') spr(10 + ((s.t * 10 | 0) % 3), s.x, s.y, 110, Math.atan2(s.vy, s.vx) + .75, 1); }
    for (const e of exps) { const u = e.t / e.d, f = 16 + Math.min(3, u * 4 | 0); spr(f, e.x, e.y, e.r * (1.5 + .5 * u), 0, 1 - u * u); }
  };

  // MAJIK GAMES brand mark on the menu
  (function () { const m = document.getElementById('menu'); if (!m || document.getElementById('majikMark')) return; const a = document.createElement('a'); a.id = 'majikMark'; a.href = 'https://majikhub.github.io/'; a.target = '_blank'; a.rel = 'noopener'; a.style.cssText = 'position:absolute;left:50%;bottom:6px;transform:translateX(-50%);opacity:.9;z-index:2'; const i = document.createElement('img'); i.alt = 'MAJIK GAMES'; i.style.cssText = 'height:46px;width:auto;display:block'; i.src = (/github\\.io|localhost|127\\.0\\.0\\.1/.test(location.host) ? '' : 'https://mikemurphy42.github.io/left-for-food/') + 'art/gem/LFF_Majik_Logo_v1.webp'; a.appendChild(i); m.appendChild(a); })();

  // ---- swap button + cooldown fill
  swapMagic = function () { const a = own(); if (a.length < 2) { toast('Unlock more Main Magic in the Shop'); return; } cur = a[(a.indexOf(cur) + 1) % a.length]; save.mwCur = cur; persist(); magicBtn(); lock = 0; tryCast(cur); };
  magicBtn = function () { const b = $('btnMagic'); $('btnMagicLbl').textContent = W[cur].nm; b.style.setProperty('--c', W[cur].col); };
  setInterval(() => { const b = $('btnMagic'); if (!b) return; const f = Math.max(0, Math.min(1, (cds[cur] || 0) / cdOf(cur))); b.style.background = f > .02 ? 'linear-gradient(to top, rgba(0,0,0,.6) ' + (f * 100) + '%, transparent ' + (f * 100) + '%), rgba(20,20,40,.7)' : ''; }, 80);
  magicBtn();

  // ---- shop tab
  const _rs = renderShop;
  renderShop = function (keep) {
    _rs(keep);
    const tabs = $('shopTabs'); if (!tabs) return;
    const b = document.createElement('button'); b.className = shopTab === 'main' ? 'on' : ''; b.textContent = 'MAIN'; b.onclick = () => { shopTab = 'main'; renderShop(); $('shopBody').scrollTop = 0; }; tabs.insertBefore(b, tabs.firstChild);
    if (shopTab !== 'main') return;
    const body = $('shopBody'); body.innerHTML = '';
    body.appendChild(el('div', 'sh-note', 'Main Magic is your own attack. The one you hold casts by itself. Tap the MAGIC button in a run to swap, and each weapon has its own cooldown, so swapping gives you a faster cast rate. Upgrades stay forever.'));
    for (const k of ORDER) {
      const w = W[k], L = lvl(k);
      if (!L) body.appendChild(row({ic: w.ic, nm: w.nm, ds: w.ds, tag: 'LOCKED', col: w.col, btn: w.price + ' gold', can: save.gold >= w.price, fn: buy(w.price, () => { save.mw[k] = 1; })}));
      else { const c = Math.round((80 + w.price * .5) * L); body.appendChild(row({ic: w.ic, nm: w.nm, ds: w.ds + '  Damage ' + Math.round(dmgOf(k)) + ', every ' + cdOf(k).toFixed(1) + 's.', tag: L >= 5 ? 'MAX' : 'LV ' + L, bar: L / 5, col: w.col, btn: L >= 5 ? 'MAX' : 'UPGRADE ' + c, can: L < 5 && save.gold >= c, fn: buy(c, () => { save.mw[k] = L + 1; })})); }
    }
  };

  // ---- developer panel extras (testing): Main Magic unlock/max/reset, gold set, reset upgrades/character
  (function () {
    const first = document.querySelector('#dev [data-d="unlockAll"]'); if (!first) return;
    const host = first.parentNode;
    const mk = (txt, fn) => { const b = document.createElement('button'); b.textContent = txt; b.className = first.className; b.onclick = () => { fn(); dvDone(txt); }; host.appendChild(b); };
    const _ua = DV.unlockAll, _ma = DV.maxAll, _la = DV.lockAll;
    DV.unlockAll = function () { for (const k of ORDER) save.mw[k] = save.mw[k] || 1; _ua(); };
    DV.maxAll = function () { for (const k of ORDER) save.mw[k] = 5; _ma(); };
    DV.lockAll = function () { save.mw = {bolt: 1}; cur = 'bolt'; save.mwCur = 'bolt'; magicBtn(); _la(); };
    const zeroPK = () => { for (const k in save.PK) save.PK[k] = 0; };
    const skipTo = n => { if (!(typeof G !== 'undefined' && G.state === 'play' && G.wave)) { toast('Start a run first'); return; } G.wave = n - 1; G.waveT = G.waveDur + 1; };
    mk('Skip to wave 5 (boss wave)', () => skipTo(5)); mk('Skip to wave 10 (boss wave)', () => skipTo(10)); mk('Skip to wave 15', () => skipTo(15));
    // master difficulty sliders (saved on this device; they change TUNE live)
    (function () {
      const rows = [['hp', 'Enemy health x', .3, 8, .1], ['dmg', 'Enemy damage x', .3, 5, .1], ['spawn', 'Enemy amount x', .3, 3, .05], ['spd', 'Enemy speed x', .5, 2, .05], ['ramp', 'Growth per wave', 0, .4, .01], ['xpg', 'Level-up slowness', 1.05, 1.6, .01]];
      const box = document.createElement('div'); box.style.cssText = 'grid-column:1/-1;padding:8px;border:1px solid rgba(255,255,255,.25);border-radius:10px;margin:6px 0'; box.innerHTML = '<b style="font-size:12px;letter-spacing:.1em">DIFFICULTY MASTER</b>';
      const save2 = () => { try { localStorage.setItem('lff_tune', JSON.stringify(TUNE)); } catch (e) {} };
      for (const [k, nm, lo, hi, st] of rows) {
        const r = document.createElement('div'); r.style.cssText = 'display:flex;align-items:center;gap:8px;margin:4px 0;font-size:12px';
        const l = document.createElement('span'); l.style.cssText = 'flex:0 0 120px;text-align:left'; const i = document.createElement('input'); i.type = 'range'; i.min = lo; i.max = hi; i.step = st; i.value = TUNE[k]; i.style.flex = '1';
        const v = document.createElement('span'); v.style.cssText = 'width:42px;text-align:right'; const up = () => { l.textContent = nm; v.textContent = (+TUNE[k]).toFixed(2); };
        i.oninput = () => { TUNE[k] = +i.value; up(); save2(); }; up(); r.append(l, i, v); box.appendChild(r);
      }
      const rs = document.createElement('button'); rs.textContent = 'Reset difficulty'; rs.className = first.className; rs.onclick = () => { Object.assign(TUNE, {hp: 3.4, ramp: .12, spawn: .85, dmg: 1.6, wsp: 1, spd: 1, xpg: 1.28}); save2(); box.querySelectorAll('input').forEach((el, n) => { el.value = TUNE[rows[n][0]]; el.dispatchEvent(new Event('input')); }); }; box.appendChild(rs);
      host.appendChild(box);
    })();
    mk('Story: unlock all stops', () => window.__story && window.__story.unlockAll());
    mk('Main Magic: unlock all (Lv 1)', () => { for (const k of ORDER) save.mw[k] = save.mw[k] || 1; });
    mk('Main Magic: max all (Lv 5)', () => { for (const k of ORDER) save.mw[k] = 5; });
    mk('Main Magic: reset to bolt only', () => { save.mw = {bolt: 1}; cur = 'bolt'; save.mwCur = 'bolt'; magicBtn(); });
    mk('+100,000 gold', () => { save.gold += 100000; });
    mk('Set gold to 0', () => { save.gold = 0; });
    mk('Reset upgrades (perks, spells, guns, magic)', () => { zeroPK(); save.W = {pistol: 1}; save.WA = {}; save.AB = {lightning: 1}; save.AL = {}; save.EV = {}; save.FU = {}; save.mw = {bolt: 1}; cur = 'bolt'; save.mwCur = 'bolt'; magicBtn(); });
    mk('Reset character to 0 (keeps best time)', () => { zeroPK(); save.gold = 0; save.gems = 0; save.W = {pistol: 1}; save.WA = {}; save.AB = {lightning: 1}; save.AL = {}; save.EV = {}; save.FU = {}; save.mw = {bolt: 1}; cur = 'bolt'; save.mwCur = 'bolt'; magicBtn(); });
    mk('MASTER RESET: wipe EVERYTHING (best time too) and restart', () => { if (!confirm('MASTER RESET: erase ALL progress for this profile (gold, gems, upgrades, best time, achievements)? This cannot be undone.')) return; try { localStorage.removeItem(SAVE_KEY); } catch (e) {} save = null; window.onbeforeunload = null; location.reload(); });
  })();

  // ================= GAME FEEL PACK =================
  // flash overlay + big banner (HTML, cheap)
  const ov = document.createElement('div'); ov.style.cssText = 'position:absolute;inset:0;pointer-events:none;opacity:0;z-index:9;transition:opacity .5s ease-out;background:radial-gradient(circle,rgba(255,225,120,.0) 20%,rgba(255,200,60,.55) 100%)'; (document.getElementById('game') || document.body).appendChild(ov);
  const flash = c => { ov.style.background = 'radial-gradient(circle,rgba(255,255,255,0) 25%,' + c + ' 100%)'; ov.style.transition = 'none'; ov.style.opacity = 1; requestAnimationFrame(() => requestAnimationFrame(() => { ov.style.transition = 'opacity .6s ease-out'; ov.style.opacity = 0; })); };
  const ban = document.createElement('div'); ban.style.cssText = 'position:absolute;left:50%;top:30%;transform:translate(-50%,-50%) scale(.6);pointer-events:none;opacity:0;z-index:9;font:900 46px system-ui,sans-serif;letter-spacing:.08em;color:#ffe27a;text-shadow:0 4px 0 #8a4b00,0 0 24px rgba(255,200,60,.9);white-space:nowrap;transition:none'; (document.getElementById('game') || document.body).appendChild(ban);
  const banner = (t, col) => { ban.textContent = t; ban.style.color = col || '#ffe27a'; ban.style.transition = 'none'; ban.style.opacity = 1; ban.style.transform = 'translate(-50%,-50%) scale(.5)'; requestAnimationFrame(() => requestAnimationFrame(() => { ban.style.transition = 'transform .35s cubic-bezier(.2,1.6,.4,1), opacity .5s ease-in 1.1s'; ban.style.transform = 'translate(-50%,-50%) scale(1)'; ban.style.opacity = 0; })); };
  // 1 wave clear payoff: gold flash, banner, coin shower, slow-mo beat
  let lastEnd = false, streak = 0, streakT = 0, bossW = {}, pull = 0, lastLv = 1, bestStreak = 0;
  const _u3 = update;
  update = function (dt) {
    _u3(dt);
    if (G.state !== 'play') return;
    if (G.waveEnding && !lastEnd) { lastEnd = true; flash('rgba(255,200,60,.65)'); banner('WAVE ' + G.wave + ' CLEARED!'); G.hitStop = Math.max(G.hitStop, .25); for (let i = 0; i < 14; i++) fx({k: 'spk', x: P.x + R(-40, 40), y: P.y - 40, vx: R(-300, 300), vy: R(-420, -120), d: R(.5, .9), col: 'rgba(255,215,80,1)'}); }
    if (!G.waveEnding) lastEnd = false;
    // 2 boss on every 5th wave
    if (G.wave && G.wave % 5 === 0 && !ST.on && !bossW[G.wave] && G.waveT > 1.5 && !G.waveEnding) { bossW[G.wave] = 1; G.nextBoss = G.t; banner('BOSS WAVE!', '#ff6a6a'); flash('rgba(255,40,40,.5)'); shake(.6); sfx('alarm', .8); }
    // 3 kill streak
    streakT -= dt; if (streakT <= 0) { if (streak >= 10) textFx(P.x, P.y - 130, 'STREAK ' + streak + ' ENDED', '#aaa', 13); streak = 0; }
    // 4 level-up vacuum: all XP flies to you
    if (G.level > lastLv) { lastLv = G.level; pull = 1.3; textFx(P.x, P.y - 110, 'LEVEL ' + G.level + '!', '#9fe8ff', 22); fx({k: 'ring', x: P.x, y: P.y, r0: 10, r1: 300, d: .5, col: 'rgba(160,230,255,.9)'}); }
    if (pull > 0) { pull -= dt; for (const g of gems) if (g.k === 'xp') { const dx = P.x - g.x, dy = P.y - g.y, d = Math.hypot(dx, dy) || 1, v = Math.min(d, 700 * dt); g.x += dx / d * v; g.y += dy / d * v; } }
    // 5 dash afterimages
    if (P.dashT > 0 && Math.random() < .8) fx({k: 'glow', x: P.x, y: P.y - 40, s: 90, d: .3, col: 'rgba(120,255,200,.9)'});
    for (const z of Zs) if (z.sq > 0) z.sq -= dt;
  };
  const _nr2 = newRun; newRun = function () { _nr2.apply(this, arguments); bossW = {}; lastEnd = false; streak = 0; pull = 0; lastLv = 1; G.sw = 0; };
  // 6 hit squash on zombies
  const _dz = drawZombie;
  drawZombie = function (z) {
    if (z.sq > 0) { const k = Math.sin(Math.min(1, z.sq / .16) * Math.PI) * .16; ctx.save(); ctx.translate(z.x, z.y); ctx.scale(1 + k, 1 - k); ctx.translate(-z.x, -z.y); const rr = _dz(z); ctx.restore(); return rr; } else return _dz(z);
  };
  // 7 crits + squash + streak (hooks the damage function every spell/gun/bomb goes through)
  const _zh2 = zHit;
  zHit = function (z, dmg, kx, ky, tag) {
    if (!z.dead && G.state === 'play') {
      z.sq = .16;
      if (tag !== 'nt' && Math.random() < .1) { dmg *= 2; textFx(z.x, z.y - 90, 'CRIT!', '#ffe14a', 17); }
      if (dmg >= 60 && z.type !== 'boss') G.hitStop = Math.max(G.hitStop, .03);
    }
    const was = z.dead || z.hp <= 0; _zh2(z, dmg, kx, ky, tag);
    if (!was && z.hp <= 0 && G.state === 'play') {
      streak++; streakT = 2.2; if (streak > bestStreak) bestStreak = streak;
      if (streak % 25 === 0) { textFx(P.x, P.y - 130, streak + ' KILL STREAK!', '#ff9a3d', 22); G.gold += 5; flash('rgba(255,150,60,.3)'); }
      if (z.type === 'boss') { for (let i = 0; i < 18; i++) gems.push({x: z.x + R(-60, 60), y: z.y + R(-40, 40), v: 3 + (G.t / 120 | 0), k: 'gold', t: 0}); banner('BOSS DOWN!', '#7dff9b'); flash('rgba(255,255,255,.7)'); G.hitStop = Math.max(G.hitStop, .3); shake(1); }
    }
  };
  // 8 Second Wind: once per run, a killing blow instead leaves you at 30% HP, pushes zombies away and gives 2.5s of safety
  const _hp = hurtPlayer;
  hurtPlayer = function (d) {
    if (!G.god && !G.sw && G.state === 'play' && P.inv <= 0 && P.hp - d * (1 - .05 * save.PK.res) <= 0) {
      G.sw = 1; P.hp = P.max * .3; P.inv = 2.5; G.hitStop = .3; shake(1); flash('rgba(120,220,255,.6)'); banner('SECOND WIND!', '#9fe8ff'); sfx('level', 1);
      fx({k: 'ring', x: P.x, y: P.y, r0: 20, r1: 420, d: .6, col: 'rgba(160,230,255,.9)'});
      for (const z of Zs) if (!z.dead) { const dx = z.x - P.x, dy = z.y - P.y, dd = Math.hypot(dx, dy) || 1; if (dd < 420) { z.vx += dx / dd * 700; z.vy += dy / dd * 700; z.stun = Math.max(z.stun || 0, .8); } }
      return;
    }
    _hp(d);
  };

  // ===== NEW ZOMBIE VARIANTS (Gemini LFF_Zombie_*_v2): painted sprites on top of the normal zombie logic =====
  const ZBASE = (/github\.io|localhost|127\.0\.0\.1/.test(location.host) ? '' : 'https://mikemurphy42.github.io/left-for-food/') + 'art/gem/LFF_Zombie_';
  const ZV = {
    runner:  {h: 96,  hp: .7,  spd: 1.9, r: 15, dmg: .8, w: 2, nm: 'Runner'},
    bloater: {h: 106, hp: 2.6, spd: .65, r: 26, dmg: 1.1, w: 3, nm: 'Bloater'},
    nurse:   {h: 98,  hp: 1.3, spd: 1,   r: 16, dmg: .9, w: 3, nm: 'Nurse'},
    riot:    {h: 112, hp: 3.2, spd: .75, r: 21, dmg: 1.2, w: 4, nm: 'Riot'},
    spitter: {h: 100, hp: 1.1, spd: .9,  r: 16, dmg: 1,  w: 5, nm: 'Spitter'},
    fireman: {h: 112, hp: 2.2, spd: .85, r: 20, dmg: 1.2, w: 5, nm: 'Fireman'},
    brute:   {h: 134, hp: 4.5, spd: .55, r: 28, dmg: 1.8, w: 7, nm: 'Brute'},
    vampire: {h: 104, hp: 1.6, spd: 1.1, r: 16, dmg: 1.1, w: 3, nm: 'Vampire'},
    vlord:   {h: 130, hp: 4.2, spd: .9,  r: 22, dmg: 1.5, w: 8, nm: 'Vampire Lord'},
    ghoul:   {h: 92,  hp: .9,  spd: 1.7, r: 14, dmg: .8, w: 4, nm: 'Ghoul'},
    werewolf:{h: 128, hp: 3.4, spd: 1.2, r: 24, dmg: 1.4, w: 6, nm: 'Werewolf'},
    wraith:  {h: 108, hp: 1.3, spd: 1.15, r: 16, dmg: 1, w: 6, nm: 'Wraith'},
    bats:    {h: 58,  hp: .45, spd: 2.5, r: 12, dmg: .7, w: 5, nm: 'Bats'},
    boss:    {h: 235, hp: 1,   spd: 1,   r: 40, dmg: 1,  w: 0, nm: 'Boss'}
  };
  const ZI = {}; for (const k in ZV) { const im = new Image(); const v = ZV[k]; if (v.alt) im.onerror = () => { v.fb = 1; ZI[k] = ZI[v.alt]; }; im.src = ZBASE + k + '_v2.webp'; ZI[k] = im; }
  const ZD = {}; for (const k of ['vampire', 'werewolf']) { const im = new Image(); im.src = ZBASE.replace('LFF_Zombie_', 'LFF_Dead_') + k + '_v1.webp'; ZD[k] = im; }
  const goo = [], fallen = [];
  const applySkin = (z, k) => { const v = ZV[k]; z.skin = k; z.hp *= v.hp; z.max *= v.hp; z.spd *= v.spd; z.r = v.r; z.dmg *= v.dmg; z.sk = {heal: R(0, 2), spit: R(1, 3)}; };
  const _sp = spawnZ;
  spawnZ = function () {
    const n = Zs.length; _sp.apply(this, arguments);
    if (Zs.length <= n) return; const z = Zs[Zs.length - 1]; if (!z || z.skin) return;
    if (z.type === 'boss') { z.skin = 'boss'; return; }
    const w = G.wave || 1; if (w < 2 || z.type === 'brute') return;
    if (Math.random() > Math.min(.45, .08 + .04 * w)) return;
    const pool = Object.keys(ZV).filter(k => k !== 'boss' && ZV[k].w <= w + 0 && ZV[k].w >= 2); if (!pool.length) return; if (pool.includes('vampire')) pool.push('vampire', 'vampire'); if (pool.includes('vlord')) pool.push('vlord');
    applySkin(z, pool[Math.random() * pool.length | 0]);
  };
  const _dz2 = drawZombie;
  drawZombie = function (z) {
    const k = z.skin, im0 = k && ZI[k];
    if (!k || !im0 || !im0.complete || !im0.naturalWidth) return _dz2(z);
    const im = (window.__zf && window.__zf(z, k)) || im0;
    z.view = 's';
    const v = ZV[k], h = v.h, w = h * im.naturalWidth / im.naturalHeight, bob = Math.abs(Math.sin(z.ph * 2)) * 4, sway = Math.sin(z.ph * 2) * .05;
    ctx.fillStyle = 'rgba(0,0,0,.38)'; ctx.beginPath(); ctx.ellipse(z.x, z.y - 2, w * .38, h * .07, 0, 0, 6.283); ctx.fill();
    const still = z.frz > 0 || z.stun > 0, sq = z.sq > 0 ? Math.sin(Math.min(1, z.sq / .16) * Math.PI) * .12 : 0;
    ctx.save(); ctx.translate(z.x, z.y - (still ? 0 : bob)); ctx.rotate(still ? 0 : sway); ctx.scale(1 + sq, 1 - sq);
    if (k === 'wraith') ctx.globalAlpha = .55 + .3 * Math.sin(G.t * 5 + z.ph);
    if (v.fb) ctx.filter = 'hue-rotate(-50deg) saturate(1.5) brightness(.85)';
    ctx.drawImage(im, -w / 2, -h, w, h); ctx.filter = 'none';
    if (v.fb) { ctx.fillStyle = '#ff2a2a'; ctx.shadowColor = '#f00'; ctx.shadowBlur = 8; ctx.fillRect(-w * .1, -h * .8, 4, 4); ctx.fillRect(w * .05, -h * .8, 4, 4); ctx.shadowBlur = 0; }
    if (z.flash > 0 || z.ouch > 0) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = .55; ctx.drawImage(im, -w / 2, -h, w, h); }
    ctx.restore();
    if (z.frz > 0) { ctx.save(); ctx.globalAlpha = .35; ctx.fillStyle = '#9fe8ff'; ctx.fillRect(z.x - w / 2, z.y - h, w, h); ctx.restore(); }
    if (z.skin === 'riot' || z.skin === 'brute' || z.skin === 'bloater') { const f = Math.max(0, z.hp / z.max); ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.fillRect(z.x - 22, z.y - h - 10, 44, 5); ctx.fillStyle = z.skin === 'riot' ? '#7fb2ff' : '#ff6a6a'; ctx.fillRect(z.x - 21, z.y - h - 9, 42 * f, 3); }
    if (z.skin === 'boss') { const f = Math.max(0, z.hp / z.max); ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.fillRect(z.x - 60, z.y - h - 16, 120, 9); ctx.fillStyle = '#ff4a4a'; ctx.fillRect(z.x - 58, z.y - h - 14, 116 * f, 5); }
    return true;
  };
  const _zh3 = zHit;
  zHit = function (z, dmg, kx, ky, tag) {
    if (z.skin && !z.dead) { if (z.skin === 'riot' && tag !== 'nt') dmg *= .65; if (z.skin === 'brute' || z.skin === 'boss') { kx = (kx || 0) * .25; ky = (ky || 0) * .25; } }
    const nc = corpses.length, was = z.dead;
    _zh3(z, dmg, kx, ky, tag);
    if (z.skin && !was && z.dead) {
      while (corpses.length > nc) corpses.pop();
      const im = ZI[z.skin]; fallen.push({x: z.x, y: z.y, k: z.skin, t: 0, d: Math.random() < .5 ? 1 : -1});
      while (fallen.length > 40) fallen.shift();
      if (z.skin === 'bloater') { fx({k: 'ring', x: z.x, y: z.y - 20, r0: 10, r1: 130, d: .45, col: 'rgba(130,255,70,.9)'}); sparks(z.x, z.y - 40, 16, 'rgba(130,255,70,1)', 300); if (Math.hypot(P.x - z.x, P.y - z.y) < 120 && P.inv <= 0) hurtPlayer(Math.round(8 + (G.wave || 1))); for (const q of Zs) { if (!q.dead && q !== z && Math.hypot(q.x - z.x, q.y - z.y) < 110) applySt(q, {psn: 1}); } textFx(z.x, z.y - 90, 'BURST!', '#9dff4a', 16); }
    }
  };
  const _u5 = update;
  update = function (dt) {
    _u5(dt);
    if (G.state !== 'play') return;
    for (const z of Zs) {
      if (z.dead || !z.skin) continue;
      if (z.skin === 'fireman') z.burn = 0;
      const s = z.sk; if (!s) continue; const d = Math.hypot(P.x - z.x, P.y - z.y);
      if (z.skin === 'nurse') { s.heal -= dt; if (s.heal <= 0) { s.heal = 2; let n = 0; for (const q of Zs) { if (q.dead || q === z || q.hp >= q.max) continue; if (Math.hypot(q.x - z.x, q.y - z.y) < 160) { q.hp = Math.min(q.max, q.hp + q.max * .1); n++; textFx(q.x, q.y - 80, '+', '#7dff9b', 14); } } if (n) fx({k: 'ring', x: z.x, y: z.y - 30, r0: 10, r1: 160, d: .5, col: 'rgba(125,255,155,.8)'}); } }
      if (z.skin === 'spitter' && !(z.frz > 0 || z.stun > 0)) { s.spit -= dt; if (s.spit <= 0 && d < 360 && d > 90) { s.spit = R(2.2, 3.2); const a = Math.atan2(P.y - 20 - (z.y - 40), P.x - z.x); goo.push({x: z.x, y: z.y - 40, vx: Math.cos(a) * 250, vy: Math.sin(a) * 250, t: 0, dmg: Math.round(z.dmg * .8)}); sfx('whoosh', .25); } }
    }
    for (let i = goo.length - 1; i >= 0; i--) { const g = goo[i]; g.t += dt; g.x += g.vx * dt; g.y += g.vy * dt; if (Math.hypot(P.x - g.x, P.y - 20 - g.y) < 24) { if (P.inv <= 0) hurtPlayer(g.dmg); sparks(g.x, g.y, 8, 'rgba(130,255,70,1)', 200); goo.splice(i, 1); } else if (g.t > 2.2) goo.splice(i, 1); }
    for (const f of fallen) f.t += dt;
  };
  const _nr3 = newRun; newRun = function () { _nr3.apply(this, arguments); goo.length = 0; fallen.length = 0; };
  const _da3 = drawAbilFx;
  drawAbilFx = function () {
    for (const f of fallen) { const dd = ZD[f.k]; if (dd && dd.complete && dd.naturalWidth) { const a2 = f.t > 7 ? Math.max(0, 1 - (f.t - 7) / 2.5) : 1; if (a2 > 0) { const w2 = ZV[f.k].h * 1.5, h2 = w2 * dd.naturalHeight / dd.naturalWidth; ctx.save(); ctx.globalAlpha = a2 * .95; ctx.drawImage(dd, f.x - w2 / 2, f.y - h2 + 6, w2, h2); ctx.restore(); } continue; } const im = ZI[f.k]; if (!im || !im.complete || !im.naturalWidth) continue; const a = f.t > 7 ? Math.max(0, 1 - (f.t - 7) / 2.5) : 1; if (a <= 0) continue; const h = ZV[f.k].h, w = h * im.naturalWidth / im.naturalHeight, u = Math.min(1, f.t / .25); ctx.save(); ctx.globalAlpha = a * .92; ctx.translate(f.x, f.y - 6); ctx.rotate(f.d * 1.5708 * u); ctx.drawImage(im, -w / 2, -h * .9, w, h); ctx.restore(); }
    _da3();
    if (goo.length) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; for (const g of goo) { const gr = ctx.createRadialGradient(g.x, g.y, 0, g.x, g.y, 22); gr.addColorStop(0, '#eaffb0'); gr.addColorStop(.4, 'rgba(130,255,70,.9)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = gr; ctx.fillRect(g.x - 24, g.y - 24, 48, 48); } ctx.restore(); }
  };


  // phone-landscape menu: keep the PLAY button clear of the title logo; low-HP warning vignette; first-sight zombie tips
  (function () { const st = document.createElement('style'); st.textContent = '@media (orientation:landscape) and (max-height:420px){#menu{padding-top:calc(78px + var(--st))!important;justify-content:flex-start!important}#logo{width:min(24vw,170px)!important;top:10px!important}}#lowhp{position:absolute;inset:0;pointer-events:none;z-index:8;opacity:0;box-shadow:inset 0 0 90px 24px rgba(255,20,20,.55);transition:opacity .25s}'; document.head.appendChild(st);
    const lh = document.createElement('div'); lh.id = 'lowhp'; (document.getElementById('game') || document.body).appendChild(lh);
    const TIP = {nurse: 'NURSE heals other zombies. Kill her first!', bloater: 'BLOATER bursts with poison goo. Keep your distance!', riot: 'RIOT COP takes much less damage. Use big hits.', spitter: 'SPITTER shoots goo. Keep moving!', fireman: 'FIREMAN is fireproof. Use lightning or ice.', runner: 'RUNNERS are fast but weak.', brute: 'BRUTE is huge. Hits barely push it.'};
    const seen = {}; let tipT = 0;
    const _u6 = update; update = function (dt) { _u6(dt); lh.style.opacity = G.state === 'play' && P.hp / P.max < .3 ? (.55 + .45 * Math.sin(G.t * 7)) : 0; if (G.state !== 'play') return; tipT -= dt; if (tipT > 0) return; for (const z of Zs) { if (z.skin && !seen[z.skin] && TIP[z.skin]) { const d = Math.hypot(z.x - P.x, z.y - P.y); if (d < 700) { seen[z.skin] = 1; try { const o = JSON.parse(localStorage.getItem('lff_tips') || '{}'); if (o[z.skin]) continue; o[z.skin] = 1; localStorage.setItem('lff_tips', JSON.stringify(o)); } catch (e) {} toast(TIP[z.skin]); tipT = 4; break; } } } };
  })();


  // ===== STORY MODE (STORY.md): route of 7 stops, map types, diary notes, endings =====
  let ST = {on: false};
  const STOPS = [
    {nm: 'Steel Yard Lot', ty: 'hold', t: 60, wave: 2, tag: 'HOLD OUT', intro: ['Night shift. The buses just left without you.', 'DISPATCH: "I hear you, kid. Hold that spot for 60 seconds while I lock your signal."'], outro: ['DISPATCH: "Got you. Head for the bus depot, there might be a ride."']},
    {nm: 'Gary Bus Depot', ty: 'journey', goal: 7000, wave: 3, tag: 'JOURNEY', intro: ['Walk through the depot and find that bus.', 'DISPATCH: "Keep moving. Standing still gets you eaten."'], outro: ['The last bus is empty. Someone planned this.']},
    {nm: 'St. Luke Hospital', ty: 'boss', hp: 1, wave: 4, tag: 'BOSS HUNT', intro: ['The hospital. The goo came from here.', 'DISPATCH: "Something big is walking around in there. Find it. Follow the arrow."'], outro: ['The scientist runs off, still growing. He is not done.']},
    {nm: 'Skyway Overpass', ty: 'journey', goal: 9000, wave: 5, tag: 'JOURNEY', intro: ['The highway out of town. Runners and spitters.', 'DISPATCH: "Reach the next exit. Do not stop for the noise."'], outro: ['You made it off the Skyway. The mall is ahead.']},
    {nm: 'Calumet Mall', ty: 'horde', t: 60, wave: 6, tag: 'EXPLOSIVE HORDE', intro: ['The mall. Something is rattling the doors.', 'DISPATCH: "Bloaters and runners. Pop them early. Hold 60 seconds."'], outro: ['The doors hold. Barely. Time to end this at the lab.']},
    {nm: 'Ironlake Lab', ty: 'boss', hp: 1.8, wave: 7, tag: 'FINAL BOSS', intro: ['The lab. Dr. Halloran, fully grown.', 'DISPATCH: "Take him down. The ferry leaves at dawn."'], outro: ['The Glow goes quiet. The lake is right there.']},
    {nm: 'Lakeshore Ferry', ty: 'end', tag: 'THE ENDING'}
  ];
  const NOTES = [
    'Memo: Batch 7 of the Glow is NOT approved for outdoor storage. - Dr. H.', 'Dock log: 14 pallets of "fertilizer". Nobody told us it glows.',
    'Bus schedule: Evacuation 11:40 PM. Staff only. Do not announce.', 'Scrawled on a wall: They KNEW. The buses were booked a week ago.',
    'Nurse Joy: Patients keep asking for the green juice. Please send help.', 'Halloran tested it on himself. He says he feels amazing. He looks worse.',
    'Radio log: Skyway closed. Whatever is out there likes noise.', 'A driver wrote: The Glow fades the farther you get from the lab. Keep moving.',
    'Mall PA tape: Sale on bloater repellent! Just kidding. Nobody was ready.', 'Fireman Dale: Tell my wife the chili recipe is in the drawer.',
    'Freezer sticker: CURE. Do not drink. Dale, that means you.', 'Halloran, last tape: I only wanted bigger tomatoes.'
  ];
  const ENDS = {
    burn: ['YOU BURN THE LAB', 'The lab goes up in green fire. The ferry horn blows. Your powers fade, but so does the Glow. Gary will rebuild.'],
    cure: ['YOU TAKE THE CURE', 'You carry the cure across the lake. It takes years, but the city slowly wakes up. Your powers fade a little more each day.'],
    keep: ['YOU KEEP THE GLOW', 'You stay powerful, and you stay in Gary. Someone has to look after the Night. The Glow hums softly in your hands.']
  };

  // Planned Gemini art slots (shown only once the file exists on GitHub)
  const SART = {route: 'LFF_Story_RouteMap_v1', dispatch: 'LFF_Story_Dispatch_v1', halloran: 'LFF_Story_Halloran_v1', note: 'LFF_Story_Note_v1', end_burn: 'LFF_Story_EndBurn_v1', end_cure: 'LFF_Story_EndCure_v1', end_keep: 'LFF_Story_EndKeep_v1'};
  for (let i = 1; i <= 6; i++) SART['bg' + i] = 'LFF_Story_Stage' + i + '_v1';
  const artURL = k => (/github\.io|localhost|127\.0\.0\.1/.test(location.host) ? '' : 'https://mikemurphy42.github.io/left-for-food/') + 'art/gem/' + SART[k] + '.webp';
  const artImg = (k, css) => { const im = new Image(); im.style.cssText = css + ';display:none'; im.onload = () => { im.style.display = 'block'; }; im.onerror = () => im.remove(); im.src = artURL(k); return im; };
  const rt = () => { if (!save.route) save.route = {unlocked: 1, done: {}, notes: {}, ending: ''}; return save.route; };
  const $e = (t, css, html) => { const d = document.createElement(t); d.style.cssText = css || ''; if (html != null) d.innerHTML = html; return d; };
  const OV = 'position:fixed;inset:0;z-index:45;display:flex;flex-direction:column;align-items:center;justify-content:safe center;background:rgba(4,6,14,.97);color:#fff;font-family:system-ui,sans-serif;padding:16px;box-sizing:border-box;overflow-y:auto;text-align:center';
  const BT = 'margin:6px;padding:12px 22px;border:0;border-radius:12px;font-weight:900;letter-spacing:.08em;font-size:16px;background:linear-gradient(180deg,#ef4458,#b3182c);color:#fff;min-height:48px;cursor:pointer';
  const BT2 = BT.replace('#ef4458,#b3182c', '#4a4f66,#2c3042');
  let ovCur = null;
  const closeOv = () => { if (ovCur) { ovCur.remove(); ovCur = null; } };
  const mkOv = () => { closeOv(); ovCur = $e('div', OV); document.body.appendChild(ovCur); return ovCur; };
  const btn = (txt, fn, alt) => { const b = $e('button', alt ? BT2 : BT, txt); b.onclick = fn; return b; };
  function card(title, lines, btns, sub, pic) {
    const o = mkOv(); if (sub) o.appendChild($e('div', 'font-size:12px;letter-spacing:.25em;color:#9fe8ff;margin-bottom:6px', sub));
    o.appendChild($e('div', 'font-size:26px;font-weight:900;letter-spacing:.06em;color:#ffe27a;margin-bottom:12px;text-shadow:0 3px 0 #6b3a00', title));
    if (pic) { const pr = $e('div', 'display:flex;gap:10px;align-items:flex-end;justify-content:center;margin-bottom:8px'); for (const p of [].concat(pic)) pr.appendChild(artImg(p, (/^bg|^end/.test(p) ? 'max-width:min(62vw,300px);max-height:30vh' : 'max-width:min(28vw,120px);max-height:30vh') + ';border-radius:12px')); o.appendChild(pr); }
    for (const l of lines) o.appendChild($e('div', 'max-width:520px;font-size:17px;line-height:1.4;margin:5px 0;opacity:.95', l));
    const r = $e('div', 'margin-top:14px;display:flex;flex-wrap:wrap;justify-content:center'); for (const b of btns) r.appendChild(b); o.appendChild(r);
  }
  function openRoute() {
    const R = rt(), o = mkOv(); o.appendChild(artImg('route', 'max-width:min(80vw,380px);max-height:24vh;border-radius:12px;margin-bottom:6px')); o.appendChild($e('div', 'font-size:26px;font-weight:900;letter-spacing:.1em;color:#ffe27a;margin-bottom:4px', 'THE ROUTE OUT OF GARY'));
    o.appendChild($e('div', 'font-size:13px;opacity:.7;margin-bottom:10px', 'Notes found: ' + Object.keys(R.notes).length + ' / 12' + (R.ending ? '   Ending: ' + R.ending : '')));
    STOPS.forEach((s, i) => {
      const ok = i < R.unlocked, dn = R.done[i];
      const row = $e('div', 'display:flex;align-items:center;gap:10px;width:min(94vw,520px);padding:5px 12px;margin:2px 0;border-radius:12px;background:' + (ok ? 'rgba(255,255,255,.09)' : 'rgba(255,255,255,.03)') + ';opacity:' + (ok ? 1 : .45));
      row.appendChild($e('div', 'font-size:20px;font-weight:900;width:28px', (i + 1)));
      row.appendChild($e('div', 'flex:1;text-align:left', '<b>' + s.nm + '</b><br><small style="opacity:.7;letter-spacing:.12em">' + s.tag + (dn ? '  - DONE' : '') + '</small>'));
      if (ok) { const g = btn(dn ? 'REPLAY' : 'GO', () => (s.ty === 'end' ? showEnding() : startStop(i)), !!dn); g.style.minHeight = '40px'; g.style.padding = '8px 16px'; row.appendChild(g); } else row.appendChild($e('div', '', 'LOCKED'));
      o.appendChild(row);
    });
    const mr = $e('div', 'margin:8px 0 2px'); mr.appendChild($e('div', 'font-size:12px;letter-spacing:.2em;opacity:.7', 'OTHER MODES')); mr.appendChild(btn('ENDLESS', () => { closeOv(); startRun(); }, true)); mr.appendChild(btn('KILL 500', () => startStop(-1), true)); o.appendChild(mr);
    const r = $e('div', 'margin-top:10px'); r.appendChild(btn('READ NOTES', openNotes, true)); r.appendChild(btn('BACK', closeOv, true)); o.appendChild(r);
  }
  function openNotes() { const R = rt(); const o = mkOv(); o.appendChild($e('div', 'font-size:24px;font-weight:900;color:#ffe27a;margin-bottom:8px', 'DIARY NOTES ' + Object.keys(R.notes).length + '/12')); o.appendChild(artImg('note', 'width:64px;height:64px;border-radius:10px;margin-bottom:6px')); NOTES.forEach((n, i) => { if (R.notes[i]) o.appendChild($e('div', 'max-width:520px;font-size:15px;margin:5px 0;padding:8px 12px;background:rgba(255,255,255,.08);border-radius:10px', n)); }); if (!Object.keys(R.notes).length) o.appendChild($e('div', 'opacity:.7', 'Nothing yet. Look for glowing notes in each stop.')); o.appendChild(btn('BACK', openRoute, true)); }
  function showEnding() { card('THE FERRY', ['Dawn on the lake. The last boat is waiting. What do you do with what you know?'], [btn('BURN THE LAB', () => ending('burn')), btn('TAKE THE CURE', () => ending('cure')), btn('KEEP THE GLOW', () => ending('keep'))], 'CHOOSE YOUR ENDING'); }
  function ending(k) { const R = rt(); R.ending = k; persist(); card(ENDS[k][0], [ENDS[k][1], 'THE END. Thanks for playing LEFT FOR FOOD.'], [btn('ROUTE', openRoute), btn('MENU', () => { closeOv(); if (typeof toMenu === 'function') toMenu(); }, true)], 'ENDING', 'end_' + k); }
  const bar = $e('div', 'position:fixed;left:50%;top:calc(var(--st,0px) + 74px);transform:translateX(-50%);z-index:8;pointer-events:none;display:none;color:#fff;font:900 12px system-ui,sans-serif;letter-spacing:.14em;text-align:center;text-shadow:0 2px 4px #000', '<div id="sbT"></div><div style="width:min(60vw,260px);height:9px;background:rgba(0,0,0,.6);border:1px solid rgba(255,255,255,.4);border-radius:6px;margin:3px auto 0;overflow:hidden"><div id="sbF" style="height:100%;width:0;background:linear-gradient(90deg,#7dff9b,#ffe27a)"></div></div>');
  document.body.appendChild(bar);
  const exitB = $e('button', 'position:fixed;left:8px;bottom:calc(8px + env(safe-area-inset-bottom,0px));z-index:60;display:none;padding:8px 14px;border:1px solid rgba(255,255,255,.4);border-radius:10px;background:rgba(20,24,38,.85);color:#fff;font:800 12px system-ui,sans-serif;letter-spacing:.12em', 'EXIT STOP'); document.body.appendChild(exitB);
  exitB.onclick = () => { if (!confirm('Leave this stop and go back to the route?')) return; ST.on = false; bar.style.display = 'none'; exitB.style.display = 'none'; toMenu(); setTimeout(openRoute, 50); };
  const stCss = document.createElement('style'); stCss.textContent = 'body.inStory #waveTag{display:none!important}'; document.head.appendChild(stCss);
  setInterval(() => { exitB.style.display = ST.on && !ovCur ? 'block' : 'none'; document.body.classList.toggle('inStory', !!ST.on); }, 250);
  const noteBox = $e('div', 'position:fixed;left:50%;bottom:78px;transform:translateX(-50%);z-index:12;pointer-events:none;max-width:min(88vw,480px);padding:10px 14px;border-radius:12px;background:rgba(10,14,24,.9);border:1px solid #ffe27a;color:#fff;font:600 14px system-ui,sans-serif;text-align:center;opacity:0;transition:opacity .4s'); document.body.appendChild(noteBox);
  let noteT = 0; const showNote = t => { noteBox.textContent = 'DIARY NOTE: ' + t; noteBox.style.opacity = 1; noteT = 6; };
  const notes = [];
  const DEFEND = {nm: 'Defend The Yard', ty: 'hold', kills: 500, t: 1e9, wave: 4, tag: 'KILL 500', intro: ['Hold this spot.', 'Kill 500 zombies and the night is yours.'], outro: ['500 down. The yard is quiet.']};
  function startStop(i) {
    const s = i === -1 ? DEFEND : STOPS[i]; closeOv();
    ST = {on: true, i, s, prog: 0, t: 0, lx: null, ly: 0, boss: null, hordeT: 0, done: false};
    startRun(); if (window.__ground) window.__ground.apply(i); G.wave = s.wave; G.waveT = 0; G.waveDur = 1e9; G.nextBoss = 1e9; notes.length = 0;
    if (s.ty === 'boss') { G.nextBoss = 0; for (let k = 0; k < 60 && !ST.boss; k++) { spawnZ(); ST.boss = Zs.find(z => z.type === 'boss' && !z.dead) || null; } G.nextBoss = 1e9; if (ST.boss) { ST.boss.hp *= s.hp; ST.boss.max *= s.hp; } }
    const R = rt(); for (let k = 0; k < (i < 0 ? 0 : 2); k++) { const id = i * 2 + k; if (R.notes[id]) continue; const a = Math.random() * 6.283, d = 380 + Math.random() * 260; notes.push({id, x: Math.max(80, Math.min(WW - 80, P.x + Math.cos(a) * d)), y: Math.max(80, Math.min(WW - 80, P.y + Math.sin(a) * d)), t: 0}); }
    const st0 = G.state === 'level' ? 'level' : 'play'; G.state = 'pause'; card(s.nm, s.intro, [btn('START', () => { closeOv(); G.state = st0; }), btn('LEAVE', () => { ST.on = false; bar.style.display = 'none'; exitB.style.display = 'none'; toMenu(); setTimeout(openRoute, 50); }, true)], 'STOP ' + (i + 1) + ' OF 6 - ' + s.tag, ['bg' + (i + 1), s.ty === 'boss' ? 'halloran' : 'dispatch']);
  }
  function finish() {
    if (ST.done) return; ST.done = true; ST.on = false; bar.style.display = 'none';
    const R = rt(), i = ST.i, s = ST.s, gold = i < 0 ? 150 : 60 * (i + 1); if (i >= 0) { R.done[i] = 1; R.unlocked = Math.max(R.unlocked, i + 2); } save.gold += gold; persist();
    G.state = 'pause'; sfx('level', 1); flash('rgba(255,200,60,.6)');
    const nxt = i < 0 ? [] : i + 1 < 6 ? [btn('NEXT STOP', () => startStop(i + 1))] : [btn('TO THE FERRY', showEnding)];
    card('STOP CLEARED', [...s.outro, '+' + gold + ' gold'], [...nxt, btn('ROUTE', openRoute, true), btn('MENU', () => { closeOv(); toMenu(); }, true)], s.nm);
  }
  // keep wave timer from ending the stop; run stop logic
  const _u7 = update;
  update = function (dt) {
    if (ST.on && G.state === 'play') { G.waveT = 0; G.waveEnding = false; G.nextBoss = ST.boss ? 1e9 : 1e9; }
    _u7(dt);
    exitB.style.display = ST.on && G.state !== 'over' ? 'block' : 'none';
    if (noteT > 0) { noteT -= dt; if (noteT <= 0) noteBox.style.opacity = 0; }
    if (!ST.on || G.state !== 'play') return;
    const s = ST.s; ST.t += dt;
    for (let n = notes.length - 1; n >= 0; n--) { const q = notes[n]; q.t += dt; if (Math.hypot(P.x - q.x, P.y - q.y) < 44) { const R = rt(); R.notes[q.id] = 1; persist(); showNote(NOTES[q.id]); sfx('gold', .6); textFx(q.x, q.y - 40, 'NOTE', '#ffe27a', 16); notes.splice(n, 1); } }
    let f = 0, lab = '';
    if (s.ty === 'hold' || s.ty === 'horde') {
      f = s.kills ? G.kills / s.kills : ST.t / s.t; lab = s.nm.toUpperCase() + '  ' + (s.kills ? Math.min(G.kills, s.kills) + ' / ' + s.kills + ' KILLS' : Math.max(0, Math.ceil(s.t - ST.t)) + 's');
      if (s.kills) G.wave = 4 + Math.floor(G.kills / 100);
      if (s.ty === 'horde') { ST.hordeT -= dt; if (ST.hordeT <= 0) { ST.hordeT = .4; for (let k = 0; k < 2; k++) { ST.force = Math.random() < .5 ? 'runner' : 'bloater'; spawnZ(); } ST.force = null; } }
      if (f >= 1) finish();
    } else if (s.ty === 'journey') {
      if (ST.lx != null) { const d = Math.hypot(P.x - ST.lx, P.y - ST.ly); if (d < 120) ST.prog += d; } ST.lx = P.x; ST.ly = P.y;
      f = ST.prog / s.goal; lab = s.nm.toUpperCase() + '  ' + Math.min(100, Math.floor(f * 100)) + '%  - KEEP MOVING';
      if (f >= 1) finish();
    } else if (s.ty === 'boss') {
      const b = ST.boss; f = b && !b.dead ? Math.max(0, b.hp / b.max) : 0; lab = s.nm.toUpperCase() + '  - FIND THE BOSS';
      if (!b || b.dead) { finish(); }
    }
    bar.style.display = 'block'; $('sbT').textContent = lab; $('sbF').style.width = Math.min(100, (s.ty === 'boss' ? f : f) * 100) + '%'; $('sbF').style.background = s.ty === 'boss' ? 'linear-gradient(90deg,#ff4a4a,#ff9a4a)' : 'linear-gradient(90deg,#7dff9b,#ffe27a)';
  };
  // fewer ordinary zombies during a boss hunt
  const _spz = spawnZ; spawnZ = function () { if (ST.on && ST.s && ST.s.ty === 'boss' && !ST.force && Math.random() < .55) return; _spz.apply(this, arguments); if (ST.force && Zs.length) { const z = Zs[Zs.length - 1]; if (z && !z.skin && z.type !== 'boss') applySkin(z, ST.force); } };

  // vampires: lunge at the player and drain health on contact
  const _uV = update;
  update = function (dt) {
    _uV(dt); window.__castT = Math.max(0, (window.__castT || 0) - dt);
    if (G.state !== 'play') return;
    for (const z of Zs) {
      if (z.dead || (z.skin !== 'vampire' && z.skin !== 'vlord' && z.skin !== 'werewolf')) continue;
      const q = z.vq || (z.vq = {cd: R(1, 3), dash: 0, hit: 0});
      if (z.frz > 0 || z.stun > 0) { q.dash = 0; continue; }
      const dx = P.x - z.x, dy = P.y - z.y, d = Math.hypot(dx, dy) || 1;
      q.cd -= dt; q.hit -= dt;
      if (q.dash > 0) { q.dash -= dt; const sp = (z.skin === 'vlord' ? 520 : z.skin === 'werewolf' ? 560 : 460); z.x += dx / d * sp * dt; z.y += dy / d * sp * dt; if (Math.random() < .5) sparks(z.x, z.y - 40, 1, 'rgba(200,20,40,1)', 60);
        if (d < 36 && q.hit <= 0) { q.hit = .8; q.dash = 0; hurtPlayer(z.dmg * 1.4); z.hp = Math.min(z.max, z.hp + z.max * .15); textFx(z.x, z.y - 90, 'DRAIN', '#ff4a6a', 16); } }
      else if (q.cd <= 0 && d > 130 && d < 420) { q.cd = R(2.6, 4.2); q.dash = .38; fx({k: 'ring', x: z.x, y: z.y - 30, r0: 8, r1: 50, d: .3, col: 'rgba(255,40,70,.9)'}); }
    }
  };
  const _da4 = drawAbilFx;
  drawAbilFx = function () {
    _da4();
    if (!ST.on) return;
    for (const q of notes) { const b = Math.sin(q.t * 4) * 3; ctx.save(); ctx.translate(q.x, q.y - 12 + b); ctx.globalCompositeOperation = 'lighter'; const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 34); g.addColorStop(0, 'rgba(255,230,120,.8)'); g.addColorStop(1, 'rgba(255,200,60,0)'); ctx.fillStyle = g; ctx.fillRect(-36, -36, 72, 72); ctx.globalCompositeOperation = 'source-over'; ctx.fillStyle = '#f4ecd0'; ctx.strokeStyle = '#6b4a1a'; ctx.lineWidth = 2; ctx.fillRect(-9, -12, 18, 24); ctx.strokeRect(-9, -12, 18, 24); ctx.fillStyle = '#6b4a1a'; for (let k = 0; k < 3; k++) ctx.fillRect(-6, -7 + k * 6, 12, 2); ctx.restore(); }
    const b = ST.boss; if (b && !b.dead && ST.s.ty === 'boss') { const a = Math.atan2(b.y - P.y, b.x - P.x), d = Math.hypot(b.x - P.x, b.y - P.y); if (d > 260) { ctx.save(); ctx.translate(P.x + Math.cos(a) * 110, P.y - 30 + Math.sin(a) * 110); ctx.rotate(a); ctx.fillStyle = 'rgba(255,70,70,.95)'; ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(16, 0); ctx.lineTo(-8, -11); ctx.lineTo(-3, 0); ctx.lineTo(-8, 11); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore(); } }
  };
  const _go2 = gameOver; gameOver = function () { if (window.__ground) window.__ground.restore(); if (ST.on) { ST.on = false; bar.style.display = 'none'; } return _go2.apply(this, arguments); };
  const _tm = toMenu; toMenu = function () { if (window.__ground) window.__ground.restore(); ST.on = false; bar.style.display = 'none'; closeOv(); return _tm.apply(this, arguments); };
  // menu button
  (function () { const sb = document.getElementById('shopBtn'); if (!sb || document.getElementById('storyBtn')) return; const row = sb.parentElement, r2 = document.createElement('div'); r2.className = row.className; const b = document.createElement('button'); b.className = sb.className; b.id = 'storyBtn'; b.textContent = 'STORY'; b.onclick = () => { try { unlockAudio(); } catch (e) {} openRoute(); }; r2.appendChild(b); row.parentElement.insertBefore(r2, row); })();
  window.__story = {unlockAll() { const R = rt(); R.unlocked = 7; persist(); toast('Story: all stops unlocked'); }, start: startStop, route: openRoute, get st() { return ST; }};

  window.__mm = {cast: tryCast, cds: () => cds, cur: () => cur, set: k => { cur = k; }};
})();

// ===== ANIMATION + LOOK PACK (v0.9.42): monster walk/attack frames, hero cast/dash poses, per-stop ground, rarity card frames
(() => {
  const BASE = (/github\.io|localhost|127\.0\.0\.1/.test(location.host) ? '' : 'https://mikemurphy42.github.io/left-for-food/') + 'art/gem/';
  const ld = n => { const im = new Image(); im.src = BASE + n + '_v1.webp'; return im; };
  const ok = im => im && im.complete && im.naturalWidth;
  // monsters
  const MA = {};
  for (const k of ['vampire', 'vlord', 'werewolf', 'wraith', 'ghoul']) MA[k] = {w: [1, 2, 3, 4].map(n => ld('LFF_Anim_' + k + '_w' + n)), a: [1, 2].map(n => ld('LFF_Anim_' + k + '_a' + n))};
  window.__zf = (z, k) => {
    const A = MA[k]; if (!A || !ok(A.w[0]) || !ok(A.a[0]) || !ok(A.a[1])) return null;
    const q = z.vq, still = z.frz > 0 || z.stun > 0; if (still) return A.w[0];
    const dx = P.x - z.x, dy = P.y - z.y, d = Math.hypot(dx, dy);
    if (q && q.dash > 0) return A.a[1];
    if ((q && q.cd < .35 && q.cd > 0 && d < 420 && d > 130) || d < 62) return A.a[0];
    const f = Math.floor(G.t * 7 + z.ph * 2.2) % 4; const im = A.w[(f + 4) % 4]; return ok(im) ? im : A.w[0];
  };
  // hero poses (drawn over the body)
  const HC = [1, 2, 3, 4, 5, 6].map(n => ld('LFF_Hero_cast' + n)), HD = [1, 2, 3, 4].map(n => ld('LFF_Hero_dash' + n));
  const _dp = drawPlayer;
  drawPlayer = function () {
    _dp.apply(this, arguments);
    if (G.state === 'dying' || G.state === 'over') return;
    let im = null, fl = (P.fa != null ? Math.cos(P.fa) < 0 : P.flip < 0) ? -1 : 1;
    if (P.dashT > 0) { const u = Math.min(.999, 1 - P.dashT / .2); im = HD[Math.floor(u * 4)]; fl = (P.dashX || 0) < -.1 ? -1 : (P.dashX || 0) > .1 ? 1 : fl; }
    else if ((window.__castT || 0) > 0) { const u = Math.min(.999, 1 - window.__castT / .42); im = HC[Math.floor(u * 6)]; }
    if (!ok(im)) return;
    const h = 270, w = h * im.naturalWidth / im.naturalHeight;
    ctx.save(); ctx.translate(P.x, P.y + 4); ctx.scale(fl, 1); ctx.drawImage(im, -w / 2, -h, w, h); ctx.restore();
  };
  // per-stop ground (recolours the street tiles while a story stop is on)
  const GND = {}; const gimg = n => GND[n] || (GND[n] = ld('LFF_Ground' + n));
  for (let n = 1; n <= 8; n++) gimg(n);
  const ORIG = {}; let on = false;
  window.__ground = {
    apply(i) {
      const gi = [6, 4, 1, 5, 2, 3][i]; const g = gi && gimg(gi); if (!g) return; if (on) this.restore();
      const go = () => { if (!ok(g)) return false; for (let n = 0; n < 16; n++) { const key = 'street_' + String(n).padStart(2, '0'), o = ORIG[key] || IMG[key]; if (!o) continue; ORIG[key] = o; const c = document.createElement('canvas'); c.width = o.naturalWidth || o.width; c.height = o.naturalHeight || o.height; const x = c.getContext('2d'); x.drawImage(o, 0, 0); x.globalCompositeOperation = 'source-atop'; x.globalAlpha = .55; x.drawImage(g, 0, 0, c.width, c.height); IMG[key] = c; } on = true; return true; };
      this.want = true; if (!go()) g.addEventListener('load', () => { if (window.__ground.want) go(); }, {once: true});
    },
    restore() { this.want = false; for (const k in ORIG) IMG[k] = ORIG[k]; on = false; }
  };
  // rarity card frames
  const st = document.createElement('style'), F = n => 'url(' + BASE + 'LFF_Frame' + n + '_v1.webp)';
  st.textContent = '.card{background-image:' + F(1) + '!important}.card.unc{background-image:' + F(2) + '!important}.card.rare{background-image:' + F(3) + '!important}.card.epic{background-image:' + F(4) + '!important}.card.gold{background-image:' + F(5) + '!important}';
  document.head.appendChild(st);
})();
