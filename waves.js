// waves.js - Brotato-style timed waves with a shop between waves (v0.9.13)
// Wave 1 lasts 25s, each wave +5s, up to 60s. When the timer ends the zombies pop, loot flies to you,
// then the shop opens. Gold you collect is your shop money. Level-up cards still work as before.
(() => {
  const WDUR = w => Math.min(60, 25 + 5 * (w - 1));
  const css = document.createElement('style');
  css.textContent = `
#modeTag{display:none!important}
#waveTag{position:fixed;left:50%;top:46px;transform:translateX(-50%);z-index:9;font-weight:900;font-size:22px;letter-spacing:.06em;color:#fff;text-shadow:0 3px 0 #000,0 0 8px #000,2px 0 0 #000,-2px 0 0 #000;pointer-events:none;display:none;text-align:center;line-height:1}
#waveTag small{display:block;font-size:11px;color:#ffe08a;letter-spacing:.14em;margin-bottom:2px}
#waveTag.low b{color:#ff5a5a}
#shop{background:rgba(8,6,16,.86);flex-direction:column;align-items:center;justify-content:center;gap:8px;z-index:22}
#shop .shT{font-weight:900;font-size:26px;color:#ffe08a;text-shadow:0 3px 0 #000;letter-spacing:.06em}
#shop .shG{font-weight:900;font-size:17px;color:#ffd24a}
#shop .shRow{display:flex;gap:10px;justify-content:center;align-items:stretch}
#shop .it{width:min(21vw,165px);min-width:118px;border-radius:14px;border:3px solid var(--c,#8af);background:linear-gradient(180deg,#2a2440,#171227);color:#fff;padding:8px 8px 10px;display:flex;flex-direction:column;align-items:center;gap:4px;text-align:center;box-shadow:0 4px 0 #000}
#shop .it img{width:46px;height:46px;object-fit:contain}
#shop .it b{font-size:13px;line-height:1.1;color:var(--c,#fff)}
#shop .it span{font-size:11px;line-height:1.15;color:#d8d4ee;min-height:40px}
#shop .it button{margin-top:auto;width:100%;min-height:36px;border-radius:10px;border:2px solid #000;background:#3fbf5a;color:#fff;font-weight:900;font-size:15px;box-shadow:0 3px 0 #000}
#shop .it button.no{background:#555;color:#aaa}
#shop .it.sold{opacity:.35}
#shop .shBtns{display:flex;gap:12px}
#shop .shBtns button{min-height:44px;padding:0 20px;border-radius:12px;border:3px solid #000;font-weight:900;font-size:17px;color:#fff;box-shadow:0 4px 0 #000}
#shop #shRe{background:#6a5cd6}#shop #shGo{background:#e8a516;color:#1b1200}
@media (max-height:420px){#shop{gap:5px}#shop .shT{font-size:20px}#shop .it img{width:34px;height:34px}#shop .it span{min-height:30px;font-size:10px}#shop .it button{min-height:30px;font-size:13px}#shop .shBtns button{min-height:38px}}`;
  document.head.appendChild(css);
  const tag = document.createElement('div'); tag.id = 'waveTag'; document.body.appendChild(tag);
  const shop = document.createElement('div'); shop.id = 'shop'; shop.className = 'overlay';
  shop.innerHTML = '<div class="shT" id="shT">WAVE 1 CLEARED</div><div class="shG" id="shG"></div><div class="shRow" id="shRow"></div><div class="shBtns"><button id="shRe"></button><button id="shGo">NEXT WAVE</button></div>';
  document.body.appendChild(shop);
  let offers = [], rr = 0;

  const priceArt = () => Math.round((14 + G.wave * 4) * R(.9, 1.15));
  function makeOffers() {
    offers = [];
    const pool = ARTS.slice(); const spells = cardPool().filter(c => c.t === 'ability'); const nS = Math.min(2, spells.length);
    for (let i = 0; i < nS; i++) { const c = spells.splice(Math.random() * spells.length | 0, 1)[0]; offers.push({nm: c.nm, ds: c.ds, ic: c.ic, c: c.c, price: Math.round(12 + (ab[c.k] || 0) * 8 + G.wave * 3), tag: 'SPELL', buy: () => { ab[c.k]++; hudAbil(); }}); }
    while (offers.length < 4 && pool.length) { const a = pool.splice(Math.random() * pool.length | 0, 1)[0]; offers.push({nm: a.nm, ds: a.ds, ic: a.ic, c: a.c, price: priceArt(), buy: a.ap}); }
  }
  const rerollCost = () => 2 + G.wave + rr * 2;
  function draw() {
    $('shT').textContent = 'WAVE ' + G.wave + ' CLEARED'; $('shG').innerHTML = '&#129689; ' + Math.floor(G.gold) + ' gold';
    const row = $('shRow'); row.innerHTML = '';
    offers.forEach((o, i) => {
      const d = document.createElement('div'); d.className = 'it' + (o.sold ? ' sold' : ''); d.style.setProperty('--c', o.c || '#8af');
      d.innerHTML = '<img src="art/' + o.ic + '.webp"><b>' + o.nm + '</b><span>' + o.ds + '</span>';
      const b = document.createElement('button'); b.textContent = o.sold ? 'SOLD' : o.price + ' g'; if (o.sold || G.gold < o.price) b.className = 'no';
      b.onclick = () => { if (o.sold || G.gold < o.price) { sfx('hurt', .3); return; } G.gold -= o.price; G.spent = (G.spent || 0) + o.price; o.sold = 1; o.buy(); if (typeof hudBtns === 'function') hudBtns(); sfx('pickup', .9); draw(); };
      d.appendChild(b); row.appendChild(d);
    });
    $('shRe').innerHTML = 'REROLL ' + rerollCost() + ' g';
  }
  $('shRe').onclick = () => { const c = rerollCost(); if (G.gold < c) { sfx('hurt', .3); return; } G.gold -= c; G.spent = (G.spent || 0) + c; rr++; makeOffers(); sfx('level', .5); draw(); };
  function openShop() {
    G.state = 'shop'; rr = 0; P.hp = Math.min(P.max, P.hp + P.max * .2); makeOffers(); draw(); shop.style.display = 'flex'; sfx('level', 1);
  }
  $('shGo').onclick = () => {
    shop.style.display = 'none'; G.wave++; G.waveT = 0; G.waveDur = WDUR(G.wave); G.waveEnding = false; G.state = 'play';
    toast('WAVE ' + G.wave); sfx('alarm', .6); shake(.25); if (typeof spawnAcc !== 'undefined') spawnAcc = 0;
  };
  function endWave() {
    G.waveEnding = true; G.endT = 0; const bonus = 10 + 4 * G.wave; G.gold += bonus; textFx(P.x, P.y - 110, '+' + bonus + ' gold', '#ffd24a', 20); sfx('level', 1); shake(.5);
    fx({k: 'ring', x: P.x, y: P.y, r0: 20, r1: 520, d: .7, col: 'rgba(255,230,140,.9)'});
  }

  const _newRun = newRun; newRun = function () { _newRun(); G.wave = 1; G.waveT = 0; G.waveDur = WDUR(1); G.waveEnding = false; G.spent = 0; shop.style.display = 'none'; };
  const _update = update; update = function (dt) {
    if (G.waveEnding) {
      G.endT += dt; if (typeof spawnAcc !== 'undefined') spawnAcc = 0;
      for (const z of Zs) if (!z.dead) zKill(z);
      for (const g of gems) if (g.k !== 'chest') { const dx = P.x - g.x, dy = P.y - g.y, d = Math.hypot(dx, dy) || 1, v = Math.min(d, 900 * dt); g.x += dx / d * v; g.y += dy / d * v; }
    }
    _update(dt);
    if (G.state === 'play' && G.wave && !G.waveEnding) { G.waveT += dt; if (G.waveT >= G.waveDur) endWave(); }
    if (G.state === 'play' && G.waveEnding && G.endT > 1.4) openShop();
  };
  const _gameOver = gameOver; gameOver = function () { G.gold += G.spent || 0; G.spent = 0; G.wave = 0; shop.style.display = 'none'; _gameOver(); };
  const _toMenu = toMenu; toMenu = function () { G.wave = 0; shop.style.display = 'none'; _toMenu(); };
  setInterval(() => {
    const on = G.wave > 0 && (G.state === 'play' || G.state === 'level' || G.state === 'pause');
    const sd = on ? 'block' : 'none'; if (tag.style.display !== sd) tag.style.display = sd; if (!on) return;
    const left = Math.max(0, Math.ceil(G.waveDur - G.waveT)); const cn = left <= 5 && !G.waveEnding ? 'low' : ''; if (tag.className !== cn) tag.className = cn;
    const tx = '<small>WAVE ' + G.wave + '</small><b>' + (G.waveEnding ? 'CLEAR!' : left) + '</b>'; if (tag.tx !== tx) { tag.tx = tx; tag.innerHTML = tx; }
  }, 150);
})();
