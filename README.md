# Shepard and the Last Storm Bell

An original turn-based pixel-art RPG for iPhone, iPad and desktop browsers.
Chapter 1 ("Bellwick") is complete and playable: prologue, school portal, the snowy Watch courtyard, Bellwick town, the night bell, the watch post heat puzzle, the drowned old town, the Old Clangmaw boss, the belfry rescue and an optional secret room. It takes about 30 to 45 minutes.

Built with TypeScript, Phaser 3 and Vite. All art is drawn in code at startup, and all music and sound effects are synthesized live with WebAudio, so there are no image or audio files to license.

## Run it

You need Node 20 or newer.

```bash
npm install
npm run dev          # http://localhost:5173 (also printed with your LAN address)
npm run build        # type-checks, then writes the static site to dist/
npm run preview      # serves dist/ on your LAN at http://<your-ip>:4173
npm run typecheck
```

## Controls

| | Touch | Keyboard |
|---|---|---|
| Move | D-pad, lower left | Arrows or WASD |
| Act / talk / confirm | Red button, lower right (its label shows what it will do) | Z, Space or Enter |
| Back / cancel | Back button in menus | X or Esc |
| Menu (party, items, sound, help, save info) | Menu, top right | M or Tab |

You can hold a direction and tap the action button at the same time. In menus, dialogue and battles every choice is a big button you can tap, so the D-pad hides.

Saving: ring a small brass **save bell** (glowing in the world), or rely on autosaves at story moments. If the party loses a battle you can **Try again** from the start of that fight or go back to the **Last save**. The prologue never has to be replayed.

## Play on iPhone or iPad

### Quick test on your Wi-Fi (no install)
1. `npm run build && npm run preview` on a computer.
2. On the phone, open `http://<computer-ip>:4173` in Safari.

This is good for playing, but iOS only treats a site as a real Home Screen app (offline caching, service worker) over **HTTPS**, so for the full experience use hosting.

### Proper install (HTTPS)
1. `npm run build`.
2. Upload the `dist/` folder to any static HTTPS host. All paths are relative, so a subfolder works. Options:
   - **GitHub Pages**: push `dist/` to a `gh-pages` branch, or use a Pages workflow that runs `npm ci && npm run build` and publishes `dist`.
   - **Netlify / Cloudflare Pages**: build command `npm run build`, publish directory `dist`.
3. On the iPhone or iPad, open the URL in Safari, tap **Share**, then **Add to Home Screen**.
4. Launch it from the Home Screen icon. It opens with no Safari bars, in landscape or portrait.

Safari in a normal tab does not allow true full screen on iPhone, so the Home Screen install is the way to get it. The game still plays fine in a tab.

### Saves
Saves live in the browser's local storage on that device (a main slot plus an automatic backup that repairs a damaged main slot). A Home Screen app and a Safari tab keep separate saves. Clearing Safari website data deletes saves.

## Project layout

```
src/main.ts           boot, resize/rotation handling, backgrounding, service worker
src/core/             display scaling, touch + keyboard input, audio engine, songs, state, saves
src/art/              pixel-art drawn in code: tiles, characters, objects, monsters
src/data/             map toolkit, maps, enemies, speaker names
src/story/            chapter scripts: opening (prologue/gym/courtyard), bellwick, drowned (dungeon/boss/ending)
src/scenes/           Boot, Title, World (exploration + scripting), Battle
src/ui/               buttons/pages, dialogue box, pause menu
public/               PWA manifest, service worker, icons
test/                 Playwright smoke test and full-chapter touch playthrough
docs/STORY_AND_BELLS.md   story bible: bell rules, how the prologue pays off, chapters 2 to 4
```

## Automated tests

```bash
npx playwright install chromium webkit
npm run dev &
node test/smoke.mjs                                   # boots and reaches the gym
node test/playthrough.mjs http://localhost:5173 844 390 chromium   # whole chapter with touch taps
FROM=drowned node test/playthrough.mjs ...            # resume from a saved segment
```

The playthrough taps real touch events on the on-screen buttons and dialogue, walks the maps, solves the puzzles, fights every required battle including the boss, checks the ending, reloads and continues. Screenshots land in `test-output/`.
