# Changelog
## v0.9.17 - Level-up cards and chest cards: nothing is highlighted until a finger is on a card, the card glows while held, and the pick happens on RELEASE (slide off and let go to cancel). New gold trim and shine on cards (Settings: Card trim gold/blue/rarity/none, Card shine on/off). ui.js.
## v0.9.16 - Free CC0 sounds (Kenney.nl Impact Sounds, RPG Audio, Interface Sounds; snd/, 31 sound families) replace the synth for knife slash, zombie hit/death, gore, gold, pickups, level-up, hurt, explosion and buttons. New SOUND TESTER (developer menu, code 1313): pick any sound or the old synth or silence for each category, play it, keep playing; choices are saved. sfxlib.js. Also: shop tabs now wrap so all six fit on phones, menu/shop never clipped in short or embedded frames. To ship without it, remove the dev button in sfxlib.js (or leave it, it is behind the dev code).
## v0.9.15 - New player: little round hooded assassin (Brotato style, no arms) from Gemini sheet LFF_Assassin_Sheet_v1 (pieces in art/asn/). 4-way facing (side/face/back). Modular floating knives orbit evenly (blade + handle pieces combine; 3 knives, up to 6). Auto-attack: knife thrust, sometimes a dual thrust, every 3rd attack an overhead sweep that alternates down/up. Slash crescent VFX + soft swoosh sound ('slash'). Shop artifacts: Floating Knife, Whetstone, Quick Hands. Aura now glows around the body (AURA hook in abil.js). Old rig drawPlayer is only a fallback while the art loads.
## v0.9.14 - Game feel pass (juice.js, Brotato-style): player bounces and rocks when walking, squashes when hurt, stretches on dash, pops at wave start; zombies wobble as they walk and squash when hit; damage/gold numbers pop big then settle; +gold popups when you pick up coins. Next: cartoony VFX pass and new assassin art.
## v0.9.13 - Brotato-style timed waves (waves.js). Wave 1 = 25 s, +5 s per wave up to 60 s. At the end zombies pop, loot flies to you, +gold bonus, then a SHOP opens (4 offers: 2 spells + artifacts, reroll, next wave). Gold you pick up is shop money (spent gold is added back when the run ends). Level-up cards unchanged. Wave timer shown top-centre. NEXT: Brotato art direction (limbless round assassin with floating modular knives - waiting on Gemini sheet LFF_Assassin_Sheet_v1), cartoony VFX pass, knife slash VFX/sound, 4-way facing, bigger aura.
## v0.9.12 - New music: 5 lower, smoother, melodic songs (Dusk, Ember, Frontier, Hollow, Sunrise) replacing the old high-pitched set. SFX pitch lowered/softened (high frequencies compressed, square waves -> triangle, master low-pass). Harder: Normal difficulty zombies HP x1.9, damage x2.1, spawn x1.6; zombie cap up; death-bar hordes bigger (a standing-still test now dies at ~2:15 instead of 5:30). Fire Trail drawn as real animated flames with embers and denser trail (damage per patch lowered to compensate). Player art not changed yet (Mike is choosing new art).
## v0.9.11 - Dash (Shift / DASH button / gamepad B, short sprint with brief invincibility, 2.5 s cooldown). Magic swap button (Q / MAGIC button / gamepad Y): cycles unlocked magic types; only Goo exists so far. Gun buttons hidden (all magic).
## v0.9.10 - Menu: Play opens Single Player / Multiplayer choice. Main menu is Play, Shop, Settings, Exit.
## v0.9.9 - Menu layout: stats bar at top, buttons at left (landscape) or bottom (portrait), middle open for the art.
## v0.9.8 - All settings moved into a Settings screen. Exit button.
## v0.9.6 - Music and Sound volume sliders.
## v0.9.5 - Menu music plays in the menu (it only played during runs before).
## v0.9.x - New magic SFX and 5 music songs, Magic-Survival-style balance and death bars, God blessings, story chapters, achievements, 8 new fusions, helper minions and rune mines.
## Player (post 0.9.10) - Smooth idle/run blending, breathing, cast lean, eased hurt flinch.

## v0.9.18
- New AUDIO CUSTOMIZATION screen (Settings > Audio customization). Sections: Player, Zombies, Knives, Blasts, Spells, Songs.
- Every sound slot has Prev/Next arrows that play the sound on each press, plus a PLAY button.
- Each spell and fusion has its own Cast, Hit and (when it explodes) Explosion sound slots.
- Knife sweep has its own sound slot. Choices saved on the device. Dev-menu tester button removed.

## v0.9.19
- Exit button now returns to the MAJIK GAMES hub (https://majikhub.github.io/) when played on GitHub Pages.

## v0.9.20
- FIX: player hood was drawn ~100px too low and covered the body; head, body and boots now line up in all facings.
- Audio customization: new Music tab with Main menu music, In-game background music and Battle music (blank = keep the background; switches to battle music when it gets hectic). Default song row kept.

## v0.9.21
- Harder: zombies have more health (and more per wave), spawn faster and hit harder. A player with no upgrades standing still now dies in about 2-3 minutes.
- Orbiting spells circle 40% farther from the player; helper sprites orbit wider too.
- Helper sprites are summoned one at a time (summon ring + flash) and wind up visibly (glow swells, ring closes in) before each shot.
- Aura: slow faint ring every ~1.6s and a slow soft glow instead of fast pulsing.

## v0.9.22
- 14 new real songs (free CC0 music from OpenAssets by Ant Games, no credit required): Gathering Storm, Glowing Wetlands, Quiet Dread, Glass City Night, Dusk Caravan, Urgent Marimba, Desert Tension, War Drums, Heavy Storm Cello, Red Canyon, Arena Fight, Fortress Fight, Castle Duel, Boss Battle.
- Settings > Audio Customization > Music: pick songs for main menu, in-game and battle (battle song fades in when the fight gets intense). New defaults: menu Gathering Storm, in-game Desert Tension, battle Arena Fight. Old synth songs are still there.

## v0.9.23
- Player drawn at 4/5 size. Knives orbit farther out (84 to 118).
- Simple arms (placeholder): swing while walking, flinch when hit, reach out when knives attack. Ready to be replaced by Gemini arm art.

## v0.9.24
- MAIN MAGIC: six swappable weapons (Magic Bolt, Voltage laser, Lightning chain, Fireball, Implosion, Explosion). Each has its own cooldown; the held one auto-casts; tap MAGIC (or Q/E) to swap, and a swap to a ready weapon fires at once. Unlock and level them in Shop > MAIN (permanent).
- Implosion drags zombies into a pile; Explosion right after is 50% stronger with a COMBO. Lightning jumps farther after an Implosion. Casting two different weapons quickly gives SPELL WEAVE (+15% damage).
- SPELL TEAMWORK for every spell, fusion, ammo and bomb: shocked +20%; fire+shock OVERLOAD pop; ice SHATTER; frozen+shocked SUPERCONDUCT; cold+fire STEAM; poison+shock NERVE TOXIN; fire+poison hotter; burning/poison/frozen/shocked zombies pass effects on when they die; fire and poison spread through packs; explosions hit burning, gassy or packed crowds harder, GAS IGNITES.

## v0.9.25
- Real arms in the game from GemSheet LFF_Arms_Sheet_v2 (steel sleeves, red cuffs, dark gloves): they swing when walking, raise when the knives attack or you get hit.

## v0.9.26
- Shop: Lightning weapon icon fixed. Full check: 150 s run with all six weapons swapping, no errors, no slowdowns.

## v0.9.27
- Developer options: Main Magic unlock all / max all / reset, +100,000 gold, set gold to 0, reset upgrades, reset character to 0. The old Unlock / Max / Lock everything buttons now include Main Magic.

## v0.9.28
- Game feel pack: gold flash + big banner + sparks + brief slow-mo on every wave clear; BOSS WAVE every 5th wave (boss drops a gold shower, BOSS DOWN banner); 10% CRIT hits (x2, yellow CRIT!); hit squash on every zombie; tiny freeze on heavy hits; kill streak bonus every 25 kills; level-up vacuum pulls all XP to you with a ring; dash afterimages; SECOND WIND once per run (a killing blow leaves you at 30% HP, shoves zombies away, 2.5 s safety).
- Dev options: Skip to wave 5 / 10 / 15, and MASTER RESET (wipes everything incl. best time, asks to confirm).

## v0.9.29
- 22 more real songs (free CC0, OpenAssets): arena fights 2-5, duel, finale march, map themes 1-4, training, title, shipyard horn, workshop bells, wind canyon, desert sunset, salt flats, mirror marsh, wide desert, canopy trail, forge rhythm, castle title. Now 36 real songs + 10 synth = 46 music choices (step with < > in Settings > Audio Customization > Music). New songs stream from the main site so the Claude copy stays under its file limit.

## v0.9.30
- Gemini art wired in: spell sprites (energy bolt, fireball, implosion vortex, explosion burst) from LFF_Magic_FX_v1; MAJIK GAMES logo on the game menu (links to the site) and on the MAJIK GAMES hub; hub favicon.
- Saved and ready for next steps (not in the game yet): 8 new zombies + boss (LFF_Zombie_*_v2), 16 pickup/upgrade icons (LFF_Icon_*_v1), logo/icon files, all in art/gem/.

## v0.9.31
- NEW ZOMBIES from Gemini art: Runner, Bloater (poison burst), Nurse (heals zombies), Riot Cop (armored), Spitter (shoots goo), Fireman (fireproof), Brute; Gemini boss art on every boss. Appear from wave 2 on; first sight of each shows a one-time tip.
- New pickup/upgrade icons (coin, XP gem, heart, damage, health, speed, magnet, luck, shield, boss skull) replace the old ones.
- Fixed: every zombie was being drawn twice (extra cost + doubled look).
- Low-health red pulse around the screen; phone-landscape menu no longer covers the title.

## v0.9.32
- STORY mode: route screen with 7 stops (hold-out, journey, boss hunt with compass arrow, explosive horde), 12 diary notes, 3 endings. Art slots ready for Gemini pictures.

## v0.9.33
- Route screen: ENDLESS and KILL 500 (defend until 500 kills) modes; route list scrolls on short phones.

## v0.9.34
- VAMPIRES: lunge at you and drain health (Vampire from wave 3, Vampire Lord from wave 8). Placeholder look until Gemini art arrives (drop LFF_Zombie_vampire_v2.webp / vlord into art/gem).

## v0.9.35
- Real Gemini art: story scenes, portraits, route map, endings; vampire, vampire lord, ghoul, werewolf, wraith, bats; dead vampire/werewolf sprites. Props, FX and particle sheets saved for later wiring.

## v0.9.36
- Fix: story stop no longer freezes on the first-spell pick. Added EXIT STOP button during story stops.

## v0.9.37
- Fewer but much stronger zombies (about 25% fewer, 2x+ health, more damage). Leveling is slower: each level needs more XP.

## v0.9.38
- Developer panel: DIFFICULTY MASTER sliders (enemy health, damage, amount, speed, growth per wave, level-up slowness). Saved on the device; Reset difficulty button.

## v0.9.39
- Story stops: the stop name and progress bar sit under the timer, and the wave number and 1000000000 countdown are hidden in story, so nothing overlaps.
- Knives: you start with ONE knife (Floating Knife cards add more, max 6) and they orbit 3x faster.

## v0.9.40
- Diary notes screen shows the new note picture.

## v0.9.41
- Story stop intro card now has a LEAVE button (back to the route), so you can always get out of it.

## v0.9.42
- New Gemini art wired in: vampire, vampire lord, werewolf, wraith and ghoul now walk (4 frames) and attack (wind-up and lunge frames).
- Hero has real cast poses (when Main Magic fires) and dash poses.
- Each story stop has its own ground texture (steel yard gravel, depot concrete, hospital tile, overpass asphalt, mall tile, lab metal).
- Level-up cards get rarity frames: gray, green, blue, purple, gold.

## v0.9.43
- Fixed: a second, bigger hero no longer appears over the player when attacking or dashing.
- Much smoother: ground and blood are painted once, zombies are drawn as one picture, and a song that fails to load is no longer reloaded every frame.
- Pause works anywhere in a run (also on level-up cards and in the wave shop), with RESUME, SETTINGS and LEAVE. Leaving keeps the gold you earned.
- The phone Back button closes the open screen or pauses the run.
- AGAIN after dying in a story stop replays that stop.
- Upright: the wave shop fits the screen, and the clock no longer covers the wave timer.
