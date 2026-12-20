# ThreeJSASCIIVolcano

**Live demo:** https://volcano-three.sudarshantechlabs.com

![License: MIT](https://img.shields.io/badge/license-MIT-green) ![three.js r170](https://img.shields.io/badge/three.js-r170-black) ![WebGL](https://img.shields.io/badge/platform-WebGL-blue)

> A volcano erupting at night, drawn in coloured ASCII letters and rendered live with three.js. The crater throws glowing lava bombs, rivers of lava run down the cone into a dark sea, and lightning flickers inside a tall ash cloud lit red from below.

ThreeJSASCIIVolcano is a single-page WebGL piece. A volcano stands over a dark sea under a starry sky, with far hills behind it. Its crater glows and throws lava bombs on high arcs; they cool as they fly and land on the cone as glowing spots that fade. Four rivers of lava run down the flanks, darker as they cool, and two of them reach the sea in clouds of steam. An ash cloud rises from the crater and leans with the wind, lit red from below, and ash and embers drift down over a rocky shore with a dead tree. Click the crater for an eruption, or click the sky for a lightning strike in the plume. Switch between calm, active and paroxysm. Every pixel on screen is a letter from a 17-step ASCII ramp.

## Screenshots

![ThreeJSASCIIVolcano screenshot 1](screenshots/screenshot-1.jpg)
![ThreeJSASCIIVolcano screenshot 2](screenshots/screenshot-2.jpg)
![ThreeJSASCIIVolcano screenshot 3](screenshots/screenshot-3.jpg)
![ThreeJSASCIIVolcano screenshot 4](screenshots/screenshot-4.jpg)
![ThreeJSASCIIVolcano screenshot 5](screenshots/screenshot-5.jpg)

## Overview

The sky, the hills, the cone, the ash cloud and the sea are painted by one fragment shader into a small off-screen image with two by three and a half texels per character cell. The lava, the bombs, the village lights, the rocks and the tree, the ash and steam, and the glow are drawn over it as points in five layers. A full-screen shader then reads each cell's colour, picks a letter by its brightness and draws that letter in the cell's colour. Everything that moves comes from a seeded simulation in plain JavaScript, shared line for line with the terminal version, [PythonASCIIVolcanoTerminal](https://github.com/SUDARSHANCHAUDHARI/PythonASCIIVolcanoTerminal), so both show the same night. There is no model, no texture file, no npm install and no build step.

## Features

- **Activity** in three modes: calm (a slow lava flow, a small plume and a bomb now and then), active (the default) and paroxysm (a fountain of bombs, full lava rivers, a towering plume and frequent lightning). Lava flow, plume size and crater glow ease into the new mode.
- **Lava bombs** leave the crater on arcs, cool from yellow-white through orange to dark red as they fly, and land on the cone as glowing spots that fade over nine seconds.
- **Lava rivers**: four channels run from the crater down the cone, the lava slowing and darkening as it cools. Two reach the sea, where the lava glows at the waterline and sends up steam.
- **Eruptions**: click the crater (or press **Erupt**, or `E`) to throw forty fast bombs at once and flare the crater. Bursts also come on their own: every 5 to 9 seconds in a paroxysm, every 12 to 22 when active, every 26 to 40 when calm.
- **The ash cloud** rises from the crater, leans downwind and spreads with height, lit red from below by the crater. Ash and glowing embers fall out of it with the wind.
- **Lightning**: click anywhere off the crater (or press **Lightning**, or `L`) for a jagged bolt with branches inside the plume, nearest to where you clicked. It flashes the cloud and the sea. Bolts also come on their own, more often in a paroxysm and after a burst.
- A dark sea that mirrors the crater glow, the lava entries and the lightning in its ripples; far hills; stars dimmed where the plume covers them; village lights along the shore; a rocky outcrop with a dead tree on each side of the foreground.
- A status line such as `volcano · active · 75 bombs in the air · lava flow 75% · 7 lightning strikes · next burst in 20 s`.
- A cell size slider from 4 to 10 pixels: small cells give fine detail, big cells give chunky letters.
- **Screenshot** saves a PNG; **Record** saves a video (MP4 where the browser supports it, otherwise WebM).
- A hamburger button opens the settings: **Activity**, **Erupt**, **Lightning**, **Cell size** and **Capture**.
- Keyboard shortcuts: `A` calm / active / paroxysm, `E` erupt, `L` lightning, `H` cell size, `S` screenshot, `V` record, `Space` pause, `R` restart.
- URL option: `?activity=paroxysm` (or `calm`, `active`).
- Reduced-motion support: with `prefers-reduced-motion`, the night starts paused. Clicks, keys and the panel still work.
- A plain message instead of a blank screen when WebGL is not available.

## Usage

Open the page through any static file server:

```sh
git clone https://github.com/SUDARSHANCHAUDHARI/ThreeJSASCIIVolcano.git
cd ThreeJSASCIIVolcano
python3 -m http.server -b 127.0.0.1 8080
# open http://127.0.0.1:8080
```

Requirements: a current browser with WebGL 2 and an internet connection. three.js and the fonts load from a CDN.

## How It Works

- **Two passes.** The scene renders into an off-screen target with 2 texels per character cell across and 3.5 down, so a texel is square on screen and round embers stay round. A full-screen shader samples each cell, takes its brightest colour channel as brightness and picks glyph `floor(clamp(lum^0.75 × 1.1, 0, 0.999) × 17)` from the ramp ` .,:-~=+*vxo%#&W@`. The letter comes from a glyph atlas drawn on a 2D canvas and is tinted with the cell's colour.
- **The scene.** The view is 60 units tall and every part stands at a fraction of its width. The shader paints the sky with a red glow over the crater, the stars, the far hills, and the cone: a smooth concave slope from the crater rim down to the shore, shaded from value noise and lit along its rim by the crater. Above it, the ash cloud is three octaves of value noise moving upward inside a widening, wind-bent shape, lit red from below and flashed by lightning. In front, the sea mirrors the sky, the crater glow, the lava entries and the lightning in moving ripples, with a bright line where the lava meets the water.
- **Five point layers.** Back to front: the lava (the crater lake, the channel beds, the flowing lava and the cooling spots), the bombs with short trails, the village lights, rocks and dead tree, the ash, embers and steam, and an additive glow for the crater, the hot bombs, the lightning strokes and the sea entries. The rocks, tree and village never move, so they are uploaded once; the rest is rebuilt every frame.
- **Lava.** Each channel is a jagged path from the crater rim down the face of the cone, always under its outline. Lava leaves the crater at a rate set by the activity, flows down at about 2 units a second, slowing as it goes, and its colour follows its distance from the crater through yellow, orange and red to a dark crust.
- **Bombs and bursts.** Bombs fly under gravity and cool at a steady rate; a bomb that hits the cone leaves a spot that cools over 9 seconds, and one that falls back into the crater is gone. An eruption throws forty at once and raises the crater glow, the bomb rate and the lightning rate for four seconds.
- **Lightning.** A bolt is a jagged stroke from a point inside the plume, with one or two branches. It flickers and fades over a third of a second and lights the cloud and the sea around it.
- **Shared maths.** The shader uses a GLSL port of the simulation's integer hash, value noise, cone profile and plume shape with unsigned 32-bit maths, so the scene matches the terminal version.
- **Colour.** three.js colour management is off and the output is linear, so the colours in the code reach the screen unchanged.
- **Same night every time.** All placement and every random choice use a seeded generator (mulberry32), so the channels, the tree and the timings start the same on every load.

## Tech Stack

- [three.js](https://threejs.org/) r170, loaded as ES modules from jsDelivr through an import map
- WebGL 2 and GLSL ES 3.00
- `MediaRecorder` for video capture
- HTML and CSS, no framework and no build step
- Fonts: Chakra Petch and IBM Plex Mono from Google Fonts
- Node checks: three.js r170 (MIT), fetched into `checks/vendor/` and not committed

## Deployment

Served by the shared **threejs-sites** Cloudflare Worker at
**https://volcano-three.sudarshantechlabs.com**. A push to `main` does not deploy: after a change, redeploy from the `stl-edge` repo.

| Setting | Value |
| --- | --- |
| Production branch | `main` |
| Framework preset | None |
| Build command | (empty, there is no build) |
| Build output directory | `/` |

`_headers` adds the security headers. There is no `_redirects`: it is one page with no routes.

**Visit counter.** `functions/api/visits.js` is a Cloudflare Pages Function at `/api/visits` (GET reads, POST adds one). The page counts one visit per browser per day and shows the total in the top-left corner; while a recording is running the `● REC` line shares that corner. The count is stored in the shared D1 database `sudarshantechlabs-visits`, bound to the Pages project as `DB`, in the row `volcano`; the table creates itself. Without the binding, or on a local server, the counter simply stays hidden.

## License

MIT © 2026 Sudarshan Kishor Chaudhari (SudarshanTechLabs) — see [LICENSE](LICENSE).

---

## About

I'm Sudarshan Kishor Chaudhari, a Senior Quality Engineer, Test Automation specialist, and AI systems builder based in Bangkok, Thailand.

I have 13+ years of experience in software quality engineering, working across SaaS, fintech, gaming, web, mobile, cloud, and digital signage platforms. My background combines hands-on test automation with QA leadership, test strategy, CI/CD, release quality, production investigation, and cross-platform validation.

Alongside my professional QA career, I run [SudarshanTechLabs](https://sudarshantechlabs.com/), my independent engineering and product lab where I design, build, test, and ship software across Android, web, AI, cybersecurity, developer tooling, and cross-platform applications.

### What I work on

- ⚙️ **Quality Engineering & Test Automation** — Playwright, Selenium, Cypress, Appium, API testing, automation frameworks, end-to-end testing, CI/CD, release gates, GitHub Actions, risk-based testing, and production validation
- 🤖 **AI Systems & Automation** — AI agents, multi-agent orchestration, MCP servers, AI-assisted QA, prompt tooling, developer workflows, automation systems, and Claude Code plugins
- 📱 **Mobile & Cross-Platform Applications** — Android applications built with Kotlin and Jetpack Compose, Google Play releases, automated build and publishing pipelines, and cross-platform development spanning iOS, web, Windows, and macOS
- 🌐 **Web Applications & Platforms** — Full-stack applications using Next.js, TypeScript, Firebase, Cloudflare, REST APIs, and modern web infrastructure
- 🛠️ **Developer Tooling & CLI Engineering** — Rust, Python, TypeScript, CLI utilities, multi-repository tooling, build automation, release tooling, and engineering productivity systems
- 🛡️ **Cybersecurity & Observability** — Threat detection, log analysis, security auditing, vulnerability assessment, monitoring, and security-focused developer tools
- 📺 **Digital Signage & Device Platforms** — Content validation, playback testing, device compatibility, production investigation, monitoring, and QA across diverse hardware and operating-system environments

My work sits at the intersection of quality engineering, automation, AI, and software development. I approach products with a QA mindset from the beginning: understanding failure modes, designing for testability, automating repetitive work, and building release confidence into the engineering process.

Through SudarshanTechLabs, I also build products and tools from idea to production, covering architecture, development, testing, CI/CD, release automation, monitoring, and ongoing maintenance.

🌐 [sudarshantechlabs.com](https://sudarshantechlabs.com/) · 💼 [LinkedIn](https://linkedin.com/in/sudarshan-chaudhari) · 🐙 [GitHub](https://github.com/SUDARSHANCHAUDHARI) · ✉️ [sunny.sudarshan@gmail.com](mailto:sunny.sudarshan@gmail.com)
