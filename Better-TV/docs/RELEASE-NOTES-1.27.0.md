# Better TV 1.27.0

The home screen is now a live sports hub instead of a fixed Nov 30 snapshot.

- **Live data.** Scores, records, kickoff times, channels, standings and the playoff tree come from ESPN's public feeds and refresh every minute. The built-in Nov 30 standings remain only as the offline fallback.
- **Three sports.** NFL, NBA and Soccer (Premier League, La Liga, Serie A, Bundesliga, Ligue 1, Champions League, MLS, Liga MX). GREEN on the remote steps through them.
- **Your teams.** A setup screen on first launch (YELLOW reopens it) picks one favorite per competition. Favorites get the big spot, a gold outline on the scoreboard and standings, and their own photos.
- **Real artwork.** Official team logos everywhere, and real press photos with their headline behind the home screen.
- **Real highlights.** This week's game-highlight clips play muted behind the Prime card. RED opens the full-screen highlights reel with sound; LEFT/RIGHT skip clips. The five-minute idle reel plays the same clips quietly.
- **NFL breaking news.** A pop-up for big stories only (serious injuries, trades, signings, releases, firings, suspensions, retirements), shown once each while the home screen is open.
- **Cleaner look.** Apple TV-style pill tabs, neutral glass surfaces, no dock band, a rounded focus ring, and the hero steps aside when you move to the lower app rows.
- Game times use the same Mountain Time conversion as the home clock.
- `node tools/check-feeds.js` checks that every feed still has the fields the home screen reads.

Remote keys on the home screen: RED highlights, GREEN next sport, YELLOW my teams, BLUE NFL standings (YELLOW inside standings switches to the playoff tree).

Not verified on the TV itself: this build was tested in a desktop browser at 1920×1080. The package in the repository root is still 1.26.0; run `build.ps1` to produce 1.27.0.
