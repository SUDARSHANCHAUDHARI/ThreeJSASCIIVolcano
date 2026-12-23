# ThreeJSASCIIVolcano Repository Instructions

## Scope

ThreeJSASCIIVolcano is a single static page, `index.html`, with no build step and no asset files. Node checks live in `checks/`, and the shared `threejs-sites` Worker answers `/api/visits` and holds the `DB` binding; `functions/api/visits.js` is the older Cloudflare Pages version of the visit counter, kept but not deployed. Its runtime is three.js r170 (ES modules from jsDelivr through an import map, pinned to an exact version) and Google Fonts. Do not add a framework, bundler, backend or analytics unless the project owner explicitly asks.

## Behavior contracts

- The simulation lives between `// SIM-START` and `// SIM-END`. It is plain JavaScript with no THREE or DOM use, so `checks/sim-check.mjs` can cut it out and run it. The Python terminal version (`PythonASCIIVolcanoTerminal/volcano.py`) is a line-for-line port with the same constants, `rng`, `hash2`, `vnoise`, emitters, step order and order of random draws; keep the two in step.
- The view is `WORLD_H` = 60 units tall with y up from the bottom edge; x runs across. Everything in `layout(W)` stands at a fraction of the view's width W (the cone's half width `R` is 0.36 W, kept between 24 and 44), so a resize that changes the aspect starts the night again.
- The scene, back to front: a night sky with small stars, far hills, the cone (`coneY`: a smooth concave profile from the crater rim at `CRATER_Y` = 38 down to the shore just above `SEA_Y` = 14, with a dip of `CRATER_HALF` = 3.6 units for the crater), the ash plume, and the sea in front with the crater's glow, the lava entries and the lightning mirrored in its ripples. A rocky outcrop with a dead tree stands front left, a smaller one front right, and village lights sit along the shore at the foot of the cone.
- Activity: `calm`, `active` (default) or `paroxysm`. `ACT` holds, per mode: bombs per second, lava flow, plume size, lightning per second, falling ash, crater glow and the time between bursts. Flow, plume and glow ease toward the new mode; the bomb, lightning and ash rates switch at once.
- Lava: four channels (`makeChannels`) run from the crater down the face of the cone, always under its outline (`dmax`); the first two reach the sea. Lava blobs flow down them, slowing as they go, and are colder (darker) the further they are from the crater. A blob that reaches the sea makes steam. The channel beds glow dully under the blobs.
- Bombs leave the crater on arcs under `GRAV` = 14, cool at `BOMB_COOL` = 0.22 per second, and land on the cone as glowing spots that cool and vanish over `SPOT_LIFE` = 9 s. Bombs that fall back into the crater vanish.
- An eruption (`erupt`: a click within `CRATER_HIT` = 6 units of the crater, `E`, or the Erupt button) throws `BURST_BOMBS` = 40 fast bombs at once and sets `burst` to 1, which fades over 4 s and meanwhile brightens the crater and raises the bomb and lightning rates. Bursts also come on their own, every few seconds in a paroxysm and every half minute when calm.
- The plume (`plumeX`, `plumeHalf`) rises from the crater, leans downwind and spreads with height; it is drawn in the shader from three octaves of value noise moving upward, lit red from below. Ash and embers fall from it with the wind and come back into it when they leave the bottom.
- Lightning: a click anywhere off the crater (`strike`), `L`, or the Lightning button puts a bolt in the plume near that spot (moved inside it). Bolts also come on their own. A bolt is a jagged stroke with one or two branches, flickers and fades over `BOLT_LIFE` = 0.35 s, and flashes the plume and the sea around it.
- Rendering is two passes, like the ASCII snowy night. Pass 1 draws into a render target with 2 texels per cell across and 3.5 down: the land shader (sky, stars, hills, cone with its rim light and crater glow, plume, flash, sea with reflections, waterline), then five point layers: 0 lava (crater lake, channel beds, flowing lava, spots), 1 bombs with short trails, 2 village lights, rocks and the dead tree, 3 ash, embers and steam (round), 4 additive glow (crater, hot bombs, lightning strokes, sea entries). Layer 2 never moves and is uploaded once per layout (`emitStatic`); the others every frame (`emitDynamic`). Every layer must fit its `LAYER_MAX` buffer; `sim-check` checks this. The shader uses a GLSL port of `hash2`, `vnoise`, `coneY` and the plume shape with unsigned 32-bit maths. Pass 2 is the ASCII shader: glyph index `floor(clamp(pow(lum, 0.75) * 1.1, 0.0, 0.999) * uCount)` over ` .,:-~=+*vxo%#&W@`.
- The shaders are GLSL ES 3.00 (three.js r170 prepends `#version 300 es` to a `ShaderMaterial`). Do not name a variable `half` or another reserved word.
- Colour management is off before the first `THREE.Color`, and the output is linear, so shader colours are screen colours.
- Keys: `A` calm / active / paroxysm, `E` erupt, `L` lightning, `H` cell size, `S` screenshot, `V` record, `Space` pause, `R` restart. Keys and the panel (Activity, Erupt, Lightning, Cell size, Capture) change the same state and `syncPanel` copies it back. A focused panel button or slider keeps Space, Enter and the arrows for itself.
- URL option `activity` (`calm`, `active`, `paroxysm`) picks the starting activity.
- The hamburger button opens and closes the settings with correct `aria-expanded`. Keep `[hidden] { display: none !important; }`, because `.panel` and `.nogl` set `display: grid`.
- `prefers-reduced-motion` starts paused. Clicks, keys and the panel still work.
- When WebGL is unavailable, the page shows the `#nogl` message instead of a blank screen.
- Keep the `window.__volcano` test hook (`state`, `sim`, `setActivity`, `poke`, `erupt`, `grid`, `drawAt`). `drawAt(t)` restarts the night, runs it to t seconds in 1/30 s steps, pauses and draws that frame, because background tabs throttle `requestAnimationFrame`.
- The visit counter posts at most once per browser per day to `/api/visits` (site name `volcano`, localStorage key `volcano-visit-day`) and stays hidden when it cannot be reached or while recording.
- Change the look only when the project owner asks, one part at a time.

## Verification

Syntax-check the module script before committing:

```sh
awk '/<script type="module">/{f=1;next}/<\/script>/{f=0}f' index.html > /tmp/asciivolcano-check.mjs && node --check /tmp/asciivolcano-check.mjs
```

The Node checks live in `checks/`. Run everything below from `checks/`. First fetch the vendor file into `checks/vendor/` (ignored by Git):

```sh
curl --create-dirs -fsSLo vendor/three.module.js https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js
```

Then run each check and its control:

```sh
node sim-check.mjs      # exit 0: determinism, cone and channels, eruption with landing bombs and fading spots, lava cooling down the cone with steam at the sea, lightning in the plume, activity modes and bursts, drawing fits LAYER_MAX, status
node control-sim.mjs    # exit 1: same check with a crater click that never erupts
node api-check.mjs      # exit 0: import map pins three@0.170.0, vendor is r170, every THREE.* name the page uses exists in r170
node control-api.mjs    # exit 1: same check with a removed API (THREE.sRGBEncoding) added to the page
```

A shader or WebGL error does not show up in these checks. It only appears in the browser console, so serve the folder (`python3 -m http.server -b 127.0.0.1`) and ask the owner to confirm the render. The bind address is not optional: without it `http.server` listens on every interface and serves the whole folder. Do not use browser automation, screenshots, recordings or traces unless the project owner explicitly authorizes that exact action in the current request.

## Repository safety

- Use `SUDARSHANCHAUDHARI <sunny.sudarshan@gmail.com>` for Git operations.
- Stage files explicitly; do not use `git add .`.
- Never commit `.env*`, credentials, private keys, host-local state, or generated caches.
- This repository is **public**: the project owner approved public visibility on 2026-12-05. Everything committed here is world-readable, so never add anything that should not be.
- Do not add GitHub Actions workflows.
