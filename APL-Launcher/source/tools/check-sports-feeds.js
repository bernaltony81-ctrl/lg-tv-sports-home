// Self-check for the Sports tile (not in upstream APL Launcher): fetches every ESPN feed launcher/js/sports.js reads and asserts the
// fields it depends on, plus the CORS header the TV's browser needs. ESPN's API is unofficial, so run this
// when scores, logos or the team picker stop working:  node tools/check-sports-feeds.js
'use strict';
const assert = require('assert');

const espn = 'https://site.api.espn.com/apis/';
const paths = ['football/nfl', 'basketball/nba', 'soccer/eng.1', 'soccer/esp.1', 'soccer/ita.1', 'soccer/ger.1',
  'soccer/fra.1', 'soccer/uefa.champions', 'soccer/usa.1', 'soccer/mex.1'];

async function get(url) {
  const response = await fetch(espn + url, { headers: { Origin: 'http://localhost' } });
  assert.strictEqual(response.status, 200, url + ' status');
  assert.strictEqual(response.headers.get('access-control-allow-origin'), '*', url + ' must allow web pages (CORS)');
  return response.json();
}

function checkEvent(event, where) {
  const match = event.competitions[0];
  assert.ok(['pre', 'in', 'post'].includes(match.status.type.state), where + ' game state');
  assert.ok(!isNaN(Date.parse(event.date)), where + ' date');
  assert.strictEqual(match.competitors.length, 2, where + ' two teams');
  for (const entry of match.competitors) {
    assert.ok(['home', 'away'].includes(entry.homeAway), where + ' homeAway');
    assert.ok(entry.team.id && entry.team.abbreviation, where + ' team id and abbreviation');
    assert.ok(entry.team.logo || entry.team.logos[0].href, where + ' team logo');
  }
}

function teamsIn(node, found = new Map()) {
  for (const entry of (node.standings && node.standings.entries) || []) found.set(entry.team.id, entry);
  for (const child of node.children || []) teamsIn(child, found);
  return found;
}

(async () => {
  for (const path of paths) {
    const board = await get('site/v2/sports/' + path + '/scoreboard');
    assert.ok(Array.isArray(board.events), path + ' scoreboard events');
    board.events.forEach((event) => checkEvent(event, path + ' scoreboard'));

    // The team picker reads the standings feed as its team list.
    const teams = teamsIn(await get('v2/sports/' + path + '/standings'));
    assert.ok(teams.size >= 16, path + ' team list has ' + teams.size + ' teams');
    const first = teams.values().next().value;
    assert.ok(first.team.displayName && first.team.logos[0].href, path + ' team name and logo');

    const schedule = await get('site/v2/sports/' + path + '/teams/' + first.team.id + '/schedule' +
      (path.startsWith('soccer/') ? '?fixture=true' : ''));
    (schedule.events || []).slice(0, 3).forEach((event) => checkEvent(event, path + ' schedule'));

    const news = await get('site/v2/sports/' + path + '/news?limit=40');
    assert.ok(Array.isArray(news.articles), path + ' news articles');
    const clips = board.events.filter((event) => (event.competitions[0].headlines || []).some((h) => (h.video || []).length));
    console.log('ok', path.padEnd(22), board.events.length + ' games,', clips.length + ' with clips,', teams.size + ' teams,',
      news.articles.filter((a) => (a.images || []).some((i) => i.width >= 1200)).length + ' backdrop photos');
  }

  // NFL extras: seeds for the standings and playoff tree, headline type for the breaking-news pop-up.
  const nfl = await get('v2/sports/football/nfl/standings');
  for (const conference of nfl.children) {
    assert.ok(['AFC', 'NFC'].includes(conference.abbreviation), 'NFL conference name');
    const stats = conference.standings.entries[0].stats.map((stat) => stat.name);
    assert.ok(stats.includes('playoffSeed') && stats.includes('overall'), 'NFL playoffSeed and overall record');
  }
  const headlines = (await get('site/v2/sports/football/nfl/news?limit=30')).articles;
  assert.ok(headlines.some((article) => article.type === 'HeadlineNews' && article.published), 'NFL HeadlineNews items');
  console.log('All feeds have the fields the home screen reads.');
})().catch((error) => {
  console.error('FEED CHECK FAILED:', error.message);
  process.exit(1);
});
