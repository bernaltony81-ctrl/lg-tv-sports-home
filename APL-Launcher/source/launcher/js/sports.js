/* ============================================================
   sports.js — the Sports tile and its Top Shelf. Not part of upstream APL Launcher:
   added for this TV (see SPORTS.md at the top of the repository).

   - While the Sports tile has the focus on the Home Screen, the Top Shelf shows a
     favorite team's live or next game, a strip of scores, real press photos and this
     week's highlight clips, muted.
   - OK on the tile opens a menu: highlights reel, NFL standings and playoff tree,
     the other sports, the favorite-team picker.
   - A pop-up for big NFL news, anywhere in the launcher.
   Data: ESPN's public feeds (tools/check-sports-feeds.js checks them). Everything is
   drawn by this file; the Home Screen only gets a tile (launcher.js, virtualApps).
   ============================================================ */
(function (global) {
    "use strict";

    var APL = global.APL = global.APL || {};
    var doc = global.document, K = APL.KEY;
    var ESPN = "https://site.api.espn.com/apis/";

    /* Each path is one ESPN competition; names are what the team picker calls them. */
    var leagues = [
        { key: "nfl", label: "NFL", starts: "Kickoff", paths: ["football/nfl"], names: ["NFL"] },
        { key: "nba", label: "NBA", starts: "Tip-off", paths: ["basketball/nba"], names: ["NBA"] },
        { key: "soccer", label: "Soccer", starts: "Kick-off", homeFirst: true,
          paths: ["soccer/eng.1", "soccer/esp.1", "soccer/ita.1", "soccer/ger.1", "soccer/fra.1",
                  "soccer/uefa.champions", "soccer/usa.1", "soccer/mex.1"],
          names: ["Premier League", "La Liga", "Serie A", "Bundesliga", "Ligue 1", "Champions League", "MLS", "Liga MX"] }
    ];
    /* Favorite team per competition: { "football/nfl": { id, abbr, name, logo }, ... }.
       Nothing saved yet means the picker has never been finished. */
    var FAVORITES = "apl.sports.favorites", NEWS_SEEN = "apl.sports.newsSeen";
    var favorites = {}, firstRun = true;
    try {
        firstRun = global.localStorage.getItem(FAVORITES) === null;
        favorites = JSON.parse(global.localStorage.getItem(FAVORITES)) || {};
    } catch (e) {}
    if (typeof favorites !== "object" || favorites instanceof Array) favorites = {};

    var league = leagues[0], featured = null, on = false;
    var tickerPage = 0, photoIndex = -1, photoLayer = 0, clipIndex = 0;
    var standings = null, standingsAt = 0, standingsView = "standings", newsAt = 0, newsTimer = null;
    var setupSteps = [], setupStep = 0, setupTeams = null, setupShownAt = 0;
    var reelList = [], reelIndex = 0;
    var DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
    var MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    /* Big stories only: serious injuries, trades, signings, cuts, firings, suspensions, retirements, deaths. */
    var BIG_NEWS = new RegExp("\\b(torn|tears?|acl|achilles|fracture[ds]?|season-ending|out for (the )?(season|year)|" +
        "(rest|remainder) of (the )?season|injured reserve|trade[ds]?|trading|acquir(e|es|ed|ing)|sign(s|ed|ing)? with|" +
        "releas(e|es|ed|ing)|fire[ds]?|firing|suspend(s|ed)?|suspension|retir(e|es|ed|ing|ement)|dies|dead|arrested|" +
        "benche[ds]|benching)\\b", "i");

    leagues.forEach(function (item) {
        item.teams = {};
        item.paths.forEach(function (path, i) { setupSteps.push({ path: path, name: item.names[i] }); });
    });

    /* ---------- the layers ---------- */
    function make(id, html) {
        var e = doc.createElement("div");
        e.id = id;
        e.innerHTML = html || "";
        return e;
    }
    var backdrop = make("sportsBackdrop", '<div class="sp-photo"></div><div class="sp-photo"></div><video></video><div class="sp-shade"></div>');
    var hub = make("sportsHub", '<div class="sp-feature"></div><div class="sp-caption"></div><div class="sp-ticker"></div>');
    var panel = make("sportsPanel"), setup = make("sportsSetup"), news = make("sportsNews");
    var reel = make("sportsReel", '<video></video><div class="sp-reel__shade"></div><div class="sp-reel__brand">Game highlights</div>' +
        '<div class="sp-reel__meta"><div class="sp-reel__week"></div><h2></h2><p></p></div>' +
        '<div class="sp-reel__hint">◀ ▶ Skip &nbsp;•&nbsp; BACK Close</div>');
    var photos = backdrop.querySelectorAll(".sp-photo"), clip = backdrop.querySelector("video");
    var feature = hub.querySelector(".sp-feature"), caption = hub.querySelector(".sp-caption"), ticker = hub.querySelector(".sp-ticker");
    var reelVideo = reel.querySelector("video");
    var scrim = doc.querySelector(".scrim");

    /* Above the app artwork and its scrim, below the dock, the clock and every other screen. */
    if (scrim && scrim.parentNode) scrim.parentNode.insertBefore(backdrop, scrim.nextSibling);
    else doc.body.appendChild(backdrop);
    [hub, panel, setup, reel, news].forEach(function (layer) { doc.body.appendChild(layer); });

    clip.muted = true;
    clip.setAttribute("playsinline", "");

    /* ---------- small tools ---------- */
    function esc(value) {
        return String(value == null ? "" : value).replace(/[&<>"']/g, function (ch) {
            return "&#" + ch.charCodeAt(0) + ";";
        });
    }

    function getJSON(url, done) {
        var request = new global.XMLHttpRequest();
        request.open("GET", url, true);
        request.timeout = 12000;
        request.onload = function () {
            var data = null;
            try { data = JSON.parse(request.responseText); } catch (e) {}
            done(request.status === 200 ? data : null);
        };
        request.onerror = request.ontimeout = function () { done(null); };
        request.send();
    }

    function clockTime(ms) {
        var date = new Date(ms), hours = date.getHours(), minutes = date.getMinutes();
        return (hours % 12 || 12) + ":" + (minutes < 10 ? "0" : "") + minutes + " " + (hours < 12 ? "AM" : "PM");
    }

    function dayLabel(ms, withDate) {
        var date = new Date(ms);
        if (date.toDateString() === new Date().toDateString()) return "Today";
        return DAYS[date.getDay()] + (withDate ? ", " + MONTHS[date.getMonth()] + " " + date.getDate() : "");
    }

    function safeUrl(url, ending) {
        return new RegExp("^https:\\/\\/[^'\"()\\s\\\\]+" + (ending || "") + "$").test(url);
    }

    /* ---------- ESPN: games ---------- */
    function teamSide(entry) {
        var team = entry.team || {}, score = entry.score, record = (entry.records || entry.record || [])[0] || {};
        return {
            id: String(team.id || ""),
            abbr: team.abbreviation || "",
            name: team.shortDisplayName || team.displayName || "",
            logo: team.logo || (team.logos && team.logos[0] && team.logos[0].href) || "",
            color: /^[0-9a-f]{6}$/i.test(team.color) ? "#" + team.color : "",
            score: score && typeof score === "object" ? score.displayValue : score,
            record: record.summary || record.displayValue || "",
            winner: entry.winner === true
        };
    }

    /* Scoreboard and team-schedule events differ slightly; both end up in this one shape. */
    function parseGame(event, label) {
        var match = event.competitions[0], status = match.status.type, tv = (match.broadcasts || [])[0] || {},
            season = event.seasonType || event.season || {},
            game = {
                time: Date.parse(event.date),
                state: status.state,
                detail: status.shortDetail || "",
                // Week numbers only mean something in the regular season (type 2).
                note: season.type === 2 && event.week && event.week.number ? "Week " + event.week.number :
                    (match.notes && match.notes[0] && match.notes[0].headline) || label || "",
                tv: (tv.names && tv.names[0]) || (tv.media && tv.media.shortName) || "",
                venue: (match.venue && match.venue.fullName) || ""
            };
        match.competitors.forEach(function (entry) {
            game[entry.homeAway === "home" ? "home" : "away"] = teamSide(entry);
        });
        (match.headlines || []).some(function (headline) {
            return (headline.video || []).some(function (video) {
                var source = (video.links && video.links.source) || {}, url = (source.HD && source.HD.href) || source.href;
                if (!safeUrl(url, "\\.mp4")) return false;
                game.clip = { week: game.note, title: video.headline || "", url: url };
                return true;
            });
        });
        return game.home && game.away ? game : null;
    }

    function parseGames(data, label) {
        var games = [];
        ((data && data.events) || []).forEach(function (event) {
            var game;
            try { game = parseGame(event, label); } catch (e) {}
            if (game) games.push(game);
        });
        return games;
    }

    function remember(target, side) {
        var known = target.teams[side.abbr] || (target.teams[side.abbr] = {});
        if (side.color) known.color = side.color;
        if (side.record) known.record = side.record;
    }

    function hasFavorite(game, target) {
        var ids = target.paths.map(function (path) { return favorites[path] && favorites[path].id; }).filter(Boolean);
        return ids.indexOf(game.away.id) >= 0 || ids.indexOf(game.home.id) >= 0;
    }

    function nflFavorite() {
        return (favorites["football/nfl"] || {}).abbr || "";
    }

    function loadScores(target) {
        var pending = target.paths.length, games = [], answered = 0, order = { "in": 0, pre: 1, post: 2 };
        target.paths.forEach(function (path, i) {
            getJSON(ESPN + "site/v2/sports/" + path + "/scoreboard", function (data) {
                if (data) {
                    answered += 1;
                    games = games.concat(parseGames(data, target.names[i]));
                }
                pending -= 1;
                if (pending) return;
                target.tried = true;
                // A failed refresh keeps the last good scores on screen.
                if (answered) {
                    games.sort(function (a, b) { return (order[a.state] - order[b.state]) || (a.time - b.time); });
                    games.forEach(function (game) {
                        remember(target, game.away);
                        remember(target, game.home);
                    });
                    target.games = games;
                    target.updated = Date.now();
                    // This week's highlight clips, a favorite team's game first.
                    target.clips = games.filter(function (game) { return game.clip && hasFavorite(game, target); })
                        .concat(games.filter(function (game) { return game.clip && !hasFavorite(game, target); }))
                        .map(function (game) { return game.clip; });
                }
                if (target === league) {
                    render();
                    if (clip.getAttribute("src") !== clipUrl()) playClip();
                }
            });
        });
    }

    /* Next fixture of each favorite team, for the days it is not on the scoreboard. */
    function loadNext(target) {
        var found = [], pending = 0, answered = 0;
        if (Date.now() - (target.nextAt || 0) < 600000) return;
        target.nextAt = Date.now();
        target.paths.forEach(function (path, i) {
            var team = favorites[path];
            if (!team) return;
            pending += 1;
            getJSON(ESPN + "site/v2/sports/" + path + "/teams/" + encodeURIComponent(team.id) + "/schedule" +
                // Soccer schedules list past results unless fixtures are asked for.
                (path.indexOf("soccer/") === 0 ? "?fixture=true" : ""), function (data) {
                var next = parseGames(data, target.names[i]).filter(function (game) { return game.state !== "post"; })[0];
                if (data) answered += 1;
                if (next) found.push(next);
                pending -= 1;
                if (pending) return;
                // Nothing answered (offline): keep the last known fixture and try again next minute.
                if (!answered) {
                    target.nextAt = 0;
                    return;
                }
                found.sort(function (a, b) { return a.time - b.time; });
                target.next = found[0] || null;
                if (target === league) render();
            });
        });
        if (!pending) target.next = null;
    }

    function loadPhotos(target) {
        var path;
        if (Date.now() - (target.photosAt || 0) < 1800000) return;
        target.photosAt = Date.now();
        // Photos of the favorite team when there is one, else the competition's top stories.
        path = target.paths.filter(function (item) { return favorites[item]; })[0] || target.paths[0];
        getJSON(ESPN + "site/v2/sports/" + path + "/news?limit=40" +
            (favorites[path] ? "&team=" + encodeURIComponent(favorites[path].id) : ""), function (data) {
            var found = [];
            ((data && data.articles) || []).forEach(function (article) {
                (article.images || []).some(function (image) {
                    // Only wide press photos are sharp enough for a full-screen backdrop.
                    if (!(image.width >= 1200) || !safeUrl(image.url)) return false;
                    found.push({ url: image.url, text: article.headline || "" });
                    return true;
                });
            });
            if (!found.length) {
                target.photosAt = 0;
                return;
            }
            target.photos = found;
            if (target === league) {
                photoIndex = -1;
                nextPhoto();
            }
        });
    }

    function loadStandings() {
        getJSON(ESPN + "v2/sports/football/nfl/standings", function (data) {
            var live = {};
            try {
                data.children.forEach(function (conference) {
                    live[conference.abbreviation] = conference.standings.entries.map(function (entry) {
                        var stats = {};
                        entry.stats.forEach(function (stat) { stats[stat.name] = stat.displayValue; });
                        remember(leagues[0], { abbr: entry.team.abbreviation, record: stats.overall });
                        return [stats.playoffSeed, entry.team.abbreviation, entry.team.displayName, stats.overall];
                    }).sort(function (a, b) { return a[0] - b[0]; });
                });
                // The playoff tree reads seeds 1 to 7.
                if (live.AFC.length < 7 || live.NFC.length < 7) return;
            } catch (e) {
                return;
            }
            standings = live;
            standingsAt = Date.now();
            renderPanel();
            renderFeature();
        });
    }

    /* At most once a minute per sport: coming back to the tile must not fetch and redraw every time. */
    function refresh(now) {
        if (!now && Date.now() - (league.refreshedAt || 0) < 55000) return;
        league.refreshedAt = Date.now();
        loadScores(league);
        loadNext(league);
        loadPhotos(league);
        if (Date.now() - standingsAt > 1800000) loadStandings();
    }

    /* ---------- the Top Shelf ---------- */
    /* A favorite team's live or upcoming game first, then its next fixture, then the top of the board. */
    function pickFeatured() {
        var games = league.games || [],
            mine = games.filter(function (game) { return hasFavorite(game, league); }),
            open = mine.filter(function (game) { return game.state !== "post"; });
        return open[0] || (league.next && league.next.time > Date.now() ? league.next : null) || mine[0] || games[0] || null;
    }

    function logoTag(side) {
        return '<span class="sp-logo">' + (side.logo ? '<img src="' + esc(side.logo) +
            '" alt="" onerror="this.style.visibility=\'hidden\'">' : "") + "</span>";
    }

    function lost(side, game) {
        return game.state === "post" && !side.winner && (game.away.winner || game.home.winner);
    }

    function heroRow(side, game) {
        var known = league.teams[side.abbr] || {};
        return '<div class="sp-row' + (lost(side, game) ? " is-lost" : "") + '">' + logoTag(side) +
            "<strong>" + esc(side.name) + "</strong><small>" + esc(side.record || known.record || "") + "</small>" +
            (game.state === "pre" ? "" : "<em>" + esc(side.score) + "</em>") + "</div>";
    }

    function teamColor(side) {
        return side.color || (league.teams[side.abbr] || {}).color || "#26537a";
    }

    function renderFeature() {
        var game = featured, first, second, words = { pre: "Next game", "in": "Live", post: "Final" };
        if (firstRun) {
            feature.innerHTML = '<div class="sp-kicker">Sports</div><h1>Pick your teams</h1>' +
                '<p class="sp-meta">Press OK to choose a favorite in the NFL, the NBA and the big soccer leagues.</p>';
            return;
        }
        if (!game) {
            feature.innerHTML = '<div class="sp-kicker">' + league.label + "</div><h1>" +
                (league.games ? "No games right now" : league.tried ? "Scores unavailable" : "Loading scores") + "</h1>";
            return;
        }
        first = league.homeFirst ? game.home : game.away;
        second = league.homeFirst ? game.away : game.home;
        backdrop.style.setProperty("--glow-a", teamColor(first));
        backdrop.style.setProperty("--glow-b", teamColor(second));
        feature.innerHTML = '<div class="sp-kicker' + (game.state === "in" ? " is-live" : "") + '">' +
            esc([league.label, words[game.state], game.note === league.label ? "" : game.note,
                 game.state === "in" ? game.detail : ""].filter(Boolean).join(" • ")) + "</div>" +
            heroRow(first, game) + heroRow(second, game) + '<p class="sp-meta">' +
            esc([game.state === "pre" ? dayLabel(game.time, true) + " • " + clockTime(game.time) : "",
                 game.venue, game.tv ? "On " + game.tv : ""].filter(Boolean).join(" • ")) + "</p>" +
            (game.state === "pre" ? '<div class="sp-countdown"><div class="sp-countdown__label">' + league.starts +
                "<br>in</div><div><strong>--</strong><small>DAYS</small></div><div><strong>--</strong><small>HOURS</small></div>" +
                "<div><strong>--</strong><small>MIN</small></div><div><strong>--</strong><small>SEC</small></div></div>" : "");
        tick();
    }

    function tick() {
        var cells = feature.querySelectorAll(".sp-countdown strong"),
            left = featured ? Math.max(0, featured.time - Date.now()) : 0, parts, i;
        if (cells.length !== 4) return;
        parts = [Math.floor(left / 86400000), Math.floor(left / 3600000) % 24, Math.floor(left / 60000) % 60,
                 Math.floor(left / 1000) % 60];
        for (i = 0; i < 4; i += 1) cells[i].textContent = i && parts[i] < 10 ? "0" + parts[i] : parts[i];
    }

    function scoreLine(side, game) {
        return '<div class="sp-line' + (lost(side, game) ? " is-lost" : "") + '">' + logoTag(side) +
            "<b>" + esc(side.abbr) + "</b><span>" + (game.state === "pre" ? "" : esc(side.score)) + "</span></div>";
    }

    function scoreCard(game) {
        var first = league.homeFirst ? game.home : game.away, second = league.homeFirst ? game.away : game.home;
        return '<div class="sp-card' + (game.state === "in" ? " is-live" : "") +
            (hasFavorite(game, league) ? " is-favorite" : "") + '"><div class="sp-card__status"><span>' +
            esc(game.state === "pre" ? dayLabel(game.time) + " " + clockTime(game.time) : game.detail) + "</span><em>" +
            // Mixed competitions (soccer) label each card with its league; single leagues show the channel.
            esc(league.paths.length > 1 ? game.note : game.tv) + "</em></div>" +
            scoreLine(first, game) + scoreLine(second, game) + "</div>";
    }

    function renderTicker() {
        var games = league.games || [], pages = Math.ceil(games.length / 8) || 1, page = tickerPage % pages,
            html = '<div class="sp-ticker__head"><div><strong>' + league.label + " scores</strong>" +
                (league.updated ? " • Updated " + clockTime(league.updated) : "") +
                (pages > 1 ? " • " + (page + 1) + " of " + pages : "") + "</div>" +
                "<div><b>OK</b>Highlights, standings, more sports</div></div>" + '<div class="sp-ticker__row">';
        games.slice(page * 8, page * 8 + 8).forEach(function (game) { html += scoreCard(game); });
        if (!games.length) {
            html += '<div class="sp-ticker__empty">' + (league.games ? "No games on the board right now." :
                league.tried ? "Live scores need the TV’s internet connection." : "Loading scores…") + "</div>";
        }
        ticker.innerHTML = html + "</div>";
    }

    function render() {
        featured = pickFeatured();
        renderFeature();
        renderTicker();
    }

    /* ---------- backdrop: press photos, and this week's clips over them ---------- */
    function nextPhoto() {
        var list = league.photos || [], photo, loader;
        if (!on || (clip.readyState >= 2 && !clip.paused)) return;
        if (!list.length) {
            photos[photoLayer].className = "sp-photo";
            caption.textContent = "";
            return;
        }
        photoIndex = (photoIndex + 1) % list.length;
        photo = list[photoIndex];
        loader = new global.Image();
        loader.onload = function () {
            var next = photoLayer === 0 ? 1 : 0;
            // A newer photo or another sport took over while this one was loading.
            if ((league.photos || [])[photoIndex] !== photo) return;
            photos[next].style.backgroundImage = "url('" + photo.url + "')";
            photos[next].className = "sp-photo is-visible";
            photos[photoLayer].className = "sp-photo";
            photoLayer = next;
            if (clip.paused) caption.textContent = photo.text;
        };
        loader.src = photo.url;
    }

    function clipUrl() {
        var list = league.clips || [];
        return list.length ? list[clipIndex % list.length].url : "";
    }

    function homeOnTop() {
        var nav = APL.topNav && APL.topNav();
        return !!(nav && nav.tiles.length && doc.getElementById("home").contains(nav.tiles[0]));
    }

    /* The clip only plays while the shelf is really in view: Sports in focus, no screen over the Home Screen.
       Starting video is the heaviest thing this TV does: a play() right after a pause() froze the launcher
       for up to five seconds (measured over the inspector). So it starts only once the shelf has been in
       view, untouched, for a moment; leaving pauses it at once, which is cheap. */
    var CLIP_SETTLE_MS = 2500, AWAY_MS = 10000, inViewSince = 0, awaySince = 0, lastKeyAt = Date.now(), saverWasOn = false;
    APL.addHotkey(function () { lastKeyAt = Date.now(); return false; });

    function unloadClip() {
        clip.className = "";
        clip.pause();
        clip.removeAttribute("src");
        clip.load();
    }

    /* This TV plays one video at a time. While the clip held the player, the Aerial screen saver's video
       never started and the idle screen stayed black (seen over the inspector: loaded, never playing).
       So the clip is unloaded, not just paused, whenever something else may want the player: half a minute
       before the screen saver is due and while it runs, during the highlights reel, and once the shelf has
       been out of view for a while. */
    function clipMustRest() {
        var saver = APL.screensaver, saving = !!(saver && saver.isActive()),
            delay = APL.sys && APL.sys.pref ? APL.sys.pref("screensaverDelay") : 0;
        if (saverWasOn && !saving) lastKeyAt = Date.now();      // the key that closed it went to the screen saver
        saverWasOn = saving;
        return saving || reel.className === "is-open" || (delay > 0 && Date.now() - lastKeyAt > delay * 60000 - 30000) ||
            (awaySince > 0 && Date.now() - awaySince > AWAY_MS);
    }

    function syncClip() {
        var result, wanted, url = clipUrl(), showing = on && !doc.hidden && homeOnTop();
        if (showing) awaySince = 0;
        else if (!awaySince) awaySince = Date.now();
        if (clipMustRest()) {
            inViewSince = 0;
            if (clip.getAttribute("src")) unloadClip();
            return;
        }
        if (showing && url && !clip.getAttribute("src")) {
            clip.src = url;
            clip.load();
        }
        if (!showing || !clip.getAttribute("src")) inViewSince = 0;
        else if (!inViewSince) inViewSince = Date.now();
        wanted = inViewSince > 0 && Date.now() - inViewSince >= CLIP_SETTLE_MS;
        if (wanted === !clip.paused) return;
        try {
            if (wanted) {
                result = clip.play();
                if (result && result["catch"]) result["catch"](function () {});
            } else {
                clip.pause();
            }
        } catch (e) {}
    }

    /* Another clip is due (the next one, or another sport's): the old one goes, and syncClip loads the new
       one if the shelf is in view. The same clip again starts over. */
    function playClip() {
        var url = clipUrl(), loaded = clip.getAttribute("src");
        if (loaded && loaded !== url) unloadClip();
        else if (loaded) {
            try { clip.currentTime = 0; } catch (e) {}
        }
        syncClip();
    }

    clip.addEventListener("canplay", function () {
        clip.className = "is-ready";
        syncClip();
    });
    clip.addEventListener("ended", function () {
        clipIndex += 1;
        playClip();
    });
    clip.addEventListener("playing", function () {
        var list = league.clips || [];
        caption.textContent = list.length ? list[clipIndex % list.length].title : "";
    });
    clip.addEventListener("pause", function () {
        caption.textContent = ((league.photos || [])[photoIndex] || {}).text || "";
    });

    function setLeague(key) {
        leagues.forEach(function (item) { if (item.key === key) league = item; });
        tickerPage = 0;
        photoIndex = -1;
        clipIndex = 0;
        photos[photoLayer].className = "sp-photo";
        render();
        nextPhoto();
        playClip();
        refresh(true);
    }

    /* ---------- NFL standings and playoff tree ---------- */
    function nflLogo(abbr) {
        return logoTag({ logo: "https://a.espncdn.com/i/teamlogos/nfl/500/" + abbr.toLowerCase() + ".png" });
    }

    function playoffTeam(team) {
        return '<div class="sp-seed' + (team[1] === nflFavorite() ? " is-favorite" : "") + '"><span>' + esc(team[0]) +
            "</span>" + nflLogo(team[1]) + "<strong>" + esc(team[1]) + "</strong><span>" + esc(team[2]) + "</span><em>" +
            esc(team[3]) + "</em></div>";
    }

    function renderPanel() {
        var tree = standingsView === "playoffs", html;
        html = '<div class="sp-panel__card"><div class="sp-panel__head"><div><span>' +
            (tree ? "If the season ended today" : "Regular season") + "</span><h2>" +
            (tree ? "NFL Playoff Picture" : "NFL Standings") + '</h2></div><div class="sp-panel__tabs"><b' +
            (tree ? "" : ' class="is-active"') + ">Standings</b><b" + (tree ? ' class="is-active"' : "") +
            ">Playoff tree</b><i>◀ ▶ Switch &nbsp;•&nbsp; BACK Close</i></div></div>";
        if (!standings) {
            html += '<div class="sp-panel__note">Standings need the TV’s internet connection.</div>';
        } else if (!tree) {
            html += '<div class="sp-conferences">';
            ["AFC", "NFC"].forEach(function (conference) {
                html += '<div class="sp-conference"><h3>' + conference + "</h3>";
                standings[conference].forEach(function (team) {
                    html += '<div class="sp-standing' + (team[1] === nflFavorite() ? " is-favorite" : "") + '"><span>' +
                        esc(team[0]) + "</span>" + nflLogo(team[1]) + "<b>" + esc(team[1]) + "</b><i>" + esc(team[2]) +
                        "</i><strong>" + esc(team[3]) + "</strong></div>";
                });
                html += "</div>";
            });
            html += "</div>";
        } else {
            html += '<div class="sp-tree">';
            ["AFC", "NFC"].forEach(function (conference) {
                var teams = standings[conference];
                html += '<section><h3>' + conference + ' playoffs</h3><div class="sp-tree__labels"><span>Wild Card</span>' +
                    '<span>Divisional</span><span>Championship</span></div><div class="sp-bracket"><div class="sp-round">' +
                    [[6, 1], [5, 2], [4, 3]].map(function (pair) {
                        return '<div class="sp-match">' + playoffTeam(teams[pair[0]]) + playoffTeam(teams[pair[1]]) + "</div>";
                    }).join("") + '</div><div class="sp-arrow">›</div><div class="sp-round"><div class="sp-match">' +
                    "<small>No. 1 seed • bye</small>" + playoffTeam(teams[0]) + "<p>Hosts the lowest remaining seed</p></div>" +
                    '<div class="sp-match"><small>Divisional game</small><p>The other two Wild Card winners</p></div></div>' +
                    '<div class="sp-arrow">›</div><div class="sp-round sp-round--final"><div class="sp-match"><strong>' +
                    conference + " Championship</strong><p>Winner goes to the Super Bowl</p></div></div></div></section>";
            });
            html += "</div>";
        }
        panel.innerHTML = html + '<div class="sp-panel__note">' + (tree ? "Projection from the current seeds, not an official bracket. " : "") +
            (standingsAt ? "Updated " + clockTime(standingsAt) : "") + "</div></div>";
    }

    /* A screen of this file's own: Back closes it, Left/Right act, every other key stops here. */
    function modalNav(close, side) {
        return new APL.Nav({
            onKey: function (code) {
                if (code === K.RETURN || code === K.ESC || code === K.BACKSPACE) return false;
                if (side && (code === K.LEFT || code === K.RIGHT)) side(code === K.RIGHT ? 1 : -1);
                return true;
            },
            onBack: close
        });
    }

    var panelNav = null;
    function closePanel() {
        panel.className = "";
        if (panelNav) APL.popNav(panelNav);
    }
    function openPanel() {
        panelNav = panelNav || modalNav(closePanel, function () {
            standingsView = standingsView === "playoffs" ? "standings" : "playoffs";
            renderPanel();
        });
        if (Date.now() - standingsAt > 1800000) loadStandings();
        renderPanel();
        panel.className = "is-open";
        APL.pushNav(panelNav);
    }

    /* ---------- highlights reel ---------- */
    var reelNav = null;
    function playReel(index) {
        var item, result;
        reelIndex = (index + reelList.length) % reelList.length;
        item = reelList[reelIndex];
        reel.querySelector(".sp-reel__week").textContent = league.label + " • " + item.week;
        reel.querySelector("h2").textContent = item.title;
        reel.querySelector("p").textContent = (reelIndex + 1) + " of " + reelList.length;
        reelVideo.src = item.url;
        reelVideo.load();
        try {
            result = reelVideo.play();
            if (result && result["catch"]) result["catch"](function () {});
        } catch (e) {}
    }
    function closeReel() {
        if (reel.className !== "is-open") return;
        reel.className = "";
        reelVideo.pause();
        reelVideo.removeAttribute("src");
        reelVideo.load();
        if (reelNav) APL.popNav(reelNav);
    }
    function openReel() {
        reelList = (league.clips || []).slice();
        if (!reelList.length) {
            APL.toast("No highlights for " + league.label + " yet this week.");
            return;
        }
        reelNav = reelNav || modalNav(closeReel, function (step) { playReel(reelIndex + step); });
        reel.className = "is-open";
        syncClip();                               // hands the TV's one video player to the reel
        APL.pushNav(reelNav);
        playReel(0);
    }
    reelVideo.addEventListener("ended", function () { playReel(reelIndex + 1); });
    reelVideo.addEventListener("error", function () {
        if (reel.className === "is-open") global.setTimeout(function () { playReel(reelIndex + 1); }, 1800);
    });
    // A clip that plays is someone watching: the aerial screen saver waits.
    reelVideo.addEventListener("timeupdate", function () { if (APL.screensaver) APL.screensaver.touch(); });

    /* ---------- favorite-team picker ---------- */
    var setupNav = null;
    function saveFavorites() {
        try { global.localStorage.setItem(FAVORITES, JSON.stringify(favorites)); } catch (e) {}
        firstRun = false;
    }

    function renderSetup() {
        var current = setupSteps[setupStep], picked = favorites[current.path], tiles, focus = 0,
            html = '<div class="sp-steps">' + setupSteps.map(function (step, i) {
                var team = favorites[step.path];
                return "<span" + (i === setupStep ? ' class="is-active"' : "") + ">" + (team ? logoTag(team) : "") +
                    esc(step.name) + "</span>";
            }).join("") + '</div><div class="sp-setup__head"><span>Step ' + (setupStep + 1) + " of " + setupSteps.length +
                "</span><h2>Pick your " + esc(current.name) + " team</h2><p>Your team gets the big spot on the Sports shelf, " +
                'a gold outline on the scoreboard, and its own photos and highlights.</p></div><div class="sp-grid">';
        if (!setupTeams) {
            html += '<div class="sp-setup__note">Loading teams…</div>';
        } else {
            html += '<div class="sp-tile"><span class="sp-logo sp-tile__mark">—</span><strong>No favorite</strong></div>';
            setupTeams.forEach(function (team, i) {
                if (picked && picked.id === team.id) focus = i + 1;
                html += '<div class="sp-tile' + (picked && picked.id === team.id ? " is-picked" : "") + '">' + logoTag(team) +
                    "<strong>" + esc(team.name) + "</strong></div>";
            });
            html += '<div class="sp-tile"><span class="sp-logo sp-tile__mark">✓</span><strong>Finish now</strong></div>';
            if (!setupTeams.length) {
                html += '<div class="sp-setup__note">The team list did not load. Check the TV’s internet connection, ' +
                    "or choose No favorite to skip this step.</div>";
            }
        }
        setup.innerHTML = html + '</div><div class="sp-setup__foot">◀ ▶ ▲ ▼ Move &nbsp;•&nbsp; <b>OK</b> Choose ' +
            "&nbsp;•&nbsp; <b>BACK</b> Previous step. Open the Sports tile’s menu to change teams later.</div>";
        tiles = [].slice.call(setup.querySelectorAll(".sp-tile"));
        setupNav.setTiles(tiles);
        if (focus) setupNav.focus(focus);
        setupShownAt = Date.now();
    }

    function showSetupStep(step) {
        var current = setupSteps[step];
        if (!current) {
            closeSetup();
            return;
        }
        setupStep = step;
        setupTeams = null;
        renderSetup();
        // The standings feed doubles as the team list: ESPN's plain /teams list is blocked for web pages (no CORS).
        getJSON(ESPN + "v2/sports/" + current.path + "/standings", function (data) {
            var teams = [], seen = {};
            if (setup.className !== "is-open" || setupSteps[setupStep] !== current) return;
            // Tables nest differently per competition (conferences, groups, one table), so walk them all.
            (function walk(node) {
                if (!node) return;
                ((node.standings && node.standings.entries) || []).forEach(function (entry) {
                    var side = teamSide(entry);
                    if (!side.id || seen[side.id]) return;
                    seen[side.id] = true;
                    teams.push({ id: side.id, abbr: side.abbr, name: entry.team.displayName || side.name, short: side.name,
                                 logo: side.logo });
                });
                (node.children || []).forEach(walk);
            })(data);
            teams.sort(function (a, b) { return a.name < b.name ? -1 : a.name > b.name ? 1 : 0; });
            setupTeams = teams;
            renderSetup();
        });
    }

    function chooseSetup(index) {
        var path = setupSteps[setupStep].path, team;
        if (!setupTeams) return;
        if (index > setupTeams.length) {          // the last tile: Finish now
            closeSetup();
            return;
        }
        team = setupTeams[index - 1];             // tile 0 is No favorite
        if (team) favorites[path] = { id: team.id, abbr: team.abbr, name: team.short, logo: team.logo };
        else delete favorites[path];
        saveFavorites();
        showSetupStep(setupStep + 1);
    }

    function closeSetup() {
        if (setup.className !== "is-open") return;
        setup.className = "";
        setup.innerHTML = "";
        APL.popNav(setupNav);
        saveFavorites();
        // Everything keyed to the old picks is fetched again for the new ones.
        leagues.forEach(function (item) {
            item.next = null;
            item.nextAt = 0;
            item.photosAt = 0;
            item.photos = null;
        });
        photoIndex = -1;
        photos[photoLayer].className = "sp-photo";
        render();
        refresh(true);
    }

    function openSetup() {
        setupNav = setupNav || new APL.Nav({
            // A held OK repeats: without this, one long press would answer the next step too.
            onKey: function (code, e) {
                return code === K.ENTER && (!setupTeams || e.repeat || Date.now() - setupShownAt < 500);
            },
            onSelect: chooseSetup,
            onBack: function () {
                if (setupStep) showSetupStep(setupStep - 1);
                else closeSetup();
            }
        });
        setup.className = "is-open";
        APL.pushNav(setupNav);
        showSetupStep(0);
    }

    /* ---------- NFL news pop-up ---------- */
    function showNews(article) {
        var image = (article.images || []).filter(function (item) { return safeUrl(item.url); })[0];
        news.innerHTML = (image ? '<img src="' + esc(image.url) + '" alt="">' : "") +
            "<div><span>NFL breaking news</span><strong>" + esc(article.headline) + "</strong><p>" +
            esc(article.description || "") + "</p></div>";
        news.className = "is-open";
        global.clearTimeout(newsTimer);
        newsTimer = global.setTimeout(function () { news.className = ""; }, 25000);
    }

    /* Shows the newest big NFL headline once: ESPN top headlines only, under 6 hours old, not shown before. */
    function checkNews() {
        getJSON(ESPN + "site/v2/sports/football/nfl/news?limit=30", function (data) {
            var seen = 0, newest = null, newestAt = 0;
            try { seen = Number(global.localStorage.getItem(NEWS_SEEN)) || 0; } catch (e) {}
            if (setup.className === "is-open") return;
            ((data && data.articles) || []).forEach(function (article) {
                var at = Date.parse(article.published);
                if (article.type !== "HeadlineNews" || !BIG_NEWS.test(article.headline)) return;
                if (!(at > Math.max(seen, newestAt, Date.now() - 21600000))) return;
                newest = article;
                newestAt = at;
            });
            if (!newest) return;
            try { global.localStorage.setItem(NEWS_SEEN, String(newestAt)); } catch (e) {}
            showNews(newest);
        });
    }

    /* ---------- the tile's menu ---------- */
    function open() {
        var buttons;
        if (firstRun) {
            openSetup();
            return;
        }
        buttons = [{ label: "Watch " + league.label + " highlights", run: openReel },
                   { label: "NFL standings and playoff tree", run: openPanel }];
        leagues.forEach(function (item) {
            if (item !== league) buttons.push({ label: "Show " + item.label, run: function () { setLeague(item.key); } });
        });
        buttons.push({ label: "My teams", run: openSetup }, { label: "Close" });
        APL.alert({ title: "Sports", buttons: buttons });
    }

    /* ---------- when the shelf shows ---------- */
    var homeWrapped = false;
    function sync() {
        var goHome = APL.goHome,
            want = !!doc.querySelector("#home .tile.is-focused .vtile--sports") && !doc.body.classList.contains("mode-grid");
        // Home (the blue key on some remotes) closes this file's screens with the launcher's own.
        if (goHome && !homeWrapped) {
            homeWrapped = true;
            APL.goHome = function () {
                closePanel();
                closeReel();
                closeSetup();
                return goHome.apply(APL, arguments);
            };
        }
        if (want !== on) {
            on = want;
            doc.body.classList.toggle("sports-on", on);
            if (on) {
                refresh();
                if (photoIndex < 0) nextPhoto();
            }
        }
        syncClip();
    }

    global.setInterval(sync, 200);
    global.setInterval(tick, 1000);
    global.setInterval(nextPhoto, 11000);
    global.setInterval(function () {
        tickerPage += 1;
        if (on && (league.games || []).length > 8) renderTicker();
    }, 8000);
    global.setInterval(function () {
        if (doc.hidden || !global.APL_HOME_UP) return;
        if (on) refresh();
        if (Date.now() - newsAt > 180000) {
            newsAt = Date.now();
            checkNews();
        }
    }, 60000);
    doc.addEventListener("visibilitychange", function () {
        if (doc.hidden) closeReel();
        else if (on) refresh();
    });

    render();
    APL.sports = { open: open, show: setLeague, teams: openSetup };
})(window);
