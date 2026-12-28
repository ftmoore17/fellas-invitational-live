/* Fellas Invitational — Live Scoring frontend.
   Single-page app: auth gate, 5 tabs, REST + WebSocket live sync. */
'use strict';

/* ============================== helpers ============================== */

const $ = (sel, el) => (el || document).querySelector(sel);
const $$ = (sel, el) => Array.from((el || document).querySelectorAll(sel));

async function api(path, opts) {
  const res = await fetch(path, {
    headers: { 'Content-Type': 'application/json' },
    ...(opts || {}),
  });
  let data = null;
  try { data = await res.json(); } catch { /* non-JSON */ }
  if (!res.ok) {
    const err = new Error((data && data.error) || `Request failed (${res.status})`);
    err.status = res.status; err.data = data;
    throw err;
  }
  return data;
}

const TEAM_HEX = {
  Orange: '#e98732', Green: '#4e9b62', Blue: '#3f78bf', Red: '#ca4747',
  Purple: '#815bb1', Yellow: '#e3bc39', Navy: '#234b75', Maroon: '#863c4b',
  Teal: '#2a9b97', Coral: '#ee806e', Gray: '#8895a2', Black: '#101317',
};
const teamHex = (color) => TEAM_HEX[color] || '#64748b';

/* AI golfer headshots (Dec 26, 2026 test set). Keyed by the player's
   roster name; polo color matches their team. Players without a
   headshot yet get a placeholder head in their team color. */
const HEADSHOTS = {
  'Trice': '/headshots/trice-polo13.webp',
  'Kyle': '/headshots/kyle14-polo.webp',
  'William L': '/headshots/william-l6-polo.webp', 'Hunter': '/headshots/hunter6-polo.webp', 'Churchill': '/headshots/churchill12-polo.webp', 'Ned': '/headshots/ned2-polo.webp', 'Doug': '/headshots/doug7-polo.webp', 'Reynolds': '/headshots/reynolds2-polo.webp', 'Thomas': '/headshots/thomas-polo.webp', 'Steven': '/headshots/steven-polo.webp', 'Grier': '/headshots/grier-polo.webp', 'Haigen': '/headshots/haigen3-polo.webp', 'Mercer': '/headshots/mercer8-polo.webp', 'James': '/headshots/james2-polo.webp', 'Trevor': '/headshots/trevor-polo.webp', 'Sharp': '/headshots/sharp2-polo.webp', 'Bradley': '/headshots/bradley3-polo.webp', 'Michael': '/headshots/michael7-polo.webp', 'Reid': '/headshots/reid7-polo.webp', 'Max': '/headshots/max4-polo.webp', 'Peter': '/headshots/peter-polo.webp', 'Phillip G': '/headshots/phillip6-polo.webp', 'Weston': '/headshots/weston-polo.webp', 'Will M': '/headshots/will-m8-polo.webp', 'Will G': '/headshots/will-g-polo.webp', 'Rob': '/headshots/rob8-polo.webp', 'Robert': '/headshots/robert3-polo.webp', 'Aaron': '/headshots/aaron-polo.webp', 'Banks': '/headshots/banks-polo.webp', 'Robinson': '/headshots/robinson-polo.webp', 'Philip H': '/headshots/philip-h-polo.webp', 'Harrison': '/headshots/harrison-polo.webp', 'Walker A': '/headshots/walker-a2-polo.webp', 'Preston': '/headshots/preston-polo.webp', 'Walker P': '/headshots/walker-p-polo.webp', 'Sam': '/headshots/sam-polo.webp', 'Jay': '/headshots/jay-polo.webp', 'Parker': '/headshots/parker-polo.webp',
};


/* Player cards (Dec 26, 2026): full name, team/tier/index fallback from
   seed+sheet (live /api/players overrides), championship years verified
   from Past Champions. College filled only where verified in the
   Dec 26, 2026 LinkedIn sweep log (COLLEGES); hometown / years played
   have no source yet. All three show — placeholders until filled. */
const PLAYER_INFO = {
  'Bradley':['Bradley Bylenga','Orange','A',5.0,[]],'Mercer':['Mercer Heath','Orange','B',7.3,[]],'Trice':['Trice Moore','Orange','C',11.1,[2022,2024]],'Will M':['Will Myers','Orange','D',16.6,[]],
  'James':['James McKenna','Green','A',6.8,[2026]],'William L':['William Love','Green','B',6.8,[2026]],'Trevor':['Trevor Timmons','Green','C',10.0,[2026]],'Kyle':['Kyle Duffy','Green','D',12.7,[2020,2023,2026]],
  'Jay':['Jay Davis','Blue','A',3.8,[]],'Lee':['Lee Eaves','Blue','B',8.8,[]],'Max':['Max Timko','Blue','C',12.4,[]],'Peter':['Peter Bristow','Blue','D',14.0,[]],
  'Phillip G':['Phillip Gardner','Red','A',5.8,[]],'Haigen':['Haigen Mirando','Red','B',7.0,[]],'Rob':['Rob Myers','Red','C',12.3,[]],'Will G':['Will Grattan','Red','D',20.0,[]],
  'Sharp':['Sharp Turner','Purple','A',3.9,[2021]],'Walker A':['Walker Ard','Purple','B',10.5,[2025]],'Weston':['Weston Bates','Purple','C',10.2,[]],'Sam':['Sam Miller','Purple','D',17.1,[2021]],
  'Robinson':['Robinson Sanders','Yellow','A',4.7,[]],'Thomas':['Thomas Rogers','Yellow','B',7.8,[2021,2022,2024]],'Steven':['Steven Craig','Yellow','C',10.7,[]],'Philip H':['Philip Howerton','Yellow','D',16.8,[]],
  'Grier':['Grier Schwartz','Navy','A',0.6,[2025]],'Reynolds':['Reynolds Flowe','Navy','B',7.0,[2020]],'Hunter':['Hunter Griffin','Navy','C',12.3,[2020]],'Banks':['Banks Cromer','Navy','D',13.2,[]],
  'Harrison':['Harrison Long','Maroon','A',2.1,[]],'Preston':['Preston Hall','Maroon','B',8.9,[2022]],'Parker':['Parker Nelson','Maroon','C',10.6,[]],'Doug':['Doug West','Maroon','D',14.1,[]],
  'Cason':['Cason Wells','Teal','A',5.3,[]],'Michael':['Michael Spiers','Teal','B',9.4,[]],'Aaron':['Aaron Stevens','Teal','C',9.9,[]],'Ned':['Ned Ukrop','Teal','D',17.3,[]],
  'Churchill':['Churchill Young','Coral','A',1.0,[]],'Reid':['Reid Farber','Coral','B',9.1,[]],'Walker P':['Walker Patrick','Coral','C',10.6,[2023,2025]],'Robert':['Robert James','Coral','D',17.5,[]],
};
/* Profile stats (Dec 28, 2026): college/hometown from Ongoing Roster
   sheet City/State/College; rookie year/years attended from sheet
   columns M/N (2020-2026 rosters). Blank = unknown, shown as —. */
const COLLEGES = {
  'Bradley': "Clemson University", 'Mercer': "University of South Carolina", 'Trice': "Clemson University", 'William L': "Clemson University",
  'Trevor': "Clemson University", 'Kyle': "Clemson University", 'Jay': "Clemson University", 'Peter': "Wake Forest University",
  'Phillip G': "Clemson University", 'Haigen': "University of Alabama", 'Will G': "Clemson University", 'Sharp': "Clemson University",
  'Walker A': "Clemson University", 'Weston': "Wofford College", 'Sam': "Clemson University", 'Thomas': "Clemson University",
  'Steven': "Clemson University", 'Philip H': "University of North Carolina", 'Grier': "Clemson University", 'Reynolds': "Clemson University",
  'Hunter': "Clemson University", 'Banks': "University of South Carolina", 'Harrison': "University of South Carolina", 'Preston': "Coastal Carolina University",
  'Doug': "University of Virginia", 'Michael': "Clemson University", 'Aaron': "Clemson University", 'Ned': "Davidson College",
  'Churchill': "University of Virginia", 'Reid': "University of North Carolina", 'Walker P': "Clemson University", 'Robert': "Clemson University",
};
const HOMETOWNS = {
  'Bradley': "Greenville, SC", 'Trice': "Richmond, VA", 'William L': "Columbia, SC", 'Kyle': "Sumter, SC",
  'Peter': "Columbia, SC", 'Haigen': "Greenville, SC", 'Will G': "Richmond, VA", 'Sharp': "Sumter, SC",
  'Walker A': "Sumter, SC", 'Sam': "Charleston, SC", 'Robinson': "Greenwood, SC", 'Thomas': "Charleston, SC",
  'Steven': "Charleston, SC", 'Philip H': "Charlotte, NC", 'Grier': "Sumter, SC", 'Reynolds': "Greenwood, SC",
  'Hunter': "Columbia, SC", 'Banks': "Columbia, SC", 'Harrison': "Columbia, SC", 'Doug': "Richmond, VA",
  'Michael': "Greenville, SC", 'Aaron': "Florence, SC", 'Ned': "Richmond, VA", 'Churchill': "Richmond, VA",
  'Reid': "Charlotte, NC",
};
const ROOKIE_YEARS = {
  'Bradley': 2020, 'Mercer': 2026, 'Trice': 2020, 'Will M': 2025,
  'James': 2026, 'William L': 2020, 'Trevor': 2026, 'Kyle': 2020,
  'Jay': 2021, 'Lee': 2026, 'Max': 2026, 'Peter': 2021,
  'Phillip G': 2026, 'Haigen': 2021, 'Rob': 2026, 'Will G': 2025,
  'Sharp': 2020, 'Walker A': 2024, 'Weston': 2025, 'Sam': 2021,
  'Robinson': 2026, 'Thomas': 2020, 'Steven': 2020, 'Philip H': 2026,
  'Grier': 2025, 'Reynolds': 2020, 'Hunter': 2020, 'Banks': 2021,
  'Harrison': 2025, 'Preston': 2021, 'Parker': 2024, 'Doug': 2021,
  'Cason': 2026, 'Michael': 2025, 'Aaron': 2026, 'Ned': 2026,
  'Churchill': 2025, 'Reid': 2023, 'Walker P': 2023, 'Robert': 2024,
};
const YEARS_ATTENDED = {
  'Bradley': 7, 'Mercer': 1, 'Trice': 7, 'Will M': 2,
  'James': 1, 'William L': 6, 'Trevor': 1, 'Kyle': 7,
  'Jay': 4, 'Lee': 1, 'Max': 1, 'Peter': 5,
  'Phillip G': 1, 'Haigen': 5, 'Rob': 1, 'Will G': 2,
  'Sharp': 7, 'Walker A': 3, 'Weston': 2, 'Sam': 4,
  'Robinson': 1, 'Thomas': 7, 'Steven': 7, 'Philip H': 1,
  'Grier': 2, 'Reynolds': 7, 'Hunter': 6, 'Banks': 6,
  'Harrison': 2, 'Preston': 6, 'Parker': 3, 'Doug': 4,
  'Cason': 1, 'Michael': 2, 'Aaron': 1, 'Ned': 1,
  'Churchill': 2, 'Reid': 3, 'Walker P': 4, 'Robert': 3,
};
const BEST_FINISH = {
  'Bradley': ['2nd', [2022, 2023]],
  'Mercer': ['6th', [2026]],
  'Trice': ['1st', [2022, 2024]],
  'Will M': ['6th', [2026]],
  'James': ['1st', [2026]],
  'William L': ['1st', [2026]],
  'Trevor': ['1st', [2026]],
  'Kyle': ['1st', [2020, 2023, 2026]],
  'Jay': ['2nd', [2026]],
  'Lee': ['2nd', [2026]],
  'Max': ['2nd', [2026]],
  'Peter': ['2nd', [2026]],
  'Phillip G': ['8th', [2026]],
  'Haigen': ['2nd', [2022]],
  'Rob': ['8th', [2026]],
  'Will G': ['8th', [2025, 2026]],
  'Sharp': ['1st', [2021]],
  'Walker A': ['1st', [2025]],
  'Weston': ['4th', [2026]],
  'Sam': ['1st', [2021]],
  'Robinson': ['5th', [2026]],
  'Thomas': ['1st', [2021, 2022, 2024]],
  'Steven': ['3rd', [2021]],
  'Philip H': ['5th', [2026]],
  'Grier': ['1st', [2025]],
  'Reynolds': ['1st', [2020]],
  'Hunter': ['1st', [2020]],
  'Banks': ['2nd', [2025]],
  'Harrison': ['8th', [2025]],
  'Preston': ['1st', [2022]],
  'Parker': ['5th', [2024]],
  'Doug': ['5th', [2023]],
  'Cason': ['6th', [2026]],
  'Michael': ['4th', [2025]],
  'Aaron': ['6th', [2026]],
  'Ned': ['6th', [2026]],
  'Churchill': ['3rd', [2026]],
  'Reid': ['3rd', [2024, 2026]],
  'Walker P': ['1st', [2023, 2025]],
  'Robert': ['2nd', [2025]],
}; // roster name -> [finish,[years]] from Aug recap emails (2021 sheet, no recap email)
const SANDBAGGERS_SLUG = { 'Lee': [2026], 'Andrew': [2025], 'Braden': [2024], 'Reid': [2023], 'Preston': [2022], 'Garrett': [2021], 'William L': [2020] }; // roster name -> [years won individual low net]; Andrew Carleton/Braden Shockley/Garrett Keller not in current 40-player test roster
let playerLiveCache = null;
async function openPlayerCard(name) {
  const info = PLAYER_INFO[name];
  if (!info) return;
  if (!playerLiveCache) {
    try { const ps = await api('/api/players'); playerLiveCache = {}; ps.forEach(x => { playerLiveCache[x.name] = x; }); }
    catch { playerLiveCache = {}; }
  }
  const live = playerLiveCache[name] || {};
  const full = info[0], team = live.team || info[1], tier = live.tier || info[2];
  const idx = live.ghin != null ? live.ghin : info[3], titles = info[4];
  const hex = teamHex(team), src = HEADSHOTS[name];
  closePlayerCard();
  const wrap = document.createElement('div');
  wrap.id = 'player-card-wrap';
  wrap.innerHTML = `<div class="pc-backdrop" data-pc-close="1"></div>
    <div class="pc-card" role="dialog" aria-label="${esc(full)} player card">
      <button class="pc-close" data-pc-close="1" aria-label="Close">×</button>
      <div class="pc-band" style="background:${hex}"></div>
      ${src ? `<img class="pc-photo" style="border-color:${hex}" src="${src}" alt="${esc(full)}">`
            : `<div class="pc-photo pc-placeholder" style="border-color:${hex};background:${hex}22;color:${hex}"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="4" fill="currentColor" opacity=".55"/><path d="M4 21c1.2-4 4.2-6 8-6s6.8 2 8 6" fill="currentColor" opacity=".55"/></svg></div>`}
      <div class="pc-name">${esc(full)}${titles.length ? ' ' + '<img class="pc-trophy" src="/headshots/fellas-trophy.png" alt="Fellas champion">'.repeat(titles.length) : ''}</div>
      <div class="pc-team" style="color:${hex}">${esc(team)} Team</div>
      <div class="pc-stats">
        <div><b>${esc(tier)}</b><span>Tier</span></div>
        <div><b>${Number(idx).toFixed(1)}</b><span>Handicap Index</span></div>
        <div><b>${titles.length}</b><span>Championships</span></div>
      </div>
      ${titles.length ? `<div class="pc-titles"><span>Fellas Champion</span><b>${esc(titles.join(' · '))}</b></div>` : ''}
      ${(SANDBAGGERS_SLUG[name]||[]).length ? `<div class="pc-titles"><span>Sandbagger's Slug</span><b>${esc(SANDBAGGERS_SLUG[name].join(' · '))}</b></div>` : ''}
      <div class="pc-rows">
        <div class="pc-row"><span>Hometown</span><b>${esc(HOMETOWNS[name] || '—')}</b></div>
        <div class="pc-row"><span>College</span><b>${esc(COLLEGES[name] || '—')}</b></div>
        <div class="pc-row"><span>Rookie Year</span><b>${esc(ROOKIE_YEARS[name] != null ? ROOKIE_YEARS[name] : '—')}</b></div>
        <div class="pc-row"><span>Years Attended</span><b>${esc(YEARS_ATTENDED[name] != null ? YEARS_ATTENDED[name] : '—')}</b></div>
        <div class="pc-row"><span>Best Finish</span><b>${esc(BEST_FINISH[name] ? BEST_FINISH[name][0] + (BEST_FINISH[name][1].length > 1 ? ' (' + BEST_FINISH[name][1].length + ' times)' : '') : (titles.length ? '1st' + (titles.length > 1 ? ' (' + titles.length + ' times)' : '') : '—'))}</b></div>
      </div>
    </div>`;
  document.body.appendChild(wrap);
  wrap.querySelectorAll('[data-pc-close]').forEach(el => el.onclick = closePlayerCard);
}
function closePlayerCard() { const w = document.getElementById('player-card-wrap'); if (w) w.remove(); }
document.addEventListener('click', (e) => {
  if (e.target.closest('#player-card-wrap, #ppick, .adminrow')) return;
  const av = e.target.closest('[data-player]');
  if (av) { openPlayerCard(av.dataset.player); return; }
  const box = e.target.closest('.tmember, .scramble-head, .sched-player, .dplayer, .bname');
  const inner = box && box.querySelector('[data-player]');
  if (inner) openPlayerCard(inner.dataset.player);
});
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closePlayerCard(); });

const TROPHIES = { 'Trice':2,'Thomas':3,'Kyle':3,'William L':1,'Hunter':1,'Reynolds':1,'James':1,'Trevor':1,'Walker P':2,'Grier':1,'Walker A':1,'Sharp':1,'Sam':1,'Preston':1 };
function trophyHtml(name){ const n=TROPHIES[name]||0; return n? ''+'<img class="trophy" src="/headshots/fellas-trophy.png" alt="Fellas champion">'.repeat(n):''; }
function avatarHtml(name, color, cls) {
  const src = HEADSHOTS[name];
  const ring = teamHex(color);
  if (src) {
    return `<span class="avatar ${cls || ''}" data-player="${esc(name)}" style="border-color:${ring}"><img src="${src}" alt="${esc(name)}" loading="lazy"></span>`;
  }
  const initials = String(name || '?').split(/\s+/).map(w => w[0]).join('').slice(0, 2).toUpperCase();
  return `<span class="avatar placeholder ${cls || ''}" data-player="${esc(name)}" style="border-color:${ring};background:${ring}22;color:${ring}" aria-label="${esc(name)}"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="4" fill="currentColor" opacity=".55"/><path d="M4 21c1.2-4 4.2-6 8-6s6.8 2 8 6" fill="currentColor" opacity=".55"/></svg></span>`;
}

const esc = (s) => String(s == null ? '' : s)
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;');

function fmtToPar(v) {
  if (v == null) return '–';
  if (v === 0) return 'E';
  return (v > 0 ? '+' : '') + v;
}
// Team points always show one decimal (1.0, 2.5, 0.5) — half-point scale.
function fmtPts(v) {
  return v == null ? '' : Number(v).toFixed(1);
}
function toParClass(v) {
  if (v == null || v === 0) return '';
  return v < 0 ? 'topar-neg' : 'topar-pos';
}
function ordinal(n) {
  const s = ['th', 'st', 'nd', 'rd'], v = n % 100;
  return n + (s[(v - 20) % 10] || s[v] || s[0]);
}

/* ============================== state ============================== */

const state = {
  me: { role: null },
  tournament: null,
  tab: 'leaderboard',
  scoring: { matchNo: null, pairingId: null, detail: null, holeIdx: 0, groups: null },
  boards: { view: 'match', matchNo: 1, tier: 'ALL', weekendPlayer: null, weekendCourse: null },
  admin: { section: 'players' },
  ws: null, wsTimer: null,
};

/* ============================== websocket ============================== */

function connectWS() {
  if (state.ws) { try { state.ws.close(); } catch {} }
  const proto = location.protocol === 'https:' ? 'wss:' : 'ws:';
  const ws = new WebSocket(`${proto}//${location.host}`);
  state.ws = ws;
  ws.onmessage = (ev) => {
    let msg = null;
    try { msg = JSON.parse(ev.data); } catch { return; }
    if (msg.type === 'scores_updated' || msg.type === 'tournament_updated') {
      // Don't yank the Admin tab mid-edit (it would wipe typed input and can
      // race the save confirmations); admin actions confirm and re-render themselves.
      if (state.tab !== 'admin') refreshCurrentTab();
    }
  };
  ws.onclose = () => {
    clearTimeout(state.wsTimer);
    state.wsTimer = setTimeout(connectWS, 4000);
  };
  ws.onerror = () => { try { ws.close(); } catch {} };
}

/* ============================== auth ============================== */

async function boot() {
  try {
    state.me = await api('/api/me');
  } catch { state.me = { role: null }; }
  try {
    state.tournament = await api('/api/tournament');
  } catch { state.tournament = null; }
  if (state.me.role) {
    showMain();
  } else {
    renderAuth();
  }
  connectWS();
  $$('#tab-bar .tab-btn').forEach(b => b.addEventListener('click', () => switchTab(b.dataset.tab)));
}

function renderAuth() {
  $('#main-view').classList.add('hidden');
  const v = $('#auth-view');
  v.classList.remove('hidden');
  v.innerHTML = `
    <div class="auth-inner">
      <div class="eyebrow">The Fellas · Live Scoring</div>
      <h1>Welcome to the Fellas</h1>
      <p class="sub">Live scores, standings, and brackets for the weekend. Pick how you're joining.</p>
      <button class="rolebtn" id="role-player"><b>⛳ I'm Playing</b><span>Claim your name with your PIN to enter scores.</span></button>
      <button class="rolebtn" id="role-spectator"><b>👀 Spectator</b><span>Follow along live with the spectator code.</span></button>
      <div id="auth-form"></div>
    </div>`;
  $('#role-player').onclick = renderPlayerClaim;
  $('#role-spectator').onclick = renderSpectatorForm;
}

async function renderPlayerClaim() {
  const f = $('#auth-form');
  f.innerHTML = `<div class="auth-card"><div class="center tiny">Loading players…</div></div>`;
  let players = [];
  try { players = await api('/api/players'); }
  catch { f.innerHTML = `<div class="auth-card"><div class="err">Couldn't load the roster.</div></div>`; return; }
  f.innerHTML = `
    <div class="auth-card">
      <h2 style="margin-top:0">Claim Your Player</h2>
      <div class="tiny" style="margin-bottom:8px">Tap your name, then enter the PIN Trice gave you.</div>
      <div class="playerpick" id="ppick">${players.map(p => `
        <div class="prow" data-id="${p.id}" data-name="${esc(p.name)}">
          ${avatarHtml(p.name, p.team, 'lg')}
          <span class="pname">${esc(p.name)}</span>
          <span class="pmeta">${esc(p.team || '')} · Tier ${esc(p.tier || '–')}</span>
        </div>`).join('')}</div>
      <div id="pinzone" class="hidden">
        <div class="tiny mt">PIN for <b id="pinname"></b></div>
        <input id="pin" inputmode="numeric" maxlength="8" placeholder="4-digit PIN" autocomplete="off">
        <div class="err hidden" id="pinerr"></div>
        <button class="btn primary block" id="go">Claim</button>
      </div>
    </div>`;
  let chosen = null;
  $$('#ppick .prow').forEach(r => r.onclick = () => {
    chosen = { id: r.dataset.id, name: r.dataset.name };
    $('#pinname').textContent = chosen.name;
    $('#pinzone').classList.remove('hidden');
    $('#pin').focus();
  });
  $('#go').onclick = async () => {
    const pin = $('#pin').value.trim();
    $('#pinerr').classList.add('hidden');
    try {
      await api('/api/auth/claim', { method: 'POST', body: JSON.stringify({ player_id: Number(chosen.id), pin }) });
      location.reload();
    } catch (e) { const el = $('#pinerr'); el.textContent = e.message; el.classList.remove('hidden'); }
  };
}

function renderSpectatorForm() {
  $('#auth-form').innerHTML = `
    <div class="auth-card">
      <h2 style="margin-top:0">Spectator Access</h2>
      <div class="tiny" style="margin-bottom:8px">Enter the spectator code to follow along live. View-only.</div>
      <input id="scode" placeholder="Spectator code" autocomplete="off">
      <div class="err hidden" id="serr"></div>
      <button class="btn primary block" id="sgo">Watch Live</button>
    </div>`;
  $('#sgo').onclick = async () => {
    const code = $('#scode').value.trim();
    $('#serr').classList.add('hidden');
    try {
      await api('/api/auth/spectator', { method: 'POST', body: JSON.stringify({ code }) });
      location.reload();
    } catch (e) { const el = $('#serr'); el.textContent = e.message; el.classList.remove('hidden'); }
  };
}

function renderAdminLogin() {
  $('#auth-form').innerHTML = `
    <div class="auth-card">
      <h2 style="margin-top:0">Admin Login</h2>
      <label class="f">Username</label><input id="auser" autocomplete="username">
      <label class="f">Password</label><input id="apass" type="password" autocomplete="current-password">
      <div class="err hidden" id="aerr"></div>
      <button class="btn primary block" id="ago">Log In</button>
    </div>`;
  $('#ago').onclick = async () => {
    const username = $('#auser').value.trim(), password = $('#apass').value;
    $('#aerr').classList.add('hidden');
    try {
      await api('/api/admin/login', { method: 'POST', body: JSON.stringify({ username, password }) });
      location.reload();
    } catch (e) { const el = $('#aerr'); el.textContent = e.message; el.classList.remove('hidden'); }
  };
}

/* ============================== shell ============================== */

const TAB_TITLES = { leaderboard: 'Leaderboard', scoring: 'Scoring', boards: 'Boards', calcutta: 'Calcutta', schedule: 'Schedule', admin: 'Admin' };

function showMain() {
  $('#auth-view').classList.add('hidden');
  $('#main-view').classList.remove('hidden');
  const chip = $('#user-chip');
  const me = state.me;
  let label = '';
  if (me.role === 'admin') label = 'Admin';
  else if (me.role === 'player' && me.player) label = esc(me.player.name);
  else if (me.role === 'spectator') label = 'Spectator';
  chip.innerHTML = `<span class="chipname">${label}</span><button id="logout">Log out</button>`;
  $('#logout').onclick = async () => { await api('/api/auth/logout', { method: 'POST' }); location.reload(); };
  // Admin lives only on the director's account (Trice): everyone else's
  // tab bar is the five tabs, spread evenly by the bar's flex layout.
  const adminBtn = $('#tab-bar [data-tab="admin"]');
  if (adminBtn) adminBtn.style.display = me.canAdmin ? '' : 'none';
  switchTab('leaderboard');
}

/* Visible-viewport sync for the Scoring scroll lock. Mobile Safari
   sizes 100dvh (and the max-height media queries) from the LAYOUT
   viewport, part of which hides behind the bottom toolbar — with the
   lock on, the completed-match Confirm Scores button landed in that
   occluded band, invisible and untappable. visualViewport.height is
   the height the user can actually see, so app.js publishes it as the
   --app-h CSS variable (the locked shell's height) and mirrors the
   CSS height tiers as body classes keyed to it (.vh-800/.vh-700/
   .vh-720 — see styles.css). In the standalone home-screen app there
   is no browser chrome, so the visible height equals the full
   viewport and everything renders exactly as the CSS tiers intend. */
function syncVisibleHeight() {
  const vv = window.visualViewport;
  const h = Math.round(vv ? vv.height : window.innerHeight);
  if (!h) return;
  document.documentElement.style.setProperty('--app-h', `${h}px`);
  document.body.classList.toggle('vh-800', h <= 800);
  document.body.classList.toggle('vh-700', h <= 700);
  document.body.classList.toggle('vh-720', h <= 720);
}
window.addEventListener('resize', syncVisibleHeight);
if (window.visualViewport) window.visualViewport.addEventListener('resize', syncVisibleHeight);
window.addEventListener('orientationchange', () => setTimeout(syncVisibleHeight, 60));

function switchTab(tab) {
  if (tab === 'admin' && state.me && !state.me.canAdmin) tab = 'leaderboard';
  state.tab = tab;
  // Scoring tab is scroll-locked (see body.scoring-lock in styles.css):
  // the class pins the page to the viewport while Scoring is active and
  // is removed the moment any other tab is chosen, restoring normal
  // scrolling. Live re-renders (refreshCurrentTab) don't touch the class,
  // so websocket updates preserve the lock.
  document.body.classList.toggle('scoring-lock', tab === 'scoring');
  syncVisibleHeight();
  if (tab === 'scoring') window.scrollTo(0, 0);
  $$('#tab-bar .tab-btn').forEach(b => b.classList.toggle('active', b.dataset.tab === tab));
  $('#tab-title').textContent = TAB_TITLES[tab];
  refreshCurrentTab();
}

function refreshCurrentTab() {
  if (!state.me.role) return;
  ({ leaderboard: renderLeaderboard, scoring: renderScoring, boards: renderBoards, calcutta: renderCalcutta, schedule: renderSchedule, admin: renderAdmin })[state.tab]();
}

/* ============================== LEADERBOARD ============================== */

const LB_MATCH_NOS = [1, 2, 3, 4, 5, 6, 7];

async function renderLeaderboard() {
  const el = $('#tab-content');
  el.innerHTML = `
    <div id="lb-standings"><div class="card center tiny">Loading leaderboard…</div></div>
    <div class="section-title">Match Center</div>
    <div class="pillrow" id="lb-matchpills">
      ${LB_MATCH_NOS.map(n => `<button class="mpill ${state.lbMatch === n ? 'active' : ''}" data-n="${n}">M${n}</button>`).join('')}
    </div>
    <div id="lb-pairs"><div class="card center tiny">Loading pairings…</div></div>`;
  $$('#lb-matchpills .mpill').forEach(b => b.onclick = () => {
    state.lbMatch = Number(b.dataset.n);
    $$('#lb-matchpills .mpill').forEach(x => x.classList.toggle('active', Number(x.dataset.n) === state.lbMatch));
    renderLeaderboardPairs();
  });
  if (!state.lbMatch) state.lbMatch = 1;
  renderStandings();
  renderLeaderboardPairs();
}

/* Standings table with the Leaderboard / Projected toggle at the top.
   Projected credits in-progress matches as they stand right now: the
   current leader of each pairing takes the match points, an all-square
   pairing splits them, and the scramble places by live score. Only the
   standings swap — the Match Center below is shared by both views. */
async function renderStandings() {
  const host = $('#lb-standings');
  if (!host) return;
  const proj = state.lbMode === 'proj';
  let data;
  try { data = await api('/api/leaderboard' + (proj ? '?projected=1' : '')); }
  catch (e) { host.innerHTML = `<div class="card"><div class="err">${esc(e.message)}</div></div>`; return; }

  const matchNos = LB_MATCH_NOS;
  host.innerHTML = `
    <div class="pillrow lbmode">
      <button class="mpill ${proj ? '' : 'active'}" data-mode="live">Leaderboard</button>
      <button class="mpill ${proj ? 'active' : ''}" data-mode="proj">Projected</button>
    </div>
    <div class="board-wrap"><table class="board standings"><colgroup><col class="c-team">${matchNos.map(() => '<col class="c-m">').join('')}<col class="c-total"></colgroup>
      <thead><tr>
        <th style="text-align:left;padding-left:38px">Team</th>
        ${matchNos.map(n => `<th>M${n}</th>`).join('')}
        <th>Total</th>
      </tr></thead>
      <tbody>
      ${data.teams.map(t => `
        <tr class="teamrow teamtoggle" data-team="${t.teamId}">
          <td class="teamcell" data-team="${t.teamId}">
            <span class="tname"><span class="place">${ordinal(t.place)}</span><span style="display:flex;flex-direction:column;line-height:1.25"><span class="tcolor" style="color:${teamHex(t.color)};font-weight:700">${esc(t.color)}</span><span class="back" style="margin-left:0">${t.back === 0 ? 'Leader' : t.back + ' back'}</span></span></span>
          </td>
          ${matchNos.map(n => {
            const c = t.matches[n];
            if (!c || !c.started) return `<td></td>`;
            if (n === 3) return `<td>${fmtPts(c.pts)}</td>`;
            return `<td>${fmtPts(c.mp)}</td>`;
          }).join('')}
          <td class="total">${fmtPts(t.total)}</td>
        </tr>
        <tr class="teamdetail" data-team="${t.teamId}"${state.lbTeam === t.teamId ? '' : ' hidden'}>
          <td colspan="9">${teamWinProbHtml(t)}<div class="teammembers">${(t.members || []).map(m => `<span class="tmember">${avatarHtml(m.name, t.color, 'sm')}<b>${esc(m.tier || '–')}</b> · ${esc(m.name)}${trophyHtml(m.name)}</span>`).join('')}</div></td>
        </tr>`).join('')}
      </tbody>
    </table></div>
    <div class="legend">${proj ? 'Projected — Every match scored as it stands right now.<br>' : ''}Win = 1 pt · Tie = 0.5 pt${prizeLegend()}</div>`;

  $$('#lb-standings .lbmode .mpill').forEach(b => b.onclick = () => {
    if (state.lbMode === b.dataset.mode) return;
    state.lbMode = b.dataset.mode;
    renderStandings();
  });
  // Standings accordion: tap a team name to expand its roster (tier +
  // member) inline below its row. One team open at a time; tapping the
  // open team closes it. The open team is kept in state.lbTeam so live
  // re-renders keep it open.
  $$('#lb-standings tr.teamrow').forEach(td => td.onclick = () => {
    const id = Number(td.dataset.team);
    state.lbTeam = state.lbTeam === id ? null : id;
    $$('#lb-standings tr.teamdetail').forEach(r => { r.hidden = Number(r.dataset.team) !== state.lbTeam; });
  });
}

/* Win Probability for ONE team, inside its expanded standings row
   (Dec 26, 2026) — no leaderboard-wide card. Server computes it live
   to the hole from banked points, every in-progress match's margin
   and holes remaining, future matches, and the scramble; see
   winProbabilities in leaderboards. The expanded team is kept in
   state.lbTeam, so websocket re-renders update the % in place. */
function teamWinProbHtml(t) {
  const d = t.winProbDetail;
  if (!d) return '';
  const pct = d.pct || 0;
  const label = pct > 0 && pct < 0.1 ? '<0.1%' : pct.toFixed(1) + '%';
  const hex = teamHex(t.color);
  const liveLines = (d.liveMatches || [])
    .map(m => `<div class="teamwp-live"><b>M${m.matchNo}</b> · ${m.statuses.map(esc).join(' · ')}</div>`)
    .join('');
  return `<div class="teamwp">
    <div class="teamwp-head">
      <span class="teamwp-label">Win Probability</span>
      <span class="teamwp-pct" style="color:${hex}">${label}</span>
    </div>
    <div class="teamwp-bar"><span style="width:${Math.min(100, pct)}%;background:${hex}"></span></div>
  </div>`;
}

/* Prize amount for a Boards header card ("$200"), shown in gold at the
   right of the card, vertically centered against the title + subtitle
   block. Read live from state.tournament.prizes (Admin → Prizes).
   Nothing at all when the value is null/empty/0. */
function prizeTitle(key) {
  const p = state.tournament && state.tournament.prizes;
  const v = p && p[key];
  if (v == null || v === '' || !(Number(v) > 0)) return '';
  return `<span class="prizetitle">$${Number(v).toLocaleString()}</span>`;
}

function prizeLegend() {
  const p = state.tournament && state.tournament.prizes;
  if (!p) return '';
  const fmt = (v) => v == null ? null : '$' + Number(v).toLocaleString();
  const parts = [];
  if (fmt(p.first)) parts.push(`1st Place ${fmt(p.first)}`);
  if (fmt(p.second)) parts.push(`2nd Place ${fmt(p.second)}`);
  return parts.length ? `<br>${parts.join(' · ')}` : '';
}

let lbPairsSeq = 0;
async function renderLeaderboardPairs() {
  const host = $('#lb-pairs');
  if (!host) return;
  const n = state.lbMatch || 1;
  const seq = ++lbPairsSeq;
  // Keep the current pairings on screen while the next match loads.
  // Swapping in a short "Loading" card collapses the page height, which
  // makes the browser clamp the scroll position and jump to the top.
  const y = window.scrollY;
  const hasContent = host.children.length && !host.querySelector('.card.center.tiny');
  if (hasContent) host.style.minHeight = host.offsetHeight + 'px';
  else host.innerHTML = `<div class="card center tiny">Loading pairings…</div>`;
  const done = (html) => {
    if (seq !== lbPairsSeq || !document.body.contains(host)) return;
    host.innerHTML = html;
    host.style.minHeight = '';
    if (Math.abs(window.scrollY - y) > 2) window.scrollTo(0, y);
  };
  try {
    const m = await api(`/api/matches/${n}`).catch(() => null);
    // For M6/M7: show placeholders until pairings are generated (via Admin Generate button)
    if ((n === 6 || n === 7) && (!m || !m.rows || m.rows.length === 0)) {
      done(matchPlaceholderCard(n));
      return;
    }
    done(m ? matchPairCard(m) : `<div class="card center tiny">No pairings yet.</div>`);
  } catch { done(`<div class="card center tiny">Couldn't load pairings.</div>`); }
}

/* Placeholder cards for M6/M7 Match Center until M5 is final.
   Uses exact tee times and seeding matchups from Trice's spreadsheet. */
function matchPlaceholderCard(n) {
  const isM6 = n === 6;
  const label = isM6 ? 'MATCH 6 · SATURDAY PM SINGLES' : 'MATCH 7 · SATURDAY PM SINGLES';
  const course = isM6 ? 'Dye Front' : 'Dye Back';
  // [time, [playerA1, playerB1], [playerA2, playerB2]] — two singles matches per tee time
  const m6Slots = [
    ['1:53 PM', ['9th Place A', '10th Place A'], ['9th Place D', '10th Place D']],
    ['2:02 PM', ['7th Place A', '8th Place A'], ['7th Place D', '8th Place D']],
    ['2:11 PM', ['5th Place A', '6th Place A'], ['5th Place D', '6th Place D']],
    ['2:20 PM', ['9th Place B', '10th Place B'], ['9th Place C', '10th Place C']],
    ['2:29 PM', ['7th Place B', '8th Place B'], ['7th Place C', '8th Place C']],
    ['2:38 PM', ['5th Place B', '6th Place B'], ['5th Place C', '6th Place C']],
    ['2:47 PM', ['2nd Place A', '3rd Place A'], ['2nd Place D', '3rd Place D']],
    ['2:56 PM', ['1st Place A', '4th Place A'], ['1st Place D', '4th Place D']],
    ['3:05 PM', ['2nd Place B', '3rd Place B'], ['2nd Place C', '3rd Place C']],
    ['3:14 PM', ['1st Place B', '4th Place B'], ['1st Place C', '4th Place C']],
  ];
  const m7Slots = [
    ['1:53 PM', ['9th Place A', '8th Place A'], ['9th Place D', '8th Place D']],
    ['2:02 PM', ['5th Place A', '10th Place A'], ['5th Place D', '10th Place D']],
    ['2:11 PM', ['6th Place A', '7th Place A'], ['6th Place D', '7th Place D']],
    ['2:20 PM', ['9th Place B', '8th Place B'], ['9th Place C', '8th Place C']],
    ['2:29 PM', ['5th Place B', '10th Place B'], ['5th Place C', '10th Place C']],
    ['2:38 PM', ['6th Place B', '7th Place B'], ['6th Place C', '7th Place C']],
    ['2:47 PM', ['4th Place A', '3rd Place A'], ['4th Place D', '3rd Place D']],
    ['2:56 PM', ['1st Place A', '2nd Place A'], ['1st Place D', '2nd Place D']],
    ['3:05 PM', ['4th Place B', '3rd Place B'], ['4th Place C', '3rd Place C']],
    ['3:14 PM', ['1st Place B', '2nd Place B'], ['1st Place C', '2nd Place C']],
  ];
  const slots = isM6 ? m6Slots : m7Slots;
  // Each singles match gets its own card (two cards per tee time)
  const cards = [];
  slots.forEach(([time, [a1, b1], [a2, b2]]) => {
    cards.push({ time, a: a1, b: b1 });
    cards.push({ time, a: a2, b: b2 });
  });
  return `
    <div class="section-title">${label}</div>
    <div class="sub" style="margin-bottom:12px">Pairings set after Match 5 · Seeded by standings.</div>
    ${cards.map(({ time, a, b }) => `
      <div class="paircard">
        <div class="phead"><span>${time}</span><span>${course}</span></div>
        <div class="matchstatus"><div style="color:#8895a2;font-weight:800;font-size:1.1em">TBD</div></div>
        <div class="vs">
          <div class="side"><div class="tlabel" style="font-size:0.95em">${esc(a)}</div></div>
          <div class="vsbadge">VS</div>
          <div class="side right"><div class="tlabel" style="font-size:0.95em">${esc(b)}</div></div>
        </div>
      </div>`).join('')}
  `;
}

/* Pairing card used on the Leaderboard tab (Trice wants match cards here). */
function matchPairCard(m) {
  if (!m.rows || !m.rows.length) {
    return `<div class="card"><h2>${esc(m.label)}</h2><div class="sub">${m.tbd ? 'TBD' : ''}</div></div>`;
  }
  // M3 scramble: separate by course (Norman vs Fazio), sort each by to-par
  if (m.format === 'scramble') {
    const byCourse = {};
    m.rows.forEach(row => {
      const c = row.courseName || 'TBD';
      if (!byCourse[c]) byCourse[c] = [];
      byCourse[c].push(row);
    });
    // Place is PER COURSE: 1st-6th on Norman, 1st-4th on Fazio (sorted by relPar)
    const courseOrder = Object.keys(byCourse).sort();
    return `
    <div class="section-title" style="margin-top:14px">${esc(m.label)}</div>
    ${courseOrder.map(course => {
      // Sort this course group by relPar ascending (nulls last), assign 1st, 2nd, etc.
      const sorted = [...byCourse[course]].sort((a, b) => {
        const ap = a.relPar == null ? 999 : a.relPar;
        const bp = b.relPar == null ? 999 : b.relPar;
        return ap - bp;
      });
      const placeByKey = new Map();
      sorted.forEach((row, i) => {
        const key = row.pairingId || row.color + row.teeTime;
        placeByKey.set(key, i + 1);
      });
      return `
      <div class="section-title" style="margin-top:10px;font-size:0.9em;color:var(--muted)">${esc(course)}</div>
      ${sorted.map(row => {
        if (row.noCourse) return `<div class="paircard"><div class="phead"><span>${esc(row.teeTime || '')}</span><span>Course TBD</span></div></div>`;
        const key = row.pairingId || row.color + row.teeTime;
        return scrambleRowCard(row, placeByKey.get(key));
      }).join('')}
    `;}).join('')}`;
  }
  return `
    <div class="section-title" style="margin-top:14px">${esc(m.label)}</div>
    ${m.rows.map(row => {
      if (row.noCourse) return `<div class="paircard"><div class="phead"><span>${esc(row.teeTime || '')}</span><span>Course TBD</span></div></div>`;
      return pairVsCard(row, m);
    }).join('')}`;
}

function ordinal(n) {
  const s = ['th', 'st', 'nd', 'rd'], v = n % 100;
  return n + (s[(v - 20) % 10] || s[v] || s[0]);
}

function scrambleRowCard(ev, place) {
  const score = ev.relPar == null ? '–' : fmtToPar(ev.relPar);
  const scoreColor = ev.relPar == null ? '#8895a2' : ev.relPar < 0 ? '#16a34a' : ev.relPar > 0 ? '#dc2626' : '#666';
  const placeBadge = place ? `<span style="font-size:1.3em;font-weight:800;color:#1a2332;margin-right:8px">${ordinal(place)}</span>` : '';
  return `
    <div class="paircard">
      <div class="phead"><span>${esc(ev.teeTime || '')}</span><span>${esc(ev.courseName || '')}</span></div>
      <div class="vs"><div class="side">
        <div class="tlabel" style="color:${teamHex(ev.color)}">${placeBadge}${esc(ev.color)}</div>
        <div class="scramble-heads">${(ev.players || []).map(pl => `<span class="scramble-head">${avatarHtml(pl.name, ev.color)}<span>${esc(pl.name)}</span></span>`).join('')}</div>
        <div class="matchstatus" style="margin:2px 0">${ev.complete ? 'Final' : 'Thru ' + ev.thru}</div>
        <div style="font-size:2em;font-weight:800;color:${scoreColor};line-height:1">${score}</div>
      </div></div>
    </div>`;
}

function pairVsCard(ev, m) {
  // Status: "{Team} {Margin}" in team color on line 1, "Final"/"Thru X" on line 2
  // If lead > holes remaining, show "Team X&Y" (e.g., "Maroon 3&2")
  const leadName = ev.leader === 'A' ? ev.colorA : ev.leader === 'B' ? ev.colorB : null;
  const leadColor = leadName ? teamHex(leadName) : '#8895a2';
  const fmtMargin = (status) => {
    if (!leadName || !status || status === 'A/S') return leadName || 'Tied';
    const upMatch = status.match(/(\d+)\s*Up/i);
    if (upMatch) {
      const lead = parseInt(upMatch[1], 10);
      if (ev.closedOut != null && ev.closedOut > 0) return `${leadName} ${lead}&${ev.closedOut}`;
    }
    return `${leadName} ${status}`;
  };
  let topLine, botLine;
  if (ev.final) {
    const margin = ev.status && ev.status !== 'A/S' ? ev.status : (ev.winner && ev.winner !== 'T' ? '1 Up' : '');
    topLine = leadName && margin ? fmtMargin(margin) : (leadName ? `${leadName} wins` : 'Tied');
    // If it was a closed-out win, fmtMargin already handles the & format
    if (leadName && margin && !topLine.includes('&')) topLine = fmtMargin(margin);
    botLine = 'Final';
  } else if (leadName && ev.status && ev.status !== 'A/S') {
    topLine = fmtMargin(ev.status);
    botLine = ev.through != null ? `Thru ${ev.through}` : '';
  } else {
    topLine = 'Tied';
    botLine = ev.through != null ? `Thru ${ev.through}` : '';
  }
  const statusHtml = `<div class="matchstatus pstatus"><div style="color:${leadColor};font-weight:800;font-size:0.95em">${esc(topLine)}</div>${botLine ? `<div style="color:#8895a2;font-size:0.8em;font-weight:700">${esc(botLine)}</div>` : ''}</div>`;
  const strip = (ev.holes || []).map(h => {
    let bg = '#eef2f7', color = 'var(--muted)';
    if (h.winner === 'A' && ev.colorA) { bg = teamHex(ev.colorA); color = '#fff'; }
    else if (h.winner === 'B' && ev.colorB) { bg = teamHex(ev.colorB); color = '#fff'; }
    else if (h.winner === 'H') { bg = '#cbd5e1'; color = '#475569'; }
    return `<div class="holepip" style="background:${bg};color:${color}">${h.hole}</div>`;
  }).join('');
  // Team identity is the color pill alone — no team-name text on the card.
  // Each side is a flex row: the pill sits on the OUTSIDE of the names
  // (left of side A, right of side B), vertically centered on the name
  // stack. The VS badge shares the single grid row and centers on the
  // names the same way.
  const namesHtml = (s, color) => (s.players || []).map(p => `<div class="pname">${avatarHtml(p.name, color, 'lg')}<span class="namewrap"><span class="nametext">${esc(p.name)}</span><span class="hcpbadge">${p.strokes}</span></span></div>`).join('');
  const sideHtml = (s, color, align) => `<div class="namesblock">${namesHtml(s, color)}</div>`;
  return `
    <div class="paircard">
      <div class="phead"><span>${esc(ev.teeTime || '')}</span><span>${esc(ev.courseLabel || '')}</span></div>
      ${statusHtml}
      <div class="vs pairvs">
        <div class="vsnames a">${sideHtml(ev.sideA, ev.colorA, '')}</div>
        <div class="vsbadge">VS</div>
        <div class="vsnames b">${sideHtml(ev.sideB, ev.colorB, 'right')}</div>
      </div>
      ${strip ? `<div class="holestrip">${strip}</div>` : ''}
    </div>`;
}

function describeWinner(ev) {
  if (!ev.winner || ev.winner === 'T') return 'Tied';
  const lead = ev.leader;
  return lead ? `${lead} ${ev.winner === 'A' ? 'up' : 'up'}` : 'Tied';
}

/* ============================== SCORING ============================== */

async function renderScoring() {
  const el = $('#tab-content');
  if (state.me.role === 'spectator') {
    el.innerHTML = `<div class="card"><h2>Scoring</h2><div class="sub">Spectators can't enter scores — follow the live action on the Leaderboard and Boards tabs.</div></div>`;
    return;
  }
  const s = state.scoring;
  el.innerHTML = `
    <div class="pillrow" id="score-matchpills">
      ${[1, 2, 3, 4, 5, 6, 7].map(n => `<button class="mpill" data-n="${n}">M${n}</button>`).join('')}
    </div>
    <div id="score-body"><div class="card center tiny">Loading…</div></div>`;

  $$('#score-matchpills .mpill').forEach(b => b.onclick = () => selectScoreMatch(Number(b.dataset.n)));

  // Default: logged-in player's own group (never a hardcoded demo).
  let matchNo = s.matchNo;
  if (!matchNo && state.me.role === 'player') {
    try {
      const g = await api('/api/my/groups');
      s.groups = g;
      const firstOpen = g.groups.find(x => !x.final) || g.groups[0];
      if (firstOpen) { matchNo = firstOpen.matchNo; s.pairingId = firstOpen.pairingId; }
    } catch { /* fall through */ }
  }
  selectScoreMatch(matchNo || 1);
}

async function selectScoreMatch(n) {
  const s = state.scoring;
  s.matchNo = n;
  $$('#score-matchpills .mpill').forEach(b => b.classList.toggle('active', Number(b.dataset.n) === n));
  const body = $('#score-body');
  body.innerHTML = `<div class="card center tiny">Loading match…</div>`;

  // Pairings for this match.
  let detail;
  try { detail = await api(`/api/matches/${n}`); }
  catch (e) { body.innerHTML = `<div class="card"><div class="err">${esc(e.message)}</div></div>`; return; }
  if (!detail.rows || !detail.rows.length) {
    body.innerHTML = `<div class="card"><h2>${esc(detail.label)}</h2><div class="sub">Pairings TBD.</div></div>`;
    return;
  }

  // Scoring activation: until the admin opens this match, players see a
  // notice instead of the scoring steppers (the server also refuses saves).
  if (!detail.scoringOpen && state.me.role === 'player') {
    body.innerHTML = `<div class="card"><h2>${esc(detail.label)}</h2><div class="sub">Scoring for this match isn't open yet. It opens when Trice activates it.</div></div>`;
    return;
  }

  // Pick pairing: player's own group if available, else first (admin picks).
  let pairingId = null;
  if (state.me.role === 'player' && s.groups) {
    const g = s.groups.groups.find(x => x.matchNo === n && (!s.pairingId || x.pairingId === s.pairingId))
      || s.groups.groups.find(x => x.matchNo === n);
    if (g) pairingId = g.pairingId;
  }
  if (!pairingId) {
    // Admin (or player without a group in this match): choose a pairing.
    body.innerHTML = `
      <div class="card"><h2>${esc(detail.label)}</h2><div class="sub">Choose a group to score:</div>
      ${detail.rows.map(r => {
        const pid = r.pairingId;
        const label = detail.format === 'scramble'
          ? `${esc(r.color || '')} · ${esc(r.teeTime || '')}`
          : `${esc(r.colorA || '')} vs ${esc(r.colorB || '')} · ${esc(r.teeTime || '')}`;
        return `<button class="btn secondary block" data-pid="${pid}">${label}</button>`;
      }).join('')}</div>`;
    $$('#score-body [data-pid]').forEach(b => b.onclick = () => loadPairingScoring(Number(b.dataset.pid)));
    return;
  }
  loadPairingScoring(pairingId);
}

async function loadPairingScoring(pairingId) {
  const s = state.scoring;
  s.pairingId = pairingId;
  const body = $('#score-body');
  body.innerHTML = `<div class="card center tiny">Loading scorecard…</div>`;
  let d;
  try { d = await api(`/api/pairings/${pairingId}`); }
  catch (e) { body.innerHTML = `<div class="card"><div class="err">${esc(e.message)}</div></div>`; return; }
  s.detail = d;
  s.holeIdx = 0;
  // Start at first unscored hole.
  const holes = (d.holes || []).map(h => h.hole);
  const scoredHoles = new Set();
  Object.values(d.scores || {}).forEach(m => Object.keys(m).forEach(h => scoredHoles.add(Number(h))));
  const firstOpen = holes.find(h => !scoredHoles.has(h));
  if (firstOpen != null) s.holeIdx = holes.indexOf(firstOpen);
  renderScorecard();
}

function scoringPlayers() {
  const d = state.scoring.detail;
  if (!d) return [];
  if (d.format === 'scramble') {
    // Scramble is scored per TEAM (gross only): the row's identity is the
    // team's color name — not the course being played.
    return [{ id: d.evaluation.teamId, name: d.evaluation.color || 'Team', team: d.evaluation.color || null, teamRow: true, members: d.evaluation.players || [] }];
  }
  const ev = d.evaluation;
  return [...(ev.sideA.players || []), ...(ev.sideB.players || [])];
}

function isGroupComplete() {
  const d = state.scoring.detail;
  if (!d || !d.holes) return false;
  const holes = d.holes.map(h => h.hole);
  const players = scoringPlayers();
  for (const p of players) {
    const sm = (d.scores || {})[p.id] || {};
    for (const h of holes) if (sm[h] == null) return false;
  }
  return true;
}

function renderScorecard() {
  const s = state.scoring, d = s.detail;
  const body = $('#score-body');
  if (!d) return;
  const ev = d.evaluation;
  const holes = d.holes || [];
  const cur = holes[s.holeIdx];
  const isScr = d.format === 'scramble';

  // Status line — centered stack: leading team name, margin, through/final — all in team color (gray if tied).
  let statusHtml = '';
  if (!isScr) {
    const leadName = ev.leader === 'A' ? ev.colorA : ev.leader === 'B' ? ev.colorB : null;
    const leadColor = leadName ? teamHex(leadName) : '#8895a2';
    // Middle: "Yellow 1 Up", "Yellow 3&2", or "Tied"
    // Backend locks the result when lead > remaining: ev.closedOut = holes remaining at lock.
    // If closedOut > 0, show "Team X&Y". If 0 or null (won on last hole), show "Team X Up".
    let marginText = 'Tied';
    if (leadName) {
      const status = ev.status && ev.status !== 'A/S' ? ev.status : '';
      const upMatch = status.match(/(\d+)\s*Up/i);
      if (upMatch) {
        const lead = parseInt(upMatch[1], 10);
        if (ev.closedOut != null && ev.closedOut > 0) {
          marginText = `${leadName} ${lead}&${ev.closedOut}`;
        } else {
          marginText = `${leadName} ${status}`;
        }
      } else if (status) {
        marginText = `${leadName} ${status}`;
      } else {
        marginText = leadName;
      }
    }
    // Bottom: "Final" or "Thru X" (not both)
    const throughText = ev.final ? 'Final' : (ev.through ? `Thru ${ev.through}` : 'Not started');
    statusHtml = `
      <div class="score-status">
        <div class="status-margin" style="color:${leadColor}">${esc(marginText)}</div>
        <div class="status-through" style="color:#8895a2">${esc(throughText)}</div>
      </div>`;
  } else {
    // Scramble banner — three-line stack: the team's To Par (gross only,
    // vs par of the holes completed) big in the team's color, then the
    // words "To Par", then thru. Before any hole is scored it reads
    // E / To Par / Thru 0.
    statusHtml = `
      <div class="score-status">
        <div class="status-margin" style="color:${teamHex(ev.color)}">${ev.relPar == null ? 'E' : fmtToPar(ev.relPar)}</div>
        <div class="status-through" style="color:#8895a2">To Par</div>
        <div class="status-through" style="color:#8895a2">${ev.complete ? 'Final' : 'Thru ' + ev.thru}</div>
      </div>`;
  }

  // Hole selector (bounded by match segment — stops at 9 for 9-hole matches).
  // Color each hole by the winning team's color.
  const holeBtns = holes.map((h, i) => {
    const scored = scoringPlayers().some(p => ((s.detail.scores || {})[p.id] || {})[h.hole] != null);
    const isActive = i === s.holeIdx;
    let style = '';
    if (!isScr) {
      const hr = (ev.holes || []).find(x => x.hole === h.hole);
      if (hr) {
        if (hr.winner === 'A' && ev.colorA) style = `background:${teamHex(ev.colorA)};color:#fff;border-color:${teamHex(ev.colorA)};`;
        else if (hr.winner === 'B' && ev.colorB) style = `background:${teamHex(ev.colorB)};color:#fff;border-color:${teamHex(ev.colorB)};`;
        else if (hr.winner === 'H') style = `background:#cbd5e1;color:#475569;border-color:#cbd5e1;`;
      }
    }
    // Active hole gets a ring to stand out, even with winner color
    if (isActive) style += 'box-shadow:0 0 0 2px #fff,0 0 0 4px var(--navy-800);';
    return `<button class="hbtn ${isActive ? 'active' : ''} ${scored ? 'scored' : ''}" data-i="${i}" style="${style}">${h.hole}</button>`;
  }).join('');

  // Player cards for current hole.
  // Per-hole strokes: floor(courseHcp/18) + (1 if stroke index <= courseHcp % 18).
  const strokesOnHole = (hcp, si) => Math.floor(hcp / 18) + (si <= (hcp % 18) ? 1 : 0);
  const sideAIds = new Set(((ev.sideA && ev.sideA.players) || []).map(x => x.id));
  const cards = scoringPlayers().map(p => {
    const curGross = ((d.scores || {})[p.id] || {})[cur.hole];
    const pl = !isScr ? [...ev.sideA.players, ...ev.sideB.players].find(x => x.id === p.id) : null;
    const hcp = pl ? (pl.strokes || 0) : 0;
    const holeStrokes = strokesOnHole(hcp, cur.si);
    const net = curGross != null ? curGross - holeStrokes : null;
    // Team color: prefer player's own team, fall back to side A/B
    const teamColor = p.team || (sideAIds.has(p.id) ? ev.colorA : ev.colorB);
    return `
      <div class="scorer-card${isScr ? ' scr' : ''}" data-pid="${p.id}" data-hs="${holeStrokes}">
        <div class="phead">
          <div class="pinfo">
            ${isScr ? `<span class="avatar-stack scramble-scoring-heads">${(p.members || []).map(m => avatarHtml(m.name, teamColor)).join('')}</span>` : avatarHtml(p.name, teamColor, 'lg')}
            <div class="ptext">
              ${isScr
                ? `<div class="pname"><span class="nametext" style="color:${teamColor}">${esc(p.name)}</span></div>`
                : `<div class="pname"><span class="namewrap"><span class="nametext">${esc(p.name)}</span><span class="hcpbadge">${hcp}</span></span></div>`}
            </div>
          </div>
          <div class="stepper">
            <button data-act="dec">−</button>
            <div class="val" data-val><span class="vtext">${curGross == null ? '–' : curGross}</span>${!isScr && holeStrokes > 0 ? `<span class="stepdots">${'<span class="sdot"></span>'.repeat(holeStrokes)}</span>` : ''}</div>
            <button data-act="inc">+</button>
          </div>
          ${isScr ? '' : `<div class="netbox"><div class="netlabel">NET</div><div class="netval" style="color:${teamHex(teamColor)}">${net == null ? '' : net}</div></div>`}
        </div>
      </div>`;
  }).join('');

  // Hole info line under the big hole number: "Norman · Par 4 · 385 yds · SI 7"
  // (yardage segment only when the course data stores a per-hole yardage).
  const metaBits = [ev.courseName || ev.courseLabel || '', `Par ${cur.par}`];
  if (cur.yds != null) metaBits.push(`${cur.yds} yds`);
  metaBits.push(`SI ${cur.si}`);
  const holeMeta = metaBits.filter(Boolean).join(' · ');

  body.innerHTML = `
    ${statusHtml}
    <div class="holeselector">${holeBtns}</div>
    <div class="curhole">
      <div class="nav">
        <button class="navbtn" id="prevhole" ${s.holeIdx === 0 ? 'disabled' : ''}>‹</button>
        <div><div class="num">${cur.hole}</div><div class="meta">${esc(holeMeta)}</div></div>
        <button class="navbtn" id="nexthole" ${s.holeIdx >= holes.length - 1 ? 'disabled' : ''}>›</button>
      </div>
    </div>
    ${cards}
    <button class="btn primary block" id="savehole">Save Hole</button>
    ${isGroupComplete() && !d.pairing.locked ? `<button class="btn gold block" id="confirmbtn">Confirm Scores</button>` : ''}
    ${d.pairing.locked ? `<div class="card center mt"><span class="lockedtag">✓ Finalized</span></div>` : ''}`;

  // Wire hole nav.
  $$('#score-body .hbtn').forEach(b => b.onclick = () => { s.holeIdx = Number(b.dataset.i); renderScorecard(); });
  $('#prevhole').onclick = () => { if (s.holeIdx > 0) { s.holeIdx--; renderScorecard(); } };
  $('#nexthole').onclick = () => { if (s.holeIdx < holes.length - 1) { s.holeIdx++; renderScorecard(); } };

  // Wire steppers (local pending state until Save).
  if (!s.pending) s.pending = {};
  $$('#score-body .scorer-card').forEach(card => {
    const pid = Number(card.dataset.pid);
    const hs = Number(card.dataset.hs || 0);
    const valEl = $('.val', card);
    const vtextEl = $('.vtext', valEl);
    const netValEl = $('.netval', card);
    let v = ((d.scores || {})[pid] || {})[cur.hole];
    if (s.pending[`${pid}:${cur.hole}`] !== undefined) v = s.pending[`${pid}:${cur.hole}`];
    const paint = () => {
      vtextEl.textContent = v == null ? '–' : v;
      // Net lives in a fixed slot on the right of the card: update the value
      // in place (empty when no gross) so the card never changes height.
      if (netValEl) netValEl.textContent = v == null ? '' : v - hs;
    };
    paint();
    // "−" steps down; stepping down from 1 clears back to "no score" (–).
    $('[data-act="dec"]', card).onclick = () => { v = v == null ? cur.par : (v <= 1 ? null : v - 1); s.pending[`${pid}:${cur.hole}`] = v; paint(); };
    $('[data-act="inc"]', card).onclick = () => { v = v == null ? cur.par : Math.min(20, v + 1); s.pending[`${pid}:${cur.hole}`] = v; paint(); };
  });

  $('#savehole').onclick = saveCurrentHole;
  const cb = $('#confirmbtn');
  if (cb) cb.onclick = showConfirmPopup;
}

async function saveCurrentHole() {
  const s = state.scoring, d = s.detail;
  // Completion is judged BEFORE this save: the Confirm popup auto-opens
  // only when this save is the one that transitions the match from
  // incomplete to complete (see below).
  const wasComplete = isGroupComplete();
  const cur = (d.holes || [])[s.holeIdx];
  const entries = [];
  for (const p of scoringPlayers()) {
    const key = `${p.id}:${cur.hole}`;
    const saved = ((d.scores || {})[p.id] || {})[cur.hole];
    const v = s.pending[key] !== undefined ? s.pending[key] : saved;
    const kind = d.format === 'scramble' ? 'team' : 'player';
    if (v != null) entries.push({ kind, id: p.id, hole_no: cur.hole, gross: v });
    // Cleared in the stepper (pending null) but a score is stored: send an
    // explicit delete so the hole goes back to "no score" on the server.
    else if (saved != null) entries.push({ kind, id: p.id, hole_no: cur.hole, gross: null });
  }
  if (!entries.length) return;
  try {
    const res = await api('/api/scores', { method: 'POST', body: JSON.stringify({ pairing_id: d.pairing.id, entries }) });
    s.pending = {};
    // Merge fresh evaluation + scores.
    const fresh = await api(`/api/pairings/${d.pairing.id}`);
    s.detail = fresh;
    renderScorecard();
    // The save that completes the match (last open hole scored — the
    // 9th for 9-hole matches, the 18th for the scramble) opens the
    // Confirm Scores popup on its own, so finalizing doesn't depend on
    // spotting the gold button. Saves made while editing an already-
    // complete match don't re-trigger it, and it never fires on a
    // finalized pairing. The gold button stays as the re-entry path
    // after a Back-to-edit dismissal.
    if (!wasComplete && !fresh.pairing.locked && isGroupComplete()) showConfirmPopup();
  } catch (e) {
    alert(e.message);
  }
}

/* ---- Confirm scores popup (explicit Trice exception to no-popups) ---- */

function showConfirmPopup() {
  const d = state.scoring.detail;
  const holes = (d.holes || []).map(h => h.hole);
  const players = scoringPlayers();
  const isScr = d.format === 'scramble';
  $('#confirm-summary').innerHTML = `
    <div class="tiny" style="margin-bottom:8px">${esc(d.match.label)} — all ${holes.length} holes scored. Please review GROSS scores:</div>
    <table class="conftable"><thead><tr><th>${isScr ? 'Team' : 'Player'}</th>
      ${holes.map(h => `<th class="num">${h}</th>`).join('')}<th class="num">Tot</th></tr></thead>
    <tbody>${players.map(p => {
      const sm = (d.scores || {})[p.id] || {};
      const tot = holes.reduce((s, h) => s + (sm[h] || 0), 0);
      return `<tr><td>${esc(p.name)}</td>${holes.map(h => `<td class="num">${sm[h] == null ? '–' : sm[h]}</td>`).join('')}<td class="num"><b>${tot}</b></td></tr>`;
    }).join('')}</tbody></table>`;
  $('#confirm-overlay').classList.remove('hidden');
  $('#confirm-back').onclick = () => $('#confirm-overlay').classList.add('hidden');
  $('#confirm-go').onclick = async () => {
    try {
      await api(`/api/pairings/${d.pairing.id}/finalize`, { method: 'POST' });
      $('#confirm-overlay').classList.add('hidden');
      const fresh = await api(`/api/pairings/${d.pairing.id}`);
      state.scoring.detail = fresh;
      state.scoring.pending = {};
      renderScorecard();
    } catch (e) { alert(e.message); }
  };
}

/* ============================== BOARDS ============================== */

async function renderBoards() {
  const el = $('#tab-content');
  const b = state.boards;
  el.innerHTML = `
    <div class="pillrow" id="board-tabs">
      <button class="mpill ${b.view === 'match' ? 'active' : ''}" data-v="match">Match Low Net</button>
      <button class="mpill ${b.view === 'weekend' ? 'active' : ''}" data-v="weekend">Weekend Low Net</button>
      <button class="mpill ${b.view === 'tickets' ? 'active' : ''}" data-v="tickets">Raffle Tickets</button>
      <button class="mpill ${b.view === 'tiebreaker' ? 'active' : ''}" data-v="tiebreaker">Tiebreaker</button>
    </div>
    <div id="board-sub"></div>
    <div id="board-body"><div class="card center tiny">Loading…</div></div>`;
  $$('#board-tabs .mpill').forEach(x => x.onclick = () => { state.boards.view = x.dataset.v; renderBoards(); });
  const sub = $('#board-sub');
  if (b.view === 'match') {
    sub.innerHTML = `<div class="pillrow">${[1, 2, 3, 4, 5, 6, 7].map(n =>
      `<button class="mpill ${b.matchNo === n ? 'active' : ''}" data-n="${n}">M${n}</button>`).join('')}</div>`;
    $$('#board-sub .mpill').forEach(x => x.onclick = () => { state.boards.matchNo = Number(x.dataset.n); renderBoards(); });
    renderMatchBoard();
  } else if (b.view === 'weekend') {
    sub.innerHTML = `<div class="pillrow">${['ALL', 'A', 'B', 'C', 'D'].map(t =>
      `<button class="mpill ${b.tier === t ? 'active' : ''}" data-t="${t}">${t === 'ALL' ? 'All' : 'Tier ' + t}</button>`).join('')}</div>`;
    $$('#board-sub .mpill').forEach(x => x.onclick = () => { state.boards.tier = x.dataset.t; renderBoards(); });
    renderWeekendBoard();
  } else if (b.view === 'tickets') {
    sub.innerHTML = '';
    renderTicketsBoard();
  } else if (b.view === 'tiebreaker') {
    sub.innerHTML = '';
    renderTiebreakerBoard();
  } else {
    renderNineBoard(b.view);
  }
}

async function renderTicketsBoard() {
  const el = $('#board-body');
  let data;
  try { data = await api('/api/boards/tickets'); }
  catch (e) { el.innerHTML = `<div class="card"><div class="err">${esc(e.message)}</div></div>`; return; }
  const rows = data.rows.filter(r => r.thru > 0);
  let html = `<div class="card prizehead"><div class="ph-main"><div class="boardtitle"><h2>Raffle Tickets</h2></div><div class="sub">Net Birdie 1 · Gross Birdie 2 · Net Eagle 3 · Gross Eagle 5 · Net Albatross 6 · Each hole counts once, for its best score.</div></div><span class="prizetitle raffleprizes">$300<br>$200<br>$100</span></div>`;
  if (!rows.length) {
    html += `<div class="card center tiny">No scores yet.</div>`;
  } else {
    html += `<div class="boardhead tk"><span></span><span>Player</span><span class="num">NB</span><span class="num">GB</span><span class="num">NE</span><span class="num">GE</span><span class="num">NA</span><span class="num">Tickets</span></div>`;
    rows.forEach((r, i) => {
      html += `<div class="boardrow"><div class="brow tk"><span class="rank">${i + 1}</span>`
        + `<span class="bname">${avatarHtml(r.name, r.color)}<span class="t">${esc(r.name)}</span></span>`
        + `<span class="num">${r.netBirdies || ''}</span>`
        + `<span class="num">${r.grossBirdies || ''}</span>`
        + `<span class="num">${r.netEagles || ''}</span>`
        + `<span class="num">${r.grossEagles || ''}</span>`
        + `<span class="num">${r.netAlbatrosses || ''}</span>`
        + `<span class="num strong">${r.tickets}</span></div></div>`;
    });
  }
  el.innerHTML = html;
}

async function renderTiebreakerBoard() {
  const el = $('#board-body');
  let data;
  try { data = await api('/api/boards/tiebreaker'); }
  catch (e) { el.innerHTML = `<div class="card"><div class="err">${esc(e.message)}</div></div>`; return; }
  let html = `<div class="card"><div class="boardtitle"><h2>Tiebreaker · Holes Won / Lost</h2></div><div class="boardsubrow"><div class="sub">Standings ties break on holes won minus holes lost, then on most holes won.</div></div></div>`;
  html += `<div class="boardhead"><span></span><span>Team</span><span class="num">Won</span><span class="num">Lost</span><span class="num">+/-</span></div>`;
  data.rows.forEach((r, i) => {
    html += `<div class="boardrow"><div class="brow"><span class="rank">${i + 1}</span>`
      + `<span class="bname"><span class="swatch" style="background:${teamHex(r.color)}"></span><span class="t">${esc(r.color)}</span></span>`
      + `<span class="num">${r.holesWon}</span>`
      + `<span class="num">${r.holesLost}</span>`
      + `<span class="num strong">${r.holesDiff > 0 ? '+' + r.holesDiff : r.holesDiff}</span></div></div>`;
  });
  el.innerHTML = html;
}

async function renderMatchBoard() {
  const el = $('#board-body');
  const n = state.boards.matchNo;
  let data;
  try { data = await api(`/api/boards/match/${n}`); }
  catch (e) { el.innerHTML = `<div class="card"><div class="err">${esc(e.message)}</div></div>`; return; }
  const label = data.format === 'scramble' ? `Match ${n} · Team Low Net — ${esc(data.nineLabel)}`
    : data.format === 'singles' ? `Match ${n} · Low Net — ${esc(data.nineLabel)}`
    : `Match ${n} · Pair Low Net — ${esc(data.nineLabel)}`;
  const who = data.format === 'scramble' ? 'Team' : data.format === 'singles' ? 'Player' : 'Pair';
  // M4/M5 are split-tee matches (each pair plays front or back); Sandbagger's Slug is
  // ranked within each nine — flagged with an asterisk + footnote (Trice).
  const splitNote = n === 4 || n === 5;
  const prizeKey = data.format === 'scramble' ? 'scrambleLowNet' : data.format === 'singles' ? 'singlesLowNet' : 'matchLowNet';
  let html = `<div class="card prizehead"><div class="ph-main"><div class="boardtitle"><h2>${label}${splitNote ? ' *' : ''}</h2></div><div class="sub">Live · Tap a row for hole-by-hole.</div></div>${prizeTitle(prizeKey)}</div>`;
  html += `<div class="boardhead matchboard"><span></span><span>${who}</span><span class="num">Thru</span><span class="num">To Par</span></div>`;
  data.rows.forEach((r, i) => {
    const name = data.format === 'scramble' ? r.color
      : data.format === 'singles' ? r.name
      : r.players.map(p => p.name).join(' & ');
    const color = r.color;
    const faces = `<span class="avatar-stack">${(r.players || [{ name: r.name }]).map(pl => avatarHtml(pl.name, color, 'sm')).join('')}</span>`;
    html += `<details class="boardrow matchboard"><summary><span class="rank">${i + 1}</span>`
      + `<span class="bname">${faces}<span class="t">${esc(name)}</span></span>`
      + `<span class="num">${r.thru || '–'}</span>`
      + `<span class="num ${toParClass(r.toPar)}">${fmtToPar(r.toPar)}</span></summary>`
      + `<div class="body">${matchDetailHtml(data.format, r)}</div></details>`;
  });
  if (splitNote) {
    html += `<div class="boardnote">* Matches 4 &amp; 5 are played on either the front or back nine, depending on your group. Low Net is ranked within each nine — front-nine scores against front-nine scores, back against back.</div>`;
  }
  el.innerHTML = html;
}

/* Hole chips for the expandable board rows: gross big, net small (net omitted for scramble).
   `taken` (optional): parallel bool array — highlighted nets counted for best ball.
   `withTot` (optional): append a scorecard-style TOT cell — the par
   sum in the par slot, total gross big, total net in the bottom slot. The
   totals are the player's full totals over the summed holes (every scored
   hole, exactly the sums the old "Total X gross · Y net" line printed),
   not just taken nets. `totHoles` (optional): sum the TOT over this array
   instead of the displayed holes — the scramble passes all 18 so its one
   TOT is the full-18 total, not a nine subtotal. */
function holeChips(holes, showNet, taken, withTot, totHoles) {
  const cells = holes.map((h, i) => {
    const g = h.gross == null ? '–' : h.gross;
    const isTaken = taken && taken[i];
    const n = showNet ? `<span class="${isTaken ? 'taken' : ''}">${h.net == null ? '–' : h.net}</span>` : '';
    const par = h.par != null ? `<i>Par ${h.par}</i>` : '';
    return `<div class="dchip"><em>${h.hole}</em>${par}<b>${g}</b>${n}</div>`;
  });
  if (withTot) {
    let tg = 0, tn = 0, tp = 0, hasPar = false, hasGross = false, hasNet = false;
    (totHoles || holes).forEach(h => {
      if (h.gross != null) { tg += h.gross; hasGross = true; }
      if (h.net != null) { tn += h.net; hasNet = true; }
      if (h.par != null) { tp += h.par; hasPar = true; }
    });
    const n = showNet ? `<span>${hasNet ? tn : '–'}</span>` : '';
    cells.push(`<div class="dchip tot"><em>TOT</em>${hasPar ? `<i>Par ${tp}</i>` : ''}<b>${hasGross ? tg : '–'}</b>${n}</div>`);
  }
  return `<div class="dchips">${cells.join('')}</div>`;
}

function matchDetailHtml(format, r) {
  if (format === 'scramble') {
    const holes = (r.holes || []).map((g, i) => ({ hole: i + 1, gross: g, par: r.pars ? r.pars[i] : null }));
    // Scorecard layout: the two nines stack in aligned columns and ONE
    // total box spans both rows on the right — the scramble is an 18-hole
    // match, so the only total is the full-18 (par + gross; scramble has
    // no per-hole nets). Thru/toPar still show on the board row itself.
    if (holes.length <= 9) {
      return `<div class="dsub">${esc(r.course || '')}${r.teeTime ? ' · ' + esc(r.teeTime) : ''}</div>`
        + holeChips(holes, false, null, true);
    }
    let tg = 0, tp = 0, hasPar = false, hasGross = false;
    holes.forEach(h => {
      if (h.gross != null) { tg += h.gross; hasGross = true; }
      if (h.par != null) { tp += h.par; hasPar = true; }
    });
    const tot = `<div class="dchip tot tall"><em>TOT</em>${hasPar ? `<i>Par ${tp}</i>` : ''}<b>${hasGross ? tg : '–'}</b></div>`;
    return `<div class="dsub">${esc(r.course || '')}${r.teeTime ? ' · ' + esc(r.teeTime) : ''}</div>`
      + `<div class="dcard18"><div class="nines">`
      + holeChips(holes.slice(0, 9), false, null, false)
      + holeChips(holes.slice(9, 18), false, null, false)
      + `</div>${tot}</div>`;
  }
  if (format === 'singles') {
    const holes = r.detail || [];
    return (r.strokes != null ? `<div class="dsub">${r.strokes} strokes</div>` : '')
      + holeChips(holes, true, null, true);
  }
  // best-ball pairs: one block per player; highlight each hole's taken net
  const bplayers = r.detail || [];
  const bnh = Math.max(0, ...bplayers.map(p => (p.holes || []).length));
  const takenBy = [];
  for (let i = 0; i < bnh; i++) {
    let bi = -1, bn = null;
    bplayers.forEach((pl, pi) => {
      const n = (pl.holes[i] || {}).net;
      if (n != null && (bn == null || n < bn)) { bn = n; bi = pi; }
    });
    takenBy.push(bi);
  }
  let bout = bplayers.map((pl, pi) => {
    const flags = (pl.holes || []).map((_, i) => takenBy[i] === pi);
    return `<div class="dplayer">${avatarHtml(pl.name, r.color, 'sm')} <span class="namewrap"><span class="nametext">${esc(pl.name)}</span>${pl.strokes != null ? `<span class="hcpbadge">${pl.strokes}</span>` : ''}</span></div>`
      + holeChips(pl.holes || [], true, flags, true);
  }).join('');
  bout += `<div class="dsub">Highlighted nets are the ones counted.</div>`;
  return bout;
}

async function renderWeekendBoard() {
  const el = $('#board-body');
  const tier = state.boards.tier === 'ALL' ? '' : `?tier=${state.boards.tier}`;
  let data;
  try { data = await api(`/api/boards/weekend${tier}`); }
  catch (e) { el.innerHTML = `<div class="card"><div class="err">${esc(e.message)}</div></div>`; return; }
  let html = `<div class="card prizehead"><div class="ph-main"><div class="boardtitle"><h2>Weekend Low Net ${state.boards.tier === 'ALL' ? '' : '· Tier ' + esc(state.boards.tier)}</h2></div><div class="sub">Tap a player for per-course scoring.</div></div>${prizeTitle(state.boards.tier === 'ALL' ? 'weekendLowNet' : 'tierLowNet')}</div>`;
  html += `<div class="boardhead"><span></span><span>Player</span><span class="num">Thru</span><span class="num">Net</span><span class="num">To Par</span></div>`;
  data.rows.forEach((r, i) => {
    html += `<details class="boardrow" data-pid="${r.playerId}"${state.boards.weekendPlayer === r.playerId ? ' open' : ''}><summary><span class="rank">${i + 1}</span>`
      + `<span class="bname">${avatarHtml(r.name, r.color)}<span class="t">${esc(r.name)} <span class="pill">${esc(r.tier || '')}</span></span></span>`
      + `<span class="num">${r.thru || '–'}</span>`
      + `<span class="num">${r.netTotal == null ? '–' : r.netTotal}</span>`
      + `<span class="num ${toParClass(r.toPar)}">${fmtToPar(r.toPar)}</span></summary>`
      + `<div class="body">${weekendDetailHtml(r)}</div></details>`;
  });
  el.innerHTML = html;
  // Accordion state survives live re-renders (same pattern as the
  // Leaderboard standings): remember which player row is open, and make
  // the per-course scorecards within one player's expansion exclusive.
  $$('#board-body details.boardrow').forEach(d => {
    d.addEventListener('toggle', () => {
      const pid = Number(d.dataset.pid);
      if (d.open) state.boards.weekendPlayer = pid;
      else if (state.boards.weekendPlayer === pid) state.boards.weekendPlayer = null;
    });
  });
  $$('#board-body details.wcrow').forEach(d => {
    d.addEventListener('toggle', () => {
      if (d.open) {
        state.boards.weekendCourse = d.dataset.key;
        const scope = d.closest('details.boardrow') || d.parentElement;
        scope.querySelectorAll('details.wcrow').forEach(o => { if (o !== d && o.open) o.open = false; });
      } else if (state.boards.weekendCourse === d.dataset.key) {
        state.boards.weekendCourse = null;
      }
    });
  });
}

function weekendDetailHtml(r) {
  const courses = r.courses || [];
  if (!courses.length) return `<div class="dsub">No scores yet</div>`;
  // Each course row expands inline (no popup) into that player's full
  // 18-hole scorecard on the course — two blocks of 9 in the same hole-cell
  // style as the match boards, with an Out / In totals line per nine.
  const nineLine = (arr, label) => {
    const played = arr.filter(h => h.gross != null);
    if (!played.length) return '';
    const g = played.reduce((s, h) => s + h.gross, 0);
    const n = played.reduce((s, h) => s + (h.net || 0), 0);
    return `<div class="dtotal">${label} · Gross ${g} · Net ${n}</div>`;
  };
  let out = `<div class="wchead"><span>Course</span><span class="num">Gross</span><span class="num">Net</span><span class="num">To Par</span></div>`;
  out += courses.map(c => {
    const key = `${r.playerId}|${c.course}`;
    const holes = c.holes || [];
    const front = holes.slice(0, 9), back = holes.slice(9, 18);
    return `<details class="wcrow" data-key="${esc(key)}"${state.boards.weekendCourse === key ? ' open' : ''}>`
      + `<summary><span class="wcname">${esc(c.course)}</span><span class="num">${c.gross}</span><span class="num">${c.net}</span><span class="num ${toParClass(c.toPar)}">${fmtToPar(c.toPar)}</span></summary>`
      + `<div class="wcbody">${holeChips(front, true)}${nineLine(front, 'Out')}${holeChips(back, true)}${nineLine(back, 'In')}</div></details>`;
  }).join('');
  return out;
}

async function renderNineBoard(nine) {
  const el = $('#board-body');
  let data;
  try { data = await api(`/api/boards/nine/${nine}`); }
  catch (e) { el.innerHTML = `<div class="card"><div class="err">${esc(e.message)}</div></div>`; return; }
  const mlist = (data.matches || []).map(m => 'M' + m).join(' + ');
  let html = `<div class="card"><h2>${esc(data.label)}</h2><div class="sub">Individual · ${esc(mlist)} · Scramble excluded.</div></div>`;
  html += `<table class="rows"><thead><tr><th></th><th>Player</th><th class="num">Thru</th><th class="num">Net</th></tr></thead><tbody>`;
  data.rows.forEach((r, i) => {
    html += `<tr><td class="rank">${i + 1}</td>
      <td>${avatarHtml(r.name, r.color, 'sm')} ${esc(r.name)} <span class="pill">${esc(r.tier || '')}</span></td>
      <td class="num">${r.thru || '–'}</td>
      <td class="num">${r.netTotal == null ? '–' : r.netTotal}</td></tr>`;
  });
  html += `</tbody></table>`;
  el.innerHTML = html;
}

/* ============================== SCHEDULE ============================== */

async function renderSchedule() {
  const el = $('#tab-content');
  el.innerHTML = `<div class="card center tiny">Loading schedule…</div>`;
  let matches;
  try { matches = await api('/api/schedule'); }
  catch (e) { el.innerHTML = `<div class="card"><div class="err">${esc(e.message)}</div></div>`; return; }

  const isPlayer = state.me.role === 'player';
  const matchDay = (n) => n <= 3 ? 'Friday' : 'Saturday';
  const byNo = {};
  matches.forEach(m => { byNo[m.matchNo] = m; });

  // Simple card: Match #, tee time (or "Following … 9"), course with its
  // Front/Back where applicable, and the players in the matchup. One
  // consistent font for every line under the match title.
  const segNine = (seg) => seg === 'front' ? 'Front' : seg === 'back' ? 'Back' : null;
  const simpleCard = (n) => {
    const m = byNo[n];
    if (!m) return `<div class="paircard"><div style="font-weight:800">Match ${n}</div><div class="tiny">TBD</div></div>`;
    // Representative pairing: the player's own, else the first.
    const p = isPlayer ? (m.pairings || []).find(x => x.own) : (m.pairings || [])[0];
    let base = 'TBD';
    let nine = segNine(m.segment);
    if (p) {
      base = p.courseLabel || 'TBD';
      if (p.courseNine) nine = p.courseNine;
    } else if (n >= 6) {
      base = 'Dye'; // singles are on Dye; pairings get seeded Saturday PM
    }
    const course = base === 'TBD' ? 'TBD' : (nine ? `${base} ${nine}` : base);
    // Players in the matchup: two clean columns, one player per row,
    // headshot + full name, VS in the middle. Scramble: all four heads
    // in a 2x2 grid under the team color.
    const playerRow = (x, color, align) => `<div class="sched-player ${align || ''}">${avatarHtml(x.name, color)}<b>${esc(x.name)}</b></div>`;
    let players = '';
    if (p) {
      if (m.format === 'scramble') {
        players = `<div class="sched-scramble">
          <div class="sched-team" style="color:${teamHex(p.team && p.team.color)}">${esc((p.team && p.team.color) || '')}</div>
          <div class="sched-grid">${(p.players || []).map(x => playerRow(x, p.team && p.team.color)).join('')}</div>
        </div>`;
      } else if (p.sideA && p.sideB) {
        players = `<div class="sched-vs">
          <div class="sched-side">${(p.sideA.players || []).map(x => playerRow(x, p.sideA.color)).join('')}</div>
          <div class="vsbadge">VS</div>
          <div class="sched-side right">${(p.sideB.players || []).map(x => playerRow(x, p.sideB.color, 'right')).join('')}</div>
        </div>`;
      }
    }
    // Singles (M6/M7) before pairings are seeded: show the player's own
    // name vs TBD so the card reads as a singles match awaiting an opponent.
    if (!players && n >= 6 && isPlayer) {
      const myName = state.me && state.me.player ? state.me.player.name : null;
      if (myName) {
        let myColor = null;
        for (const mm of matches) {
          const op = (mm.pairings || []).find(x => x.own);
          if (!op) continue;
          if (mm.format === 'scramble') myColor = op.team && op.team.color;
          else if (op.sideA && op.sideB) myColor = (op.sideA.players || []).some(x => x.own) ? op.sideA.color : op.sideB.color;
          if (myColor) break;
        }
        players = `<div class="sched-vs"><div class="sched-side">${playerRow({ name: myName }, myColor)}</div><div class="vsbadge">VS</div><div class="sched-side right"><div class="sched-player right"><b>TBD</b></div></div></div>`;
      }
    }
    // Info line: time (or "Following … 9") and the course on one line —
    // stacking made the cards too tall. Course is italic.
    let lineTop;
    if ([2, 5].includes(n)) {
      // The back-nine match follows the front 9 (and vice versa for
      // groups that started on the back) — name the nine just played.
      lineTop = `Following ${nine === 'Back' ? 'Front' : 'Back'} 9`;
    } else if (n === 7) {
      lineTop = 'Following Front 9';
    } else {
      lineTop = esc(p && p.teeTime ? p.teeTime : 'TBD');
    }
    const line = `${lineTop} · <span style="font-style:italic">${esc(course)}</span>`;
    return `<div class="paircard" style="padding:14px 16px;text-align:center${n === 1 ? ';margin-bottom:6px' : ''}">
      <div style="font-weight:800;font-size:1.1em;text-decoration:underline">Match ${n}</div>
      <div style="margin-top:4px">${line}</div>
      ${players}
    </div>`;
  };

  let html = '';
  // Personalized header: "Trice's Tee Times" for players, "Tee Times" for others
  const playerName = state.me && state.me.player ? state.me.player.name : null;
  const firstName = playerName ? playerName.split(' ')[0] : null;
  const headerTitle = firstName ? `${firstName}'s Tee Times` : 'Tee Times';
  html += `<div style="font-size:1.5em;font-weight:800;margin-bottom:2px;text-align:center">${esc(headerTitle)}</div>`;
  ['Friday', 'Saturday'].forEach(day => {
    const nums = [1, 2, 3, 4, 5, 6, 7].filter(n => matchDay(n) === day);
    html += `<div class="section-title" style="font-size:1.3em;font-weight:800;margin-top:${day === 'Friday' ? '7px' : '16px'};text-align:center">${day}</div>`;
    nums.forEach(n => { html += simpleCard(n); });
  });
  el.innerHTML = html || `<div class="card center tiny">No schedule yet.</div>`;
}

function schedPairCard(m, p, highlight) {
  const inner = m.format === 'scramble'
    ? `<div class="tlabel" style="color:${teamHex(p.team.color)}">${esc(p.team.color)}</div>
       <div class="tiny">${(p.players || []).map(x => esc(x.name)).join(', ')}</div>`
    : `<div class="vs">
        <div class="side"><div class="tlabel">${esc(p.sideA.color)}</div>${(p.sideA.players || []).map(x => `<div class="pname">${esc(x.name)}</div>`).join('')}</div>
        <div class="vsbadge">VS</div>
        <div class="side right"><div class="tlabel">${esc(p.sideB.color)}</div>${(p.sideB.players || []).map(x => `<div class="pname">${esc(x.name)}</div>`).join('')}</div>
      </div>`;
  return `<div class="paircard" ${highlight ? 'style="border:2px solid var(--gold)"' : ''}>
    <div class="phead"><span>${esc(p.teeTime || 'TBD')}</span><span>${esc(p.courseLabel || '')}</span></div>
    ${inner}</div>`;
}

/* ============================== ADMIN ============================== */

async function renderAdmin() {
  const el = $('#tab-content');
  if (!state.me.canAdmin) {
    el.innerHTML = `
      <div class="card"><h2>Admin Login</h2>
        <div class="sub">Tournament directors only.</div>
        <label class="f">Username</label><input id="ad-u" autocomplete="username">
        <label class="f">Password</label><input id="ad-p" type="password" autocomplete="current-password">
        <div class="err hidden" id="ad-e"></div>
        <button class="btn primary block" id="ad-go">Log In</button>
      </div>`;
    $('#ad-go').onclick = async () => {
      try {
        await api('/api/admin/login', { method: 'POST', body: JSON.stringify({ username: $('#ad-u').value.trim(), password: $('#ad-p').value }) });
        state.me = await api('/api/me');
        showMain(); switchTab('admin');
      } catch (e) { const x = $('#ad-e'); x.textContent = e.message; x.classList.remove('hidden'); }
    };
    return;
  }
  const a = state.admin;
  const tabs = [['players', 'Players'], ['teams', 'Teams'], ['courses', 'Courses'], ['strokes', 'Strokes'], ['matches', 'Matches'], ['prizes', 'Prizes'], ['calcutta', 'Calcutta'], ['export', 'Score Export'], ['setup', 'Setup']];
  el.innerHTML = `
    <div class="admin-nav">${tabs.map(([k, l]) => `<button class="admintab ${a.section === k ? 'active' : ''}" data-s="${k}">${l}</button>`).join('')}</div>
    <div id="admin-body"><div class="card center tiny">Loading…</div></div>`;
  $$('#tab-content .admintab').forEach(b => b.onclick = () => { state.admin.section = b.dataset.s; renderAdmin(); });
  ({ players: adminPlayers, teams: adminTeams, courses: adminCourses, strokes: adminStrokes, matches: adminMatches, prizes: adminPrizes, calcutta: adminCalcutta, export: adminExport, setup: adminSetup })[a.section]();
}

async function adminCalcutta() {
  const el = $('#admin-body');
  let board, players, totals;
  try {
    [board, players, totals] = await Promise.all([
      api('/api/calcutta'), api('/api/admin/players'), api('/api/admin/calcutta/bid-totals'),
    ]);
  } catch (e) { el.innerHTML = `<div class="card"><div class="err">${esc(e.message)}</div></div>`; return; }
  const allBids = board.teams.flatMap(t => (t.bids || []).map(b => ({ ...b, color: t.color })));
  const totalsRows = totals.rows || [];
  el.innerHTML = `
    <div class="card">
      <h2>Calcutta settings</h2>
      <button class="btn ${board.open ? 'secondary' : 'primary'} block" id="cs-toggle" style="margin-top:0">${board.open ? 'Close betting' : 'Reopen betting'}</button>
      <div class="sub" style="margin-top:10px">Your Venmo username — players get a pay button with it after betting.</div>
      <div class="cform crow" style="align-items:flex-end">
        <label style="flex:1">@<input id="cs-venmo" type="text" placeholder="your-venmo-name" value="${esc(board.venmo_username || '')}" autocapitalize="none"></label>
        <button class="btn secondary" id="cs-save" style="margin:6px 0">Save</button>
      </div>
      <div class="err hidden" id="cs-err"></div>
      <div class="okmsg hidden" id="cs-ok"></div>
    </div>
    <div class="card">
      <h2>Enter a bid</h2>
      <div class="sub">Every bid counts as paid as soon as it's entered.</div>
      <div class="cform">
        <label>Bidder<select id="cb-player">${players.map(p => `<option value="${p.id}">${esc(p.name)}${p.team_color ? ` (${esc(p.team_color)})` : ''}</option>`).join('')}</select></label>
        <label>Team<select id="cb-team">${board.teams.map(t => `<option value="${t.id}">${esc(t.color)} — ${cMoney(t.total_cents)} in</option>`).join('')}</select></label>
        <label>Amount $<input id="cb-amount" type="number" min="1" step="1" placeholder="100"></label>
        <button class="btn primary block" id="cb-add">Add bid</button>
        <div class="err hidden" id="cb-err"></div>
      </div>
    </div>
    <div class="card">
      <h2>All bids</h2>
      <div class="sub">Edit an amount or remove a bid.</div>
      ${allBids.length === 0 ? `<div class="sub">No bids yet.</div>` : allBids.map(b => `
        <div class="cbid">
          <div class="cbid-main">
            <b>${esc(b.name)}</b>
            <span class="tiny">${esc(b.color)} · ${b.pct}% of team</span>
          </div>
          <input class="camt" type="number" min="1" step="1" value="${b.amount_cents / 100}" data-bid="${b.id}" aria-label="Bid amount">
          <button class="cdel" data-bid="${b.id}" title="Delete bid">✕</button>
        </div>`).join('')}
    </div>
    <div class="card">
      <h2>Bid Totals</h2>
      <div class="sub">What each person owes on Venmo, across every team they backed.</div>
      ${totalsRows.length === 0 ? `<div class="sub">No bids yet.</div>` : totalsRows.map(r => `
        <div class="cbid">
          <div class="cbid-main"><b>${esc(r.name)}</b><span class="tiny">${r.bids} bid${r.bids === 1 ? '' : 's'}</span></div>
          <div class="cbid-amt">${cMoney(r.total_cents)}</div>
        </div>`).join('') + `
        <div class="cbid" style="border-top:2px solid #d7dee9">
          <div class="cbid-main"><b>Pool Total</b></div>
          <div class="cbid-amt">${cMoney(totals.pool_cents)}</div>
        </div>`}
      ${totalsRows.length ? `<button class="btn secondary block" id="totals-csv" style="margin-top:12px">Export CSV</button>` : ''}
    </div>
    <div class="card">
      <h2>Payout split</h2>
      <div class="sub">% of the pool to the 1st / 2nd / 3rd place teams. Must add up to 100%.</div>
      <div class="crow">
        <label>1st<input id="cp-1" type="number" min="0" max="100" value="${board.payouts[1]}"></label>
        <label>2nd<input id="cp-2" type="number" min="0" max="100" value="${board.payouts[2]}"></label>
        <label>3rd<input id="cp-3" type="number" min="0" max="100" value="${board.payouts[3]}"></label>
      </div>
      <button class="btn secondary block" id="cp-save">Save payout split</button>
      <div class="err hidden" id="cp-err"></div>
      <div class="okmsg hidden" id="cp-ok"></div>
    </div>
    <div class="card" style="border-color:#ca4747">
      <h2 style="color:#ca4747">Danger Zone</h2>
      <div class="sub">Wipe all Calcutta bids and start the auction over. Cannot be undone.</div>
      <button class="btn block" id="cb-clear" style="background:#ca4747;color:#fff">Clear All Bids</button>
    </div>`;

  $('#cs-toggle').onclick = async () => {
    const err = $('#cs-err'); err.classList.add('hidden');
    try {
      await api('/api/admin/calcutta/settings', { method: 'PUT', body: JSON.stringify({ open: !board.open }) });
      adminCalcutta();
    } catch (e) { err.textContent = e.message; err.classList.remove('hidden'); }
  };
  $('#cs-save').onclick = async () => {
    const err = $('#cs-err'), ok = $('#cs-ok');
    err.classList.add('hidden'); ok.classList.add('hidden');
    try {
      await api('/api/admin/calcutta/settings', { method: 'PUT', body: JSON.stringify({
        venmo_username: $('#cs-venmo').value,
      }) });
      ok.textContent = 'Venmo username saved ✓'; ok.classList.remove('hidden');
      adminCalcutta();
    } catch (e) { err.textContent = e.message; err.classList.remove('hidden'); }
  };
  el.querySelectorAll('.camt').forEach(inp => {
    inp.onchange = async () => {
      try {
        await api(`/api/admin/calcutta/bids/${inp.dataset.bid}`, { method: 'PATCH', body: JSON.stringify({ amount: Number(inp.value) }) });
        adminCalcutta();
      } catch (e) { inp.classList.add('cerr'); setTimeout(() => inp.classList.remove('cerr'), 1500); }
    };
  });
  el.querySelectorAll('.cdel').forEach(btn => {
    btn.onclick = async () => {
      if (!btn.dataset.armed) {
        btn.dataset.armed = '1'; btn.textContent = 'Sure?';
        setTimeout(() => { delete btn.dataset.armed; btn.textContent = '✕'; }, 4000);
        return;
      }
      await api(`/api/admin/calcutta/bids/${btn.dataset.bid}`, { method: 'DELETE' });
      adminCalcutta();
    };
  });
  $('#cb-add').onclick = async () => {
    const err = $('#cb-err'); err.classList.add('hidden');
    try {
      await api('/api/admin/calcutta/bids', { method: 'POST', body: JSON.stringify({
        player_id: Number($('#cb-player').value),
        team_id: Number($('#cb-team').value),
        amount: Number($('#cb-amount').value),
      }) });
      calcuttaTeamId = Number($('#cb-team').value);
      adminCalcutta();
    } catch (e) { err.textContent = e.message; err.classList.remove('hidden'); }
  };
  $('#cp-save').onclick = async () => {
    const err = $('#cp-err'), ok = $('#cp-ok');
    err.classList.add('hidden'); ok.classList.add('hidden');
    try {
      await api('/api/admin/calcutta/payouts', { method: 'PUT', body: JSON.stringify({
        1: Number($('#cp-1').value), 2: Number($('#cp-2').value), 3: Number($('#cp-3').value),
      }) });
      ok.textContent = 'Payout split saved ✓'; ok.classList.remove('hidden');
      adminCalcutta();
    } catch (e) { err.textContent = e.message; err.classList.remove('hidden'); }
  };
  const csvBtn = $('#totals-csv');
  if (csvBtn) csvBtn.onclick = () => {
    const lines = ['Name,Total Owed,Bids'];
    totalsRows.forEach(r => lines.push(`"${String(r.name).replace(/"/g, '""')}",${(r.total_cents / 100).toFixed(2)},${r.bids}`));
    lines.push(`Pool Total,${(totals.pool_cents / 100).toFixed(2)},`);
    const blob = new Blob([lines.join('\n')], { type: 'text/csv' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'fellas-calcutta-bid-totals.csv';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  };
  let armed = false;
  $('#cb-clear').onclick = async () => {
    const btn = $('#cb-clear');
    if (!armed) {
      armed = true;
      btn.textContent = 'Are you sure? Tap again to wipe all bids';
      setTimeout(() => { armed = false; btn.textContent = 'Clear All Bids'; }, 10000);
      return;
    }
    armed = false;
    btn.textContent = 'Clearing…'; btn.disabled = true;
    try { await api('/api/admin/calcutta/bids', { method: 'DELETE' }); adminCalcutta(); }
    catch (e) { btn.textContent = 'Clear All Bids'; btn.disabled = false; }
  };
}

async function adminPlayers() {
  const el = $('#admin-body');
  let players;
  try { players = await api('/api/admin/players'); }
  catch (e) { el.innerHTML = `<div class="card"><div class="err">${esc(e.message)}</div></div>`; return; }
  el.innerHTML = `<div class="card"><h2>Players & Claim PINs</h2>
    <div class="sub">Text each player their PIN. Tap regenerate to issue a new one.</div>
    ${players.map(p => `
      <details class="adminrow"><summary>${avatarHtml(p.name, p.team_color, 'sm')} ${esc(p.name)} <span class="tiny">· ${esc(p.team_color || '')} · Tier ${esc(p.tier || '–')} · idx ${p.ghin_index}</span></summary>
      <div class="body">
        <div class="kv"><span>Claim PIN</span><span class="pin">${esc(p.claim_pin || '—')}</span></div>
        <div class="rowflex mt">
          <button class="btn secondary" data-regen="${p.id}">Regenerate PIN</button>
        </div>
        <div class="okmsg hidden" data-ok="${p.id}"></div>
      </div></details>`).join('')}</div>`;
  $$('#admin-body [data-regen]').forEach(b => b.onclick = async () => {
    const id = b.dataset.regen;
    try {
      const r = await api(`/api/admin/players/${id}/regenerate-pin`, { method: 'POST' });
      const ok = $(`[data-ok="${id}"]`);
      ok.textContent = `New PIN: ${r.pin}`; ok.classList.remove('hidden');
      setTimeout(adminPlayers, 1500);
    } catch (e) { alert(e.message); }
  });
}

async function adminTeams() {
  const el = $('#admin-body');
  let teams;
  try { teams = await api('/api/admin/teams'); }
  catch (e) { el.innerHTML = `<div class="card"><div class="err">${esc(e.message)}</div></div>`; return; }
  el.innerHTML = `<div class="card"><h2>Teams</h2>
    ${teams.map(t => `<div class="kv"><span><span class="swatch" style="background:${teamHex(t.color)}"></span> ${esc(t.color)}</span><span class="tiny">${t.player_count || ''} players</span></div>`).join('')}
  </div>`;
}

async function adminCourses() {
  const el = $('#admin-body');
  let courses;
  try { courses = await api('/api/admin/courses'); }
  catch (e) { el.innerHTML = `<div class="card"><div class="err">${esc(e.message)}</div></div>`; return; }
  el.innerHTML = `<div class="card"><h2>Courses</h2><div class="sub">Ratings, slopes, and pars are editable placeholders — verify against real scorecards.</div>
    ${courses.map(c => `
      <details class="adminrow"><summary>${esc(c.name)} <span class="tiny">· Black ${c.black_rating}/${c.black_slope}/par ${c.black_par}</span></summary>
      <div class="body">
        <div class="rowflex">
          <div><label class="f">Rating</label><input data-c="${c.id}" data-f="black_rating" type="number" step="0.1" value="${c.black_rating}"></div>
          <div><label class="f">Slope</label><input data-c="${c.id}" data-f="black_slope" type="number" value="${c.black_slope}"></div>
          <div><label class="f">Par</label><input data-c="${c.id}" data-f="black_par" type="number" value="${c.black_par}"></div>
        </div>
        <button class="btn secondary mt" data-save="${c.id}">Save</button>
      </div></details>`).join('')}</div>`;
  $$('#admin-body [data-save]').forEach(b => b.onclick = async () => {
    const id = b.dataset.save;
    const body = {};
    $$(`#admin-body [data-c="${id}"]`).forEach(i => body[i.dataset.f] = Number(i.value));
    try { await api(`/api/admin/courses/${id}`, { method: 'PUT', body: JSON.stringify(body) }); b.textContent = 'Saved ✓'; setTimeout(() => b.textContent = 'Save', 1200); }
    catch (e) { alert(e.message); }
  });
}

async function adminMatches() {
  const el = $('#admin-body');
  let matches;
  try { matches = await api('/api/admin/matches'); }
  catch (e) { el.innerHTML = `<div class="card"><div class="err">${esc(e.message)}</div></div>`; return; }
  el.innerHTML = `<div class="card"><h2>Matches</h2>
    <div class="sub">Scoring starts locked for every match — players can't enter scores until you open a match here. You can always enter scores yourself.</div>
    <div class="rowflex mt">
      <button class="btn secondary" id="score-open-all">Open All Scoring</button>
      <button class="btn secondary" id="score-lock-all">Lock All Scoring</button>
    </div>
    ${matches.map(m => `
      <details class="adminrow"><summary>Match ${m.match_no} · ${esc(m.label)}</summary>
      <div class="body">
        <div class="tiny">Format: ${esc(m.format)} · Segment: ${esc(m.segment)} · Day: ${esc(m.day)}</div>
        <div class="rowflex mt">
          <span class="tiny">Scoring: <b>${m.scoring_open ? 'Open' : 'Locked'}</b></span>
          <button class="btn ${m.scoring_open ? 'secondary' : 'primary'}" data-scoring="${m.match_no}" data-open="${m.scoring_open ? 0 : 1}">${m.scoring_open ? 'Lock Scoring' : 'Open Scoring'}</button>
        </div>
        <div class="rowflex mt">
          ${m.match_no === 6 ? `<button class="btn secondary" data-gen-both="1">Generate Singles (M6 & M7)</button>` : ''}
        </div>
      </div></details>`).join('')}</div>
    <div class="err hidden" id="score-err"></div>`;
  const setScoring = async (matchNo, open) => {
    await api(`/api/admin/matches/${matchNo}/scoring`, { method: 'POST', body: JSON.stringify({ open }) });
  };
  $$('#admin-body [data-scoring]').forEach(b => b.onclick = async () => {
    try { await setScoring(Number(b.dataset.scoring), b.dataset.open === '1'); adminMatches(); }
    catch (e) { alert(e.message); }
  });
  const bulkScoring = async (open) => {
    try { for (const m of matches) await setScoring(m.match_no, open); adminMatches(); }
    catch (e) { alert(e.message); }
  };
  $('#score-open-all').onclick = () => bulkScoring(true);
  $('#score-lock-all').onclick = () => bulkScoring(false);
  $$('#admin-body [data-gen-both]').forEach(b => b.onclick = async () => {
    try {
      await api(`/api/admin/matches/6/generate-singles`, { method: 'POST' });
      await api(`/api/admin/matches/7/generate-singles`, { method: 'POST' });
      alert('Singles generated for M6 & M7'); adminMatches();
    } catch (e) { alert(e.message); }
  });
}

async function adminPrizes() {
  const el = $('#admin-body');
  let t;
  try { t = await api('/api/tournament'); }
  catch (e) { el.innerHTML = `<div class="card"><div class="err">${esc(e.message)}</div></div>`; return; }
  const p = t.prizes || {};
  const fields = [['first', '1st Place'], ['second', '2nd Place'], ['weekendLowNet', "Weekend Low Net"], ['matchLowNet', 'Match Low Net (each)'], ['scrambleLowNet', 'Scramble Low Net'], ['singlesLowNet', 'Singles Low Net (each)'], ['tierLowNet', 'Tier Low Net (each)'], ['raffle1', 'Raffle Winner #1'], ['raffle2', 'Raffle Winner #2'], ['raffle3', 'Raffle Winner #3']];
  el.innerHTML = `<div class="card"><h2>Prize Settings</h2><div class="sub">Updates the scoreboard legend and boards immediately.</div>
    ${fields.map(([k, l]) => `<label class="f">${l} ($)</label><input data-pk="${k}" type="number" value="${p[k] == null ? '' : p[k]}">`).join('')}
    <label class="f">MVP Award</label><input data-pk="mvpPutter" value="${esc(p.mvpPutter || '')}">
    <button class="btn primary block" id="psave">Save Prizes</button>
    <div class="okmsg hidden" id="pok"></div></div>`;
  $('#psave').onclick = async () => {
    const body = {};
    $$('#admin-body [data-pk]').forEach(i => body[i.dataset.pk] = i.value === '' ? null : (isNaN(Number(i.value)) ? i.value : Number(i.value)));
    try {
      await api(`/api/admin/tournaments/${t.id}/prizes`, { method: 'PUT', body: JSON.stringify(body) });
      state.tournament = await api('/api/tournament');
      const ok = $('#pok'); ok.textContent = 'Saved ✓'; ok.classList.remove('hidden');
    } catch (e) { alert(e.message); }
  };
}

async function adminStrokes() {
  const el = $('#admin-body');
  el.innerHTML = `<div class="card"><h2>Strokes Per Course</h2>
    <div class="sub">Course handicap for every player on each course — the strokes they get.</div>
    <div id="strdata" class="mt"><div class="tiny center">Loading…</div></div></div>`;
  let data;
  try { data = await api('/api/admin/strokes'); }
  catch (e) { $('#strdata').innerHTML = `<div class="err">${esc(e.message)}</div>`; return; }
  const courses = data.courses || [];
  $('#strdata').innerHTML = `<table class="rows mini"><thead><tr><th>Player</th>${courses.map(c => `<th class="num">${esc(c.name)}</th>`).join('')}</tr></thead><tbody>`
    + data.players.map(p => `<tr><td><span class="swatch" style="background:${teamHex(p.team_color)}"></span> ${esc(p.name)} <span class="tiny">idx ${p.ghin_index}</span></td>${p.strokes.map(s => `<td class="num">${s == null ? '–' : s}</td>`).join('')}</tr>`).join('')
    + `</tbody></table>`;
}

async function adminExport() {
  const el = $('#admin-body');
  el.innerHTML = `<div class="card"><h2>Score Export</h2>
    <div class="sub">Every player's individual gross and net scores, broken down by course.</div>
    <div class="rowflex">
      <button class="btn secondary" id="copyall">Copy All</button>
      <a class="btn primary" href="/api/admin/scores/export.csv" style="text-align:center;text-decoration:none">Download CSV</a>
    </div>
    <div class="okmsg hidden" id="xok"></div>
    <div id="xdata" class="mt"><div class="tiny center">Loading…</div></div></div>`;
  $('#copyall').onclick = async () => {
    try {
      const data = await api('/api/admin/scores/export');
      const txt = JSON.stringify(data, null, 1);
      await navigator.clipboard.writeText(txt);
      const ok = $('#xok'); ok.textContent = 'All course scores copied ✓'; ok.classList.remove('hidden');
    } catch (e) { alert(e.message); }
  };
  try {
    const data = await api('/api/admin/scores/export');
    $('#xdata').innerHTML = data.players.map(p => `
      <details class="adminrow"><summary>${esc(p.name)} <span class="tiny">· ${esc(p.team || '')}</span></summary>
      <div class="body">${Object.entries(p.courses).map(([cn, c]) => `
        <div class="kv"><span>${esc(cn)} <span class="tiny">· thru ${c.thru}</span></span>
        <span>Gross ${c.grossTotal} · Net ${c.netTotal}</span></div>`).join('') || '<div class="tiny">No scores yet.</div>'}</div>
      </details>`).join('');
  } catch (e) { $('#xdata').innerHTML = `<div class="err">${esc(e.message)}</div>`; }
}

async function adminSetup() {
  const el = $('#admin-body');
  let t;
  try { t = await api('/api/tournament'); }
  catch (e) { el.innerHTML = `<div class="card"><div class="err">${esc(e.message)}</div></div>`; return; }
  el.innerHTML = `<div class="card"><h2>Tournament Setup</h2>
    <div class="kv"><span>Name</span><b>${esc(t.name)} ${t.year}</b></div>
    <div class="kv"><span>Status</span><b>${esc(t.status)}</b></div>
    <label class="f mt">Spectator Code</label>
    <div class="rowflex"><input id="scode" value="${esc(t.spectator_code || '')}"><button class="btn secondary" id="scodesave" style="flex:0 0 auto">Save</button></div>
    <div class="section-title">Change Admin Password</div>
    <label class="f">Current</label><input id="cpw0" type="password">
    <label class="f">New</label><input id="cpw1" type="password">
    <button class="btn secondary block" id="cpwgo">Change Password</button>
    <div class="okmsg hidden" id="sok"></div></div>`;
  $('#scodesave').onclick = async () => {
    try {
      await api(`/api/admin/tournaments/${t.id}`, { method: 'PUT', body: JSON.stringify({ spectator_code: $('#scode').value.trim() }) });
      const ok = $('#sok');
      if (ok) { ok.textContent = 'Spectator code saved ✓'; ok.classList.remove('hidden'); }
    } catch (e) { alert(e.message); }
  };
  $('#cpwgo').onclick = async () => {
    try {
      await api('/api/admin/change-password', { method: 'POST', body: JSON.stringify({ current: $('#cpw0').value, next: $('#cpw1').value }) });
      const ok2 = $('#sok');
      if (ok2) { ok2.textContent = 'Password changed ✓'; ok2.classList.remove('hidden'); }
    } catch (e) { alert(e.message); }
  };
  // Danger Zone: Clear all scores (double confirmation required)
  const dz = document.createElement('div');
  dz.className = 'card';
  dz.style.marginTop = '16px';
  dz.style.borderColor = '#ca4747';
  dz.innerHTML = `
    <h2 style="color:#ca4747">Danger Zone</h2>
    <div class="sub">Wipe all entered scores and reset generated M6/M7 singles back to placeholders. This cannot be undone.</div>
    <button class="btn block" id="clearscores" style="background:#ca4747;color:#fff">Clear All Scores</button>
    <div class="okmsg hidden" id="clearmsg"></div>`;
  el.appendChild(dz);
  let armed = false;
  $('#clearscores').onclick = async () => {
    const btn = $('#clearscores');
    const msg = $('#clearmsg');
    if (!armed) {
      armed = true;
      btn.textContent = 'Are you sure? Tap again to wipe all scores';
      btn.style.background = '#863c4b';
      setTimeout(() => { armed = false; btn.textContent = 'Clear All Scores'; btn.style.background = '#ca4747'; }, 10000);
      return;
    }
    armed = false;
    btn.textContent = 'Clearing…';
    btn.disabled = true;
    try {
      const r = await api('/api/admin/clear-all-scores', { method: 'POST' });
      msg.textContent = `All scores cleared ✓ (${r.hole_scores + r.scramble_scores} entries removed)${r.singles_pairings_cleared ? ` — M6/M7 back to placeholders` : ''}`;
      msg.classList.remove('hidden');
      btn.textContent = 'Clear All Scores';
      btn.style.background = '#ca4747';
      btn.disabled = false;
    } catch (e) {
      msg.textContent = 'Error: ' + e.message;
      msg.classList.remove('hidden');
      btn.textContent = 'Clear All Scores';
      btn.style.background = '#ca4747';
      btn.disabled = false;
    }
  };
}

/* ============================== CALCUTTA ============================== */
/* Thursday-night auction: bidders buy a % of each team. Every bet counts
   as paid the moment it's submitted; share of team = bid / team total. */

let calcuttaTeamId = null;
let calcuttaLastBet = null; // {amount_cents, color} — shown with the Venmo prompt after betting
const cMoney = c => '$' + (c / 100).toLocaleString('en-US', { maximumFractionDigits: (c % 100) ? 2 : 0 });

async function renderCalcutta() {
  const el = $('#tab-content');
  el.innerHTML = `<div class="card center tiny">Loading Calcutta…</div>`;
  const isPlayer = state.me.role === 'player';
  const isSpectator = state.me.role === 'spectator';
  const specName = isSpectator ? (localStorage.getItem('fellas_spec_name') || '').trim() : '';
  let board, payoutData, mine = [];
  try {
    const reqs = [api('/api/calcutta'), api('/api/calcutta/payouts')];
    if (isPlayer) reqs.push(api('/api/calcutta/mine'));
    if (isSpectator && specName) reqs.push(api('/api/calcutta/mine?name=' + encodeURIComponent(specName)));
    const out = await Promise.all(reqs);
    board = out[0]; payoutData = out[1];
    let i = 2;
    if (isPlayer || (isSpectator && specName)) mine = out[i++].bets;
  } catch (e) { el.innerHTML = `<div class="card"><div class="err">${esc(e.message)}</div></div>`; return; }

  if (!board.teams.some(t => t.id === calcuttaTeamId)) {
    calcuttaTeamId = (board.teams.slice().sort((a, b) => b.total_cents - a.total_cents)[0] || {}).id ?? null;
  }
  const team = board.teams.find(t => t.id === calcuttaTeamId);

  // The selected team's bid card, factored out so a pill tap can swap just
  // this card in place instead of re-rendering the whole Calcutta tab.
  const teamCardHtml = () => {
    const t = board.teams.find(x => x.id === calcuttaTeamId);
    if (!t) return '';
    return `
    <div class="card">
      <h2 class="cteam-head"><span><span class="cdot" style="background:${teamHex(t.color)}"></span> ${esc(t.color)}</span><span>${cMoney(t.total_cents)} Total</span></h2>
      ${t.bids.length === 0 ? `<div class="sub">No bids yet.</div>` : t.bids.map(b => `
        <div class="cbid">
          ${avatarHtml(b.name, b.team_color || 'Gray')}
          <div class="cbid-main">
            <span>${esc(b.name)}</span>
            <span class="tiny">${b.pct}% of team</span>
          </div>
          <div class="cbid-amt">${cMoney(b.amount_cents)}</div>
        </div>`).join('')}
    </div>`;
  };

  let html = `
    <div class="card cpool">
      <h2>Calcutta Pool</h2>
      <div class="cpool-total">${cMoney(board.pool_cents)}</div>
      <div class="tiny">${board.bid_count} bid${board.bid_count === 1 ? '' : 's'}</div>
    </div>`;

  // Projected payouts sit directly under the pool (Trice's layout pick,
  // 2026-11-11): they belong to the whole pool, not to whichever team's
  // bets happen to be listed above them. Until the first scores are in,
  // the projection is empty — no standings, no payouts.
  const splitPlaces = [1, 2, 3].filter(p => Number((board.payouts || {})[p]) > 0);
  const splitText = splitPlaces
    .map(p => `${ordinal(p)} ${board.payouts[p]}%`)
    .join(' / ') || '1st 100%';
  // Winner-take-all (1st 100%) needs no split line — it goes unsaid.
  const showSplit = !(splitPlaces.length === 1 && Number(board.payouts[splitPlaces[0]]) === 100);
  html += `
    <div class="card">
      <h2>Projected Payouts</h2>
      <div class="sub">Based on live standings.</div>
      ${payoutData.payouts.length === 0
        ? `<div class="sub">Payouts appear once the first scores are in.</div>`
        : `${showSplit ? `<div class="sub">Split ${splitText}.</div>` : ''}
      ${payoutData.payouts.map(p => `
        <div class="cpay">
          <div class="cpay-head"><span class="cdot" style="background:${teamHex(p.color)}"></span><b>${ordinal(p.place)} · ${esc(p.color)}</b></div>
          ${p.cuts.map(c => `<div class="cbid">${avatarHtml(c.name, c.team_color || 'Gray')}<div class="cbid-main"><b>${esc(c.name)}</b><span class="tiny">${c.pct}% of team</span></div><div class="cbid-amt">${cMoney(c.cut_cents)}</div></div>`).join('')}
        </div>`).join('')}`}
    </div>`;

  if (calcuttaLastBet) {
    const lb = calcuttaLastBet;
    const vuser = board.venmo_username;
    html += `
    <div class="card cconfirm">
      <h2>Bet placed ✓</h2>
      <div class="sub">${cMoney(lb.amount_cents)} on <b>${esc(lb.color)}</b>.</div>
      <div class="cpool-total" style="font-size:26px;margin-top:6px">${cMoney(lb.amount_cents)}</div>
      <div class="sub">Total to send on Venmo</div>
      ${vuser
        ? `<a class="btn primary block cvenmo" id="cvenmo-pay" href="https://venmo.com/u/${encodeURIComponent(vuser)}"
             data-deep="venmo://paycharge?txn=pay&recipients=${encodeURIComponent(vuser)}&amount=${(lb.amount_cents / 100).toFixed(2)}&note=${encodeURIComponent('Fellas Calcutta')}"
             data-web="https://venmo.com/u/${encodeURIComponent(vuser)}" target="_blank" rel="noopener">Pay ${cMoney(lb.amount_cents)} to @${esc(vuser)} on Venmo</a>
           <div class="tiny" style="margin-top:6px">Opens your Venmo app with the amount filled in — put “Fellas Calcutta” in the note.</div>`
        : `<div class="sub">Send ${cMoney(lb.amount_cents)} to Trice on Venmo with the note “Fellas Calcutta”.</div>`}
    </div>`;
    calcuttaLastBet = null;
  }

  if (isPlayer || isSpectator) {
    const myTotal = mine.reduce((s, b) => s + b.amount_cents, 0);
    const noName = isSpectator && !specName;
    html += `
    <div class="card">
      <h2 class="cteam-head"><span>Your Bets</span><span>${cMoney(myTotal)} Total</span></h2>
      ${noName ? `<div class="sub">Type your name below to see and track your bets.</div>`
        : mine.length === 0 ? `<div class="sub">No bets yet — pick a team below.</div>` : mine.map(b => `
        <div class="cbid">
          <div class="cbid-main"><b><span class="cdot" style="background:${teamHex(b.color)}"></span>${esc(b.color)}</b><span class="tiny">${b.pct}% of team</span></div>
          <div class="cbid-amt">${cMoney(b.amount_cents)}</div>
        </div>`).join('')}
    </div>`;
    if (board.open) {
      html += `
    <div class="card">
      <h2>Place A Bet</h2>
      <div class="sub">Own a piece of a team. If they win it all, your piece pays out of the pool. ${board.venmo_username ? `You'll pay @${esc(board.venmo_username)} on Venmo right after.` : `You'll pay on Venmo right after.`}</div>
      <div class="cform${isSpectator ? '' : ' crow'}">
        ${isSpectator ? `<label>Your name<input id="cbet-name" type="text" placeholder="e.g. Mike Smith" value="${esc(specName)}" maxlength="40" autocomplete="name"></label>` : ''}
        <label>Team<select id="cbet-team">${board.teams.map(t => `<option value="${t.id}"${t.id === calcuttaTeamId ? ' selected' : ''}>${esc(t.color)}</option>`).join('')}</select></label>
        <label>Amount $<input id="cbet-amount" type="number" min="1" step="1" placeholder="100"></label>
      </div>
      <div class="tiny" id="cbet-preview" style="margin:2px 0 6px"></div>
      <button class="btn gold block" id="cbet-go">Bet &amp; pay on Venmo</button>
      <div class="err hidden" id="cbet-err"></div>
    </div>`;
    } else {
      html += `<div class="card"><div class="sub">Betting is closed for this Calcutta.</div></div>`;
    }
  }

  html += `
    <div class="mpill-row cteams-grid" style="margin:12px 0">
      ${board.teams.map(t => `<button class="mpill${t.id === calcuttaTeamId ? ' active' : ''}" data-ct="${t.id}"><span class="cdot" style="background:${teamHex(t.color)}"></span>${esc(t.color)} <b>${cMoney(t.total_cents)}</b></button>`).join('')}
    </div>`;

  html += `<div id="cteam-slot">${teamCardHtml()}</div>`;

  el.innerHTML = html;


  el.querySelectorAll('[data-ct]').forEach(b => b.onclick = () => {
    calcuttaTeamId = Number(b.dataset.ct);
    // Swap only the pills' active state and the team card — no refetch and
    // no full re-render, so tapping through teams is instant, the page
    // doesn't flash, and scroll position holds. The bet form's team select
    // follows the pill so the preview stays on the same team.
    el.querySelectorAll('[data-ct]').forEach(p => p.classList.toggle('active', Number(p.dataset.ct) === calcuttaTeamId));
    const slot = $('#cteam-slot');
    if (slot) { slot.innerHTML = teamCardHtml(); }
    const sel = $('#cbet-team');
    if (sel && Number(sel.value) !== calcuttaTeamId) { sel.value = String(calcuttaTeamId); if (sel.onchange) sel.onchange(); }
  });

  // Venmo pay button: try the Venmo app first (deep link with amount + note
  // prefilled), fall back to venmo.com if the app isn't installed.
  const vp = $('#cvenmo-pay');
  if (vp) vp.addEventListener('click', (e) => {
    e.preventDefault();
    const t0 = Date.now();
    window.location.href = vp.dataset.deep;
    setTimeout(() => { if (Date.now() - t0 < 1800) window.location.href = vp.dataset.web; }, 1000);
  });

  if ((isPlayer || isSpectator) && board.open) {
    const updPreview = () => {
      const team = board.teams.find(t => t.id === Number($('#cbet-team').value));
      const amt = Number($('#cbet-amount').value) || 0;
      const prev = $('#cbet-preview');
      if (!prev) return;
      if (team && amt > 0) {
        const pct = amt / (team.total_cents / 100 + amt) * 100;
        prev.textContent = `${cMoney(amt * 100)} would be about ${pct.toFixed(1)}% of ${team.color} (${cMoney(team.total_cents)} in So Far)`;
      } else if (team) {
        prev.textContent = `${cMoney(team.total_cents)} on ${team.color} So Far`;
      } else {
        prev.textContent = '';
      }
    };
    $('#cbet-team').onchange = updPreview;
    $('#cbet-amount').oninput = updPreview;
    updPreview();
    $('#cbet-go').onclick = () => {
      const err = $('#cbet-err'); err.classList.add('hidden');
      const teamId = Number($('#cbet-team').value);
      const amount = Number($('#cbet-amount').value);
      const team = board.teams.find(t => t.id === teamId);
      let bidder_name;
      if (isSpectator) {
        bidder_name = (($('#cbet-name') || {}).value || '').trim().replace(/\s+/g, ' ');
        if (!bidder_name) { err.textContent = 'Type your name to place a bet'; err.classList.remove('hidden'); return; }
      }
      if (!team || !(amount > 0)) { err.textContent = 'Enter an amount to bet'; err.classList.remove('hidden'); return; }
      // Confirm step: nothing is placed until Place Bet is tapped.
      const pct = amount / (team.total_cents / 100 + amount) * 100;
      $('#bet-summary').innerHTML = `<div style="text-align:center"><div class="cpool-total" style="font-size:32px">${cMoney(Math.round(amount * 100))}</div>`
        + `<div class="sub">on <b style="color:${teamHex(team.color)}">${esc(team.color)}</b> — about ${pct.toFixed(1)}% of the team.</div></div>`;
      $('#bet-err').classList.add('hidden');
      $('#bet-overlay').classList.remove('hidden');
      $('#bet-back').onclick = () => $('#bet-overlay').classList.add('hidden');
      $('#bet-go').onclick = async () => {
        const go = $('#bet-go'), back = $('#bet-back');
        if (go.disabled) return;
        go.disabled = true; back.disabled = true; // one tap, one bet — no double-submit
        try {
          await api('/api/calcutta/bets', { method: 'POST', body: JSON.stringify({ team_id: teamId, amount, bidder_name }) });
          if (isSpectator) localStorage.setItem('fellas_spec_name', bidder_name);
          $('#bet-overlay').classList.add('hidden');
          calcuttaLastBet = { amount_cents: Math.round(amount * 100), color: team.color };
          renderCalcutta();
        } catch (e) {
          go.disabled = false; back.disabled = false;
          const be = $('#bet-err'); be.textContent = e.message; be.classList.remove('hidden');
        }
      };
    };
  }

}

// Start the app
boot();
