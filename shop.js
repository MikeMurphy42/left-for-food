'use strict';
// LEFT FOR FOOD - main menu shop: guns, bullets, magic, evolutions, perks, mystery crates, awards.
// Gold and gems are only ever earned in the game. Nothing here costs real money.
const GUN_ORDER = ['pistol', 'smg', 'shotgun', 'rifle', 'crossbow', 'sniper', 'flame', 'plasma', 'minigun'];
const BASE_SPELLS = () => Object.keys(ABIL).filter(k => !ABIL[k].fus);
const FUS_SPELLS = () => Object.keys(ABIL).filter(k => ABIL[k].fus);
const PERKS = {
  hp: {nm: 'Vitality', ds: '+10% max health per level (up to +60%)', base: 80, max: 6, ic: 'i_perk_health'},
  dmg: {nm: 'Intelligence', ds: '+5% damage per level (up to +25%)', base: 100, max: 5, ic: 'i_perk_damage'},
  magic: {nm: 'Arcane Effuse', ds: '+3% spell size per level (up to +12%)', base: 110, max: 4, ic: 'i_orbit_spears'},
  cd: {nm: 'Fast Casting', ds: '-2% cooldowns per level (up to -10%)', base: 120, max: 5, ic: 'i_perk_speed'},
  res: {nm: 'Resistance', ds: '-5% damage taken per level (up to -20%)', base: 110, max: 4, ic: 'i_perk_health'},
  xp: {nm: 'Mana Refining', ds: '+3% XP per level (up to +18%)', base: 90, max: 6, ic: 'i_perk_magnet'},
  spd: {nm: 'Haste', ds: '+5% move speed per level (up to +20%)', base: 90, max: 4, ic: 'i_perk_speed'},
  magnet: {nm: 'Explorer', ds: '+10% pickup range per level (up to +50%)', base: 70, max: 5, ic: 'i_perk_magnet'},
  luck: {nm: 'Gold Luck', ds: '+8% gold after each run (up to +96%)', base: 90, max: 12, ic: 'i_gold_coin'},
};
const RAR = {common: '#9aa3b8', uncommon: '#5cff8a', rare: '#4aa8ff', epic: '#c46bff', legendary: '#ffb92e'};
const weapUpCost = (k, lv) => Math.round((60 + WEAPONS[k].price * .25) * lv);
const ammoUpCost = (a, lv) => Math.round(AMMOS[a].price * .6 * lv);
const abilUpCost = (k, lv) => Math.round((50 + ABIL[k].price * .3) * lv);
const perkCost = (k, lv) => Math.round(PERKS[k].base * Math.pow(lv + 1, 1.6) / 10) * 10;
let shopTab = 'magic', ammoW = 'pistol';

function ammoFx(a, L) {
  if (a === 'frost') return 'Slows zombies for ' + (2 + .5 * (L - 1)).toFixed(1) + 's';
  if (a === 'fire') return 'Burns ' + (6 * (1 + .3 * (L - 1))).toFixed(0) + '/s for ' + (2.2 + .4 * (L - 1)).toFixed(1) + 's';
  if (a === 'poison') return 'Poison ' + (5 * (1 + .3 * (L - 1))).toFixed(0) + '/s for ' + (3 + .6 * (L - 1)).toFixed(1) + 's';
  if (a === 'shock') return 'Arcs to ' + (1 + L) + ' zombies';
  if (a === 'expl') return 'Blast radius ' + (80 + 8 * (L - 1)) + ', damage ' + Math.round(24 * (1 + .25 * (L - 1)));
  if (a === 'ap') return 'Pierces +' + (2 + (L >= 3) + (L >= 5)) + ' zombies, +25% damage';
  return 'Plain rounds';
}
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
function row(o) {
  const r = el('div', 'row' + (o.done ? ' done' : '')); r.style.setProperty('--c', o.col || '#667');
  r.innerHTML = '<img src="art/' + o.ic + '.webp"><div class="tx"><b>' + o.nm + '</b><small>' + o.ds + '</small>' + (o.bar != null ? '<div class="bar"><i style="width:' + Math.min(100, o.bar * 100) + '%"></i></div>' : '') + '</div>' + (o.tag ? '<div class="tg">' + o.tag + '</div>' : '');
  if (o.btn) { const b = el('button', o.gem ? 'gem' : '', o.btn); b.disabled = !o.can; b.onclick = () => { o.fn(); persist(); sfx('gold', .6); renderShop(true); }; r.appendChild(b); }
  return r;
}
const buy = (cost, fn) => () => { if (save.gold >= cost) { save.gold -= cost; fn(); } };

function renderAmmo(body, ammoW) {
  const n0 = body.children.length;
    for (const a of WAMMO[ammoW]) {
      const A = AMMOS[a], L = aLv(ammoW, a), nm = ammoName(ammoW, a) + (ammoW === 'flame' ? '' : ' rounds');
      if (a === 'std') { body.appendChild(row({ic: A.ic, nm: nm, ds: A.ds + ' · gets stronger with the gun level', tag: 'OWNED', col: '#889', done: 1})); continue; }
      if (!L) body.appendChild(row({ic: A.ic, nm, ds: A.ds + ' · ' + ammoFx(a, 1), tag: 'LOCKED', btn: A.price + ' gold', can: save.gold >= A.price, fn: buy(A.price, () => { save.WA[ammoW + ':' + a] = 1; }), col: '#778'}));
      else { const c = ammoUpCost(a, L); body.appendChild(row({ic: A.ic, nm, ds: ammoFx(a, L) + (L < 5 ? '  →  next: ' + ammoFx(a, L + 1) : ''), tag: 'LV ' + L, bar: L / 5, btn: L >= 5 ? 'MAX' : 'UPGRADE ' + c, can: L < 5 && save.gold >= c, fn: buy(c, () => { save.WA[ammoW + ':' + a] = L + 1; }), col: A.col ? A.col.replace(',1)', ',1)') : '#aaa'})); }
    }
  for (let i = n0; i < body.children.length; i++) body.children[i].classList.add('subrow');
}
let openGun = null;
function renderShop(keep) {
  const body = $('shopBody'), top = body.scrollTop; body.innerHTML = '';
  $('sGold').textContent = save.gold; $('sGems').textContent = save.gems;
  const tabs = $('shopTabs'); tabs.innerHTML = '';
  [['magic', 'MAGIC'], ['evolve', 'EVOLVE'], ['fusion', 'FUSION'], ['perks', 'PERKS'], ['crates', 'CRATES'], ['awards', 'AWARDS']].forEach(([k, t]) => { const b = el('button', shopTab === k ? 'on' : '', t); b.onclick = () => { shopTab = k; renderShop(); $('shopBody').scrollTop = 0; }; tabs.appendChild(b); });
  if (shopTab === 'guns') {
    body.appendChild(el('div', 'sh-note', 'Unlocked guns can show up on level-up cards during a run. Gun levels make that gun hit harder (+20% each). Tap Bullet upgrades under a gun to unlock and level the bullet types that only work for that gun. You still start every run with the pistol.'));
    for (const k of GUN_ORDER) {
      const w = WEAPONS[k], lv = save.W[k] || 0, dps = Math.round((w.dmg * (w.n || 1) / w.rate) * wMul(k) * (lv ? 1 : 1));
      if (!lv) body.appendChild(row({ic: w.ic, nm: w.nm, ds: w.ds, tag: w.rar.toUpperCase(), btn: w.price + ' gold', can: save.gold >= w.price, fn: buy(w.price, () => { save.W[k] = 1; }), col: RAR[w.rar]}));
      else { const c = weapUpCost(k, lv); body.appendChild(row({ic: w.ic, nm: w.nm, ds: w.ds + ' · about ' + dps + ' damage/sec', tag: w.rar.toUpperCase() + ' · LV ' + lv, bar: lv / 10, btn: lv >= 10 ? 'MAX' : 'UPGRADE ' + c, can: lv < 10 && save.gold >= c, fn: buy(c, () => { save.W[k] = lv + 1; }), col: RAR[w.rar]})); }
      if (lv) { const tg = el('button', 'subtog' + (openGun === k ? ' on' : ''), (openGun === k ? '▾ ' : '▸ ') + 'Bullet upgrades for ' + w.nm); tg.onclick = () => { openGun = openGun === k ? null : k; renderShop(true); }; body.appendChild(tg); if (openGun === k) renderAmmo(body, k); }
    }
  } else if (shopTab === 'magic') {
    body.appendChild(el('div', 'sh-note', 'Every spell can show up on level-up cards in a run. Spell levels bought here make that spell hit harder (+10% each) in every run. A spell stops at level 3 until it evolves (the first evolution is free, the other two are bought in EVOLVE).'));
    for (const k of BASE_SPELLS()) {
      const A = ABIL[k], lv = save.AB[k] ? (save.AL[k] || 1) : 0;
      if (!lv) body.appendChild(row({ic: A.ic, nm: A.nm, ds: A.d(1), tag: A.rar.toUpperCase(), btn: A.price + ' gold', can: save.gold >= A.price, fn: buy(A.price, () => { save.AB[k] = 1; save.AL[k] = 1; }), col: RAR[A.rar]}));
      else { const c = abilUpCost(k, lv); body.appendChild(row({ic: A.ic, nm: A.nm, ds: A.d(3), tag: A.rar.toUpperCase() + ' · LV ' + lv, bar: lv / 10, btn: lv >= 10 ? 'MAX' : 'UPGRADE ' + c, can: lv < 10 && save.gold >= c, fn: buy(c, () => { save.AL[k] = lv + 1; }), col: RAR[A.rar]})); }
    }
  } else if (shopTab === 'evolve') {
    body.appendChild(el('div', 'sh-note', 'Each spell has THREE evolution paths. Unlock a path here. In a run, a spell at level 3 offers an Evolution card; if more than one path is unlocked you get to choose.'));
    for (const k of BASE_SPELLS()) {
      const A = ABIL[k], have = !!save.AB[k]; body.appendChild(el('div', 'sh-sec', A.nm.toUpperCase() + (have ? '' : '  (unlock the spell first)')));
      for (const q of ['A', 'B', 'C']) { const E = A.evo[q], got = !!save.EV[k + q];
        body.appendChild(row({ic: A.ic, nm: E.nm, ds: E.d, tag: got ? 'UNLOCKED' : 'LOCKED', btn: got ? 'OWNED' : E.price + ' gold', can: have && !got && save.gold >= E.price, fn: buy(E.price, () => { save.EV[k + q] = 1; }), col: got ? '#ff9bff' : '#778', done: got})); }
    }
  } else if (shopTab === 'fusion') {
    body.appendChild(el('div', 'sh-note', 'FUSIONS merge two spells into a brand new one. Unlock a recipe here. In a run, when BOTH spells are at level 3 you get a Fusion card. The two spells are used up and the fusion takes their place.'));
    for (const f of FUS_SPELLS()) { const A = ABIL[f], [x, y] = A.fus, got = !!save.FU[f];
      body.appendChild(row({ic: A.ic, nm: A.nm, ds: ABIL[x].nm + ' + ' + ABIL[y].nm + '. ' + A.forms.base.d, tag: got ? A.rar.toUpperCase() + ' · OWNED' : A.rar.toUpperCase(), btn: got ? 'OWNED' : A.price + ' gold', can: !got && save.gold >= A.price, fn: buy(A.price, () => { save.FU[f] = 1; }), col: RAR[A.rar], done: got})); }
  } else if (shopTab === 'perks') {
    body.appendChild(el('div', 'sh-note', 'Permanent stats. They apply at the start of every run.'));
    for (const k in PERKS) { const p = PERKS[k], lv = save.PK[k] || 0, c = perkCost(k, lv);
      body.appendChild(row({ic: p.ic, nm: p.nm, ds: p.ds, tag: 'LV ' + lv, bar: lv / (p.max || 12), btn: lv >= (p.max || 12) ? 'MAX' : 'UPGRADE ' + c, can: lv < (p.max || 12) && save.gold >= c, fn: buy(c, () => { save.PK[k] = lv + 1; }), col: '#8fb6ff'})); }
  } else if (shopTab === 'crates') {
    body.appendChild(el('div', 'sh-note', 'Gems are super rare and only drop from zombies (or awards). One gem opens one crate. Gems can never be bought with real money.'));
    const b = el('button', 'big-btn', 'OPEN A CRATE  (1 gem)'); b.disabled = save.gems < 1; b.onclick = () => openCrate(); body.appendChild(b);
    body.appendChild(el('div', 'sh-sec', 'WHAT CAN BE INSIDE'));
    for (const [r, t] of [['common', 'Gold (100 to 200)'], ['uncommon', 'More gold, a gem, or +1 spell level'], ['rare', 'A new gun, +2 gun levels, or a new bullet type'], ['epic', '3 gems or a free evolution path'], ['legendary', '10 gems or 2000 gold']]) {
      const d = el('div', 'row'); d.style.setProperty('--c', RAR[r]); d.innerHTML = '<div class="tx"><b style="color:' + RAR[r] + '">' + r.toUpperCase() + '</b><small>' + t + '</small></div>'; body.appendChild(d); }
  } else if (shopTab === 'awards') {
    body.appendChild(el('div', 'sh-sec', 'THE STORY OF GARY'));
    for (const c of STORY) { const d = !!(save.story && save.story[c.id]); body.appendChild(row({ic: d ? 'i_gem' : 'i_skull', nm: c.t, ds: d ? c.d : 'To unlock: ' + c.h, tag: d ? 'DONE' : 'LOCKED', bar: d ? 1 : 0, col: d ? '#7dff9b' : '#778', done: d})); }
    body.appendChild(el('div', 'sh-sec', 'AWARDS'));
    const got = ACH.filter(a => save.ACH[a.id]).length; body.appendChild(el('div', 'sh-note', 'Awards unlock by themselves when a run ends. ' + got + ' of ' + ACH.length + ' done.'));
    for (const a of ACH) { const v = Math.min(a.goal, a.v(save.ST)), d = !!save.ACH[a.id], rw = a.gold ? a.gold + ' gold' : a.gems + ' gem' + (a.gems > 1 ? 's' : '');
      const sh = a.fmt ? fmt(v) + ' / ' + fmt(a.goal) : v + ' / ' + a.goal;
      body.appendChild(row({ic: a.gems ? 'i_gem' : 'i_gold_coin', nm: a.nm, ds: a.ds + ' · reward ' + rw + ' · ' + sh, tag: d ? 'DONE' : '', bar: v / a.goal, col: d ? '#7dff9b' : '#778', done: d})); }
    const S = save.ST; body.appendChild(el('div', 'sh-sec', 'YOUR RECORD'));
    body.appendChild(el('div', 'sh-note', 'Runs ' + S.runs + ' · Kills ' + S.kills + ' · Buildings razed ' + S.razed + ' · Best ' + fmt(save.best) + ' · Highest level ' + S.maxLevel + ' · Evolutions ' + S.evolves + ' · Gems found ' + S.gemsFound + ' · Crates opened ' + S.crates));
  }
  if (keep) body.scrollTop = top;
}
function shopOpen() { show('menu', false); show('shop', true); renderShop(); }
function shopClose() { show('shop', false); $('mGold').textContent = save.gold; $('mGems').textContent = save.gems; show('menu', true); }
$('shopBtn').onclick = () => { unlockAudio(); shopOpen(); };
$('shopBack').onclick = shopClose;

// ------------------------------------------------------------ mystery crates
const mkGold = g => ({r: g >= 2000 ? 'legendary' : g >= 400 ? 'uncommon' : 'common', nm: g + ' Gold', ic: 'i_gold_coin', ap: () => { save.gold += g; }});
const mkGems = g => ({r: g >= 10 ? 'legendary' : g >= 3 ? 'epic' : 'uncommon', nm: g + ' Gem' + (g > 1 ? 's' : ''), ic: 'i_gem', ap: () => { save.gems += g; }});
const pickOf = a => a.length ? a[Math.random() * a.length | 0] : null;
const LOOT = [
  {w: 20, mk: () => mkGold(100)}, {w: 20, mk: () => mkGold(150)}, {w: 20, mk: () => mkGold(200)},
  {w: 8, mk: () => mkGold(400)}, {w: 6, mk: () => mkGold(700)}, {w: 5, mk: () => mkGems(1)},
  {w: 5, mk: () => { const k = pickOf(BASE_SPELLS().filter(k => save.AB[k] && (save.AL[k] || 1) < 10)); return k && {r: 'uncommon', nm: ABIL[k].nm + ' +1 Level', ic: ABIL[k].ic, ap: () => { save.AL[k] = (save.AL[k] || 1) + 1; }}; }},
  {w: 4, mk: () => { const k = pickOf(GUN_ORDER.filter(k => !save.W[k])); return k && {r: 'rare', nm: WEAPONS[k].nm + ' Unlocked', ic: WEAPONS[k].ic, ap: () => { save.W[k] = 1; }}; }},
  {w: 3, mk: () => { const k = pickOf(GUN_ORDER.filter(k => save.W[k] && save.W[k] < 9)); return k && {r: 'rare', nm: WEAPONS[k].nm + ' +2 Levels', ic: WEAPONS[k].ic, ap: () => { save.W[k] += 2; }}; }},
  {w: 4, mk: () => { const o = []; for (const k of GUN_ORDER) if (save.W[k]) for (const a of WAMMO[k]) if (a !== 'std' && !save.WA[k + ':' + a]) o.push([k, a]); const p = pickOf(o); return p && {r: 'rare', nm: ammoName(p[0], p[1]) + ' for ' + WEAPONS[p[0]].nm, ic: AMMOS[p[1]].ic, ap: () => { save.WA[p[0] + ':' + p[1]] = 1; }}; }},
  {w: 2, mk: () => mkGems(3)},
  {w: 4, mk: () => { const k = pickOf(BASE_SPELLS().filter(k => !save.AB[k])); return k && {r: ABIL[k].rar === 'common' ? 'uncommon' : ABIL[k].rar, nm: ABIL[k].nm + ' Unlocked', ic: ABIL[k].ic, ap: () => { save.AB[k] = 1; save.AL[k] = 1; }}; }},
  {w: 2.5, mk: () => { const f = pickOf(FUS_SPELLS().filter(f => !save.FU[f])); return f && {r: ABIL[f].rar === 'epic' ? 'legendary' : 'epic', nm: ABIL[f].nm + ' Fusion', ic: ABIL[f].ic, ap: () => { save.FU[f] = 1; }}; }},
  {w: 2, mk: () => { const o = []; for (const k of BASE_SPELLS()) if (save.AB[k]) for (const q of ['A', 'B', 'C']) if (!save.EV[k + q]) o.push([k, q]); const p = pickOf(o); return p && {r: 'epic', nm: ABIL[p[0]].evo[p[1]].nm + ' Evolution', ic: ABIL[p[0]].ic, ap: () => { save.EV[p[0] + p[1]] = 1; }}; }},
  {w: .6, mk: () => mkGems(10)}, {w: .4, mk: () => mkGold(2000)},
];
const fallbackLoot = () => mkGold(500);
function rollLoot() { const tot = LOOT.reduce((a, l) => a + l.w, 0); let r = Math.random() * tot; for (const l of LOOT) { r -= l.w; if (r <= 0) return l.mk() || fallbackLoot(); } return fallbackLoot(); }
function fillerLoot() { for (let t = 0; t < 8; t++) { const l = LOOT[Math.random() * LOOT.length | 0].mk(); if (l) return l; } return mkGold(100); }
let crateBusy = false, tickRaf = 0;
function openCrate() {
  if (crateBusy || save.gems < 1) return; crateBusy = true; save.gems--; save.ST.crates++;
  const win = rollLoot(); win.ap(); const got = checkAch(); persist();
  const strip = $('crStrip'), WIN_I = 38, N = 46; strip.innerHTML = ''; strip.style.transition = 'none'; strip.style.transform = 'translateX(0)';
  for (let i = 0; i < N; i++) { const it = i === WIN_I ? win : fillerLoot(), c = el('div', 'crit', '<img src="art/' + it.ic + '.webp"><span style="color:' + RAR[it.r] + '">' + it.nm + '</span>'); c.style.setProperty('--c', RAR[it.r]); if (i === WIN_I) c.id = 'crWin'; strip.appendChild(c); }
  $('crRes').textContent = 'Opening...'; $('crAgain').style.visibility = 'hidden'; $('crDone').style.visibility = 'hidden'; show('crate', true);
  const vw = $('crView').clientWidth, target = -(WIN_I * 128 + 60 - vw / 2) + (Math.random() * 70 - 35);
  requestAnimationFrame(() => requestAnimationFrame(() => { strip.style.transition = 'transform 4.6s cubic-bezier(.1,.55,.12,1)'; strip.style.transform = 'translateX(' + target + 'px)'; }));
  let last = -1; const tick = () => { const m = new DOMMatrix(getComputedStyle(strip).transform), idx = Math.floor((-m.m41 + vw / 2) / 128); if (idx !== last) { last = idx; sfx('beep', .18); } tickRaf = requestAnimationFrame(tick); }; tick();
  setTimeout(() => {
    cancelAnimationFrame(tickRaf); $('crWin').classList.add('win'); sfx(win.r === 'common' ? 'gold' : 'level', .9);
    $('crRes').innerHTML = '<span style="color:' + RAR[win.r] + '">' + win.r.toUpperCase() + '</span><br>' + win.nm + (got.length ? '<br><small style="color:#ffe27a">&#127942; ' + got.map(a => a.nm).join(', ') + '</small>' : '');
    $('crAgain').style.visibility = save.gems > 0 ? 'visible' : 'hidden'; $('crAgain').textContent = 'OPEN ANOTHER (' + save.gems + ' gem' + (save.gems === 1 ? '' : 's') + ')'; $('crDone').style.visibility = 'visible'; crateBusy = false;
  }, 4900);
}
$('crAgain').onclick = () => { renderShop(true); openCrate(); };
$('crDone').onclick = () => { show('crate', false); renderShop(true); };
window.__shop = {renderShop, shopOpen, openCrate, rollLoot, LOOT};
