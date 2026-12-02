# LG TV Sports Home: handoff for the next AI

Written 2026-12-01. The owner is not a programmer: explain things in plain words, one step at a time.

## What the owner wants

A clean, modern, Apple TV-style home screen on his LG TV, built around sports. NFL first, then soccer and NBA. Real team logos, live scores, weekly highlights, a first-run favourite-team picker, and a pop-up for big NFL news only (injuries, trades and similar). He also asked for the highest frame rate the TV can manage, and for the TV to be rooted (see the notes at the end).

## The TV

- LG 65NANO85UNA, webOS 5.6.2, firmware 04.64.00. The web engine is Chromium 68 and the service runtime is an old Node.
- Developer Mode is on. LG CLI device name `lgtv`, IP 192.168.1.103 on his home network.
- The TV is not rooted, so the remote's Home button still opens LG's own home. The launcher is opened as an app.

## What is in this repo

| Folder | What it is |
|---|---|
| `APL-Launcher/source` | **The current home screen, installed on the TV.** A git clone of [APL Launcher](https://github.com/Knikt/APL-Launcher) 1.3.12 by Knikt (MIT) with a Sports tile added. Read `SPORTS.md` first. Upstream's own history is kept; the commit "Add Sports tile" holds every change against upstream. |
| Release "v1.3.12-sports" (GitHub Releases) | The built package `com.knikt.apllauncher_1.3.12_all.ipk` that is on the TV now. Build output (`dist/`) is not committed. |
| `Better-TV/app` | The earlier attempt (Better TV 1.27.0) with the same sports features. The owner did not like its look, so it is kept as a backup only. |

Left out on purpose: the original Better TV 1.26.0 package (the owner already has it) and the stock APL Launcher package, which has no Sports tile and must not be installed over this one.

## The sports work (APL Launcher)

- `launcher/js/sports.js` (new): everything the Sports tile does. Live ESPN data, the Top Shelf hero (your team's next or live game), the scores ticker, press photos, a muted highlight clip, standings with a playoff tree, the team picker, the highlights reel and the NFL news pop-up. Exposed as `APL.sports`.
- `launcher/css/sports.css` (new): its styles.
- `launcher/js/launcher.js`: the Sports tile, first in the dock.
- `launcher/js/webos.js`: dock favourites (Prime Video, YouTube, Netflix, Disney+).
- `launcher/js/updater.js`: auto-update turned off, because an upstream update would remove the Sports tile.
- `launcher/js/system.js`: Reduce Motion on by default (the biggest smoothness win on this TV).
- `webos/service/index.js`: fixes for the TV's old Node (no global `URL`; `https.get(url, options, cb)` unsupported). Without these, app icons failed with HTTP 400 and Developer Mode auto-renewal could not run.
- Data: ESPN's public feeds under `site.api.espn.com/apis/` (scoreboard, standings, news, team schedule). Logos come from `a.espncdn.com/i/teamlogos/`. ESPN's plain `/teams` list sends no CORS header, so the standings feed doubles as the team list. `node tools/check-sports-feeds.js` checks every feed.

## Build, install, preview

From `APL-Launcher/source`:

```
python tools/make-build.py --notes "what changed"   # only after changing the script list
python tools/check.py
python tools/make-webos.py
ares-install -d lgtv dist/com.knikt.apllauncher_1.3.12_all.ipk
ares-launch -d lgtv com.knikt.apllauncher
```

- The `ares-*` commands come from LG's webOS CLI (`npm i -g @webos-tools/cli`). A new PC needs `ares-setup-device` and then `ares-novacom --getkey`. The owner types the passphrase shown in the Developer Mode app. It is case-sensitive: capital letters.
- To preview on a PC, serve `launcher/` with any static web server and open it at a 1920x1080 viewport.
- To see the real TV, run `ares-inspect -d lgtv -a com.knikt.apllauncher`. It prints a DevTools `ws=` address you can drive with `Runtime.evaluate` and `Page.captureScreenshot`. Video does not show in those screenshots.

## Rules this TV forces (learned the hard way)

- **ES5 only.** No arrow functions, `let`/`const`, template strings, flex `gap`, `inset` or `backdrop-filter`. Outlines do not follow rounded corners.
- **One video at a time.** A loaded `<video>`, even a paused one, blocks every other video. That made the idle screen saver black. The Sports clip now fully unloads (`removeAttribute('src')` then `load()`) before the screen saver, during the reel, and after 10 s off-screen.
- **`play()` straight after `pause()` freezes the UI for seconds.** The clip waits for 2.5 s of stillness before it plays.
- **Keys.** APL Launcher drops fast repeated key presses on purpose. The red, green and blue remote keys belong to APL (Control Center, App Switcher, Home). New screens use `APL.Nav`, `APL.pushNav` and `APL.alert`.

## Frame rate ("as smooth as a real Apple TV")

- LG draws web apps at **60 fps at most**. The 120 Hz panel does not change that for apps, so 120 is not reachable from an app.
- Measured on the TV (requestAnimationFrame timer over the inspector): upstream APL with zooms and fades ran at about 31 fps. With Reduce Motion on, 53 to 60. With the clip-timing fixes, 47 to 57 while moving on and off the Sports tile, and 60 at rest.
- If you want it smoother: animate only `transform` and `opacity`, keep big blurred or shadowed layers off-screen, avoid relayout on focus moves, and measure before and after every change. Don't guess.

## Open items

- Standings screen: checked in the PC preview only, not by eye on the TV.
- Developer Mode renewal: the fixed helper should renew it automatically below 960 hours, but nobody has seen it succeed yet. To extend by hand, open the Developer Mode app on the TV and press EXTEND.
- Rooting: not done. The owner is fine losing the warranty. The community route is the webOS Homebrew Channel (see webosbrew.org); check that it supports firmware 04.64.00 before trying. Rooting would let the launcher take over the Home button.
