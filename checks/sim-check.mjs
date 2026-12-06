// Known-answer check for the volcano simulation in ../index.html. It cuts the block between `// SIM-START` and
// `// SIM-END` out of the page itself, so it tests the code the page runs. Hand-worked answers:
// 1. rng(1) is deterministic and stays in 0..1; two volcanoes built from the same seed are identical after 20 s.
// 2. The cone: its top is the crater (the rim near CRATER_Y, a dip in the middle) and it comes down to the shore,
//    just above SEA_Y, at the sides. Every lava channel starts at the crater and runs down the face of the cone,
//    every point under the cone's outline; the first two reach the sea.
// 3. An eruption (a click on the crater) throws BURST_BOMBS bombs at once and sets the burst to 1. They rise, fall
//    and land within 8 s, leaving glowing spots on the cone that are all gone SPOT_LIFE s later. A bomb cools as it
//    flies and never warms up.
// 4. Lava: after 30 s every channel carries lava; every blob sits under the cone's outline; lava reaching the sea makes
//    steam; and a blob far down a channel is colder (darker) than one near the crater.
// 5. Lightning: a click away from the crater strikes the plume ('lightning strike'), its bolt starts inside the plume,
//    the flash starts at 1 and is gone within 0.3 s, and the bolt is gone after BOLT_LIFE s. Strikes are counted.
// 6. Activity: paroxysm eases the lava flow above 0.95 and the plume above 1.1 and throws far more bombs than calm over
//    the same 30 s; calm brings the flow below 0.4; an unknown mode is ignored. Bursts come on their own, as often as
//    the mode says.
// 7. Drawing: static and moving points are finite, have a size, and every layer fits the page's LAYER_MAX buffers;
//    the status line reads like "volcano · active · N bombs in the air · lava flow 75% · N lightning strikes · next burst in N s".
// Usage: node sim-check.mjs           (checks the page)
//        control: node control-sim.mjs (same check with a crater click that never erupts; must fail)
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const here = (p) => fileURLToPath(new URL(p, import.meta.url));
const page = () => readFileSync(here('../index.html'), 'utf8');
export const pageSim = () => {
  const m = page().match(/\/\/ SIM-START[\s\S]*?\/\/ SIM-END/);
  assert.ok(m, 'SIM-START ... SIM-END block not found in index.html');
  return m[0];
};
const layerMax = () => {
  const m = page().match(/const LAYER_MAX = \[([\d,\s]+)\]/);
  assert.ok(m, 'LAYER_MAX not found in index.html');
  return m[1].split(',').map(Number);
};

const NAMES = ['rng', 'makeSim', 'stepSim', 'poke', 'erupt', 'strike', 'setActivity', 'emitStatic', 'emitDynamic', 'statusText',
               'coneY', 'pointAt', 'plumeX', 'plumeHalf', 'lavaCol', 'ACT', 'SEA_Y', 'CRATER_Y', 'CRATER_HALF', 'SPOT_LIFE',
               'BOLT_LIFE', 'BURST_BOMBS', 'WORLD_H'];
const load = (code) => new Function(`${code}\nreturn { ${NAMES.join(', ')} };`)();
const run = (S, sim, seconds, each) => {
  for (let i = 0; i < Math.round(seconds * 30); i++) { S.stepSim(sim, 1 / 30); if (each) each(sim); }
};
const ASPECT = 16 / 9;
const quiet = (sim) => { sim.nextBurst = 1e9; };   // no bursts of its own during a test

export function check(code) {
  const S = load(code);

  // 1. determinism
  const r1 = S.rng(1), r2 = S.rng(1);
  for (let i = 0; i < 1000; i++) { const v = r1(); assert.ok(v >= 0 && v < 1, `rng value ${v} outside 0..1`); assert.equal(v, r2()); }
  const d1 = S.makeSim(ASPECT, 3), d2 = S.makeSim(ASPECT, 3);
  S.poke(d1, d1.L.cx, S.CRATER_Y); S.poke(d2, d2.L.cx, S.CRATER_Y);
  run(S, d1, 20); run(S, d2, 20);
  const snap = (d) => [d.bombs, d.spots, d.blobs, d.ash.slice(0, 50), d.steam, d.bolts, d.flow, d.plume, d.glow, d.burst, d.strikes, d.bursts];
  assert.deepEqual(snap(d1), snap(d2), 'same seed gave different eruptions');

  // 2. the cone and the channels
  const g = S.makeSim(ASPECT, 1), L = g.L;
  const rim = S.coneY(L.cx + S.CRATER_HALF + 0.1, L), mid = S.coneY(L.cx, L);
  assert.ok(Math.abs(rim - S.CRATER_Y) < 1, `the crater rim stands at ${rim.toFixed(2)}, not near ${S.CRATER_Y}`);
  assert.ok(mid < rim - 0.8, `no dip in the crater (${mid.toFixed(2)} vs rim ${rim.toFixed(2)})`);
  for (const x of [L.cx - L.R - 2, L.cx + L.R + 2]) {
    const y = S.coneY(x, L);
    assert.ok(y > S.SEA_Y && y < S.SEA_Y + 2, `the cone's foot at x ${x.toFixed(1)} is at ${y.toFixed(2)}, not on the shore`);
  }
  assert.equal(g.channels.length, 4);
  for (const [c, ch] of g.channels.entries()) {
    assert.ok(Math.abs(ch.pts[0][0] - L.cx) < S.CRATER_HALF, `channel ${c} does not start at the crater`);
    for (let d = 0; d < ch.len; d += 0.5) {
      const [x, y] = S.pointAt(ch, d);
      assert.ok(y < S.coneY(x, L), `channel ${c} leaves the cone at ${x.toFixed(2)}, ${y.toFixed(2)}`);
    }
    assert.equal(ch.sea, c < 2, `channel ${c} sea flag`);
    if (ch.sea) assert.ok(ch.pts[ch.pts.length - 1][1] < S.SEA_Y + 1, `channel ${c} stops short of the sea`);
  }

  // 3. an eruption
  const e = S.makeSim(ASPECT, 1);
  quiet(e);
  e.mode = 'calm'; e.bombAcc = -1e9;                          // only the burst's bombs
  const before = e.bombs.length;
  assert.equal(S.poke(e, L.cx + 1, S.CRATER_Y + 2), 'eruption');
  assert.equal(e.burst, 1);
  assert.equal(e.bombs.length - before, S.BURST_BOMBS, `an eruption threw ${e.bombs.length - before} bombs`);
  let landedBy = -1, maxSpots = 0;
  const lastT = new Map(e.bombs.map((b) => [b, b.T]));
  for (let i = 1; i <= 8 * 30; i++) {
    S.stepSim(e, 1 / 30);
    for (const b of e.bombs) { if (lastT.has(b)) assert.ok(b.T <= lastT.get(b), 'a bomb warmed up'); lastT.set(b, b.T); }
    maxSpots = Math.max(maxSpots, e.spots.length);
    if (e.bombs.length === 0 && landedBy < 0) { landedBy = i / 30; break; }
  }
  assert.ok(landedBy > 0, `${e.bombs.length} bombs still in the air after 8 s`);
  assert.ok(maxSpots >= 10, `only ${maxSpots} glowing spots from an eruption`);
  for (const s of e.spots) assert.ok(Math.abs(s.y - S.coneY(s.x, L)) < 1e-9, 'a spot is not on the ground');
  run(S, e, S.SPOT_LIFE + 0.5);
  assert.equal(e.spots.length, 0, 'spots did not fade');

  // 4. lava
  const f = S.makeSim(ASPECT, 1);
  quiet(f);
  let steamSeen = 0;
  run(S, f, 30, (s) => { steamSeen = Math.max(steamSeen, s.steam.length); });
  for (let c = 0; c < 4; c++) assert.ok(f.blobs.some((b) => b.ch === c), `no lava in channel ${c}`);
  for (const b of f.blobs) {
    const [x, y] = S.pointAt(f.channels[b.ch], b.d);
    assert.ok(y < S.coneY(x, L) + 0.8, `a lava blob floats above the cone at ${x.toFixed(2)}, ${y.toFixed(2)}`);
  }
  assert.ok(steamSeen > 0, 'lava reaching the sea made no steam');
  const lum = (c) => Math.max(...c);
  const hot = [], cold = [];
  S.emitDynamic(f, (x, y, r, gg, bl, size, layer) => { if (layer === 0 && size === 0.5) (y > 30 ? hot : y < 18 ? cold : []).push(lum([r, gg, bl])); });
  const avg = (a) => a.reduce((p, q) => p + q, 0) / a.length;
  assert.ok(hot.length > 5 && cold.length > 5, `too few blobs to compare (${hot.length} high, ${cold.length} low)`);
  assert.ok(avg(cold) < avg(hot) - 0.15, `lava low on the cone (${avg(cold).toFixed(2)}) is not darker than near the crater (${avg(hot).toFixed(2)})`);

  // 5. lightning
  const l = S.makeSim(ASPECT, 1);
  quiet(l);
  l.mode = 'calm';
  const strikes = l.strikes;
  assert.equal(S.poke(l, 5, 55), 'lightning strike');
  assert.equal(l.strikes, strikes + 1);
  assert.equal(l.flash, 1);
  const bolt = l.bolts[l.bolts.length - 1];
  assert.ok(Math.abs(bolt.x - S.plumeX(bolt.y, L)) <= S.plumeHalf(bolt.y, l.plume) + 1e-9, 'the bolt is outside the plume');
  assert.ok(bolt.pts.length > 4 && bolt.br.length >= 1, 'the bolt has no shape');
  run(S, l, 0.3);
  assert.ok(l.flash < 0.01, `the flash still lit at ${l.flash.toFixed(3)} after 0.3 s`);
  run(S, l, S.BOLT_LIFE);
  assert.ok(!l.bolts.includes(bolt), 'the bolt did not fade');

  // 6. activity
  const p = S.makeSim(ASPECT, 1, 'paroxysm'), c6 = S.makeSim(ASPECT, 1, 'calm');
  quiet(p); quiet(c6);
  let pb = 0, cb = 0;
  run(S, p, 30, (s) => { pb += s.bombs.length; });
  run(S, c6, 30, (s) => { cb += s.bombs.length; });
  assert.ok(pb > 8 * cb, `paroxysm kept ${pb} bomb-frames in the air, calm ${cb}`);
  const m = S.makeSim(ASPECT, 1, 'calm');
  S.setActivity(m, 'paroxysm');
  run(S, m, 12);
  assert.ok(m.flow > 0.95 && m.plume > 1.1, `paroxysm eased to flow ${m.flow.toFixed(2)}, plume ${m.plume.toFixed(2)}`);
  S.setActivity(m, 'calm');
  run(S, m, 12);
  assert.ok(m.flow < 0.4, `calm left the flow at ${m.flow.toFixed(2)}`);
  S.setActivity(m, 'dormant');
  assert.equal(m.mode, 'calm', 'an unknown activity was accepted');
  const auto = S.makeSim(ASPECT, 1, 'paroxysm');
  run(S, auto, 60);
  const [lo, hi] = [S.ACT.paroxysm[6], S.ACT.paroxysm[7]];
  assert.ok(auto.bursts >= Math.floor(52 / hi) && auto.bursts <= Math.ceil(60 / lo) + 1, `${auto.bursts} bursts of its own in a minute of paroxysm`);

  // 7. drawing and status
  const max = layerMax();
  const s7 = S.makeSim(ASPECT, 1, 'paroxysm');
  S.erupt(s7);
  S.strike(s7, s7.L.cx, 50);
  run(S, s7, 2);
  S.strike(s7, s7.L.cx, 50);
  const stat = [0, 0, 0, 0, 0], dyn = [0, 0, 0, 0, 0];
  const ok = (x, y, r, gg, bl, size) => assert.ok(size > 0 && Number.isFinite(x + y + r + gg + bl + size), 'a point is not finite');
  S.emitStatic(s7, (x, y, r, gg, bl, size, layer) => { stat[layer]++; ok(x, y, r, gg, bl, size); });
  S.emitDynamic(s7, (x, y, r, gg, bl, size, layer) => { dyn[layer]++; ok(x, y, r, gg, bl, size); });
  assert.ok(stat[2] > 1000, `the static layer drew too little: ${stat}`);
  assert.ok(dyn[0] > 500 && dyn[1] > 200 && dyn[3] > 300 && dyn[4] > 100, `moving layers drew too little: ${dyn}`);
  for (let i = 0; i < 5; i++) {
    assert.ok(stat[i] + dyn[i] <= max[i], `layer ${i} needs ${stat[i] + dyn[i]} points but LAYER_MAX holds ${max[i]}`);
  }
  const s8 = S.makeSim(ASPECT, 1);
  assert.match(S.statusText(s8), /^volcano · active · \d+ bombs in the air · lava flow 75% · 0 lightning strikes · next burst in \d+ s$/);
  return true;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  check(pageSim());
  console.log('sim-check passed: determinism, cone and channels, eruption with landing bombs and fading spots, lava cooling down the cone with steam at the sea, lightning in the plume, activity modes and bursts, drawing and status');
}
