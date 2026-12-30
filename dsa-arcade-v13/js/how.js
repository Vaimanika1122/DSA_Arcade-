// "How It Works" guide: explains the real data structure, algorithm,
// game-loop flow, and real-world game usage behind each DSA Arcade experience.
(()=>{
const GUIDES={
  stack:{
    title:'Tower Tumble',
    badge:'Stack (Jenga · LIFO)',
    summary:'A Jenga-style 3D tower with 3 alternating wooden blocks per layer. Every move updates the live Stack Operations panel with POP (remove), PUSH (place), and PEEK (view top).',
    mechanics:'Click any block below the topmost / incomplete layers to POP it from the tower, drag it onto a glowing slot on top to PUSH it, and use PEEK to inspect the top block. Removing key supports wobbles and collapses the tower!',
    flow:[
      'Click a valid lower block → POP removes it and logs O(1) removal',
      'Stability engine evaluates support count & center-of-mass tilt per layer',
      'Drag the removed block to the top layer → ghost slot highlights valid placement',
      'Release / PUSH places it onto the stack and awards points + layer bonus',
      'If a layer empties or tips too far → physics collapse triggers GAME OVER'
    ],
    ops:[
      ['POP (remove)', 'O(1)'],
      ['PUSH (place)', 'O(1)'],
      ['PEEK (view top)', 'O(1)'],
      ['Locked top layers', 'Jenga rule']
    ],
    realGames:[
      'Physics balance & stacking games (Jenga, Tricky Towers, Tumblestone)',
      'Undo / Redo history & screen/dialog stacks in editors and RPGs',
      'Backtracking & DFS traversal in maze/puzzle engines'
    ],
    takeaway:'Stack operations (PUSH, POP, PEEK) stay O(1) because the panel always tracks the top reference — while the 3D tower makes you think about structural balance before popping.'
  },
  queue:{
    title:'Sushi Rush',
    badge:'Circular Queue (FIFO)',
    summary:'Customers line up in a fixed-capacity ring buffer. FRONT tracks who gets served next and REAR tracks where the newest customer joins — wrapping around with modulo (%).',
    mechanics:'Orders prepare in real time while patience ticks down. If someone runs out of patience in the middle, their ticket stays marked ✗ until it reaches FRONT — visually demonstrating head-of-line blocking.',
    flow:[
      'Timer spawns a customer → enqueue() at (rear + 1) % cap',
      'Each frame: patience drains; angry customers get marked gone (✗)',
      'Prepare & Serve → peek() then dequeue() at front',
      '3D sync: characters walk to queue slot index, chef animates & bell rings',
      'Score: combo & quick-serve bonuses validated on the C backend'
    ],
    ops:[
      ['enqueue()', 'O(1)'],
      ['dequeue()', 'O(1)'],
      ['front / rear', 'O(1)'],
      ['Cancel middle', 'Deferred to FRONT']
    ],
    realGames:[
      'Multiplayer matchmaking queues (first ready players get matched first)',
      'Input buffering in fighting & action games (save button presses in order)',
      'Turn order, sound-event & network packet queues'
    ],
    takeaway:'Using modulo wrap-around (% cap) lets a fixed array behave like an infinite conveyor belt without shifting everyone forward after every serve.'
  },
  'linked-list':{
    title:'Train Station Panic',
    badge:'Singly Linked List',
    summary:'Each carriage is a heap-style node holding a number (data) and a yellow arrow (next pointer). The train on the track is drawn by walking HEAD → next → next → NULL.',
    mechanics:'Follow station missions to attach or remove carriages at the front, end, or a specific index, inspect every node (traverse), search for a passenger ID, or reverse the entire list in place.',
    flow:[
      'Input: operation + optional index/value',
      'Step generator yields one C statement at a time (TEMP/CUR highlight)',
      'Pointers rewire: newNode->next = cur->next; cur->next = newNode',
      '3D sync: carriages glide into chain order & yellow NEXT arrows rotate',
      'Finale: once linked, all carriages couple & depart from HEAD to NULL'
    ],
    ops:[
      ['insertFront', 'O(1)'],
      ['deleteFront', 'O(1)'],
      ['insert/delete at pos', 'O(n)'],
      ['traverse / search / reverse', 'O(n)']
    ],
    realGames:[
      'Classic Snake body segments (head inserts, tail drops or grows)',
      'Dynamic particle & bullet pools before recycling',
      'Playlist / quest-step / waypoint chains where mid-insertion matters'
    ],
    takeaway:'You pay O(n) to walk to an index because there is no random access like an array — in exchange, rewiring pointers at HEAD or a known node is O(1) with zero shifting.'
  },
  maze:{
    title:'Memory Maze',
    badge:'Binary Trees · DFS · Backtracking',
    summary:'Every 2D maze is generated as a connected spanning tree using DFS with Backtracking, giving exactly one unique path from Start to EXIT plus branching dead ends.',
    mechanics:'No visible walls and no outer boundary. Each maze shows its glowing DFS path for 5 seconds, then hides it — navigate with Arrow keys or WASD from memory. Wrong turns mark ✕ and cost -2s; dead ends cost -3s!',
    flow:[
      'DFS carves a loop-free tree of cells & tracks parent/child decision forks',
      'dfsSolve() finds the unique Start → EXIT path and glows it for 5s (no walls)',
      'Path hides — valid steps push onto your live DFS visit stack & light your trail',
      'Wrong turn or dead end marks ✕, deducts time (-2s / -3s), and triggers BACKTRACK',
      'Reaching EXIT immediately generates a new random maze until the 60s timer ends'
    ],
    ops:[
      ['Maze carving', 'DFS · O(V + E)'],
      ['Path solving', 'DFS · O(V + E)'],
      ['Wrong turn', '-2s · Backtrack'],
      ['Dead end', '-3s · Leaf node']
    ],
    realGames:[
      'Procedural dungeon & roguelike level generation (Spelunky, Binding of Isaac)',
      'Enemy/NPC path exploration & maze-solving AI',
      'Branching dialogue & skill-tree navigation backed by tree structures'
    ],
    takeaway:'Because a spanning-tree maze has zero loops, there is always one unique path between any two cells — and backtracking is simply popping back up the DFS stack to the last fork.'
  },
  runner:{
    title:'DSA Runner',
    badge:'Endless Decision-Gate Runner',
    summary:'A single fast lane-based 3D runner that cycles seamlessly between Binary Search (< / = / >) and Bubble Sort (SWAP / KEEP) gates while you dodge, jump, and slide.',
    mechanics:'Switch lanes with A/D or Arrows, jump with Space, slide with Down. Solve each algorithm gate before you collide with it — solving switches to the next algorithm and speeds up the run!',
    flow:[
      '60 FPS loop scrolls road stripes, obstacles, coins & decision gates toward you',
      'Collision checks fire gate(lane) on the live Binary Search or Bubble Sort state',
      'Side panel updates the live array & highlights the exact executed line',
      'Solving a challenge scores +150, raises speed & alternates algorithms',
      '3 lives — hitting an obstacle or wrong gate triggers Game Over with your best score'
    ],
    ops:[
      ['Binary Search gates', '<  =  >  O(log n)'],
      ['Bubble Sort gates', 'SWAP vs KEEP'],
      ['Obstacles', 'Jump / Slide'],
      ['High score', 'Saved locally']
    ],
    realGames:[
      'Endless runners (Subway Surfers / Temple Run lane + Z-scroll loop)',
      'Decision-gate arcade games that turn logic checks into reflex choices',
      'Live debug overlays used by game devs to inspect state while playing'
    ],
    takeaway:'Instead of pressing "Next" to watch an algorithm run, DSA Runner makes you compute the right comparison in real time before you reach the gate.'
  }
};

function esc(s){
  return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

function detectCurrent(){
  const pt=(document.getElementById('pt')||{}).textContent||'';
  const t=pt.toLowerCase();
  if(t.includes('stack'))return 'stack';
  if(t.includes('queue'))return 'queue';
  if(t.includes('linked'))return 'linked-list';
  if(t.includes('binary')||t.includes('dfs')||t.includes('maze'))return 'maze';
  return 'stack';
}

function pauseIfPlaying(){
  const ctl=document.getElementById('ctl');
  const menu=document.getElementById('menu');
  if(!menu||!menu.hidden||!ctl)return;
  const btn=[...ctl.querySelectorAll('button')].find(b=>/pause/i.test(b.textContent));
  if(btn&&document.getElementById('modal').hidden)btn.click();
}

function open(id){
  const g=GUIDES[id]||GUIDES.stack;
  const html=
    `<div class="how-body">`+
      `<div class="how-badge">${esc(g.badge)}</div>`+
      `<p class="how-summary">${esc(g.summary)}</p>`+
      `<div class="how-sec"><h4>🎮 What happens in the game</h4><p>${esc(g.mechanics)}</p></div>`+
      `<div class="how-sec"><h4>⚙️ Under the hood (input → state → 3D)</h4><ol class="how-flow">${g.flow.map(x=>`<li>${esc(x)}</li>`).join('')}</ol></div>`+
      `<div class="how-sec"><h4>⏱️ Time complexity & operations</h4><div class="how-pills">${g.ops.map(([n,c])=>`<span><b>${esc(n)}</b> ${esc(c)}</span>`).join('')}</div></div>`+
      `<div class="how-sec"><h4>🕹️ Real games that use this</h4><ul>${g.realGames.map(x=>`<li>${esc(x)}</li>`).join('')}</ul></div>`+
      `<div class="how-take"><b>Key takeaway:</b> ${esc(g.takeaway)}</div>`+
    `</div>`;

  const box=document.querySelector('#modal>div');
  if(box)box.classList.add('wide');
  const buttons=id==='runner'
    ? [['Play Runner',()=>{location.href='runner/index.html'}],['Close',()=>{if(box)box.classList.remove('wide')}]]
    : [['Got it',()=>{if(box)box.classList.remove('wide')}]];

  if(typeof modal==='function'){
    modal('🔍 How It Works — '+g.title,'',buttons);
    const mp=document.getElementById('mp');
    if(mp)mp.innerHTML=html;
  }
}

function injectPanelButton(){
  const panel=document.getElementById('panel');
  if(!panel||document.getElementById('how-btn'))return;
  const btn=document.createElement('button');
  btn.id='how-btn';
  btn.type='button';
  btn.textContent='🔍 How this game works';
  btn.onclick=()=>{
    const id=detectCurrent();
    open(id);
  };
  const pt=document.getElementById('pt');
  if(pt&&pt.nextSibling)panel.insertBefore(btn,pt.nextSibling);
  else panel.prepend(btn);
}

// Keep modal width clean when any other modal opens
function watchModal(){
  const m=document.getElementById('modal');
  const box=document.querySelector('#modal>div');
  if(!m||!box)return;
  new MutationObserver(()=>{
    if(m.hidden)box.classList.remove('wide');
  }).observe(m,{attributes:true,attributeFilter:['hidden']});
}

window.DSA_HOW={GUIDES,open,detectCurrent,pauseIfPlaying};

if(document.readyState==='loading'){
  document.addEventListener('DOMContentLoaded',()=>{injectPanelButton();watchModal()});
}else{
  injectPanelButton();
  watchModal();
}
})();
