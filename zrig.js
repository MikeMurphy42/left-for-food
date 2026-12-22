// Zombie paper-doll rig: 6 enemy types, 3 views, shamble/attack/fall poses, blood stains, flying limbs.
const LFFZ = (() => {
  const D = Math.PI / 180, CH = ['worker', 'scientist', 'suit', 'runner', 'brute', 'boss'];
  const PC = ['head', 'torso', 'hips', 'armU', 'armF', 'legU', 'legL'];
  const IM = {}; let loaded = false, nLoad = 0, nTot = 0;
  const TH = {worker: 104, scientist: 108, suit: 116, runner: 108, brute: 150, boss: 210};
  const ARMW = {worker: 1, scientist: 1, suit: 1, runner: 1, brute: 1, boss: 1};
  function load(base, cb) {
    for (const c of CH) { IM[c] = {f: {}, s: {}, b: {}}; for (const v of ['f', 's', 'b']) for (const p of PC) {
      const names = [p]; if (v === 's' && (p === 'armU' || p === 'armF' || p === 'legU' || p === 'legL')) names.push(p + '_d');
      for (const nm of names) { nTot++; const im = new Image(); im.onload = im.onerror = () => { if (++nLoad === nTot) { measure(); loaded = true; cb && cb(); } }; im.src = base + c + '_' + v + '_' + nm + '.webp'; IM[c][v][nm] = im; } } }
  }
  // trees: n = piece, at = attach on parent (fractions), pv = own pivot, j = pose joint, mir = mirror, back = draw before parent, lim = limb tag for severing
  function treeFB() {
    return {n: 'hips', pv: [.5, .5], kids: [
      {n: 'legU', at: [.3, .85], pv: [.5, .06], j: 'hpR', back: 1, lim: 'legR', kids: [{n: 'legL', at: [.5, .92], pv: [.5, .05], j: 'knR'}]},
      {n: 'legU', at: [.7, .85], pv: [.5, .06], j: 'hpL', back: 1, mir: 1, lim: 'legL', kids: [{n: 'legL', at: [.5, .92], pv: [.5, .05], j: 'knL', mir: 1}]},
      {n: 'torso', at: [.5, .12], pv: [.5, .95], j: 'lean', kids: [
        {n: 'head', at: [.5, .04], pv: [.5, .93], j: 'headR'},
        {n: 'armU', at: [.1, .13], pv: [.5, .08], j: 'shR', lim: 'armR', kids: [{n: 'armF', at: [.5, .92], pv: [.5, .06], j: 'elR'}]},
        {n: 'armU', at: [.9, .13], pv: [.5, .08], j: 'shL', mir: 1, lim: 'armL', kids: [{n: 'armF', at: [.5, .92], pv: [.5, .06], j: 'elL', mir: 1}]},
      ]},
    ]};
  }
  const TREES = {f: treeFB(), b: treeFB(), s: {n: 'hips', pv: [.5, .5], kids: [
    {n: 'legU_d', at: [.5, .85], pv: [.5, .06], j: 'hpL', back: 1, lim: 'legL', kids: [{n: 'legL_d', at: [.5, .92], pv: [.5, .05], j: 'knL'}]},
    {n: 'legU', at: [.5, .85], pv: [.5, .06], j: 'hpR', back: 1, lim: 'legR', kids: [{n: 'legL', at: [.5, .92], pv: [.5, .05], j: 'knR'}]},
    {n: 'torso', at: [.5, .12], pv: [.5, .95], j: 'lean', kids: [
      {n: 'armU_d', at: [.5, .13], pv: [.5, .08], j: 'shL', back: 1, lim: 'armL', kids: [{n: 'armF_d', at: [.5, .92], pv: [.5, .06], j: 'elL'}]},
      {n: 'head', at: [.55, .04], pv: [.45, .93], j: 'headR'},
      {n: 'armU', at: [.5, .13], pv: [.5, .08], j: 'shR', lim: 'armR', kids: [{n: 'armF', at: [.5, .92], pv: [.5, .06], j: 'elR'}]},
    ]},
  ]}};
  const GR = {}; // measured per char/view: {top, bot} relative to the hips pivot at scale 1
  function measure() {
    const cv = document.createElement('canvas'); cv.width = 520; cv.height = 620; const c = cv.getContext('2d', {willReadFrequently: true});
    for (const ch of CH) { GR[ch] = {}; for (const v of ['f', 's', 'b']) {
      c.clearRect(0, 0, 520, 620); drawNode(c, TREES[v], IM[ch][v], poseOf(v, 'idle', 0, 0), {sc: 1, ch, v}, 260, 300);
      const d = c.getImageData(0, 0, 520, 620).data; let top = 620, bot = 0;
      for (let y = 0; y < 620; y++) { for (let x = 0; x < 520; x += 2) if (d[(y * 520 + x) * 4 + 3] > 40) { if (y < top) top = y; if (y > bot) bot = y; } }
      GR[ch][v] = {top: top - 300, bot: bot - 300};
    } }
  }
  function poseOf(v, anim, t, a) {
    const ph = t * 6.283, s = Math.sin(ph), c = Math.cos(ph), P = {lean: 0, headR: 0, shR: 0, elR: 0, shL: 0, elL: 0, hpR: 0, knR: 0, hpL: 0, knL: 0, bob: 0};
    if (anim === 'idle') { P.lean = v === 's' ? 5 : 0; P.shR = v === 's' ? -70 : 12; P.shL = v === 's' ? -64 : -12; P.elR = v === 's' ? -14 : 6; P.elL = v === 's' ? -14 : -6; P.bob = s * .8; return P; }
    if (v === 's') {
      P.hpR = s * 26; P.hpL = -s * 26; P.knR = Math.max(0, 14 + 20 * c); P.knL = Math.max(0, 14 - 20 * c);
      P.lean = 7 + s * 1.5; P.headR = -5 - s * 2; P.bob = -Math.abs(s) * 3.5;
      const q = a > 0 ? Math.sin(Math.min(1, a) * 3.14) : 0;
      P.shR = -74 + 10 * s - q * 34; P.shL = -66 - 10 * s - q * 34; P.elR = -12 - q * 12; P.elL = -12 - q * 12; P.lean += q * 9;
    } else {
      P.hpR = s * 9; P.hpL = -s * 9; P.knR = Math.max(0, -s * 12); P.knL = Math.max(0, s * 12);
      P.lean = s * 2.5; P.headR = -s * 3; P.bob = -Math.abs(s) * 4;
      const q = a > 0 ? Math.sin(Math.min(1, a) * 3.14) : 0;
      P.shR = 16 + 7 * c + q * 40; P.shL = -16 - 7 * c - q * 40; P.elR = 10 + q * 25; P.elL = -10 - q * 25;
    }
    return P;
  }
  function deadPose(v, u) { const e = 1 - Math.pow(1 - Math.min(1, u), 3); return {lean: -4 * e, headR: -12 * e, shR: (v === 's' ? -20 : 55) * e, elR: 18 * e, shL: (v === 's' ? 30 : -60) * e, elL: -18 * e, hpR: 12 * e, knR: 18 * e, hpL: -10 * e, knL: 28 * e, bob: 0}; }
  // draw a node tree; origin (x,y) = hips pivot in canvas px; o.sc = scale; o.lost = {armR:1,...}; o.stain = [{p,ox,oy,s,k}]
  function drawNode(ctx, nd, imgs, P, o, x, y) {
    ctx.save(); ctx.translate(x, y + (P.bob || 0) * o.sc); walk(ctx, nd, imgs, P, o, null, null); ctx.restore();
  }
  function walk(ctx, nd, imgs, P, o, pw, ph) {
    const im = imgs[nd.n]; if (!im || !im.width) return; const w = im.width * o.sc, h = im.height * o.sc;
    const kids = nd.kids || [];
    // we are at the node's pivot, already rotated
    for (const k of kids) if (k.back) kid(ctx, k, imgs, P, o, w, h, nd);
    if (nd.mir) { ctx.save(); ctx.scale(-1, 1); }
    ctx.drawImage(im, -nd.pv[0] * w, -nd.pv[1] * h, w, h);
    if (o.stain && !nd.mir) { const base = nd.n.replace('_d', ''); for (const st of o.stain) if (st.p === base) { const im2 = o.stImg[st.k]; if (im2 && im2.width) { const sw = st.s * w, sh = sw * im2.height / im2.width; ctx.globalAlpha = .92; ctx.drawImage(im2, (-nd.pv[0] + .5 + st.ox) * w - sw / 2, (-nd.pv[1] + .5 + st.oy) * h - sh / 2, sw, sh); ctx.globalAlpha = 1; } } }
    if (nd.mir) ctx.restore();
    for (const k of kids) if (!k.back) kid(ctx, k, imgs, P, o, w, h, nd);
  }
  function kid(ctx, k, imgs, P, o, w, h, par) {
    if (k.lim && o.lost && o.lost[k.lim]) return;
    const kim = imgs[k.n]; if (!kim || !kim.width) return;
    ctx.save(); ctx.translate((-par.pv[0] + k.at[0]) * w, (-par.pv[1] + k.at[1]) * h);
    let a = k.j ? (P[k.j] || 0) : 0; ctx.rotate(a * D); walk(ctx, k, imgs, P, o);
    ctx.restore();
  }
  // main entry: feet at (x,y)
  function draw(ctx, x, y, ch, view, flip, S, anim, t, atkA, o2) {
    if (!loaded) return false; const imgs = IM[ch][view], g = GR[ch][view]; if (!g) return false;
    const sc = TH[ch] / (GR[ch].f.bot - GR[ch].f.top) * S; o2 = o2 || {};
    const P = o2.fall != null ? deadPose(view, o2.fall) : poseOf(view, anim, t, atkA || 0);
    if (o2.hit) { P.lean -= 12 * o2.hit; P.headR -= 8 * o2.hit; }
    ctx.save(); ctx.translate(x, y);
    if (o2.fall != null) { const e = 1 - Math.pow(1 - Math.min(1, o2.fall), 3); ctx.rotate(e * 88 * D * (o2.dir || 1) * flip * (view === 's' ? 1 : -1)); }
    ctx.scale(view === 's' ? flip : 1, 1);
    if (o2.bright) ctx.filter = 'brightness(2.4)';
    const o = {sc, lost: o2.lost, stain: o2.stain, stImg: STIMG};
    drawNode(ctx, TREES[view], imgs, P, o, 0, -g.bot * sc);
    ctx.restore(); return true;
  }
  const STIMG = {};
  function setStains(m) { Object.assign(STIMG, m); }
  function pieceImg(ch, p, v) { return IM[ch] && IM[ch][v || 'f'][p]; }
  function ready() { return loaded; }
  function height(ch) { return TH[ch]; }
  function scaleOf(ch) { return TH[ch] / (GR[ch].f.bot - GR[ch].f.top); }
  return {load, draw, ready, setStains, pieceImg, height, scaleOf, CH};
})();
