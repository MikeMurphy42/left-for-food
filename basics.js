// basics.js - the things every MAJIK game must have: pause anywhere, settings while paused, leave at any time and keep what you earned, phone Back button.
(() => {
  // ---- pause from anywhere in a run (also while picking a card or shopping); resume goes back to exactly where you were
  let from = null;
  const panelUp = () => $('pause').classList.contains('show');
  pauseGame = function (on) {
    if (on && !panelUp() && (G.state === 'play' || G.state === 'level' || G.state === 'shop')) { from = G.state; G.state = 'pause'; show('pause', true); }
    else if (!on && panelUp()) { show('pause', false); G.state = from || 'play'; from = null; }
  };
  $('resume').onclick = () => pauseGame(false);
  // ---- leaving a run keeps the gold, gems and best time of that run
  const leave = () => {
    from = null; show('pause', false); show('levelup', false);
    const spent = G.spent || 0, earn = Math.round((G.gold + spent + (G.kills / 4 | 0) + (G.t / 30 | 0)) * (1 + .08 * save.PK.luck) * DF().gold), S = save.ST;
    save.gold += earn; save.gems += G.gems; save.best = Math.max(save.best, G.t | 0);
    S.runs++; S.kills += G.kills; S.time += G.t | 0; S.razed += G.razed; S.maxLevel = Math.max(S.maxLevel, G.level); S.gold += earn; S.gemsFound += G.gems; checkAch(); persist();
    const story = window.__story && window.__story.st.on; toMenu(); if (story) setTimeout(window.__story.route, 50);
    if (earn > 0) toast('Kept +' + earn + ' gold');
  };
  $('quit').onclick = leave; window.__leaveRun = leave;
  $('quit').textContent = 'LEAVE';
  const row = $('resume').parentElement; row.classList.add('pmcol'); row.classList.remove('btnrow');
  const sb = document.createElement('button'); sb.className = 'go mp'; sb.textContent = 'SETTINGS'; sb.onclick = () => show('settings', true); row.insertBefore(sb, $('quit'));
  $('quit').className = 'go mp';
  const st = document.createElement('style'); st.textContent = '#settings{z-index:62}#pause{z-index:61}#sv,#prof,#tut{z-index:64}#comic{z-index:65}#pause .panel{width:min(86vw,340px)}#pause .pmcol .go{min-height:54px;font-size:19px}'
    + '@media (orientation:portrait){#shop #shRow{flex-wrap:wrap;width:min(92vw,400px)}#shop #shRow .it{width:calc(50% - 6px)!important;min-height:150px}#waveTag{top:78px!important}#lvTitle{font-size:24px!important;text-align:center;letter-spacing:.08em!important;margin-top:56px}#midPause{top:calc(6px + var(--st))}}#levelup{z-index:21;background:rgba(4,6,14,.86)}#pause .big{margin-bottom:16px}'
    + '#midPause{position:fixed;right:calc(10px + var(--sr));top:calc(10px + var(--st));z-index:30;width:52px;height:52px;border-radius:50%;border:2px solid rgba(255,255,255,.45);background:rgba(14,19,36,.92);color:#fff;font:900 18px system-ui,sans-serif;display:none}'; document.head.appendChild(st);
  const mp = document.createElement('button'); mp.id = 'midPause'; mp.textContent = 'II'; mp.setAttribute('aria-label', 'Pause'); mp.onclick = () => pauseGame(true); document.body.appendChild(mp);
  setInterval(() => { const d = (G.state === 'level' || G.state === 'shop') ? 'block' : 'none'; if (mp.style.display !== d) mp.style.display = d; }, 120);
  addEventListener('keydown', e => { if ((e.code === 'Escape' || e.code === 'KeyP') && (G.state === 'level' || G.state === 'shop') && !e.repeat) { e.stopImmediatePropagation(); pauseGame(true); } }, true);

  // ---- AGAIN after dying in a story stop plays that stop again (it used to start Endless)
  let stop = null;
  const _go = gameOver; gameOver = function () { const s = window.__story && window.__story.st; stop = s && s.on ? s.i : null; _go(); };
  $('again').onclick = () => { if (stop !== null && window.__story) { const i = stop; stop = null; show('over', false); window.__story.start(i); } else startRun(); };

  // ---- phone Back button (and the browser's): closes what is on top, pauses a run, and only leaves from the main menu
  const CLOSE = [['comic', 'comic'], ['tut', 'tutSkip'], ['sv', 'svBack'], ['prof', 'profClose'], ['settings', 'setBack'], ['dev', 'devClose'], ['pw', 'pwCancel'], ['mpBox', 'mpOk'], ['crate', 'crDone'], ['shop', 'shopBack'], ['pm', 'pmBack'], ['over', 'toMenu']];
  function back() {
    const au = document.getElementById('audT'); if (au && au.classList.contains('on')) { au.classList.remove('on'); return true; }
    for (const [id, b] of CLOSE) if ($(id) && $(id).classList.contains('show')) { $(b).click(); return true; }
    if (window.__story && window.__story.back()) return true;
    if (panelUp()) { pauseGame(false); return true; }
    if (G.state === 'play' || G.state === 'level' || G.state === 'shop') { pauseGame(true); return true; }
    if (G.state === 'dying' || G.state === 'over' || G.state === 'pause') return true;
    return false;
  }
  window.__back = back;
  let armed = false; const arm = () => { if (!armed) { armed = true; try { history.pushState({lff: 1}, ''); } catch (e) { armed = false; } } };
  ['pointerup', 'keydown'].forEach(e => addEventListener(e, arm, {passive: true}));
  addEventListener('popstate', () => { armed = false; if (back()) arm(); else history.back(); });
})();
