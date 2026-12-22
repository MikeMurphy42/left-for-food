'use strict';
// LEFT FOR FOOD - save backups (rolling, up to 100, export/import), tutorial, daily gift.
const BK_KEY = SAVE_KEY.replace('save', 'bk'), BK_MAX = 100;
const bkLoad = () => { try { return JSON.parse(localStorage.getItem(BK_KEY) || '[]') || []; } catch (e) { return []; } };
function bkAdd(label) {
  let l = bkLoad(); persist(); l.push({t: Date.now(), l: label, d: JSON.stringify(save)}); while (l.length > BK_MAX) l.shift();
  for (let i = 0; i < 30; i++) { try { localStorage.setItem(BK_KEY, JSON.stringify(l)); return true; } catch (e) { if (l.length < 2) return false; l.shift(); } }
  return false;
}
const _go = gameOver; gameOver = function () { _go.apply(this, arguments); setTimeout(() => bkAdd('After a run'), 2500); };
const encodeSave = () => 'LFF1:' + btoa(unescape(encodeURIComponent(JSON.stringify(save))));
function decodeSave(s) { s = (s || '').trim(); if (!s.startsWith('LFF1:')) throw 0; const o = JSON.parse(decodeURIComponent(escape(atob(s.slice(5))))); if (!o || typeof o !== 'object' || !('gold' in o)) throw 0; return o; }
function applySave(jsonStr, label) { bkAdd(label); try { localStorage.setItem(SAVE_KEY, jsonStr); } catch (e) { toast('Could not write save'); return; } location.reload(); }
const svEl = (t, c, h) => { const e = document.createElement(t); if (c) e.className = c; if (h != null) e.innerHTML = h; return e; };
const fmtDate = t => { const d = new Date(t); return d.toLocaleDateString(undefined, {month: 'short', day: 'numeric'}) + ' ' + d.toLocaleTimeString(undefined, {hour: 'numeric', minute: '2-digit'}); };
let svArm = -1;
function svRender() {
  const box = $('svList'); box.innerHTML = ''; const l = bkLoad().slice().reverse();
  $('svCount').textContent = l.length + ' / ' + BK_MAX + ' backups on this device';
  if (!l.length) box.appendChild(svEl('div', 'sv-none', 'No backups yet. One is made after every run, or tap BACKUP NOW.'));
  l.forEach((b, i) => { let s = {}; try { s = JSON.parse(b.d); } catch (e) {} const r = svEl('div', 'sv-row', '<div><b>' + fmtDate(b.t) + '</b><small>' + b.l + ' · ' + (s.gold || 0) + ' gold · ' + (s.gems || 0) + ' gems · best ' + fmt(s.best || 0) + '</small></div>');
    const btn = svEl('button', '', svArm === i ? 'TAP AGAIN' : 'RESTORE'); btn.onclick = () => { if (svArm !== i) { svArm = i; svRender(); return; } applySave(b.d, 'Before restore'); }; r.appendChild(btn); box.appendChild(r); });
}
function svOpen() { svArm = -1; $('svTxt').value = ''; $('svMsg').textContent = ''; svRender(); show('sv', true); }
$('optSaves').onclick = svOpen; $('svBack').onclick = () => show('sv', false);
$('svNow').onclick = () => { $('svMsg').textContent = bkAdd('Manual backup') ? 'Backup saved.' : 'Not enough space on this device.'; svRender(); };
$('svExp').onclick = () => { const c = encodeSave(); $('svTxt').value = c; $('svTxt').select(); let ok = false; try { navigator.clipboard.writeText(c); ok = true; } catch (e) {} try { ok = document.execCommand('copy') || ok; } catch (e) {} $('svMsg').textContent = ok ? 'Code copied. Paste it somewhere safe (notes, email).' : 'Select the code above and copy it.'; };
$('svImp').onclick = () => { try { const o = decodeSave($('svTxt').value); if (svImp.armed) applySave(JSON.stringify(o), 'Before import'); else { svImp.armed = 1; $('svImp').textContent = 'TAP AGAIN TO REPLACE SAVE'; $('svMsg').textContent = 'This replaces your current save (a backup is made first).'; } } catch (e) { $('svMsg').textContent = 'That code does not look right. Paste the whole code.'; } };
const svImp = {armed: 0};
$('svTxt').addEventListener('keydown', e => e.stopPropagation()); $('svTxt').addEventListener('input', () => { svImp.armed = 0; $('svImp').textContent = 'IMPORT CODE'; });

// ------------------------------------------------------------------ tutorial
const TUT = [
  ['i_perk_speed', 'MOVE', 'Touch: hold your left thumb anywhere and drag. PC: WASD or arrow keys. Gamepad: left stick.'],
  ['i_pistol', 'YOU SHOOT BY YOURSELF', 'Your gun auto-aims at the nearest zombie. Just keep moving and stay alive. Shots wreck buildings too.'],
  ['i_pipe_bomb', 'THE BUTTONS', 'GUN swaps guns. AMMO swaps bullet types for that gun. BOMB throws a pipe bomb. (PC: Q, E and Space.)'],
  ['i_xp_gem', 'LEVEL UP', 'Zombies drop green XP gems. Every level you pick 1 of 3 cards: spells, guns and perks.'],
  ['i_lightning', 'EVOLVE AND FUSE', 'A spell at level 3 can EVOLVE once you unlock its paths in the shop. Two level 3 spells can FUSE into a brand new one.'],
  ['i_gem', 'THE SHOP', 'Gold and rare gems carry over. Spend gold on guns, bullets, magic and perks. Spend gems on mystery crates. Nothing costs real money.'],
  ['i_medkit', 'SURVIVE THE NIGHT', 'Hordes get bigger as time passes. Grab medkits, blow up buildings, and see how long you last. Good luck!'],
];
let tutI = 0, tutDone = null;
function tutShow() { const t = TUT[tutI]; $('tutImg').src = 'art/' + t[0] + '.webp'; $('tutTitle').textContent = t[1]; $('tutTxt').textContent = t[2]; $('tutDots').innerHTML = TUT.map((_, i) => '<i class="' + (i === tutI ? 'on' : '') + '"></i>').join(''); $('tutBack').style.visibility = tutI ? 'visible' : 'hidden'; $('tutNext').textContent = tutI === TUT.length - 1 ? 'DONE' : 'NEXT'; }
function tutorial(done) { tutI = 0; tutDone = done; tutShow(); show('tut', true); }
function tutEnd() { show('tut', false); save.tut = 1; persist(); const d = tutDone; tutDone = null; if (d) d(); }
$('tutNext').onclick = () => { if (tutI >= TUT.length - 1) tutEnd(); else { tutI++; tutShow(); } };
$('tutBack').onclick = () => { if (tutI > 0) { tutI--; tutShow(); } };
$('tutSkip').onclick = tutEnd;
$('optTut').onclick = () => tutorial(null);
const _play = $('play').onclick; $('play').onclick = () => { if (!save.tut) tutorial(() => _play()); else _play(); };

// ------------------------------------------------------------------ daily gift
const todayStr = () => { const d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); };
const yestStr = () => { const d = new Date(Date.now() - 864e5); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); };
function dailyUpd() { const ok = G.state === 'menu' && (!save.daily || save.daily.d !== todayStr()); $('daily').style.display = ok ? 'block' : 'none'; if (ok) { const s = save.daily && save.daily.d === yestStr() ? save.daily.s : 0; $('daily').innerHTML = 'DAILY GIFT <small>+' + (100 + 25 * Math.min(s, 6)) + ' gold</small>'; } }
$('daily').onclick = () => { const s = save.daily && save.daily.d === yestStr() ? save.daily.s : 0, g = 100 + 25 * Math.min(s, 6); save.gold += g; save.daily = {d: todayStr(), s: s + 1}; persist(); $('mGold').textContent = save.gold; toast('Daily gift: +' + g + ' gold (day ' + (s + 1) + ')'); sfx('gold', .8); dailyUpd(); };
setInterval(dailyUpd, 1000);
window.__extras = {bkAdd, bkLoad, encodeSave, decodeSave, tutorial};

// ------------------------------------------------------------------ profiles + difficulty
const profSave = () => { try { localStorage.setItem('lff2d_profiles', JSON.stringify(PROF)); } catch (e) {} };
const keyOf = id => id === 'p1' ? 'lff2d_save_v1' : 'lff2d_save_v1_' + id;
const profInfo = id => { try { const s = JSON.parse(localStorage.getItem(keyOf(id)) || 'null') || {}; return (s.gold || 0) + ' gold · ' + (s.gems || 0) + ' gems · best ' + fmt(s.best || 0) + ' · ' + ((DIFFS[s.diff] || DIFFS.normal).nm); } catch (e) { return ''; } };
let profSel = null, profArm = null;
function profRender() {
  const box = $('profList'); box.innerHTML = ''; if (!profSel) profSel = PROF.cur;
  PROF.list.forEach(p => { const r = svEl('div', 'sv-row' + (p.id === profSel ? ' sel' : ''), '<div><b>' + p.name.replace(/</g, '&lt;') + (p.id === PROF.cur ? '  (playing)' : '') + '</b><small>' + profInfo(p.id) + '</small></div>');
    r.firstChild.onclick = () => { profSel = p.id; $('profIn').value = p.name; profRender(); };
    const bx = svEl('div', 'pbtns'); const go = svEl('button', '', p.id === PROF.cur ? 'CLOSE' : 'PLAY AS'); go.onclick = () => { if (p.id === PROF.cur) { show('prof', false); return; } PROF.cur = p.id; profSave(); try { sessionStorage.setItem('lffProf', '1'); } catch (e) {} location.reload(); }; bx.appendChild(go);
    if (p.id !== PROF.cur) { const del = svEl('button', 'red', profArm === p.id ? 'TAP AGAIN' : 'DELETE'); del.onclick = () => { if (profArm !== p.id) { profArm = p.id; profRender(); return; } PROF.list = PROF.list.filter(x => x.id !== p.id); try { localStorage.removeItem(keyOf(p.id)); localStorage.removeItem(keyOf(p.id).replace('save', 'bk')); } catch (e) {} profSave(); profArm = null; profSel = PROF.cur; profRender(); }; bx.appendChild(del); }
    r.appendChild(bx); box.appendChild(r); });
  $('profIn').placeholder = 'Name (up to 12 letters)';
}
function profOpen() { profSel = PROF.cur; profArm = null; $('profIn').value = (PROF.list.find(p => p.id === PROF.cur) || {}).name || ''; profRender(); show('prof', true); }
const profName = () => $('profIn').value.replace(/[<>]/g, '').trim().slice(0, 12);
$('profAdd').onclick = () => { const n = profName(); if (!n) { toast('Type a name first'); return; } if (PROF.list.length >= 8) { toast('Up to 8 profiles'); return; } const id = 'p' + Date.now().toString(36); PROF.list.push({id, name: n}); profSel = id; profSave(); $('profIn').value = ''; profRender(); toast('Added ' + n + '. Tap PLAY AS to switch.'); };
$('profRen').onclick = () => { const n = profName(); if (!n) { toast('Type a name first'); return; } const p = PROF.list.find(x => x.id === profSel); if (p) { p.name = n; profSave(); profRender(); updChips(); } };
$('profClose').onclick = () => show('prof', false);
$('profIn').addEventListener('keydown', e => e.stopPropagation());
function updChips() { const p = PROF.list.find(x => x.id === PROF.cur) || PROF.list[0]; $('chipProf').innerHTML = 'Who: <b>' + p.name.replace(/</g, '&lt;') + '</b>'; $('chipDiff').innerHTML = 'Mode: <b>' + DF().nm + '</b>'; }
$('chipProf').onclick = profOpen;
$('chipDiff').onclick = () => { const ks = Object.keys(DIFFS); save.diff = ks[(ks.indexOf(save.diff || 'normal') + 1) % ks.length]; persist(); updChips(); toast(DF().nm + ': ' + DF().ds); };
updChips();
if (PROF.list.length > 1) { let seen = 0; try { seen = sessionStorage.getItem('lffProf'); } catch (e) {} if (!seen) { const w = setInterval(() => { if (G.state === 'menu') { clearInterval(w); profOpen(); try { sessionStorage.setItem('lffProf', '1'); } catch (e) {} } }, 200); } }

// ------------------------------------------------------------ the story of Gary: chapters unlock as you survive, kill, merge and evolve
const perkUp = k => { if ((save.PK[k] || 0) < PERKS[k].max) save.PK[k] = (save.PK[k] || 0) + 1; };
const STORY = [
  {id: 'c1', t: 'Chapter 1: Left Behind', d: 'The buses are gone. Gary is yours now. Reward: 200 gold.', h: 'Survive 2 minutes', ok: S => save.best >= 120, give: () => { save.gold += 200; }},
  {id: 'c2', t: 'Chapter 2: The Goo', d: 'Green light seeps through your veins. You feel strong. Reward: +1 Vitality.', h: 'Survive 4 minutes', ok: S => save.best >= 240, give: () => perkUp('hp')},
  {id: 'c3', t: 'Chapter 3: Night One', d: 'You see the sun rise over Gary. Reward: 300 gold.', h: 'Survive 6 minutes (the first death bar)', ok: S => save.best >= 360, give: () => { save.gold += 300; }},
  {id: 'c4', t: 'Chapter 4: The Mill Workers', d: 'They were people once. Reward: +1 Intelligence.', h: 'Kill 500 zombies in total', ok: S => S.kills >= 500, give: () => perkUp('dmg')},
  {id: 'c5', t: 'Chapter 5: Two Become One', d: 'Your spells learn to merge. Reward: 2 gems.', h: 'Merge two spells once', ok: S => (S.fuses || 0) >= 1, give: () => { save.gems += 2; }},
  {id: 'c6', t: 'Chapter 6: The Corporation', d: 'Someone made this on purpose. Reward: +1 Fast Casting.', h: 'Survive 11 minutes (second death bar)', ok: S => save.best >= 660, give: () => perkUp('cd')},
  {id: 'c7', t: 'Chapter 7: Evolution', d: 'The goo rewrites your magic. Reward: 400 gold.', h: 'Evolve a spell 5 times in total', ok: S => S.evolves >= 5, give: () => { save.gold += 400; }},
  {id: 'c8', t: 'Chapter 8: Lake Michigan', d: 'The shoreline is quiet. Too quiet. Reward: +1 Resistance.', h: 'Reach player level 25 in a run', ok: S => S.maxLevel >= 25, give: () => perkUp('res')},
  {id: 'c9', t: 'Chapter 9: Stage Clear', d: 'You outlasted the first horde. Reward: 3 gems and +1 Mana Refining.', h: 'Survive 15 minutes', ok: S => save.best >= 900, give: () => { save.gems += 3; perkUp('xp'); }},
  {id: 'c10', t: 'Chapter 10: Ghost of the Mill', d: 'A new foe awaits in endless mode. Reward: 800 gold.', h: 'Kill 5,000 zombies in total', ok: S => S.kills >= 5000, give: () => { save.gold += 800; }},
  {id: 'c11', t: 'Chapter 11: Master of the Goo', d: 'The bioweapon bows to you. Reward: +1 Haste and +1 Explorer.', h: 'Merge 5 spells in total', ok: S => (S.fuses || 0) >= 5, give: () => { perkUp('spd'); perkUp('magnet'); }},
  {id: 'c12', t: 'Chapter 12: The Last Bus', d: 'Far down the road, an engine starts. Reward: 5 gems.', h: 'Survive 20 minutes', ok: S => save.best >= 1200, give: () => { save.gems += 5; }},
];
function storyCheck() {
  save.story = save.story || {}; const out = [], S = save.ST;
  for (const e of STORY) { if (save.story[e.id] || !e.ok(S)) continue; e.give(); save.story[e.id] = 1; out.push({t: e.t, d: e.d}); }
  return out;
}

// play -> choose mode
const _single = $('play').onclick; $('goSingle').onclick = () => { show('pm', false); _single(); };
$('play').onclick = () => { unlockAudio(); show('pm', true); }; $('pmBack').onclick = () => show('pm', false);
$('playMP').addEventListener('click', () => show('pm', false));
