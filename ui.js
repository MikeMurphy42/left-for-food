// ui.js - level-up cards: nothing is selected until a finger/mouse is actually on a card; the pick happens on RELEASE
// (press, change your mind, slide off, let go = nothing happens). Held card glows. Card look (trim colour + shine) is in Settings.
(() => {
  const css = `
.card{transition:transform .12s,filter .12s,box-shadow .12s;touch-action:manipulation;-webkit-tap-highlight-color:transparent;user-select:none}
.card.sel{outline:none!important;transform:none}
.card.held,.card.sel.held{transform:translateY(-6px) scale(1.05)!important;filter:brightness(1.18) saturate(1.1);box-shadow:0 0 30px var(--c),0 0 60px color-mix(in srgb,var(--c) 55%,transparent)!important;z-index:3}
.card.kb{transform:translateY(-6px) scale(1.04);filter:brightness(1.15);box-shadow:0 0 26px var(--c)!important}
.card::before{content:"";position:absolute;inset:7px;border-radius:12px;pointer-events:none;z-index:0;box-shadow:none}
body.cl-gold .card::before{box-shadow:inset 0 0 0 2px #f2cf6b,inset 0 0 0 4px rgba(40,25,0,.65),inset 0 0 16px rgba(242,207,107,.35)}
body.cl-blue .card::before{box-shadow:inset 0 0 0 2px #5db7ff,inset 0 0 0 4px rgba(0,20,50,.65),inset 0 0 16px rgba(93,183,255,.4)}
body.cl-rarity .card::before{box-shadow:inset 0 0 0 2px var(--c),inset 0 0 0 4px rgba(0,0,0,.6),inset 0 0 16px color-mix(in srgb,var(--c) 45%,transparent)}
.card::after{content:"";position:absolute;inset:7px;border-radius:12px;pointer-events:none;opacity:0;z-index:2;background:linear-gradient(115deg,transparent 35%,rgba(255,255,255,.38) 50%,transparent 65%);background-size:250% 100%;background-position:150% 0;mix-blend-mode:screen}
body.cs-on .card::after{opacity:1;animation:cshine 3.2s ease-in-out infinite}
@keyframes cshine{0%{background-position:150% 0}55%,100%{background-position:-60% 0}}
body.cl-gold #shRow .it,body.cl-gold #shop .panel{border-color:#f2cf6b!important}
body.cl-blue #shRow .it,body.cl-blue #shop .panel{border-color:#5db7ff!important}
.card>*{position:relative;z-index:1}`;
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
  const LOOKS = ['gold', 'blue', 'rarity', 'classic'], LN = {gold: 'Gold trim', blue: 'Blue trim', rarity: 'Rarity colour', classic: 'None'};
  const look = () => save.set.cl || 'gold', shine = () => save.set.cs !== 'off';
  function apply() { LOOKS.forEach(l => document.body.classList.toggle('cl-' + l, look() === l)); document.body.classList.toggle('cs-on', shine()); const a = document.getElementById('optCl'), b = document.getElementById('optCs'); if (a) a.textContent = 'Card trim: ' + LN[look()]; if (b) b.textContent = 'Card shine: ' + (shine() ? 'on' : 'off'); }
  const grid = document.querySelector('#setBox .setgrid:last-of-type');
  if (grid) { grid.insertAdjacentHTML('beforebegin', '<div class="setgrid"><button class="mini" id="optCl"></button><button class="mini" id="optCs"></button></div>'); document.getElementById('optCl').onclick = () => { save.set.cl = LOOKS[(LOOKS.indexOf(look()) + 1) % LOOKS.length]; persist(); apply(); }; document.getElementById('optCs').onclick = () => { save.set.cs = shine() ? 'off' : 'on'; persist(); apply(); }; }
  apply();
  const _bc = buildCards;
  buildCards = function (pick) {
    _bc(pick);
    const box = document.getElementById('cards'); [...box.children].forEach((b, i) => {
      b.classList.remove('sel', 'kb'); b.onclick = null; let down = false;
      const inside = e => { const r = b.getBoundingClientRect(); return e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom; };
      b.addEventListener('pointerdown', e => { down = true; b.classList.add('held'); try { b.setPointerCapture(e.pointerId); } catch (x) { } e.preventDefault(); });
      b.addEventListener('pointermove', e => { if (down) b.classList.toggle('held', inside(e)); });
      const end = e => { if (!down) return; down = false; const ok = inside(e) && e.type === 'pointerup'; b.classList.remove('held'); if (ok && G.state === 'level') pickCard(i); };
      b.addEventListener('pointerup', end); b.addEventListener('pointercancel', end);
      b.addEventListener('contextmenu', e => e.preventDefault());
    });
  };
  // keyboard / gamepad still highlight with a soft glow
  const _sc = selCard;
  selCard = function (d) { _sc(d); if (!d) { [...document.getElementById('cards').children].forEach(b => b.classList.remove('sel', 'kb')); return; } const ch = [...document.getElementById('cards').children]; ch.forEach((b, i) => { b.classList.toggle('kb', b.classList.contains('sel')); b.classList.remove('sel'); }); };
})();
