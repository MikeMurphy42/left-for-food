'use strict';
// LEFT FOR FOOD - developer tools. Hidden behind a 4-digit code so the kids can't cheat.
// (The code lives in this file, so it keeps honest kids out, not hackers. That's the goal.)
let devOn = false, pwTries = 0, pwLock = 0;
const DEV_CODE = '1313';
const dvEl = (t, c, h) => { const e = document.createElement(t); if (c) e.className = c; if (h != null) e.innerHTML = h; return e; };
function pwOpen() { $('pwIn').value = ''; $('pwMsg').textContent = 'Enter the code'; show('pw', true); setTimeout(() => $('pwIn').focus(), 60); }
function pwClose() { $('pwIn').blur(); show('pw', false); }
function pwTry() {
  if (Date.now() < pwLock) { $('pwMsg').textContent = 'Too many tries. Wait a bit.'; return; }
  if ($('pwIn').value === DEV_CODE) { devOn = true; pwTries = 0; pwClose(); devOpen(); return; }
  pwTries++; $('pwIn').value = ''; $('pwMsg').textContent = pwTries >= 4 ? 'Locked for 30 seconds' : 'Wrong code'; if (pwTries >= 4) { pwLock = Date.now() + 30000; pwTries = 0; }
  const b = $('pwBox'); b.classList.remove('bad'); void b.offsetWidth; b.classList.add('bad');
}
$('devBtn').onclick = () => { if (devOn) devOpen(); else pwOpen(); };
$('pwOk').onclick = pwTry; $('pwCancel').onclick = pwClose;
$('pwIn').addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') pwTry(); if (e.key === 'Escape') pwClose(); });
$('pwIn').addEventListener('input', () => { $('pwIn').value = $('pwIn').value.replace(/\D/g, '').slice(0, 4); });
$('devHud').onclick = () => { if (G.state === 'play') pauseGame(true); devOpen(); };
$('devClose').onclick = () => { show('dev', false); };
$('devLock').onclick = () => { devOn = false; G.god = false; G.timeScale = 1; show('dev', false); $('devBtn').classList.remove('on'); };
setInterval(() => { $('devHud').style.display = devOn && (G.state === 'play' || G.state === 'pause') ? 'block' : 'none'; $('devBtn').classList.toggle('on', devOn); }, 300);

const inRun = () => G.state === 'play' || G.state === 'pause' || G.state === 'level';
function dvDone(msg) { persist(); try { if ($('shop').classList.contains('show')) renderShop(true); } catch (e) {} $('mGold').textContent = save.gold; $('mGems').textContent = save.gems; toast(msg); devStatus(); }
const DV = {
  unlockAll() { for (const k in WEAPONS) save.W[k] = save.W[k] || 1; for (const w in WAMMO) for (const a of WAMMO[w]) if (a !== 'std') save.WA[w + ':' + a] = save.WA[w + ':' + a] || 1; for (const k in ABIL) { const A = ABIL[k]; if (A.fus) save.FU[k] = 1; else { save.AB[k] = 1; save.AL[k] = save.AL[k] || 1; for (const q in A.evo) save.EV[k + q] = 1; } } dvDone('Everything unlocked'); },
  maxAll() { DV.unlockAll(); for (const k in WEAPONS) save.W[k] = 10; for (const w in WAMMO) for (const a of WAMMO[w]) if (a !== 'std') save.WA[w + ':' + a] = 5; for (const k in ABIL) if (!ABIL[k].fus) save.AL[k] = 10; for (const k in save.PK) save.PK[k] = 12; dvDone('Everything maxed'); },
  gold() { save.gold += 10000; dvDone('+10,000 gold'); },
  gems() { save.gems += 100; dvDone('+100 gems'); },
  crate() { save.gems += 1; dvDone('+1 gem'); try { openCrate(); } catch (e) {} },
  clearAch() { save.ACH = {}; dvDone('Awards cleared'); },
  lockAll() { save.W = {pistol: 1}; save.WA = {}; save.AB = {lightning: 1}; save.AL = {}; save.EV = {}; save.FU = {}; dvDone('Everything locked again'); },
  reset() { try { localStorage.removeItem(SAVE_KEY); } catch (e) {} location.reload(); },
  allSpells() { if (!inRun()) return toast('Start a run first'); for (const k in ABIL) if (!ABIL[k].fus) ab[k] = 3; hudAbil(); toast('All spells at level 3'); },
  clearSpells() { if (!inRun()) return toast('Start a run first'); for (const k in ab) { ab[k] = 0; delete evo[k]; } abilReset(); hudAbil(); toast('Spells cleared'); },
  evolveAll() { if (!inRun()) return toast('Start a run first'); for (const k in ab) if (ab[k] && !ABIL[k].fus && !evo[k]) { evo[k] = ['A', 'B', 'C'][Math.random() * 3 | 0]; ab[k] = 4; } hudAbil(); toast('Random evolutions'); },
  allGuns() { if (!inRun()) return toast('Start a run first'); for (const k in WEAPONS) if (!wOwn.includes(k)) wOwn.push(k); syncAmmo(); hudBtns(); toast('All guns (Q to swap)'); },
  levelUp() { if (G.state !== 'play') return toast('Resume first, then tap LEVEL UP'); show('dev', false); pauseGame(false); levelUp(); },
  heal() { P.hp = P.max; toast('Healed'); },
  god() { G.god = !G.god; $('dvGod').textContent = 'God mode: ' + (G.god ? 'ON' : 'off'); devStatus(); },
  speed(s) { G.timeScale = s; toast('Speed x' + s); },
  zombies(n) { if (!inRun()) return toast('Start a run first'); for (let i = 0; i < n; i++) spawnZ(); toast(n + ' zombies'); },
  killAll() { if (!inRun()) return toast('Start a run first'); for (const z of Zs) if (!z.dead) zKill(z); toast('Cleared'); },
  skip(s) { if (!inRun()) return toast('Start a run first'); G.t += s; G.nextHorde = Math.max(G.nextHorde, G.t + 30); toast('+' + s + ' seconds'); },
  goldRun() { if (!inRun()) return toast('Start a run first'); G.gold += 500; toast('+500 run gold'); },
  xp() { if (!inRun()) return toast('Start a run first'); G.xp = G.xpNext; toast('XP full'); },
  start() { show('dev', false); if (G.state === 'menu') startRun(); },
  stats() { devStatsOn = !devStatsOn; $('devStats').style.display = devStatsOn ? 'block' : 'none'; },
  give() {
    if (!inRun()) return toast('Start a run first');
    const k = $('dvSp').value, q = $('dvQ').value, l = +$('dvL').value;
    if ($('dvSolo').checked) { for (const j in ab) { ab[j] = 0; delete evo[j]; } abilReset(); }
    const A = ABIL[k]; let form = q; if (A.fus && q !== '-') form = 'F'; if (!A.fus && q === 'F') form = '-';
    if (form !== '-' && A.evo[form]) { evo[k] = form; ab[k] = Math.max(l, 4); } else { delete evo[k]; ab[k] = Math.min(l, 3); }
    hudAbil(); toast((evo[k] ? A.evo[evo[k]].nm : A.nm) + ' ready');
  },
};
let devStatsOn = false, devF = 0, devT = 0, devFps = 0;
function devStatus() { $('devTag').textContent = (G.god ? 'GOD  ' : '') + (G.timeScale !== 1 ? 'x' + G.timeScale + '  ' : ''); }
(function loop(ts) { requestAnimationFrame(loop); devF++; if (ts - devT > 500) { devFps = Math.round(devF * 1000 / (ts - devT)); devF = 0; devT = ts; if (devStatsOn) $('devStats').textContent = 'fps ' + devFps + '  zombies ' + (typeof Zs !== 'undefined' ? Zs.length : 0) + '  fx ' + (typeof FX !== 'undefined' ? FX.length : 0) + '  shots ' + (typeof PR !== 'undefined' ? PR.length : 0) + '  zones ' + (typeof GZ !== 'undefined' ? GZ.length : 0) + '  RS ' + RS.toFixed(2); } })(0);

let dvConfirm = 0;
function devOpen() {
  const sp = $('dvSp'); if (!sp.options.length) { for (const k in ABIL) { const o = document.createElement('option'); o.value = k; o.textContent = ABIL[k].nm + (ABIL[k].fus ? '  (fusion)' : '') + '  [' + ABIL[k].rar + ']'; sp.appendChild(o); } }
  $('dvGod').textContent = 'God mode: ' + (G.god ? 'ON' : 'off'); show('dev', true); devStatus();
}
document.querySelectorAll('#dev [data-d]').forEach(b => { b.onclick = () => { const f = b.dataset.d, a = b.dataset.a; if (f === 'reset') { if (!dvConfirm || Date.now() - dvConfirm > 4000) { dvConfirm = Date.now(); b.textContent = 'TAP AGAIN TO ERASE EVERYTHING'; setTimeout(() => { b.textContent = 'RESET SAVE (delete everything)'; dvConfirm = 0; }, 4000); return; } } DV[f](a != null ? +a : undefined); }; });
window.__dev = {DV, pwTry, devOpen, get on() { return devOn; }};
