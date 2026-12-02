# AI coding handoff

This is a working LG webOS 5.6.2 project. Improve it without replacing its compatibility layer.

## Main customization files

- `app/google-tv-setup.js` — app order, Chiefs feature, countdown, standings, playoff tree, idle playlist, and remote controls.
- `app/google-tv-custom.css` — all custom 1920×1080 presentation.
- `app/brand-*.svg` — code-native app artwork.
- `app/appinfo.json` — package metadata and version.
- `service/` — Home Helper and session-renewal code.

Avoid broad rewrites of upstream `app/app.js` unless necessary.

## Compatibility rules

- Keep custom JavaScript ES5-compatible: use `var` and normal functions; avoid modules, optional chaining, and unsupported modern APIs.
- Design for a 1920×1080 remote-first interface.
- Preserve OK, Back (`461`/`27`), blue (`406`), and yellow (`405`) behavior.
- Older LG media firmware reliably handles one HLS decoder. The implementation intentionally reuses one video element for the Prime preview and idle reel.
- Preserve the five-minute idle timeout, 0.12 volume, wake-on-input, and failed-stream skip.
- Do not add tracking, advertisements, account credentials, or unofficial video mirrors.

## Sports behavior

- Standings and playoff seeds are a static snapshot in `google-tv-setup.js`.
- The playoff tree is a projection, not a prediction. Wild Card pairings are fixed by seeds; the Divisional round explains reseeding instead of pretending the matchups are already known.
- Update the standings arrays, matchup copy, countdown target, and official highlight URLs together each week.

Before packaging, increment `appinfo.json`, run `node --check app/google-tv-setup.js`, package, install, and inspect on real LG hardware.
