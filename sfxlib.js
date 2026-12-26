// sfxlib.js - free CC0 sound samples (Kenney.nl: Impact Sounds, RPG Audio, Interface Sounds) + SOUND TESTER.
// Every game sound "kind" belongs to a category. Each category can use: the old synth sound, a sample family, or be off.
// Choices are saved in localStorage. The tester lives in the developer menu (code 1313) and can stay open while you play.
(() => {
  const CATS = [
    {id: 'slash', nm: 'Knife stab', kinds: ['slash'], def: 'rpg:knife_slice', vol: .8, g: 'Knives'},
    {id: 'sweep', nm: 'Knife sweep (big swing)', kinds: ['sweep'], def: 'rpg:draw_knife', vol: .8, g: 'Knives'},
    {id: 'hit', nm: 'Zombie hit', g: 'Zombies', kinds: ['hit', 'ping'], def: 'imp:impact_soft_medium', vol: .7},
    {id: 'kill', nm: 'Zombie dies', g: 'Zombies', kinds: ['kill'], def: 'imp:impact_punch_medium', vol: .8},
    {id: 'gore', nm: 'Blood splat / gib', g: 'Zombies', kinds: ['splat', 'gib'], def: 'imp:impact_soft_heavy', vol: .8},
    {id: 'gold', nm: 'Gold pickup', g: 'Player', kinds: ['gold'], def: 'rpg:handle_coins', vol: .7},
    {id: 'pick', nm: 'XP / health pickup', g: 'Player', kinds: ['pickup'], def: 'ui:pluck', vol: .6},
    {id: 'level', nm: 'Level up / chest / gem', g: 'Player', kinds: ['level'], def: 'ui:confirmation', vol: .8},
    {id: 'hurt', nm: 'Player hurt', g: 'Player', kinds: ['hurt'], def: 'imp:impact_punch_heavy', vol: .8},
    {id: 'boom', nm: 'Explosion / bomb', g: 'Blasts', kinds: ['boom'], def: 'imp:impact_mining', vol: 1},
    {id: 'ui', nm: 'Beeps (bomb throw, mines, buttons)', g: 'Blasts', kinds: ['beep', 'bloop'], def: 'ui:click', vol: .7},
  ];
  const K2C = {}; CATS.forEach(c => c.kinds.forEach(k => K2C[k] = c));
  let FAM = {}, sel = {}, bufs = {}, loading = {}, ready = false, voices = 0;
  try { sel = JSON.parse(localStorage.getItem('lff_snd') || '{}'); } catch (e) { sel = {}; }
  const save_ = () => { try { localStorage.setItem('lff_snd', JSON.stringify(sel)); } catch (e) { } };
  const choice = c => sel[c.id] || c.def;
  fetch('snd/manifest.json').then(r => r.json()).then(m => { FAM = m; ready = true; if (actx) preload(); render(); }).catch(() => { });
  function load(file) {
    if (bufs[file] || loading[file] || !actx) return; loading[file] = 1;
    fetch('snd/' + file).then(r => r.arrayBuffer()).then(ab => actx.decodeAudioData(ab, b => { bufs[file] = b; }, () => { })).catch(() => { });
  }
  function loadFam(f) { if (FAM[f]) FAM[f].forEach(load); }
  function preload() { CATS.forEach(c => { const ch = choice(c); if (FAM[ch]) loadFam(ch); }); }
  const _init = initAudio; initAudio = function () { const had = !!actx; _init(); if (!had && actx && ready) preload(); };
  let outG = null;
  function play(fam, vol, rate) {
    const list = FAM[fam]; if (!list || !actx) return false;
    const f = list[Math.floor(Math.random() * list.length)], b = bufs[f]; if (!b) { loadFam(fam); return false; }
    if (voices > 14) return true; voices++;
    if (!outG) { outG = actx.createGain(); outG.connect(actx.destination); }
    outG.gain.value = save.set.sfx === 'off' ? 0 : (save.set.sv == null ? 1 : save.set.sv);
    const s = actx.createBufferSource(); s.buffer = b; s.playbackRate.value = (rate || 1) * (.94 + Math.random() * .12);
    const g = actx.createGain(); g.gain.value = vol; s.connect(g); g.connect(outG); s.onended = () => { voices--; }; s.start(); return true;
  }
  const _sfx = sfx;
  const SLOTS = {}; CATS.forEach(c => SLOTS[c.id] = c);
  const spSlot = (k, w) => SLOTS['sp.' + k + '.' + w] || (SLOTS['sp.' + k + '.' + w] = {id: 'sp.' + k + '.' + w, def: 'synth', vol: .75, sp: k, w});
  const thr = (kind) => { if (!actx) return false; const now = actx.currentTime; window.__sl = window.__sl || {}; if (window.__sl[kind] && now - window.__sl[kind] < .07) return true; window.__sl[kind] = now; return false; };
  function tryPlay(slot, kind, vol) { const ch = choice(slot); if (ch === 'off') return 'stop'; if (ch !== 'synth' && FAM[ch]) { if (thr(kind)) return 'stop'; return play(ch, slot.vol * Math.min(1, vol + .15)) ? 'stop' : 'go'; } return 'go'; }
  sfx = function (kind, vol = 1) {
    if (kind === 'hit' && window.__hk) { if (tryPlay(spSlot(window.__hk, 'hit'), 'sphit', vol) === 'stop') return; }
    if (kind === 'boom' && window.__bk) { if (tryPlay(spSlot(window.__bk, 'boom'), 'spboom', vol) === 'stop') return; }
    const c = K2C[kind];
    if (c) { if (tryPlay(c, kind, vol) === 'stop') return; }
    _sfx(kind === 'sweep' ? 'slash' : kind, vol);
  };
  // ---- per-spell sounds: hooks into the spell engine
  const _rp = runPart;
  runPart = function (k, i, p, L, mm, A, dt) { const key = k + i, b = abT[key]; window.CURK = k; _rp(k, i, p, L, mm, A, dt); window.CURK = null; const a = abT[key]; if (b != null && a != null && a > b + 1e-4) tryPlay(spSlot(k, 'cast'), 'spcast' + k, .9); };
  const _hz = hitZ;
  hitZ = function (z, dmg, st, kx, ky, quiet) { window.__hk = window.CURK || null; _hz(z, dmg, st, kx, ky, quiet); window.__hk = null; };
  const _bm = boom;
  boom = function (x, y, r, dmg, o) { _bm(x, y, r, dmg, o); if (window.CURK && typeof boomQ !== 'undefined' && boomQ.length) boomQ[boomQ.length - 1].sp = window.CURK; };
  const _br = boomRun;
  boomRun = function (e) { window.__bk = e.sp || null; _br(e); window.__bk = null; };

  // ---- music slots: menu / in-game / battle (battle blank = keep playing the background)
  const MK = 'lff_mus'; let MSEL = {}; try { MSEL = JSON.parse(localStorage.getItem(MK) || '{}') || {}; } catch (e) {}
  if (!localStorage.getItem(MK)) MSEL = {menu: 'm_gathering-storm', play: 'm_desert-battle-tension', battle: 'm_arena-fight-theme-one'};
  const mSave = () => { try { localStorage.setItem(MK, JSON.stringify(MSEL)); } catch (e) {} };
  const FILEM = ["m_gathering-storm", "m_glowing-wetlands", "m_quiet-strain-dread", "m_black-glass-city-night", "m_dusk-caravan", "m_urgent-marimba-beat", "m_desert-battle-tension", "m_naval-duel-drums", "m_heavy-storm-cello", "m_red-canyon-dusk", "m_arena-fight-theme-one", "m_fortress-fight-theme", "m_castle-duel-battle", "m_arena-boss-battle", "m_arena-duel-theme", "m_arena-fight-theme-two", "m_arena-fight-theme-three", "m_arena-fight-theme-four", "m_arena-fight-theme-five", "m_arena-finale-march", "m_arena-map-theme-one", "m_arena-map-theme-two", "m_arena-map-theme-three", "m_arena-map-theme-four", "m_arena-training-theme", "m_arena-title-theme", "m_orbital-shipyard-horn", "m_orbital-workshop-bells", "m_wind-canyon", "m_desert-sunset", "m_salt-flats-groove", "m_mirror-marsh-dusk", "m_wide-desert-title", "m_canopy-trail", "m_forge-workshop-rhythm", "m_castle-title-theme"];
  const SONGL = [...FILEM, 'dusk', 'ember', 'frontier', 'hollow', 'sunrise', 'battle', 'crypt', 'mystic', 'arcane', 'tavern'];
  const SONGN = {'m_gathering-storm': 'New: Gathering Storm', 'm_glowing-wetlands': 'New: Glowing Wetlands', 'm_quiet-strain-dread': 'New: Quiet Dread', 'm_black-glass-city-night': 'New: Glass City Night', 'm_dusk-caravan': 'New: Dusk Caravan', 'm_urgent-marimba-beat': 'New: Urgent Marimba', 'm_desert-battle-tension': 'New: Desert Tension', 'm_naval-duel-drums': 'New: War Drums', 'm_heavy-storm-cello': 'New: Heavy Storm Cello', 'm_red-canyon-dusk': 'New: Red Canyon', 'm_arena-fight-theme-one': 'New: Arena Fight', 'm_fortress-fight-theme': 'New: Fortress Fight', 'm_castle-duel-battle': 'New: Castle Duel', 'm_arena-boss-battle': 'New: Boss Battle', 'm_arena-duel-theme': 'New: Arena Duel', 'm_arena-fight-theme-two': 'New: Arena Fight 2', 'm_arena-fight-theme-three': 'New: Arena Fight 3', 'm_arena-fight-theme-four': 'New: Arena Fight 4', 'm_arena-fight-theme-five': 'New: Arena Fight 5', 'm_arena-finale-march': 'New: Finale March', 'm_arena-map-theme-one': 'New: Map Theme 1', 'm_arena-map-theme-two': 'New: Map Theme 2', 'm_arena-map-theme-three': 'New: Map Theme 3', 'm_arena-map-theme-four': 'New: Map Theme 4', 'm_arena-training-theme': 'New: Training', 'm_arena-title-theme': 'New: Title Theme', 'm_orbital-shipyard-horn': 'New: Shipyard Horn', 'm_orbital-workshop-bells': 'New: Workshop Bells', 'm_wind-canyon': 'New: Wind Canyon', 'm_desert-sunset': 'New: Desert Sunset', 'm_salt-flats-groove': 'New: Salt Flats Groove', 'm_mirror-marsh-dusk': 'New: Mirror Marsh', 'm_wide-desert-title': 'New: Wide Desert', 'm_canopy-trail': 'New: Canopy Trail', 'm_forge-workshop-rhythm': 'New: Forge Rhythm', 'm_castle-title-theme': 'New: Castle Title', dusk: '1 Dusk', ember: '2 Ember', frontier: '3 Frontier', hollow: '4 Hollow', sunrise: '5 Sunrise', battle: 'Old: Battle', crypt: 'Old: Crypt', mystic: 'Old: Mystic', arcane: 'Old: Arcane', tavern: 'Old: Tavern'};
  let inBattle = false, pvT = null, pvU = 0;
  const _mt = musicTick;
  musicTick = function (dt) {
    const base = save.set.track, st = G.state; let eff = MSEL.play || base;
    if (st === 'menu') eff = MSEL.menu || base;
    else if (MSEL.battle) { if (MUS.inten > .55) inBattle = true; else if (MUS.inten < .35) inBattle = false; if (inBattle && st !== 'shop') eff = MSEL.battle; } else inBattle = false;
    if (pvT && performance.now() < pvU) eff = pvT; else pvT = null;
    if (eff.indexOf('m_') === 0) { MUS.inten += (MUS.tgt - MUS.inten) * Math.min(1, dt * .6); fileSong(eff, dt); return; }
    fileSong(null, dt);
    save.set.track = eff; try { _mt(dt); } finally { save.set.track = base; }
  };
  // real song files (free CC0 music from OpenAssets): one looping element, crossfaded
  const FP = []; // {n, el, v, want}
  let songWait = 0; addEventListener('pointerdown', () => { songWait = 0; }, {passive: true});
  function fileSong(want, dt) {
    const mv = (({off: 0, low: .3, on: .55})[save.set.music] ?? .55) * (save.set.mv == null ? 1 : save.set.mv) * .75;
    if (want && mv > 0 && performance.now() > songWait && !FP.some(p => p.n === want)) {
      const el = new Audio(('https://mikemurphy42.github.io/left-for-food/snd/music/' && !/^(m_gathering-storm|m_glowing-wetlands|m_quiet-strain-dread|m_black-glass-city-night|m_dusk-caravan|m_urgent-marimba-beat|m_desert-battle-tension|m_naval-duel-drums|m_heavy-storm-cello|m_red-canyon-dusk|m_arena-fight-theme-one|m_fortress-fight-theme|m_castle-duel-battle|m_arena-boss-battle)$/.test(want) ? 'https://mikemurphy42.github.io/left-for-food/snd/music/' : 'snd/music/') + want + '.mp3'); el.loop = true; el.volume = 0; el.preload = 'auto';
      const p = {n: want, el, v: 0, ok: false}; FP.push(p);
      const pr = el.play(); if (pr && pr.then) pr.then(() => { p.ok = true; }).catch(() => { const i = FP.indexOf(p); if (i >= 0) FP.splice(i, 1); try { el.removeAttribute('src'); el.load(); } catch (e) {} songWait = performance.now() + 2500; });   // could not start: wait before trying again (it used to reload the song every frame)
    }
    for (let i = FP.length - 1; i >= 0; i--) {
      const p = FP[i], tgt = (p.n === want) ? mv : 0;
      p.v += Math.max(-1, Math.min(1, tgt - p.v)) * Math.min(1, dt * 1.2) + (tgt > p.v ? .002 : -.002) * 0;
      if (Math.abs(tgt - p.v) < .004) p.v = tgt;
      const nv = Math.round(Math.max(0, Math.min(1, p.v)) * 100) / 100; if (nv !== p.set) { p.set = nv; try { p.el.volume = nv; } catch (e) {} }
      if (p.n !== want && p.v <= .01) { try { p.el.pause(); } catch (e) {} FP.splice(i, 1); }
    }
  }
  function mStep(key, d) { const L = key === 'battle' ? ['', ...SONGL] : ['', ...SONGL]; let i = L.indexOf(MSEL[key] || ''); i = (i + d + L.length) % L.length; MSEL[key] = L[i]; mSave(); const t = L[i] || (key === 'battle' ? '' : save.set.track); if (t) { pvT = t; pvU = performance.now() + 9000; initAudio(); if (typeof unlockAudio === 'function') unlockAudio(); } }
  const mName = (key) => MSEL[key] ? SONGN[MSEL[key]] : (key === 'battle' ? 'Off (keep background)' : 'Default song');
  // ---- AUDIO CUSTOMIZATION panel (opened from Settings): pick a section, then step through sounds with < > and hear each one at once
  const SECTIONS = ['Music', 'Player', 'Zombies', 'Knives', 'Blasts', 'Spells'];
  const SONGS = ['dusk', 'ember', 'frontier', 'hollow', 'sunrise'];
  const famName = f => f.split(':')[1].replace(/^impact_/, '').replace(/_/g, ' ');
  const optList = () => ['synth', 'off'].concat(Object.keys(FAM));
  const optLabel = o => o === 'synth' ? 'Original sound' : o === 'off' ? 'Silent' : famName(o) + ' (' + ({imp: 'impact', rpg: 'rpg', ui: 'menu'}[o.split(':')[0]]) + ')';
  function spellList() { const r = []; for (const k in ABIL) r.push([k, ABIL[k].nm + (ABIL[k].fus ? ' (fusion)' : '')]); return r.sort((a, b) => a[1].localeCompare(b[1])); }
  function hasBoom(k) { try { return /boom|meteor|"k":"mine"|k:'mine'/.test(JSON.stringify(ABIL[k].forms)); } catch (e) { return false; } }
  function preview(slot) {
    initAudio(); window.__sl = {}; const ch = choice(slot); if (ch === 'off') return;
    if (ch !== 'synth' && FAM[ch]) { loadFam(ch); setTimeout(() => play(ch, slot.vol), 60); return; }
    if (slot.sp) { if (slot.w === 'hit') _sfx('hit', 1); else if (slot.w === 'boom') _sfx('boom', .8); return; }
    _sfx(slot.kinds[0] === 'sweep' ? 'slash' : slot.kinds[0], 1);
  }
  function step(slot, d) { const l = optList(); let i = l.indexOf(choice(slot)); if (i < 0) i = 0; i = (i + d + l.length) % l.length; sel[slot.id] = l[i]; save_(); if (FAM[l[i]]) loadFam(l[i]); preview(slot); }
  let secNow = 'Music', spNow = null;
  function render() {
    const d = document.getElementById('audT'); if (!d) return; const body = d.querySelector('.ab'); let h = '';
    const row = (id, label, val) => '<div class="r"><b>' + label + '</b><button data-s="' + id + '" data-d="-1">&#9664;</button><span class="v">' + val + '</span><button data-s="' + id + '" data-d="1">&#9654;</button><button data-p="' + id + '" class="pl">PLAY</button></div>';
    if (secNow === 'Music') {
      const mrow = (key, label) => '<div class="r"><b>' + label + '</b><button data-mk="' + key + '" data-d="-1">&#9664;</button><span class="v">' + mName(key) + '</span><button data-mk="' + key + '" data-d="1">&#9654;</button></div>';
      h += '<div class="r"><b>Default song (used when a slot below says Default)</b><button data-song="-1">&#9664;</button><span class="v">' + (SONGN[save.set.track] || '1 Dusk') + '</span><button data-song="1">&#9654;</button></div>';
      h += mrow('menu', 'Main menu music') + mrow('play', 'In-game background music') + mrow('battle', 'Battle music (plays when it gets hectic)');
    } else if (secNow === 'Spells') {
      const sl = spellList(); if (!spNow) spNow = sl[0][0];
      h += '<select id="audSp">' + sl.map(x => '<option value="' + x[0] + '"' + (x[0] === spNow ? ' selected' : '') + '>' + x[1] + '</option>').join('') + '</select>';
      [['cast', 'Cast sound'], ['hit', 'Hit sound']].concat(hasBoom(spNow) ? [['boom', 'Explosion sound']] : []).forEach(([w, n]) => { const s = spSlot(spNow, w); h += row(s.id, n, optLabel(choice(s)).replace('Original sound', w === 'cast' ? 'Original (none)' : 'Original sound')); });
    } else CATS.filter(c => c.g === secNow).forEach(c => { h += row(c.id, c.nm, optLabel(choice(c))); });
    body.innerHTML = h;
    body.querySelectorAll('[data-s]').forEach(b => b.onclick = () => { const id = b.dataset.s, s = SLOTS[id] || (() => { const m = id.split('.'); return spSlot(m[1], m[2]); })(); step(s, +b.dataset.d); render(); });
    body.querySelectorAll('[data-p]').forEach(b => b.onclick = () => { const id = b.dataset.p; preview(SLOTS[id]); });
    body.querySelectorAll('[data-mk]').forEach(b => b.onclick = () => { mStep(b.dataset.mk, +b.dataset.d); render(); });
    body.querySelectorAll('[data-song]').forEach(b => b.onclick = () => { const i = SONGS.indexOf(save.set.track); save.set.track = SONGS[(i + (+b.dataset.song) + SONGS.length) % SONGS.length]; persist(); if (typeof updOpts === 'function') updOpts(); initAudio(); if (typeof unlockAudio === 'function') unlockAudio(); render(); });
    const sp = body.querySelector('#audSp'); if (sp) sp.onchange = () => { spNow = sp.value; render(); };
  }
  let wasMenu = false;
  function build() {
    if (document.getElementById('audT')) return;
    const st = document.createElement('style'); st.textContent = '#audT{position:fixed;inset:0;z-index:70;background:rgba(3,5,12,.94);display:none;flex-direction:column;align-items:center;padding:calc(8px + env(safe-area-inset-top)) 10px 10px;color:#fff;font:700 13px system-ui;overflow:auto}#audT.on{display:flex}#audT .in{width:min(620px,100%)}#audT .hd{display:flex;justify-content:space-between;align-items:center;margin-bottom:8px}#audT .hd b{letter-spacing:.12em;color:#f2cf6b}#audT button{background:#2a3f7a;color:#fff;border:1px solid #6a8cff;border-radius:8px;padding:9px 12px;font-weight:900;font-size:13px;touch-action:manipulation}#audT .tabs{display:flex;gap:5px;flex-wrap:wrap;margin-bottom:10px}#audT .tabs button{flex:1 1 auto;background:#141c3a;border-color:#334}#audT .tabs button.on{background:linear-gradient(#ffd966,#d09a1c);color:#2a1a00;border-color:#fff3c4}#audT .r{display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin:7px 0;background:rgba(255,255,255,.05);border-radius:10px;padding:8px}#audT .r b{flex:1 0 100%;font-size:12px;color:#cfe}#audT .v{flex:1;text-align:center;min-width:100px;font-size:14px}#audT .pl{background:#1d6b3a;border-color:#4adf7f}#audT select{width:100%;background:#101830;color:#fff;border:1px solid #456;border-radius:8px;padding:10px;font-size:14px;margin-bottom:4px}#audT .note{opacity:.6;font-size:11px;margin-top:8px}';
    document.head.appendChild(st);
    const d = document.createElement('div'); d.id = 'audT';
    d.innerHTML = '<div class="in"><div class="hd"><b>AUDIO CUSTOMIZATION</b><span><button id="audRs">RESET ALL</button> <button id="audX">DONE</button></span></div><div class="tabs">' + SECTIONS.map(s => '<button data-sec="' + s + '">' + s + '</button>').join('') + '</div><div class="ab"></div><div class="note">Tap the arrows to step through sounds: each one plays as you tap. Choices are saved on this device. Sound packs: Kenney.nl (CC0, free to use).</div></div>';
    document.body.appendChild(d);
    const tabs = () => d.querySelectorAll('[data-sec]').forEach(b => b.classList.toggle('on', b.dataset.sec === secNow));
    d.querySelectorAll('[data-sec]').forEach(b => b.onclick = () => { secNow = b.dataset.sec; tabs(); render(); });
    document.getElementById('audX').onclick = () => { d.classList.remove('on'); if (wasMenu) show('settings', true); };
    document.getElementById('audRs').onclick = () => { sel = {}; MSEL = {}; mSave(); save_(); preload(); render(); };
    tabs(); render();
    const grid = document.querySelector('#setBox .setgrid:last-of-type');
    if (grid && !document.getElementById('optAud')) { grid.insertAdjacentHTML('beforebegin', '<div class="setgrid"><button class="mini" id="optAud" style="grid-column:1/-1">AUDIO CUSTOMIZATION &#9654;</button></div>'); document.getElementById('optAud').onclick = () => { initAudio(); wasMenu = true; show('settings', false); secNow = secNow || 'Player'; d.classList.add('on'); render(); }; }
  }
  window.addEventListener('DOMContentLoaded', build); if (document.readyState !== 'loading') build();
  window.__sfxlib = {CATS, choice, play, SLOTS, get FAM() { return FAM; }, get bufs() { return bufs; }};
})();
