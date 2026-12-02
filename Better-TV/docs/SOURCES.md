# Official sources

Snapshot date: November 30, 2026.

## Standings and playoff format

- NFL league standings: https://www.nfl.com/standings/league/2026/reg
- NFL 2026 schedule announcement and postseason format: https://media.nfl.com/football-information/2026/news/2026-nfl-schedule-announced
- Chiefs schedule: https://www.chiefs.com/schedule/2026/

The hypothetical playoff picture follows the official 14-team format: seven teams from each conference, the No. 1 seed receives a Wild Card bye, and the initial matchups are 2 vs. 7, 3 vs. 6, and 4 vs. 5.

## Official highlights

- NFL game highlights channel: https://www.nfl.com/videos/channel/game-highlights-vc
- Week 1: https://www.nfl.com/videos/broncos-vs-chiefs-highlights-week-1
- Week 2: https://www.nfl.com/videos/colts-vs-chiefs-highlights-week-2
- Week 3: https://www.nfl.com/videos/chiefs-vs-dolphins-highlights-week-3
- Week 4: https://www.nfl.com/videos/chiefs-vs-raiders-highlights-week-4
- Week 5: Chiefs bye; intentionally skipped.
- Week 6: https://www.nfl.com/videos/chargers-vs-chiefs-highlights-week-6
- Week 7: https://www.nfl.com/videos/chiefs-vs-seahawks-highlights-week-7
- Week 8: https://www.nfl.com/videos/game-highlights-chiefs-vs-broncos-week-8
- Week 9: https://www.nfl.com/videos/jets-vs-chiefs-highlights-week-9
- Week 10: https://www.nfl.com/videos/chiefs-vs-falcons-highlights-week-10
- Week 11: https://www.nfl.com/videos/cardinals-vs-chiefs-highlights-week-11
- Week 12: https://www.nfl.com/videos/game-highlights-chiefs-vs-bills-week-12
- Week 12 top plays: https://www.nfl.com/videos/top-plays-week-12-x8108

The app uses direct official NFL CDN playlists resolved from these pages. Delivery URLs can change.

## Live data (1.27.0)

Read by `app/google-tv-setup.js`; `tools/check-feeds.js` checks them.

- Scores, logos, channels and highlight clips: `https://site.api.espn.com/apis/site/v2/sports/<sport>/<league>/scoreboard`
- A team's next game: `.../<sport>/<league>/teams/<id>/schedule` (soccer needs `?fixture=true`)
- Photos and NFL breaking news: `.../<sport>/<league>/news`
- Standings and the team list for the setup screen: `https://site.api.espn.com/apis/v2/sports/<sport>/<league>/standings`

Leagues: `football/nfl`, `basketball/nba`, `soccer/eng.1`, `soccer/esp.1`, `soccer/ita.1`, `soccer/ger.1`, `soccer/fra.1`, `soccer/uefa.champions`, `soccer/usa.1`, `soccer/mex.1`.

ESPN's plain `/teams` list sends no CORS header, so a web app cannot read it; the standings feed is used instead.
