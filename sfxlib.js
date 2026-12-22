// sfxlib.js - free CC0 sound samples (Kenney.nl: Impact Sounds, RPG Audio, Interface Sounds) + SOUND TESTER.
// Every game sound "kind" belongs to a category. Each category can use: the old synth sound, a sample family, or be off.
// Choices are saved in localStorage. The tester lives in the developer menu (code 1313) and can stay open while you play.
(() => {
  const CATS = [
    {id: 'slash', nm: 'Knife slash / stab', kinds: ['slash'], def: 'rpg:knife_slice', vol: .8},
    {id: 'hit', nm: 'Zombie hit', kinds: ['hit', 'ping'], def: 'imp:impact_soft_medium', vol: .7},
    {id: 'kill', nm: 'Zombie dies', kinds: ['kill'], def: 'imp:impact_punch_medium', vol: .8},
    {id: 'gore', nm: 'Blood splat / gib', kinds: ['splat', 'gib'], def: 'imp:impact_soft_heavy', vol: .8},
    {id: 'gold', nm: 'Gold pickup', kinds: ['gold'], def: 'rpg:handle_coins', vol: .7},
    {id: 'pick', nm: 'XP / health pickup', kinds: ['pickup'], def: 'ui:pluck', vol: .6},
    {id: 'level', nm: 'Level up / chest / gem', kinds: ['level'], def: 'ui:confirmation', vol: .8},
    {id: 'hurt', nm: 'Player hurt', kinds: ['hurt'], def: 'imp:impact_punch_heavy', vol: .8},
    {id: 'boom', nm: 'Explosion / bomb', kinds: ['boom'], def: 'imp:impact_mining', vol: 1},
    {id: 'ui', nm: 'Buttons / small beeps', kinds: ['beep', 'bloop'], def: 'ui:click', vol: .7},
  ];
  const K2C = {}; CATS.forEach(c => c.kinds.forEach(k => K2C[k] = c));
  let FAM = {}, sel = {}, bufs = {}, loading = {}, ready = false, voices = 0;
  try { sel = JSON.parse(localStorage.getItem('lff_snd') || '{}'); } catch (e) { sel = {}; }
  const save_ = () => { try { localStorage.setItem('lff_snd', JSON.stringify(sel)); } catch (e) { } };
  const choice = c => sel[c.id] || c.def;
  fetch('snd/manifest.json').then(r => r.json()).then(m => { FAM = m; ready = true; if (actx) preload(); buildPanel(); }).catch(() => { });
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
  sfx = function (kind, vol = 1) {
    const c = K2C[kind];
    if (c) { const ch = choice(c); if (ch === 'off') return; if (ch !== 'synth' && FAM[ch]) { if (actx) { const now = actx.currentTime; window.__sl = window.__sl || {}; if (window.__sl[kind] && now - window.__sl[kind] < .035) return; window.__sl[kind] = now; } if (play(ch, c.vol * Math.min(1, vol + .15))) return; } }
    _sfx(kind, vol);
  };
  // ---- tester panel (non-blocking, stays open while playing)
  function famName(f) { return f.split(':')[1].replace(/^impact_/, '').replace(/_/g, ' '); }
  function buildPanel() {
    if (document.getElementById('sndT')) return;
    const st = document.createElement('style'); st.textContent = '#sndT{position:fixed;right:6px;top:44px;width:min(330px,56vw);max-height:80vh;overflow:auto;z-index:60;background:rgba(5,8,16,.9);border:1px solid #8fb6ff;border-radius:12px;padding:8px;color:#fff;font:700 11px system-ui;display:none}#sndT.on{display:block}#sndT .r{display:flex;flex-wrap:wrap;gap:4px;align-items:center;margin:4px 0}#sndT .r b{flex:0 0 100%}#sndT select{flex:1;min-width:0;background:#101830;color:#fff;border:1px solid #456;border-radius:6px;padding:5px;font-size:11px}#sndT button{background:#2a3f7a;color:#fff;border:1px solid #6a8cff;border-radius:6px;padding:6px 9px;font-weight:900}#sndT .h{display:flex;justify-content:space-between;align-items:center;color:#8fb6ff;letter-spacing:.1em;font-weight:900}';
    document.head.appendChild(st);
    const d = document.createElement('div'); d.id = 'sndT';
    const groups = {imp: 'IMPACTS', rpg: 'RPG / KNIVES / COINS', ui: 'MENU / PINGS'};
    let opts = '<option value="synth">Old synth sound</option><option value="off">Off (silent)</option>';
    for (const g in groups) { opts += '<optgroup label="' + groups[g] + '">'; for (const f in FAM) if (f.startsWith(g + ':')) opts += '<option value="' + f + '">' + famName(f) + ' (' + FAM[f].length + ')</option>'; opts += '</optgroup>'; }
    d.innerHTML = '<div class="h"><span>SOUND TESTER</span><span><button id="sndRs">RESET</button> <button id="sndX">X</button></span></div>' + CATS.map(c => '<div class="r"><b>' + c.nm + '</b><select data-c="' + c.id + '">' + opts + '</select><button data-p="' + c.id + '">PLAY</button></div>').join('') + '<div style="opacity:.6;margin-top:4px">Pick a sound for each type, tap PLAY to hear it, and keep playing. Choices are saved. Sounds: Kenney.nl (CC0).</div>';
    document.body.appendChild(d);
    const setSel = () => d.querySelectorAll('select').forEach(s => { const c = CATS.find(x => x.id === s.dataset.c); s.value = choice(c); });
    setSel();
    d.querySelectorAll('select').forEach(s => s.onchange = () => { sel[s.dataset.c] = s.value; save_(); if (FAM[s.value]) loadFam(s.value); setTimeout(() => testCat(s.dataset.c), 250); });
    d.querySelectorAll('[data-p]').forEach(b => b.onclick = () => testCat(b.dataset.p));
    document.getElementById('sndX').onclick = () => d.classList.remove('on');
    document.getElementById('sndRs').onclick = () => { sel = {}; save_(); setSel(); preload(); };
    // button inside developer menu
    const box = document.getElementById('devBox');
    if (box && !document.getElementById('dvSnd')) { const h = document.createElement('div'); h.className = 'dvs'; h.textContent = 'SOUNDS'; const g = document.createElement('div'); g.className = 'dvg'; g.innerHTML = '<button id="dvSnd">Open SOUND TESTER</button>'; const ref = [...box.querySelectorAll('.dvs')].find(x => /ZOMBIES/.test(x.textContent)); box.insertBefore(h, ref || null); box.insertBefore(g, ref || null); g.firstChild.onclick = () => { initAudio(); d.classList.add('on'); show('dev', false); }; }
  }
  function testCat(id) { const c = CATS.find(x => x.id === id); initAudio(); const k = c.kinds[0]; window.__sl = {}; sfx(k, 1); }
  window.__sfxlib = {CATS, choice, play, get FAM() { return FAM; }, get bufs() { return bufs; }};
})();
