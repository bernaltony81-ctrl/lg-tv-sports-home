(function () {
  'use strict';

  var standingsAppId = 'com.gathin.nflstandings',
    primary = ['amazon', 'com.disney.disneyplus-prod', 'netflix', 'youtube.leanback.v4', standingsAppId],
    apps = (window.TV_APPS && window.TV_APPS.apps) || [],
    internal = ['com.gathin.tvhome', 'com.local.nativehome'],
    rest = apps.filter(function (app) {
      return primary.indexOf(app.id) < 0 && internal.indexOf(app.id) < 0;
    }).sort(function (a, b) {
      return a.title.localeCompare(b.title);
    }).map(function (app) {
      return app.id;
    }),
    ordered = primary.concat(rest),
    marker = 'tvhome.google-tv-home.v1';

  if (!apps.some(function (app) { return app.id === standingsAppId; })) {
    apps.push({
      id: standingsAppId,
      title: 'NFL Standings',
      icon: 'brand-nfl-standings.svg',
      iconColor: '#101923'
    });
  }

  var brandCards = {
    amazon: ['brand-prime-real.svg', '#06111f'],
    'com.disney.disneyplus-prod': ['brand-disney-real.svg', '#071b42'],
    netflix: ['brand-netflix-real.svg', '#080808'],
    'youtube.leanback.v4': ['brand-youtube-real.svg', '#151515'],
    'com.gathin.nflstandings': ['brand-nfl-standings.svg', '#101923']
  };

  apps.forEach(function (app) {
    if (!brandCards[app.id]) return;
    app.icon = brandCards[app.id][0];
    app.iconColor = brandCards[app.id][1];
  });

  window.CONFIG.columns = 4;
  window.CONFIG.dockApps = primary.slice();
  window.CONFIG.hiddenApps = internal.slice();

  if (localStorage.getItem(marker) !== '4') {
    localStorage.setItem('tvhome.layout', JSON.stringify({
      version: 1,
      ids: ordered,
      hidden: [],
      catalog: [],
      catalogConfirmed: false,
      showAddApp: false
    }));
    localStorage.setItem('tvhome.columns.v1', JSON.stringify({ version: 1, columns: 4 }));
    localStorage.setItem('tvhome.theme.choice.v1', JSON.stringify({ id: 'builtin:classic', title: 'Classic' }));
    localStorage.setItem('tvhome.usage.v1', JSON.stringify({ enabled: false, counts: {} }));
    localStorage.setItem(marker, '4');
  }

  var home = document.getElementById('homeSurface'),
    firstHighlight = document.createElement('div'),
    secondHighlight = document.createElement('div'),
    nflVideo = document.createElement('video'),
    scoreMask = document.createElement('div'),
    idleScreen = document.createElement('section'),
    idleVideo = nflVideo,
    standingsPanel = document.createElement('section'),
    nav = document.createElement('div'),
    feature = document.createElement('section'),
    ticker = document.createElement('section'),
    caption = document.createElement('div'),
    glow = document.createElement('div'),
    espn = 'https://site.api.espn.com/apis/',
    setupPanel = document.createElement('section'),
    newsPopup = document.createElement('div'),
    // Sports shown on the home screen. GREEN on the remote steps through them.
    // Each path is one ESPN competition; names are what the team setup screen calls them.
    leagues = [
      { key: 'nfl', label: 'NFL', starts: 'Kickoff', paths: ['football/nfl'], names: ['NFL'],
        // Backdrop until real press photos load (or when the TV is offline).
        fallbackPhotos: [{ url: 'highlight-touchdown.png', text: '' }, { url: 'highlight-interception.png', text: '' },
          { url: 'highlight-passing.png', text: '' }] },
      { key: 'nba', label: 'NBA', starts: 'Tip-off', paths: ['basketball/nba'], names: ['NBA'] },
      { key: 'soccer', label: 'Soccer', starts: 'Kick-off', homeFirst: true,
        paths: ['soccer/eng.1', 'soccer/esp.1', 'soccer/ita.1', 'soccer/ger.1', 'soccer/fra.1',
          'soccer/uefa.champions', 'soccer/usa.1', 'soccer/mex.1'],
        names: ['Premier League', 'La Liga', 'Serie A', 'Bundesliga', 'Ligue 1', 'Champions League', 'MLS', 'Liga MX'] }
    ],
    // Favorite team per competition, chosen on the setup screen:
    // { 'football/nfl': { id, abbr, name, logo }, ... }. Not saved yet means first run.
    favoritesKey = 'tvhome.sports.favorites.v1',
    favorites = {},
    firstRun = localStorage.getItem(favoritesKey) === null,
    setupSteps = [],
    setupOpen = false,
    setupStep = 0,
    setupTeams = null,
    setupIndex = 0,
    swallowEnterUp = false,
    newsSeenKey = 'tvhome.sports.news.seen.v1',
    newsAt = 0,
    newsTimer = null,
    // Big stories only: serious injuries, trades, signings, cuts, firings, suspensions, retirements, deaths.
    bigNews = new RegExp('\\b(torn|tears?|acl|achilles|fracture[ds]?|season-ending|out for (the )?(season|year)|' +
      '(rest|remainder) of (the )?season|injured reserve|trade[ds]?|trading|acquir(e|es|ed|ing)|sign(s|ed|ing)? with|' +
      'releas(e|es|ed|ing)|fire[ds]?|firing|suspend(s|ed)?|suspension|retir(e|es|ed|ing|ement)|dies|dead|arrested|' +
      'benche[ds]|benching)\\b', 'i'),
    league = leagues[0],
    featured = null,
    tickerPage = 0,
    standingsStamp = 'Updated Nov 30',
    standingsAt = 0,
    dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
    monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
    highlightIndex = 0,
    activeLayer = 0,
    currentFocus = '',
    idleTimer = null,
    idleIndex = 0,
    backdropIndex = 0,
    reel = [],
    reelVolume = 0.12,
    idleActive = false,
    standingsOpen = false,
    standingsMode = 'standings',
    mainHighlightUrl = 'https://dcs-vod.mp.lura.live/vod/p/11489975/prog.m3u8?i=i176980142-n338039b2-dedf-48e9-92c9-fb41b534bee6',
    idlePlaylist = [
      { week: 'Week 1', title: 'Broncos vs. Chiefs', url: 'https://dcs-vod.mp.lura.live/vod/p/17949589/prog.m3u8?i=i176979972-nee47bf5a-623c-4eb1-bfaf-51cd9df861a4' },
      { week: 'Week 2', title: 'Colts vs. Chiefs', url: 'https://dcs-vod.mp.lura.live/vod/p/16681504/prog.m3u8?i=i176947216-n89fc1dbb-4800-4870-8534-d16740733e29' },
      { week: 'Week 3', title: 'Chiefs vs. Dolphins', url: 'https://dcs-vod.mp.lura.live/vod/p/15502429/prog.m3u8?i=i176971799-n62948447-7c42-4cb6-8a63-c771bbecd1d0' },
      { week: 'Week 4', title: 'Chiefs vs. Raiders', url: 'https://dcs-vod.mp.lura.live/vod/p/14851451/prog.m3u8?i=i176971850-ne8136348-09e6-4dad-868b-cc9bff39c295' },
      { week: 'Week 6', title: 'Chargers vs. Chiefs', url: 'https://dcs-vod.mp.lura.live/vod/p/13286982/prog.m3u8?i=i176971850-n08e7d70e-f0ed-4a39-938b-6a72a06e7fe1' },
      { week: 'Week 7', title: 'Chiefs vs. Seahawks', url: 'https://dcs-vod.mp.lura.live/vod/p/8140928/prog.m3u8?i=i176947216-n09f9af1c-adc3-42be-90ae-16d76906fbb6' },
      { week: 'Week 8', title: 'Chiefs vs. Broncos', url: 'https://dcs-vod.mp.lura.live/vod/p/11894521/prog.m3u8?i=i176963610-n04a07a1f-f79c-451e-88ab-8393c106655a' },
      { week: 'Week 9', title: 'Jets vs. Chiefs', url: 'https://dcs-vod.mp.lura.live/vod/p/18997996/prog.m3u8?i=i176980142-n3cc9656f-24bb-44a7-94b2-418ac0cdccf2' },
      { week: 'Week 10', title: 'Chiefs vs. Falcons', url: 'https://dcs-vod.mp.lura.live/vod/p/15711265/prog.m3u8?i=i176963658-nc9adb577-3d9b-43b6-a90d-d1d9d7e64a6d' },
      { week: 'Week 11', title: 'Cardinals vs. Chiefs', url: 'https://dcs-vod.mp.lura.live/vod/p/17474432/prog.m3u8?i=i176947259-n6f536b9d-7c9f-46f2-a407-501a96d632ca' },
      { week: 'Week 12', title: 'Chiefs vs. Bills', url: 'https://dcs-vod.mp.lura.live/vod/p/12580413/prog.m3u8?i=i176963658-n96e7dfc4-48aa-4ef0-a8f7-861f4ec21ee2' },
      { week: 'NFL Top Plays', title: 'Best of Week 12', url: 'https://dcs-vod.mp.lura.live/vod/p/11489975/prog.m3u8?i=i176979972-n190a2750-aee8-4c12-a6ad-ef671afc48b5' }
    ],
    standings = {
      AFC: [
        ['1', 'BUF', 'Buffalo Bills', '10-1'], ['2', 'JAX', 'Jacksonville Jaguars', '8-3'],
        ['3', 'CIN', 'Cincinnati Bengals', '8-3'], ['4', 'DEN', 'Denver Broncos', '8-3'],
        ['5', 'KC', 'Kansas City Chiefs', '8-3'], ['6', 'PIT', 'Pittsburgh Steelers', '7-4'],
        ['7', 'NE', 'New England Patriots', '6-5'], ['8', 'CLE', 'Cleveland Browns', '6-5'],
        ['9', 'HOU', 'Houston Texans', '5-6'], ['10', 'LV', 'Las Vegas Raiders', '5-7'],
        ['11', 'NYJ', 'New York Jets', '4-8'], ['12', 'BAL', 'Baltimore Ravens', '4-8'],
        ['13', 'IND', 'Indianapolis Colts', '3-9'], ['14', 'MIA', 'Miami Dolphins', '1-10'],
        ['15', 'LAC', 'Los Angeles Chargers', '1-10'], ['16', 'TEN', 'Tennessee Titans', '1-10']
      ],
      NFC: [
        ['1', 'SF', 'San Francisco 49ers', '10-1'], ['2', 'CHI', 'Chicago Bears', '9-2'],
        ['3', 'NYG', 'New York Giants', '7-3-1'], ['4', 'CAR', 'Carolina Panthers', '6-5'],
        ['5', 'DET', 'Detroit Lions', '8-3'], ['6', 'MIN', 'Minnesota Vikings', '8-3'],
        ['7', 'LAR', 'Los Angeles Rams', '7-4'], ['8', 'GB', 'Green Bay Packers', '6-5'],
        ['9', 'SEA', 'Seattle Seahawks', '6-5'], ['10', 'WSH', 'Washington Commanders', '5-5-1'],
        ['11', 'DAL', 'Dallas Cowboys', '5-7'], ['12', 'PHI', 'Philadelphia Eagles', '4-7'],
        ['13', 'TB', 'Tampa Bay Buccaneers', '3-8'], ['14', 'ATL', 'Atlanta Falcons', '3-8'],
        ['15', 'NO', 'New Orleans Saints', '3-8'], ['16', 'ARI', 'Arizona Cardinals', '3-9']
      ]
    };

  leagues.forEach(function (item) {
    item.teams = {};
    item.paths.forEach(function (path, i) { setupSteps.push({ path: path, name: item.names[i] }); });
  });
  try { favorites = JSON.parse(localStorage.getItem(favoritesKey)) || {}; } catch (_) {}
  if (typeof favorites !== 'object' || Array.isArray(favorites)) favorites = {};

  firstHighlight.className = 'highlight-layer visible';
  firstHighlight.style.backgroundImage = "url('" + league.fallbackPhotos[0].url + "')";
  secondHighlight.className = 'highlight-layer';
  glow.id = 'teamGlow';
  home.insertBefore(glow, home.firstChild);
  home.insertBefore(secondHighlight, home.firstChild);
  home.insertBefore(firstHighlight, home.firstChild);

  nflVideo.id = 'nflHighlightVideo';
  nflVideo.className = 'nfl-highlight-video';
  nflVideo.muted = true;
  nflVideo.volume = 0;
  nflVideo.autoplay = true;
  nflVideo.preload = 'auto';
  nflVideo.setAttribute('playsinline', '');
  nflVideo.setAttribute('webkit-playsinline', '');
  nflVideo.src = mainHighlightUrl;
  nflVideo.addEventListener('canplay', function () {
    if (idleActive) return;
    nflVideo.className = 'nfl-highlight-video ready';
    syncVideo();
  });
  nflVideo.addEventListener('ended', function () {
    if (idleActive) return;
    backdropIndex += 1;
    playBackdrop();
  });
  nflVideo.addEventListener('playing', function () {
    var live = leagues[0].clips || [];
    if (!idleActive) caption.textContent = live.length ? live[backdropIndex % live.length].title : '';
  });
  nflVideo.addEventListener('pause', function () {
    if (!idleActive) caption.textContent = (photos()[highlightIndex] || {}).text || '';
  });
  home.appendChild(nflVideo);

  scoreMask.id = 'nflScoreMask';
  scoreMask.innerHTML = '<div class="score-mask-grain"></div>';
  home.appendChild(scoreMask);

  idleScreen.id = 'chiefsIdle';
  idleScreen.innerHTML =
    '<div class="idle-shade"></div><div class="idle-brand">GAME HIGHLIGHTS</div>' +
    '<div class="idle-meta"><div id="idleWeek">WEEK 1</div><h2 id="idleTitle">Broncos vs. Chiefs</h2>' +
    '<p><span class="idle-sound">♪ LOW VOLUME</span><span id="idleProgress">1 / 12</span></p></div>' +
    '<div class="idle-return">◀ ▶ Skip &nbsp;•&nbsp; Any other button to return</div>';
  document.body.appendChild(idleScreen);

  nav.id = 'googleNav';
  home.appendChild(nav);

  feature.id = 'googleFeature';
  home.appendChild(feature);

  ticker.id = 'scoreTicker';
  home.appendChild(ticker);

  caption.id = 'photoCaption';
  home.appendChild(caption);

  setupPanel.id = 'teamSetup';
  document.body.appendChild(setupPanel);

  newsPopup.id = 'newsPopup';
  document.body.appendChild(newsPopup);

  standingsPanel.id = 'nflStandingsPanel';
  standingsPanel.innerHTML =
    '<div class="standings-card"><div class="standings-head"><div><span id="nflViewEyebrow">2026 REGULAR SEASON</span>' +
    '<h2 id="nflViewTitle">NFL Standings</h2></div><div class="standings-controls">' +
    '<button class="nfl-view-tab active" data-nfl-view="standings">STANDINGS</button>' +
    '<button class="nfl-view-tab" data-nfl-view="playoffs">PLAYOFF TREE</button>' +
    '<div class="standings-close" id="standingsCloseHint">YELLOW: Playoff Tree &nbsp;•&nbsp; BLUE/BACK: Close</div></div></div>' +
    '<div class="standings-conferences" id="standingsConferences"></div>' +
    '<div class="playoff-picture" id="playoffPicture"></div>' +
    '<div class="standings-note" id="standingsNote">Conference order • Updated Nov 30</div></div>';
  document.body.appendChild(standingsPanel);

  function esc(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, function (ch) {
      return '&#' + ch.charCodeAt(0) + ';';
    });
  }

  function getJSON(url, done) {
    var request = new XMLHttpRequest();
    request.open('GET', url, true);
    request.timeout = 12000;
    request.onload = function () {
      var data = null;
      try { data = JSON.parse(request.responseText); } catch (_) {}
      done(request.status === 200 ? data : null);
    };
    request.onerror = request.ontimeout = function () { done(null); };
    request.send();
  }

  // Same Mountain Time conversion as the home clock in app.js, so game times match the clock beside them.
  function clockDate(ms) {
    var shifted;
    try { shifted = new Date(new Date(ms).toLocaleString('en-US', { timeZone: 'America/Edmonton' })); } catch (_) {}
    return shifted && !isNaN(shifted.getTime()) ? shifted : new Date(ms);
  }

  function clockTime(ms) {
    var date = clockDate(ms), hours = date.getHours(), minutes = date.getMinutes();
    return (hours % 12 || 12) + ':' + (minutes < 10 ? '0' : '') + minutes + ' ' + (hours < 12 ? 'AM' : 'PM');
  }

  function dayLabel(ms, withDate) {
    var date = clockDate(ms);
    if (date.toDateString() === clockDate(Date.now()).toDateString()) return 'Today';
    return dayNames[date.getDay()] + (withDate ? ', ' + monthNames[date.getMonth()] + ' ' + date.getDate() : '');
  }

  function teamSide(entry) {
    var team = entry.team || {}, score = entry.score, record = (entry.records || entry.record || [])[0] || {};
    return {
      id: String(team.id || ''),
      abbr: team.abbreviation || '',
      name: team.shortDisplayName || team.displayName || '',
      logo: team.logo || (team.logos && team.logos[0] && team.logos[0].href) || '',
      color: /^[0-9a-f]{6}$/i.test(team.color) ? '#' + team.color : '',
      score: score && typeof score === 'object' ? score.displayValue : score,
      record: record.summary || record.displayValue || '',
      winner: entry.winner === true
    };
  }

  // Scoreboard and team-schedule events differ slightly; both end up in this one shape.
  function parseGame(event, label) {
    var match = event.competitions[0], status = match.status.type, tv = (match.broadcasts || [])[0] || {},
      season = event.seasonType || event.season || {},
      game = {
        time: Date.parse(event.date),
        state: status.state,
        detail: status.shortDetail || '',
        // Week numbers only mean something in the regular season (type 2).
        note: season.type === 2 && event.week && event.week.number ? 'Week ' + event.week.number :
          (match.notes && match.notes[0] && match.notes[0].headline) || label || '',
        tv: (tv.names && tv.names[0]) || (tv.media && tv.media.shortName) || '',
        venue: (match.venue && match.venue.fullName) || ''
      };
    match.competitors.forEach(function (entry) {
      game[entry.homeAway === 'home' ? 'home' : 'away'] = teamSide(entry);
    });
    (match.headlines || []).some(function (headline) {
      return (headline.video || []).some(function (video) {
        var source = (video.links && video.links.source) || {}, url = (source.HD && source.HD.href) || source.href;
        if (!/^https:\/\/[^'"()\s\\]+\.mp4$/.test(url)) return false;
        game.clip = { week: game.note, title: video.headline || '', url: url };
        return true;
      });
    });
    return game.home && game.away ? game : null;
  }

  function parseGames(data, label) {
    var games = [];
    ((data && data.events) || []).forEach(function (event) {
      var game;
      try { game = parseGame(event, label); } catch (_) {}
      if (game) games.push(game);
    });
    return games;
  }

  function remember(target, side) {
    var known = target.teams[side.abbr] || (target.teams[side.abbr] = {});
    if (side.color) known.color = side.color;
    if (side.record) known.record = side.record;
  }

  function loadScores(target) {
    var pending = target.paths.length, games = [], answered = 0, order = { 'in': 0, pre: 1, post: 2 };
    target.paths.forEach(function (path, i) {
      getJSON(espn + 'site/v2/sports/' + path + '/scoreboard', function (data) {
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
          // This week's highlight clips, favorite team's game first.
          target.clips = games.filter(function (game) { return game.clip && hasFavorite(game, target); })
            .concat(games.filter(function (game) { return game.clip && !hasFavorite(game, target); }))
            .map(function (game) { return game.clip; });
          if (target.key === 'nfl' && nflVideo.getAttribute('src') !== backdropUrl()) playBackdrop();
        }
        if (target === league) renderSports();
      });
    });
  }

  // Next fixture of each favorite team, for the days it is not on the scoreboard.
  function loadNext(target) {
    var found = [], pending = 0, answered = 0;
    if (Date.now() - (target.nextAt || 0) < 600000) return;
    target.nextAt = Date.now();
    target.paths.forEach(function (path, i) {
      var team = favorites[path];
      if (!team) return;
      pending += 1;
      getJSON(espn + 'site/v2/sports/' + path + '/teams/' + encodeURIComponent(team.id) + '/schedule' +
        // Soccer schedules list past results unless fixtures are asked for.
        (path.indexOf('soccer/') === 0 ? '?fixture=true' : ''), function (data) {
        var next = parseGames(data, target.names[i]).filter(function (game) { return game.state !== 'post'; })[0];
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
        if (target === league) renderSports();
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
    getJSON(espn + 'site/v2/sports/' + path + '/news?limit=40' +
      (favorites[path] ? '&team=' + encodeURIComponent(favorites[path].id) : ''), function (data) {
      var found = [];
      ((data && data.articles) || []).forEach(function (article) {
        (article.images || []).some(function (image) {
          // Only wide press photos are sharp enough for a full-screen backdrop.
          if (!(image.width >= 1200) || !/^https:\/\/[^'"()\s\\]+$/.test(image.url)) return false;
          found.push({ url: image.url, text: article.headline || '' });
          return true;
        });
      });
      if (!found.length) {
        target.photosAt = 0;
        return;
      }
      target.livePhotos = found;
      if (target === league) {
        highlightIndex = -1;
        nextHighlight();
      }
    });
  }

  function loadStandings() {
    getJSON(espn + 'v2/sports/football/nfl/standings', function (data) {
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
        // The playoff tree reads seeds 1-7; anything shorter keeps the built-in snapshot.
        if (live.AFC.length < 7 || live.NFC.length < 7) return;
      } catch (_) {
        return;
      }
      standings = live;
      standingsAt = Date.now();
      standingsStamp = 'Live • Updated ' + clockTime(standingsAt);
      renderStandings();
      renderPlayoffPicture();
      setSportsView(standingsMode);
      renderFeature();
    });
  }

  function loadLeague() {
    loadScores(league);
    loadNext(league);
    loadPhotos(league);
    if (Date.now() - standingsAt > 1800000) loadStandings();
    if (Date.now() - newsAt > 180000) {
      newsAt = Date.now();
      checkNews();
    }
  }

  function appTitle(id) {
    var i;
    for (i = 0; i < apps.length; i += 1) {
      if (apps[i].id === id) return apps[i].title;
    }
    return 'Your apps';
  }

  function hasFavorite(game, target) {
    var ids = target.paths.map(function (path) { return favorites[path] && favorites[path].id; }).filter(Boolean);
    return ids.indexOf(game.away.id) >= 0 || ids.indexOf(game.home.id) >= 0;
  }

  function nflFavorite() {
    return (favorites['football/nfl'] || {}).abbr || '';
  }

  // A favorite team's live or upcoming game first, then its next fixture, then the top of the board.
  function pickFeatured() {
    var games = league.games || [],
      mine = games.filter(function (game) { return hasFavorite(game, league); }),
      open = mine.filter(function (game) { return game.state !== 'post'; });
    return open[0] || (league.next && league.next.time > Date.now() ? league.next : null) || mine[0] || games[0] || null;
  }

  function logoTag(side) {
    return '<span class="logo">' + (side.logo ? '<img src="' + esc(side.logo) +
      '" alt="" onerror="this.style.visibility=\'hidden\'">' : '') + '</span>';
  }

  function lostGame(side, game) {
    return game.state === 'post' && !side.winner && (game.away.winner || game.home.winner);
  }

  function heroRow(side, game) {
    var known = league.teams[side.abbr] || {};
    return '<div class="hero-row' + (lostGame(side, game) ? ' lost' : '') + '">' + logoTag(side) +
      '<strong>' + esc(side.name) + '</strong><small>' + esc(side.record || known.record || '') + '</small>' +
      (game.state === 'pre' ? '' : '<em>' + esc(side.score) + '</em>') + '</div>';
  }

  function teamColor(side) {
    return side.color || (league.teams[side.abbr] || {}).color || '#26537a';
  }

  function renderFeature() {
    var game = featured, first, second, words = { pre: 'Next game', 'in': 'Live', post: 'Final' };
    home.setAttribute('data-sports', primary.indexOf(currentFocus) >= 0 ? 'on' : 'off');
    if (!game) {
      feature.innerHTML = '<div class="google-kicker">' + league.label + '</div><h1>' +
        (league.games ? 'No games right now' : league.tried ? 'Scores unavailable' : 'Loading scores') + '</h1>';
      return;
    }
    first = league.homeFirst ? game.home : game.away;
    second = league.homeFirst ? game.away : game.home;
    home.style.setProperty('--glow-a', teamColor(first));
    home.style.setProperty('--glow-b', teamColor(second));
    feature.innerHTML = '<div class="google-kicker' + (game.state === 'in' ? ' live' : '') + '">' +
      esc([words[game.state], game.note, game.state === 'in' ? game.detail : ''].filter(Boolean).join(' • ')) +
      '</div>' + heroRow(first, game) + heroRow(second, game) + '<p class="hero-meta">' +
      esc([game.state === 'pre' ? dayLabel(game.time, true) + ' • ' + clockTime(game.time) : '',
        game.venue, game.tv ? 'On ' + game.tv : ''].filter(Boolean).join(' • ')) + '</p>' +
      (game.state === 'pre' ? '<div class="game-countdown"><div class="countdown-label">' + league.starts +
        '<br>in</div><div><strong id="countdownDays">--</strong><small>DAYS</small></div>' +
        '<div><strong id="countdownHours">--</strong><small>HOURS</small></div>' +
        '<div><strong id="countdownMinutes">--</strong><small>MIN</small></div>' +
        '<div><strong id="countdownSeconds">--</strong><small>SEC</small></div></div>' : '');
    updateCountdown();
  }

  function scoreLine(side, game) {
    return '<div class="score-line' + (lostGame(side, game) ? ' lost' : '') + '">' + logoTag(side) +
      '<b>' + esc(side.abbr) + '</b><span>' + (game.state === 'pre' ? '' : esc(side.score)) + '</span></div>';
  }

  function scoreCard(game) {
    var first = league.homeFirst ? game.home : game.away, second = league.homeFirst ? game.away : game.home;
    return '<div class="score-card' + (game.state === 'in' ? ' live' : '') +
      (hasFavorite(game, league) ? ' favorite' : '') + '"><div class="score-status"><span>' +
      esc(game.state === 'pre' ? dayLabel(game.time) + ' ' + clockTime(game.time) : game.detail) + '</span><em>' +
      // Mixed competitions (soccer) label each card with its league; single leagues show the channel.
      esc(league.paths.length > 1 ? game.note : game.tv) + '</em></div>' +
      scoreLine(first, game) + scoreLine(second, game) + '</div>';
  }

  function renderTicker() {
    var games = league.games || [], pages = Math.ceil(games.length / 8) || 1, page = tickerPage % pages,
      next = leagues[(leagues.indexOf(league) + 1) % leagues.length],
      html = '<div class="ticker-head"><div><strong>' + league.label + ' scores</strong>' +
        (league.updated ? ' • Updated ' + clockTime(league.updated) : '') +
        (pages > 1 ? ' • ' + (page + 1) + ' of ' + pages : '') + '</div><div class="key-hints">' +
        '<span><b>OK</b>Open ' + esc(appTitle(currentFocus)) + '</span>' +
        '<span id="openReel"><i class="key-red"></i>Highlights</span>' +
        '<span data-sport="' + next.key + '"><i class="key-green"></i>' + next.label + '</span>' +
        '<span id="openSetup"><i class="key-yellow"></i>My teams</span>' +
        '<span id="openStandings"><i class="key-blue"></i>NFL standings</span></div></div>' +
        '<div class="ticker-row">';
    games.slice(page * 8, page * 8 + 8).forEach(function (game) { html += scoreCard(game); });
    if (!games.length) {
      html += '<div class="ticker-empty">' + (league.games ? 'No games on the board right now.' :
        league.tried ? 'Live scores need the TV’s internet connection.' : 'Loading scores…') + '</div>';
    }
    ticker.innerHTML = html + '</div>';
  }

  function renderSports() {
    featured = pickFeatured();
    home.setAttribute('data-league', league.key);
    nav.innerHTML = leagues.map(function (item) {
      return '<span data-sport="' + item.key + '"' + (item === league ? ' class="active"' : '') + '>' +
        item.label + '</span>';
    }).join('');
    renderFeature();
    renderTicker();
  }

  function videoWanted() {
    return currentFocus === 'amazon' && league.key === 'nfl' && !standingsOpen && !idleActive;
  }

  function syncVideo() {
    var result;
    if (idleActive) return;
    try {
      if (videoWanted()) {
        result = nflVideo.play();
        if (result && result.catch) result.catch(function () {});
      } else {
        nflVideo.pause();
      }
    } catch (_) {}
  }

  // Backdrop behind the Prime card: this week's real NFL clips, else the built-in top-plays stream.
  function backdropUrl() {
    var live = leagues[0].clips || [];
    return live.length ? live[backdropIndex % live.length].url : mainHighlightUrl;
  }

  function playBackdrop() {
    var url = backdropUrl();
    if (idleActive) return;
    if (nflVideo.getAttribute('src') !== url) {
      // Not "ready" again until the new clip can play, so the photo shows meanwhile.
      nflVideo.className = 'nfl-highlight-video';
      nflVideo.src = url;
      nflVideo.load();
    } else {
      try { nflVideo.currentTime = 0; } catch (_) {}
    }
    syncVideo();
  }

  function setLeague(key) {
    var i;
    for (i = 0; i < leagues.length; i += 1) {
      if (leagues[i].key === key) league = leagues[i];
    }
    tickerPage = 0;
    highlightIndex = -1;
    renderSports();
    nextHighlight();
    syncVideo();
    loadLeague();
  }

  function focusedAppId() {
    var focused = document.querySelector('.item.focused[data-app-id]');
    return focused ? focused.getAttribute('data-app-id') : '';
  }

  function syncFocus() {
    var id = focusedAppId();
    if (!id || id === currentFocus) return;
    currentFocus = id;
    home.setAttribute('data-feature-app', id);
    renderFeature();
    renderTicker();
    syncVideo();
  }

  function updateCountdown() {
    var dayNode = document.getElementById('countdownDays'),
      hourNode = document.getElementById('countdownHours'),
      minuteNode = document.getElementById('countdownMinutes'),
      secondNode = document.getElementById('countdownSeconds'),
      remaining = featured ? Math.max(0, featured.time - Date.now()) : 0,
      days, hours, minutes, seconds;
    if (!dayNode || !hourNode || !minuteNode || !secondNode) return;
    days = Math.floor(remaining / 86400000);
    remaining -= days * 86400000;
    hours = Math.floor(remaining / 3600000);
    remaining -= hours * 3600000;
    minutes = Math.floor(remaining / 60000);
    remaining -= minutes * 60000;
    seconds = Math.floor(remaining / 1000);
    dayNode.innerHTML = days;
    hourNode.innerHTML = hours < 10 ? '0' + hours : hours;
    minuteNode.innerHTML = minutes < 10 ? '0' + minutes : minutes;
    secondNode.innerHTML = seconds < 10 ? '0' + seconds : seconds;
  }

  function photos() {
    return league.livePhotos || league.fallbackPhotos || [];
  }

  function nextHighlight() {
    var layers = [firstHighlight, secondHighlight], list = photos(), photo, loader;
    if (nflVideo.readyState >= 2 && !nflVideo.paused) return;
    if (!list.length) {
      layers[activeLayer].className = 'highlight-layer';
      caption.textContent = '';
      return;
    }
    highlightIndex = (highlightIndex + 1) % list.length;
    photo = list[highlightIndex];
    loader = new Image();
    loader.onload = function () {
      var nextLayer = activeLayer === 0 ? 1 : 0;
      // A newer photo or another sport took over while this one was loading.
      if (photos()[highlightIndex] !== photo) return;
      layers[nextLayer].style.backgroundImage = "url('" + photo.url + "')";
      layers[nextLayer].className = 'highlight-layer visible';
      layers[activeLayer].className = 'highlight-layer';
      activeLayer = nextLayer;
      caption.textContent = photo.text;
    };
    loader.src = photo.url;
  }

  function nflLogo(abbr) {
    return logoTag({ logo: 'https://a.espncdn.com/i/teamlogos/nfl/500/' + abbr.toLowerCase() + '.png' });
  }

  function renderStandings() {
    var container = document.getElementById('standingsConferences'), html = '', names = ['AFC', 'NFC'];
    names.forEach(function (conference) {
      html += '<div class="conference"><h3>' + conference + '</h3><div class="standing-labels">' +
        '<span>SEED</span><span>TEAM</span><span>RECORD</span></div>';
      standings[conference].forEach(function (team) {
        html += '<div class="standing-row' + (team[1] === nflFavorite() ? ' chiefs-row' : '') + '">' +
          '<span class="standing-seed">' + esc(team[0]) + '</span>' + nflLogo(team[1]) +
          '<span class="standing-abbr">' + esc(team[1]) + '</span>' +
          '<span class="standing-name">' + esc(team[2]) + '</span><strong>' + esc(team[3]) + '</strong></div>';
      });
      html += '</div>';
    });
    container.innerHTML = html;
  }

  function playoffTeam(team) {
    return '<div class="playoff-team' + (team[1] === nflFavorite() ? ' playoff-chiefs' : '') + '">' +
      '<span class="playoff-seed">' + esc(team[0]) + '</span>' + nflLogo(team[1]) + '<strong>' + esc(team[1]) + '</strong>' +
      '<span>' + esc(team[2]) + '</span><em>' + esc(team[3]) + '</em></div>';
  }

  function playoffMatch(away, home) {
    return '<div class="playoff-match">' + playoffTeam(away) + playoffTeam(home) + '</div>';
  }

  function renderPlayoffPicture() {
    var container = document.getElementById('playoffPicture'), html = '';
    ['AFC', 'NFC'].forEach(function (conference) {
      var teams = standings[conference];
      html += '<section class="playoff-conference"><div class="playoff-conf-head"><h3>' + conference +
        ' PLAYOFFS</h3><span>TOP 7 QUALIFY</span></div><div class="playoff-round-labels">' +
        '<span>WILD CARD</span><span>DIVISIONAL</span><span>CHAMPIONSHIP</span></div>' +
        '<div class="playoff-bracket"><div class="playoff-round wild-card-round">' +
        playoffMatch(teams[6], teams[1]) + playoffMatch(teams[5], teams[2]) + playoffMatch(teams[4], teams[3]) +
        '</div><div class="bracket-arrow">›</div><div class="playoff-round divisional-round">' +
        '<div class="bye-card"><small>NO. 1 SEED • BYE</small>' + playoffTeam(teams[0]) +
        '<p>Hosts lowest remaining seed</p></div><div class="path-card"><strong>DIVISIONAL GAME</strong>' +
        '<span>Other two Wild Card winners</span></div></div><div class="bracket-arrow">›</div>' +
        '<div class="playoff-round championship-round"><div class="trophy-mark">◆</div>' +
        '<strong>' + conference + ' CHAMPIONSHIP</strong><span>Divisional winners</span>' +
        '<small>Winner advances to Super Bowl LXI</small></div></div></section>';
    });
    html += '<div class="super-bowl-path"><span>AFC CHAMPION</span><strong>SUPER BOWL LXI</strong><span>NFC CHAMPION</span>' +
      '<small>Projected field only • Matchups change with every week</small></div>';
    container.innerHTML = html;
  }

  function setSportsView(mode) {
    var tabs = standingsPanel.querySelectorAll('.nfl-view-tab'), i;
    standingsMode = mode === 'playoffs' ? 'playoffs' : 'standings';
    standingsPanel.className = standingsOpen ? 'visible show-' + standingsMode : '';
    document.getElementById('nflViewEyebrow').textContent = standingsMode === 'playoffs' ?
      'IF THE SEASON ENDED TODAY' : '2026 REGULAR SEASON';
    document.getElementById('nflViewTitle').textContent = standingsMode === 'playoffs' ?
      'NFL Playoff Picture' : 'NFL Standings';
    document.getElementById('standingsCloseHint').innerHTML = standingsMode === 'playoffs' ?
      'YELLOW: Standings &nbsp;•&nbsp; BLUE/BACK: Close' :
      'YELLOW: Playoff Tree &nbsp;•&nbsp; BLUE/BACK: Close';
    document.getElementById('standingsNote').textContent = standingsMode === 'playoffs' ?
      'Unofficial projection from the current seeds • ' + standingsStamp :
      'Conference order • ' + standingsStamp;
    for (i = 0; i < tabs.length; i += 1) {
      tabs[i].className = 'nfl-view-tab' +
        (tabs[i].getAttribute('data-nfl-view') === standingsMode ? ' active' : '');
    }
  }

  function toggleStandings(force) {
    standingsOpen = force === undefined ? !standingsOpen : !!force;
    setSportsView(standingsMode);
    if (standingsOpen) {
      try { nflVideo.pause(); } catch (_) {}
      if (idleActive) stopIdle();
    } else {
      syncVideo();
      resetIdleTimer();
    }
  }

  function saveFavorites() {
    try { localStorage.setItem(favoritesKey, JSON.stringify(favorites)); } catch (_) {}
  }

  function moveSetup(index) {
    var tiles = setupPanel.querySelectorAll('.setup-tile'), i;
    // Down from above a short last row lands on its last tile.
    if (index >= tiles.length && Math.floor((tiles.length - 1) / 8) > Math.floor(setupIndex / 8)) index = tiles.length - 1;
    if (index < 0 || index >= tiles.length) return;
    setupIndex = index;
    for (i = 0; i < tiles.length; i += 1) tiles[i].classList.toggle('focused', i === setupIndex);
    tiles[setupIndex].scrollIntoView({ block: 'nearest' });
  }

  function renderSetup() {
    var current = setupSteps[setupStep], picked = favorites[current.path],
      html = '<div class="setup-steps">' + setupSteps.map(function (step, i) {
        var team = favorites[step.path];
        return '<span' + (i === setupStep ? ' class="active"' : '') + '>' + (team ? logoTag(team) : '') +
          esc(step.name) + '</span>';
      }).join('') + '</div><div class="setup-head"><span>Step ' + (setupStep + 1) + ' of ' + setupSteps.length +
        '</span><h2>Pick your ' + esc(current.name) + ' team</h2><p>Your team gets the big spot on the home screen, ' +
        'a gold outline on the scoreboard, and its own photos and highlights.</p></div><div class="setup-grid">';
    if (!setupTeams) html += '<div class="setup-note">Loading teams…</div>';
    else {
      setupTeams.forEach(function (team, i) {
        html += '<div class="setup-tile' + (team && picked && picked.id === team.id ? ' picked' : '') +
          '" data-setup="' + i + '">' + (team ? logoTag(team) + '<strong>' + esc(team.name) + '</strong>' :
          '<span class="logo setup-skip">—</span><strong>No favorite</strong>') + '</div>';
      });
      if (setupTeams.length < 2) {
        html += '<div class="setup-note">The team list did not load. Check the TV’s internet connection, ' +
          'or press OK to skip this step.</div>';
      }
    }
    setupPanel.innerHTML = html + '</div><div class="setup-foot">◀ ▶ ▲ ▼ Move &nbsp;•&nbsp; <b>OK</b> Choose ' +
      '&nbsp;•&nbsp; <b>BACK</b> Previous step &nbsp;•&nbsp; <i class="key-yellow"></i> Finish now. ' +
      'Press YELLOW on the home screen to change teams later.</div>';
    moveSetup(setupIndex);
  }

  function showSetupStep(step) {
    var current = setupSteps[step];
    if (!current) {
      closeSetup();
      return;
    }
    setupStep = step;
    setupTeams = null;
    setupIndex = 0;
    renderSetup();
    // The standings feed doubles as the team list: ESPN's plain /teams list is blocked for web pages (no CORS).
    getJSON(espn + 'v2/sports/' + current.path + '/standings', function (data) {
      var teams = [], seen = {};
      if (!setupOpen || setupSteps[setupStep] !== current) return;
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
      setupTeams = [null].concat(teams);
      teams.forEach(function (team, i) {
        if (favorites[current.path] && favorites[current.path].id === team.id) setupIndex = i + 1;
      });
      renderSetup();
    });
  }

  function chooseSetup() {
    var path = setupSteps[setupStep].path, team;
    if (!setupTeams) return;
    team = setupTeams[setupIndex];
    if (team) favorites[path] = { id: team.id, abbr: team.abbr, name: team.short, logo: team.logo };
    else delete favorites[path];
    saveFavorites();
    showSetupStep(setupStep + 1);
  }

  function openSetup() {
    if (idleActive) stopIdle();
    setupOpen = true;
    setupPanel.className = 'visible';
    try { nflVideo.pause(); } catch (_) {}
    showSetupStep(0);
  }

  function closeSetup() {
    setupOpen = false;
    setupPanel.className = '';
    setupPanel.innerHTML = '';
    saveFavorites();
    // Everything keyed to the old picks is fetched again for the new ones.
    leagues.forEach(function (item) {
      item.next = null;
      item.nextAt = 0;
      item.photosAt = 0;
      item.livePhotos = null;
    });
    renderStandings();
    renderPlayoffPicture();
    highlightIndex = -1;
    renderSports();
    nextHighlight();
    syncVideo();
    loadLeague();
    resetIdleTimer();
  }

  function showNews(article) {
    var image = (article.images || []).filter(function (item) {
      return /^https:\/\/[^'"()\s\\]+$/.test(item.url);
    })[0];
    newsPopup.innerHTML = (image ? '<img src="' + esc(image.url) + '" alt="">' : '') +
      '<div><span>NFL breaking news</span><strong>' + esc(article.headline) + '</strong><p>' +
      esc(article.description || '') + '</p></div>';
    newsPopup.className = 'visible';
    window.clearTimeout(newsTimer);
    newsTimer = window.setTimeout(function () { newsPopup.className = ''; }, 25000);
  }

  // Shows the newest big NFL headline once: ESPN top headlines only, under 6 hours old, not shown before.
  function checkNews() {
    getJSON(espn + 'site/v2/sports/football/nfl/news?limit=30', function (data) {
      var seen = Number(localStorage.getItem(newsSeenKey)) || 0, newest = null, newestAt = 0;
      if (setupOpen) return;
      ((data && data.articles) || []).forEach(function (article) {
        var at = Date.parse(article.published);
        if (article.type !== 'HeadlineNews' || !bigNews.test(article.headline)) return;
        if (!(at > Math.max(seen, newestAt, Date.now() - 21600000))) return;
        newest = article;
        newestAt = at;
      });
      if (!newest) return;
      try { localStorage.setItem(newsSeenKey, String(newestAt)); } catch (_) {}
      showNews(newest);
    });
  }

  function updateIdleMeta() {
    var item = reel[idleIndex];
    document.getElementById('idleWeek').textContent = item.week.toUpperCase();
    document.getElementById('idleTitle').textContent = item.title;
    document.getElementById('idleProgress').textContent = (idleIndex + 1) + ' / ' + reel.length;
  }

  function playIdleItem(index) {
    var result;
    idleIndex = (index + reel.length) % reel.length;
    updateIdleMeta();
    idleVideo.pause();
    idleVideo.src = reel[idleIndex].url;
    idleVideo.volume = reelVolume;
    idleVideo.muted = false;
    idleVideo.load();
    try {
      result = idleVideo.play();
      if (result && result.catch) result.catch(function () {});
    } catch (_) {}
  }

  // Idle timer starts it quietly; RED on the remote starts it on demand at full volume.
  function startIdle(volume) {
    // idlePlaylist is the built-in Chiefs season reel, so only Chiefs fans get it after this week's clips.
    var list = (league.clips || []).concat(nflFavorite() === 'KC' ? idlePlaylist : []);
    if (document.hidden || standingsOpen || setupOpen || idleActive || !list.length) return;
    idleActive = true;
    reelVolume = volume || 0.12;
    reel = list;
    document.querySelector('.idle-sound').textContent = reelVolume < 1 ? '♪ LOW VOLUME' : '♪ SOUND ON';
    try {
      nflVideo.pause();
      nflVideo.removeAttribute('src');
      nflVideo.load();
    } catch (_) {}
    idleScreen.insertBefore(nflVideo, idleScreen.firstChild);
    nflVideo.id = 'chiefsIdleVideo';
    nflVideo.className = 'chiefs-idle-video';
    nflVideo.loop = false;
    idleScreen.className = 'visible';
    idleIndex = 0;
    playIdleItem(idleIndex);
  }

  function stopIdle() {
    var result;
    if (!idleActive) return;
    idleActive = false;
    idleScreen.className = '';
    idleVideo.pause();
    idleVideo.muted = true;
    idleVideo.volume = 0;
    idleVideo.removeAttribute('src');
    idleVideo.load();
    home.insertBefore(nflVideo, scoreMask);
    nflVideo.id = 'nflHighlightVideo';
    nflVideo.className = 'nfl-highlight-video';
    nflVideo.muted = true;
    nflVideo.volume = 0;
    nflVideo.src = backdropUrl();
    nflVideo.load();
    if (videoWanted()) {
      try {
        result = nflVideo.play();
        if (result && result.catch) result.catch(function () {});
      } catch (_) {}
    }
  }

  function resetIdleTimer() {
    if (idleTimer) window.clearTimeout(idleTimer);
    if (idleActive) stopIdle();
    if (!standingsOpen) idleTimer = window.setTimeout(startIdle, 300000);
  }

  idleVideo.addEventListener('ended', function () {
    if (idleActive) playIdleItem(idleIndex + 1);
  });
  idleVideo.addEventListener('error', function () {
    if (idleActive) window.setTimeout(function () { playIdleItem(idleIndex + 1); }, 1800);
  });
  document.addEventListener('keydown', function (event) {
    var key = event.keyCode || event.which;
    if (setupOpen) {
      event.preventDefault();
      event.stopImmediatePropagation();
      swallowEnterUp = key === 13;
      if (key === 37) moveSetup(setupIndex - 1);
      else if (key === 39) moveSetup(setupIndex + 1);
      else if (key === 38) moveSetup(setupIndex - 8);
      else if (key === 40) moveSetup(setupIndex + 8);
      else if (key === 13) chooseSetup();
      else if (key === 405) closeSetup();
      else if (key === 461 || key === 27 || key === 8) {
        if (setupStep) showSetupStep(setupStep - 1);
        else closeSetup();
      }
      return;
    }
    if (idleActive) {
      event.preventDefault();
      event.stopImmediatePropagation();
      if (key === 37 || key === 39) playIdleItem(idleIndex + (key === 39 ? 1 : -1));
      else resetIdleTimer();
      return;
    }
    if (!standingsOpen && key === 403) {
      event.preventDefault();
      event.stopImmediatePropagation();
      startIdle(1);
      return;
    }
    if (standingsOpen && (key === 406 || key === 461 || key === 27)) {
      event.preventDefault();
      event.stopImmediatePropagation();
      toggleStandings(false);
      return;
    }
    if (standingsOpen && key === 405) {
      event.preventDefault();
      event.stopImmediatePropagation();
      setSportsView(standingsMode === 'playoffs' ? 'standings' : 'playoffs');
      return;
    }
    if (!standingsOpen && key === 406) {
      event.preventDefault();
      event.stopImmediatePropagation();
      toggleStandings(true);
      return;
    }
    if (!standingsOpen && key === 405) {
      event.preventDefault();
      event.stopImmediatePropagation();
      openSetup();
      return;
    }
    if (!standingsOpen && key === 404) {
      event.preventDefault();
      event.stopImmediatePropagation();
      setLeague(leagues[(leagues.indexOf(league) + 1) % leagues.length].key);
      resetIdleTimer();
      return;
    }
    if (!standingsOpen && key === 13 && focusedAppId() === standingsAppId) {
      event.preventDefault();
      event.stopImmediatePropagation();
      toggleStandings(true);
      return;
    }
    resetIdleTimer();
  }, true);
  document.addEventListener('keyup', function (event) {
    var key = event.keyCode || event.which;
    // The OK that closed the setup screen must not also launch the app under it.
    if (key === 13 && (swallowEnterUp || setupOpen || standingsOpen || focusedAppId() === standingsAppId)) {
      swallowEnterUp = false;
      event.preventDefault();
      event.stopImmediatePropagation();
    }
  }, true);
  ['mousemove', 'mousedown', 'touchstart'].forEach(function (name) {
    document.addEventListener(name, function () {
      if (idleActive) stopIdle();
      resetIdleTimer();
    }, true);
  });
  document.addEventListener('click', function (event) {
    var target = event.target;
    while (target && target !== document.body) {
      if (target.id === 'openReel') {
        event.preventDefault();
        event.stopPropagation();
        startIdle(1);
        return;
      }
      if (target.id === 'openSetup') {
        event.preventDefault();
        event.stopPropagation();
        openSetup();
        return;
      }
      if (target.getAttribute && target.getAttribute('data-setup')) {
        event.preventDefault();
        event.stopPropagation();
        moveSetup(Number(target.getAttribute('data-setup')));
        chooseSetup();
        return;
      }
      if (target.id === 'openStandings') {
        event.preventDefault();
        event.stopPropagation();
        toggleStandings(true);
        return;
      }
      if (target.getAttribute && target.getAttribute('data-sport')) {
        event.preventDefault();
        event.stopPropagation();
        setLeague(target.getAttribute('data-sport'));
        return;
      }
      if (target.getAttribute && target.getAttribute('data-nfl-view')) {
        event.preventDefault();
        event.stopPropagation();
        setSportsView(target.getAttribute('data-nfl-view'));
        return;
      }
      if (target.getAttribute && target.getAttribute('data-app-id') === standingsAppId) {
        event.preventDefault();
        event.stopPropagation();
        toggleStandings(true);
        return;
      }
      target = target.parentNode;
    }
  }, true);
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) stopIdle();
    else {
      resetIdleTimer();
      loadLeague();
    }
  });

  home.setAttribute('data-feature-app', 'none');
  renderStandings();
  renderPlayoffPicture();
  setSportsView('standings');
  renderSports();
  loadLeague();
  resetIdleTimer();
  if (firstRun) openSetup();
  window.GoogleTVIdle = {
    start: function () { startIdle(); },
    stop: stopIdle,
    standings: toggleStandings,
    sport: setLeague,
    teams: openSetup,
    playoffs: function () {
      toggleStandings(true);
      setSportsView('playoffs');
    }
  };
  window.setInterval(syncFocus, 180);
  window.setInterval(nextHighlight, 11000);
  window.setInterval(updateCountdown, 1000);
  window.setInterval(function () {
    if (!document.hidden) loadLeague();
  }, 60000);
  window.setInterval(function () {
    tickerPage += 1;
    if ((league.games || []).length > 8) renderTicker();
  }, 8000);
})();
