// C Backend HTTP API client for DSA Arcade.
// Handles health detection, game DSA endpoints, server-validated scores,
// auth, leaderboard, and safe one-time localStorage migration.
(()=>{
const DEFAULT_BASE = 'http://127.0.0.1:8080';
const API_URL_KEY = 'dsa_api_url';
const USER_KEY = 'dsa_user';
const SYNC_KEY = 'dsa_synced_users';

function getBase(){
  try { return (localStorage.getItem(API_URL_KEY) || DEFAULT_BASE).replace(/\/+$/, ''); }
  catch(e) { return DEFAULT_BASE; }
}

function loadUser(){
  try {
    const raw = localStorage.getItem(USER_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch(e) { return null; }
}

function saveUser(u){
  state.user = u;
  try {
    if (u) localStorage.setItem(USER_KEY, JSON.stringify(u));
    else localStorage.removeItem(USER_KEY);
  } catch(e) {}
  updateBadge();
}

function loadSynced(){
  try { return JSON.parse(localStorage.getItem(SYNC_KEY) || '{}'); }
  catch(e) { return {}; }
}

function markSynced(userId){
  try {
    const s = loadSynced();
    s[String(userId)] = Date.now();
    localStorage.setItem(SYNC_KEY, JSON.stringify(s));
  } catch(e) {}
}

const state = {
  online: false,
  checking: false,
  user: loadUser(),
  sessions: { stack: null, queue: null, 'linked-list': null, sorting: null, searching: null, maze: null, runner: null },
  lastError: null,
  inFlight: 0
};

async function request(path, options = {}){
  const url = getBase() + path;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), options.timeoutMs || 3500);
  state.inFlight++;
  updateBadge();
  try {
    const headers = Object.assign({ 'Content-Type': 'application/json' }, options.headers || {});
    const res = await fetch(url, {
      method: options.method || 'GET',
      headers,
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
      signal: ctrl.signal
    });
    let data = null;
    try { data = await res.json(); } catch(e) { data = { ok: false, message: 'Invalid JSON response' }; }
    state.online = true;
    state.lastError = res.ok ? null : (data && data.message) || ('HTTP ' + res.status);
    return { ok: res.ok, status: res.status, data };
  } catch(err) {
    state.online = false;
    state.lastError = err && err.name === 'AbortError'
      ? 'C backend request timed out.'
      : 'Cannot reach C backend at ' + getBase();
    return { ok: false, status: 0, data: { ok: false, error: 'offline', message: state.lastError } };
  } finally {
    clearTimeout(timer);
    state.inFlight = Math.max(0, state.inFlight - 1);
    updateBadge();
  }
}

async function health(){
  if (state.checking) return state.online;
  state.checking = true;
  const res = await request('/api/health', { timeoutMs: 2000 });
  state.checking = false;
  state.online = !!(res.ok && res.data && res.data.ok);
  updateBadge();
  if (state.online && state.user && state.user.user_id) {
    maybeSyncLocal(state.user.user_id);
  }
  return state.online;
}

async function maybeSyncLocal(userId){
  const synced = loadSynced();
  if (synced[String(userId)]) return;
  if (typeof profile === 'undefined' || !profile) return;
  const res = await request('/api/progress/sync', {
    method: 'POST',
    body: { user_id: userId, profile }
  });
  if (res.ok) markSynced(userId);
}

async function register(username, password){
  const res = await request('/api/auth/register', {
    method: 'POST',
    body: { username, password }
  });
  if (res.ok && res.data && res.data.user_id) {
    saveUser({ user_id: res.data.user_id, username: res.data.username });
    await maybeSyncLocal(res.data.user_id);
  }
  return res;
}

async function login(username, password){
  const res = await request('/api/auth/login', {
    method: 'POST',
    body: { username, password }
  });
  if (res.ok && res.data && res.data.user_id) {
    saveUser({ user_id: res.data.user_id, username: res.data.username });
    await maybeSyncLocal(res.data.user_id);
  }
  return res;
}

function logout(){
  saveUser(null);
}

async function stackOp(payload){
  const body = Object.assign({}, payload);
  if (!body.session_id && state.sessions.stack && payload.operation !== 'init' && payload.operation !== 'reset') {
    body.session_id = state.sessions.stack;
  }
  const res = await request('/api/games/stack/operation', { method: 'POST', body });
  if (res.data && res.data.session_id) state.sessions.stack = res.data.session_id;
  return res;
}

async function queueOp(payload){
  const body = Object.assign({}, payload);
  if (!body.session_id && state.sessions.queue && payload.operation !== 'init' && payload.operation !== 'reset') {
    body.session_id = state.sessions.queue;
  }
  const res = await request('/api/games/queue/operation', { method: 'POST', body });
  if (res.data && res.data.session_id) state.sessions.queue = res.data.session_id;
  return res;
}

async function llOp(payload){
  const body = Object.assign({}, payload);
  if (!body.session_id && state.sessions['linked-list'] && payload.operation !== 'init' && payload.operation !== 'reset') {
    body.session_id = state.sessions['linked-list'];
  }
  const res = await request('/api/games/linked-list/operation', { method: 'POST', body });
  if (res.data && res.data.session_id) state.sessions['linked-list'] = res.data.session_id;
  return res;
}

async function sortExecute(payload){
  const body = Object.assign({}, payload);
  if (!body.session_id && state.sessions.sorting) body.session_id = state.sessions.sorting;
  const res = await request('/api/games/sorting/execute', { method: 'POST', body });
  if (res.data && res.data.session_id) state.sessions.sorting = res.data.session_id;
  return res;
}

async function searchExecute(payload){
  const body = Object.assign({}, payload);
  if (!body.session_id && state.sessions.searching) body.session_id = state.sessions.searching;
  const res = await request('/api/games/searching/execute', { method: 'POST', body });
  if (res.data && res.data.session_id) state.sessions.searching = res.data.session_id;
  return res;
}

async function mazeOp(payload){
  const body = Object.assign({}, payload);
  if (!body.session_id && state.sessions.maze && payload.operation !== 'init') {
    body.session_id = state.sessions.maze;
  }
  const res = await request('/api/games/maze/operation', { method: 'POST', body });
  if (res.data && res.data.session_id) state.sessions.maze = res.data.session_id;
  return res;
}

async function runnerOp(payload){
  const body = Object.assign({}, payload);
  if (!body.session_id && state.sessions.runner && payload.operation !== 'init') {
    body.session_id = state.sessions.runner;
  }
  const res = await request('/api/games/runner/operation', { method: 'POST', body });
  if (res.data && res.data.session_id) state.sessions.runner = res.data.session_id;
  return res;
}

async function submitScore(gameName, sessionId){
  if (!sessionId) return { ok: false, data: { message: 'Missing session_id' } };
  const body = { game_name: gameName, session_id: sessionId };
  if (state.user && state.user.user_id) body.user_id = state.user.user_id;
  return request('/api/scores', { method: 'POST', body });
}

async function getLeaderboard(gameFilter = 'all', limit = 15){
  const q = `?game=${encodeURIComponent(gameFilter)}&limit=${encodeURIComponent(limit)}`;
  return request('/api/leaderboard' + q);
}

async function getProgress(userId){
  const id = userId || (state.user && state.user.user_id);
  if (!id) return { ok: false, data: { message: 'Sign in first to view saved SQLite progress.' } };
  return request('/api/progress/' + encodeURIComponent(id));
}

function escapeHtml(s){
  return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

function updateBadge(){
  const el = document.getElementById('api-badge');
  if (!el) return;
  if (state.inFlight > 0) {
    el.textContent = '⟳ C Backend…';
    el.dataset.s = 'busy';
  } else if (state.online) {
    const who = state.user ? ' · ' + state.user.username : ' · Guest';
    el.textContent = '● C Backend' + who;
    el.dataset.s = 'on';
  } else {
    el.textContent = '● Offline (local)';
    el.dataset.s = 'off';
  }
}

function ensureBadge(){
  if (document.getElementById('api-badge')) return;
  const style = document.createElement('style');
  style.textContent =
    '#api-badge{position:fixed;right:14px;bottom:14px;z-index:50;font:700 11px Outfit,sans-serif;padding:7px 12px;border-radius:999px;border:1px solid #fff4;background:#1d1a4dee;color:#fff;box-shadow:0 4px 12px #0006;cursor:pointer}' +
    '#api-badge[data-s="on"]{border-color:#4ade80;color:#bbf7d0}' +
    '#api-badge[data-s="off"]{border-color:#fbbf24;color:#fde68a}' +
    '#api-badge[data-s="busy"]{border-color:#38bdf8;color:#bae6fd}' +
    '.api-form{display:grid;gap:8px;text-align:left;margin-top:8px}.api-form input{width:100%!important;padding:8px 10px;border-radius:10px;border:2px solid #a212f5;font:600 14px Outfit,sans-serif;text-align:left!important}' +
    '.lb-table{width:100%;border-collapse:collapse;font:13px Outfit,sans-serif;text-align:left;margin-top:8px}.lb-table th,.lb-table td{padding:6px 8px;border-bottom:1px solid #fff2}.lb-table th{color:#ffd83d}';
  document.head.appendChild(style);
  const btn = document.createElement('button');
  btn.id = 'api-badge';
  btn.type = 'button';
  btn.title = 'Click for C Backend status, Account & Leaderboard';
  btn.onclick = () => openAccountModal();
  document.body.appendChild(btn);
  updateBadge();
}

function showHtmlModal(title, html, buttons){
  if (typeof modal !== 'function') return;
  modal(title, '', buttons || [['Close', () => {}]]);
  const mp = document.getElementById('mp');
  if (mp) mp.innerHTML = html;
}

async function openLeaderboardModal(gameFilter = 'all'){
  const res = await getLeaderboard(gameFilter, 12);
  let html = `<div style="display:flex;flex-wrap:wrap;gap:6px;justify-content:center;margin-bottom:8px">` +
    ['all','stack','queue','linked-list','maze','runner'].map(g =>
      `<button type="button" data-lb="${g}" style="padding:5px 10px;font-size:11px;${g===gameFilter?'outline:2px solid #ffd83d':''}">${g}</button>`
    ).join('') + `</div>`;
  if (!res.ok) {
    html += `<p style="color:#fde68a">${escapeHtml((res.data && res.data.message) || 'Could not load leaderboard.')}</p>`;
  } else {
    const rows = res.data.leaderboard || [];
    if (!rows.length) {
      html += `<p>No scores recorded yet. Finish a game while connected to the C backend!</p>`;
    } else {
      html += `<table class="lb-table"><thead><tr><th>#</th><th>Player</th><th>Score</th><th>Ops</th></tr></thead><tbody>` +
        rows.map(r => `<tr><td>${r.rank}</td><td>${escapeHtml(r.username)}</td><td>${r.score}</td><td>${r.operations}</td></tr>`).join('') +
        `</tbody></table>`;
    }
  }
  showHtmlModal('🏆 Leaderboard (SQLite)', html, [
    ['Account', () => openAccountModal()],
    ['Close', () => {}]
  ]);
  document.querySelectorAll('#mp [data-lb]').forEach(b => {
    b.onclick = () => openLeaderboardModal(b.dataset.lb);
  });
}

async function openAccountModal(){
  await health();
  const statusLine = state.online
    ? `<p style="color:#86efac">Connected to C Backend (${escapeHtml(getBase())})</p>`
    : `<p style="color:#fde68a">Offline — start <code>backend/build/dsa_arcade_server.exe</code> (${escapeHtml(getBase())}). Local fallback is active.</p>`;

  if (state.user) {
    const p = await getProgress(state.user.user_id);
    let progHtml = '';
    if (p.ok && p.data) {
      const items = p.data.progress || [];
      const achs = p.data.achievements || [];
      progHtml = `<p><b>Total Best Score:</b> ${p.data.total_best_score || 0}</p>` +
        (items.length
          ? `<table class="lb-table"><thead><tr><th>Game</th><th>Level</th><th>Best</th><th>Tries</th></tr></thead><tbody>` +
            items.map(x => `<tr><td>${escapeHtml(x.game_name)}</td><td>${escapeHtml(x.level)}</td><td>${x.best_score}</td><td>${x.total_attempts}</td></tr>`).join('') +
            `</tbody></table>`
          : `<p>No SQLite progress saved yet.</p>`) +
        (achs.length ? `<p style="margin-top:8px"><b>Achievements:</b> ${achs.map(a => '🏅 ' + escapeHtml(a.name)).join(', ')}</p>` : '');
    }
    showHtmlModal('Player: ' + state.user.username, statusLine + progHtml, [
      ['Leaderboard', () => openLeaderboardModal('all')],
      ['Sync localStorage', async () => { await request('/api/progress/sync', { method:'POST', body:{ user_id: state.user.user_id, profile } }); openAccountModal(); }],
      ['Log out', () => { logout(); openAccountModal(); }],
      ['Close', () => {}]
    ]);
    return;
  }

  const formHtml = statusLine +
    `<div class="api-form">` +
    `<label style="background:none;padding:0;display:block">Username<input id="api-user" placeholder="player1" autocomplete="username"></label>` +
    `<label style="background:none;padding:0;display:block">Password<input id="api-pass" type="password" placeholder="••••" autocomplete="current-password"></label>` +
    `<div id="api-msg" style="font-size:12px;color:#fde68a;min-height:16px"></div>` +
    `</div>`;

  showHtmlModal('C Backend & Account', formHtml, [
    ['Sign in', async () => {
      const u = (document.getElementById('api-user') || {}).value || '';
      const p = (document.getElementById('api-pass') || {}).value || '';
      const r = await login(u.trim(), p);
      if (r.ok) openAccountModal();
      else showHtmlModal('Login failed', escapeHtml((r.data && r.data.message) || 'Invalid credentials'), [['Try again', () => openAccountModal()], ['Close', () => {}]]);
    }],
    ['Register', async () => {
      const u = (document.getElementById('api-user') || {}).value || '';
      const p = (document.getElementById('api-pass') || {}).value || '';
      const r = await register(u.trim(), p);
      if (r.ok) openAccountModal();
      else showHtmlModal('Register failed', escapeHtml((r.data && r.data.message) || 'Could not register'), [['Try again', () => openAccountModal()], ['Close', () => {}]]);
    }],
    ['Leaderboard', () => openLeaderboardModal('all')],
    ['Close', () => {}]
  ]);
}

window.DSA_API = {
  state,
  health,
  register,
  login,
  logout,
  stackOp,
  queueOp,
  llOp,
  sortExecute,
  searchExecute,
  mazeOp,
  runnerOp,
  submitScore,
  getLeaderboard,
  getProgress,
  openLeaderboardModal,
  openAccountModal,
  maybeSyncLocal,
  getBase
};

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => { ensureBadge(); health(); });
} else {
  ensureBadge();
  health();
}
})();
