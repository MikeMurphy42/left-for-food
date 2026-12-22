# LEFT FOR FOOD 2D

Free browser zombie survivors-like (phone + PC). Gary, Indiana. A corporation's zombie bioweapon escaped, the buses left the player behind, and the player's powers come from zombie goo. **All magic, no guns** (guns may come back later as an option).
Main reference game: **Magic Survival** (Android, by leme). Secondary: Soulstone Survivors, Halls of Torment, Scarlet Tower, Wizard of Legend.

Current version: **v0.9.12** (see CHANGELOG.md). Playable: https://mikemurphy42.github.io/left-for-food/ (GitHub Pages, root of `main`).

## Rules from the owner (Mike) - always follow
- Everything free: no paid hosting/APIs/assets, no user-generated content or chat, no real-money anything. Kids play it (gore allowed, Gore on/off switch exists, ON by default).
- Mike is a Unity dev with ZERO coding experience and works mostly by phone and voice. Do all code yourself, explain in plain words, one decision at a time.
- Keep the game uncluttered: lots of content, deep panels, few panels. Do not do every suggestion.
- Focus 100% on 2D. Remind him about 3D only after 2D is completely done.
- Be honest: never claim phone/audio tests that were not done.
- Mike supplies art himself (free Gemini; ChatGPT only for hand-offs). Hand-offs between assistants = ONE single copy/paste block or ONE picture. File names sent to him are unique and numbered with a version that rises each change.
- Never ask for or type passwords/tokens.

## Files
- `index.html` - page, menu (Play > Single/Multiplayer, Shop, Settings, Exit), overlays, CSS. Version label in the hint text.
- `audio.js` - Web Audio synth: music tracks (warm family: Dusk/Ember/Frontier/Hollow/Sunrise, defined in `WARM`; add more there) and SFX. Volume: `save.set.mv` (music), `save.set.sv` (sound).
- `abil.js` - spell engine: `defAbil`, `newSpell`, `evoAdd`, `defFus` (fusions), part kinds (zap, orbit, aura, nova, shot, rain, cloud, trail, pull, curse, minion, mine). 29 spells, 24 fusions.
- `rig.js` - player skeleton rig (art pieces in `art/rig*`), keyframe poses, arm IK. `zrig.js` - zombie rig.
- `main.js` - game loop, player, zombies, balance, death bars, chests/artifacts, blessings, HUD, menu logic, `drawPlayer`.
- `shop.js` - shop, perks (Magic Survival style), awards, story list. `extras.js` - story chapters, saves/backups, tutorial, Play-mode chooser. `dev.js` - developer tools.
- `art/` - images (webp). Binary, upload through the GitHub web page (the API tool used so far can only push text).
- Plain scripts, no bundler. Load order: audio, abil, rig, zrig, main, shop, dev, extras. Top-level `const/let` names are shared; do not reuse a name.
- Saves are per-browser (localStorage). Saves menu can export/import codes.

## Controls
Move WASD/arrows/stick. Dash: Shift or DASH button. Magic swap: Q/E or MAGIC button (`MAGICS`, `save.magicOwn`, `swapMagic()` in main.js - add new magic types there). Pipe bomb: Space/THROW. Spells cast automatically.

## Balance (copied in structure from Magic Survival)
Normal difficulty = HP x1.9, damage x2.1 (see `DIFFS` in main.js; test: a standing-still player dies about 2:15).
Death bars at 6:00, 11:00, 15:00, 18:00, 21:30 - stronger hordes each time; bar 3 = stage cleared, endless after. Enemy HP/damage scale with time and bars. Meta perks are small and capped (Vitality +10%/lvl max 6, etc.). Fusions unlock in a run at player level 15 (rare) / 25 (epic) or if bought.

## Testing
Playwright + Google Chrome headless, phone size 812x375. Only desktop-headless tests have been done; no real phone and no audio listening yet.

## Planned (not started)
Different maps/game modes, merging merged fusions, story/quest artwork, more quests/achievements, game-flow polish, free P2P multiplayer (room codes, host migration), character creation + gear, optional rewarded ads, better player art (animations are code-driven, art pieces from Gemini), guns as optional later.


## Waves + shop (v0.9.13)
waves.js wraps newRun/update/gameOver/toMenu. G.wave, G.waveT, G.waveDur, G.waveEnding, G.spent. Shop = state 'shop' (div#shop). Offers use ARTS (artifacts) + cardPool() ability cards. Art direction going forward: Brotato (round, thick outlines, flat bright colors, cartoony VFX); player becomes a limbless round assassin with floating modular knives.


## Assassin player (v0.9.15)
assassin.js replaces drawPlayer (juice.js wraps it for squash/stretch). Knife state in K (orbit, list, slashes); G.kn knife count, G.kdmg damage mult, G.kspd attack speed mult. Pieces: art/asn/*.webp cut from the Gemini sheet (magenta key). Next: more knife types, 4-way knife swing variants, hurt/death polish, cartoony VFX pass, closed arena.


## Sounds (v0.9.16)
sfxlib.js wraps sfx(): each sound kind maps to a category (CATS) and plays a Kenney CC0 sample family from snd/manifest.json, or the old synth. Sound tester in the dev menu. Credit: Kenney.nl (CC0, not required). Music: tavern/medieval CC0 tracks (RandomMind on OpenGameArt) still to add; opengameart.org is not reachable from the build workspace.
