// Ball Sort puzzle powered by strict Stack operations (push, pop, peek, isEmpty, isFull, size).
// Each tube is a Stack(4), and Undo history is a Stack(256).
// Completing a level displays "Mission Successful!" and advances to harder levels (+colours, +tubes).
(()=>{
const MAX_COLORS = 8;
const MAX_TUBES = 10;
const TUBE_CAP = 4;
const UNDO_CAP = 256;

const PALETTE = [
  { name: 'Coral',  fill: '#ff5d73', light: '#ffb3bf', dark: '#9f1239' },
  { name: 'Sky',    fill: '#38bdf8', light: '#bae6fd', dark: '#0369a1' },
  { name: 'Mint',   fill: '#34d399', light: '#a7f3d0', dark: '#065f46' },
  { name: 'Gold',   fill: '#facc15', light: '#fef08a', dark: '#a16207' },
  { name: 'Violet', fill: '#a78bfa', light: '#ddd6fe', dark: '#5b21b6' },
  { name: 'Orange', fill: '#fb923c', light: '#fed7aa', dark: '#9a3412' },
  { name: 'Pink',   fill: '#f472b6', light: '#fbcfe8', dark: '#9d174d' },
  { name: 'Lime',   fill: '#a3e635', light: '#d9f99d', dark: '#3f6212' }
];

function colorsForLevel(levelNum) {
  return Math.min(MAX_COLORS, Math.max(4, 3 + levelNum));
}

// Pure game-logic class (exportable for automated Node testing)
class BallSortEngine {
  constructor(StackCtor = (typeof Stack !== 'undefined' ? Stack : null)) {
    this.StackCtor = StackCtor;
    this.tubes = [];
    for (let i = 0; i < MAX_TUBES; i++) {
      this.tubes.push(new StackCtor(TUBE_CAP));
    }
    this.undoStack = new StackCtor(UNDO_CAP);
    this.levelNum = 1;
    this.numColors = colorsForLevel(1);
    this.numTubes = this.numColors + 2;
    this.moves = 0;
    this.undos = 0;
    this.invalidMoves = 0;
    this.totalScore = 0;
    this.won = false;
  }

  activeTubes() {
    return this.tubes.slice(0, this.numTubes);
  }

  // Check if a tube is empty or full with a single colour using ONLY Stack methods
  isTubeComplete(tube) {
    if (tube.isEmpty()) return true;
    if (!tube.isFull()) return false;
    const temp = new this.StackCtor(TUBE_CAP);
    const first = tube.peek();
    let uniform = true;
    while (!tube.isEmpty()) {
      const b = tube.pop();
      if (b !== first) uniform = false;
      temp.push(b);
    }
    while (!temp.isEmpty()) {
      tube.push(temp.pop());
    }
    return uniform;
  }

  completeTubeCount() {
    let done = 0;
    for (let i = 0; i < this.numTubes; i++) {
      const t = this.tubes[i];
      if (!t.isEmpty() && this.isTubeComplete(t)) done++;
    }
    return done;
  }

  isWon() {
    for (let i = 0; i < this.numTubes; i++) {
      if (!this.isTubeComplete(this.tubes[i])) return false;
    }
    return true;
  }

  startLevel(levelNum = 1, customPool = null) {
    this.levelNum = Math.max(1, levelNum);
    this.numColors = colorsForLevel(this.levelNum);
    this.numTubes = this.numColors + 2; // Always 2 empty helper tubes

    for (let i = 0; i < MAX_TUBES; i++) {
      this.tubes[i].clear();
    }
    this.undoStack.clear();
    this.moves = 0;
    this.undos = 0;
    this.invalidMoves = 0;
    this.won = false;

    const totalBalls = this.numColors * TUBE_CAP;
    const pool = [];
    if (Array.isArray(customPool) && customPool.length === totalBalls) {
      for (const c of customPool) pool.push(c);
    } else {
      for (let c = 0; c < this.numColors; c++) {
        for (let n = 0; n < TUBE_CAP; n++) pool.push(c);
      }
    }

    let tries = 0;
    do {
      if (!customPool) {
        for (let i = pool.length - 1; i > 0; i--) {
          const j = (Math.random() * (i + 1)) | 0;
          const tmp = pool[i];
          pool[i] = pool[j];
          pool[j] = tmp;
        }
      }
      for (let i = 0; i < this.numTubes; i++) this.tubes[i].clear();
      let idx = 0;
      for (let i = 0; i < this.numColors; i++) {
        for (let n = 0; n < TUBE_CAP; n++) {
          this.tubes[i].push(pool[idx++]);
        }
      }
      tries++;
    } while (!customPool && this.isWon() && tries < 10);
  }

  newGame(customPool = null) {
    this.totalScore = 0;
    this.startLevel(1, customPool);
  }

  nextLevel() {
    this.startLevel(this.levelNum + 1);
  }

  move(from, to) {
    if (from < 0 || from >= this.numTubes || to < 0 || to >= this.numTubes) {
      this.invalidMoves++;
      return { ok: false, status: 'invalid_tube', message: 'Invalid tube index.' };
    }
    if (from === to) {
      return { ok: false, status: 'same_tube', message: 'Pick a different tube.' };
    }
    const src = this.tubes[from];
    const dst = this.tubes[to];

    if (src.isEmpty()) {
      this.invalidMoves++;
      return { ok: false, status: 'empty_source', message: `T${from + 1}.isEmpty() == true` };
    }
    if (dst.isFull()) {
      this.invalidMoves++;
      return { ok: false, status: 'tube_full', message: `T${to + 1}.isFull() == true` };
    }

    const topSrc = src.peek();
    if (!dst.isEmpty()) {
      const topDst = dst.peek();
      if (topDst !== topSrc) {
        this.invalidMoves++;
        return {
          ok: false,
          status: 'color_mismatch',
          message: `Mismatch: T${from + 1}.peek() (${PALETTE[topSrc].name}) != T${to + 1}.peek() (${PALETTE[topDst].name})`
        };
      }
    }

    const ball = src.pop();
    dst.push(ball);
    this.undoStack.push({ from, to, color: ball });
    this.moves++;
    this.won = this.isWon();

    return {
      ok: true,
      status: this.won ? 'won' : 'ok',
      won: this.won,
      ball,
      from,
      to,
      message: `T${from + 1}.pop() → ${PALETTE[ball].name}, T${to + 1}.push(${PALETTE[ball].name})`
    };
  }

  undo() {
    if (this.undoStack.isEmpty()) {
      return { ok: false, status: 'undo_empty', message: 'Undo stack is empty (isEmpty == true).' };
    }
    const rec = this.undoStack.pop();
    const ball = this.tubes[rec.to].pop();
    this.tubes[rec.from].push(ball);
    this.undos++;
    this.won = false;
    return {
      ok: true,
      status: 'ok',
      ball,
      from: rec.to,
      to: rec.from,
      message: `UNDO: T${rec.to + 1}.pop() → T${rec.from + 1}.push(${PALETTE[ball].name})`
    };
  }

  syncFromServer(data) {
    if (!data || !Array.isArray(data.tubes)) return;
    if (typeof data.level_num === 'number') this.levelNum = data.level_num;
    if (typeof data.num_colors === 'number') this.numColors = data.num_colors;
    this.numTubes = data.tubes.length;
    for (let i = 0; i < MAX_TUBES; i++) {
      this.tubes[i].clear();
      if (i < data.tubes.length) {
        for (const b of data.tubes[i]) this.tubes[i].push(b);
      }
    }
  }

  computeLevelScore() {
    const base = 800 + this.levelNum * 250;
    return Math.max(100, base - this.moves * 12 - this.undos * 8 - this.invalidMoves * 5);
  }
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { BallSortEngine, colorsForLevel, TUBE_CAP, PALETTE };
  return;
}

// ---------------- Browser UI + 2D Canvas Renderer ----------------
let B = null;
let cv = null;
let cx = null;

function ensureCanvas() {
  if (cv && cv.parentNode) return cv;
  cv = document.createElement('canvas');
  cv.id = 'ballsort-c';
  cv.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:none;cursor:pointer;';
  const stage = $('stage');
  const game = $('game');
  if (stage && game) stage.insertBefore(cv, game);
  else if (stage) stage.appendChild(cv);
  cx = cv.getContext('2d');
  cv.addEventListener('pointerdown', onCanvasClick);
  return cv;
}

function resizeCanvas() {
  if (!cv) return;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = cv.clientWidth || 640;
  const h = cv.clientHeight || 480;
  if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) {
    cv.width = Math.round(w * dpr);
    cv.height = Math.round(h * dpr);
  }
  cx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

function addLog(text) {
  const ul = $('log');
  if (!ul) return;
  const li = document.createElement('li');
  li.textContent = text;
  ul.prepend(li);
  while (ul.children.length > 7) ul.lastChild.remove();
}

function updateHUD() {
  if (!B) return;
  const e = B.engine;
  const vals = [
    `Lv ${e.levelNum}`,
    `Sorted ${e.completeTubeCount()}/${e.numColors}`,
    `Moves ${e.moves}`,
    `Undo ${e.undoStack.size()}`,
    `Score ${e.totalScore}`
  ];
  $('hud').innerHTML = vals.map(v => `<span>${v}</span>`).join('');
}

function updatePanel(opText, codeKey, whyText) {
  if (!B) return;
  const e = B.engine;

  $('viz').className = 'q';
  $('viz').innerHTML = e.activeTubes().map((t, i) => {
    const snap = t.items();
    const pills = snap.slice().reverse().map(c =>
      `<span style="display:inline-block;width:11px;height:11px;border-radius:50%;background:${PALETTE[c].fill};margin:1px;border:1px solid #fff6"></span>`
    ).join('');
    const sel = B.selected === i ? ' head' : '';
    const done = (!t.isEmpty() && e.isTubeComplete(t)) ? ' style="border-color:#4ade80"' : '';
    return `<div class="slot${sel}"${done}><small>T${i + 1} (${t.size()}/${TUBE_CAP})</small><div>${pills || '–'}</div><em>${t.isEmpty() ? 'EMPTY' : t.isFull() ? 'FULL' : 'TOP:' + PALETTE[t.peek()].name}</em></div>`;
  }).join('');

  const srcTag = B.sid ? ' [C backend]' : ' [local]';
  $('state').textContent =
    `${opText}${srcTag}\n` +
    `Level ${e.levelNum} (${e.numColors} colours, ${e.numTubes} tubes)\n` +
    `Moves: ${e.moves}   Undos: ${e.undos}   Invalid: ${e.invalidMoves}\n` +
    `Undo Stack size: ${e.undoStack.size()}   Total score: ${e.totalScore}\n` +
    `Stack push / pop / peek: O(1)`;

  if (codeKey && C_CODE[codeKey]) $('code').textContent = C_CODE[codeKey];
  if (whyText) $('why').textContent = whyText;
  if (opText) addLog(opText);
  updateHUD();
}

// Automatically use 1 row for <=7 tubes, or 2 balanced rows for 8-10 tubes
function tubeRect(i, total, w, h) {
  const twoRows = total > 7;
  const rows = twoRows ? 2 : 1;
  const row0Count = twoRows ? Math.ceil(total / 2) : total;
  const rowIdx = twoRows && i >= row0Count ? 1 : 0;
  const colIdx = rowIdx === 0 ? i : i - row0Count;
  const colsInRow = rowIdx === 0 ? row0Count : (total - row0Count);

  const gap = Math.max(10, Math.min(24, w * 0.022));
  const maxTubeW = Math.min(76, (w - 56 - gap * (row0Count - 1)) / row0Count);
  const tubeW = Math.max(40, maxTubeW);
  const availH = h - 220;
  const ballR = twoRows
    ? Math.min((tubeW - 14) / 2, Math.max(11, (availH / 2 - 58) / 8))
    : Math.min((tubeW - 14) / 2, Math.max(14, availH / 10));
  const tubeH = ballR * 2 * TUBE_CAP + 24;

  const totalRowW = colsInRow * tubeW + (colsInRow - 1) * gap;
  const startX = (w - totalRowW) / 2;
  const rowGap = 54;
  const totalStackH = rows * tubeH + (rows - 1) * rowGap;
  const startY = Math.max(132, (h - totalStackH) / 2 + 12);

  return {
    x: startX + colIdx * (tubeW + gap),
    y: startY + rowIdx * (tubeH + rowGap),
    w: tubeW,
    h: tubeH,
    ballR
  };
}

function ballCenterInTube(rect, levelIdx) {
  return {
    x: rect.x + rect.w / 2,
    y: rect.y + rect.h - 12 - rect.ballR - levelIdx * (rect.ballR * 2 + 2)
  };
}

function drawBall(x, y, r, colorIdx) {
  const p = PALETTE[colorIdx];
  const g = cx.createRadialGradient(x - r * 0.3, y - r * 0.35, r * 0.15, x, y, r);
  g.addColorStop(0, p.light);
  g.addColorStop(0.55, p.fill);
  g.addColorStop(1, p.dark);
  cx.save();
  cx.fillStyle = g;
  cx.beginPath();
  cx.arc(x, y, r, 0, Math.PI * 2);
  cx.fill();
  cx.strokeStyle = 'rgba(255,255,255,0.35)';
  cx.lineWidth = 1.5;
  cx.stroke();
  cx.restore();
}

function draw() {
  if (!B || !cx) return;
  resizeCanvas();
  const w = cv.clientWidth || 640;
  const h = cv.clientHeight || 480;
  const e = B.engine;

  const bg = cx.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, '#2a165e');
  bg.addColorStop(1, '#12264f');
  cx.fillStyle = bg;
  cx.fillRect(0, 0, w, h);

  const shakeX = B.shake > 0 ? (Math.random() - 0.5) * 10 * (B.shake / 0.25) : 0;

  B.rects = [];
  for (let i = 0; i < e.numTubes; i++) {
    const r = tubeRect(i, e.numTubes, w, h);
    r.x += shakeX;
    B.rects.push(r);

    const tube = e.tubes[i];
    const snap = tube.items();
    const isSel = B.selected === i;
    const isDone = !tube.isEmpty() && e.isTubeComplete(tube);

    cx.save();
    cx.fillStyle = isSel ? 'rgba(250, 204, 21, 0.14)' : 'rgba(255, 255, 255, 0.08)';
    cx.strokeStyle = isDone ? '#4ade80' : isSel ? '#ffc83d' : 'rgba(255, 255, 255, 0.45)';
    cx.lineWidth = isSel || isDone ? 3.5 : 2.5;
    const rad = r.w / 2;
    cx.beginPath();
    cx.moveTo(r.x, r.y);
    cx.lineTo(r.x, r.y + r.h - rad);
    cx.arc(r.x + rad, r.y + r.h - rad, rad, Math.PI, 0, true);
    cx.lineTo(r.x + r.w, r.y);
    cx.fill();
    cx.stroke();
    cx.beginPath();
    cx.moveTo(r.x - 5, r.y);
    cx.lineTo(r.x + r.w + 5, r.y);
    cx.lineWidth = 4;
    cx.stroke();
    cx.restore();

    const hideTop = B.anim && B.anim.to === i;
    for (let k = 0; k < snap.length; k++) {
      if (hideTop && k === snap.length - 1) continue;
      const isLifted = isSel && k === snap.length - 1 && !B.anim;
      const pos = ballCenterInTube(r, k);
      drawBall(pos.x, isLifted ? r.y - r.ballR - 10 : pos.y, r.ballR, snap[k]);
    }

    cx.save();
    cx.fillStyle = isSel ? '#ffc83d' : 'rgba(255,255,255,0.75)';
    cx.font = '800 13px Outfit, sans-serif';
    cx.textAlign = 'center';
    cx.fillText(`T${i + 1}`, r.x + r.w / 2, r.y + r.h + 20);
    cx.restore();
  }

  if (B.anim) {
    const a = B.anim;
    const p = Math.min(1, a.t / a.dur);
    const ease = p * (2 - p);
    const fromR = B.rects[a.from];
    const toR = B.rects[a.to];
    const startP = { x: fromR.x + fromR.w / 2, y: fromR.y - fromR.ballR - 10 };
    const endP = ballCenterInTube(toR, a.targetIdx);
    const x = startP.x + (endP.x - startP.x) * ease;
    const arcY = Math.min(fromR.y, toR.y) - fromR.ballR * 2;
    const y = (1 - ease) * (1 - ease) * startP.y + 2 * (1 - ease) * ease * arcY + ease * ease * endP.y;
    drawBall(x, y, toR.ballR, a.color);
  }

  for (const p of B.confetti) {
    cx.save();
    cx.fillStyle = p.color;
    cx.fillRect(p.x, p.y, p.sz, p.sz * 0.6);
    cx.restore();
  }
}

function update(dt) {
  if (!B) return;
  if (B.shake > 0) B.shake = Math.max(0, B.shake - dt);
  if (B.anim) {
    B.anim.t += dt;
    if (B.anim.t >= B.anim.dur) B.anim = null;
  }
  for (const p of B.confetti) {
    p.vy += 320 * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
  }
  B.confetti = B.confetti.filter(p => p.y < (cv.clientHeight || 600) + 20);
  draw();
}

function spawnConfetti() {
  const w = (cv && cv.clientWidth) || 640;
  for (let i = 0; i < 75; i++) {
    B.confetti.push({
      x: Math.random() * w,
      y: -10 - Math.random() * 40,
      vx: (Math.random() - 0.5) * 200,
      vy: 40 + Math.random() * 160,
      sz: 6 + Math.random() * 6,
      color: PALETTE[i % B.engine.numColors].fill
    });
  }
}

function onWin() {
  const e = B.engine;
  const levelScore = e.computeLevelScore();
  e.totalScore += levelScore;
  const stars = e.moves <= e.numColors * 5 ? 3 : e.moves <= e.numColors * 8 ? 2 : 1;
  profile.best = profile.best || {};
  profile.stars = profile.stars || {};
  profile.best.play = Math.max(e.totalScore, profile.best.play || 0);
  profile.stars.play = Math.max(stars, profile.stars.play || 0);
  profile.xp += Math.round(levelScore / 8);
  profile.coins += stars * 25;
  save();
  spawnConfetti();
  beep(660, 0.16);
  setTimeout(() => beep(880, 0.25), 140);

  if (window.DSA_API && DSA_API.state.online && B.sid) {
    DSA_API.submitScore('stack', B.sid);
  }

  const nextColors = colorsForLevel(e.levelNum + 1);
  const nextTubes = nextColors + 2;
  B.paused = true;
  modal(
    '🎉 Mission Successful!',
    `Level ${e.levelNum} cleared! ${'⭐'.repeat(stars)}\n\n` +
    `Level Score: +${levelScore}   Total Score: ${e.totalScore}   (Best: ${profile.best.play})\n` +
    `Moves: ${e.moves}   Undos: ${e.undos}   Invalid: ${e.invalidMoves}   +${stars * 25} coins\n\n` +
    `Up next: Level ${e.levelNum + 1} (${nextColors} colours, ${nextTubes} tubes)`,
    [
      ['Next Level →', () => advanceLevel()],
      ['Replay Level', () => restartLevel()],
      ['Dashboard', hub]
    ]
  );
}

function advanceLevel() {
  if (!B) return;
  B.selected = -1;
  B.anim = null;
  B.confetti = [];
  B.paused = false;
  B.engine.nextLevel();
  $('msg').textContent = `Level ${B.engine.levelNum}: Sort ${B.engine.numColors} colours into ${B.engine.numTubes} tubes!`;
  updatePanel(`Level ${B.engine.levelNum} started (${B.engine.numColors} colours)`, 'push', 'Harder level! More colours to sort with the same 2 empty helper tubes.');
  if (window.DSA_API && DSA_API.state.online && B.sid) {
    DSA_API.stackOp({ session_id: B.sid, operation: 'next_level' }).then(r => {
      if (B && r.ok && r.data && Array.isArray(r.data.tubes)) {
        B.engine.syncFromServer(r.data);
        updatePanel(`Level ${B.engine.levelNum} synced [C backend]`, 'push', 'C backend shuffled the next harder level.');
      }
    });
  }
}

function restartLevel() {
  if (!B) return;
  B.selected = -1;
  B.anim = null;
  B.confetti = [];
  B.paused = false;
  const lvl = B.engine.levelNum;
  B.engine.startLevel(lvl);
  $('msg').textContent = `Level ${lvl} restarted! Sort all ${B.engine.numColors} colours.`;
  updatePanel(`Restarted Level ${lvl}`, 'push', 'All tubes reshuffled.');
  if (window.DSA_API && DSA_API.state.online && B.sid) {
    DSA_API.stackOp({ session_id: B.sid, operation: 'reset', level_num: lvl }).then(r => {
      if (B && r.ok && r.data && Array.isArray(r.data.tubes)) {
        B.engine.syncFromServer(r.data);
        updatePanel(`Level ${lvl} synced [C backend]`, 'push', 'C backend reshuffled this level.');
      }
    });
  }
}

function handleTubeClick(idx) {
  if (!B || B.paused || B.anim || B.engine.won) return;
  const e = B.engine;

  if (B.selected === -1) {
    if (e.tubes[idx].isEmpty()) {
      B.shake = 0.2;
      beep(170, 0.14);
      $('msg').textContent = `Tube T${idx + 1} is empty — pick a tube with balls!`;
      updatePanel(`T${idx + 1}.isEmpty() == true`, 'isEmpty', 'Cannot select an empty tube as the source.');
      return;
    }
    B.selected = idx;
    const topColor = PALETTE[e.tubes[idx].peek()].name;
    beep(480, 0.08);
    $('msg').textContent = `Selected T${idx + 1} (top: ${topColor}). Click a destination tube!`;
    updatePanel(`T${idx + 1}.peek() → ${topColor}`, 'peek', `Peeked at the top ball of T${idx + 1} without removing it.`);
    return;
  }

  if (B.selected === idx) {
    B.selected = -1;
    $('msg').textContent = 'Selection cleared. Pick a source tube.';
    updatePanel('Selection cleared', 'peek', 'Nothing popped or pushed.');
    return;
  }

  const from = B.selected;
  B.selected = -1;
  const res = e.move(from, idx);
  if (!res.ok) {
    B.shake = 0.25;
    beep(160, 0.2);
    $('msg').textContent = res.message;
    updatePanel(`INVALID: ${res.message}`, 'move', 'A move is valid only if destination is not full and is empty or matches the top colour.');
    return;
  }

  const didWin = !!(res.won || res.status === 'won' || e.won);
  B.anim = { from, to: idx, color: res.ball, targetIdx: e.tubes[idx].size() - 1, t: 0, dur: 0.2 };
  beep(620, 0.1);
  $('msg').textContent = didWin ? 'Mission Successful!' : res.message;
  updatePanel(res.message, 'move', 'Popped top ball from source Stack and pushed onto destination Stack (O(1)).');

  if (window.DSA_API && DSA_API.state.online && B.sid) {
    DSA_API.stackOp({ session_id: B.sid, operation: 'move', from, to: idx });
  }
  if (didWin) setTimeout(() => { if (B && B.engine.won) onWin(); }, 280);
}

function doUndo() {
  if (!B || B.paused || B.anim) return;
  B.selected = -1;
  const res = B.engine.undo();
  if (!res.ok) {
    B.shake = 0.2;
    beep(170, 0.14);
    $('msg').textContent = res.message;
    updatePanel('UNDO rejected: empty', 'undo', 'The Undo Stack is empty.');
    return;
  }
  B.anim = { from: res.from, to: res.to, color: res.ball, targetIdx: B.engine.tubes[res.to].size() - 1, t: 0, dur: 0.18 };
  beep(360, 0.09);
  $('msg').textContent = res.message;
  updatePanel(res.message, 'undo', 'Popped the last move record from the Undo Stack and reversed it.');
  if (window.DSA_API && DSA_API.state.online && B.sid) {
    DSA_API.stackOp({ session_id: B.sid, operation: 'undo' });
  }
}

function newGame() {
  if (!B) return;
  B.selected = -1;
  B.anim = null;
  B.confetti = [];
  B.paused = false;
  B.engine.newGame();
  $('msg').textContent = `Level 1: Sort 4 colours into 6 tubes!`;
  updatePanel('New Game: Level 1 (4 colours)', 'push', 'Complete each level to unlock harder levels with more colours.');
  if (window.DSA_API && DSA_API.state.online) {
    DSA_API.stackOp({ operation: 'init', session_id: B.sid }).then(r => {
      if (B && r.ok && r.data && Array.isArray(r.data.tubes)) {
        B.sid = r.data.session_id;
        B.engine.syncFromServer(r.data);
        updatePanel('Synced new game [C backend]', 'push', 'C backend initialized Level 1.');
      }
    });
  }
}

function pause() {
  if (!B) return;
  B.paused = true;
  modal('Paused', 'Ball Sort is paused.', [
    ['Resume', () => { if (B) B.paused = false; }],
    ['Replay Level', () => restartLevel()],
    ['New Game (Lv 1)', () => newGame()],
    ['Dashboard', hub]
  ]);
}

function onCanvasClick(e) {
  if (!B || B.paused || !B.rects) return;
  const rect = cv.getBoundingClientRect();
  const x = e.clientX - rect.left;
  const y = e.clientY - rect.top;
  for (let i = 0; i < B.rects.length; i++) {
    const r = B.rects[i];
    if (x >= r.x - 8 && x <= r.x + r.w + 8 && y >= r.y - 44 && y <= r.y + r.h + 26) {
      handleTubeClick(i);
      return;
    }
  }
}

window.stopBallSort = () => {
  B = null;
  if (cv) cv.hidden = true;
};
window.stopTower = window.stopBallSort;

window.startBallSort = () => {
  $('menu').hidden = true;
  $('game').hidden = $('panel').hidden = false;
  ensureCanvas();
  cv.hidden = false;
  resize();
  resizeCanvas();

  B = {
    engine: new BallSortEngine(Stack),
    selected: -1,
    anim: null,
    confetti: [],
    shake: 0,
    rects: [],
    paused: true,
    sid: null
  };
  B.engine.newGame();

  $('pt').textContent = 'Stack (Ball Sort)';
  $('log').innerHTML = '';
  $('ctl').innerHTML =
    `<button data-bs="undo">Undo (U)</button>` +
    `<button data-bs="new">New Game (R)</button>` +
    `<button data-bs="pause">Pause (Esc)</button>`;

  $('msg').textContent = 'Level 1: Select a source tube, then a destination tube.';
  updatePanel('Initialized Level 1 (4 colours)', 'move', 'Each tube is a Stack(4). Undo history is also a Stack.');

  if (window.DSA_API && DSA_API.state.online) {
    DSA_API.stackOp({ operation: 'init' }).then(r => {
      if (B && r.ok && r.data && Array.isArray(r.data.tubes)) {
        B.sid = r.data.session_id;
        B.engine.syncFromServer(r.data);
        updatePanel('Connected to C backend Stack', 'move', 'Moves validate on the C backend via isEmpty, size, peek, pop, and push.');
      }
    });
  }

  tick = update;
  draw();
  modal(
    'Ball Sort',
    'Sort every colour so each non-empty tube is full with a single colour!\n\n• Clear a level to earn Mission Successful! and unlock harder levels with more colours.\n• Click a source tube, then a destination tube (or keys 1–9, 0 for T10).\n• Only the top ball moves — valid only if destination is empty or matches the top colour.',
    [['Play', () => { if (B) B.paused = false; }]]
  );
};
window.startTower = window.startBallSort;

document.addEventListener('click', e => {
  const b = e.target.closest && e.target.closest('#ctl [data-bs]');
  if (!b || !B) return;
  b.blur();
  const k = b.dataset.bs;
  if (k === 'undo') doUndo();
  else if (k === 'new') restartLevel();
  else if (k === 'pause') pause();
});

addEventListener('keydown', e => {
  if (!B || !$('modal').hidden) return;
  const k = e.key.toLowerCase();
  if (k >= '1' && k <= '9') {
    const idx = Number(k) - 1;
    if (idx < B.engine.numTubes) { e.preventDefault(); handleTubeClick(idx); }
  } else if (k === '0' && B.engine.numTubes >= 10) {
    e.preventDefault(); handleTubeClick(9);
  } else if (k === 'u' || (k === 'z' && (e.ctrlKey || e.metaKey))) {
    e.preventDefault(); doUndo();
  } else if (k === 'r') {
    e.preventDefault(); restartLevel();
  } else if (k === 'escape') {
    e.preventDefault(); pause();
  }
});
})();
