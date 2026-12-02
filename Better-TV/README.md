# Better TV

A clean, Google-TV-inspired replacement home experience for LG webOS, built around the apps this household actually uses: Prime Video, Disney+, Netflix, YouTube, and NFL football.

Tested on an LG 65NANO85UNA running webOS 5.6.2. No root is required.

## Version

This source is **1.27.0**. The `.ipk` in this folder is still the older 1.26.0 package; run `build.ps1` to make the 1.27.0 one (see below). Changes are in [docs/RELEASE-NOTES-1.27.0.md](docs/RELEASE-NOTES-1.27.0.md).

## What it does

- Puts Prime Video, Disney+, Netflix, and YouTube in the first row with real brand artwork.
- Shows your team's live or next game on the home screen: official logos, records, score or kickoff time, channel, and a live countdown.
- Shows a live score strip for NFL, NBA, and Soccer (Premier League, La Liga, Serie A, Bundesliga, Ligue 1, Champions League, MLS, Liga MX). GREEN on the remote switches sport.
- Asks for your favorite team in each competition on first launch; YELLOW reopens that screen. Favorites get a gold outline.
- Puts real press photos behind the home screen, and this week's real game highlights behind the Prime card.
- Opens a full-screen highlights reel with RED; LEFT/RIGHT skip clips. The same reel starts quietly after five minutes without input.
- Pops up big NFL news only: serious injuries, trades, signings, releases, firings, suspensions, retirements.
- Opens live NFL standings with BLUE, with an **If the season ended today** playoff tree on YELLOW.
- Hides the sports layer on lower app rows so it never blocks the grid.
- Shows game times in Mountain Time, matching the home clock.

Scores, logos, photos, clips and news come from ESPN's public feeds and need the TV to be online. `node tools/check-feeds.js` checks those feeds.

![NFL playoff picture](docs/screenshots/playoff-picture.png)

## Repository layout

- `app/` — complete webOS application.
- `service/` — Home Helper/session-renewal service.
- `docs/` — official data sources, AI handoff notes, and screenshots.
- `install.ps1` — installs a packaged IPK onto a configured webOS device.
- `build.ps1` — validates and packages the source with LG's webOS CLI.
- `download/` — the single all-in-one release ZIP.

## Quick install

1. Install LG's webOS TV CLI.
2. Install LG's Developer Mode app on the TV and enable **Developer Mode** and **Key Server**.
3. Add the TV with `ares-setup-device` and fetch its key with `ares-novacom --device <DEVICE_NAME> --getkey`.
4. Extract the complete ZIP.
5. Run:

```powershell
.\install.ps1 -DeviceName '<DEVICE_NAME>'
```

Developer Mode sessions expire unless renewed. Home-button replacement behavior also varies by webOS firmware.

## Build from source

```powershell
.\build.ps1
```

This validates `app/google-tv-setup.js` and creates an IPK under `build/`, which is where `install.ps1` looks for it.

## Sports-data note

Live data comes from ESPN's public, unofficial feeds, which can change without notice. When a feed fails, the home screen keeps the last good scores; the NFL standings fall back to the built-in November 30, 2026 snapshot. The playoff tree is a projection from the current seeds, not an official bracket.

Brand marks and NFL footage remain the property of their respective owners. This project is intended for personal, non-commercial use.
