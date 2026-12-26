'use strict';
// LEFT FOR FOOD - 2D build. Gary, Indiana. Everything on the street can be shot, blasted and burned down.
const $ = id => document.getElementById(id);
const PROF = (() => { try { const p = JSON.parse(localStorage.getItem('lff2d_profiles') || 'null'); if (p && p.list && p.list.length && p.list.some(x => x.id === p.cur)) return p; } catch (e) {} return {list: [{id: 'p1', name: 'Player 1'}], cur: 'p1'}; })();
const SAVE_KEY = PROF.cur === 'p1' ? 'lff2d_save_v1' : 'lff2d_save_v1_' + PROF.cur;
const DIFFS = {easy: {nm: 'Easy', hp: .9, dmg: .8, spd: .95, spawn: 1, gold: 1, ds: 'Slower, weaker zombies. Good for kids.'}, normal: {nm: 'Normal', hp: 1.9, dmg: 2.1, spd: 1.1, spawn: 1.6, gold: 1, ds: 'The intended challenge. Upgrades matter.'}, hard: {nm: 'Hard', hp: 2.3, dmg: 2.2, spd: 1.15, spawn: 1.8, gold: 1.25, ds: 'Tough and crowded. +25% gold.'}, nightmare: {nm: 'Nightmare', hp: 3.2, dmg: 3, spd: 1.22, spawn: 2.3, gold: 1.5, ds: 'Brutal. +50% gold.'}};
const DF = () => DIFFS[save.diff] || DIFFS.normal;
const TUNE = {hp: 3.4, ramp: .12, spawn: .85, dmg: 1.6, wsp: 1.0, spd: 1, xpg: 1.28};
try { Object.assign(TUNE, JSON.parse(localStorage.getItem('lff_tune') || '{}')); } catch (e) {}
const tuneHp = () => TUNE.hp * (1 + TUNE.ramp * Math.max(0, (G.wave || 1) - 1));
let save = {gold: 0, best: 0, seen: 0, diff: 'normal', set: {music: 'on', track: 'dusk', sfx: 'on', gore: 'on'}};
try { const s = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null'); if (s) { save = Object.assign(save, s); save.set = Object.assign({music: 'on', track: 'dusk', sfx: 'on', gore: 'on'}, s.set || {}); if (!save.set.av || save.set.av < 2) { save.set.track = 'dusk'; save.set.av = 2; } } } catch (e) {}
const defMeta = () => ({gems: 0, W: {pistol: 1}, WA: {}, AB: {lightning: 1}, AL: {}, EV: {}, PK: {hp: 0, dmg: 0, spd: 0, magic: 0, magnet: 0, luck: 0, cd: 0, res: 0, xp: 0}, ACH: {}, FU: {}, wAm: {}, ST: {runs: 0, kills: 0, time: 0, razed: 0, maxLevel: 1, evolves: 0, gold: 0, crates: 0, gemsFound: 0}});
(function migrate() { const d = defMeta(); for (const k in d) { if (typeof d[k] === 'object') save[k] = Object.assign(d[k], save[k] || {}); else if (save[k] == null) save[k] = d[k]; } save.PK = Object.assign(d.PK, save.PK); save.ST = Object.assign(d.ST, save.ST); })();
const persist = () => { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) {} };
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const R = (a, b) => a + Math.random() * (b - a);
const fmt = s => (s / 60 | 0) + ':' + String(s % 60 | 0).padStart(2, '0');

// ------------------------------------------------------------------ canvas
const cv = $('c'), ctx = cv.getContext('2d', {alpha: false});
let W = 1, H = 1, DPR = 1, RS = 1, Z = 1, vigC = null;
function resize() {
  DPR = Math.min(window.devicePixelRatio || 1, 2) * RS; W = innerWidth; H = innerHeight;
  cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR);
  Z = clamp(Math.min(W, H) / 700, .5, 1.05);
  vigC = document.createElement('canvas'); vigC.width = 256; vigC.height = 256;
  const g = vigC.getContext('2d'), gr = g.createRadialGradient(128, 128, 60, 128, 128, 182);
  gr.addColorStop(0, 'rgba(2,4,12,0)'); gr.addColorStop(1, 'rgba(2,4,12,.78)'); g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
}
addEventListener('resize', resize);

// ------------------------------------------------------------------ art
const IMG = {}, BB = {};
const ART = [];
for (let i = 0; i < 16; i++) ART.push('street_' + String(i).padStart(2, '0'));
ART.push('house', 'store', 'garage', 'lab', 'warehouse', 'diner', 'diner_damaged', 'warehouse_damaged', 'bus', 'sedan', 'dumpster', 'barricade',
  'survivor', 'zombie_scientist', 'zombie_suit', 'zombie_worker', 'walk_survivor', 'walk_zombie_scientist', 'walk_zombie_suit', 'walk_zombie_worker',
  'muzzle_flash_a', 'muzzle_flash_b', 'muzzle_flash_c', 'shotgun_blast', 'hit_spark_a', 'hit_spark_b', 'shockwave_ring', 'energy_orb', 'aura_ring_a', 'aura_ring_b',
  'magic_circle_a', 'magic_circle_b', 'level_up_burst', 'pickup_sparkle', 'explosion_sheet', 'fire_sheet', 'smoke_puff_a', 'smoke_puff_b', 'smoke_puff_c', 'poison_cloud',
  'blood_splat_01', 'blood_splat_02', 'blood_splat_03', 'blood_splat_04', 'blood_splat_05', 'blood_splat_06', 'blood_vignette', 'acid_splat_01',
  'blood_pool_01', 'blood_pool_02', 'blood_pool_03', 'blood_pool_04', 'scorch_mark_01', 'scorch_mark_02', 'cracks_01', 'cracks_02', 'acid_puddle_01',
  'i_boomerang_blade', 'i_drone', 'i_xp_gem', 'i_gem', 'i_gold_coin', 'i_medkit', 'i_pipe_bomb');
function bboxOf(im) {
  const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const g = c.getContext('2d'); g.drawImage(im, 0, 0);
  const d = g.getImageData(0, 0, c.width, c.height).data; let x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1;
  for (let y = 0; y < c.height; y += 2) for (let x = 0; x < c.width; x += 2) if (d[(y * c.width + x) * 4 + 3] > 40) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  return [x0, y0, x1, y1];
}
function tinted(im, col) { const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const g = c.getContext('2d'); g.drawImage(im, 0, 0); g.globalCompositeOperation = 'source-atop'; g.fillStyle = col; g.fillRect(0, 0, c.width, c.height); c._fix = 1; return c; }
function loadAll(extra) {
  let done = 0; const list = ART.concat(extra || []);
  return Promise.all(list.map(n => new Promise(res => {
    const im = new Image(); im.onload = () => { IMG[n] = im; $('loadFill').style.transform = 'scaleX(' + (++done / list.length) + ')'; res(); };
    im.onerror = () => { done++; res(); }; im.src = 'art/' + n + '.webp';
  }))).then(() => {
    for (const n of ['house', 'store', 'garage', 'lab', 'warehouse', 'diner', 'bus', 'sedan', 'dumpster', 'barricade', 'survivor', 'zombie_scientist', 'zombie_suit', 'zombie_worker']) if (IMG[n]) BB[n] = bboxOf(IMG[n]);
    IMG.i_gem_p = IMG.i_gem;
    for (const n of ['smoke_puff_a', 'smoke_puff_b', 'smoke_puff_c']) IMG[n + '_d'] = tinted(IMG[n], 'rgba(0,0,0,.55)');
    for (const n of ['survivor', 'zombie_scientist', 'zombie_suit', 'zombie_worker']) IMG[n + '_w'] = tinted(IMG[n], '#fff');
    for (const n of ['house', 'store', 'garage', 'lab', 'bus', 'sedan', 'dumpster', 'barricade', 'diner', 'warehouse']) { IMG[n + '_w'] = tinted(IMG[n], '#fff'); IMG[n + '_b'] = tinted(IMG[n], 'rgba(18,9,4,.58)'); }
    for (const n of ['diner', 'warehouse']) IMG[n + '_b'] = IMG[n + '_damaged'];
  });
}
const glowCache = {};
function glowTex(col) {
  if (glowCache[col]) return glowCache[col];
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, col); gr.addColorStop(.35, col.replace(/[\d.]+\)$/, '.35)')); gr.addColorStop(1, col.replace(/[\d.]+\)$/, '0)')); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); c._fix = 1; return glowCache[col] = c;
}
const shTex = (() => { const c = document.createElement('canvas'); c.width = 96; c.height = 36; const g = c.getContext('2d'); g.fillStyle = 'rgba(0,0,0,.38)'; g.beginPath(); g.ellipse(48, 18, 47, 17, 0, 0, 6.283); g.fill(); c._fix = 1; return c; })();   // one ready-made shadow instead of drawing a new shape each time
const markTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 32; const g = c.getContext('2d'), gr = g.createRadialGradient(16, 16, 1, 16, 16, 15); gr.addColorStop(0, 'rgba(10,6,4,.95)'); gr.addColorStop(.55, 'rgba(25,14,8,.8)'); gr.addColorStop(.8, 'rgba(255,120,40,.5)'); gr.addColorStop(1, 'rgba(255,120,40,0)'); g.fillStyle = gr; g.fillRect(0, 0, 32, 32); c._fix = 1; return c; })();

// ------------------------------------------------------------------ world
const T = 512, GN = 11, WW = T * GN;
let seedv = 1;
const rnd = () => { seedv |= 0; seedv = seedv + 0x6D2B79F5 | 0; let t = Math.imul(seedv ^ seedv >>> 15, 1 | seedv); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const BDEF = {house: {hp: 260, s: .92, nm: 'House'}, store: {hp: 300, s: .92, nm: 'Store'}, garage: {hp: 280, s: .92, nm: 'Garage'}, lab: {hp: 340, s: .92, nm: 'Lab'}, warehouse: {hp: 420, s: .92, nm: 'Warehouse'}, diner: {hp: 320, s: .92, nm: 'Diner'}};
const PDEF = {sedan: {hp: 80, s: .6, boom: [170, 85]}, bus: {hp: 210, s: .6, boom: [230, 120]}, dumpster: {hp: 70, s: .42}, barricade: {hp: 90, s: .42}};
const roadAt = (i, j) => i >= 0 && j >= 0 && i < GN && j < GN && (i % 2 === 0 || j % 2 === 0);
let TILES = [], OBJS = [], DEAD = new Set(), RAZED = 0;
function mkObj(kind, cx, cy, isB, id) {
  const d = (isB ? BDEF : PDEF)[kind], bb = BB[kind], s = d.s, bw = (bb[2] - bb[0]) * s, bh = (bb[3] - bb[1]) * s;
  const o = {id, kind, b: isB, x: cx, y: cy, s, hp: d.hp, max: d.hp, dx: cx - (bb[0] + bb[2]) / 2 * s, dy: cy - (bb[1] + bb[3]) / 2 * s, bw, bh, bottom: cy + bh / 2,
    flash: 0, marks: [], crk: null, smokeT: R(0, .5), dead: false, alpha: 1, boom: d.boom, tx: R(-.15, .15), stage: 0};
  o.cr = isB ? {x0: cx - bw * .4, x1: cx + bw * .4, y0: cy - bh / 2 + bh * .42, y1: cy + bh / 2 - bh * .03} : {x0: cx - bw * .46, x1: cx + bw * .46, y0: cy - bh * .42, y1: cy + bh * .42};
  return o;
}
function buildWorld() {
  seedv = (Math.random() * 1e9) | 0; TILES = []; OBJS = []; DEAD = new Set(); RAZED = 0;
  const kinds = ['house', 'store', 'garage', 'lab', 'warehouse', 'diner'];
  for (let j = 0; j < GN; j++) for (let i = 0; i < GN; i++) {
    let code = 0;
    if (roadAt(i, j)) { code = (roadAt(i, j - 1) ? 1 : 0) | (roadAt(i + 1, j) ? 2 : 0) | (roadAt(i, j + 1) ? 4 : 0) | (roadAt(i - 1, j) ? 8 : 0); }
    TILES.push(code);
    const cx = (i + .5) * T, cy = (j + .5) * T;
    if (i % 2 === 1 && j % 2 === 1) {
      const id = 'L' + i + '_' + j;
      if (i === 5 && j === 5) OBJS.push(mkObj('house', cx, cy, true, id));
      else if (rnd() > .1) OBJS.push(mkObj(kinds[(rnd() * kinds.length) | 0], cx, cy, true, id));
    } else if (!(i === 5 && (j === 6 || j === 4)) && Math.abs(i - 5) + Math.abs(j - 6) > 2) {
      const id = 'P' + i + '_' + j;
      if (i % 2 === 0 && j % 2 === 1) { // vertical road
        const r = rnd();
        if (r < .26) OBJS.push(mkObj(rnd() < .3 ? 'bus' : 'sedan', cx + (rnd() < .5 ? -1 : 1) * 62, cy + (rnd() - .5) * 300, false, id));
        else if (r < .34) OBJS.push(mkObj('barricade', cx + (rnd() - .5) * 200, cy + (rnd() - .5) * 300, false, id));
      } else if (i % 2 === 1 && j % 2 === 0) {
        const r = rnd();
        if (r < .2) OBJS.push(mkObj(rnd() < .6 ? 'dumpster' : 'barricade', cx + (rnd() - .5) * 300, cy + (rnd() < .5 ? -1 : 1) * 78, false, id));
      }
    }
  }
}

// ------------------------------------------------------------------ state
const G = {state: 'loading', t: 0, kills: 0, gold: 0, xp: 0, level: 1, xpNext: 5, shake: 0, hitStop: 0, hurt: 0, razed: 0, sel: 0, spawnT: 0, nextHorde: 50};
const P = {x: 5.5 * T, y: 6.5 * T, r: 18, hp: 100, max: 100, spd: 185, flip: 1, aim: 0, recoil: 0, hurt: 0, fireT: 0, walk: 0, dmgM: 1, magM: 1, mag: 110, inv: 0};
const WEAPONS = {
  pistol: {rar: 'common', price: 0, ds: 'Reliable sidearm', nm: 'Pistol', ic: 'i_pistol', dmg: 14, rate: .36, spd: 950, n: 1, spr: .03, life: .62, snd: 'shot', col: 'rgba(255,220,120,1)'},
  smg: {rar: 'common', price: 200, ds: 'Fast and light', nm: 'SMG', ic: 'i_smg', dmg: 8, rate: .1, spd: 1000, n: 1, spr: .1, life: .55, snd: 'rifle', col: 'rgba(255,200,90,1)'},
  shotgun: {rar: 'common', price: 350, ds: 'Close range blasts', nm: 'Shotgun', ic: 'i_shotgun', dmg: 9, rate: .85, spd: 880, n: 6, spr: .42, life: .34, snd: 'shotgun', col: 'rgba(255,170,70,1)'},
  plasma: {rar: 'epic', price: 1000, ds: 'Volumetric plasma laser beam', nm: 'Plasma Beam', ic: 'i_plasma_rifle', dmg: 7, rate: .085, beam: 1, snd: 'plasma', col: 'rgba(120,230,255,1)'},
  sniper: {rar: 'rare', price: 900, ds: 'Huge damage, pierces a line', nm: 'Sniper', ic: 'i_sniper', dmg: 75, rate: 1.0, spd: 1500, n: 1, spr: .004, life: .9, pierce: 5, snd: 'rifle', col: 'rgba(255,240,170,1)'},
  flame: {rar: 'rare', price: 700, ds: 'Close-range fire that burns zombies and buildings', nm: 'Flamethrower', ic: 'i_fire_trail', dmg: 4.5, rate: .06, cone: 1, rng: 215, snd: 'spit', col: 'rgba(255,150,50,1)'},
  crossbow: {rar: 'uncommon', price: 450, ds: 'Silent bolts that skewer a whole line of zombies', nm: 'Crossbow', ic: 'i_rifle', dmg: 46, rate: .7, spd: 1350, n: 1, spr: .01, life: .75, pierce: 4, snd: 'ping', col: 'rgba(210,255,170,1)'},
  minigun: {rar: 'epic', price: 1400, ds: 'Absurd fire rate. Hose them down.', nm: 'Minigun', ic: 'i_smg', dmg: 5.5, rate: .042, spd: 1100, n: 1, spr: .2, life: .5, snd: 'rifle', col: 'rgba(255,230,120,1)'},
  rifle: {rar: 'uncommon', price: 500, ds: 'Steady, piercing rounds', nm: 'Rifle', ic: 'i_rifle', dmg: 30, rate: .5, spd: 1250, n: 1, spr: .015, life: .7, pierce: 2, snd: 'rifle', col: 'rgba(160,230,255,1)'},
};
const AMMOS = {std: {nm: 'Standard', ic: 'i_ammo_standard', price: 0, ds: 'Plain rounds'}, frost: {nm: 'Frost', ic: 'i_ammo_ice', col: 'rgba(120,200,255,1)', price: 250, ds: 'Slows zombies'}, fire: {nm: 'Fire', ic: 'i_ammo_fire', col: 'rgba(255,110,40,1)', price: 250, ds: 'Sets zombies on fire'}, expl: {nm: 'Explosive', ic: 'i_ammo_explosive', col: 'rgba(255,150,60,1)', price: 600, ds: 'Blasts a small area, wrecks buildings'},
  shock: {nm: 'Shock', ic: 'i_lightning', col: 'rgba(130,210,255,1)', price: 400, ds: 'Arcs to nearby zombies'}, poison: {nm: 'Poison', ic: 'i_toxic_cloud', col: 'rgba(150,255,90,1)', price: 350, ds: 'Poison damage over time'}, ap: {nm: 'Armor-piercing', ic: 'i_perk_damage', col: 'rgba(255,255,255,1)', price: 450, ds: 'Pierces more zombies, +25% damage'}};
const WAMMO = {pistol: ['std', 'fire', 'frost', 'shock'], smg: ['std', 'fire', 'poison', 'shock'], shotgun: ['std', 'fire', 'frost', 'expl'], rifle: ['std', 'ap', 'fire', 'shock', 'expl'], sniper: ['std', 'ap', 'expl', 'frost'], flame: ['std', 'poison', 'frost', 'expl'], plasma: ['std', 'shock', 'frost'], crossbow: ['std', 'fire', 'poison', 'shock', 'expl'], minigun: ['std', 'ap', 'fire', 'shock']};
const FLAMEN = {std: 'Napalm', poison: 'Toxic Fuel', frost: 'Cryo Spray', expl: 'Volatile Fuel'};
const ammoName = (w, a) => w === 'flame' && FLAMEN[a] ? FLAMEN[a] : AMMOS[a].nm;
const aLv = (w, a) => a === 'std' ? 1 : (save.WA[w + ':' + a] || 0);
const wMul = k => 1 + .2 * ((save.W[k] || 1) - 1);
const MM = k => 1.35 * P.dmgM * P.magM * (1 + .15 * ((save.AL[k] || 1) - 1));
const ammoList = w => WAMMO[w].filter(a => a === 'std' || save.WA[w + ':' + a]);
let FL = [], wAm = {}, evo = {};
// ABIL (spells, evolutions, fusions) lives in abil.js
let gibs = [], wOwn, wi, aOwn, ai, bombs, ab, abT, Zs, bullets, FX, gems, decals, corpses, scr, bombsFly, clouds, meteors, boomQ, grid;
let WP = WEAPONS.pistol;
function newRun() {
  buildWorld(); Object.assign(G, {bless: false, bloodHeal: false, fortune: false, xpBoost: 1, bars: 0, crowd: 1, t: 0, kills: 0, gold: 0, xp: 0, level: 1, xpNext: 5, shake: 0, hitStop: 0, hurt: 0, razed: 0, gems: 0, spawnT: 1, nextHorde: 50});
  Object.assign(P, {x: 5.5 * T, y: 6.6 * T, hp: 100 * (1 + .1 * save.PK.hp), max: 100 * (1 + .1 * save.PK.hp), spd: 185 * (1 + .05 * save.PK.spd), dmgM: 1 + .05 * save.PK.dmg, magM: 1, mag: 110 * (1 + .1 * save.PK.magnet), recoil: 0, hurt: 0, fireT: .3, inv: 0, flip: 1, aim: 0});
  wOwn = ['pistol']; wi = 0; bombs = 2; WP = WEAPONS.pistol; evo = {}; FL = []; wAm = Object.assign({}, save.wAm); syncAmmo();
  ab = {}; for (const k in ABIL) ab[k] = 0; abT = {}; abilReset(); AR.cd = 1 - .02 * save.PK.cd; AR.size = 1 + .03 * save.PK.magic; AR.num = 0; G.chestT = 22;
  Zs = []; gibs = []; G.nextBoss = 150; bullets = []; FX = []; gems = []; decals = []; corpses = []; scr = []; bombsFly = []; clouds = []; meteors = []; boomQ = [];
  cam.x = P.x; cam.y = P.y; hudBtns(); hudAbil();
}
const cam = {x: 0, y: 0};

// ------------------------------------------------------------------ input
const keys = {}, stick = {x: 0, y: 0, id: null, ox: 0, oy: 0}, pad = {x: 0, y: 0, prev: []};
addEventListener('keydown', e => {
  if (keys[e.code]) return; keys[e.code] = 1;
  if (G.state === 'play') { if (e.code === 'KeyQ' || e.code === 'KeyE') swapMagic(); if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') doDash(); if (e.code === 'Space') throwBomb(); if (e.code === 'Escape' || e.code === 'KeyP') pauseGame(true); }
  else if (G.state === 'pause' && (e.code === 'Escape' || e.code === 'KeyP')) pauseGame(false);
  else if (G.state === 'level') { if (e.code === 'Digit1') pickCard(0); if (e.code === 'Digit2') pickCard(1); if (e.code === 'Digit3') pickCard(2); if (e.code === 'ArrowLeft') selCard(-1); if (e.code === 'ArrowRight') selCard(1); if (e.code === 'Enter') pickCard(G.sel); }
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
});
addEventListener('keyup', e => { keys[e.code] = 0; });
document.body.classList.toggle('pc', matchMedia('(hover:hover) and (pointer:fine)').matches);
cv.addEventListener('pointerdown', e => {
  if (G.state !== 'play' || stick.id !== null) return; if (e.pointerType === 'mouse' && e.clientX > innerWidth * .6) return;
  stick.id = e.pointerId; stick.ox = e.clientX; stick.oy = e.clientY; stick.x = stick.y = 0; const b = $('stickBase'); b.style.display = 'block'; b.style.left = e.clientX + 'px'; b.style.top = e.clientY + 'px'; $('stickKnob').style.transform = 'translate(-50%,-50%)'; cv.setPointerCapture(e.pointerId);
});
cv.addEventListener('pointermove', e => {
  if (e.pointerId !== stick.id) return; let dx = e.clientX - stick.ox, dy = e.clientY - stick.oy; const d = Math.hypot(dx, dy), m = 56;
  if (d > m) { stick.ox += dx / d * (d - m); stick.oy += dy / d * (d - m); $('stickBase').style.left = stick.ox + 'px'; $('stickBase').style.top = stick.oy + 'px'; dx = e.clientX - stick.ox; dy = e.clientY - stick.oy; }
  const dd = Math.min(m, Math.hypot(dx, dy)), a = Math.atan2(dy, dx); stick.x = Math.cos(a) * dd / m; stick.y = Math.sin(a) * dd / m; if (dd < 6) stick.x = stick.y = 0;
  $('stickKnob').style.transform = 'translate(calc(-50% + ' + stick.x * 40 + 'px),calc(-50% + ' + stick.y * 40 + 'px))';
});
const endStick = e => { if (e.pointerId !== stick.id) return; stick.id = null; stick.x = stick.y = 0; $('stickBase').style.display = 'none'; };
cv.addEventListener('pointerup', endStick); cv.addEventListener('pointercancel', endStick);
function moveVec() {
  let x = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0), y = (keys.KeyS || keys.ArrowDown ? 1 : 0) - (keys.KeyW || keys.ArrowUp ? 1 : 0);
  if (x || y) { const d = Math.hypot(x, y); x /= d; y /= d; }
  x += stick.x + pad.x; y += stick.y + pad.y; const d = Math.hypot(x, y); if (d > 1) { x /= d; y /= d; } return [x, y];
}
function pollPad() {
  const gp = (navigator.getGamepads ? navigator.getGamepads() : [])[0]; pad.x = pad.y = 0; if (!gp) return;
  const ax = gp.axes[0] || 0, ay = gp.axes[1] || 0; if (Math.hypot(ax, ay) > .2) { pad.x = ax; pad.y = ay; }
  const b = gp.buttons.map(x => x.pressed); const hit = i => b[i] && !pad.prev[i];
  if (G.state === 'play') { if (hit(1)) doDash(); if (hit(3)) swapMagic(); if (hit(0) || hit(5)) throwBomb(); if (hit(9)) pauseGame(true); if (b[14]) pad.x = -1; if (b[15]) pad.x = 1; if (b[12]) pad.y = -1; if (b[13]) pad.y = 1; }
  else if (G.state === 'pause' && hit(9)) pauseGame(false);
  else if (G.state === 'level') { if (hit(14)) selCard(-1); if (hit(15)) selCard(1); if (hit(0)) pickCard(G.sel); }
  else if (G.state === 'menu' && (hit(0) || hit(9))) startRun();
  pad.prev = b;
}

// ------------------------------------------------------------------ fx
let FXCAP = 260;
let smokeN = 0; function fx(o) { if (o.k === 'smoke' && ++smokeN > 32) return; if (FX.length >= FXCAP && (o.k === 'smoke' || o.k === 'spk' || o.k === 'deb' || o.k === 'txt')) return; o.t = 0; FX.push(o); return o; }
function addDecal(img, x, y, s, a, rot) { const d = {img, x, y, s, a, rot: rot === undefined ? R(0, 6.28) : rot}; decals.push(d); if (gcNew.length < 60) gcNew.push(d); if (decals.length > 140) decals.shift(); }
// SPEED: road tiles, blood and bits never move, so they live on one big picture that is only repainted when you walk to its edge
let gcNew = [], GC = null, gcx = 0, gcy = 0, gcw = 0, gch = 0, gcs = 0, gcArr = null, gcTile = null; const GCM = 240;
function stamp(g, d) { if (!d.img || !d.img.width || d.x < gcx - 300 || d.x > gcx + gcw + 300 || d.y < gcy - 300 || d.y > gcy + gch + 300) return; const c = Math.cos(d.rot) * gcs, s = Math.sin(d.rot) * gcs, h = d.s * (d.img.height / d.img.width); g.globalAlpha = d.a; g.setTransform(c, s, -s, c, (d.x - gcx) * gcs, (d.y - gcy) * gcs); g.drawImage(d.img._b || d.img, -d.s / 2, -h / 2, d.s, h); }
function drawGround(x0, y0, vw, vh, s) {
  const need = !GC || gcs !== s || gcArr !== decals || gcTile !== IMG.street_00 || x0 < gcx || y0 < gcy || x0 + vw > gcx + gcw || y0 + vh > gcy + gch;
  if (need) {
    const w = Math.ceil((vw + GCM * 2) * s), h = Math.ceil((vh + GCM * 2) * s); if (!GC || GC.width !== w || GC.height !== h) { GC = document.createElement('canvas'); GC.width = w; GC.height = h; }
    gcs = s; gcArr = decals; gcTile = IMG.street_00; gcx = x0 - GCM; gcy = y0 - GCM; gcw = w / s; gch = h / s; const g = GC.getContext('2d', {alpha: false}); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.fillStyle = '#05070d'; g.fillRect(0, 0, w, h); g.setTransform(s, 0, 0, s, -gcx * s, -gcy * s); g.imageSmoothingQuality = 'medium';
    const i0 = Math.max(0, Math.floor(gcx / T)), i1 = Math.min(GN - 1, Math.floor((gcx + gcw) / T)), j0 = Math.max(0, Math.floor(gcy / T)), j1 = Math.min(GN - 1, Math.floor((gcy + gch) / T));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const im = IMG['street_' + String(TILES[j * GN + i]).padStart(2, '0')]; if (im) g.drawImage(im, i * T - .5, j * T - .5, T + 1, T + 1); }
    for (const d of decals) stamp(g, d); gcNew.length = 0;
  } else if (gcNew.length) { const g = GC.getContext('2d'); for (const d of gcNew) stamp(g, d); gcNew.length = 0; }
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(GC, Math.round((gcx - x0) * s), Math.round((gcy - y0) * s));
}
function addScr(n) { for (let i = 0; i < n; i++) scr.push({img: IMG['blood_splat_0' + (1 + (Math.random() * 6 | 0))], x: R(.05, .95) * W, y: R(.05, .95) * H, s: R(100, 210), rot: R(0, 6.28), t: 0, d: R(1, 1.7)}); if (scr.length > 8) scr.splice(0, scr.length - 8); }
function puffSmoke(x, y, n, big, dark) { for (let i = 0; i < n; i++) fx({k: 'smoke', x: x + R(-14, 14), y: y + R(-8, 8), vx: R(-12, 12), vy: R(-38, -18), s0: big ? R(34, 56) : R(18, 30), s1: big ? R(110, 150) : R(60, 90), d: big ? R(1.4, 2.2) : R(.9, 1.5), img: 'smoke_puff_' + 'abc'[Math.random() * 3 | 0], a: dark ? .55 : .38, rot: R(0, 6.28), dark}); }
function sparks(x, y, n, col, spd) { for (let i = 0; i < n; i++) { const a = R(0, 6.28), v = R(.4, 1) * (spd || 260); fx({k: 'spk', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, d: R(.18, .4), col: col || 'rgba(255,200,100,1)'}); } }
function debris(x, y, n, col, big) { for (let i = 0; i < n; i++) { const a = R(0, 6.28), v = R(80, big ? 420 : 240); fx({k: 'deb', x, y, h: R(10, 40), vx: Math.cos(a) * v, vy: Math.sin(a) * v * .6, vh: R(120, 360), rot: R(0, 6.28), vr: R(-8, 8), sz: R(4, big ? 15 : 9), col: col || ['#4a3a30', '#352a24', '#6a5a4c', '#241c18'][Math.random() * 4 | 0], d: R(.9, 1.6)}); } }
function textFx(x, y, str, col, sz) { fx({k: 'txt', x, y, vx: R(-14, 14), vy: -60, d: .7, str, col: col || '#fff', sz: sz || 15}); }
function shake(a) { G.shake = Math.min(1.3, Math.max(G.shake, a)); }

// ------------------------------------------------------------------ damage / destruction
const live = () => OBJS.filter(o => !o.dead);
function objHit(o, amt, x, y) {
  if (o.dead || amt <= 0) return; o.hp -= amt; o.flash = .12;
  if (x !== undefined && o.marks.length < 14) o.marks.push({x: x + R(-3, 3), y: y + R(-3, 3), s: R(8, 16)});
  if (x !== undefined) { fx({k: 'sprk', x, y, d: .22, img: 'hit_spark_' + 'ab'[Math.random() * 2 | 0], s: R(40, 70), rot: R(0, 6.28)}); sparks(x, y, 4, 'rgba(255,190,90,1)', 200); }
  sfx('hit', .6);
  if (o.hp <= 0) return objDestroy(o);
  const f = o.hp / o.max;
  if (f <= .6 && o.stage < 1) { o.stage = 1; o.crk = [{img: 'cracks_01', ox: R(-.18, .18), oy: R(-.1, .15), s: R(.7, 1), r: R(-.4, .4)}, {img: 'cracks_02', ox: R(-.2, .2), oy: R(-.2, .1), s: R(.6, .9), r: R(-.4, .4)}]; puffSmoke(o.x, o.y - o.bh * .2, 4, true); debris(o.x, o.y, 6, null, false); }
  if (f <= .25 && o.stage < 2) { o.stage = 2; puffSmoke(o.x, o.y - o.bh * .2, 8, true, true); sfx('boom', .35); shake(.4); debris(o.x, o.y, 10, null, true); }
}
function objDestroy(o) {
  o.dead = true; DEAD.add(o.id); if (o.b) { RAZED++; G.razed++; }
  const r = o.b ? o.bw * .75 : (o.boom ? o.boom[0] : o.bw * 1.3);
  boom(o.x, o.y + (o.b ? o.bh * .1 : 0), Math.max(110, Math.min(r, 260)), o.b ? 55 : 28, {big: true, src: o, noSelf: false});
  if (o.boom) boom(o.x, o.y, o.boom[0], o.boom[1], {delay: .12, src: o, big: true, noScorch: true});
  const col = o.b ? ['#4d3b30', '#2c2420', '#6b5a4a', '#1c1614', '#5a2a22'] : ['#3a3a40', '#26262a', '#59606a', '#6a3a1a'];
  for (let i = 0; i < (o.b ? 46 : 22); i++) debris(o.x + R(-o.bw * .35, o.bw * .35), o.y + R(-o.bh * .2, o.bh * .3), 1, col[i % col.length], o.b);
  addDecal(IMG.scorch_mark_01, o.x, o.y + o.bh * .08, o.bw * (o.b ? 1.6 : 1.9), .95); if (o.b) { addDecal(IMG.scorch_mark_02, o.x + R(-30, 30), o.y + 20, o.bw * 1.1, .8); addDecal(IMG.cracks_01, o.x + R(-60, 60), o.y + o.bh * .2, o.bw * 1.2, .8); }
  for (let i = 0; i < (o.b ? 8 : 4); i++) fx({k: 'smoke', x: o.x + R(-o.bw * .3, o.bw * .3), y: o.y + R(-o.bh * .2, o.bh * .2), vx: R(-20, 20), vy: R(-50, -20), s0: 50, s1: R(150, 230), d: R(2.2, 3.6), img: 'smoke_puff_' + 'abc'[i % 3], a: .5, rot: R(0, 6.28), dark: true});
  fx({k: 'rubble', x: o.x, y: o.y + o.bh * .1, w: o.bw * .85, h: o.bh * .4, d: 999});
  if (o.b) { toast(BDEF[o.kind].nm.toUpperCase() + ' DESTROYED'); G.xp += 2; }
}
function boom(x, y, r, dmg, o) {
  o = o || {}; boomQ.push({x, y, r, dmg, delay: o.delay || 0, big: o.big, src: o.src, noScorch: o.noScorch, small: o.small, hurtP: o.hurtP !== false});
}
function boomRun(e) {
  const {x, y, r, dmg} = e; const kb = e.small ? 120 : 380;
  fx({k: 'exp', x, y, s: r * 2.5, d: e.small ? .55 : .9}); fx({k: 'ring', x, y, r0: r * .2, r1: r * 1.25, d: .45, col: 'rgba(255,190,110,.8)'});
  fx({k: 'glow', x, y, s: r * 4, d: .35, col: 'rgba(255,170,70,1)'});
  sparks(x, y, e.small ? 6 : 18, 'rgba(255,170,60,1)', 420); if (!e.small) { debris(x, y, 8, null, true); puffSmoke(x, y, 4, true, true); }
  if (!e.noScorch && r >= 90) { addDecal(IMG['scorch_mark_0' + (1 + (Math.random() * 2 | 0))], x, y, r * 2.1, .85); addDecal(IMG['cracks_0' + (1 + (Math.random() * 2 | 0))], x + R(-20, 20), y + R(-20, 20), r * 1.7, .7); }
  const dp = Math.hypot(P.x - x, P.y - y); if (!e.small) { shake(clamp(1.1 - dp / 900, .12, 1)); G.hitStop = Math.max(G.hitStop, .035); sfx('boom', clamp(1.2 - dp / 1000, .3, 1)); } else sfx('splat', .5);
  for (const z of Zs) { if (z.dead) continue; const d = Math.hypot(z.x - x, z.y - y); if (d < r + z.r) { const f = 1 - d / (r + z.r) * .55; zHit(z, dmg * f * P.dmgM, (z.x - x) / (d || 1) * kb, (z.y - y) / (d || 1) * kb); } }
  for (const o of OBJS) { if (o.dead || o === e.src) continue; const c = o.cr, nx = clamp(x, c.x0, c.x1), ny = clamp(y, c.y0, c.y1), d = Math.hypot(nx - x, ny - y); if (d < r) objHit(o, dmg * (1 - d / r * .5) * (e.small ? 1 : 1.2)); }
  if (e.hurtP && !e.small && dp < r * .55 && P.inv <= 0) hurtPlayer(Math.round(dmg * .28 * (1 - dp / (r * .55) * .5)));
}

// ------------------------------------------------------------------ zombies
const ZT = {
  worker: {img: 'zombie_worker', hp: 22, spd: 64, dmg: 7, s: .52, r: 17, xp: 1},
  scientist: {img: 'zombie_scientist', hp: 14, spd: 98, dmg: 5, s: .5, r: 15, xp: 1},
  suit: {img: 'zombie_suit', hp: 80, spd: 48, dmg: 12, s: .62, r: 22, xp: 4},
  runner: {img: 'zombie_scientist', hp: 12, spd: 150, dmg: 4, s: .48, r: 14, xp: 2},
  brute: {img: 'zombie_suit', hp: 150, spd: 40, dmg: 20, s: .67, r: 28, xp: 8},
  boss: {img: 'zombie_suit', hp: 900, spd: 52, dmg: 30, s: .94, r: 40, xp: 40},
};
for (const k in ZT) ZT[k].rig = k;
function spawnZ() {
  if (Zs.length >= zCap()) return; const t = G.t; let type = 'worker', r = Math.random();
  if (t > 25 && r < .3) type = 'scientist'; if (t > 75 && r < (.12 + Math.min(.14, (t - 75) / 900)) * (1 + 2.5 * (1 - (G.crowd || 1)))) type = 'suit'; else if (G.crowd < 1 && t > 25 && r < .5 * (1 - G.crowd) + .3) type = 'scientist';
  if (G.t > 40 && Math.random() < .10 && type === 'worker') type = 'runner'; if (G.t > 100 && Math.random() < .045 && type !== 'suit') type = 'brute';
  if (G.t >= G.nextBoss && !Zs.some(q => q.type === 'boss' && !q.dead)) { type = 'boss'; G.nextBoss = G.t + 150; }
  const d = ZT[type]; const D = DF(), tough = 1 / Math.pow(G.crowd || 1, .8), sc = (1 + t / 300) * 1.15 * [1, 1.5, 2.2, 3.2, 4.5, 6][Math.min(5, G.bars | 0)] * D.hp * tough * tuneHp();
  for (let k = 0; k < 8; k++) {
    const a = R(0, 6.28), dist = Math.hypot(W, H) / Z * .5 + 140, x = clamp(P.x + Math.cos(a) * dist, 60, WW - 60), y = clamp(P.y + Math.sin(a) * dist, 60, WW - 60);
    if (Math.hypot(x - P.x, y - P.y) < Math.min(W, H) / Z * .5 + 20) continue; if (blocked(x, y, 24)) continue;
    Zs.push({x, y, vx: 0, vy: 0, type, d, hp: d.hp * sc, max: d.hp * sc, spd: d.spd * R(.88, 1.12) * Math.min(1.5, 1 + t / 500) * D.spd * TUNE.spd, r: d.r, dmg: (d.dmg + t / 110) * (1 + .2 * (G.bars | 0)) * D.dmg * TUNE.dmg * (1 + .25 * (1 / (G.crowd || 1) - 1)), atk: 0, flash: 0, slow: 0, burn: 0, flip: 1, ph: R(0, 6.28), dead: false, side: Math.random() < .5 ? -1 : 1, hitT: 0, ouch: 0}); return;
  }
}
const zCap = () => (RS < .8 ? 70 : 120);
function blocked(x, y, r) { for (const o of OBJS) { if (o.dead) continue; const c = o.cr; if (x > c.x0 - r && x < c.x1 + r && y > c.y0 - r && y < c.y1 + r) return true; } return false; }
let pnx = 0, pny = 0;
function pushOut(a) {
  let hit = false;
  for (const o of OBJS) {
    if (o.dead) continue; const c = o.cr; if (a.x < c.x0 - a.r - 2 || a.x > c.x1 + a.r + 2 || a.y < c.y0 - a.r - 2 || a.y > c.y1 + a.r + 2) continue;
    const nx = clamp(a.x, c.x0, c.x1), ny = clamp(a.y, c.y0, c.y1), dx = a.x - nx, dy = a.y - ny, d2 = dx * dx + dy * dy;
    if (d2 < a.r * a.r) {
      hit = true;
      if (d2 > 1e-4) { const d = Math.sqrt(d2), p = a.r - d; a.x += dx / d * p; a.y += dy / d * p; pnx = dx / d; pny = dy / d; }
      else { const l = a.x - c.x0, r = c.x1 - a.x, t = a.y - c.y0, b = c.y1 - a.y, m = Math.min(l, r, t, b); if (m === l) { a.x = c.x0 - a.r; pnx = -1; pny = 0; } else if (m === r) { a.x = c.x1 + a.r; pnx = 1; pny = 0; } else if (m === t) { a.y = c.y0 - a.r; pnx = 0; pny = -1; } else { a.y = c.y1 + a.r; pnx = 0; pny = 1; } }
    }
  }
  a.x = clamp(a.x, 40, WW - 40); a.y = clamp(a.y, 40, WW - 40); return hit;
}
function zHit(z, dmg, kx, ky, tag) {
  if (z.dead) return; if (z.frz > 0) dmg *= 1.3; z.hp -= dmg; if (tag !== 'nt') z.flash = .1; z.vx += kx || 0; z.vy += ky || 0; z.ouch = .15;
  z.lastD = dmg; if (tag !== 'nt' && dmg >= 1) { goreHit(z, dmg); const mc = ['rgba(150,230,255,1)', 'rgba(210,150,255,1)', 'rgba(255,220,140,1)'][(Math.random() * 3) | 0]; sparks(z.x, z.y - 40, 5, mc, 230); fx({k: 'glow', x: z.x, y: z.y - 40, s: 70, d: .18, col: mc}); if (Math.random() < .5) sfx('hit', .35); }
  if (dmg >= 1 && tag !== 'nt') textFx(z.x + R(-8, 8), z.y - 52 * z.d.s * 2, Math.round(dmg), dmg > 40 ? '#ffd24a' : '#fff', dmg > 40 ? 19 : 14);
  if (z.hp <= 0) zKill(z);
}
function zKill(z) {
  z.dead = true; G.kills++; if (G.bloodHeal && G.kills % 6 === 0) healP(2); sfx(Math.random() < .5 ? 'kill' : 'gib', .8); fx({k: 'ring', x: z.x, y: z.y - 10, r0: 8, r1: 46, d: .3, col: 'rgba(190,150,255,.9)'}); sparks(z.x, z.y - 30, 9, 'rgba(255,255,255,1)', 300);
  if (GORE() && (z.lastD > z.max * .45 || Math.random() < .22)) dismember(z, true);
  corpses.push({rig: z.d.rig, view: z.view || 's', dir: Math.random() < .5 ? -1 : 1, lost: z.lost, stain: z.stain, x: z.x, y: z.y, img: z.d.img, s: z.d.s, flip: z.flip, t: 0, rot: (Math.random() < .5 ? -1 : 1) * R(1.3, 1.7)}); if (corpses.length > 40) corpses.shift();
  addDecal(GORE() ? (Math.random() < .5 ? X2.d_pool : IMG['blood_pool_0' + (1 + (Math.random() * 4 | 0))]) : (Math.random() < .5 ? X2.d_goo1 : X2.d_goo2), z.x, z.y + 10, R(70, 120) * (z.type === 'boss' ? 1.8 : z.type === 'brute' ? 1.3 : 1), .9);
  for (let i = 0; i < 7; i++) { const a = R(0, 6.28), v = R(60, 260); fx({k: 'deb', x: z.x, y: z.y, h: R(10, 50), vx: Math.cos(a) * v, vy: Math.sin(a) * v * .6, vh: R(100, 300), rot: 0, vr: 0, sz: R(3, 7), col: GORE() && Math.random() < .7 ? '#a3121c' : '#5f8a2b', d: R(.5, .9)}); }
  const n = z.type === 'suit' ? 3 : 1; for (let i = 0; i < n; i++) gems.push({x: z.x + R(-14, 14), y: z.y + R(-10, 10), v: z.type === 'suit' ? 2 : 1, k: 'xp', t: R(0, 6)});
  const r = Math.random(); if (r < .22) gems.push({x: z.x, y: z.y, v: 1 + (G.t / 120 | 0), k: 'gold', t: 0}); else if (r < .25) gems.push({x: z.x, y: z.y, v: 25, k: 'med', t: 0}); else if (r < .275) gems.push({x: z.x, y: z.y, v: 1, k: 'bomb', t: 0});
  if (z.burn > 0) sparks(z.x, z.y, 6, 'rgba(255,120,40,1)', 120);
  if (z.pg > 0 && evo.toxic === 'A' && clouds.length < 14) clouds.push({x: z.x, y: z.y, r: 95, t: 0, d: 3.2, pl: 1});
  if (Math.random() < (z.type === 'suit' ? .012 : .0035)) gems.push({x: z.x, y: z.y, v: 1, k: 'gem', t: 0});
}
function hurtPlayer(d) {
  if (G.god) return;
  if (P.inv > 0 || G.state !== 'play') return; d *= 1 - .05 * save.PK.res; P.hp -= d; P.hurt = .4; P.inv = .12; G.hurt = 1; sfx('hurt', .8); shake(.35); addScr(2); fx({k: 'txt', x: P.x, y: P.y - 100, vx: 0, vy: -50, d: .8, str: '-' + d, col: '#ff5a66', sz: 18});
  if (P.hp <= 0) { P.hp = 0; P.dieT = 0; G.state = 'dying'; P.aimT = 0; }
}

// ------------------------------------------------------------------ weapons
function syncAmmo() { const w = wOwn[wi]; aOwn = ammoList(w); ai = Math.max(0, aOwn.indexOf(wAm[w] || 'std')); }
function cycleWeapon() { if (wOwn.length < 2) return; wi = (wi + 1) % wOwn.length; WP = WEAPONS[wOwn[wi]]; syncAmmo(); hudBtns(); sfx('beep', .6); }
function cycleAmmo() { if (aOwn.length < 2) return; ai = (ai + 1) % aOwn.length; wAm[wOwn[wi]] = aOwn[ai]; save.wAm[wOwn[wi]] = aOwn[ai]; persist(); hudBtns(); sfx('beep', .6); }
function pickTarget() {
  let best = null, bd = 520 * 520; for (const z of Zs) { if (z.dead) continue; const dx = z.x - P.x, dy = z.y - P.y, d = dx * dx + dy * dy; if (d < bd && Math.abs(dx) < W / Z * .5 + 60 && Math.abs(dy) < H / Z * .5 + 60) { bd = d; best = {x: z.x, y: z.y - 26}; } }
  if (best) return best; bd = 330 * 330;
  for (const o of OBJS) { if (o.dead) continue; const c = o.cr, tx = (c.x0 + c.x1) / 2, ty = (c.y0 + c.y1) / 2, dx = tx - P.x, dy = ty - P.y, d = dx * dx + dy * dy; if (o.boom && d < (o.boom[0] + 60) ** 2) continue; if (d < bd) { bd = d; best = {x: tx, y: ty}; } }
  return best;
}
function fireBeam(a0) {
  const ca = Math.cos(a0), sa = Math.sin(a0), ox = P.x + ca * MLEN(), oy = P.y - PIVY + sa * MLEN(); let len = 560, hitO = null;
  for (let t = 20; t < 560; t += 12) { const x = ox + ca * t, y = oy + sa * t; for (const o of OBJS) { if (o.dead) continue; const c = o.cr; if (x > c.x0 && x < c.x1 && y > c.y0 && y < c.y1) { hitO = o; len = t; break; } } if (hitO) break; }
  const dm = WP.dmg * P.dmgM * wMul('plasma'), am = aOwn[ai];
  for (const z of Zs) { if (z.dead) continue; const px = z.x - ox, py = z.y - 26 - oy, t = px * ca + py * sa; if (t < 0 || t > len + 10) continue; const d = Math.abs(-px * sa + py * ca); if (d < z.r + 12) { zHit(z, dm, ca * 25, sa * 25); if (am === 'frost') z.slow = 1.5; else if (am === 'fire') z.burn = 2; else if (am === 'shock' && Math.random() < .2) shockArc(z, dm * 2, 2, 150); if (Math.random() < .4) sparks(z.x, z.y - 26, 2, 'rgba(160,240,255,1)', 200); } }
  if (hitO) { objHit(hitO, dm * 1.2, ox + ca * len, oy + sa * len); fx({k: 'glow', x: ox + ca * len, y: oy + sa * len, s: 110, d: .15, col: 'rgba(120,230,255,1)'}); }
  fx({k: 'beam', x: ox, y: oy, a: a0, len, d: .12}); fx({k: 'glow', x: ox, y: oy, s: 80, d: .08, col: 'rgba(150,220,255,1)'});
  sfx('plasma', .3);
}
function fire(tg) {
  const a0 = Math.atan2(tg.y - (P.y - PIVY), tg.x - P.x), am = AMMOS[aOwn[ai]]; P.aim = a0; P.aimT = 1.5; P.flip = Math.cos(a0) < 0 ? -1 : 1; P.recoil = 1;
  if (WP.beam) { fireBeam(a0); P.recoil = .4; shake(.03); return; }
  if (WP.cone) { fireFlame(a0); P.recoil = .3; return; }
  const wk = wOwn[wi], ak = aOwn[ai], L = aLv(wk, ak) || 1, dmg0 = WP.dmg * P.dmgM * wMul(wk) * (ak === 'ap' ? 1.25 : 1) * (ak === 'std' ? 1 : 1 + .08 * (L - 1)), prc = (WP.pierce || 0) + (ak === 'ap' ? 2 + (L >= 3) + (L >= 5) : 0);
  for (let i = 0; i < WP.n; i++) {
    const a = a0 + R(-WP.spr, WP.spr) * (WP.n > 1 ? 1 : .6), v = WP.spd * R(.94, 1.04);
    bullets.push({x: P.x + Math.cos(a0) * MLEN(), y: P.y - PIVY + Math.sin(a0) * MLEN(), vx: Math.cos(a) * v, vy: Math.sin(a) * v, dmg: dmg0, life: WP.life * R(.9, 1.1), pierce: prc, am: ak, lv: L, col: am.col || WP.col, hit: null});
  }
  const mx = P.x + Math.cos(a0) * (MLEN() + 8), my = P.y - PIVY + Math.sin(a0) * (MLEN() + 8);
  fx({k: 'muz', x: mx, y: my, rot: a0, d: .09, img: WP.n > 1 ? 'shotgun_blast' : 'muzzle_flash_' + 'abc'[Math.random() * 3 | 0], s: WP.n > 1 ? 150 : 96});
  fx({k: 'glow', x: mx, y: my, s: 190, d: .1, col: 'rgba(255,190,90,1)'}); sparks(mx, my, 3, 'rgba(255,220,140,1)', 300);
  sfx(WP.snd, .75); if (WP.n > 1) shake(.2); else shake(.05);
}
function bulletsUpdate(dt) {
  for (let i = bullets.length - 1; i >= 0; i--) {
    const b = bullets[i]; const sx = b.vx * dt, sy = b.vy * dt; const steps = Math.ceil(Math.hypot(sx, sy) / 14); let dead = false;
    for (let s = 0; s < steps && !dead; s++) {
      b.x += sx / steps; b.y += sy / steps;
      for (const o of OBJS) { if (o.dead) continue; const c = o.cr; if (b.x > c.x0 && b.x < c.x1 && b.y > c.y0 && b.y < c.y1) { objHit(o, b.dmg * (b.am === 'expl' ? .5 : 1), b.x, b.y); if (b.am === 'expl') boom(b.x, b.y, 70, 22, {small: true, hurtP: false}); dead = true; break; } }
      if (dead) break;
      for (const z of Zs) {
        if (z.dead || (b.hit && b.hit.has(z))) continue; const dx = z.x - b.x, dy = (z.y - 26) - b.y; if (dx * dx + dy * dy < (z.r + 8) ** 2) {
          const sp = Math.hypot(b.vx, b.vy); zHit(z, b.dmg, b.vx / sp * 70, b.vy / sp * 70);
          fx({k: 'sprk', x: b.x, y: b.y, d: .2, img: 'hit_spark_' + 'ab'[Math.random() * 2 | 0], s: R(36, 60), rot: R(0, 6.28)}); sparks(b.x, b.y, 3, 'rgba(160,255,120,1)', 150); sfx('hit', .35);
          ammoHit(b, z);
          if (b.pierce > 0) { b.pierce--; (b.hit = b.hit || new Set()).add(z); b.dmg *= .8; } else { dead = true; break; }
        }
      }
    }
    b.life -= dt; if (dead || b.life <= 0 || b.x < 0 || b.y < 0 || b.x > WW || b.y > WW) bullets.splice(i, 1);
  }
}
function ammoHit(b, z) {
  const L = b.lv || 1, am = b.am;
  if (am === 'frost') z.slow = 2 + .5 * (L - 1);
  else if (am === 'fire') { z.burn = 2.2 + .4 * (L - 1); z.burnD = 6 * (1 + .3 * (L - 1)); }
  else if (am === 'poison') { z.psn = 3 + .6 * (L - 1); z.psnD = 5 * (1 + .3 * (L - 1)); }
  else if (am === 'shock') shockArc(z, b.dmg * .45, 1 + L, 170);
  else if (am === 'expl') boom(b.x, b.y, 80 + 8 * (L - 1), 24 * (1 + .25 * (L - 1)), {small: true, hurtP: false});
}
function shockArc(from, dmg, n, rng) {
  let z = from; const seen = new Set([from]);
  for (let i = 0; i < n; i++) { const t = nearestZ(z.x, z.y, rng, seen); if (!t) break; seen.add(t); fx({k: 'bolt', x1: z.x, y1: z.y - 30, x2: t.x, y2: t.y - 30, d: .18}); zHit(t, dmg, 0, 0, 'nt'); sparks(t.x, t.y - 30, 3, 'rgba(150,220,255,1)', 180); z = t; }
}
let flameN = 0, flameSnd = 0;
function fireFlame(a0) {
  const wk = 'flame', ak = aOwn[ai], L = aLv(wk, ak) || 1, rng = WP.rng * (1 + .03 * ((save.W.flame || 1) - 1)), ca = Math.cos(a0), sa = Math.sin(a0), ox = P.x + ca * MLEN(), oy = P.y - PIVY + sa * MLEN();
  const dm = WP.dmg * P.dmgM * wMul(wk) * (ak === 'std' ? 1 : 1 + .08 * (L - 1)), cl = ak === 'poison' ? 1 : ak === 'frost' ? 2 : 0;
  for (const z of Zs) {
    if (z.dead) continue; const px = z.x - ox, py = z.y - 26 - oy, t = px * ca + py * sa; if (t < 0 || t > rng + z.r) continue;
    if (Math.abs(-px * sa + py * ca) < z.r + 10 + t * .3) {
      zHit(z, dm, ca * 10, sa * 10, (flameN++ % 7) ? 'nt' : '');
      if (ak === 'poison') { z.psn = 3 + .6 * (L - 1); z.psnD = 5 * (1 + .3 * (L - 1)); } else if (ak === 'frost') z.slow = 2 + .5 * (L - 1); else { z.burn = 2.2 + .4 * (L - 1); z.burnD = 6 * (1 + .3 * (L - 1)); }
      if (ak === 'expl' && Math.random() < .05) boom(z.x, z.y, 70 + 8 * (L - 1), 22 * (1 + .25 * (L - 1)), {small: true, hurtP: false});
    }
  }
  for (const o of OBJS) { if (o.dead) continue; const c = o.cr, tx = (c.x0 + c.x1) / 2, ty = (c.y0 + c.y1) / 2, px = tx - ox, py = ty - oy, t = px * ca + py * sa, hw = Math.max(c.x1 - c.x0, c.y1 - c.y0) * .5; if (t > -hw && t < rng + hw && Math.abs(-px * sa + py * ca) < hw + t * .3) objHit(o, dm * .9, Math.max(c.x0, Math.min(c.x1, ox + ca * Math.min(t, rng))), Math.max(c.y0, Math.min(c.y1, oy + sa * Math.min(t, rng)))); }
  for (let i = 0; i < 3; i++) { const sp = R(340, 470); FL.push({x: ox + ca * 8, y: oy + sa * 8, vx: Math.cos(a0 + R(-.14, .14)) * sp, vy: Math.sin(a0 + R(-.14, .14)) * sp, t: 0, d: R(.4, .52), s: R(40, 60), c: cl}); }
  flameSnd -= WP.rate; if (flameSnd <= 0) { flameSnd = .22; sfx('spit', .3); } shake(.02);
}
function throwBomb() {
  if (bombs <= 0 || G.state !== 'play') return; bombs--; hudBtns(); const tg = pickTarget() || {x: P.x + P.flip * 260, y: P.y}; const dx = tg.x - P.x, dy = tg.y - P.y, d = Math.hypot(dx, dy) || 1, m = Math.min(d, 380);
  bombsFly.push({sx: P.x, sy: P.y - 30, tx: P.x + dx / d * m, ty: P.y + dy / d * m, t: 0, d: .75}); sfx('beep', .8);
}

// ------------------------------------------------------------------ abilities
const nearestZ = (x, y, maxd, skip) => { let b = null, bd = maxd * maxd; for (const z of Zs) { if (z.dead || (skip && skip.has(z))) continue; const d = (z.x - x) ** 2 + (z.y - y) ** 2; if (d < bd) { bd = d; b = z; } } return b; };
// ability engine: see abil.js

// ------------------------------------------------------------------ update
let spawnAcc = 0, hbT = 0, fpsAvg = 60, perfT = 0;
function update(dt) {
  if (G.hitStop > 0) { G.hitStop -= dt; dt *= .15; }
  G.t += dt; G.dtLast = dt; G.shake = Math.max(0, G.shake - dt * 2.4); G.hurt = Math.max(0, G.hurt - dt * 1.4); P.inv -= dt; P.hurt -= dt; P.aimT = (P.aimT || 0) - dt; P.recoil = Math.max(0, P.recoil - dt * 9);
  // player
  let [mx, my] = moveVec(); let sp = P.spd; P.dashCd = Math.max(0, (P.dashCd || 0) - dt); if (P.dashT > 0) { P.dashT -= dt; mx = P.dashX; my = P.dashY; sp *= 3.4; P.inv = Math.max(P.inv, .1); if (Math.random() < .7) sparks(P.x - mx * 20, P.y - 20, 1, 'rgba(120,255,200,1)', 90); } P.x += mx * sp * dt; P.y += my * sp * dt; pushOut(P); if (mx || my) { P.walk += dt * 11; if (Math.abs(mx) > .15) P.flip = mx < 0 ? -1 : 1; }
  // spawn
  const rate = Math.max(.12, .95 - G.t * .0042) * (RS < .8 ? 1.3 : 1) / (DF().spawn * TUNE.spawn * (G.crowd || 1)); spawnAcc += dt; while (spawnAcc > rate) { spawnAcc -= rate; spawnZ(); }
  const DB = [360, 660, 900, 1080, 1290]; if (G.bars < DB.length && G.t > DB[G.bars]) { G.bars++; toast(G.bars === 3 ? 'STAGE CLEARED! ENDLESS MODE' : 'DEATH BAR: STRONGEST HORDE'); sfx('alarm', 1); shake(.6); for (let i = 0; i < 40; i++) spawnZ(); G.chestT = 0; if (G.bars === 3) G.gold += 300; }
  if (G.t > G.nextHorde) { G.nextHorde += 55; toast('HORDE INCOMING'); sfx('alarm', .7); for (let i = 0; i < 14; i++) spawnZ(); }
  // zombies
  grid = new Map(); for (const z of Zs) { if (z.dead) continue; const k = ((z.x / 80) | 0) * 1000 + ((z.y / 80) | 0); const a = grid.get(k); if (a) a.push(z); else grid.set(k, [z]); }
  let close = 0;
  for (const z of Zs) {
    if (z.dead) continue; z.ph += dt * 8; z.flash -= dt; z.hitT -= dt; z.ouch -= dt; if (z.slow > 0) z.slow -= dt; if (z.frz > 0) z.frz -= dt; if (z.stun > 0) z.stun -= dt; if (z.pg > 0) z.pg -= dt; if (z.psn > 0) { z.psn -= dt; z.hp -= (z.psnD || 5) * dt; if (Math.random() < dt * 5) fx({k: 'smoke', x: z.x, y: z.y - 50, vx: 0, vy: -30, s0: 12, s1: 30, d: .6, img: 'poison_cloud', a: .35, rot: 0}); if (z.hp <= 0) { zKill(z); continue; } } if (z.burn > 0) { z.burn -= dt; z.hp -= (z.burnD || 6) * dt; if (Math.random() < dt * 8) fx({k: 'smoke', x: z.x, y: z.y - 50, vx: 0, vy: -40, s0: 14, s1: 34, d: .6, img: 'smoke_puff_a', a: .3, rot: 0}); if (z.hp <= 0) { zKill(z); continue; } }
    const dx = P.x - z.x, dy = P.y - z.y, d = Math.hypot(dx, dy) || 1; let s = z.spd * (z.slow > 0 ? .45 : 1) * (z.ouch > 0 ? .4 : 1) * (z.frz > 0 || z.stun > 0 ? 0 : 1); let vx = dx / d * s, vy = dy / d * s;
    if (d < 260) close++;
    const cx = (z.x / 80) | 0, cy = (z.y / 80) | 0;
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const l = grid.get((cx + a) * 1000 + cy + b); if (!l) continue; for (const o of l) { if (o === z || o.dead) continue; const ox = z.x - o.x, oy = z.y - o.y, dd = ox * ox + oy * oy, rr = z.r + o.r - 4; if (dd < rr * rr && dd > .01) { const q = Math.sqrt(dd); vx += ox / q * 60; vy += oy / q * 60; } } }
    z.vx *= Math.max(0, 1 - dt * 6); z.vy *= Math.max(0, 1 - dt * 6); z.x += (vx + z.vx) * dt; z.y += (vy + z.vy) * dt;
    if (pushOut(z)) { z.x += -pny * z.side * s * .9 * dt; z.y += pnx * z.side * s * .9 * dt; pushOut(z); }
    if (Math.abs(dx) > 4) z.flip = dx < 0 ? -1 : 1;
    z.atk -= dt; if (d < z.r + P.r + 8 && z.atk <= 0) { z.atk = .7; hurtPlayer(Math.round(z.dmg)); }
  }
  Zs = Zs.filter(z => !z.dead && (Math.abs(z.x - P.x) < 2600 && Math.abs(z.y - P.y) < 2600));
  // fire
  for (let i = FL.length - 1; i >= 0; i--) { const f = FL[i]; f.t += dt; f.x += f.vx * dt; f.y += f.vy * dt - 40 * dt; f.vx *= 1 - dt * 1.7; f.vy *= 1 - dt * 1.7; if (f.t > f.d) FL.splice(i, 1); }
  P.fireT -= dt; if (P.fireT <= 0) { const tg = pickTarget(); if (tg && (!WP.cone || Math.hypot(tg.x - P.x, tg.y - P.y) < WP.rng + 50)) { fire(tg); P.fireT = WP.rate; } else P.fireT = .1; }
  bulletsUpdate(dt); abilUpdate(dt);
  // explosions queue (each processed once; chained explosions wait for the next frame)
  const q = boomQ; boomQ = []; for (const e of q) { e.delay -= dt; if (e.delay > 0) boomQ.push(e); else boomRun(e); }
  G.chestT -= dt; if (G.chestT <= 0 && !gems.some(g => g.k === 'chest')) { G.chestT = G.fortune ? 18 : 40; const a = Math.random() * 6.283, r = R(260, 420); gems.push({x: clamp(P.x + Math.cos(a) * r, 80, WW - 80), y: clamp(P.y + Math.sin(a) * r, 80, WW - 80), v: 1, k: 'chest', t: 0}); toast('TREASURE CHEST NEARBY!'); sfx('level', .5); }
  // gems
  for (let i = gems.length - 1; i >= 0; i--) {
    const g = gems[i]; g.t += dt; const dx = P.x - g.x, dy = P.y - g.y, d = Math.hypot(dx, dy); const mag = g.k === 'xp' || g.k === 'gold' || g.k === 'gem' ? P.mag : 60;
    if (d < mag) { const v = 260 + (mag - d) * 4; g.x += dx / d * v * dt; g.y += dy / d * v * dt; }
    if (d < 26) {
      gems.splice(i, 1);
      if (g.k === 'chest') { openChest(); } else if (g.k === 'xp') { G.xp += g.v * (1 + .03 * save.PK.xp) * (G.xpBoost || 1); sfx('pickup', .35); } else if (g.k === 'gold') { G.gold += g.v; sfx('gold', .5); } else if (g.k === 'gem') { G.gems++; sfx('level', .6); toast('+1 GEM!'); } else if (g.k === 'med') { P.hp = Math.min(P.max, P.hp + g.v); sfx('pickup', .7); textFx(P.x, P.y - 90, '+' + g.v, '#7dff9b', 17); } else { bombs = Math.min(5, bombs + 1); hudBtns(); sfx('pickup', .7); }
      fx({k: 'sprk', x: g.x, y: g.y - 10, d: .3, img: 'pickup_sparkle', s: 60, rot: 0, add: 1});
    }
  }
  if (G.xp >= G.xpNext) { G.xp -= G.xpNext; G.level++; G.xpNext = Math.round(G.xpNext * TUNE.xpg + 4); levelUp(); }
  // objects: smoke / fire / flashes / alpha
  for (const o of OBJS) {
    if (o.dead) continue; o.flash -= dt; const behind = o.b && P.y < o.bottom - 10 && P.y > o.y - o.bh / 2 - 20 && Math.abs(P.x - o.x) < o.bw / 2; o.alpha += ((behind ? .5 : 1) - o.alpha) * Math.min(1, dt * 10);
    if (o.stage >= 1) { o.smokeT -= dt; if (o.smokeT <= 0) { o.smokeT = o.stage >= 2 ? .12 : .4; puffSmoke(o.x + R(-o.bw * .2, o.bw * .2), o.y - o.bh * (o.b ? .2 : .1), 1, true, o.stage >= 2); } if (o.stage >= 2 && Math.random() < dt * 1.2) fx({k: 'glow', x: o.x + R(-o.bw * .25, o.bw * .25), y: o.y - o.bh * .1, s: 90, d: .5, col: 'rgba(255,120,40,1)'}); }
  }
  // fx
  for (let i = FX.length - 1; i >= 0; i--) {
    const f = FX[i]; f.t += dt; if (f.k === 'rubble') continue; if (f.t >= f.d) { FX.splice(i, 1); continue; }
    if (f.k === 'deb') { f.x += f.vx * dt; f.y += f.vy * dt; f.h += f.vh * dt; f.vh -= 900 * dt; if (f.h < 0) { f.h = 0; f.vh = 0; f.vx *= .85; f.vy *= .85; f.vr = 0; } f.rot += f.vr * dt; }
    else if (f.k === 'smoke' || f.k === 'txt') { f.x += f.vx * dt; f.y += f.vy * dt; if (f.k === 'smoke') f.vy *= .985; }
    else if (f.k === 'spk') { f.x += f.vx * dt; f.y += f.vy * dt; f.vx *= .9; f.vy *= .9; }
  }
  for (const c of corpses) c.t += dt; updGibs(dt); for (const s of scr) s.t += dt; scr = scr.filter(s => s.t < s.d);
  // music + hud
  MUS.tgt = clamp(close / 16 + (P.hp < 35 ? .35 : 0) + G.t / 900, 0, 1); musicTick(dt);
  if (P.hp < 30) { hbT -= dt; if (hbT <= 0) { hbT = .8; sfx('beat', .6); } }
  // camera
  const k = 1 - Math.exp(-Math.min(.05, dt) * 9); cam.x += (P.x - cam.x) * k; cam.y += (P.y - 40 - cam.y) * k;
  hud();
}

// ------------------------------------------------------------------ render
const GEMT = {}; function gemTex(k, im, sz) { if (GEMT[k]) return GEMT[k]; const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.scale(2, 2); g.imageSmoothingQuality = 'high'; g.globalAlpha = .6; g.drawImage(glowTex(k === 'gem' ? 'rgba(210,90,255,1)' : k === 'xp' ? 'rgba(80,255,150,1)' : k === 'gold' ? 'rgba(255,210,60,1)' : 'rgba(255,255,255,1)'), 8, 8, 48, 48); g.globalAlpha = 1; g.drawImage(im, 32 - sz / 2, 44 - sz, sz, sz); c._fix = 1; return GEMT[k] = c; }
// floating words and numbers are drawn once, then reused
const TXT = new Map(); function txtTex(str, col) { const k = col + str; let c = TXT.get(k); if (c) return c; c = document.createElement('canvas'); let g = c.getContext('2d'); g.font = '900 40px system-ui,sans-serif'; c.width = Math.ceil(g.measureText(str).width) + 14; c.height = 56; g = c.getContext('2d'); g.font = '900 40px system-ui,sans-serif'; g.textAlign = 'center'; g.lineJoin = 'round'; g.lineWidth = 7; g.strokeStyle = '#000'; g.strokeText(str, c.width / 2, 40); g.fillStyle = col; g.fillText(str, c.width / 2, 40); if (TXT.size > 250) TXT.delete(TXT.keys().next().value); c._fix = 1; TXT.set(k, c); return c; }
// pictures are handed to the graphics chip once (ImageBitmap); drawing from page images or canvases every frame is slow on phones
if (window.createImageBitmap) { const D0 = CanvasRenderingContext2D.prototype.drawImage; ctx.drawImage = function (im, a, b, c, d, e, f, g, h) {
  let q = im._b; if (q === undefined) { if (im.tagName === 'IMG' ? (im.complete && im.naturalWidth) : im._fix) { im._b = null; createImageBitmap(im).then(x => { im._b = x; }).catch(() => {}); } q = null; }
  if (e === undefined) D0.call(ctx, q || im, a, b, c === undefined ? im.width : c, d === undefined ? im.height : d); else D0.call(ctx, q || im, a, b, c, d, e, f, g, h); }; }
const list = [], SPB = new Map();
// one-step placing (move + turn) for the many small pictures: much cheaper on phones than save/translate/rotate/restore
let VS = 1, VX = 0, VY = 0; const spin = (im, x, y, r, w, h) => { const c = Math.cos(r) * VS, s = Math.sin(r) * VS; ctx.setTransform(c, s, -s, c, x * VS - VX, y * VS - VY); ctx.drawImage(im, -w / 2, -h / 2, w, h); }, unspin = () => ctx.setTransform(VS, 0, 0, VS, -VX, -VY);
function sheet(im, cols, rows, f, x, y, s) { const cw = im.width / cols, ch = im.height / rows, c = f % cols, r = (f / cols) | 0; ctx.drawImage(im, c * cw, r * ch, cw, ch, x - s / 2, y - s / 2, s, s); }
function drawActor(im, wim, x, y, s, flip, ph, moving, flash, extraRot) {
  const bb = BB[im] || [56, 18, 200, 228]; const bob = moving ? Math.abs(Math.sin(ph)) * 5 : Math.sin(ph * .4) * 1.2;
  ctx.fillStyle = 'rgba(0,0,0,.38)'; ctx.beginPath(); ctx.ellipse(x, y - 2, 128 * s * .26, 128 * s * .1, 0, 0, 6.283); ctx.fill();
  ctx.save(); ctx.translate(x, y - bob); ctx.rotate((moving ? Math.sin(ph) * .07 : 0) + (extraRot || 0)); ctx.scale(flip * (1 + (moving ? Math.abs(Math.sin(ph)) * .03 : 0)), 1 - (moving ? Math.abs(Math.sin(ph)) * .05 : 0));
  const wk = moving && IMG['walk_' + im]; if (wk) { const fr = (((ph / 6.283) * 8) | 0) % 8; ctx.drawImage(wk, fr * 256, 0, 256, 256, -128 * s, -bb[3] * s, 256 * s, 256 * s); } else ctx.drawImage(IMG[im], -128 * s, -bb[3] * s, 256 * s, 256 * s); if (flash > 0) { ctx.globalAlpha = Math.min(.85, flash * 8); ctx.drawImage(IMG[wim], -128 * s, -bb[3] * s, 256 * s, 256 * s); } ctx.restore();
}
function drawObj(o) {
  const a = o.alpha; if (a < .99) ctx.globalAlpha = a; const sz = 512 * o.s; let im = IMG[o.kind];
  if (o.stage >= 2) im = IMG[o.kind + '_b'] || im;
  ctx.drawImage(im, o.dx, o.dy, sz, sz);
  if (o.flash > 0) { ctx.globalAlpha = a * Math.min(.55, o.flash * 5); ctx.drawImage(IMG[o.kind + '_w'], o.dx, o.dy, sz, sz); ctx.globalAlpha = a; }
  if (o.stage >= 2 && !IMG[o.kind + '_damaged']) { addBurnt(o); }
  if (o.crk) for (const c of o.crk) { const w = o.bw * c.s * .8; ctx.save(); ctx.translate(o.x + c.ox * o.bw, o.y + c.oy * o.bh); ctx.rotate(c.r); ctx.globalAlpha = a * .8; ctx.drawImage(IMG[c.img], -w / 2, -w / 2, w, w); ctx.restore(); }
  ctx.globalAlpha = a; for (const m of o.marks) ctx.drawImage(markTex, m.x - m.s / 2, m.y - m.s / 2, m.s, m.s);
  if (o.stage >= 2) { ctx.globalCompositeOperation = 'lighter'; const f = (G.t * 12 + o.tx * 40) | 0; for (let k = 0; k < 2; k++) sheet(IMG.fire_sheet, 4, 2, (f + k * 3) % 8, o.x + (k ? .22 : -.2) * o.bw, o.y - o.bh * (k ? .08 : .18), o.bw * (.42 + .1 * k)); ctx.globalCompositeOperation = 'source-over'; }
  ctx.globalAlpha = 1;
  if (o.hp < o.max && o.hp > 0 && o.stage < 2 && false) { /* hp bars hidden: damage is shown on the building itself */ }
}
function addBurnt(o) { ctx.globalAlpha = o.alpha * .5; ctx.drawImage(IMG.scorch_mark_02, o.x - o.bw * .35, o.y - o.bh * .3, o.bw * .7, o.bw * .5); ctx.globalAlpha = o.alpha; }
function render() {
  const s = Z * DPR, vw = W / Z, vh = H / Z; let sx = 0, sy = 0; if (G.shake > 0) { sx = (Math.random() - .5) * 26 * G.shake * G.shake; sy = (Math.random() - .5) * 26 * G.shake * G.shake; }
  const cx = clamp(cam.x, vw / 2 - 200, WW - vw / 2 + 200) + sx, cy = clamp(cam.y, vh / 2 - 200, WW - vh / 2 + 200) + sy, x0 = cx - vw / 2, y0 = cy - vh / 2;
  ctx.setTransform(1, 0, 0, 1, 0, 0); 
  VS = s; VX = x0 * s; VY = y0 * s; ctx.setTransform(s, 0, 0, s, -x0 * s, -y0 * s); ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'medium';
  drawGround(x0, y0, vw, vh, s); unspin();
  for (const f of FX) if (f.k === 'rubble') { ctx.fillStyle = 'rgba(30,22,18,.9)'; ctx.beginPath(); ctx.ellipse(f.x, f.y, f.w * .5, f.h * .5, 0, 0, 6.283); ctx.fill(); }
  for (const c of corpses) { const a = c.t > 8 ? Math.max(0, 1 - (c.t - 8) / 3) : 1; if (a <= 0 || Math.abs(c.x - cx) > vw / 2 + 100 || Math.abs(c.y - cy) > vh / 2 + 100) continue; if (c.rig && LFFZ.ready()) { ctx.save(); ctx.globalAlpha = a * .95; LFFZ.draw(ctx, c.x, c.y, c.rig, c.view, c.flip, 1, 'idle', 0, 0, {fall: Math.min(1, c.t * 3.2), dir: c.dir, lost: c.lost, stain: c.stain}); ctx.restore(); continue; } const bb = BB[c.img]; ctx.save(); ctx.globalAlpha = a * .9; ctx.translate(c.x, c.y); const u = Math.min(1, c.t * 5); ctx.rotate(c.rot * u * c.flip); ctx.drawImage(IMG[c.img], -128 * c.s, -bb[3] * c.s * (1 - .55 * u) - 0, 256 * c.s, 256 * c.s); ctx.restore(); }
  for (const g of gibs) { if (Math.abs(g.x - cx) > vw / 2 + 80 || Math.abs(g.y - cy) > vh / 2 + 80) continue; const a = g.t > 10 ? Math.max(0, 1 - (g.t - 10) / 3) : 1; if (a <= 0) continue; ctx.globalAlpha = a; spin(g.img, g.x, g.y - g.h - g.hh * .25, g.r, g.w, g.hh); } unspin(); ctx.globalAlpha = 1;
  for (const c of clouds) { ctx.globalAlpha = .35 * Math.min(1, (c.d - c.t) * 2); ctx.drawImage(IMG.acid_puddle_01, c.x - c.r * 1.2, c.y - c.r * .8, c.r * 2.4, c.r * 1.6); } ctx.globalAlpha = 1;
  for (const m of meteors) if (m.t > 0) { const u = m.t / m.d; ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = .6 + .4 * Math.sin(m.t * 30); ctx.drawImage(IMG.magic_circle_a, m.x - 125 * (.7 + .3 * u), m.y - 125 * (.7 + .3 * u) * .75, 250 * (.7 + .3 * u), 250 * (.7 + .3 * u) * .75); const h = (1 - u) * 520; ctx.drawImage(glowTex('rgba(255,140,50,1)'), m.x - 60, m.y - h - 60, 120, 120); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; }
  // y-sorted layer
  list.length = 0; const mg = 320;
  for (const o of OBJS) if (!o.dead && o.x + o.bw > x0 - mg && o.x - o.bw < x0 + vw + mg && o.bottom > y0 - mg && o.y - o.bh < y0 + vh + mg) list.push({y: o.bottom, o});
  for (const z of Zs) if (!z.dead && z.x > x0 - 80 && z.x < x0 + vw + 80 && z.y > y0 - 80 && z.y < y0 + vh + 200) list.push({y: z.y, z});
  for (const g of gems) if (g.x > x0 - 50 && g.x < x0 + vw + 50 && g.y > y0 - 50 && g.y < y0 + vh + 50) list.push({y: g.y - 30, g});
  list.push({y: P.y, p: 1}); list.sort((a, b) => a.y - b.y);
  for (const e of list) {
    if (e.o) drawObj(e.o);
    else if (e.z) { const z = e.z; if (!(LFFZ.ready() && drawZombie(z))) drawActor(z.d.img, z.d.img + '_w', z.x, z.y, z.d.s, z.flip, z.ph, true, z.flash, 0); if ((z.type === 'suit' || z.type === 'brute' || z.type === 'boss') && z.hp < z.max) { ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.fillRect(z.x - 22, z.y - 128 * z.d.s * 1.75, 44, 5); ctx.fillStyle = '#d33'; ctx.fillRect(z.x - 21, z.y - 128 * z.d.s * 1.75 + 1, 42 * z.hp / z.max, 3); } if (z.slow > 0) { ctx.globalAlpha = .35; ctx.fillStyle = '#7fd4ff'; ctx.beginPath(); ctx.ellipse(z.x, z.y - 2, 22, 9, 0, 0, 6.283); ctx.fill(); ctx.globalAlpha = 1; } }
    else if (e.g && e.g.k === 'chest') { const g = e.g, b = Math.sin(g.t * 4) * 3; ctx.save(); ctx.translate(g.x, g.y - 14 + b); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = 'rgba(255,210,90,.35)'; ctx.beginPath(); ctx.arc(0, 0, 34 + Math.sin(g.t * 6) * 4, 0, 6.283); ctx.fill(); ctx.globalCompositeOperation = 'source-over'; ctx.fillStyle = '#7a4a1a'; ctx.strokeStyle = '#2b1706'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.roundRect(-20, -4, 40, 22, 4); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#a9672a'; ctx.beginPath(); ctx.roundRect(-20, -16, 40, 14, [8, 8, 2, 2]); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#ffd24a'; ctx.fillRect(-4, -6, 8, 10); ctx.fillRect(-20, -5, 40, 3); ctx.restore(); }
    else if (e.g) { const g = e.g, im = IMG[g.k === 'gem' ? 'i_gem_p' : g.k === 'xp' ? 'i_xp_gem' : g.k === 'gold' ? 'i_gold_coin' : g.k === 'med' ? 'i_medkit' : 'i_pipe_bomb'], sz = g.k === 'xp' ? 26 : 32, b = Math.sin(g.t * 5) * 3; ctx.drawImage(gemTex(g.k, im, sz), g.x - 32, g.y - 50 + b, 64, 64); }
    else { drawPlayer(); }
  }
  // overhead fx
  ctx.globalCompositeOperation = 'lighter';
  ctx.lineCap = 'round'; for (const b of bullets) { const sp = Math.hypot(b.vx, b.vy), ux = b.vx / sp * 34, uy = b.vy / sp * 34; ctx.strokeStyle = b.col; ctx.globalAlpha = .3; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(b.x - ux * 1.8, b.y - uy * 1.8); ctx.lineTo(b.x - ux, b.y - uy); ctx.stroke(); ctx.globalAlpha = .65; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(b.x - ux, b.y - uy); ctx.lineTo(b.x, b.y); ctx.stroke(); ctx.globalAlpha = 1; ctx.drawImage(glowTex(b.col), b.x - 16, b.y - 16, 32, 32); }
  if (FL.length) { ctx.globalCompositeOperation = 'lighter'; const FC = [['rgba(255,235,150,1)', 'rgba(255,150,40,1)', 'rgba(220,50,10,1)'], ['rgba(230,255,160,1)', 'rgba(150,255,60,1)', 'rgba(30,170,30,1)'], ['rgba(225,248,255,1)', 'rgba(110,190,255,1)', 'rgba(40,90,230,1)']]; for (const f of FL) { const u = f.t / f.d, sz = f.s * (.55 + u * 1.1), c = FC[f.c]; ctx.globalAlpha = (1 - u * u) * .62; ctx.drawImage(glowTex(u < .3 ? c[0] : u < .65 ? c[1] : c[2]), f.x - sz / 2, f.y - sz / 2, sz, sz); } ctx.globalAlpha = 1; }
  drawAbilFx(); ctx.globalCompositeOperation = 'source-over'; drawAbilDark(); ctx.globalCompositeOperation = 'lighter';
  for (const b of bombsFly) { const u = b.t / b.d, x = b.sx + (b.tx - b.sx) * u, y = b.sy + (b.ty - b.sy) * u - Math.sin(u * Math.PI) * 120; ctx.globalCompositeOperation = 'source-over'; ctx.drawImage(IMG.i_pipe_bomb, x - 14, y - 14, 28, 28); ctx.globalCompositeOperation = 'lighter'; if (((G.t * 14) | 0) % 2) ctx.drawImage(glowTex('rgba(255,60,40,1)'), x - 16, y - 16, 32, 32); }
  for (const f of FX) {
    const u = f.t / f.d; if (f.k === 'exp') { sheet(IMG.explosion_sheet, 4, 4, Math.min(15, (u * 16) | 0), f.x, f.y - f.s * .1, f.s); }
    else if (f.k === 'glow') { ctx.globalAlpha = (1 - u) * .45; ctx.drawImage(glowTex(f.col), f.x - f.s / 2, f.y - f.s / 2, f.s, f.s); ctx.globalAlpha = 1; }
    else if (f.k === 'ring') { const r = f.r0 + (f.r1 - f.r0) * (1 - (1 - u) * (1 - u)); ctx.globalAlpha = (1 - u); ctx.strokeStyle = f.col; ctx.lineWidth = f.w || 8 * (1 - u) + 2; ctx.beginPath(); ctx.ellipse(f.x, f.y, Math.max(.1, r), Math.max(.1, r * .72), 0, 0, 6.283); ctx.stroke(); ctx.globalAlpha = (1 - u) * .7; ctx.drawImage(IMG.shockwave_ring, f.x - r * 1.05, f.y - r * .78, r * 2.1, r * 1.56); ctx.globalAlpha = 1; }
    else if (f.k === 'sprk' || f.k === 'muz') { ctx.globalAlpha = 1 - u * u; ctx.save(); ctx.translate(f.x, f.y); ctx.rotate(f.rot); const sc = f.k === 'muz' ? 1 : .6 + u * .8; const sz = f.s * sc; if (f.k === 'muz') ctx.drawImage(IMG[f.img], -sz * .12, -sz / 2, sz, sz); else ctx.drawImage(IMG[f.img], -sz / 2, -sz / 2, sz, sz); ctx.restore(); ctx.globalAlpha = 1; }
    else if (f.k === 'spk') { const kk = f.col + ((1 - u) * 4 | 0); let a = SPB.get(kk); if (!a) SPB.set(kk, a = []); a.push(f); }
    else if (f.k === 'beam') {
      const ca = Math.cos(f.a), sa = Math.sin(f.a), n = 22, fade = 1 - u * .5; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      const strands = [[34, .13, 'rgba(180,70,255,1)', 16, 0], [20, .22, 'rgba(70,200,255,1)', 11, 1.5], [11, .5, 'rgba(120,235,255,1)', 8, 3], [4.5, .95, 'rgba(225,252,255,1)', 4, 4.5], [3, .8, 'rgba(255,120,230,1)', 13, 0], [3, .8, 'rgba(90,255,230,1)', 13, 3.14]];
      for (const [w, al, col, amp, ph] of strands) { ctx.globalAlpha = al * fade; ctx.strokeStyle = col; ctx.lineWidth = w; ctx.beginPath(); for (let i = 0; i <= n; i++) { const t = i / n, d = t * f.len, env = Math.min(1, t * 7) * (1 - t * .25), off = (Math.sin(d * .05 - G.t * 30 + ph) + .5 * Math.sin(d * .11 + G.t * 21 + ph * 2)) * amp * env * .75; const px = f.x + ca * d - sa * off, py = f.y + sa * d + ca * off; if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py); } ctx.stroke(); }
      ctx.globalAlpha = .9 * fade; const tx = f.x + ca * f.len, ty = f.y + sa * f.len; ctx.drawImage(IMG.energy_orb, tx - 34, ty - 34, 68, 68); ctx.drawImage(IMG.energy_orb, f.x - 16, f.y - 16, 32, 32); ctx.globalAlpha = 1;
      for (let i = 0; i < 5; i++) { const d = ((G.t * 400 + i * f.len / 5) % f.len), off = Math.sin(d * .05 - G.t * 30) * 8; ctx.globalAlpha = .7; ctx.drawImage(glowTex('rgba(150,240,255,1)'), f.x + ca * d - 10 - sa * off, f.y + sa * d - 10 + ca * off, 20, 20); } ctx.globalAlpha = 1;
    }
    else if (f.k === 'bolt') { ctx.globalAlpha = 1 - u; ctx.strokeStyle = 'rgba(255,245,140,1)'; ctx.beginPath(); ctx.moveTo(f.x1, f.y1); const n = 7; for (let i = 1; i < n; i++) { const t = i / n; ctx.lineTo(f.x1 + (f.x2 - f.x1) * t + Math.sin(f.t * 90 + i * 3.1) * 16, f.y1 + (f.y2 - f.y1) * t + Math.cos(f.t * 70 + i * 2.3) * 16); } ctx.lineTo(f.x2, f.y2); ctx.lineWidth = 12; ctx.globalAlpha = (1 - u) * .25; ctx.stroke(); ctx.globalAlpha = 1 - u; ctx.lineWidth = 4; ctx.stroke(); ctx.lineWidth = 1.5; ctx.strokeStyle = '#fff'; ctx.stroke(); ctx.globalAlpha = 1; }
  }
  if (SPB.size) { ctx.lineWidth = 2.5; for (const a of SPB.values()) { ctx.globalAlpha = Math.max(.12, ((1 - a[0].t / a[0].d) * 4 | 0) / 4 + .12); ctx.strokeStyle = a[0].col; ctx.beginPath(); for (const f of a) { ctx.moveTo(f.x, f.y); ctx.lineTo(f.x - f.vx * .045, f.y - f.vy * .045); } ctx.stroke(); } SPB.clear(); ctx.globalAlpha = 1; }   // all sparks of one colour in one go
  ctx.globalCompositeOperation = 'source-over';
  for (const f of FX) {
    const u = f.t / f.d; if (f.x !== undefined && (f.x < x0 - 200 || f.x > x0 + vw + 200 || f.y < y0 - 200 || f.y > y0 + vh + 200)) continue;
    if (f.k === 'smoke') { const s2 = f.s0 + (f.s1 - f.s0) * u, a = f.a * (u < .15 ? u / .15 : 1 - (u - .15) / .85); ctx.globalAlpha = Math.max(0, a); spin((f.dark && IMG[f.img + '_d']) || IMG[f.img], f.x, f.y, f.rot + u * .6, s2, s2); unspin(); ctx.globalAlpha = 1; }
    else if (f.k === 'deb') { ctx.globalAlpha = u > .7 ? (1 - u) / .3 : 1; ctx.fillStyle = f.col; ctx.fillRect(f.x - f.sz * .42, f.y - f.h - f.sz * .4, f.sz * .84, f.sz * .8); ctx.globalAlpha = 1; }
    else if (f.k === 'txt') { ctx.globalAlpha = 1 - u * u; const c = txtTex(f.str, f.col), k = f.sz * (1 + .6 * Math.max(0, 1 - u * 7)) / 40; ctx.drawImage(c, f.x - c.width * k / 2, f.y - 40 * k, c.width * k, c.height * k); ctx.globalAlpha = 1; }
  }
  // screen space: vignette, damage
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0); ctx.drawImage(vigC, 0, 0, W, H);
  for (const sp of scr) { const a = Math.min(1, (1 - sp.t / sp.d) * 1.4) * .85; ctx.globalAlpha = a; ctx.save(); ctx.translate(sp.x, sp.y); ctx.rotate(sp.rot); ctx.drawImage(sp.img, -sp.s / 2, -sp.s / 2, sp.s, sp.s); ctx.restore(); }
  const hv = Math.max(G.hurt * .85, P.hp < 30 ? .25 + Math.sin(G.t * 6) * .12 : 0); if (hv > 0) { ctx.globalAlpha = Math.min(1, hv); ctx.drawImage(IMG.blood_vignette, 0, 0, W, H); } ctx.globalAlpha = 1;
}
const PIVY = 104;
if (typeof LFFRig !== 'undefined') LFFRig.load('art/');
const X2 = {}; for (const n of ['d_pool', 'd_splat1', 'd_splat2', 'd_goo1', 'd_goo2', 'd_streak', 'g_spray', 'g_drops', 'g_goo', 'g_meat1', 'g_meat2', 'g_bone', 'g_eye', 'g_hand', 'pf_hurt', 'ps_hurt', 'pf_dead', 'ps_dead']) { const i = new Image(); i.src = 'art/x2/' + n + '.webp'; X2[n] = i; }
if (typeof LFFZ !== 'undefined') { LFFZ.load('art/zr/'); LFFZ.setStains({r1: X2.d_splat1, r2: X2.d_splat2, r3: X2.g_spray, g1: X2.d_goo1, g2: X2.d_goo2, g3: X2.g_goo}); }
function GLEN() { return WP === WEAPONS.pistol ? 25 : WP === WEAPONS.smg ? 33 : WP === WEAPONS.plasma ? 38 : WP === WEAPONS.shotgun ? 46 : WP === WEAPONS.flame ? 30 : 50; }
const ARML = 42;
function GD() { return ARML - GLEN() * .12; }
function MLEN() { return WP === WEAPONS.flame ? GD() + 30 : GD() + GLEN() * .95; }
const ROW8 = [2, 1, 0, 7, 6, 5, 4, 3];
const GUNIMG = {}; ['i_pistol','i_smg','i_shotgun','i_rifle','i_sniper','i_plasma_rifle'].forEach(k => { const im = new Image(); im.src = 'art/' + k + '.webp'; GUNIMG[k] = im; });
// 8-direction player sheets: each row a facing (down, down-right, right, up-right, up, up-left, left, down-left), each column a frame
const PS = {run: {src: 'art/player8.webp', n: 6, fps: 12}}; for (const k in PS) { const im = new Image(); im.src = PS[k].src; PS[k].im = im; }
const DIRROW = {2: 0, 1: 1, 0: 2, '-1': 3, '-2': 4, '-3': 5, '-4': 6, 4: 6, 3: 7};
const smooth01 = (v, a, b) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
function drawPlayer() {
  const mv = moveVec(), moving = mv[0] || mv[1], ph = P.walk, T = G.t;
  let want = P.fa == null ? Math.PI / 2 : P.fa; if (P.aimT > 0) want = P.aim; else if (moving) want = Math.atan2(mv[1], mv[0]);
  if (P.fa == null) P.fa = want; let dA = want - P.fa; dA = Math.atan2(Math.sin(dA), Math.cos(dA)); P.fa += dA * .3; const a = P.fa, ca = Math.cos(a), sa = Math.sin(a);
  const rigOK = typeof LFFRig !== 'undefined' && LFFRig.loaded, sh = PS.run, ok = !rigOK && sh.im.complete && sh.im.naturalWidth;
  const x = P.x, y = P.y, hurt = P.hurt > 0 ? P.hurt : 0;
  ctx.fillStyle = 'rgba(0,0,0,.38)'; ctx.beginPath(); ctx.ellipse(x, P.y - 2, 38, 13, 0, 0, 6.283); ctx.fill();
  const WPN = WP !== WEAPONS.flame && GUNIMG[WP.ic] && GUNIMG[WP.ic].complete && GUNIMG[WP.ic].naturalWidth ? GUNIMG[WP.ic] : null, gl = GLEN(), ga = P.aimT > 0 ? P.aim : a;
  const px = x, py = y - PIVY, rc = P.recoil * 7, offs = {i_pistol: 0, i_smg: -.18, i_shotgun: -.38, i_rifle: -.33, i_sniper: -.3, i_plasma_rifle: -.3};
  let gpx = px, gpy = py, gdd = null;
  const gun = () => { ctx.save(); ctx.translate(gpx, gpy); ctx.rotate(ga); if (Math.cos(ga) < 0) ctx.scale(1, -1); ctx.translate((gdd == null ? GD() : gdd) - rc, 0);
    if (WPN) { ctx.save(); ctx.translate(gl * .42, 0); ctx.rotate(-(offs[WP.ic] || 0) * 1.8); ctx.drawImage(WPN, -gl * .62, -gl * .62, gl * 1.24, gl * 1.24); ctx.restore(); }
    else { ctx.fillStyle = '#1b1d22'; ctx.strokeStyle = '#0a0b0e'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.roundRect(-4, -5, 46, 10, 3); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#d65a1e'; ctx.fillRect(30, -3, 10, 6); }
    ctx.restore(); };
  const dead = G.state === 'dying' || G.state === 'over', behind = false; 
  if (rigOK) {
    P.vw = 'side'; const wF = 0, wB = 0, wS = 1, flip = ca < 0 ? -1 : 1;
    const t = moving ? (ph / 6.283) % 1 : (T * .45) % 1, an = moving ? 'run' : 'idle', RS = .16;
    P.runW = (P.runW || 0) + ((moving ? 1 : 0) - (P.runW || 0)) * Math.min(1, .22 * 60 * (G.dtLast || .016)); const rw = P.runW;
    const W = [['front', wF], ['side', wS], ['back', wB]].sort((p, q) => q[1] - p[1]);
    const drawV = (view, alpha) => {
      gpx = px; gpy = py; gdd = null;
      let Pz = LFFRig.pose('idle', (T * .45) % 1, view); if (rw > .02) { const Rz = LFFRig.pose('run', (ph / 6.283) % 1, view); for (const k in Rz) Pz[k] = Pz[k] * (1 - rw) + Rz[k] * rw; }
      { const br = Math.sin(T * 2.2) * (1 - rw); Pz.bob = (Pz.bob || 0) + br * 1.2; Pz.headR = (Pz.headR || 0) + Math.sin(T * 1.3 + 1) * 1.2 * (1 - rw); if (P.recoil > 0) { Pz.lean = (Pz.lean || 0) + 7 * P.recoil; Pz.hpR = (Pz.hpR || 0) - 4 * P.recoil; Pz.knR = (Pz.knR || 0) + 5 * P.recoil; } }
      const dying = G.state === 'dying' || (G.state === 'over' && P.dieT != null && P.hp <= 0);
      if (hurt > 0 && !dying) { const q = Math.sin(Math.min(1, hurt / .4) * Math.PI * .5); Pz.lean -= 16 * q; Pz.headR -= 12 * q; Pz.bob -= 6 * q; Pz.shR = (Pz.shR || 0) + 20 * q; Pz.shL = (Pz.shL || 0) - 20 * q; }
      if (dying) { const dt = Math.min(1, (P.dieT || 0) / .75), e = 1 - Math.pow(1 - dt, 3); Pz.fall = e * 88 * (view === 'side' ? (flip < 0 ? 1 : -1) : -1); Pz.shR = 70 * e; Pz.shL = -70 * e; Pz.elR = 25; Pz.elL = 25; Pz.hpR = 10 * e; Pz.hpL = -14 * e; Pz.knR = 20 * e; Pz.knL = 35 * e; Pz.headR = -15 * e; }
      { // magic cast arm: the near arm points toward the target (side view only, never straight up or down)
        P.aimW = (P.aimW || 0) + ((P.aimT > 0 ? 1 : 0) - (P.aimW || 0)) * .2; const aw = P.aimW;
        if (aw > .01 && !dying) {
          const ang = Math.max(-.85, Math.min(.85, Math.atan2(Math.sin(ga), Math.abs(Math.cos(ga))))), fl = view === 'side' ? flip : 1, dx = Math.cos(ang) * 46 * fl, dy = Math.sin(ang) * 46;
          const keep = {shR: Pz.shR, elR: Pz.elR, wrR: Pz.wrR};
          Pz.shR = 15; Pz.elR = -30;
          LFFRig.armIK(view, Pz, RS, fl, 1.1, x, y, 'R', x + dx, y - 104 + dy);
          for (const k of ['shR', 'elR', 'wrR']) Pz[k] = keep[k] * (1 - aw) + (Pz[k] || 0) * aw;
        }
      }
      ctx.globalAlpha = alpha; ctx.save(); ctx.translate(x, y); ctx.scale(1.1, 1); ctx.translate(-x, -y); LFFRig.draw(ctx, x, y, RS, Pz, view === 'side' ? flip : 1, view); ctx.restore(); ctx.globalAlpha = 1;
    };
    if (hurt > 0 && ((T * 30) | 0) % 2) ctx.globalAlpha = .6;
    drawV(W[0][0], 1); if (W[1][1] > .12) drawV(W[1][0], Math.min(.55, W[1][1]));
    ctx.globalAlpha = 1;
  } else if (ok) {
    const u = Math.atan2(sa, ca) / (Math.PI / 4), k0 = Math.floor(u), fb = u - k0, rowA = ROW8[((k0 % 8) + 8) % 8], rowB = ROW8[(((k0 + 1) % 8) + 8) % 8], fr = moving ? (((ph / 6.283) * sh.n) | 0) % sh.n : 0, S = .92, w = 144 * S;
    ctx.drawImage(sh.im, fr * 144, rowA * 144, 144, 144, x - w / 2, y - 138 * S, w, w); if (fb > .02) { ctx.globalAlpha = fb; ctx.drawImage(sh.im, fr * 144, rowB * 144, 144, 144, x - w / 2, y - 138 * S, w, w); ctx.globalAlpha = 1; }
  } else drawActor('survivor', 'survivor_w', P.x, P.y, .55, P.flip, ph, moving, hurt, 0);
  
}

// ------------------------------------------------------------------ HUD / UI
function toast(t) { const e = $('toast'); e.textContent = t; e.classList.add('show'); clearTimeout(toast.h); toast.h = setTimeout(() => e.classList.remove('show'), 1600); }
let hudC = {};
let hudT = 0;
function hud() {
  if (Math.abs(G.t - hudT) < .12 && hudC.hp === Math.ceil(P.hp)) return; hudT = G.t; smokeN = 0; for (const f of FX) if (f.k === 'smoke') smokeN++;   // the numbers refresh 8 times a second, not 60
  const v = {hp: Math.ceil(P.hp), xp: (G.xp / G.xpNext).toFixed(3), lv: G.level, t: G.t | 0, k: G.kills, g: G.gold};
  if (hudC.hp !== v.hp) { $('hpFill').style.transform = 'scaleX(' + (P.hp / P.max) + ')'; $('hpTxt').textContent = v.hp; }
  if (hudC.xp !== v.xp) $('xpFill').style.transform = 'scaleX(' + v.xp + ')'; if (hudC.lv !== v.lv) $('lvl').textContent = 'LV ' + v.lv; if (hudC.t !== v.t) $('time').textContent = fmt(v.t); if (hudC.k !== v.k) $('killTxt').textContent = v.k; if (hudC.g !== v.g) $('goldTxt').textContent = v.g; hudC = v;
}
function hudBtns() { $('btnAmmoLbl').textContent = ammoName(wOwn[wi], aOwn[ai]); $('btnWeapLbl').textContent = WP.nm; $('btnBombLbl').textContent = 'Pipe Bomb x' + bombs; $('btnBomb').classList.toggle('off', bombs <= 0); }
function hudAbil() { const e = $('abil'); e.innerHTML = ''; for (const k in ab) if (ab[k]) { const s = document.createElement('span'); s.style.setProperty('--c', ABIL[k].c); s.innerHTML = abName(k) + ' <b>' + ab[k] + '</b>'; e.appendChild(s); } }
$('btnAmmo').addEventListener('pointerdown', e => { e.stopPropagation(); cycleAmmo(); }); $('btnWeap').addEventListener('pointerdown', e => { e.stopPropagation(); cycleWeapon(); }); $('btnBomb').addEventListener('pointerdown', e => { e.stopPropagation(); throwBomb(); });
$('btnPause').addEventListener('click', () => pauseGame(true));
const show = (id, on) => $(id).classList.toggle('show', on);
function pauseGame(on) { if (on && G.state === 'play') { G.state = 'pause'; show('pause', true); } else if (!on && G.state === 'pause') { G.state = 'play'; show('pause', false); } }
document.addEventListener('visibilitychange', () => { if (document.hidden) pauseGame(true); });
$('resume').onclick = () => pauseGame(false);
$('quit').onclick = () => { show('pause', false); toMenu(); };
let cardsNow = [];
G.timeScale = 1;
function cardPool() {
  const p = [];
  const act = Object.keys(ab).filter(k => ab[k] > 0).length;
  for (const k in ab) { const A = ABIL[k]; if (A.fus && !ab[k]) continue; if (!ab[k] && act >= 6) continue; const cap = evo[k] ? 6 : 3;
    if (ab[k] < cap) p.push({t: 'ability', k, w: ab[k] ? 4 : 5, c: A.c, nm: abName(k), ic: A.ic, ds: formOf(k).d, lv: Math.min(5, ab[k] + 1), tag: ab[k] ? 'UPGRADE' : 'NEW ' + A.rar.toUpperCase()});
    else if (ab[k] >= 3 && !evo[k]) { const un = A.fus ? ['F'] : ['A', 'B', 'C'].filter(q => (q === 'A' || save.EV[k + q]) && A.evo[q]); if (un.length) p.push({t: 'evolve', k, w: 9, c: '#ff9bff', nm: un.length === 1 ? A.evo[un[0]].nm : A.nm + ' Evolution', ic: A.ic, ds: un.length === 1 ? A.evo[un[0]].d : 'Choose an evolution path', lv: 4, tag: 'EVOLVE!', un}); } }
  for (const f in ABIL) { const A = ABIL[f]; if (!A.fus || ab[f] || !(save.FU[f] || G.level >= (A.rar === 'epic' ? 25 : 15))) continue; const [x, y] = A.fus; if (ab[x] >= 3 && ab[y] >= 3) p.push({t: 'fuse', k: f, w: 12, c: A.c, nm: A.nm, ic: A.ic, ds: 'MERGE ' + ABIL[x].nm + ' + ' + ABIL[y].nm + '. ' + A.forms.base.d, lv: 4, tag: 'FUSION!'}); }
  for (const k of []) if (0) p.push({t: 'weapon', k, w: 2.4, c: '#ffd86b', nm: WEAPONS[k].nm, ic: WEAPONS[k].ic, ds: 'New gun. Q to switch.', lv: 0, tag: 'WEAPON'});
  p.push({t: 'perk', k: 'dmg', w: .45, c: '#ff6a6a', nm: 'Power', ic: 'i_perk_damage', ds: '+15% damage', lv: 0, tag: 'PERK'}, {t: 'perk', k: 'hp', w: .45, c: '#7dff9b', nm: 'Vitality', ic: 'i_perk_health', ds: '+30 max HP and heal', lv: 0, tag: 'PERK'}, {t: 'perk', k: 'spd', w: .3, c: '#59b8ff', nm: 'Swift', ic: 'i_perk_speed', ds: '+8% move speed', lv: 0, tag: 'PERK'}, {t: 'perk', k: 'mag', w: .25, c: '#d68bff', nm: 'Magnet', ic: 'i_perk_magnet', ds: 'Pick up from farther', lv: 0, tag: 'PERK'}, {t: 'perk', k: 'bomb', w: .2, c: '#ff9a4d', nm: 'Pipe Bombs', ic: 'i_pipe_bomb', ds: '+2 pipe bombs', lv: 0, tag: 'PERK'});
  return p.filter(c => c.t !== 'perk');
}
function buildCards(pick) {
  cardsNow = pick; const box = $('cards'); box.innerHTML = '';
  pick.forEach((c, i) => { const b = document.createElement('button'); b.className = 'card' + (c.t === 'weapon' || c.lv >= 4 ? ' rare' : '') + (c.lv === 5 || c.t === 'evolve' || c.t === 'path' ? ' epic' : '') + (c.t === 'fuse' ? ' gold' : '') + (!(c.t === 'weapon' || c.lv >= 4) && c.lv >= 2 && c.lv <= 3 ? ' unc' : ''); b.style.setProperty('--c', c.c); b.innerHTML = '<div class="tag">' + c.tag + '</div><img src="art/' + c.ic + '.webp"><b>' + c.nm + '</b><small>' + c.ds + '</small>' + (c.t === 'ability' ? '<div class="pips">' + [1, 2, 3, 4, 5].map(n => '<i class="' + (n <= c.lv ? 'on' : '') + '"></i>').join('') + '</div>' : ''); b.onclick = () => pickCard(i); box.appendChild(b); });
  G.sel = 0; selCard(0);
}

// ---------------------------------------------------------------- treasure chests: artifacts (stackable run boosts, like Magic Survival)
const ARTS = [
  {nm: 'Quick Cast Staff', ds: 'All spell cooldowns -10%', ic: 'i_lightning', c: '#ffe96b', ap: () => { AR.cd *= .9; }},
  {nm: 'Magic Mirror', ds: '+1 projectile / blade / strike on every spell', ic: 'i_orbit_spears', c: '#9fe8ff', ap: () => { AR.num += 1; }},
  {nm: 'Giant\'s Ring', ds: 'All spells +12% bigger', ic: 'i_shield_ring', c: '#b49bff', ap: () => { AR.size *= 1.12; }},
  {nm: 'Power Rune', ds: '+20% spell damage', ic: 'i_perk_damage', c: '#ff6a6a', ap: () => { P.dmgM *= 1.2; }},
  {nm: 'Ogre Elixir', ds: '+40 max HP and heal 40', ic: 'i_perk_health', c: '#7dff9b', ap: () => { P.max += 40; P.hp = Math.min(P.max, P.hp + 40); }},
  {nm: 'Magic Broom', ds: '+10% move speed', ic: 'i_perk_speed', c: '#59b8ff', ap: () => { P.spd *= 1.1; }},
  {nm: 'Mana Magnet', ds: 'Pick up from much farther away', ic: 'i_perk_magnet', c: '#d68bff', ap: () => { P.mag *= 1.4; }},
  {nm: 'Healing Spring', ds: 'Heal 60% of your HP now', ic: 'i_medkit', c: '#7dff9b', ap: () => { P.hp = Math.min(P.max, P.hp + P.max * .6); }},
];
function openChest() {
  G.state = 'level'; G.sel = 0; sfx('level', 1); $('lvTitle').textContent = 'TREASURE CHEST'; $('lvSub').textContent = 'Pick one artifact';
  fx({k: 'sprk', x: P.x, y: P.y - 40, d: .7, img: 'level_up_burst', s: 360, rot: 0});
  const pool = ARTS.slice(), pick = []; while (pick.length < 3 && pool.length) pick.push(pool.splice(Math.random() * pool.length | 0, 1)[0]);
  buildCards(pick.map(a => ({t: 'art', nm: a.nm, ds: a.ds, ic: a.ic, c: a.c, ap: a.ap, lv: 4, tag: 'ARTIFACT'}))); show('levelup', true);
}
function openStart() {
  const starters = ['energybolt', 'lightning', 'fireball', 'orbit', 'spirit', 'frost', 'toxic', 'boomerang', 'arcaneray', 'shield'].filter(k => ABIL[k]);
  const pick = []; while (pick.length < 3 && starters.length) pick.push(starters.splice(Math.random() * starters.length | 0, 1)[0]);
  G.state = 'level'; G.sel = 0; $('lvTitle').textContent = 'CHOOSE YOUR FIRST SPELL'; $('lvSub').textContent = 'The goo in your veins answers. Pick a spell.';
  buildCards(pick.map(k => { const A = ABIL[k]; return {t: 'ability', k, c: A.c, nm: abName(k), ic: A.ic, ds: formOf(k).d, lv: 1, tag: 'START'}; })); show('levelup', true);
}
function levelUp() {
  G.state = 'level'; G.sel = 0; sfx('level', 1); $('lvTitle').textContent = 'LEVEL UP'; $('lvSub').textContent = 'Pick one'; fx({k: 'sprk', x: P.x, y: P.y - 40, d: .7, img: 'level_up_burst', s: 360, rot: 0}); fx({k: 'ring', x: P.x, y: P.y, r0: 20, r1: 220, d: .6, col: 'rgba(160,240,255,.9)'});
  const pool = cardPool(), pick = []; while (pick.length < 3 && pool.length) { let tot = pool.reduce((a, c) => a + c.w, 0), r = Math.random() * tot, i = 0; for (; i < pool.length; i++) { r -= pool[i].w; if (r <= 0) break; } pick.push(pool.splice(Math.min(i, pool.length - 1), 1)[0]); }
  buildCards(pick); show('levelup', true);
}
function doEvolve(k, q) { evo[k] = q; ab[k] = 4; save.ST.evolves++; persist(); hudAbil(); toast('EVOLVED: ' + ABIL[k].evo[q].nm + '!'); fx({k: 'sprk', x: P.x, y: P.y - 40, d: .9, img: 'level_up_burst', s: 460, rot: 0}); fx({k: 'ring', x: P.x, y: P.y, r0: 20, r1: 320, d: .8, col: 'rgba(255,150,255,.9)'}); sfx('level', 1); shake(.3); }
function selCard(d) { G.sel = (G.sel + d + cardsNow.length) % cardsNow.length; [...$('cards').children].forEach((b, i) => b.classList.toggle('sel', i === G.sel)); }
function pickCard(i) {
  const c = cardsNow[i]; if (!c || G.state !== 'level') return;
  if (c.t === 'evolve') { if (c.un.length === 1) { doEvolve(c.k, c.un[0]); hudBtns(); show('levelup', false); G.state = 'play'; return; } $('lvTitle').textContent = 'EVOLVE ' + ABIL[c.k].nm.toUpperCase(); $('lvSub').textContent = 'Choose a path'; buildCards(c.un.map(q => ({t: 'path', k: c.k, q, c: '#ff9bff', nm: ABIL[c.k].evo[q].nm, ic: ABIL[c.k].ic, ds: ABIL[c.k].evo[q].d, lv: 4, tag: 'PATH ' + q}))); sfx('pickup', .9); return; }
  if (c.t === 'fuse') { const [x, y] = ABIL[c.k].fus; ab[x] = 0; ab[y] = 0; delete evo[x]; delete evo[y]; ab[c.k] = 1; save.ST.fuses = (save.ST.fuses || 0) + 1; persist(); hudAbil(); toast('FUSED: ' + ABIL[c.k].nm + '!'); fx({k: 'sprk', x: P.x, y: P.y - 40, d: .9, img: 'level_up_burst', s: 520, rot: 0}); fx({k: 'ring', x: P.x, y: P.y, r0: 20, r1: 360, d: .8, col: 'rgba(255,200,255,.9)'}); sfx('level', 1); shake(.35); hudBtns(); show('levelup', false); G.state = 'play'; return; }
  if (c.t === 'art') { c.ap(); hudBtns(); show('levelup', false); G.state = 'play'; sfx('pickup', .9); toast(c.nm + '!'); return; }
  if (c.t === 'path') { doEvolve(c.k, c.q); hudBtns(); show('levelup', false); G.state = 'play'; return; }
  if (c.t === 'ability') { ab[c.k]++; hudAbil(); } else if (c.t === 'weapon') { wOwn.push(c.k); wi = wOwn.length - 1; WP = WEAPONS[c.k]; syncAmmo(); }
  else if (c.k === 'dmg') P.dmgM *= 1.15; else if (c.k === 'hp') { P.max += 30; P.hp = Math.min(P.max, P.hp + 40); } else if (c.k === 'spd') P.spd *= 1.08; else if (c.k === 'mag') P.mag *= 1.3; else if (c.k === 'bomb') bombs = Math.min(5, bombs + 2);
  hudBtns(); show('levelup', false); G.state = 'play'; sfx('pickup', .9);
}
const ACH = [
  {id: 'k50', nm: 'First Blood', ds: 'Kill 50 zombies', goal: 50, v: S => S.kills, gold: 50},
  {id: 'k500', nm: 'Zombie Slayer', ds: 'Kill 500 zombies', goal: 500, v: S => S.kills, gold: 200},
  {id: 'k2500', nm: 'Exterminator', ds: 'Kill 2500 zombies', goal: 2500, v: S => S.kills, gems: 2},
  {id: 't3', nm: 'Still Breathing', ds: 'Survive 3:00', goal: 180, v: S => save.best, gold: 100, fmt: 1},
  {id: 't6', nm: 'Night Owl', ds: 'Survive 6:00', goal: 360, v: S => save.best, gold: 300, fmt: 1},
  {id: 't10', nm: 'Dawn Breaker', ds: 'Survive 10:00', goal: 600, v: S => save.best, gems: 2, fmt: 1},
  {id: 'r5', nm: 'Wrecking Crew', ds: 'Raze 5 buildings', goal: 5, v: S => S.razed, gold: 100},
  {id: 'r25', nm: 'Demolition Man', ds: 'Raze 25 buildings', goal: 25, v: S => S.razed, gems: 1},
  {id: 'l10', nm: 'Getting Strong', ds: 'Reach level 10 in a run', goal: 10, v: S => S.maxLevel, gold: 120},
  {id: 'l20', nm: 'Powered Up', ds: 'Reach level 20 in a run', goal: 20, v: S => S.maxLevel, gems: 1},
  {id: 'e1', nm: 'Mutation', ds: 'Evolve an ability', goal: 1, v: S => S.evolves, gems: 1},
  {id: 'e5', nm: 'Mutation Control', ds: 'Evolve 5 times', goal: 5, v: S => S.evolves, gold: 400},
  {id: 'g2k', nm: 'Scavenger', ds: 'Earn 2000 gold in total', goal: 2000, v: S => S.gold, gems: 1},
  {id: 'c5', nm: 'Lucky Streak', ds: 'Open 5 crates', goal: 5, v: S => S.crates, gold: 200},
  {id: 'run10', nm: 'Veteran', ds: 'Play 10 runs', goal: 10, v: S => S.runs, gold: 150},
];
function checkAch() { const got = []; for (const a of ACH) { if (save.ACH[a.id] || a.v(save.ST) < a.goal) continue; save.ACH[a.id] = 1; save.gold += a.gold || 0; save.gems += a.gems || 0; got.push(a); } return got; }
function gameOver() {
  G.state = 'over'; const earn = Math.round((G.gold + (G.kills / 4 | 0) + (G.t / 30 | 0)) * (1 + .08 * save.PK.luck) * DF().gold); save.gold += earn; save.gems += G.gems; save.best = Math.max(save.best, G.t | 0); save.ST.bars = Math.max(save.ST.bars || 0, G.bars || 0);
  const S = save.ST; S.runs++; S.kills += G.kills; S.time += G.t | 0; S.razed += G.razed; S.maxLevel = Math.max(S.maxLevel, G.level); S.gold += earn; S.gemsFound += G.gems; const got = checkAch(); const stMsg = (typeof storyCheck === 'function') ? storyCheck() : []; persist();
  sfx('boom', .8); setTimeout(() => { if (stMsg.length) $('ovAch').innerHTML += stMsg.map(m => '<div class="storyEv"><b>' + m.t + '</b><br>' + m.d + '</div>').join(''); }, 400); setTimeout(() => { $('ovTime').textContent = fmt(G.t); $('ovKills').textContent = G.kills; $('ovRazed').textContent = G.razed; $('ovGold').textContent = '+' + earn + ' gold' + (G.gems ? '  +' + G.gems + ' gem' + (G.gems > 1 ? 's' : '') : ''); $('ovAch').innerHTML = got.map(a => '&#127942; ' + a.nm + ' &mdash; +' + (a.gold ? a.gold + ' gold' : a.gems + ' gem' + (a.gems > 1 ? 's' : ''))).join('<br>'); show('over', true); }, 700);
}
function toMenu() { $('modeTag').style.display = 'none'; G.state = 'menu'; ['hud', 'over', 'pause', 'levelup'].forEach(i => show(i, false)); $('mGold').textContent = save.gold; $('mGems').textContent = save.gems; $('mBest').textContent = fmt(save.best); updOpts(); show('menu', true); }
function startRun() { $('modeTag').style.display = 'block'; show('menu', false); show('over', false); show('hud', true); newRun(); G.state = 'play'; unlockAudio(); toast('SURVIVE THE NIGHT'); openStart(); }
$('playMP').onclick = () => { unlockAudio(); show('mpBox', true); }; $('mpOk').onclick = () => show('mpBox', false);
$('play').onclick = () => { unlockAudio(); if (!save.seen) { save.seen = 1; persist(); story(startRun); } else startRun(); };
$('again').onclick = startRun; $('toMenu').onclick = toMenu;
function updOpts() { $('optMusic').textContent = 'Music: ' + save.set.music; $('optTrack').textContent = 'Song: ' + ({dusk: '1 Dusk', ember: '2 Ember', frontier: '3 Frontier', hollow: '4 Hollow', sunrise: '5 Sunrise'}[save.set.track] || '1 Dusk') + ' (tap for next)'; $('optSfx').textContent = 'Sound: ' + save.set.sfx; $('optSx').textContent = 'Sfx style: ' + (save.set.sx || 'magic'); $('optGore').textContent = 'Gore: ' + save.set.gore; }
$('optGore').onclick = () => { save.set.gore = save.set.gore === 'off' ? 'on' : 'off'; persist(); updOpts(); };
$('optMusic').onclick = () => { save.set.music = {on: 'low', low: 'off', off: 'on'}[save.set.music]; persist(); updOpts(); unlockAudio(); applyAudio(); };
$('volMusic').value = Math.round((save.set.mv == null ? 1 : save.set.mv) * 100); $('volSfx').value = Math.round((save.set.sv == null ? 1 : save.set.sv) * 100);
$('volMusic').oninput = e => { save.set.mv = e.target.value / 100; applyAudio(); };
$('volMusic').onchange = () => { persist(); unlockAudio(); };
$('volSfx').oninput = e => { save.set.sv = e.target.value / 100; applyAudio(); };
$('volSfx').onchange = () => { persist(); unlockAudio(); sfx('pickup', 1); };
$('optSx').onclick = () => { save.set.sx = {magic: 'arcade', arcade: 'soft', soft: 'magic'}[save.set.sx || 'magic']; persist(); updOpts(); unlockAudio(); setTimeout(() => { sfx('shot', 1); setTimeout(() => sfx('hit', 1), 160); setTimeout(() => sfx('kill', 1), 320); setTimeout(() => sfx('pickup', 1), 520); }, 30); };
$('optTrack').onclick = () => { save.set.track = {dusk: 'ember', ember: 'frontier', frontier: 'hollow', hollow: 'sunrise', sunrise: 'dusk'}[save.set.track] || 'dusk'; persist(); updOpts(); unlockAudio(); };
$('optSfx').onclick = () => { save.set.sfx = save.set.sfx === 'on' ? 'off' : 'on'; persist(); updOpts(); unlockAudio(); applyAudio(); };
$('exitBtn').onclick = () => { try { if (/github\.io$/.test(location.hostname)) { location.href = 'https://majikhub.github.io/'; return; } } catch (e) {} try { if (document.referrer) { location.href = document.referrer; return; } } catch (e) {} try { window.close(); } catch (e) {} setTimeout(() => history.length > 1 && history.back(), 200); };
$('optSettings').onclick = () => show('settings', true); $('setBack').onclick = () => show('settings', false);
$('optStory').onclick = () => story(() => {});
function story(done) {
  let i = 1; const el = $('comic'), im = $('comicImg'); const next = () => { if (i > 5) { show('comic', false); el.onclick = null; done(); return; } im.src = 'art/panel_0' + i + '.webp'; i++; }; el.onclick = next; show('comic', true); next();
}

// ------------------------------------------------------------------ loop
let last = 0, acc = 0, fpsT = 0, fpsN = 0, dtS = 0;
function frame(ts) {
  requestAnimationFrame(frame); const raw = Math.min(.1, (ts - last) / 1000 || .016); last = ts; pollPad(); if (G.state !== 'play' && typeof musicTick === 'function') { MUS.tgt = G.state === 'menu' ? .25 : MUS.tgt; musicTick(raw); }
  dtS = dtS ? dtS + (Math.min(raw, .05) - dtS) * .35 : Math.min(raw, .05); if (G.state === 'play') update(dtS * (G.timeScale || 1));
  else if (G.state === 'dying') { P.dieT += raw; for (const f of FX) f.t += raw; P.recoil = 0; if (P.dieT > 1.7) gameOver(); }
  else if (G.state === 'over' || G.state === 'pause' || G.state === 'level' || G.state === 'menu') { if (G.state === 'over') { for (const f of FX) f.t += raw; } }
  if (G.state !== 'loading') { if (G.state === 'menu') { menuDraw(raw); } else render(); }
  // adaptive quality
  fpsT += raw; fpsN++; if (fpsT > 2.5) { const fps = fpsN / fpsT; fpsT = fpsN = 0; if (G.state === 'play') { if (fps < 50 && RS > .7) { RS = Math.max(.7, RS - .15); FXCAP = Math.max(90, FXCAP - 60); resize(); } else if (fps < 42 && G.crowd > .35) { G.crowd = Math.max(.35, G.crowd - .1); } else if (fps > 57 && G.crowd < 1) { G.crowd = Math.min(1, G.crowd + .05); } else if (fps > 57 && RS < 1) { RS = Math.min(1, RS + .1); FXCAP = Math.min(260, FXCAP + 40); resize(); } } }
}
function menuDraw() { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = '#05070d'; ctx.fillRect(0, 0, cv.width, cv.height); }
window.__api = {get gemsAll() { return gems; }, openChest, get ab() { return ab; }, cardPool, get save() { return save; }, ZT, zHit, zKill, dismember, get gibs() { return gibs; }, get P() { return P; }, persist, hudAbil, hudBtns, newRun, gameOver, toMenu, wOwnGet: () => wOwn, giveSpell: (k, l, q) => { ab[k] = l; if (q) evo[k] = q; else delete evo[k]; hudAbil(); }, zKill, abilReset, give: k => { wOwn.push(k); wi = wOwn.length - 1; WP = WEAPONS[k]; syncAmmo(); hudBtns(); }, get evo() { return evo; }, doEvolve, cardPool, get cardsNow() { return cardsNow; }, setAb: (k, l) => { ab[k] = l; hudAbil(); }, G, P, get Zs() { return Zs; }, get OBJS() { return OBJS; }, get gems() { return gems; }, get FX() { return FX; }, get DEAD() { return DEAD; }, objHit, boom, boomRun, startRun, update, render, cam, mkObj, spawnZ, get RAZED() { return RAZED; }, get boomQ() { return boomQ; }, levelUp, pickCard, get ab() { return ab; }, get bullets() { return bullets; }, get RS() { return RS; }};
window.__step = n => { for (let i = 0; i < n; i++) update(1 / 60); render(); };

resize();
loadAll().then(() => {
  show('loading', false); $('mGold').textContent = save.gold; $('mGems').textContent = save.gems; $('mBest').textContent = fmt(save.best); updOpts(); G.state = 'menu'; show('menu', true); window.__ready = true; requestAnimationFrame(frame);
  if (/[?&]play\b/.test(location.search)) startRun();
});

// ---- zombie rig drawing, gore, flying limbs ----
const GORE = () => save.set.gore !== 'off';
function drawZombie(z) {
  const hgt = LFFZ.height(z.type); 
  const sa = Math.sin(Math.atan2(P.y - z.y, P.x - z.x)); const view = sa > .72 ? 'f' : sa < -.72 ? 'b' : 's'; z.view = view;
  const still = z.frz > 0 || z.stun > 0, k = Math.max(.6, Math.min(2.2, z.spd / 90)), t = ((z.ph * k) / 6.283) % 1;
  const A = z.atk > .4 ? 1 - (z.atk - .4) / .3 : 0;
  return LFFZ.draw(ctx, z.x, z.y, z.type, view, z.flip, 1, still ? 'idle' : 'walk', t, A, {hit: Math.max(0, (z.ouch || 0) / .15), bright: z.flash > 0, lost: z.lost, stain: z.stain});
}
function goreHit(z, dmg) {
  if (z.type === 'boss' && Math.random() < .5) return;
  if (GORE()) {
    const st = z.stain || (z.stain = []); st.push({p: ['torso', 'torso', 'head', 'hips'][Math.random() * 4 | 0], ox: R(-.25, .25), oy: R(-.25, .25), s: R(.3, .55), k: 'r' + (1 + (Math.random() * 3 | 0))}); if (st.length > 7) st.shift();
    for (let i = 0; i < 2; i++) { const a = R(0, 6.28), v = R(60, 160); fx({k: 'deb', x: z.x, y: z.y, h: R(20, 60), vx: Math.cos(a) * v, vy: Math.sin(a) * v * .6, vh: R(60, 200), rot: 0, vr: 0, sz: R(2, 5), col: '#a3121c', d: R(.3, .6)}); }
    if (!z.lost) z.lost = {}; const big = dmg > z.max * .3 && z.hp > 0 && z.type !== 'boss';
    if (big && Math.random() < .5) dismember(z, false);
  } else { for (let i = 0; i < 2; i++) { const a = R(0, 6.28), v = R(60, 140); fx({k: 'deb', x: z.x, y: z.y, h: R(20, 60), vx: Math.cos(a) * v, vy: Math.sin(a) * v * .6, vh: R(60, 180), rot: 0, vr: 0, sz: R(2, 4), col: '#6fa33a', d: R(.25, .5)}); } }
}
function dismember(z, kill) {
  if (!LFFZ.ready()) return; if (!z.lost) z.lost = {}; const sc = LFFZ.scaleOf(z.type);
  const opts = ['armR', 'armL', 'legR', 'legL'].filter(l => !z.lost[l]); if (!opts.length) return; const pick = [opts[Math.random() * opts.length | 0]]; if (kill && opts.length > 1 && Math.random() < .5) pick.push(opts[Math.random() * opts.length | 0]);
  for (const l of pick) {
    if (z.lost[l]) continue; z.lost[l] = 1; if (l.startsWith('leg') && !kill) z.spd *= .7;
    const parts = l.startsWith('arm') ? ['armU', 'armF'] : ['legU', 'legL'];
    for (const p of parts) { const im = LFFZ.pieceImg(z.type, p, 'f'); if (!im) continue; const a = R(0, 6.28), v = R(80, 240); gibs.push({img: im, w: im.width * sc, hh: im.height * sc, x: z.x, y: z.y, h: R(30, 70), vx: Math.cos(a) * v, vy: Math.sin(a) * v * .6, vh: R(180, 380), r: R(0, 6.28), vr: R(-9, 9), t: 0}); }
    for (let i = 0; i < 6; i++) fx({k: 'deb', x: z.x, y: z.y, h: R(30, 70), vx: R(-120, 120), vy: R(-80, 80), vh: R(100, 260), rot: 0, vr: 0, sz: R(2, 5), col: '#a3121c', d: R(.4, .8)});
  }
  if (kill) for (let i = 0; i < 3; i++) { const im = X2[['g_meat1', 'g_meat2', 'g_bone', 'g_eye', 'g_hand'][Math.random() * 5 | 0]]; const a = R(0, 6.28), v = R(70, 220); gibs.push({img: im, w: 20 + R(0, 10), hh: 20 + R(0, 10), x: z.x, y: z.y, h: R(20, 60), vx: Math.cos(a) * v, vy: Math.sin(a) * v * .6, vh: R(160, 340), r: R(0, 6.28), vr: R(-10, 10), t: 0}); }
  while (gibs.length > 45) gibs.shift();
}
function updGibs(dt) {
  for (let i = gibs.length - 1; i >= 0; i--) { const g = gibs[i]; g.t += dt; if (g.t > 13) { gibs.splice(i, 1); continue; } if (g.landed) continue;
    g.vh -= 900 * dt; g.h += g.vh * dt; g.x += g.vx * dt; g.y += g.vy * dt; g.r += g.vr * dt;
    if (g.h <= 0) { g.h = 0; if (g.vh < -140) { g.vh = -g.vh * .3; g.vx *= .5; g.vy *= .5; g.vr *= .4; } else { g.landed = true; g.hh && addDecal(g.img, g.x, g.y - g.hh * .25, g.w, 1, g.r); gibs.splice(i, 1); } if (GORE()) addDecal(Math.random() < .5 ? X2.d_splat1 : X2.d_splat2, g.x, g.y, R(30, 55), .85); } }
}

// ---- God blessings: a rare run-defining pick every 10 levels
const BLESS = [
  {nm: 'Blessing of the Titan', ds: '+60% max health, spells 15% bigger', ic: 'i_perk_health', c: '#7dff9b', ap: () => { P.max *= 1.6; P.hp = P.max; AR.size *= 1.15; }},
  {nm: 'Blessing of the Archmage', ds: '+30% spell damage, -15% cooldowns', ic: 'i_perk_damage', c: '#ff6a6a', ap: () => { P.dmgM *= 1.3; AR.cd *= .85; }},
  {nm: 'Blessing of the Wind', ds: '+25% move speed, pickups fly to you from far away', ic: 'i_perk_speed', c: '#59b8ff', ap: () => { P.spd *= 1.25; P.mag *= 1.8; }},
  {nm: 'Blessing of Twins', ds: '+1 projectile or strike on every spell', ic: 'i_orbit_spears', c: '#9fe8ff', ap: () => { AR.num += 1; }},
  {nm: 'Blessing of Blood', ds: 'Heal 2 health every 6 kills', ic: 'i_medkit', c: '#ff7a9a', ap: () => { G.bloodHeal = true; }},
  {nm: 'Blessing of the Glass Cannon', ds: '+80% spell damage, but half max health', ic: 'i_skull', c: '#ffb04a', ap: () => { P.dmgM *= 1.8; P.max *= .5; P.hp = Math.min(P.hp, P.max); }},
  {nm: 'Blessing of Fortune', ds: 'Chests appear much more often, +25% XP', ic: 'i_gold_coin', c: '#ffd24a', ap: () => { G.fortune = true; G.xpBoost = 1.25; }},
];
function openBlessing() {
  G.state = 'level'; G.sel = 0; sfx('level', 1); $('lvTitle').textContent = 'GOD BLESSING'; $('lvSub').textContent = 'A rare gift. Pick one.';
  fx({k: 'sprk', x: P.x, y: P.y - 40, d: .9, img: 'level_up_burst', s: 520, rot: 0});
  const pool = BLESS.slice(), pick = []; while (pick.length < 3 && pool.length) pick.push(pool.splice(Math.random() * pool.length | 0, 1)[0]);
  buildCards(pick.map(a => ({t: 'art', nm: a.nm, ds: a.ds, ic: a.ic, c: a.c, ap: a.ap, lv: 5, tag: 'BLESSING'}))); show('levelup', true);
}
const _pickCard = pickCard; pickCard = function(i) { _pickCard(i); if (G.bless && G.state === 'play') { G.bless = false; openBlessing(); } };
const _levelUp = levelUp; levelUp = function() { if (G.level % 10 === 0) G.bless = true; _levelUp(); };

// ---- dash (short sprint) and magic swap
function doDash() {
  if (G.state !== 'play' || (P.dashCd || 0) > 0 || P.dashT > 0) return;
  let [x, y] = moveVec(); if (!x && !y) { x = P.flip; y = 0; } const d = Math.hypot(x, y) || 1;
  P.dashX = x / d; P.dashY = y / d; P.dashT = .2; P.dashCd = 2.5; if (Math.abs(x) > .15) P.flip = x < 0 ? -1 : 1;
  sfx('zap', .4); sparks(P.x, P.y - 20, 10, 'rgba(120,255,200,1)', 220); dashBtn();
}
const MAGICS = {goo: 'Goo'};
if (!save.magicOwn) save.magicOwn = ['goo']; if (!save.magic) save.magic = 'goo';
function swapMagic() {
  const own = save.magicOwn; if (own.length < 2) { toast('More magic unlocks later'); return; }
  save.magic = own[(own.indexOf(save.magic) + 1) % own.length]; persist(); magicBtn(); toast('Magic: ' + MAGICS[save.magic]);
}
function magicBtn() { $('btnMagicLbl').textContent = MAGICS[save.magic] || 'Goo'; }
function dashBtn() { const b = $('btnDash'); b.classList.toggle('off', (P.dashCd || 0) > 0); }
setInterval(dashBtn, 150);
$('btnDash').addEventListener('pointerdown', e => { e.stopPropagation(); doDash(); });
$('btnMagic').addEventListener('pointerdown', e => { e.stopPropagation(); swapMagic(); });
magicBtn();
