// juice.js - Brotato-style game feel: squash and stretch, bouncy walking, popping numbers (v0.9.14)
(() => {
  let pm = 0;
  const sq = (x, y, sx, sy, rot, fn) => { const c = Math.cos(rot || 0), s = Math.sin(rot || 0), a = c * sx, b = s * sx, d = -s * sy, e = c * sy; ctx.save(); ctx.transform(a, b, d, e, x - a * x - d * y, y - b * x - e * y); const r = fn(); ctx.restore(); return r; };
  const _dp = drawPlayer;
  drawPlayer = function () {
    const mv = moveVec(), mvg = (mv[0] || mv[1]) ? 1 : 0; pm += (mvg - pm) * .2;
    const s = Math.sin(P.walk * 2); let sx = 1 - .05 * s * pm, sy = 1 + .06 * s * pm + .015 * Math.sin(G.t * 3) * (1 - pm), rot = .05 * Math.sin(P.walk) * pm;
    const h = Math.max(0, P.hurt || 0) / .4; sx *= 1 + .18 * h; sy *= 1 - .14 * h;
    if (P.dashT > 0) { sx *= 1.25; sy *= .85; }
    sy *= 1 + .04 * Math.min(1, P.recoil || 0);
    if (G.waveT < .35 && G.wave) { const u = 1 - G.waveT / .35; sy *= 1 + .12 * u * u; sx *= 1 - .06 * u * u; }
    return sq(P.x, P.y, sx, sy, rot, () => _dp());
  };
  const _dz = drawZombie;
  drawZombie = function (z) {
    const s = Math.sin(z.ph * 2); let sx = 1 - .05 * s, sy = 1 + .07 * s; const o = z.ouch || 0;
    if (o > 0) { const h = Math.min(1, o / .15); sx *= 1 + .22 * h; sy *= 1 - .18 * h; }
    return sq(z.x, z.y, sx, sy, .05 * Math.sin(z.ph), () => _dz(z));
  };
  let pg = 0; const _u = update;
  update = function (dt) { _u(dt); if (G.gold > pg && G.state === 'play' && !G.waveEnding && pg > 0) textFx(P.x + R(-24, 24), P.y - 86, '+' + (G.gold - pg), '#ffd24a', 14); pg = G.gold; };
})();
