// Memory Maze: 60-second 2D maze challenge powered by Binary Trees, DFS & Backtracking.
// No visible walls or boundary — memorize the glowing DFS path for 5 seconds,
// then navigate with Arrow keys / WASD before the 60-second clock expires!
(()=>{
const TOTAL_TIME = 60;
const MEMORIZE_SECONDS = 5;
const WRONG_TURN_PENALTY = 2;
const DEAD_END_PENALTY = 3;

const MAZE_CODE = {
  gen:
    'void carveMaze(Node *n) {\n' +
    '  n->visited = 1;\n' +
    '  shuffle(dirs); // Binary-biased DFS\n' +
    '  for each dir in dirs:\n' +
    '    if (unvisited(next)) {\n' +
    '      connect(n, next);\n' +
    '      carveMaze(next);\n' +
    '    }\n' +
    '}',
  dfs:
    'int dfsSolve(Node *cur, Node *goal) {\n' +
    '  if (cur == goal) return FOUND;\n' +
    '  push(path, cur);\n' +
    '  for (Node *ch : cur->children) {\n' +
    '    if (dfsSolve(ch, goal)) return FOUND;\n' +
    '  }\n' +
    '  pop(path); // BACKTRACK\n' +
    '  return DEAD_END;\n' +
    '}',
  backtrack:
    'void onWrongTurn(Node *cur) {\n' +
    '  timeLeft -= penalty;\n' +
    '  mistakes++;\n' +
    '  // Return to last fork on DFS stack\n' +
    '  pop(visitStack);\n' +
    '}'
};

let M = null;
let cv = null;
let cx = null;

function ensureCanvas(){
  if (cv && cv.parentNode) return cv;
  cv = document.createElement('canvas');
  cv.id = 'maze-c';
  cv.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:none;';
  const stage = $('stage');
  const game = $('game');
  if (stage && game) stage.insertBefore(cv, game);
  else if (stage) stage.appendChild(cv);
  cx = cv.getContext('2d');
  cv.addEventListener('pointerdown', onCanvasClick);
  return cv;
}

function resizeMazeCanvas(){
  if (!cv) return;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = cv.clientWidth || 640;
  const h = cv.clientHeight || 480;
  if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)){
    cv.width = Math.round(w * dpr);
    cv.height = Math.round(h * dpr);
  }
  cx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

const keyOf = (r, c) => r + ',' + c;

function shuffle(arr){
  for (let i = arr.length - 1; i > 0; i--){
    const j = (Math.random() * (i + 1)) | 0;
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

// Generate a connected perfect maze (spanning tree) using DFS + Backtracking.
// Track parent/children (binary-tree style decision forks) and exact Start -> Exit path.
function generateMaze(rows, cols){
  const grid = Array.from({length: rows}, (_, r) =>
    Array.from({length: cols}, (_, c) => ({
      r, c,
      walls: [true, true, true, true], // 0=N, 1=E, 2=S, 3=W
      visited: false,
      parent: null,
      children: []
    }))
  );
  const DIRS = [
    [-1, 0, 0, 2], // N
    [0, 1, 1, 3],  // E
    [1, 0, 2, 0],  // S
    [0, -1, 3, 1]  // W
  ];

  // Iterative DFS carving with backtracking stack (binary-branching preference for clear forks)
  const stack = [grid[0][0]];
  grid[0][0].visited = true;
  while (stack.length){
    const cur = stack[stack.length - 1];
    const neighbors = [];
    for (const [dr, dc, w1, w2] of DIRS){
      const nr = cur.r + dr, nc = cur.c + dc;
      if (nr >= 0 && nr < rows && nc >= 0 && nc < cols && !grid[nr][nc].visited){
        neighbors.push([grid[nr][nc], w1, w2]);
      }
    }
    if (!neighbors.length){
      stack.pop(); // backtrack
      continue;
    }
    shuffle(neighbors);
    const [next, w1, w2] = neighbors[0];
    cur.walls[w1] = false;
    next.walls[w2] = false;
    next.visited = true;
    next.parent = cur;
    cur.children.push(next);
    stack.push(next);
  }

  // Pick Exit at bottom-right corner and compute unique DFS solution path
  const start = grid[0][0];
  const goal = grid[rows - 1][cols - 1];
  const path = [];
  const pathSet = new Set();
  const seen = new Set();

  function dfsFind(node){
    const k = keyOf(node.r, node.c);
    if (seen.has(k)) return false;
    seen.add(k);
    path.push(node);
    if (node === goal) return true;
    for (const ch of node.children){
      if (dfsFind(ch)) return true;
    }
    path.pop();
    return false;
  }
  dfsFind(start);
  path.forEach(n => pathSet.add(keyOf(n.r, n.c)));

  // Count binary decision forks (nodes with >= 2 children)
  let forks = 0;
  let deadEnds = 0;
  for (let r = 0; r < rows; r++){
    for (let c = 0; c < cols; c++){
      const n = grid[r][c];
      if (n.children.length >= 2) forks++;
      if (n.children.length === 0 && n !== goal) deadEnds++;
    }
  }

  return {rows, cols, grid, start, goal, path, pathSet, forks, deadEnds};
}

function mazeSizeForCleared(cleared){
  if (cleared < 2) return 6;
  if (cleared < 4) return 7;
  if (cleared < 6) return 8;
  return 9;
}

function addLog(text){
  const ul = $('log');
  if (!ul) return;
  const li = document.createElement('li');
  li.textContent = text;
  ul.prepend(li);
  while (ul.children.length > 7) ul.lastChild.remove();
}

function updateHUD(){
  if (!M) return;
  const tDisp = Math.max(0, M.timeLeft).toFixed(1);
  const phaseLabel = M.phase === 'memorize'
    ? `Memorize ${Math.ceil(M.memLeft)}s`
    : 'GO!';
  const vals = [
    `⏱ ${tDisp}s`,
    phaseLabel,
    `Mazes ${M.cleared}`,
    `Mistakes ${M.mistakes}`,
    `${M.maze.rows}×${M.maze.cols}`
  ];
  $('hud').innerHTML = vals.map(v => `<span>${v}</span>`).join('');
}

function updatePanel(opText, codeKey, whyText){
  if (!M) return;
  const tail = M.trail.slice(-8);
  $('viz').className = 'll';
  $('viz').innerHTML =
    `<small>DFS Path Stack (${M.trail.length} nodes${M.phase === 'memorize' ? ' · memorizing' : ''})</small>` +
    tail.map((p, i) => {
      const k = keyOf(p.r, p.c);
      const isCur = i === tail.length - 1;
      const isWrong = M.wrongCells.has(k);
      const cls = isCur ? ' on' : isWrong ? '' : ' seen';
      const style = isWrong && !isCur ? ' style="border-color:#ef4444;background:#7f1d1d"' : '';
      return `<span class="node${cls}"${style}><i>(${p.r},${p.c})</i><i>${isCur ? 'CUR' : '→'}</i></span>`;
    }).join('');

  const mazeSig = `${M.maze.rows}×${M.maze.cols} (${M.maze.forks} forks, ${M.maze.deadEnds} dead ends)`;
  const src = M.sid ? ' [C backend]' : '';
  $('state').textContent =
    `${opText}${src}\n` +
    `Phase: ${M.phase.toUpperCase()}   Mazes cleared: ${M.cleared}\n` +
    `Time left: ${Math.max(0, M.timeLeft).toFixed(1)}s   Mistakes: ${M.mistakes}\n` +
    `Maze tree: ${mazeSig}\n` +
    `Solution length: ${M.maze.path.length} nodes\n` +
    `DFS / Backtrack: O(V + E)`;

  if (codeKey && MAZE_CODE[codeKey]) $('code').textContent = MAZE_CODE[codeKey];
  if (whyText) $('why').textContent = whyText;
  if (opText) addLog(opText);
  updateHUD();
}

function applyServerMaze(sm){
  if (!M || !sm || !Array.isArray(sm.path) || !sm.path.length) return;
  const rows = sm.rows, cols = sm.cols;
  const path = sm.path.map(p => ({r: p.r, c: p.c}));
  const pathSet = new Set(path.map(p => keyOf(p.r, p.c)));
  const deadEndSet = new Set((sm.dead_end_cells || []).map(p => keyOf(p.r, p.c)));
  const grid = Array.from({length: rows}, (_, r) =>
    Array.from({length: cols}, (_, c) => ({
      r, c,
      walls: [true, true, true, true],
      visited: true,
      parent: null,
      children: deadEndSet.has(keyOf(r, c)) ? [] : [{}]
    }))
  );
  M.maze = {
    rows, cols, grid,
    start: {r: 0, c: 0},
    goal: {r: rows - 1, c: cols - 1},
    path, pathSet,
    forks: sm.forks || 0,
    deadEnds: sm.dead_ends || 0
  };
  M.player = {r: 0, c: 0};
  M.trail = [{r: 0, c: 0}];
  M.wrongCells = new Set();
  M.deadEndCells = new Set();
  M.phase = 'memorize';
  M.memLeft = MEMORIZE_SECONDS;
  M.flash = null;
  M.shake = 0;
  M.mazeStartMoves = 0;
  M.lastSig = path.map(n => keyOf(n.r, n.c)).join('|');
  $('msg').textContent = `Maze #${M.cleared + 1}: Memorize the glowing path! (${MEMORIZE_SECONDS}s)`;
  updatePanel(`NEW MAZE #${M.cleared + 1} (${rows}×${cols})`, 'gen', 'Generated by C backend (maze.c) using DFS + Backtracking into a loop-free spanning tree.');
  updateCtl();
}

function loadNewMaze(){
  const size = mazeSizeForCleared(M.cleared);
  let maze = generateMaze(size, size);
  // Ensure the new maze has a different solution signature from the previous one
  const sig = maze.path.map(n => keyOf(n.r, n.c)).join('|');
  let guard = 0;
  while (sig === M.lastSig && guard++ < 8){
    maze = generateMaze(size, size);
  }
  M.lastSig = maze.path.map(n => keyOf(n.r, n.c)).join('|');
  M.maze = maze;
  M.player = {r: 0, c: 0};
  M.trail = [{r: 0, c: 0}];
  M.wrongCells = new Set();
  M.deadEndCells = new Set();
  M.phase = 'memorize';
  M.memLeft = MEMORIZE_SECONDS;
  M.flash = null;
  M.shake = 0;
  M.mazeStartMoves = 0;
  $('msg').textContent = `Maze #${M.cleared + 1}: Memorize the glowing path! (${MEMORIZE_SECONDS}s)`;
  updatePanel(`NEW MAZE #${M.cleared + 1} (${size}×${size})`, 'gen', 'Carved with DFS + Backtracking into a spanning tree with one unique path to EXIT. No walls shown!');
  updateCtl();
}

function startPlayPhase(){
  if (!M || M.phase !== 'memorize') return;
  M.phase = 'play';
  M.memLeft = 0;
  $('msg').textContent = 'Path hidden! Navigate to EXIT using Arrow keys or WASD.';
  updatePanel('PATH HIDDEN — GO!', 'dfs', 'Follow the memorized path from memory. Wrong turns cost -2s; dead ends cost -3s.');
  beep(640, 0.12);
  updateCtl();
}

function updateCtl(){
  if (!M) return;
  const skipBtn = $('ctl').querySelector('[data-mz="skip"]');
  if (skipBtn) skipBtn.hidden = M.phase !== 'memorize';
}

function applyPenalty(seconds, label, why){
  M.mistakes++;
  M.timeLeft = Math.max(0, M.timeLeft - seconds);
  M.activeTime += seconds; // count penalty toward total elapsed budget
  M.shake = 0.25;
  beep(label.includes('DEAD') ? 135 : 190, 0.22);
  $('msg').textContent = `${label} -${seconds}s`;
  M.flash = {text: `-${seconds}s`, color: '#ef4444', t: 0.9};
  updatePanel(`${label} (-${seconds}s)`, 'backtrack', why);
  if (M.timeLeft <= 0) finish();
}

function tryMove(dirIdx){
  if (!M || M.paused || M.over) return;
  if (M.phase === 'memorize'){
    startPlayPhase();
  }
  const {r, c} = M.player;
  const delta = [[-1, 0], [0, 1], [1, 0], [0, -1]][dirIdx];
  const nr = r + delta[0], nc = c + delta[1];
  const {rows, cols, path, goal, grid} = M.maze;

  // Outside grid or stepping off the memorized path: flash wrong cell & deduct time
  if (nr < 0 || nr >= rows || nc < 0 || nc >= cols){
    M.shake = 0.2;
    applyPenalty(WRONG_TURN_PENALTY, 'OFF PATH!', 'Stepped outside the memorized path! Returned to your last valid cell.');
    return;
  }

  const nk = keyOf(nr, nc);
  const prevTrail = M.trail.length >= 2 ? M.trail[M.trail.length - 2] : null;
  const isBacktracking = prevTrail && prevTrail.r === nr && prevTrail.c === nc;

  if (isBacktracking){
    M.player = {r: nr, c: nc};
    M.trail.pop();
    beep(340, 0.07);
    updatePanel(`BACKTRACK → (${nr},${nc})`, 'backtrack', 'Popped back up the DFS stack.');
    return;
  }

  // Expected next node along the memorized DFS solution path
  const nextIdx = M.trail.length;
  const expected = path[nextIdx];
  const isCorrectStep = expected && expected.r === nr && expected.c === nc;

  if (window.DSA_API && DSA_API.state.online && M.sid){
    DSA_API.mazeOp({session_id: M.sid, operation: 'move', dir: dirIdx}).then(r => {
      if (M && r.ok && r.data && r.data.status === 'goal' && r.data.maze){
        applyServerMaze(r.data.maze);
      }
    });
  }

  if (!isCorrectStep){
    const targetNode = grid[nr][nc];
    const isDeadEnd = targetNode && targetNode.children.length === 0 && !M.maze.pathSet.has(nk);
    M.wrongCells.add(nk);
    if (isDeadEnd){
      M.deadEndCells.add(nk);
      applyPenalty(DEAD_END_PENALTY, 'DEAD END!', `(${nr},${nc}) is a dead-end leaf node — backtracked to (${r},${c}).`);
    } else {
      applyPenalty(WRONG_TURN_PENALTY, 'WRONG TURN!', `(${nr},${nc}) is off the memorized DFS path — stay at (${r},${c}) and recall the next step!`);
    }
    return;
  }

  // Correct step along the hidden memorized path!
  M.player = {r: nr, c: nc};
  M.trail.push({r: nr, c: nc});
  M.mazeStartMoves++;

  // Goal reached!
  if (nr === goal.r && nc === goal.c){
    M.cleared++;
    M.flash = {text: 'CLEARED!', color: '#4ade80', t: 0.9};
    beep(740, 0.14);
    setTimeout(() => beep(980, 0.22), 110);
    updatePanel(`MAZE #${M.cleared} CLEARED!`, 'dfs', 'Reached EXIT from pure memory! Generating a new random path...');
    if (M.timeLeft <= 0) finish();
    else if (!(window.DSA_API && DSA_API.state.online && M.sid)) loadNewMaze();
    return;
  }

  beep(520, 0.05);
  updatePanel(`VISIT (${nr},${nc})`, 'dfs', 'Correct step along the hidden DFS solution path!');
}

function onCanvasClick(e){
  if (!M || M.paused || M.over || !M.layout) return;
  const rect = cv.getBoundingClientRect();
  const x = e.clientX - rect.left;
  const y = e.clientY - rect.top;
  const {ox, oy, cellSize} = M.layout;
  const c = Math.floor((x - ox) / cellSize);
  const r = Math.floor((y - oy) / cellSize);
  const dr = r - M.player.r;
  const dc = c - M.player.c;
  if (Math.abs(dr) + Math.abs(dc) !== 1) return;
  if (dr === -1) tryMove(0);
  else if (dc === 1) tryMove(1);
  else if (dr === 1) tryMove(2);
  else if (dc === -1) tryMove(3);
}

function drawMaze(){
  if (!M || !cx) return;
  resizeMazeCanvas();
  const w = cv.clientWidth || 640;
  const h = cv.clientHeight || 480;
  const {rows, cols, path, goal} = M.maze;

  // Clean open background — no maze walls and no outer boundary
  const grad = cx.createLinearGradient(0, 0, w, h);
  grad.addColorStop(0, '#1e164f');
  grad.addColorStop(1, '#0f2847');
  cx.fillStyle = grad;
  cx.fillRect(0, 0, w, h);

  // Reserve room for top HUD/msg and bottom controls
  const padTop = 128;
  const padBot = 78;
  const padSide = 28;
  const availW = Math.max(160, w - padSide * 2);
  const availH = Math.max(160, h - padTop - padBot);
  const cellSize = Math.floor(Math.min(availW / cols, availH / rows));
  const boardW = cellSize * cols;
  const boardH = cellSize * rows;
  const shakeX = M.shake > 0 ? (Math.random() - 0.5) * 10 * (M.shake / 0.25) : 0;
  const shakeY = M.shake > 0 ? (Math.random() - 0.5) * 10 * (M.shake / 0.25) : 0;
  const ox = Math.floor((w - boardW) / 2 + shakeX);
  const oy = Math.floor(padTop + (availH - boardH) / 2 + shakeY);
  M.layout = {ox, oy, cellSize};

  // Subtle floating dot markers (no borders, no walls) so steps are readable
  for (let r = 0; r < rows; r++){
    for (let c = 0; c < cols; c++){
      const x = ox + c * cellSize;
      const y = oy + r * cellSize;
      const k = keyOf(r, c);
      const pcx = x + cellSize / 2;
      const pcy = y + cellSize / 2;

      if (M.deadEndCells.has(k) || M.wrongCells.has(k)){
        cx.save();
        cx.fillStyle = M.deadEndCells.has(k) ? 'rgba(239, 68, 68, 0.35)' : 'rgba(249, 115, 22, 0.26)';
        cx.beginPath();
        cx.arc(pcx, pcy, cellSize * 0.28, 0, Math.PI * 2);
        cx.fill();
        cx.strokeStyle = M.deadEndCells.has(k) ? '#fca5a5' : '#fdba74';
        cx.lineWidth = 2.5;
        const d = cellSize * 0.12;
        cx.beginPath();
        cx.moveTo(pcx - d, pcy - d); cx.lineTo(pcx + d, pcy + d);
        cx.moveTo(pcx + d, pcy - d); cx.lineTo(pcx - d, pcy + d);
        cx.stroke();
        cx.restore();
      } else {
        cx.fillStyle = 'rgba(255, 255, 255, 0.18)';
        cx.beginPath();
        cx.arc(pcx, pcy, Math.max(2, cellSize * 0.045), 0, Math.PI * 2);
        cx.fill();
      }
    }
  }

  // Player walked trail (glowing cyan path as they navigate from memory)
  if (M.trail.length > 1){
    cx.save();
    cx.strokeStyle = 'rgba(56, 189, 248, 0.72)';
    cx.lineWidth = Math.max(5, cellSize * 0.18);
    cx.lineCap = 'round';
    cx.lineJoin = 'round';
    cx.beginPath();
    M.trail.forEach((p, i) => {
      const px = ox + (p.c + 0.5) * cellSize;
      const py = oy + (p.r + 0.5) * cellSize;
      if (i === 0) cx.moveTo(px, py);
      else cx.lineTo(px, py);
    });
    cx.stroke();
    cx.restore();
  }

  // During 5-second memorize phase: show ONLY the glowing DFS solution path (no boundary/walls)
  if (M.phase === 'memorize'){
    const pulse = 0.72 + Math.sin(performance.now() * 0.01) * 0.22;
    cx.save();
    cx.strokeStyle = `rgba(250, 204, 21, ${pulse})`;
    cx.lineWidth = Math.max(7, cellSize * 0.26);
    cx.lineCap = 'round';
    cx.lineJoin = 'round';
    cx.shadowColor = '#facc15';
    cx.shadowBlur = 16;
    cx.beginPath();
    path.forEach((n, i) => {
      const px = ox + (n.c + 0.5) * cellSize;
      const py = oy + (n.r + 0.5) * cellSize;
      if (i === 0) cx.moveTo(px, py);
      else cx.lineTo(px, py);
    });
    cx.stroke();
    cx.restore();
  }

  // Start beacon
  const sx = ox + 0.5 * cellSize;
  const sy = oy + 0.5 * cellSize;
  cx.save();
  cx.fillStyle = 'rgba(56, 189, 248, 0.35)';
  cx.beginPath();
  cx.arc(sx, sy, cellSize * 0.3, 0, Math.PI * 2);
  cx.fill();
  cx.restore();

  // Goal beacon (Exit)
  const gx = ox + (goal.c + 0.5) * cellSize;
  const gy = oy + (goal.r + 0.5) * cellSize;
  cx.save();
  cx.fillStyle = '#22c55e';
  cx.shadowColor = '#22c55e';
  cx.shadowBlur = 12;
  cx.beginPath();
  cx.arc(gx, gy, cellSize * 0.3, 0, Math.PI * 2);
  cx.fill();
  cx.shadowBlur = 0;
  cx.fillStyle = '#052e16';
  cx.font = `800 ${Math.max(10, Math.round(cellSize * 0.26))}px Outfit, sans-serif`;
  cx.textAlign = 'center';
  cx.textBaseline = 'middle';
  cx.fillText('EXIT', gx, gy + 1);
  cx.restore();

  // Player marker
  const px = ox + (M.player.c + 0.5) * cellSize;
  const py = oy + (M.player.r + 0.5) * cellSize;
  cx.save();
  cx.fillStyle = '#38bdf8';
  cx.shadowColor = '#38bdf8';
  cx.shadowBlur = 12;
  cx.beginPath();
  cx.arc(px, py, cellSize * 0.28, 0, Math.PI * 2);
  cx.fill();
  cx.fillStyle = '#ffffff';
  cx.beginPath();
  cx.arc(px, py, cellSize * 0.12, 0, Math.PI * 2);
  cx.fill();
  cx.restore();

  // Memorize countdown bar
  if (M.phase === 'memorize'){
    const pct = Math.max(0, Math.min(1, M.memLeft / MEMORIZE_SECONDS));
    cx.fillStyle = 'rgba(255,255,255,0.18)';
    cx.fillRect(ox, oy + boardH + 14, boardW, 6);
    cx.fillStyle = '#facc15';
    cx.fillRect(ox, oy + boardH + 14, boardW * pct, 6);
  }

  // Floating feedback flash (-2s / -3s / CLEARED!)
  if (M.flash && M.flash.t > 0){
    cx.save();
    cx.globalAlpha = Math.min(1, M.flash.t * 1.4);
    cx.font = '800 34px Bungee, Outfit, sans-serif';
    cx.fillStyle = M.flash.color;
    cx.textAlign = 'center';
    cx.shadowColor = '#000';
    cx.shadowBlur = 10;
    cx.fillText(M.flash.text, ox + boardW / 2, oy + boardH / 2 - (1 - M.flash.t) * 28);
    cx.restore();
  }
}

function update(dt){
  if (!M) return;
  if (M.shake > 0) M.shake = Math.max(0, M.shake - dt);
  if (M.flash){ M.flash.t -= dt; if (M.flash.t <= 0) M.flash = null; }

  if (!M.paused && !M.over){
    if (M.phase === 'memorize'){
      M.memLeft -= dt;
      $('msg').textContent = `Maze #${M.cleared + 1}: Memorize the glowing path! (${Math.max(1, Math.ceil(M.memLeft))}s)`;
      if (M.memLeft <= 0) startPlayPhase();
    } else {
      M.timeLeft -= dt;
      M.activeTime += dt;
      if (M.timeLeft <= 0){
        M.timeLeft = 0;
        drawMaze();
        finish();
        return;
      }
    }
    updateHUD();
  }
  drawMaze();
}

function finish(){
  if (!M || M.over) return;
  M.over = true;
  M.paused = true;
  const m = M;
  const score = Math.max(0, m.cleared * 250 - m.mistakes * 25);
  const timeTaken = Math.min(TOTAL_TIME, m.activeTime).toFixed(1);

  profile.mazeBest = Math.max(score, profile.mazeBest || 0);
  profile.mazeClearedBest = Math.max(m.cleared, profile.mazeClearedBest || 0);
  profile.xp += Math.round(score / 6) + m.cleared * 20;
  profile.coins += m.cleared * 20;
  save();

  if (window.DSA_API && DSA_API.state.online && m.sid){
    DSA_API.mazeOp({session_id: m.sid, operation: 'complete'}).then(() => DSA_API.submitScore('maze', m.sid));
  }

  beep(660, 0.2);
  modal(
    '⏱ Time Up — Memory Maze',
    `Final Score: ${score}  (Best: ${profile.mazeBest})\n\n` +
    `Mazes Completed: ${m.cleared}  (Best: ${profile.mazeClearedBest})\n` +
    `Time Taken: ${timeTaken}s\n` +
    `Mistakes (wrong turns & dead ends): ${m.mistakes}\n` +
    `+${m.cleared * 20} coins`,
    [['Play again', () => startMaze()], ['Dashboard', hub]]
  );
}

function pause(){
  if (!M || M.over) return;
  M.paused = true;
  modal('Paused', 'Memory Maze timer is paused.', [
    ['Resume', () => { if (M) M.paused = false; }],
    ['Restart', () => startMaze()],
    ['Dashboard', hub]
  ]);
}

window.stopMaze = () => {
  M = null;
  if (cv) cv.hidden = true;
};

window.startMaze = () => {
  $('menu').hidden = true;
  $('game').hidden = $('panel').hidden = false;
  ensureCanvas();
  cv.hidden = false;
  resize();
  resizeMazeCanvas();

  M = {
    timeLeft: TOTAL_TIME,
    activeTime: 0,
    memLeft: MEMORIZE_SECONDS,
    phase: 'memorize',
    cleared: 0,
    mistakes: 0,
    paused: true,
    over: false,
    maze: null,
    player: {r: 0, c: 0},
    trail: [],
    wrongCells: new Set(),
    deadEndCells: new Set(),
    lastSig: '',
    flash: null,
    shake: 0,
    layout: null,
    sid: null
  };

  $('pt').textContent = 'Binary Tree · DFS · Backtracking';
  $('log').innerHTML = '';
  $('ctl').innerHTML =
    `<button data-mz="skip">Hide &amp; Start Now (Space)</button>` +
    `<button data-mz="u">↑</button>` +
    `<button data-mz="l">←</button>` +
    `<button data-mz="d">↓</button>` +
    `<button data-mz="r">→</button>` +
    `<button data-mz="pause">Pause (Esc)</button>`;

  loadNewMaze();
  if (window.DSA_API && DSA_API.state.online){
    DSA_API.mazeOp({operation: 'init'}).then(r => {
      if (M && r.ok && r.data && r.data.session_id){
        M.sid = r.data.session_id;
        if (r.data.maze) applyServerMaze(r.data.maze);
      }
    });
  }
  drawMaze();
  tick = update;

  modal(
    'Memory Maze',
    'Clear as many hidden mazes as possible in 60 seconds!\n\n' +
    '• No walls or outer boundary — memorize the glowing DFS path shown for 5 seconds.\n' +
    '• Then the path hides — navigate with Arrow keys or WASD (or click adjacent dots).\n' +
    '• Wrong turns mark ✕ and cost -2s; dead ends cost -3s. Backtrack and reach EXIT!',
    [['Start', () => { if (M) M.paused = false; }]]
  );
};

document.addEventListener('click', e => {
  const b = e.target.closest && e.target.closest('#ctl [data-mz]');
  if (!b || !M) return;
  b.blur();
  const k = b.dataset.mz;
  if (k === 'skip') startPlayPhase();
  else if (k === 'u') tryMove(0);
  else if (k === 'r') tryMove(1);
  else if (k === 'd') tryMove(2);
  else if (k === 'l') tryMove(3);
  else if (k === 'pause') pause();
});

addEventListener('keydown', e => {
  if (!M || M.paused || M.over || !$('modal').hidden) return;
  const k = e.key.toLowerCase();
  if (k === 'arrowup' || k === 'w'){ e.preventDefault(); tryMove(0); }
  else if (k === 'arrowright' || k === 'd'){ e.preventDefault(); tryMove(1); }
  else if (k === 'arrowdown' || k === 's'){ e.preventDefault(); tryMove(2); }
  else if (k === 'arrowleft' || k === 'a'){ e.preventDefault(); tryMove(3); }
  else if ((k === ' ' || k === 'enter') && M.phase === 'memorize'){ e.preventDefault(); startPlayPhase(); }
  else if (k === 'escape'){ e.preventDefault(); pause(); }
});
})();
