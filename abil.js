'use strict';
// LEFT FOR FOOD - spells. Every spell is data: a base form plus three evolution paths (A, B, C).
// Fusions merge two spells into a new one. The engine below runs "parts" (zap, orbit, aura, nova, shot, rain, cloud, trail, pull, curse).
const RARC = {common: '#9aa3b8', uncommon: '#5cff8a', rare: '#4aa8ff', epic: '#c46bff', legendary: '#ffb92e'};
const hexA = (h, a) => 'rgba(' + parseInt(h.slice(1, 3), 16) + ',' + parseInt(h.slice(3, 5), 16) + ',' + parseInt(h.slice(5, 7), 16) + ',' + a + ')';
const ABIL = {};
let AR = {cd: 1, size: 1, num: 0}; // run-wide artifact bonuses (from treasure chests)
function defAbil(k, nm, ic, c, rar, price, forms, fus) {
  const A = ABIL[k] = {nm, ic, c, rar, price, forms, fus, rgba: hexA(c, 1), evo: {}};
  forms.base.nm = nm; A.d = () => forms.base.d;
  for (const q of ['A', 'B', 'C']) if (forms[q]) A.evo[q] = {nm: forms[q].nm, d: forms[q].d, price: forms[q].price};
}
const mkF = (d, parts, nm, price) => ({d, parts, nm, price});
// ---------------------------------------------------------------- base spells
defAbil('orbit', 'Orbit Blades', 'i_orbit_spears', '#9fe8ff', 'common', 150, {
  base: mkF('Blades circle you and slice zombies.', [{k: 'orbit', n: 2, grow: 1, rad: 92, spd: 3.2, dmg: 18}]),
  A: mkF('More blades that also fire bolts at zombies.', [{k: 'orbit', n: 5, grow: 1, rad: 116, spd: 2.8, dmg: 20, kind: 'staff', shoot: {cd: 1.1, dmg: 22, n: 4}}], 'Spirit Staffs', 350),
  B: mkF('A fast spinning vortex of blades that swells in and out.', [{k: 'orbit', n: 7, grow: 1, rad: 100, wob: .3, spd: 5.6, dmg: 18, hit: .2}], 'Razor Vortex', 600),
  C: mkF('Two counter-rotating rings of blades.', [{k: 'orbit', n: 4, grow: 1, rad: 90, spd: 3.4, dmg: 20}, {k: 'orbit', n: 6, grow: 1, rad: 175, spd: -2.6, dmg: 16}], 'Twin Rings', 800)});
defAbil('lightning', 'Chain Lightning', 'i_lightning', '#ffe96b', 'common', 0, {
  base: mkF('Strikes a zombie and jumps to its neighbors.', [{k: 'zap', cd: 1.9, n: 1, chain: 2, cg: 1, dmg: 31}]),
  A: mkF('Three strikes at once with long chains. Stuns zombies.', [{k: 'zap', cd: 1.3, n: 3, chain: 3, cg: 1, dmg: 34, st: {stun: .8}}], 'Storm Rod', 400),
  B: mkF('Arcs leap from you nonstop and huge bolts hammer the horde.', [{k: 'zap', cd: .35, n: 3, chain: 1, dmg: 11, range: 320, quiet: 1}, {k: 'zap', cd: 1.9, n: 1, chain: 5, cg: 1, dmg: 46}], 'Thunder God', 650),
  C: mkF('Slow glowing orbs drift through the horde, zapping everything near.', [{k: 'shot', cd: 2.2, n: 2, spread: 1.2, dmg: 25, spd: 150, life: 4, size: 1.2, pierce: 99, col: 'rgba(160,220,255,1)', orb: {r: 200, cd: .3, dmg: 24, chain: 2}}], 'Ball Lightning', 800)});
defAbil('frost', 'Frost Nova', 'i_frost_nova', '#7fd4ff', 'uncommon', 250, {
  base: mkF('A freezing blast that slows and hurts everything near you.', [{k: 'nova', cd: 4.6, r: 150, dmg: 22, st: {slow: 2.5}}]),
  A: mkF('A permanent freezing storm around you.', [{k: 'aura', r: 235, dps: 14, st: {slow: 1}}, {k: 'nova', cd: 7, r: 200, dmg: 40, st: {slow: 3}}], 'Blizzard', 450),
  B: mkF('A giant nova that deep-freezes and fires ice shards.', [{k: 'nova', cd: 4.2, r: 230, dmg: 60, st: {slow: 4.5}, shards: 12, sdmg: 28}], 'Shatter Nova', 700),
  C: mkF('Freezes zombies solid. Frozen zombies take extra damage.', [{k: 'nova', cd: 6.5, r: 200, dmg: 30, st: {frz: 2.6}}, {k: 'aura', r: 140, dps: 6, st: {slow: 1}}], 'Frozen Prison', 900)});
defAbil('toxic', 'Toxic Cloud', 'i_toxic_cloud', '#9bff5a', 'uncommon', 300, {
  base: mkF('A poison cloud that burns and slows zombies.', [{k: 'cloud', cd: 6, n: 1, r: 110, dur: 4.2, dps: 14}]),
  A: mkF('Double clouds. Zombies that die in them burst into new clouds.', [{k: 'cloud', cd: 5.5, n: 2, r: 140, dur: 5.5, dps: 20, pl: 1}], 'Plague', 400),
  B: mkF('A huge poison cloud follows you everywhere.', [{k: 'aura', r: 175, dps: 16, st: {slow: .6, psn: 1}}, {k: 'cloud', cd: 7, n: 1, r: 120, dur: 4, dps: 14}], 'Toxic Aura', 650),
  C: mkF('Acid pools rain down all around you.', [{k: 'cloud', cd: 2.2, n: 3, r: 75, dur: 3, dps: 26, scatter: 360}], 'Acid Rain', 800)});
defAbil('meteor', 'Meteor Strike', 'i_meteor', '#ff8a3d', 'rare', 500, {
  base: mkF('A meteor flattens zombies and buildings.', [{k: 'rain', cd: 5.2, n: 1, grow: 1, r: 125, dmg: 105, delay: .75}]),
  A: mkF('Many more meteors, much faster.', [{k: 'rain', cd: 3.6, n: 3, grow: 2, r: 120, dmg: 100, delay: .75}], 'Meteor Storm', 600),
  B: mkF('One giant meteor ringed by blasts.', [{k: 'rain', cd: 7, n: 1, r: 235, dmg: 320, delay: 1.1, ring: {n: 5, r: 95, dmg: 90, rad: 190}}], 'Carpet Nuke', 900),
  C: mkF('A nonstop shower of small burning comets.', [{k: 'rain', cd: 1.5, n: 4, r: 70, dmg: 60, delay: .45, st: {fire: 1}, scatter: 420}], 'Starfall', 1100)});
defAbil('fireball', 'Fireball', 'i_ammo_fire', '#ff7a3a', 'common', 200, {
  base: mkF('Lobs a fireball that explodes and sets zombies on fire.', [{k: 'shot', cd: 1.5, n: 1, dmg: 44, spd: 560, size: 1.1, boom: 110, st: {fire: 1}}]),
  A: mkF('Three piercing comets that leave burning ground behind.', [{k: 'shot', cd: 1.5, n: 3, spread: .5, dmg: 38, spd: 600, size: 1, pierce: 2, boom: 90, st: {fire: 1}, trail: {r: 50, dur: 2.2, dps: 16, st: {fire: 1}}}], 'Fire Comet', 400),
  B: mkF('A cone of flames that melts everything in front of you.', [{k: 'shot', cd: .9, n: 9, spread: 1.1, dmg: 20, spd: 520, size: .8, life: .4, pierce: 3, st: {fire: 1}}], 'Dragon Breath', 650),
  C: mkF('A slow miniature sun that burns everything near it.', [{k: 'shot', cd: 4.5, n: 1, dmg: 20, spd: 90, size: 2.6, life: 5, pierce: 99, orb: {r: 200, cd: .25, dmg: 16, st: {fire: 1}}}], 'Miniature Sun', 850)});
defAbil('aura', 'Soul Aura', 'i_shield_ring', '#b49bff', 'uncommon', 300, {
  base: mkF('A ring around you that hurts zombies who get close.', [{k: 'aura', r: 115, dps: 22}]),
  A: mkF('A wider ring that shoves zombies back.', [{k: 'aura', r: 140, dps: 20}, {k: 'nova', cd: 2.6, r: 190, dmg: 26, kb: 2}], 'Thorn Aura', 400),
  B: mkF('A huge ring that drains life from everything inside.', [{k: 'aura', r: 200, dps: 30, heal: 2}, {k: 'nova', cd: 2.4, r: 250, dmg: 38, kb: 2.2}], 'Reaper Aura', 650),
  C: mkF('Rapid shockwave pulses that keep the horde off you.', [{k: 'nova', cd: 1.1, r: 170, dmg: 18, kb: 1.5}, {k: 'aura', r: 90, dps: 8}], 'Pulse Aura', 800)});
defAbil('boomerang', 'Boomerang Blade', 'i_boomerang_blade', '#8fe8ff', 'uncommon', 300, {
  base: mkF('A blade that flies out, slices, and comes back.', [{k: 'shot', cd: 1.6, n: 1, dmg: 34, spd: 520, size: 1, life: 1.5, pierce: 99, ret: 1}]),
  A: mkF('Two blades thrown in opposite directions.', [{k: 'shot', cd: 1.4, n: 2, aim: 'around', dmg: 36, spd: 540, size: 1, life: 1.5, pierce: 99, ret: 1}], 'Twin Boomerangs', 400),
  B: mkF('Six blades in every direction.', [{k: 'shot', cd: 2, n: 6, aim: 'around', dmg: 30, spd: 480, size: 1, life: 1.6, pierce: 99, ret: 1}], 'Chakram Storm', 650),
  C: mkF('One giant slow sawblade that shreds everything.', [{k: 'shot', cd: 3.2, n: 1, dmg: 70, spd: 300, size: 2.2, life: 3, pierce: 99, ret: 1}], 'Sawblade', 800)});
defAbil('drones', 'Hunter Drone', 'i_drone', '#7fe3ff', 'rare', 600, {
  base: mkF('A drone circles you and shoots the nearest zombie.', [{k: 'orbit', n: 1, grow: 1, rad: 70, spd: 2.2, dmg: 0, kind: 'drone', shoot: {cd: .55, dmg: 16}}]),
  A: mkF('A squad of fast-firing drones.', [{k: 'orbit', n: 3, grow: 1, rad: 95, spd: 2.4, dmg: 0, kind: 'drone', shoot: {cd: .4, dmg: 18}}], 'Drone Squad', 600),
  B: mkF('Drones that fire exploding missiles.', [{k: 'orbit', n: 2, grow: 1, rad: 90, spd: 2.2, dmg: 0, kind: 'drone', shoot: {cd: 1.2, dmg: 30, boom: 80}}], 'Missile Drones', 850),
  C: mkF('Homing kamikaze drones fly at zombies and explode.', [{k: 'shot', cd: 1.1, n: 3, grow: 1, spread: 2.5, dmg: 22, spd: 420, home: 6, boom: 70, life: 2.2, size: .9}], 'Kamikaze Swarm', 1000)});
defAbil('trail', 'Fire Trail', 'i_fire_trail', '#ff8a3d', 'rare', 550, {
  base: mkF('You leave burning ground behind as you run.', [{k: 'trail', r: 42, dur: 2.4, dps: 28, st: {fire: 1}}]),
  A: mkF('A wide, long-lasting napalm trail.', [{k: 'trail', r: 60, dur: 4, dps: 36, st: {fire: 1}}], 'Napalm Trail', 550),
  B: mkF('A massive lava path that melts anything that touches it.', [{k: 'trail', r: 90, dur: 3, dps: 38, st: {fire: 1}}], 'Lava Walk', 800),
  C: mkF('Your trail also launches fireballs behind you.', [{k: 'trail', r: 55, dur: 3, dps: 22, st: {fire: 1}}, {k: 'shot', cd: 1, n: 1, dmg: 40, spd: 480, boom: 90, st: {fire: 1}, size: 1}], 'Inferno Wake', 1000)});
defAbil('gravity', 'Gravity Well', 'i_perk_magnet', '#8a5bff', 'epic', 1200, {
  base: mkF('Drops a well that drags zombies in and crushes them.', [{k: 'pull', cd: 8, dur: 3, r: 210, pull: 150, dps: 12}]),
  A: mkF('A huge black hole that sucks in the whole screen.', [{k: 'pull', cd: 9, dur: 4.5, r: 300, pull: 260, dps: 26}], 'Black Hole', 1000),
  B: mkF('Pulls zombies in, then implodes in a giant blast.', [{k: 'pull', cd: 7, dur: 2.2, r: 230, pull: 240, dps: 10, end: {r: 200, dmg: 260}}], 'Gravity Bomb', 1300),
  C: mkF('Blasts every zombie away from you over and over.', [{k: 'pull', cd: 3.2, dur: .9, r: 260, pull: -420, dps: 30, at: 'player'}], 'Repulsor', 1500)});
defAbil('voodoo', 'Voodoo Curse', 'i_skull', '#ff5aa8', 'epic', 1200, {
  base: mkF('Curses zombies. Cursed zombies take damage and explode when they die.', [{k: 'curse', cd: 3, n: 2, dur: 4, dps: 12, on: {r: 90, dmg: 45}}]),
  A: mkF('The curse jumps to nearby zombies when a cursed one dies.', [{k: 'curse', cd: 2.5, n: 2, dur: 5, dps: 14, spread: 200, on: {r: 100, dmg: 55}}], 'Hex Plague', 1000),
  B: mkF('A doom timer. When it runs out, the zombie takes massive damage.', [{k: 'curse', cd: 4, n: 2, dur: 3, dps: 8, doom: 300}], 'Doom', 1300),
  C: mkF('Curses four zombies at once and drains their life for you.', [{k: 'curse', cd: 2.5, n: 4, dur: 4, dps: 12, heal: .8, on: {r: 80, dmg: 40}}], 'Soul Siphon', 1500)});

defAbil('cats', 'Raining Cats', 'i_meteor', '#ffb3d9', 'epic', 1000, {
  base: mkF('Angry cats fall from the sky and explode. Yes, really.', [{k: 'rain', cd: 2.6, n: 2, r: 85, dmg: 70, delay: .6, scatter: 380}]),
  A: mkF('Raining Dogs: bigger, tougher explosions and more of them.', [{k: 'rain', cd: 2, n: 4, r: 100, dmg: 90, delay: .55, scatter: 420}], 'Raining Dogs', 700),
  B: mkF('Cat-astrophe: a giant cat lands with shockwaves.', [{k: 'rain', cd: 5, n: 1, r: 220, dmg: 280, delay: .9, ring: {n: 6, r: 80, dmg: 80, rad: 170}}], 'Cat-astrophe', 950),
  C: mkF('Lucky Cats: they land everywhere and set zombies on fire.', [{k: 'rain', cd: 1.2, n: 4, r: 70, dmg: 60, delay: .45, scatter: 460, st: {fire: 1}}], 'Lucky Cats', 1100)});
defAbil('ducks', 'Rubber Duck Army', 'i_drone', '#ffe94a', 'rare', 800, {
  base: mkF('Squeaky ducks waddle out and explode on zombies.', [{k: 'shot', cd: 1.3, n: 3, grow: 1, spread: 2.6, dmg: 24, spd: 320, home: 4, boom: 75, life: 2.4, size: 1}]),
  A: mkF('Mega ducks. Bigger booms, way more of them.', [{k: 'shot', cd: 1, n: 6, grow: 1, spread: 3.4, dmg: 28, spd: 360, home: 5, boom: 95, life: 2.4, size: 1.1}], 'Duck Brigade', 650),
  B: mkF('One enormous duck that rolls through everything.', [{k: 'shot', cd: 3, n: 1, dmg: 90, spd: 220, size: 3, life: 4, pierce: 99, boom: 120}], 'Giant Duck', 900),
  C: mkF('Ducks everywhere in every direction, forever.', [{k: 'shot', cd: .8, n: 8, aim: 'around', dmg: 20, spd: 340, home: 3, boom: 70, life: 2, size: .9}], 'Duck Storm', 1050)});
// ---------------------------------------------------------------- more base spells (inspired by Magic Survival, Vampire Survivors, Soulstone Survivors)
// helper: builds the three evolution paths from the base parts
const scaleP = (parts, o) => parts.map(p => { const q = Object.assign({}, p); if (q.dmg) q.dmg = Math.round(q.dmg * (o.dm || 1)); if (q.dps) q.dps = Math.round(q.dps * (o.dm || 1)); if (q.cd) q.cd = +(q.cd * (o.cd || 1)).toFixed(2); if (q.r) q.r = Math.round(q.r * (o.r || 1)); if (q.n) q.n += (o.n || 0); if (q.dur) q.dur = +(q.dur * (o.dur || 1)).toFixed(2); return q; });
function newSpell(k, nm, ic, c, rar, price, parts, d, evos) {
  const f = {base: mkF(d, parts)};
  ['A', 'B', 'C'].forEach((q, i) => { const e = evos[i]; f[q] = mkF(e[1], scaleP(parts, e[3]), e[0], e[2]); });
  defAbil(k, nm, ic, c, rar, price, f);
}
newSpell('armageddon', 'Armageddon', 'i_meteor', '#ff4a2a', 'epic', 1400, [{k: 'rain', cd: 12, n: 8, grow: 2, r: 110, dmg: 130, delay: .7, scatter: 520, st: {fire: 1}}], 'The sky falls. A huge barrage rains over the whole screen.', [
  ['Judgement Day', 'Even more rocks, faster.', 1500, {n: 6, cd: .7, dm: 1.2}], ['Apocalypse', 'Giant blasts that wipe whole crowds.', 1700, {r: 1.5, dm: 1.8, cd: 1.1}], ['Endless Fall', 'A nearly nonstop meteor storm.', 1900, {n: 4, cd: .45, dm: .8}]]);
newSpell('tsunami', 'Tsunami', 'i_frost_nova', '#3aa8ff', 'rare', 800, [{k: 'nova', cd: 6.5, r: 330, dmg: 60, kb: 2.6, st: {slow: 3}}], 'A giant wave crashes outward and shoves every zombie away.', [
  ['Tidal Wave', 'Faster waves with more punch.', 700, {cd: .65, dm: 1.4}], ['Maelstrom', 'A far bigger wave that freezes.', 900, {r: 1.4, dm: 1.5}], ['Rogue Wave', 'A brutal slow wave that crushes everything.', 1100, {dm: 2.6, cd: 1.3, r: 1.2}]]);
newSpell('shield', 'Arcane Shield', 'i_shield_ring', '#5ad0ff', 'uncommon', 450, [{k: 'aura', r: 80, dps: 24, st: {stun: .35}}, {k: 'nova', cd: 3.5, r: 150, dmg: 20, kb: 2}], 'A crackling ward that hurts, stuns and shoves back anything close.', [
  ['Bulwark', 'Thicker ward, bigger pulses.', 500, {r: 1.4, dm: 1.4}], ['Spiked Ward', 'Heavy damage to anything that touches it.', 700, {dm: 2.2, r: 1.1}], ['Pulse Fortress', 'Rapid pulses that keep the horde away.', 900, {cd: .5, dm: 1.2}]]);
newSpell('cyclone', 'Cyclone', 'i_boomerang_blade', '#c9f2ff', 'uncommon', 500, [{k: 'shot', cd: 2.4, n: 4, grow: 1, aim: 'around', dmg: 26, spd: 210, life: 3.2, size: 1.3, pierce: 99, col: 'rgba(200,240,255,1)'}], 'Whirling winds spin out in every direction and cut through the horde.', [
  ['Twister', 'More winds, faster.', 600, {n: 3, cd: .8}], ['Hurricane', 'Huge winds that hit hard.', 800, {dm: 1.8, n: 1}], ['Tornado Ring', 'A dense ring of cutting wind.', 1000, {n: 6, cd: 1.1}]]);
newSpell('electrozone', 'Electric Zone', 'i_lightning', '#7fd7ff', 'uncommon', 450, [{k: 'cloud', cd: 5, n: 1, r: 120, dur: 4.5, dps: 24, st: {stun: .25}}], 'A field of electricity that keeps shocking everything inside.', [
  ['Storm Field', 'Double fields that last longer.', 500, {n: 1, dur: 1.4, dm: 1.2}], ['Tesla Grid', 'A huge shocking grid.', 700, {r: 1.5, dm: 1.4}], ['Overload', 'Short, violent zones.', 900, {cd: .5, dm: 1.6}]]);
newSpell('lava', 'Lava Zone', 'i_fire_trail', '#ff6a2a', 'rare', 650, [{k: 'cloud', cd: 5.5, n: 2, r: 100, dur: 5, dps: 32, scatter: 280, st: {fire: 1}}], 'Pools of lava open around you and melt zombies that stand in them.', [
  ['Magma Pools', 'More, longer lasting pools.', 650, {n: 2, dur: 1.3}], ['Volcano', 'Huge, brutal pools.', 850, {r: 1.5, dm: 1.6}], ['Caldera', 'Pools erupt again and again.', 1050, {cd: .55, dm: 1.2}]]);
newSpell('circle', 'Magic Circle', 'i_shield_ring', '#d68bff', 'rare', 650, [{k: 'cloud', cd: 7, n: 1, r: 190, dur: 6, dps: 20, st: {slow: 1.5}}], 'A glowing circle on the ground that slows and burns the horde.', [
  ['Binding Circle', 'Zombies inside barely move.', 650, {dur: 1.4, dm: 1.2}], ['Grand Circle', 'A giant circle.', 850, {r: 1.5, dm: 1.4}], ['Twin Circles', 'Two circles at once.', 1050, {n: 1, dm: 1.2}]]);
newSpell('spirit', 'Guardian Spirits', 'i_drone', '#9ffcd0', 'common', 300, [{k: 'orbit', n: 3, grow: 1, rad: 70, spd: 2.4, dmg: 12, kind: 'staff', shoot: {cd: 1.4, dmg: 20, n: 3}}], 'Small spirits hover around you, hit zombies and fire bolts.', [
  ['Spirit Pack', 'More spirits, more bolts.', 400, {n: 3, dm: 1.2}], ['Elder Spirits', 'Stronger spirits that hit harder.', 600, {dm: 1.9}], ['Spirit Swarm', 'A swarm of tiny spirits.', 800, {n: 6, dm: .8}]]);
newSpell('satellite', 'Satellites', 'i_orbit_spears', '#ffd36b', 'common', 300, [{k: 'orbit', n: 3, grow: 1, rad: 150, spd: -2.2, dmg: 18}], 'Glowing crystals circle far out and smash anything they touch.', [
  ['Twin Satellites', 'More crystals, bigger orbit.', 400, {n: 3, dm: 1.2, r: 1.2}], ['Heavy Satellites', 'Slow crystals that hit very hard.', 600, {dm: 2.2}], ['Crystal Ring', 'A dense ring of crystals.', 800, {n: 6, dm: .9}]]);
newSpell('arcaneray', 'Arcane Ray', 'i_lightning', '#ff7bff', 'uncommon', 500, [{k: 'zap', cd: 1.2, n: 1, chain: 1, dmg: 80, range: 520}], 'A fast beam that deals heavy damage to one zombie.', [
  ['Twin Ray', 'Hits more targets.', 600, {n: 2, dm: 1.1}], ['Pulse Ray', 'Hits harder and faster.', 800, {dm: 1.7, cd: .8}], ['Prism Ray', 'Many beams at once.', 1000, {n: 4, dm: .8}]]);
newSpell('energybolt', 'Energy Bolt', 'i_ammo_standard', '#7bffb8', 'common', 150, [{k: 'shot', cd: .75, n: 1, grow: 1, dmg: 22, spd: 640, size: 1, pierce: 1, col: 'rgba(130,255,190,1)'}], 'Fast bolts fly from your hand into the nearest zombie.', [
  ['Triple Bolt', 'Three bolts per cast.', 300, {n: 2, dm: 1}], ['Heavy Bolt', 'Slower, much harder bolts.', 500, {dm: 2.4, cd: 1.3}], ['Rapid Bolt', 'Nonstop bolts.', 700, {cd: .5, dm: .9}]]);
newSpell('thunderstorm', 'Thunderstorm', 'i_lightning', '#fff27a', 'rare', 750, [{k: 'rain', cd: 3.2, n: 3, grow: 1, r: 70, dmg: 70, delay: .4, scatter: 460, st: {stun: .5}}], 'Lightning strikes down on random spots all around you.', [
  ['Superstorm', 'Many more strikes.', 700, {n: 3, cd: .8}], ['Thor\'s Wrath', 'Huge, brutal strikes.', 900, {r: 1.6, dm: 1.8}], ['Chain Storm', 'Nonstop lightning.', 1100, {cd: .5, dm: .9}]]);
newSpell('blizzard', 'Blizzard', 'i_frost_nova', '#bfe9ff', 'rare', 700, [{k: 'rain', cd: 2.4, n: 4, r: 80, dmg: 35, delay: .35, scatter: 420, st: {slow: 2.5}}], 'Ice shards pour from the sky and slow everything they hit.', [
  ['Whiteout', 'Denser ice, longer slow.', 700, {n: 3, dm: 1.2}], ['Glacier', 'Giant ice chunks.', 900, {r: 1.7, dm: 1.9}], ['Absolute Zero', 'Almost nonstop ice.', 1100, {cd: .5, dm: 1}]]);
// ---------------------------------------------------------------- fusions (parents must both be Lv 3+; both are lost; the fusion starts at Lv 1 and evolves at Lv 4)
const FUSE_PRICE = {rare: 700, epic: 1200};
function defFus(k, a, b, nm, ic, c, rar, base, evo) {
  defAbil(k, nm, ic, c, rar, FUSE_PRICE[rar] || 700, {base: base, F: evo}, [a, b]); ABIL[k].evo = {F: {nm: evo.nm, d: evo.d}};
}
defFus('infernoaura', 'fireball', 'aura', 'Inferno Aura', 'i_ammo_fire', '#ff5a2a', 'rare',
  mkF('A burning ring with fire pulses.', [{k: 'aura', r: 130, dps: 20, st: {fire: 1}}, {k: 'nova', cd: 3, r: 200, dmg: 34, st: {fire: 1}, kb: 1}]),
  mkF('Flame tornadoes spin around you inside a raging fire ring.', [{k: 'aura', r: 170, dps: 30, st: {fire: 1}}, {k: 'orbit', n: 4, grow: 1, rad: 120, spd: 4, dmg: 28, st: {fire: 1}}, {k: 'nova', cd: 2.4, r: 260, dmg: 50, st: {fire: 1}}], 'Fire Tornado'));
defFus('absolutezero', 'frost', 'aura', 'Absolute Zero', 'i_frost_nova', '#9fe8ff', 'rare',
  mkF('A freezing ring that slows and shatters zombies.', [{k: 'aura', r: 150, dps: 12, st: {slow: 1}}, {k: 'nova', cd: 3.2, r: 190, dmg: 26, st: {frz: 1.4}}]),
  mkF('Everything near you freezes solid and takes extra damage.', [{k: 'aura', r: 220, dps: 20, st: {frz: .6}}, {k: 'nova', cd: 2.2, r: 280, dmg: 50, st: {frz: 2}, shards: 10, sdmg: 24}], 'Cryo Core'));
defFus('frozenbolt', 'frost', 'lightning', 'Frozen Lightning', 'i_lightning', '#a8f0ff', 'rare',
  mkF('Lightning strikes that freeze zombies in place.', [{k: 'zap', cd: 1.7, n: 2, chain: 3, dmg: 34, st: {frz: 1.3}}]),
  mkF('Four freezing bolts that explode into ice, plus giant frost blasts.', [{k: 'zap', cd: 1.3, n: 4, chain: 4, dmg: 48, nova: 130, st: {frz: 1.6}}, {k: 'nova', cd: 3, r: 220, dmg: 40, st: {frz: 1.5}}], 'Shatter Storm'));
defFus('thunderspears', 'lightning', 'orbit', 'Thunder Spears', 'i_orbit_spears', '#aaf0ff', 'rare',
  mkF('Spinning blades that zap the nearest zombie.', [{k: 'orbit', n: 3, grow: 1, rad: 105, spd: 3, dmg: 18, zap: {cd: .8, dmg: 24, chain: 2}}]),
  mkF('Eight crackling blades that chain lightning.', [{k: 'orbit', n: 6, grow: 1, rad: 150, spd: 3.6, dmg: 28, zap: {cd: .5, dmg: 34, chain: 3}}], 'Tempest Blades'));
defFus('napalm', 'toxic', 'fireball', 'Napalm', 'i_toxic_cloud', '#ff9a2a', 'rare',
  mkF('Burning poison clouds.', [{k: 'cloud', cd: 5, n: 1, r: 130, dur: 5, dps: 24, st: {fire: 1, psn: 1}}]),
  mkF('Three huge fire clouds plus a rain of fire.', [{k: 'cloud', cd: 4, n: 3, r: 150, dur: 6, dps: 34, st: {fire: 1, psn: 1}}, {k: 'rain', cd: 3, n: 3, r: 100, dmg: 90, delay: .7, st: {fire: 1}}], 'Firestorm'));
defFus('singularity', 'meteor', 'gravity', 'Singularity Strike', 'i_perk_magnet', '#b07bff', 'epic',
  mkF('Pulls the horde into a ball, then detonates it.', [{k: 'pull', cd: 8, dur: 2.2, r: 240, pull: 260, dps: 10, end: {r: 220, dmg: 240}}]),
  mkF('A massive well with giant blasts and falling meteors.', [{k: 'pull', cd: 6, dur: 3, r: 320, pull: 340, dps: 30, end: {r: 300, dmg: 420}}, {k: 'rain', cd: 4, n: 2, r: 130, dmg: 140, delay: .8}], 'Event Horizon'));
defFus('orbitalstrike', 'drones', 'meteor', 'Orbital Strike', 'i_drone', '#ffb27a', 'epic',
  mkF('Drones that call small meteors down on zombies.', [{k: 'orbit', n: 2, grow: 1, rad: 100, spd: 2.2, dmg: 0, kind: 'drone', shoot: {cd: 1.6, dmg: 20, strike: {r: 95, dmg: 70}}}]),
  mkF('Four drones that call down heavy bombardment.', [{k: 'orbit', n: 4, grow: 1, rad: 115, spd: 2.4, dmg: 0, kind: 'drone', shoot: {cd: 1, dmg: 30, strike: {r: 120, dmg: 110}}}], 'Death From Above'));
defFus('chakramhalo', 'boomerang', 'orbit', 'Chakram Halo', 'i_boomerang_blade', '#9fe8ff', 'rare',
  mkF('A big fast ring of blades.', [{k: 'orbit', n: 5, grow: 1, rad: 150, spd: 4, dmg: 26}]),
  mkF('Eight whirling blades plus thrown chakrams.', [{k: 'orbit', n: 8, grow: 1, rad: 190, spd: 5, dmg: 40}, {k: 'shot', cd: 2.5, n: 4, aim: 'around', dmg: 40, spd: 480, life: 1.6, pierce: 99, ret: 1}], 'Whirling Blades'));
defFus('plagueroad', 'trail', 'toxic', 'Plague Road', 'i_fire_trail', '#8cff4a', 'rare',
  mkF('You leave a poisonous trail behind you.', [{k: 'trail', r: 60, dur: 4, dps: 22, st: {psn: 2}}]),
  mkF('A toxic highway with plague clouds.', [{k: 'trail', r: 85, dur: 5, dps: 34, st: {psn: 2}}, {k: 'cloud', cd: 5, n: 2, r: 120, dur: 4, dps: 22, pl: 1}], 'Death Highway'));
defFus('soulvortex', 'voodoo', 'gravity', 'Soul Vortex', 'i_skull', '#c77bff', 'epic',
  mkF('A well that curses everything it pulls in.', [{k: 'pull', cd: 7, dur: 3, r: 230, pull: 200, dps: 10, curse: {dur: 4, dps: 10, on: {r: 90, dmg: 50}}}]),
  mkF('A huge soul storm. Cursed zombies explode everywhere.', [{k: 'pull', cd: 6, dur: 4, r: 300, pull: 280, dps: 20, curse: {dur: 5, dps: 16, on: {r: 120, dmg: 90}}}], 'Soul Storm'));
defFus('cursedaura', 'aura', 'voodoo', 'Cursed Aura', 'i_shield_ring', '#ff7ac0', 'rare',
  mkF('Everything inside your aura gets cursed.', [{k: 'aura', r: 150, dps: 12, curse: {dur: 3, dps: 10, on: {r: 80, dmg: 40}}}]),
  mkF('A big doom aura that curses and drains life.', [{k: 'aura', r: 220, dps: 22, heal: 2, curse: {dur: 3, dps: 14, on: {r: 110, dmg: 80}}}], 'Doom Aura'));
defFus('stormchakram', 'boomerang', 'lightning', 'Storm Chakram', 'i_boomerang_blade', '#c8f0ff', 'rare',
  mkF('A boomerang that crackles with lightning.', [{k: 'shot', cd: 1.6, n: 1, dmg: 40, spd: 520, pierce: 99, ret: 1, life: 1.5, orb: {r: 170, cd: .3, dmg: 22, chain: 2}}]),
  mkF('Three storm chakrams in every direction.', [{k: 'shot', cd: 1.8, n: 3, aim: 'around', dmg: 46, spd: 520, pierce: 99, ret: 1, life: 1.6, orb: {r: 190, cd: .25, dmg: 30, chain: 3}}], 'Tempest Rang'));
defFus('teslaswarm', 'drones', 'lightning', 'Tesla Swarm', 'i_drone', '#9fd8ff', 'rare',
  mkF('Drones that shoot chain lightning.', [{k: 'orbit', n: 2, grow: 1, rad: 100, spd: 2.2, dmg: 0, kind: 'drone', shoot: {cd: .7, dmg: 24, chain: 3}}]),
  mkF('Five drones raining chain lightning.', [{k: 'orbit', n: 5, grow: 1, rad: 120, spd: 2.6, dmg: 0, kind: 'drone', shoot: {cd: .45, dmg: 32, chain: 4}}], 'Tesla Storm'));
defFus('dragonwake', 'trail', 'fireball', 'Dragon Wake', 'i_fire_trail', '#ff6a2a', 'rare',
  mkF('A burning trail plus fireballs.', [{k: 'trail', r: 50, dur: 3, dps: 22, st: {fire: 1}}, {k: 'shot', cd: 1.4, n: 2, spread: .6, dmg: 44, spd: 560, boom: 100, st: {fire: 1}, size: 1.1}]),
  mkF('A wide inferno trail and fireball barrages.', [{k: 'trail', r: 80, dur: 4, dps: 34, st: {fire: 1}}, {k: 'shot', cd: 1, n: 4, spread: 1, dmg: 56, spd: 560, boom: 120, st: {fire: 1}, size: 1.2}], 'Dragon Trail'));
defFus('plaguevortex', 'toxic', 'gravity', 'Plague Vortex', 'i_toxic_cloud', '#a5ff6a', 'epic',
  mkF('A poison well that pulls zombies in.', [{k: 'pull', cd: 8, dur: 3.5, r: 240, pull: 200, dps: 20, st: {psn: 2}}, {k: 'cloud', cd: 8, n: 1, r: 140, dur: 4, dps: 20}]),
  mkF('A huge plague vortex that keeps spawning new clouds.', [{k: 'pull', cd: 6, dur: 4.5, r: 320, pull: 300, dps: 34, st: {psn: 2}}, {k: 'cloud', cd: 4, n: 3, r: 140, dur: 5, dps: 28, pl: 1}], 'Pandemic'));
defFus('icecomet', 'frost', 'meteor', 'Ice Comet', 'i_meteor', '#8fe0ff', 'rare',
  mkF('Meteors that freeze everything they hit.', [{k: 'rain', cd: 4.5, n: 2, r: 130, dmg: 110, delay: .75, st: {frz: 1.6}}]),
  mkF('Giant ice comets and a freezing shockwave.', [{k: 'rain', cd: 3.5, n: 4, r: 170, dmg: 190, delay: .75, st: {frz: 2.2}}, {k: 'nova', cd: 5, r: 240, dmg: 60, st: {frz: 2}}], 'Glacier Impact'));
for (const k in ABIL) if (ABIL[k].fus) { ABIL[k].d = () => ABIL[k].forms.base.d; }

// ---------------------------------------------------------------- round 2: helper sprites, rune mines, unique evolution effects
newSpell('familiar', 'Familiar', 'i_drone', '#ffe08a', 'uncommon', 450, [{k: 'minion', n: 1, grow: 1, rad: 90, cd: .9, dmg: 30, pierce: 0}], 'A little helper sprite follows you and shoots the nearest zombie on its own.', [
  ['Sprite Pack', 'More helper sprites.', 600, {n: 2, dm: 1}], ['Fire Imp', 'Its shots explode.', 800, {dm: 1.5}], ['Fairy Swarm', 'A swarm of tiny, fast helpers.', 1000, {n: 4, cd: .6, dm: .6}]]);
newSpell('runemines', 'Rune Mines', 'i_toxic_cloud', '#ff9bd6', 'uncommon', 500, [{k: 'mine', cd: 1.8, max: 6, r: 125, dmg: 110, st: {stun: .6}}], 'You drop glowing runes. When a zombie steps on one it blows up.', [
  ['Cluster Runes', 'More mines, faster.', 600, {cd: .6, dm: 1.1}], ['Mega Runes', 'Huge, brutal explosions.', 800, {r: 1.5, dm: 2}], ['Shock Runes', 'Mines also chain lightning.', 1000, {dm: 1.2}]]);
const evoAdd = (k, q, parts) => { ABIL[k].forms[q].parts.push(...parts); };
evoAdd('familiar', 'B', [{k: 'minion', n: 0, rad: 90}]); ABIL.familiar.forms.B.parts[0].boom = 90;
ABIL.familiar.forms.A.parts[0].home = 1; ABIL.familiar.forms.C.parts[0].pierce = 1; ABIL.familiar.forms.B.parts.pop();
evoAdd('runemines', 'C', [{k: 'zap', cd: 2.5, n: 1, chain: 3, dmg: 40, range: 420}]);
ABIL.runemines.forms.C.parts[0].chain = 3;
// unique extras: every evolution path now adds a real new effect, not just bigger numbers
evoAdd('armageddon', 'A', [{k: 'cloud', cd: 9, n: 3, r: 90, dur: 4, dps: 30, scatter: 360, st: {fire: 1}}]);
evoAdd('armageddon', 'B', [{k: 'nova', cd: 6, r: 320, dmg: 90, kb: 3, st: {fire: 1}}]);
evoAdd('armageddon', 'C', [{k: 'zap', cd: 1.6, n: 2, chain: 2, dmg: 45, range: 500}]);
evoAdd('tsunami', 'A', [{k: 'cloud', cd: 7, n: 1, r: 150, dur: 4, dps: 18, st: {slow: 2}}]);
evoAdd('tsunami', 'B', [{k: 'pull', cd: 9, at: 'player', r: 260, dur: 2.5, pull: 150, dps: 22, end: {r: 220, dmg: 120}}]);
evoAdd('tsunami', 'C', [{k: 'rain', cd: 4, n: 3, r: 90, dmg: 90, delay: .6, scatter: 380, st: {stun: .6}}]);
evoAdd('shield', 'A', [{k: 'orbit', n: 3, rad: 95, spd: 3.4, dmg: 22, kind: 'staff'}]);
evoAdd('shield', 'B', [{k: 'shot', cd: 1.6, n: 6, aim: 'around', dmg: 40, spd: 420, life: 1, pierce: 2, col: 'rgba(120,220,255,1)'}]);
evoAdd('shield', 'C', [{k: 'mine', cd: 4, max: 4, r: 130, dmg: 60}]);
evoAdd('cyclone', 'A', [{k: 'pull', cd: 8, at: 'player', r: 280, dur: 2, pull: 190, dps: 30}]);
evoAdd('cyclone', 'B', [{k: 'cloud', cd: 6, n: 2, r: 100, dur: 3.5, dps: 28, scatter: 260, st: {slow: 2}}]);
evoAdd('cyclone', 'C', [{k: 'shot', cd: 2.2, n: 3, dmg: 40, spd: 520, pierce: 3, home: 1, col: 'rgba(210,250,255,1)'}]);
evoAdd('electrozone', 'A', [{k: 'zap', cd: 1.8, n: 2, chain: 3, dmg: 36, range: 400}]);
evoAdd('electrozone', 'B', [{k: 'rain', cd: 3.5, n: 2, r: 80, dmg: 80, delay: .4, scatter: 300, st: {stun: .5}}]);
evoAdd('electrozone', 'C', [{k: 'minion', n: 2, rad: 70, cd: .8, dmg: 20}]);
evoAdd('lava', 'A', [{k: 'trail', r: 38, dur: 2.2, dps: 26, st: {fire: 1}}]);
evoAdd('lava', 'B', [{k: 'rain', cd: 6, n: 3, r: 110, dmg: 110, delay: .7, scatter: 340, st: {fire: 1}}]);
evoAdd('lava', 'C', [{k: 'nova', cd: 5, r: 240, dmg: 70, kb: 2, st: {fire: 1}}]);
evoAdd('circle', 'A', [{k: 'curse', cd: 6, n: 4, dur: 4, dps: 22}]);
evoAdd('circle', 'B', [{k: 'pull', cd: 8, at: 'player', r: 300, dur: 2.5, pull: 120, dps: 26}]);
evoAdd('circle', 'C', [{k: 'orbit', n: 2, rad: 110, spd: 2.6, dmg: 24, kind: 'staff', shoot: {cd: 1.2, dmg: 22, n: 2}}]);
evoAdd('spirit', 'A', [{k: 'minion', n: 2, rad: 100, cd: .9, dmg: 22}]);
evoAdd('spirit', 'B', [{k: 'nova', cd: 4, r: 200, dmg: 60, kb: 2}]);
evoAdd('spirit', 'C', [{k: 'curse', cd: 5, n: 3, dur: 4, dps: 18}]);
evoAdd('satellite', 'A', [{k: 'zap', cd: 1.5, n: 1, chain: 3, dmg: 40, range: 380}]);
evoAdd('satellite', 'B', [{k: 'nova', cd: 4.5, r: 210, dmg: 70, kb: 2.4}]);
evoAdd('satellite', 'C', [{k: 'shot', cd: 2, n: 3, aim: 'around', dmg: 30, spd: 380, life: 1.2, pierce: 1, col: 'rgba(255,220,120,1)'}]);
evoAdd('arcaneray', 'A', [{k: 'rain', cd: 4, n: 2, r: 80, dmg: 100, delay: .5, st: {stun: .6}}]);
evoAdd('arcaneray', 'B', [{k: 'cloud', cd: 7, n: 1, r: 120, dur: 4, dps: 40}]);
evoAdd('arcaneray', 'C', [{k: 'minion', n: 2, rad: 80, cd: 1, dmg: 26, pierce: 1}]);
evoAdd('energybolt', 'A', [{k: 'shot', cd: 2.2, n: 6, aim: 'around', dmg: 20, spd: 520, life: 1.1, pierce: 1, col: 'rgba(130,255,190,1)'}]);
evoAdd('energybolt', 'B', [{k: 'shot', cd: 2.8, n: 1, dmg: 90, spd: 460, size: 2, pierce: 8, boom: 110, col: 'rgba(160,255,210,1)'}]);
evoAdd('energybolt', 'C', [{k: 'minion', n: 2, rad: 80, cd: .8, dmg: 16}]);
evoAdd('thunderstorm', 'A', [{k: 'zap', cd: 1.4, n: 2, chain: 4, dmg: 50, range: 480}]);
evoAdd('thunderstorm', 'B', [{k: 'cloud', cd: 6, n: 2, r: 110, dur: 4, dps: 34, scatter: 300, st: {stun: .25}}]);
evoAdd('thunderstorm', 'C', [{k: 'nova', cd: 4, r: 230, dmg: 80, kb: 1.6, st: {stun: .5}}]);
evoAdd('blizzard', 'A', [{k: 'nova', cd: 5, r: 260, dmg: 60, st: {frz: 1.8}}]);
evoAdd('blizzard', 'B', [{k: 'cloud', cd: 5, n: 2, r: 110, dur: 4.5, dps: 26, scatter: 300, st: {slow: 3}}]);
evoAdd('blizzard', 'C', [{k: 'mine', cd: 3, max: 5, r: 130, dmg: 80, st: {frz: 1.5}}]);
// ---- 8 new fusions (merge two spells at Lv 3+)
defFus('orbitalbomb', 'armageddon', 'thunderstorm', 'Orbital Bombing', 'i_meteor', '#ffb04a', 'epic',
  mkF('Meteors and lightning crash down together all over the screen.', [{k: 'rain', cd: 8, n: 8, grow: 2, r: 110, dmg: 150, delay: .6, scatter: 520, st: {fire: 1}}, {k: 'rain', cd: 3, n: 3, r: 70, dmg: 80, delay: .35, scatter: 460, st: {stun: .5}}]),
  mkF('A relentless orbital barrage with huge blasts.', [{k: 'rain', cd: 5, n: 10, grow: 2, r: 140, dmg: 210, delay: .55, scatter: 560, st: {fire: 1}}, {k: 'rain', cd: 2, n: 4, r: 80, dmg: 100, delay: .3, scatter: 480, st: {stun: .6}}, {k: 'nova', cd: 6, r: 320, dmg: 100, kb: 2.5}], 'Orbital Annihilation'));
defFus('glacialbulwark', 'shield', 'frost', 'Glacial Bulwark', 'i_shield_ring', '#9fe8ff', 'rare',
  mkF('An icy ward that freezes anything that touches it.', [{k: 'aura', r: 110, dps: 30, st: {frz: .8}}, {k: 'nova', cd: 3.2, r: 190, dmg: 36, kb: 2, st: {frz: 1.2}}]),
  mkF('Ice spikes shatter outward in a frozen fortress.', [{k: 'aura', r: 150, dps: 44, st: {frz: 1}}, {k: 'nova', cd: 2.4, r: 250, dmg: 64, kb: 2.4, st: {frz: 1.8}}, {k: 'shot', cd: 2, n: 8, aim: 'around', dmg: 40, spd: 380, life: 1, pierce: 2, col: 'rgba(160,235,255,1)'}], 'Frozen Fortress'));
defFus('firenado', 'cyclone', 'lava', 'Firenado', 'i_fire_trail', '#ff7a2a', 'rare',
  mkF('Burning twisters spin out and leave fire behind.', [{k: 'shot', cd: 2.2, n: 5, grow: 1, aim: 'around', dmg: 34, spd: 230, life: 3, size: 1.4, pierce: 99, st: {fire: 1}, trail: {r: 40, dur: 2, dps: 22, st: {fire: 1}}, col: 'rgba(255,150,70,1)'}]),
  mkF('A ring of flame tornadoes and burning ground.', [{k: 'shot', cd: 1.6, n: 8, grow: 1, aim: 'around', dmg: 50, spd: 250, life: 3.2, size: 1.6, pierce: 99, st: {fire: 1}, trail: {r: 46, dur: 2.5, dps: 30, st: {fire: 1}}, col: 'rgba(255,130,50,1)'}, {k: 'cloud', cd: 5, n: 2, r: 110, dur: 5, dps: 34, scatter: 300, st: {fire: 1}}], 'Inferno Tornado'));
defFus('teslamines', 'runemines', 'electrozone', 'Tesla Mines', 'i_lightning', '#8fe0ff', 'rare',
  mkF('Mines that zap nearby zombies when they blow.', [{k: 'mine', cd: 1.6, max: 6, r: 130, dmg: 100, chain: 3, st: {stun: .8}}, {k: 'cloud', cd: 6, n: 1, r: 110, dur: 4, dps: 22, st: {stun: .25}}]),
  mkF('A minefield that chains lightning across the screen.', [{k: 'mine', cd: .9, max: 9, r: 150, dmg: 150, chain: 5, st: {stun: 1}}, {k: 'zap', cd: 1.6, n: 2, chain: 4, dmg: 60, range: 460}], 'Storm Minefield'));
defFus('spiritlegion', 'spirit', 'satellite', 'Spirit Legion', 'i_drone', '#9ffcd0', 'rare',
  mkF('Spirits and crystals fight together around you.', [{k: 'orbit', n: 4, grow: 1, rad: 120, spd: 2.6, dmg: 24, kind: 'staff', shoot: {cd: 1, dmg: 26, n: 3}}, {k: 'minion', n: 2, grow: 1, rad: 90, cd: .9, dmg: 22}]),
  mkF('A legion of spirits swarms and shoots without rest.', [{k: 'orbit', n: 6, grow: 1, rad: 130, spd: 3, dmg: 34, kind: 'staff', shoot: {cd: .7, dmg: 34, n: 4}}, {k: 'minion', n: 5, grow: 1, rad: 100, cd: .6, dmg: 28, pierce: 1}], 'Ghost Army'));
defFus('arcanebarrage', 'arcaneray', 'energybolt', 'Arcane Barrage', 'i_lightning', '#7bffe0', 'rare',
  mkF('Beams and bolts hammer the horde together.', [{k: 'zap', cd: 1, n: 2, chain: 2, dmg: 90, range: 540}, {k: 'shot', cd: .5, n: 2, dmg: 28, spd: 680, pierce: 2, col: 'rgba(130,255,220,1)'}]),
  mkF('A nonstop wall of piercing arcane power.', [{k: 'zap', cd: .7, n: 4, chain: 3, dmg: 120, range: 560}, {k: 'shot', cd: .35, n: 4, aim: 'around', dmg: 36, spd: 700, pierce: 4, col: 'rgba(150,255,230,1)'}], 'Arcane Overload'));
defFus('winterrealm', 'blizzard', 'circle', 'Winter Realm', 'i_frost_nova', '#cfeaff', 'epic',
  mkF('A giant frozen circle with ice raining inside.', [{k: 'cloud', cd: 6, n: 1, r: 230, dur: 6, dps: 28, st: {frz: 1}}, {k: 'rain', cd: 1.8, n: 4, r: 80, dmg: 50, delay: .3, scatter: 300, st: {slow: 3}}]),
  mkF('The whole screen freezes and shatters.', [{k: 'cloud', cd: 4, n: 2, r: 280, dur: 6, dps: 42, scatter: 200, st: {frz: 1.4}}, {k: 'rain', cd: 1, n: 5, r: 100, dmg: 90, delay: .25, scatter: 420, st: {frz: 1.2}}, {k: 'nova', cd: 5, r: 340, dmg: 120, kb: 2, st: {frz: 2}}], 'Eternal Winter'));
defFus('phoenixfamiliar', 'familiar', 'fireball', 'Phoenix', 'i_ammo_fire', '#ff9a3a', 'epic',
  mkF('A fiery helper that bursts into flames on every target.', [{k: 'minion', n: 2, grow: 1, rad: 100, cd: .7, dmg: 40, boom: 100, st: {fire: 1}}, {k: 'shot', cd: 1.6, n: 1, dmg: 70, spd: 460, boom: 130, st: {fire: 1}, col: 'rgba(255,150,60,1)'}]),
  mkF('Phoenix flock raining fire over the horde.', [{k: 'minion', n: 4, grow: 1, rad: 120, cd: .5, dmg: 60, boom: 120, st: {fire: 1}}, {k: 'rain', cd: 4, n: 4, r: 100, dmg: 130, delay: .6, scatter: 380, st: {fire: 1}}], 'Phoenix Rising'));
for (const k in ABIL) if (ABIL[k].fus) { ABIL[k].d = () => ABIL[k].forms.base.d; }

// ---------------------------------------------------------------- engine
let PR = [], GZ = [], GW = [], ORB = [], MIN = [], MINE = [];
const abilReset = () => { PR = []; GZ = []; GW = []; ORB = []; MIN = []; MINE = []; };
const formOf = k => { const q = evo[k]; return q ? ABIL[k].forms[q] : ABIL[k].forms.base; };
const effL = k => evo[k] ? Math.max(1, ab[k] - 2) : ab[k];
const abName = k => formOf(k).nm || ABIL[k].nm;
const healP = a => { P.hp = Math.min(P.max, P.hp + a); };
function applySt(z, s) {
  if (!s) return;
  if (s.fire) { z.burn = Math.max(z.burn || 0, 2.2 * s.fire); z.burnD = Math.max(z.burnD || 0, 9); }
  if (s.psn) { z.psn = Math.max(z.psn || 0, 2.5 * s.psn); z.psnD = Math.max(z.psnD || 0, 7); }
  if (s.slow) z.slow = Math.max(z.slow || 0, s.slow);
  if (s.frz) z.frz = Math.max(z.frz || 0, s.frz);
  if (s.stun) z.stun = Math.max(z.stun || 0, s.stun);
}
function hitZ(z, dmg, st, kx, ky, quiet) { if (z.dead) return; applySt(z, st); zHit(z, dmg, kx || 0, ky || 0, quiet ? 'nt' : ''); }
function stBlast(x, y, r, st) { if (!st) return; for (const z of Zs) if (!z.dead && (z.x - x) ** 2 + (z.y - y) ** 2 < r * r) applySt(z, st); }
function boomAt(x, y, r, dmg, st) { boom(x, y, r, dmg, {small: r < 150, big: r >= 150, hurtP: false}); stBlast(x, y, r, st); }
function curseZ(z, c, mm, L) { if (z.cuP || z.dead) return; z.cu = c.dur; z.cuT = 0; z.cuP = {dps: (c.dps || 10) * mm * (1 + .22 * (L - 1)), on: c.on && {r: c.on.r, dmg: c.on.dmg * mm}, spread: c.spread, doom: c.doom && c.doom * mm, heal: c.heal, c, mm, L}; }
function curseDeath(z) {
  const c = z.cuP; z.cuP = null; if (c.on) boomAt(z.x, z.y, c.on.r, c.on.dmg);
  if (c.spread) { let n = 0; for (const o of Zs) { if (o.dead || o.cuP || n >= 2) continue; if ((o.x - z.x) ** 2 + (o.y - z.y) ** 2 < c.spread * c.spread) { curseZ(o, c.c, c.mm, c.L); n++; } } }
  fx({k: 'glow', x: z.x, y: z.y - 30, s: 140, d: .3, col: 'rgba(255,90,170,1)'});
}
function curseTick(dt) {
  for (const z of Zs) {
    if (z.dead || !z.cuP) continue; z.cu -= dt; z.cuT -= dt;
    if (z.cuT <= 0) { z.cuT = .25; hitZ(z, z.cuP.dps * .25, null, 0, 0, true); if (z.dead) continue; if (z.cuP.heal) healP(z.cuP.heal); fx({k: 'glow', x: z.x, y: z.y - 60, s: 46, d: .3, col: 'rgba(255,90,170,1)'}); }
    if (z.cu <= 0) { const c = z.cuP; z.cuP = null; if (c.doom) { fx({k: 'glow', x: z.x, y: z.y - 30, s: 200, d: .35, col: 'rgba(255,60,120,1)'}); hitZ(z, c.doom, null, 0, 0); } }
  }
}
function runPart(k, i, p, L, mm, A, dt) {
  const key = k + i, ls = 1 + .22 * (L - 1), dm = (p.dmg || 0) * mm * ls, cd = (p.cd || 1) * (1 - .06 * (L - 1)) * AR.cd, rr = (p.r || 0) * (1 + .05 * (L - 1)) * AR.size;
  const n = (p.n || 1) + AR.num + Math.floor((L - 1) * (p.grow || 0) / (p.k === 'orbit' ? 1 : 2));
  const cdOK = (kk, c) => { abT[kk] = (abT[kk] == null ? Math.min(c, 1) : abT[kk]) - dt; if (abT[kk] <= 0) { abT[kk] = c; return true; } return false; };
  switch (p.k) {
    case 'zap': {
      if (!cdOK(key, cd)) break; const seen = new Set(), ch = (p.chain || 2) + (L - 1) * (p.cg || 0) | 0; let any = false;
      for (let s = 0; s < n; s++) {
        let z = nearestZ(P.x, P.y, p.range || 480, seen), px = P.x, py = P.y - 60;
        for (let c = 0; c < ch && z; c++) { seen.add(z); any = true; fx({k: 'bolt', x1: px, y1: py, x2: z.x, y2: z.y - 30, d: p.quiet ? .14 : .28}); hitZ(z, dm, p.st, 0, 0, p.quiet); sparks(z.x, z.y - 30, p.quiet ? 2 : 6, 'rgba(255,240,120,1)', 220); if (p.nova) for (const o of Zs) if (!o.dead && o !== z && (o.x - z.x) ** 2 + (o.y - z.y) ** 2 < p.nova * p.nova) hitZ(o, dm * .4, p.st, 0, 0, true); px = z.x; py = z.y - 30; z = nearestZ(px, py, 260, seen); }
      }
      if (any && !p.quiet) sfx('zap', .8); break;
    }
    case 'orbit': {
      abT[key + 'a'] = (abT[key + 'a'] || 0) + dt * p.spd; const rad = p.rad * 1.4 * (1 + .05 * (L - 1)) * (p.wob ? 1 + p.wob * Math.sin(G.t * 2.2) : 1), os = [];
      for (let q = 0; q < n; q++) { const a = abT[key + 'a'] + q / n * 6.283, o = {x: P.x + Math.cos(a) * rad, y: P.y - 30 + Math.sin(a) * rad * .8, a, kind: p.kind || 'blade', c: A.c}; os.push(o); ORB.push(o); }
      if (dm > 0) for (const o of os) for (const z of Zs) { if (z.dead || z.hitT > 0) continue; if ((z.x - o.x) ** 2 + (z.y - 26 - o.y) ** 2 < (z.r + 16) ** 2) { hitZ(z, dm, p.st, Math.cos(o.a + 1.57) * 140, Math.sin(o.a + 1.57) * 100); z.hitT = p.hit || .35; sparks(o.x, o.y, 3, A.rgba, 180); sfx('ping', .4); } }
      const sh = p.shoot || p.zap;
      if (sh && cdOK(key + 's', sh.cd * (1 - .06 * (L - 1)))) {
        const sd = sh.dmg * mm * ls, used = new Set(); let shots = 0;
        for (const o of os) { if (shots >= (sh.n || 6)) break; const z = nearestZ(o.x, o.y, 440, used); if (!z) continue; used.add(z); shots++;
          fx({k: 'bolt', x1: o.x, y1: o.y, x2: z.x, y2: z.y - 30, d: .16}); hitZ(z, sd, p.st, 0, 0, true);
          if (sh.chain) shockArc(z, sd * .6, sh.chain, 200); if (sh.boom) boomAt(z.x, z.y, sh.boom, sd * .8); if (sh.strike) meteors.push({x: z.x, y: z.y, t: 0, d: .6, r: sh.strike.r, dm: sh.strike.dmg * mm * ls}); }
        if (shots) sfx('ping', .3);
      }
      break;
    }
    case 'aura': {
      window.AURA_NOW = Math.max(window.AURA_NOW || 0, rr); const tk = p.tick || .25; if (cdOK(key + 'vis', 1.6)) fx({k: 'ring', x: P.x, y: P.y, r0: rr * .96, r1: rr * 1.0, d: .9, col: hexA(A.c, .28), w: 2}); if (!cdOK(key, tk)) break;
      for (const z of Zs) if (!z.dead && (z.x - P.x) ** 2 + (z.y - P.y) ** 2 < rr * rr) { hitZ(z, p.dps * tk * mm * ls, p.st, 0, 0, true); if (p.curse) curseZ(z, p.curse, mm, L); if (p.heal) healP(p.heal * tk); }
      if (Math.random() < .4) fx({k: 'glow', x: P.x, y: P.y - 20, s: rr * 2, d: .3, col: hexA(A.c, 1)});
      break;
    }
    case 'nova': {
      if (!cdOK(key, cd)) break; fx({k: 'ring', x: P.x, y: P.y, r0: 20, r1: rr, d: .6, col: hexA(A.c, .9), w: 6}); fx({k: 'glow', x: P.x, y: P.y - 20, s: rr * 2.4, d: .5, col: hexA(A.c, 1)}); fx({k: 'sprk', x: P.x, y: P.y, d: .6, img: 'magic_circle_b', s: rr * 2, rot: 0, add: 1}); sfx('plasma', .6);
      for (const z of Zs) if (!z.dead && (z.x - P.x) ** 2 + (z.y - P.y) ** 2 < rr * rr) hitZ(z, dm, p.st, (z.x - P.x) * (p.kb || .8), (z.y - P.y) * (p.kb || .8));
      if (p.shards) for (let q = 0; q < p.shards; q++) { const a = q / p.shards * 6.283; bullets.push({x: P.x, y: P.y - 38, vx: Math.cos(a) * 620, vy: Math.sin(a) * 620, dmg: p.sdmg * mm * ls, life: .55, pierce: 2, am: 'frost', lv: 2, col: hexA(A.c, 1), hit: null}); }
      break;
    }
    case 'shot': {
      if (!cdOK(key, cd)) break; const tz = nearestZ(P.x, P.y, 520), base = tz ? Math.atan2(tz.y - 26 - (P.y - 38), tz.x - P.x) : R(0, 6.283);
      for (let q = 0; q < n && PR.length < 240; q++) { const a = p.aim === 'around' ? base + q / n * 6.283 : base + (n > 1 ? (q / (n - 1) - .5) * (p.spread || .4) : 0), sp = p.spd * R(.97, 1.03);
        PR.push({x: P.x, y: P.y - 38, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, sp, t: 0, life: p.life || 1.6, dmg: dm, pierce: p.pierce || 0, hit: new Set(), boom: p.boom, home: p.home, st: p.st, col: p.col || A.rgba, size: p.size || 1, ret: p.ret, orb: p.orb, ot: .1, trail: p.trail, tt: 0, mm, ls, k, rev: false}); }
      sfx(p.ret ? 'ping' : 'shot', .4); break;
    }
    case 'rain': {
      if (!cdOK(key, cd)) break; const sc = p.scatter;
      for (let q = 0; q < n; q++) { let x, y; if (sc) { x = P.x + R(-sc, sc); y = P.y + R(-sc * .7, sc * .7); } else { const z = Zs.length ? Zs[(Math.random() * Zs.length) | 0] : null; x = z ? z.x : P.x + R(-300, 300); y = z ? z.y : P.y + R(-200, 200); }
        x = clamp(x, 50, WW - 50); y = clamp(y, 50, WW - 50); meteors.push({x, y, t: -q * .12, d: p.delay || .75, r: rr, dm: dm, st: p.st});
        if (p.ring) for (let j = 0; j < p.ring.n; j++) { const a = j / p.ring.n * 6.283 + .3; meteors.push({x: clamp(x + Math.cos(a) * p.ring.rad, 50, WW - 50), y: clamp(y + Math.sin(a) * p.ring.rad * .8, 50, WW - 50), t: -.15 - j * .1, d: .8, r: p.ring.r, dm: p.ring.dmg * mm}); } }
      sfx('alarm', .4); break;
    }
    case 'cloud': {
      if (!cdOK(key, cd)) break; const used = new Set();
      for (let q = 0; q < n && clouds.length < 16; q++) { let x, y; if (p.scatter) { x = P.x + R(-p.scatter, p.scatter); y = P.y + R(-p.scatter * .7, p.scatter * .7); } else { const z = nearestZ(P.x, P.y, 380, used); if (z) used.add(z); x = z ? z.x : P.x + P.flip * 120 * (q + 1); y = z ? z.y : P.y; }
        clouds.push({x, y, r: rr, t: 0, d: p.dur, dps: p.dps * mm * ls, st: p.st, pl: p.pl, col: A.c}); }
      sfx('spit', .6); break;
    }
    case 'trail': {
      const lx = abT[key + 'x'], ly = abT[key + 'y']; if (lx == null || (lx - P.x) ** 2 + (ly - P.y) ** 2 > 20 * 20) { abT[key + 'x'] = P.x; abT[key + 'y'] = P.y; if (lx != null && GZ.length < 150) GZ.push({x: P.x, y: P.y + 10, r: rr, t: 0, d: p.dur, dps: p.dps * mm * ls * .62, st: p.st, col: A.rgba, tk: 0}); }
      break;
    }
    case 'pull': {
      if (!cdOK(key, cd)) break; let x = P.x, y = P.y; if (p.at !== 'player') { const z = nearestZ(P.x, P.y, 420); if (z) { x = z.x; y = z.y; } else { x = P.x + P.flip * 160; } }
      if (GW.length < 8) GW.push({x, y, r: rr, t: 0, dur: p.dur, pull: p.pull, dps: p.dps * mm * ls, st: p.st, end: p.end && {r: p.end.r, dmg: p.end.dmg * mm * ls}, curse: p.curse, mm, L, col: A.c, tk: 0}); sfx('alarm', .4); break;
    }
    case 'minion': {
      const have0 = MIN.filter(m => m.key === key).length; if (have0 < n && MIN.length < 14 && cdOK(key + 'sm', 1.8)) { const q = have0; MIN.push({key, k, q, x: P.x, y: P.y - 40, t: R(0, 3), cd: .8, born: 0, chg: 0}); fx({k: 'ring', x: P.x, y: P.y - 50, r0: 10, r1: 70, d: .45, col: hexA(A.c, .8), w: 4}); fx({k: 'glow', x: P.x, y: P.y - 50, s: 120, d: .45, col: hexA(A.c, 1)}); sfx('level', .25); }
      for (const m of MIN) { if (m.key !== key) continue; m.p = p; m.dm = dm; m.mm = mm; m.col = A.c; m.n = n; m.cdv = cd; }
      break;
    }
    case 'mine': {
      if (!cdOK(key, cd)) break; if (MINE.length < (p.max || 6)) { MINE.push({x: P.x + R(-24, 24), y: P.y + R(4, 20), t: 0, r: rr, dm: dm, st: p.st, col: A.c, chain: p.chain, k}); sfx('beep', .3); } break;
    }
    case 'curse': {
      if (!cdOK(key, cd)) break; let c = 0; for (const z of Zs) { if (c >= n) break; if (z.dead || z.cuP || (z.x - P.x) ** 2 + (z.y - P.y) ** 2 > 460 * 460) continue; curseZ(z, p, mm, L); c++; fx({k: 'glow', x: z.x, y: z.y - 40, s: 110, d: .35, col: 'rgba(255,90,170,1)'}); }
      if (c) sfx('spit', .5); break;
    }
  }
}
function updateProj(dt) {
  for (let i = PR.length - 1; i >= 0; i--) {
    const b = PR[i]; b.t += dt; let dead = false;
    if (b.home) { const t = nearestZ(b.x, b.y, 420); if (t) { const ta = Math.atan2(t.y - 26 - b.y, t.x - b.x), ca = Math.atan2(b.vy, b.vx); let d = ta - ca; while (d > 3.14159) d -= 6.2832; while (d < -3.14159) d += 6.2832; const na = ca + clamp(d, -b.home * dt, b.home * dt); b.vx = Math.cos(na) * b.sp; b.vy = Math.sin(na) * b.sp; } }
    if (b.ret && b.t > b.life * .5) { if (!b.rev) { b.rev = true; b.hit.clear(); } const dx = P.x - b.x, dy = P.y - 38 - b.y, d = Math.hypot(dx, dy) || 1; b.vx = dx / d * b.sp * 1.1; b.vy = dy / d * b.sp * 1.1; if (d < 36) dead = true; }
    b.x += b.vx * dt; b.y += b.vy * dt;
    for (const z of Zs) { if (z.dead || b.hit.has(z)) continue; const rr = z.r + 12 * b.size; if ((z.x - b.x) ** 2 + (z.y - 26 - b.y) ** 2 < rr * rr) {
      hitZ(z, b.dmg, b.st, b.vx * .12, b.vy * .12); b.hit.add(z); sparks(b.x, b.y, 3, b.col, 160); if (b.boom) boomAt(b.x, b.y, b.boom, b.dmg * .6, b.st);
      if (b.pierce > 0) b.pierce--; else { dead = true; break; } } }
    if (b.orb) { b.ot -= dt; if (b.ot <= 0) { b.ot = b.orb.cd; const o = b.orb, md = o.dmg * b.mm * b.ls; let n = 0; const first = nearestZ(b.x, b.y, o.r);
        if (first && o.chain) { fx({k: 'bolt', x1: b.x, y1: b.y, x2: first.x, y2: first.y - 30, d: .16}); hitZ(first, md, o.st, 0, 0, true); shockArc(first, md * .7, o.chain, 180); }
        else for (const z of Zs) if (!z.dead && (z.x - b.x) ** 2 + (z.y - 26 - b.y) ** 2 < o.r * o.r) { hitZ(z, md, o.st, 0, 0, true); if (++n > 14) break; }
        fx({k: 'ring', x: b.x, y: b.y + 20, r0: 20, r1: o.r * .8, d: .25, col: b.col, w: 2}); } }
    if (b.trail) { b.tt -= dt; if (b.tt <= 0 && GZ.length < 90) { b.tt = .09; GZ.push({x: b.x, y: b.y + 38, r: b.trail.r, t: 0, d: b.trail.dur, dps: b.trail.dps * b.mm, st: b.trail.st, col: b.col, tk: 0}); } }
    if (b.t > b.life || b.x < 0 || b.y < 0 || b.x > WW || b.y > WW) { dead = true; if (b.boom && !b.ret && b.t > b.life) boomAt(b.x, b.y, b.boom, b.dmg * .6, b.st); }
    if (dead) PR.splice(i, 1);
  }
}
let _flame = null;
function flameTex() { if (_flame) return _flame; const c = document.createElement('canvas'); c.width = 64; c.height = 96; const x = c.getContext('2d'); x.translate(32, 72); x.scale(1, 1.75); const g = x.createRadialGradient(0, 0, 1, 0, 0, 30); g.addColorStop(0, 'rgba(255,252,210,1)'); g.addColorStop(.22, 'rgba(255,210,70,.95)'); g.addColorStop(.5, 'rgba(255,110,25,.7)'); g.addColorStop(1, 'rgba(190,25,0,0)'); x.fillStyle = g; x.fillRect(-32, -50, 64, 100); return _flame = c; }
function updateGZ(dt) {
  for (let i = GZ.length - 1; i >= 0; i--) { const g = GZ[i]; g.t += dt; g.tk -= dt;
    if (g.tk <= 0) { g.tk = .3; for (const z of Zs) if (!z.dead && (z.x - g.x) ** 2 + (z.y - g.y) ** 2 < g.r * g.r) hitZ(z, g.dps * .3, g.st, 0, 0, true); }
    if (g.t > g.d) GZ.splice(i, 1); }
}
function updateGW(dt) {
  for (let i = GW.length - 1; i >= 0; i--) { const w = GW[i]; w.t += dt; w.tk -= dt; const tick = w.tk <= 0; if (tick) w.tk = .25;
    for (const z of Zs) { if (z.dead) continue; const dx = w.x - z.x, dy = w.y - z.y, d = Math.hypot(dx, dy); if (d > w.r) continue; const f = w.pull * dt * (d > 24 || w.pull < 0 ? 1 : 0); if (d > 1) { z.x += dx / d * f; z.y += dy / d * f; }
      if (tick) { hitZ(z, w.dps * .25, w.st, 0, 0, true); if (w.curse) curseZ(z, w.curse, w.mm, w.L); } }
    if (tick) { fx({k: 'ring', x: w.x, y: w.y, r0: w.r, r1: 30, d: .5, col: hexA(w.col, .6), w: 3}); fx({k: 'sprk', x: w.x, y: w.y, d: .5, img: 'magic_circle_a', s: w.r * 1.6, rot: w.t * 3, add: 1}); }
    if (w.t > w.dur) { if (w.end) { boomAt(w.x, w.y, w.end.r, w.end.dmg); } GW.splice(i, 1); }
  }
}
function updateMin(dt) {
  for (let i = MIN.length - 1; i >= 0; i--) { const m = MIN[i];
    if (!ab[m.k] || !m.p || m.q >= m.n) { MIN.splice(i, 1); continue; }
    m.t += dt; const slot = m.q / Math.max(1, m.n) * 6.283 + m.t * .8, tx = P.x + Math.cos(slot) * (m.p.rad || 80) * 1.3, ty = P.y - 50 + Math.sin(slot) * (m.p.rad || 80) * 1.3 * .6 - 10 * Math.sin(m.t * 3);
    m.x += (tx - m.x) * Math.min(1, dt * 5); m.y += (ty - m.y) * Math.min(1, dt * 5);
    m.born += dt; m.cd -= dt; if (m.chg > 0) { m.chg -= dt; if (m.chg > 0) continue; m.cd = m.cdv; const z = nearestZ(m.x, m.y, 520); if (z) { const a2 = Math.atan2(z.y - 26 - m.y, z.x - m.x), sp = 560; fx({k: 'glow', x: m.x, y: m.y, s: 50, d: .15, col: hexA(m.col, 1)});
        if (PR.length < 240) PR.push({x: m.x, y: m.y, vx: Math.cos(a2) * sp, vy: Math.sin(a2) * sp, sp, t: 0, life: 1.1, dmg: m.dm, pierce: m.p.pierce || 0, hit: new Set(), boom: m.p.boom, home: m.p.home, st: m.p.st, col: m.col, size: .9, mm: m.mm, ls: 1, k: m.k, rev: false}); sfx('ping', .2); } continue; } if (m.cd <= 0 && m.born > .7) { if (nearestZ(m.x, m.y, 460)) m.chg = .45; else m.cd = .2; } }
}
function updateMines(dt) {
  for (let i = MINE.length - 1; i >= 0; i--) { const m = MINE[i]; m.t += dt; let trig = false;
    if (m.t > .6) for (const z of Zs) if (!z.dead && (z.x - m.x) ** 2 + (z.y - m.y) ** 2 < 50 * 50) { trig = true; break; }
    if (trig) { boomAt(m.x, m.y, m.r, m.dm, m.st); if (m.chain) for (let j = 0; j < m.chain; j++) { const z = nearestZ(m.x, m.y, 300); if (z) { fx({k: 'bolt', x1: m.x, y1: m.y, x2: z.x, y2: z.y - 30, d: .2}); hitZ(z, m.dm * .7, null, 0, 0, true); } } MINE.splice(i, 1); }
    else if (m.t > 25) MINE.splice(i, 1); }
}
function abilUpdate(dt) {
  ORB.length = 0;
  for (const k in ab) { if (!ab[k]) continue; const f = formOf(k), L = effL(k), mm = MM(k), A = ABIL[k]; for (let i = 0; i < f.parts.length; i++) runPart(k, i, f.parts[i], L, mm, A, dt); }
  updateProj(dt); updateMin(dt); updateMines(dt); updateGZ(dt); updateGW(dt); curseTick(dt);
  for (let i = clouds.length - 1; i >= 0; i--) { const c = clouds[i]; c.t += dt; c.tk = (c.tk || 0) - dt; if (c.tk <= 0) { c.tk = .4; for (const z of Zs) if (!z.dead && (z.x - c.x) ** 2 + (z.y - c.y) ** 2 < c.r * c.r) { hitZ(z, c.dps * .4, c.st, 0, 0, true); z.slow = Math.max(z.slow || 0, .6); if (c.pl) { z.pg = 3; z.pgD = c.dps; } } fx({k: 'smoke', x: c.x + R(-c.r * .6, c.r * .6), y: c.y + R(-c.r * .4, c.r * .4), vx: 0, vy: -20, s0: 40, s1: 90, d: 1, img: 'poison_cloud', a: .5, rot: R(0, 6.28), tint: 1}); } if (c.t > c.d) clouds.splice(i, 1); }
  for (let i = meteors.length - 1; i >= 0; i--) { const m = meteors[i]; m.t += dt; if (m.t >= m.d) { const r = m.r || 125; boom(m.x, m.y, r, m.dm || 100, {big: r >= 110, small: r < 110, hurtP: false}); stBlast(m.x, m.y, r, m.st); meteors.splice(i, 1); } }
  for (let i = bombsFly.length - 1; i >= 0; i--) { const b = bombsFly[i]; b.t += dt; if (b.t >= b.d) { boom(b.tx, b.ty, 175, 130, {big: true}); bombsFly.splice(i, 1); } }
}
function drawAbilFx() {
  // additive pass
  for (const g of GZ) { const u = g.t / g.d, fire = g.st && g.st.fire; ctx.globalAlpha = Math.min(1, (1 - u) * 1.4) * (fire ? .75 : .4); const sz = g.r * 2.3; ctx.drawImage(glowTex(g.col), g.x - sz / 2, g.y - sz * .3, sz, sz * .6);
    if (fire) { const fa = Math.min(1, (1 - u) * 2.2), n = Math.max(4, Math.min(11, g.r / 7 | 0)), tm = performance.now() / 1000, ft = flameTex();
      for (let k = 0; k < n; k++) { const sd = g.x * .071 + k * 12.9898, ox = (Math.sin(sd) * .9) * g.r * .8, oy = Math.cos(sd * 1.7) * g.r * .22, fl = .75 + .25 * Math.sin(tm * (9 + k % 4) + sd), h = (44 + (k % 3) * 14) * fl * (.55 + .45 * fa) * Math.min(1.6, .8 + g.r / 70), w = h * .62, sw = Math.sin(tm * 6 + sd) * 4;
        ctx.globalAlpha = fa * .85; ctx.drawImage(ft, g.x + ox - w / 2 + sw, g.y + oy - h * .92, w, h); }
      for (let k = 0; k < 4; k++) { const ph = (tm * (.9 + k * .25) + g.x * .01 + k * .37) % 1, ex = g.x + Math.sin(g.x * .3 + k * 5) * g.r * .7 + Math.sin(tm * 5 + k) * 5, ey = g.y - ph * 70; ctx.globalAlpha = fa * (1 - ph) * .9; ctx.fillStyle = k % 2 ? '#ffd35a' : '#ff8a30'; ctx.fillRect(ex - 1.5, ey, 3, 3); } } }
  for (const b of PR) { const sz = 36 * b.size; ctx.globalAlpha = .75; ctx.drawImage(glowTex(b.col), b.x - sz, b.y - sz, sz * 2, sz * 2);
    if (b.ret) { ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(b.t * 18); ctx.globalAlpha = 1; const s2 = 38 * b.size; ctx.drawImage(IMG.i_boomerang_blade, -s2 / 2, -s2 / 2, s2, s2); ctx.restore(); }
    else { ctx.globalAlpha = 1; ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(b.x, b.y, 4.5 * b.size, 0, 6.283); ctx.fill(); } }
  ctx.globalAlpha = 1;
  for (const o of ORB) {
    ctx.drawImage(glowTex(hexA(o.c, 1)), o.x - 30, o.y - 30, 60, 60);
    if (o.kind === 'drone') { ctx.drawImage(IMG.i_drone, o.x - 20, o.y - 24, 40, 40); continue; }
    ctx.save(); ctx.translate(o.x, o.y); ctx.rotate(o.a + 1.57); ctx.fillStyle = '#dff6ff'; ctx.beginPath();
    if (o.kind === 'staff') { ctx.moveTo(0, -26); ctx.lineTo(5, 0); ctx.lineTo(0, 22); ctx.lineTo(-5, 0); } else { ctx.moveTo(0, -20); ctx.lineTo(7, 4); ctx.lineTo(0, 12); ctx.lineTo(-7, 4); }
    ctx.closePath(); ctx.fill(); ctx.restore();
  }
  for (const m of MINE) { const pl = .6 + .4 * Math.sin(m.t * 6); ctx.globalAlpha = .5 * pl; ctx.drawImage(glowTex(hexA(m.col, 1)), m.x - 26, m.y - 14, 52, 28); ctx.globalAlpha = 1; ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(m.x, m.y, 3.5, 0, 6.283); ctx.fill(); }
  for (const m of MIN) { const ch = m.chg > 0 ? 1 - m.chg / .45 : 0, bn = Math.min(1, m.born / .5), gs = (56 + 70 * ch) * (.4 + .6 * bn), bob = Math.sin(m.t * 4) * 2;
    ctx.globalAlpha = .55 + .4 * ch; ctx.drawImage(glowTex(hexA(m.col, 1)), m.x - gs / 2, m.y + bob - gs / 2, gs, gs); ctx.globalAlpha = 1;
    if (ch > 0) { ctx.strokeStyle = hexA(m.col, .9 * ch); ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(m.x, m.y + bob, 46 * (1 - ch) + 12, 0, 6.283); ctx.stroke(); }
    const rs = (6 + 4 * ch) * (.4 + .6 * bn); ctx.fillStyle = ch > .5 ? '#fff6c8' : '#fff'; ctx.beginPath(); ctx.arc(m.x, m.y + bob, rs, 0, 6.283); ctx.fill(); ctx.fillStyle = hexA(m.col, 1); ctx.beginPath(); ctx.arc(m.x, m.y + bob, rs * .58, 0, 6.283); ctx.fill(); }
  for (const w of GW) { const pulse = 1 + .08 * Math.sin(w.t * 10); ctx.globalAlpha = .35; ctx.drawImage(glowTex(hexA(w.col, 1)), w.x - w.r, w.y - w.r * .7, w.r * 2, w.r * 1.4); ctx.globalAlpha = 1; }
}
function drawAbilDark() {
  for (const w of GW) { const pulse = 1 + .1 * Math.sin(w.t * 10), gr = ctx.createRadialGradient(w.x, w.y - 10, 2, w.x, w.y - 10, 34 * pulse); gr.addColorStop(0, 'rgba(0,0,0,.95)'); gr.addColorStop(.6, 'rgba(30,0,60,.7)'); gr.addColorStop(1, 'rgba(60,0,120,0)'); ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(w.x, w.y - 10, 36 * pulse, 0, 6.283); ctx.fill(); }
}
