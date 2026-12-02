# Sports tile (local addition)

This copy of [APL Launcher](https://github.com/Knikt/APL-Launcher) 1.3.12 by Knikt (MIT, see `LICENSE`) has one addition that upstream does not: a **Sports** tile, first in the dock.

## What it does

- **Top Shelf.** While the Sports tile has the focus, the Top Shelf shows your team's live or next game (official logos, records, score or kickoff countdown, channel), a strip of live scores, real press photos, and this week's highlight clips playing muted.
- **OK on the tile** opens a menu: highlights reel (◀ ▶ skip, BACK close), NFL standings and playoff tree (◀ ▶ switch), NBA, Soccer, and My teams.
- **My teams.** One favorite per competition: NFL, NBA, Premier League, La Liga, Serie A, Bundesliga, Ligue 1, Champions League, MLS, Liga MX. Favorites get the big spot and a gold outline. The picker opens by itself the first time the tile is opened.
- **NFL news pop-up** for big stories only (serious injuries, trades, signings, releases, firings, suspensions, retirements), once each, anywhere in the launcher.

Every other tile keeps APL Launcher's own Top Shelf and behaviour.

## Files

| File | Change |
|---|---|
| `launcher/js/sports.js` | New. Everything the tile draws and fetches. |
| `launcher/css/sports.css` | New. Its styles. |
| `launcher/js/launcher.js` | The tile in `virtualApps()`, placed first in the dock in `buildList()`. |
| `launcher/index.html`, `tools/make-build.py` | Load the two new files (`js/build.js` and `version.json` regenerated). |
| `launcher/js/updater.js` | No automatic update check: an update from upstream would remove the tile. |
| `tools/check-sports-feeds.js` | New. `node tools/check-sports-feeds.js` checks the data feeds. |
| `webos/service/index.js` | Works on this TV's older Node (webOS 5): no global `URL`, and `https.get()` without a separate options argument. Without it app icons failed (HTTP 400) and the Developer Mode renewal call could not run. |
| `launcher/js/webos.js` | Dock favorites for this household: Prime Video, YouTube, Netflix, Disney+. |
| `launcher/js/system.js` | Reduce Motion on by default (see Smoothness). |

Data comes from ESPN's public, unofficial feeds, which can change without notice. When a feed fails the shelf keeps the last good scores.

## Smoothness on this TV

Measured over the TV's remote inspector (frames a second while the focus moves along the dock):

- Upstream alone, zooms and fades on: about 31. With Settings › Reduce Motion on: 53 to 60. So Reduce Motion is on by default in this copy.
- The highlight clip: a `play()` right after a `pause()` froze the launcher for up to 5 seconds when the focus left the Sports tile and came straight back. The clip now starts only after the shelf has been in view, untouched, for 2.5 seconds; leaving pauses it at once.
- The Sports shelf is shown and hidden without a fade, and coming back to the tile no longer redraws or refetches (at most one refresh a minute).
- After these: 47 to 57 while moving on and off the Sports tile, 60 at rest, worst frame about 0.1 to 0.25 s.

## One video at a time

This TV plays a single video at once. While the Sports clip held the player, APL Launcher's Aerial screen saver loaded its video but never played it, and the idle screen stayed black. `sports.js` now unloads its clip (not just pauses it) half a minute before the screen saver is due and while it runs, during the highlights reel, and after the shelf has been out of view for 10 seconds. Checked on the TV: the screen saver's video plays, a key brings the clip back, and the reel plays and skips.

## Status

Installed and running on the TV (LG 65NANO85UNA, webOS 5.6.2, Chromium 68) on 2026-12-01: the Home Screen, the dock, app icons, the Sports shelf with live scores and logos, and the highlight clip all load there. Tony confirmed by eye that the highlight video plays behind the scores. The rest was checked through the TV's remote inspector, not by eye for every screen. On the TV so far: the Sports menu, the highlights reel and the screen saver; the standings screen was checked in the PC preview only. The Developer Mode renewal is fixed in code but not yet seen to succeed on this TV.

To build and install: `python tools/make-webos.py`, then `ares-install -d lgtv dist/com.knikt.apllauncher_1.3.12_all.ipk` and `ares-launch -d lgtv com.knikt.apllauncher`.
