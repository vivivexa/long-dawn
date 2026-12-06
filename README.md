# LONG DAWN: a space exploration game

[![make.fun bounty](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/vivivexa/long-dawn/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/vivivexa/long-dawn/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)

Dawn on moonlet Sable lasts 90 minutes. You drive a surface rover under a ringed giant, across ridges, craters and boulder fields, while the dawn shadow sweeps in from the far side. Charge is solar: light refills it, shadow drains it, and every route is priced before you roll — charge and minutes, with the shadow stretch called out. Scan to make hidden sites answer, sample six discoveries, and let each find change the next move: geyser water melts the Crystal Cave seal, the wreck of the Tern yields a solar sail that puts Far Vent in reach, and the beacon's signal reveals the richest samples on Sable. Refit at the lander, spend your cores, and be home before the window closes.

## How to play

- **A/D or ←/→** — drive. The rover carries momentum, climbs pull against you, wheels kick dust and leave tracks in the regolith, and fast strikes on boulders cost hull.
- **SPACE** — scan. The expanding ring makes hidden sites pop onto the chart with their route prices.
- **E** — sample a site when you are close. Sampling takes a moment; the discovery lands with a burst, a banner and a log entry naming what it unlocks.
- **Click a site** — set the route. The dashed line follows the terrain and the chip quotes it: `GEYSER · 12 CHARGE · 3 MIN`.
- **LANDER** — park to refit: fit the Tern solar sail, a spare battery, or ridge tires (keys 1–3). Hull repairs while parked and solar charge flows in the light.
- **P** pause · **R** restart · **Enter** roll out.

Watch the HUD: CHARGE, the DAWN WINDOW counting down from 90, SAMPLES out of 6, HULL, the surface-arc chart with the shadowed stretch shaded, and the discovery log. Run the charge dry, breach the hull, or let the window close away from home, and the expedition ends. Chart all six samples and return to the lander to win.

## Modes

- `?seed=N` — deterministic Sable (default seed 7).
- `?auto=1` — autopilot: a careful dawn pilot scans, samples in dependency order, refits the sail and brings the chart home.
- `?fast=1` — accelerated simulation for playtesting.
- `?shot=cover|scan|discovery|refit&seed=7` — staged screenshot states.

## Run it

```
node serve.ts
```

Then open http://localhost:8080. No build step, no libraries, no network requests: every visual is drawn on canvas and every sound is synthesized with WebAudio at runtime.

## Structure

One task per file under `game/src/`: `config` (all tuning), `random` (seeded Sable), `world` (terrain relief, craters, rocks, sites), `rover` (thrust, drift dust, tracks, rock strikes), `input` (keyboard and click), `scan` (the answering pulse), `collect` (sampling and what discoveries change), `discovery-log` (finds and their consequences), `route` (route pricing and the dawn shadow), `refit-panel` (lander upgrades), `hud` (resource figures, surface arc, log, route chip), `render` (frame composition), `render-sky` (ringed planet and dawn), `render-terrain` (ridges, craters, tracks, shadow), `render-rover` (suspension, sail, scan ring), `render-sites` (landmark silhouettes and labels), `audio` (generated cues), `screens` (title, pause, end), `shots` (staged scenes), `autopilot` (the proving pilot) and `main` (boot, loop, judgement).

## License

MIT — see [LICENSE](LICENSE).
