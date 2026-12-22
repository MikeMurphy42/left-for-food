// Modular skeleton character rig: separate body pieces, hierarchy, keyframe tracks.
const LFFRig = (() => {
  const NAMES = ['hips','torso','neck','head','backpack','armR_up','armR_fore','fistR','armL_up','armL_fore','fistL','legR_up','legR_low','bootR','legL_up','legL_low','bootL'];
  const IMV = {front: {}, side: {}, back: {}}; let IM = IMV.front, loaded = false;
  const FAR = ['armL_up','armL_fore','fistL','legL_up','legL_low','bootL'];
  function load(base, cb) { const jobs = []; for (const v of ['front', 'side', 'back']) { const dir = base + (v === 'front' ? 'rig/' : v === 'side' ? 'rig_side/' : 'rig_back/'); NAMES.forEach(k => jobs.push([v, k, dir + k + '.webp'])); if (v !== 'front') FAR.forEach(k => jobs.push([v, k + '_d', dir + k + '_d.webp'])); } let n = 0; jobs.forEach(([v, k, u]) => { const im = new Image(); im.onload = () => { if (++n === jobs.length) { loaded = true; measure('front'); measure('side'); measure('back'); cb && cb(); } }; im.src = u; IMV[v][k] = im; }); }
  // node: img, pivot (fraction of piece), parent attach (fraction of parent piece), sc (relative), back (drawn behind parent), joint (pose key)
  const TREES = {}; TREES.front = {
    n: 'hips', pv: [.5, .5], kids: [
      {n: 'legR_up', at: [.28, .86], pv: [.5, .06], sc: .8, j: 'hpR', back: 1, kids: [{n: 'legR_low', at: [.5, .9], pv: [.5, .05], j: 'knR', kids: [{n: 'bootR', at: [.5, .88], pv: [.5, .12], j: 'anR'}]}]},
      {n: 'legL_up', at: [.72, .86], pv: [.5, .06], sc: .8, j: 'hpL', back: 1, kids: [{n: 'legL_low', at: [.5, .9], pv: [.5, .05], j: 'knL', kids: [{n: 'bootL', at: [.5, .88], pv: [.5, .12], j: 'anL'}]}]},
      {n: 'torso', at: [.5, .1], pv: [.5, .92], j: 'lean', kids: [
        {n: 'backpack', at: [.5, .5], pv: [.5, .5], sc: .95, back: 1},
        {n: 'neck', at: [.5, .06], pv: [.5, .72], sc: .8, back: 1},
        {n: 'armR_up', at: [.09, .1], pv: [.55, .08], sc: .85, j: 'shR', back: 0, kids: [{n: 'armR_fore', at: [.45, .92], pv: [.5, .06], j: 'elR', kids: [{n: 'fistR', at: [.5, .9], pv: [.5, .18], sc: .9, j: 'wrR'}]}]},
        {n: 'armL_up', at: [.91, .1], pv: [.45, .08], sc: .85, j: 'shL', kids: [{n: 'armL_fore', at: [.5, .92], pv: [.5, .06], j: 'elL', kids: [{n: 'fistL', at: [.5, .9], pv: [.5, .18], sc: .9, j: 'wrL'}]}]},
        {n: 'head', at: [.5, .0], pv: [.5, .93], sc: 1.15, j: 'headR'},
      ]},
    ]};

  TREES.back = JSON.parse(JSON.stringify(TREES.front)); (() => { const t = TREES.back.kids.find(k => k.n === 'torso'); const bp = t.kids.find(k => k.n === 'backpack'); t.kids.splice(t.kids.indexOf(bp), 1); delete bp.back; t.kids.splice(t.kids.findIndex(k => k.n === 'armR_up'), 0, bp); })();
  TREES.side = {n: 'hips', pv: [.5, .5], kids: [
    {n: 'legL_up_d', at: [.5, .88], pv: [.5, .06], sc: .8, j: 'hpL', back: 1, kids: [{n: 'legL_low_d', at: [.5, .9], pv: [.5, .05], j: 'knL', kids: [{n: 'bootL_d', at: [.5, .86], pv: [.36, .1], j: 'anL'}]}]},
    {n: 'legR_up', at: [.5, .88], pv: [.5, .06], sc: .8, j: 'hpR', kids: [{n: 'legR_low', at: [.5, .9], pv: [.5, .05], j: 'knR', kids: [{n: 'bootR', at: [.5, .86], pv: [.36, .1], j: 'anR'}]}]},
    {n: 'torso', at: [.5, .1], pv: [.5, .92], j: 'lean', kids: [
      {n: 'backpack', at: [.1, .5], pv: [.6, .5], sc: .95, back: 1},
      {n: 'armL_up_d', at: [.5, .12], pv: [.5, .1], sc: .85, j: 'shL', back: 1, kids: [{n: 'armL_fore_d', at: [.5, .9], pv: [.5, .06], j: 'elL', kids: [{n: 'fistL_d', at: [.5, .9], pv: [.5, .18], sc: .9, j: 'wrL'}]}]},
      {n: 'neck', at: [.55, .06], pv: [.45, .72], sc: .8, back: 1},
      {n: 'head', at: [.55, .0], pv: [.42, .93], sc: 1.15, j: 'headR'},
      {n: 'armR_up', at: [.5, .12], pv: [.5, .1], sc: .85, j: 'shR', kids: [{n: 'armR_fore', at: [.5, .9], pv: [.5, .06], j: 'elR', kids: [{n: 'fistR', at: [.5, .9], pv: [.5, .18], sc: .9, j: 'wrR'}]}]},
    ]},
  ]};
  // keyframe tracks: [[t, value], ...] looping, cosine ease between keys
  function track(keys, t) { t = ((t % 1) + 1) % 1; for (let i = 0; i < keys.length; i++) { const a = keys[i], b = keys[(i + 1) % keys.length], ta = a[0], tb = i + 1 < keys.length ? b[0] : 1 + b[0]; const tt = (i + 1 < keys.length || t >= ta) ? t : t + 1; if (tt >= ta && tt <= tb) { const u = (tt - ta) / (tb - ta || 1), e = .5 - .5 * Math.cos(u * Math.PI); return a[1] + (b[1] - a[1]) * e; } } return keys[0][1]; }
  const shift = (k, d) => k.map(([t, v]) => [(t + d) % 1, v]).sort((a, b) => a[0] - b[0]);
  const AF = {
    run: {len: 1, T: {
      bob: [[0, -10], [.25, 6], [.5, -10], [.75, 6]], lean: [[0, 5], [.5, 5]], headR: [[0, -2], [.25, 2], [.5, -2], [.75, 2]],
      hpR: [[0, -24], [.25, 2], [.5, 24], [.75, 0]], knR: [[0, 6], [.25, 6], [.5, 10], [.75, 60]], anR: [[0, 0], [.5, -10]],
      hpL: [[0, 24], [.25, 0], [.5, -24], [.75, 2]], knL: [[0, 10], [.25, 60], [.5, 6], [.75, 6]], anL: [[0, -10], [.5, 0]],
      shR: [[0, 22], [.5, -26]], elR: [[0, 20], [.5, 45]], shL: [[0, -26], [.5, 22]], elL: [[0, 45], [.5, 20]], wrR: [[0, 0], [.5, 0]], wrL: [[0, 0], [.5, 0]]}},
    idle: {len: 1, T: {
      bob: [[0, 0], [.5, 3]], lean: [[0, 0], [.5, 1.5]], headR: [[0, 0], [.5, -1.5]],
      shR: [[0, 6], [.5, 8]], elR: [[0, 14], [.5, 16]], shL: [[0, -6], [.5, -8]], elL: [[0, 14], [.5, 16]],
      hpR: [[0, -3], [.5, -3]], hpL: [[0, 3], [.5, 3]], knR: [[0, 4], [.5, 4]], knL: [[0, 4], [.5, 4]], anR: [[0, 0], [.5, 0]], anL: [[0, 0], [.5, 0]], wrR: [[0, 0], [.5, 0]], wrL: [[0, 0], [.5, 0]]}},
  };

  const sh2 = (k, d) => k.map(([t, v]) => [(t + d) % 1, v]).sort((a, b) => a[0] - b[0]);
  const hpS = [[0, -32], [.25, 6], [.5, 32], [.75, -4]], knS = [[0, 8], [.25, 40], [.5, 14], [.75, 80]], shS = [[0, 32], [.5, -34]], elS = [[0, -55], [.5, -85]];
  const AS = {
    run: {len: 1, T: {
      bob: [[0, -10], [.25, 6], [.5, -10], [.75, 6]], lean: [[0, 9], [.5, 9]], headR: [[0, -3], [.5, -3]],
      hpR: hpS, knR: knS, anR: [[0, 4], [.5, -12]], hpL: sh2(hpS, .5), knL: sh2(knS, .5), anL: [[0, -12], [.5, 4]],
      shR: shS, elR: elS, shL: sh2(shS, .5), elL: sh2(elS, .5), wrR: [[0, 0], [.5, 0]], wrL: [[0, 0], [.5, 0]]}},
    idle: {len: 1, T: {
      bob: [[0, 0], [.5, 3]], lean: [[0, 1], [.5, 2.5]], headR: [[0, 0], [.5, -1.5]],
      shR: [[0, 4], [.5, 6]], elR: [[0, -30], [.5, -34]], shL: [[0, 8], [.5, 10]], elL: [[0, -30], [.5, -34]],
      hpR: [[0, -3], [.5, -3]], hpL: [[0, 5], [.5, 5]], knR: [[0, 4], [.5, 4]], knL: [[0, 4], [.5, 4]], anR: [[0, 0], [.5, 0]], anL: [[0, 0], [.5, 0]], wrR: [[0, 0], [.5, 0]], wrL: [[0, 0], [.5, 0]]}},
  };
  const A = {front: AF, side: AS, back: AF};
  function pose(anim, t, view) { const o = {}, T = A[view || 'front'][anim].T; for (const k in T) o[k] = track(T[k], t); return o; }
  const D = Math.PI / 180;
  function drawNode(ctx, nd, par, P, depth) {
    const im = IM[nd.n]; if (!im || !im.width) return; const w = im.width, h = im.height;
    ctx.save();
    if (par) { const pw = IM[par.n].width, ph = IM[par.n].height; ctx.translate(nd.at[0] * pw - par.pv[0] * pw, nd.at[1] * ph - par.pv[1] * ph); }
    if (nd.sc) ctx.scale(nd.sc, nd.sc);
    if (nd.j) { let r = P[nd.j] || 0; if (nd.j === 'lean') r = r; ctx.rotate(r * D); }
    const kids = nd.kids || [];
    kids.filter(k => k.back).forEach(k => drawNode(ctx, k, nd, P));
    ctx.drawImage(im, -nd.pv[0] * w, -nd.pv[1] * h);
    kids.filter(k => !k.back).forEach(k => drawNode(ctx, k, nd, P));
    ctx.restore();
  }

  // ---- forward / inverse kinematics for the arms (hand = centre of the fist piece)
  const mmul = (m, n) => [m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1], m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3], m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5]];
  const chainTo = (view, jn) => { const f = (nd, tr) => { tr = tr.concat([nd]); if (nd.j === jn) return tr; for (const k of nd.kids || []) { const r = f(k, tr); if (r) return r; } return null; }; return f(TREES[view], []); };
  function fkPoint(view, P, S, flip, wx, x, y, jn, upto) {
    IM = IMV[view]; const tr = chainTo(view, jn); if (!tr) return null; const G = GR[view];
    let m = [1, 0, 0, 1, x, y]; if (P.fall) { const c = Math.cos(P.fall * D), n = Math.sin(P.fall * D); m = mmul(m, [c, n, -n, c, 0, 0]); }
    m = mmul(m, [S * (flip || 1) * (wx || 1), 0, 0, S, 0, 0]); m = mmul(m, [1, 0, 0, 1, 0, -G + (P.bob || 0)]);
    let pts = null;
    for (let i = 0; i < tr.length; i++) { const nd = tr[i], par = i ? tr[i - 1] : null;
      if (par) { const pw = IM[par.n].width, ph = IM[par.n].height; m = mmul(m, [1, 0, 0, 1, nd.at[0] * pw - par.pv[0] * pw, nd.at[1] * ph - par.pv[1] * ph]); }
      if (nd.sc) m = mmul(m, [nd.sc, 0, 0, nd.sc, 0, 0]);
      if (nd.j) { const r = (P[nd.j] || 0) * D, c = Math.cos(r), n = Math.sin(r); m = mmul(m, [c, n, -n, c, 0, 0]); }
      if (i === tr.length - 1 - (upto || 0) ) { const im = IM[nd.n]; const lx = (.5 - nd.pv[0]) * im.width, ly = (.5 - nd.pv[1]) * im.height; return [m[0] * lx + m[2] * ly + m[4], m[1] * lx + m[3] * ly + m[5], m[4], m[5]]; }
    }
    return null;
  }
  // arm 'R' or 'L'; solves shoulder + elbow so the hand sits on (tx, ty). Mutates P.shX / P.elX. Returns the shoulder pivot.
  function armIK(view, P, S, flip, wx, x, y, side, tx, ty) {
    const sk = 'sh' + side, ek = 'el' + side, wk = 'wr' + side; P[wk] = 0;
    for (let it = 0; it < 14; it++) {
      const h = fkPoint(view, P, S, flip, wx, x, y, wk); if (!h) return null; const ex = tx - h[0], ey = ty - h[1]; if (ex * ex + ey * ey < .09) break;
      P[sk] += 1; const h1 = fkPoint(view, P, S, flip, wx, x, y, wk); P[sk] -= 1; P[ek] += 1; const h2 = fkPoint(view, P, S, flip, wx, x, y, wk); P[ek] -= 1;
      const a = h1[0] - h[0], c = h1[1] - h[1], b = h2[0] - h[0], d = h2[1] - h[1], lam = .6, det = (a * a + c * c + lam) * (b * b + d * d + lam) - Math.pow(a * b + c * d, 2);
      const g1 = a * ex + c * ey, g2 = b * ex + d * ey, n11 = a * a + c * c + lam, n12 = a * b + c * d, n22 = b * b + d * d + lam;
      let ds = (g1 * n22 - g2 * n12) / det, de = (g2 * n11 - g1 * n12) / det; ds = Math.max(-25, Math.min(25, ds)); de = Math.max(-25, Math.min(25, de));
      P[sk] += ds; P[ek] = Math.max(-150, Math.min(-2, P[ek] + de));
    }
    const o = fkPoint(view, P, S, flip, wx, x, y, sk, 0); return o;
  }
  function shoulder(view, P, S, flip, wx, x, y, side) { const o = fkPoint(view, P, S, flip, wx, x, y, 'sh' + side); return o ? [o[2], o[3]] : null; }
  // hips center placed at (x, y - ground); S = overall scale; flip mirrors
  const GR = {front: 300, side: 300, back: 300};
  function measure(v) { IM = IMV[v]; const cv = document.createElement('canvas'); cv.width = 900; cv.height = 900; const g = cv.getContext('2d'); g.translate(450, 450); drawNode(g, TREES[v], null, {}); const d = g.getImageData(0, 0, 900, 900).data; let m = 450; for (let y = 899; y > 450; y--) { let f = 0; for (let x = 0; x < 900; x++) if (d[(y * 900 + x) * 4 + 3] > 40) { f = 1; break; } if (f) { m = y; break; } } GR[v] = m - 450; }
  function draw(ctx, x, y, S, P, flip, view, wx) { view = view || 'front'; IM = IMV[view]; const GROUND = GR[view];
    ctx.save(); ctx.translate(x, y); if (P.fall) ctx.rotate(P.fall * D); ctx.scale(S * (flip || 1) * (wx || 1), S); ctx.translate(0, -GROUND + (P.bob || 0)); drawNode(ctx, TREES[view], null, P); ctx.restore();
  }
  return {load, draw, pose, armIK, shoulder, fkPoint, A, IMV, TREES, get loaded() { return loaded; }};
})();
