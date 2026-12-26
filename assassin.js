// assassin.js - the little round hooded assassin (Brotato style): no arms, floating modular knives.
// Pieces live in art/asn/. 4-way facing: side (left/right), front (face, moving down), back (moving up).
// Knives orbit evenly around the body. Auto-attack: thrust, sometimes a dual thrust, and every 3rd attack an
// overhead sweep that alternates down-slash / up-slash. Hits spawn a white slash crescent + a soft swoosh sound.
(() => {
  const NAMES = ['hood_f', 'hood_f_hurt', 'hood_s', 'hood_b', 'body_f', 'body_s', 'body_b', 'boot_s', 'blade_0', 'blade_1', 'blade_2', 'blade_3', 'handle_0', 'handle_1', 'handle_2', 'knife_throw'];
  const ARMS = new Image(); ARMS.src = 'art/asn/arms.webp'; const ARC = {"hl": [0, 0, 115, 312], "hr": [119, 0, 116, 311], "fl": [239, 0, 283, 173], "fr": [526, 0, 282, 173], "sl": [812, 0, 124, 312], "sr": [940, 0, 124, 312]};
  const A = {}; let loaded = 0;
  NAMES.forEach(n => { const im = new Image(); im.onload = () => loaded++; im.src = 'art/asn/' + n + '.webp'; A[n] = im; });
  const ready = () => loaded === NAMES.length && ARMS.complete && ARMS.width > 0;
  const S = 1.0, KS = .58, Q = S / .62, ORB_R = 118, BLADES = [0, 1, 2, 3, 0, 1], HANDLES = [0, 1, 2, 0, 1, 2];
  const kc = {};
  function knifeImg(i) {
    const b = BLADES[i % 6], h = HANDLES[i % 6], key = b + '_' + h; if (kc[key]) return kc[key];
    const bi = A['blade_' + b], hi = A['handle_' + h], ov = 16, H = bi.height + hi.height - ov, W = Math.max(bi.width, hi.width);
    const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
    g.drawImage(bi, (W - bi.width) / 2, 0); g.drawImage(hi, (W - hi.width) / 2, bi.height - ov); c._fix = 1; return kc[key] = c;
  }
  // ---- state
  const K = {orb: 0, cd: .4, n: 0, list: [], sl: [], atkN: 0, sweepDir: 1};
  const reset = () => { K.orb = 0; K.cd = .5; K.list = []; K.sl = []; K.atkN = 0; G.kn = 1; G.kdmg = 1; G.kspd = 1; };
  const _newRun = newRun; newRun = function () { _newRun(); reset(); };
  ARTS.push(
    {nm: 'Floating Knife', ds: '+1 knife orbiting you (max 6). You start with one.', ic: 'i_boomerang_blade', c: '#cfd8ff', ap: () => { G.kn = Math.min(6, (G.kn || 1) + 1); }},
    {nm: 'Whetstone', ds: 'Knives hit 25% harder', ic: 'i_perk_damage', c: '#ff8a8a', ap: () => { G.kdmg = (G.kdmg || 1) * 1.25; }},
    {nm: 'Quick Hands', ds: 'Knives attack 20% faster', ic: 'i_lightning', c: '#ffe96b', ap: () => { G.kspd = (G.kspd || 1) * 1.2; }});
  const cen = () => ({x: P.x, y: P.y - 58});
  const nearest = (cx, cy, maxD, skip) => { let best = null, bd = maxD * maxD; for (const z of Zs) { if (z.dead || (skip && skip.has(z))) continue; const d = (z.x - cx) ** 2 + (z.y - cy) ** 2; if (d < bd) { bd = d; best = z; } } return best; };
  function dmgNow() { const crit = Math.random() < .12; return [18 * P.dmgM * (G.kdmg || 1) * (crit ? 2.2 : 1) * (1 + .05 * (G.wave || 1)), crit]; }
  function strike(z, k) { const [d, crit] = dmgNow(); const c = cen(), dx = z.x - c.x, dy = z.y - c.y, l = Math.hypot(dx, dy) || 1; hitZ(z, d, null, dx / l * 110, dy / l * 110); if (crit) G.hitStop = Math.max(G.hitStop || 0, .05); }
  function launch(k, z, type) {
    const c = cen(); k.st = 1; k.t = 0; k.type = type; k.ta = Math.atan2(z.y - c.y, z.x - c.x); k.reach = Math.min(Math.hypot(z.x - c.x, z.y - c.y) + 30, 230); k.hit = new Set(); k.did = false; k.sd = K.sweepDir;
    sfx(type === 'sweep' ? 'sweep' : 'slash', type === 'sweep' ? .9 : .7);
  }
  function tick(dt) {
    const n = Math.max(1, G.kn || 1); while (K.list.length < n) K.list.push({st: 0, t: 0, ext: 0, a: 0}); K.list.length = n;
    K.orb += dt * 4.5; const c = cen();
    K.list.forEach((k, i) => { k.base = K.orb + i * 6.2832 / n; });
    K.cd -= dt * (G.kspd || 1);
    if (K.cd <= 0 && !G.waveEnding) {
      const z = nearest(c.x, c.y, 300);
      if (!z) K.cd = .08; else {
        const ang = Math.atan2(z.y - c.y, z.x - c.x), idle = K.list.filter(k => !k.st);
        if (!idle.length) K.cd = .06; else {
          const dif = k => { let d = Math.abs(Math.atan2(Math.sin(k.base - ang), Math.cos(k.base - ang))); return d; };
          idle.sort((a, b) => dif(a) - dif(b)); K.atkN++; const sweep = K.atkN % 3 === 0; if (sweep) K.sweepDir *= -1;
          launch(idle[0], z, sweep ? 'sweep' : 'thrust');
          if (!sweep && idle.length > 1 && Math.random() < .3) { const z2 = nearest(c.x, c.y, 300, new Set([z])) || z; launch(idle[1], z2, 'thrust'); }
          K.cd = .62;
        }
      }
    }
    for (const k of K.list) {
      if (!k.st) { k.ext = Math.max(0, k.ext - dt * 6); continue; }
      k.t += dt;
      if (k.type === 'thrust') {
        const t = k.t; k.ext = t < .1 ? 1 - (1 - t / .1) ** 2 : t < .17 ? 1 : Math.max(0, 1 - (t - .17) / .16);
        if (!k.did && t > .08) { k.did = true; const dx = Math.cos(k.ta), dy = Math.sin(k.ta), L = ORB_R + k.reach;
          for (const z of Zs) { if (z.dead) continue; const px = z.x - c.x, py = z.y - c.y, pr = px * dx + py * dy, pd = Math.abs(px * -dy + py * dx); if (pr > 0 && pr < L + 26 && pd < 50) strike(z, k); }
          K.sl.push({x: c.x + dx * (ORB_R + k.reach * .75), y: c.y + dy * (ORB_R + k.reach * .75), a: k.ta, r: 60, w: .9, t: 0, d: .2, k: 'thrust'}); }
        if (t > .33) { k.st = 0; k.ext = 0; }
      } else {
        const t = k.t; k.ext = t < .05 ? t / .05 : t < .24 ? 1 : Math.max(0, 1 - (t - .24) / .12);
        k.sw = t < .05 ? 0 : t < .2 ? (t - .05) / .15 : 1;
        if (!k.did && t > .11) { k.did = true; const R2 = ORB_R + 130;
          for (const z of Zs) { if (z.dead) continue; const px = z.x - c.x, py = z.y - c.y, d = Math.hypot(px, py); if (d > R2) continue; const da = Math.abs(Math.atan2(Math.sin(Math.atan2(py, px) - k.ta), Math.cos(Math.atan2(py, px) - k.ta))); if (da < 1.15 || d < 60) strike(z, k); }
          K.sl.push({x: c.x, y: c.y, a: k.ta, r: ORB_R + 96, sd: k.sd, t: 0, d: .26, k: 'sweep'}); }
        if (t > .37) { k.st = 0; k.ext = 0; }
      }
    }
    for (let i = K.sl.length - 1; i >= 0; i--) { K.sl[i].t += dt; if (K.sl[i].t > K.sl[i].d) K.sl.splice(i, 1); }
  }
  const _u = update;
  update = function (dt) { window.AURA = window.AURA_NOW || 0; window.AURA_NOW = 0; _u(dt); if (G.state === 'play') tick(dt); };

  // ---- drawing
  const dimg = (im, x, y, ax, ay, sc, flip, rot) => { const w = im.width * sc, h = im.height * sc; ctx.save(); ctx.translate(x, y); if (rot) ctx.rotate(rot); if (flip < 0) ctx.scale(-1, 1); ctx.drawImage(im, -w * ax, -h * ay, w, h); ctx.restore(); };
  function knifePos(k, i, c) {
    const bob = Math.sin(G.t * 3 + i * 1.7) * 5, th = k.base, ox = Math.cos(th) * ORB_R, oy = Math.sin(th) * ORB_R * .55 + bob;
    let x = c.x + ox, y = c.y + oy, rot = th + 1.5708;
    if (k.st) {
      let ax, ay, arot;
      if (k.type === 'thrust') { const d = ORB_R + k.reach; ax = c.x + Math.cos(k.ta) * d; ay = c.y + Math.sin(k.ta) * d; arot = k.ta + 1.5708; }
      else { const ang = k.ta + k.sd * (-1.0 + 2.0 * k.sw), d = ORB_R + 70; ax = c.x + Math.cos(ang) * d; ay = c.y + Math.sin(ang) * d; arot = ang + 1.5708 + k.sd * .5; }
      x += (ax - x) * k.ext; y += (ay - y) * k.ext; let dr = Math.atan2(Math.sin(arot - rot), Math.cos(arot - rot)); rot += dr * k.ext;
    }
    return {x, y, rot};
  }
  function drawKnife(k, i, c) { const p = knifePos(k, i, c), im = knifeImg(i), w = im.width * KS, h = im.height * KS; ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.drawImage(im, -w / 2, -h / 2, w, h); ctx.restore(); }
  function drawSlashes() {
    for (const s of K.sl) {
      const u = s.t / s.d, al = 1 - u; ctx.save(); ctx.globalAlpha = al; ctx.lineJoin = 'round';
      if (s.k === 'thrust') { ctx.translate(s.x, s.y); ctx.rotate(s.a); const L = 85 * (.6 + u * .6); ctx.fillStyle = '#fff'; ctx.strokeStyle = '#ff3a4a'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(-L, 0); ctx.quadraticCurveTo(0, -14 * al - 4, L * .7, 0); ctx.quadraticCurveTo(0, 14 * al + 4, -L, 0); ctx.fill(); ctx.stroke(); }
      else { const a0 = s.a - s.sd * 1.05, a1 = s.a + s.sd * (-1.05 + 2.1 * Math.min(1, u * 2.2)), r = s.r; ctx.translate(s.x, s.y); ctx.fillStyle = '#fff'; ctx.strokeStyle = '#ff3a4a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, 0, r, a0, a1, s.sd < 0); ctx.arc(0, 0, r - 26 * (1 - u * .5), a1, a0, s.sd > 0); ctx.closePath(); ctx.fill(); ctx.stroke(); }
      ctx.restore();
    }
  }
  // arms: real art (LFF_Arms_Sheet_v2). swing while walking, flinch when hit, raised out when the knives attack
  const AK = .2, APIV = {hl: [.62, .1], hr: [.38, .1], fl: [.86, .32], fr: [.14, .32], sl: [.5, .1], sr: [.5, .1]};
  function drawArm(sx, sy, side, view, flip, pm, w, lift) {
    let a = Math.sin(w + (side > 0 ? 0 : Math.PI)) * (view === 's' ? .7 : .35) * pm, key, rot;
    if (view === 's') { key = side > 0 ? 'sr' : 'sl'; a = a * (1 - lift) - 1.6 * lift; rot = -a; }
    else if (lift > .35) { key = side < 0 ? 'fl' : 'fr'; rot = side * -.15 * lift; }
    else { key = side < 0 ? 'hl' : 'hr'; rot = a * side * .5 + side * .1; }
    const rc = ARC[key], pv = APIV[key], iw = rc[2] * AK, ih = rc[3] * AK;
    ctx.save(); ctx.translate(sx, sy); if (view === 's') ctx.scale(flip, 1); ctx.rotate(rot); ctx.drawImage(ARMS, rc[0], rc[1], rc[2], rc[3], -iw * pv[0], -ih * pv[1], iw, ih); ctx.restore();
  }
  function armLift() { let l = 0; for (const k of K.list) if (k.st) l = Math.max(l, k.ext || 0); if ((P.hurt || 0) > 0) l = Math.max(l, Math.min(1, P.hurt * 3)); return l; }
  function drawBody(view, flip, pm) {
    const w = P.walk, hopL = pm * Math.max(0, Math.sin(w)) * 10, hopR = pm * Math.max(0, -Math.sin(w)) * 10;
    const body = A['body_' + view], hoodN = view === 'f' ? ((P.hurt || 0) > 0 ? 'hood_f_hurt' : 'hood_f') : 'hood_' + view, hood = A[hoodN], boot = A.boot_s;
    const bh = body.height * S, bw = body.width * S, bBot = -14, bTop = bBot - bh, hy = bTop + bh * .26 - 4 * Math.sin(w * 2 + .8) * pm, bs = S * .62;
    const bodyY = bBot - 2 + Math.abs(Math.sin(w)) * 0;
    if (view === 's') {
      const fx = flip, bx = Math.sin(w) * 13 * pm; dimg(boot, -bx * fx - 3 * fx, -hopL, .5, 1, bs, fx); dimg(boot, bx * fx + 3 * fx, -hopR, .5, 1, bs, fx);
      const sy = bTop + bh * .36, sx = 2 * flip, lf = armLift();
      drawArm(sx - 3 * flip, sy, -1, 's', flip, pm, w, 0);
      dimg(body, 0, bodyY, .5, 1, S, flip); drawArm(sx, sy, 1, 's', flip, pm, w, lf); dimg(hood, 3 * flip, hy, .5, 1, S, flip);
    } else {
      dimg(boot, -21, -hopL, .5, 1, bs, -1); dimg(boot, 21, -hopR, .5, 1, bs, 1);
      dimg(body, 0, bodyY, .5, 1, S, 1); { const sy = bTop + bh * .38, sh = bw * .3, lf = armLift(); drawArm(-sh, sy, -1, view, 1, pm, w, lf); drawArm(sh, sy, 1, view, 1, pm, w, lf); } dimg(hood, 0, hy, .5, 1, S, 1);
    }
    return {bTop, bh, bw};
  }
  const _dp = drawPlayer;
  drawPlayer = function () {
    if (!ready()) return _dp();
    const mv = moveVec(), moving = mv[0] || mv[1];
    let want = P.fa == null ? Math.PI / 2 : P.fa; if (P.aimT > 0) want = P.aim; else if (moving) want = Math.atan2(mv[1], mv[0]);
    if (P.fa == null) P.fa = want; let dA = want - P.fa; dA = Math.atan2(Math.sin(dA), Math.cos(dA)); P.fa += dA * .3;
    const ca = Math.cos(P.fa), sa = Math.sin(P.fa), view = sa > .72 ? 'f' : sa < -.72 ? 'b' : 's', flip = ca < 0 ? -1 : 1;
    const dead = G.state === 'dying' || G.state === 'over'; const pm = moving && !dead ? 1 : 0;
    ctx.save(); ctx.translate(P.x, P.y);
    // shadow
    ctx.fillStyle = 'rgba(0,0,0,.38)'; ctx.beginPath(); ctx.ellipse(0, -2, 52, 16, 0, 0, 6.283); ctx.fill();
    // aura glow
    if (window.AURA > 0 && !dead) { const gr = Math.max(120, Math.min(window.AURA * .8, 220)), pl = .93 + .07 * Math.sin(G.t * 1.3); ctx.save(); ctx.globalCompositeOperation = 'lighter'; const g = ctx.createRadialGradient(0, -58, gr * .15, 0, -58, gr * pl); g.addColorStop(0, 'rgba(190,150,255,.0)'); g.addColorStop(.7, 'rgba(190,150,255,.22)'); g.addColorStop(1, 'rgba(190,150,255,0)'); ctx.fillStyle = g; ctx.fillRect(-gr * 1.2, -58 - gr * 1.2, gr * 2.4, gr * 2.4); ctx.restore(); }
    if (dead) { const u = Math.min(1, (P.dieT || 0) / .5); ctx.rotate(u * 1.45 * (flip)); ctx.scale(1 + .1 * u, 1 - .15 * u); }
    const c = {x: 0, y: -46};
    // knives behind (upper half of orbit)
    const list = dead ? [] : K.list; const kb = [], kf = [];
    list.forEach((k, i) => { const th = k.base; (Math.sin(th) < -.2 && !k.st ? kb : kf).push([k, i]); });
    for (const [k, i] of kb) drawKnife(k, i, c);
    ctx.save(); ctx.scale(.8, .8); drawBody(view, flip, pm); ctx.restore();
    for (const [k, i] of kf) drawKnife(k, i, c);
    ctx.restore();
    drawSlashes();
  };
})();
