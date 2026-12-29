// Candy Factory: Bubble, Selection and Insertion sort run as step generators over ONE shared array.
// The 3D candies, pads, arm, panel, counters and C-code highlight are all drawn from that state.
(()=>{
const CODE={
bubble:['void bubbleSort(int arr[], int n) {','  for (int i = 0; i < n - 1; i++) {','    for (int j = 0; j < n - i - 1; j++) {','      if (arr[j] > arr[j + 1]) {','        int temp = arr[j];','        arr[j] = arr[j + 1];','        arr[j + 1] = temp;','      }','    }','  }','}'],
selection:['void selectionSort(int arr[], int n) {','  for (int i = 0; i < n - 1; i++) {','    int minIndex = i;','    for (int j = i + 1; j < n; j++) {','      if (arr[j] < arr[minIndex]) {','        minIndex = j;','      }','    }','    if (minIndex != i) {','      int temp = arr[i];','      arr[i] = arr[minIndex];','      arr[minIndex] = temp;','    }','  }','}'],
insertion:['void insertionSort(int arr[], int n) {','  for (int i = 1; i < n; i++) {','    int key = arr[i];','    int j = i - 1;','    while (j >= 0 && arr[j] > key) {','      arr[j + 1] = arr[j];','      j--;','    }','    arr[j + 1] = key;','  }','}']};
const NAMES={bubble:'Bubble Sort',selection:'Selection Sort',insertion:'Insertion Sort'};
const BIG={bubble:'Best O(n) with early exit (this code: O(n²)) | Average O(n²) | Worst O(n²) | Space O(1) | Stable',selection:'Best, Average, Worst: O(n²) | Space O(1) | Not stable (standard version)',insertion:'Best O(n) | Average O(n²) | Worst O(n²) | Space O(1) | Stable'};
const WHY={bubble:'Bubble Sort compares adjacent elements and swaps them whenever they are in the wrong order. After every pass, the largest unsorted element is in its final place.',selection:'Selection Sort repeatedly finds the smallest element in the unsorted portion and places it at the start of that portion.',insertion:'Insertion Sort builds a sorted section one element at a time: take the key, shift larger elements right, insert the key.'};
const COL={cmp:0xfacc15,key:0xfb923c,act:0x3b82f6,mov:0xef4444,ok:0x22c55e,idle:0x64748b};
const hex=c=>'#'+c.toString(16).padStart(6,'0');
const SPD=[['Normal',1],['Fast',.45],['Slow',1.8]];
const LV={easy:{n:5,delay:.9},medium:{n:6,delay:.65},hard:{n:8,delay:.4}};
const ORDERS=['Chocolate Chaos','The Perfect Rainbow','The Jelly Bean Line','Gummy Rush','Lollipop Lineup','Sprinkle Surprise'];
const rnd=n=>Math.random()*n|0, X=i=>(i-(S.a.length-1)/2)*2.3;
let S=null;

// ---------- algorithms: each yield is one visible step; the array is mutated right before it ----------
const H=(s,line,msg,o={})=>{s.line=[].concat(line);s.msg=msg;s.hl=Object.assign({cmp:[],mov:[],min:-1,key:-1},o);s.log.push(msg)};
const Gen={
*bubble(s){const a=s.a,n=a.length;
 for(let i=0;i<n-1;i++){s.i=i;s.pass=i+1;s.j=null;H(s,1,`Pass ${i+1}: push the largest of the first ${n-i} candies to index ${n-i-1}.`);yield;
  for(let j=0;j<n-i-1;j++){s.j=j;s.cmp++;const x=a[j],y=a[j+1];
   H(s,3,`Compare ${x.v} and ${y.v}: is ${x.v} > ${y.v}?`,{cmp:[j,j+1]});yield;
   if(x.v>y.v){a[j]=y;a[j+1]=x;s.swp++;H(s,[4,5,6],`${x.v} > ${y.v}, so these adjacent candies swap.`,{mov:[j,j+1]})}
   else H(s,3,`${x.v} <= ${y.v}: already in order, no swap needed.`,{cmp:[j,j+1]});yield}
  s.sorted[n-i-1]=true;H(s,8,`Pass ${i+1} done: ${a[n-i-1].v} is in its final place.`);yield}},
*selection(s){const a=s.a,n=a.length;
 for(let i=0;i<n-1;i++){s.i=i;s.pass=i+1;s.min=i;s.j=null;H(s,2,`Pass ${i+1}: assume index ${i} (value ${a[i].v}) is the minimum.`,{min:i});yield;
  for(let j=i+1;j<n;j++){s.j=j;s.cmp++;H(s,4,`Is ${a[j].v} < current minimum ${a[s.min].v}?`,{cmp:[j],min:s.min});yield;
   if(a[j].v<a[s.min].v){s.min=j;H(s,5,`Yes: ${a[j].v} is smaller, so minIndex = ${j}.`,{min:j});yield}}
  s.j=null;const m=s.min;
  if(m!==i){const x=a[i];a[i]=a[m];a[m]=x;s.swp++;H(s,[9,10,11],`Smallest is ${a[i].v}: swap it into index ${i}.`,{mov:[i,m]})}
  else H(s,8,`minIndex equals i: ${a[i].v} is already in the right place, no swap.`,{min:i});yield;
  s.sorted[i]=true}},
*insertion(s){const a=s.a,n=a.length;s.sorted[0]=true;
 for(let i=1;i<n;i++){s.i=i;s.pass=i;const key=a[i];s.key=key;a[i]=null;s.hole=i;let j=i-1;s.j=j;
  H(s,[2,3],`KEY = ${key.v}: lift it out of index ${i} to make room.`,{key:i});yield;
  while(j>=0){s.j=j;s.cmp++;const big=a[j].v>key.v;
   H(s,4,`Is arr[${j}] = ${a[j].v} > key ${key.v}?`,{cmp:[j],key:s.hole});yield;
   if(!big)break;
   a[j+1]=a[j];a[j]=null;s.sorted[j+1]=true;s.hole=j;s.sft++;j--;s.j=j;
   H(s,[5,6],`${a[j+2].v} > ${key.v}: shift ${a[j+2].v} one place right.`,{mov:[j+2],key:s.hole});yield}
  a[j+1]=key;s.key=null;s.hole=-1;s.j=j;for(let k=0;k<=i;k++)s.sorted[k]=true;
  H(s,8,`Insert KEY ${key.v} at index ${j+1}. Sorted section is now ${i+1} candies.`,{mov:[j+1]});yield}}};
const mk=v=>({a:v.map((x,id)=>({v:x,id,k:id%8})),cmp:0,swp:0,sft:0,pass:0,i:null,j:null,min:null,key:null,hole:-1,sorted:[],hl:{cmp:[],mov:[],min:-1,key:-1},line:[],msg:'',log:[]});
const ops=(alg,v)=>{const s=mk(v),g=Gen[alg](s);while(!g.next().done);return s.cmp+s.swp+s.sft};

// ---------- batches ----------
function batch(level){const n=LV[level].n;let v,t=0;
 do{if(level==='easy'){const p=[1,2,3,4,5,6,7,8,9];v=[];while(v.length<n)v.push(p.splice(rnd(p.length),1)[0])}
  else if(level==='medium')v=Array.from({length:n},()=>1+rnd(9));
  else{const m=rnd(3);v=Array.from({length:n},(_,i)=>m===1?n-i:i+1);if(m===0)v=Array.from({length:n},()=>1+rnd(12));if(m===2){const k=rnd(n-1);[v[k],v[k+1]]=[v[k+1],v[k]]}}
 }while(v.every((x,i)=>!i||v[i-1]<=x)&&++t<20);return v}

// ---------- 3D candies ----------
const PAL=[0xff4d6d,0xffb703,0x38bdf8,0xa855f7,0x7b3f00,0xef4444,0xfacc15,0xf472b6];
function lab(t,bg,fg,w,h,cw=256,ch=96){const c=document.createElement('canvas');c.width=cw;c.height=ch;const x=c.getContext('2d');x.fillStyle=bg;x.fillRect(0,0,cw,ch);x.fillStyle=fg;x.font=`bold ${ch*.6|0}px sans-serif`;x.textAlign='center';x.fillText(t,cw/2,ch*.72,cw-16);
 const s=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(c),depthTest:false}));s.scale.set(w,h,1);scene.add(s);return s}
function numTag(v){const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d');x.fillStyle='#fff';x.beginPath();x.arc(64,64,58,0,7);x.fill();x.lineWidth=8;x.strokeStyle='#1d1a4d';x.stroke();x.fillStyle='#1d1a4d';x.font='bold 74px sans-serif';x.textAlign='center';x.fillText(v,64,88);
 const s=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(c),depthTest:false}));s.scale.set(.95,.95,1);return s}
function candy(c,x){const g=group(x,0,0),col=PAL[c.k],m=(geo,co,px,py,pz)=>mesh(geo,co,px,py,pz,g);
 [()=>{m(ball(.55),col,0,1,0);m(cyl(.06,.06,1),0xffffff,0,.4,0);m(new THREE.TorusGeometry(.5,.07,6,16),0xffffff,0,1,0)},
  ()=>{m(ball(.5),col,0,.65,0);m(ball(.35),col,0,1.3,0);for(const s of[-.25,.25])m(ball(.14),col,s,1.6,0)},
  ()=>{m(ball(.5),col,0,.5,0).scale.set(1.5,.9,.9)},
  ()=>{m(cyl(.38,.38,.9),col,0,.5,0).rotation.z=Math.PI/2;for(const s of[-1,1])m(cyl(.5,.05,.4),0xffffff,s*.65,.5,0).rotation.z=s*Math.PI/2},
  ()=>{m(box(1.2,.55,.9),col,0,.3,0);for(const s of[-.3,.3])m(box(.4,.12,.6),0x9a5b2a,s,.62,0)},
  ()=>{m(cyl(.13,.13,1.3),0xffffff,0,.65,0);m(new THREE.TorusGeometry(.3,.13,8,12,Math.PI),col,.3,1.3,0)},
  ()=>{m(cyl(.65,.65,.35,5),col,0,.7,0).rotation.x=Math.PI/2;m(ball(.2),0xffffff,0,.7,.2)},
  ()=>{m(new THREE.TorusGeometry(.5,.16,8,20),col,0,.75,0);m(new THREE.TorusGeometry(.3,.12,8,16),0x38bdf8,0,.75,0)}][c.k]();
 const t=numTag(c.v);t.position.y=2.2;g.add(t);scene.add(g);return g}

function factory(){newScene(0xffd9ec);const P={stripes:[],gears:[],decor:[]};
 mesh(box(90,1,60),0xf5e1ef,0,-1.5,0);mesh(box(70,18,.5),0xffeaf4,0,7,-14);
 for(const x of[-18,-6,6,18]){mesh(box(5,5,.2),0x9fe3ff,x,8,-13.7);mesh(box(5.4,.3,.3),0xff6fa8,x,10.6,-13.6);mesh(box(.2,5,.3),0xff6fa8,x,8,-13.6)}
 lab('CANDY FACTORY','#be185d','#fff',9,2.6,512,150).position.set(0,13.3,-13);
 for(const x of[-23,23]){mesh(cyl(2.2,2.2,8,20),x<0?0xf472b6:0x38bdf8,x,2.5,-10);mesh(ball(2.2),x<0?0xf472b6:0x38bdf8,x,6.5,-10);mesh(cyl(.3,.3,1.6),0x94a3b8,x,-.6,-8)}
 mesh(cyl(.3,.3,46),0x94a3b8,0,12,-12.5).rotation.z=Math.PI/2;
 for(const [x,y] of[[-14,6],[-9,9],[11,6],[16,9]]){const g=mesh(cyl(1.2,1.2,.4,6),0xfacc15,x,y,-13.3);g.rotation.x=Math.PI/2;P.gears.push(g)}
 for(const x of[-15,-5,5,15])mesh(box(5,.3,.8),0xfffbe6,x,15,0).material.emissive.set(0xfff3b0);
 mesh(box(24,.6,3.6),0x334155,0,-.3,0);for(const z of[-1.9,1.9])mesh(box(24,.5,.2),0xfacc15,0,.1,z);
 for(const x of[-11,-4,4,11])mesh(box(.5,1.3,3),0x64748b,x,-1.1,0);
 for(const x of[-12,12])mesh(cyl(.4,.4,3.4),0x94a3b8,x,-.1,0).rotation.x=Math.PI/2;
 for(let i=0;i<24;i++)P.stripes.push(mesh(box(.5,.04,3.2),0x1e293b,i-12,.03,0));
 mesh(box(24,.5,2.4),0x475569,0,-.2,-7);
 for(let i=0;i<5;i++)P.decor.push(mesh(ball(.4),PAL[i],-12+i*5,.4,-7));
 mesh(box(5.5,5.5,5.5),0x38bdf8,16.5,2.2,0);mesh(box(.3,2.4,3),0x0f172a,13.6,1.4,0);mesh(box(5.8,.5,5.8),0xe11d48,16.5,5.3,0);
 lab('PACK','#0f172a','#fde047',3,1,256,96).position.set(13.4,4.4,0);P.lamp=mesh(ball(.45),0xef4444,16.5,6.1,0);
 for(let i=0;i<4;i++)mesh(box(1.4,1.2,1.4),0xc08457,20+(i%2)*1.6,-.3+(i>>1)*1.3,2);
 for(const y of[0,2.2,4.4])mesh(box(8,.2,1.6),0x7c3f1d,-20,y,-12);
 for(let i=0;i<6;i++)mesh(box(1.1,1,1),PAL[i],-23+i*1.3,.6,-12);
 for(const [x,c] of[[-14,0x2563eb],[9,0xdb2777]]){const w=group(x,-.5,7);mesh(cyl(.4,.55,1.4),c,0,.7,0,w);mesh(ball(.4),0xf2c29b,0,1.7,0,w);mesh(cyl(.4,.4,.3),0xffffff,0,2.15,0,w)}
 const r=group(-17,.3,4);mesh(box(1.2,1.2,1.2),0x94a3b8,0,.6,0,r);mesh(box(.8,.6,.8),0x22d3ee,0,1.5,0,r);P.robot=r;
 const arm=group(0,8,0);mesh(box(26,.5,.7),0x64748b,0,0,0,scene).position.set(0,8.4,-.4);mesh(box(1.6,.9,1.2),0xfacc15,0,0,0,arm);P.shaft=mesh(box(.22,1,.22),0xcbd5e1,0,-.5,0,arm);P.hand=mesh(box(1.1,.35,.9),0xef4444,0,-1,0,arm);P.arm=arm;
 return P}

// ---------- game state and panel ----------
const st=i=>{const h=S.hl;return h.mov.includes(i)?'mov':(i===h.min||i===h.key)?'key':h.cmp.includes(i)?'cmp':S.sorted[i]?'ok':i===S.j?'act':'idle'};
const tx=a=>'['+a.map(c=>c?c.v:'_').join(', ')+']';
const goal=()=>S.target; // target shown in the panel, computed by running the real insertion sort on a throwaway copy
function fill(v){if(S.objs)S.objs.forEach(o=>scene.remove(o));
 Object.assign(S,mk(v),{init:v,gen:null,started:false,done:false,auto:false,time:0,wait:0,objs:[]});
 {const t=mk(v),g=Gen.insertion(t);while(!g.next().done);S.target=tx(t.a)}S.cs=S.a.slice();S.cs.forEach((c,i)=>{c.g=candy(c,X(i));S.objs.push(c.g)});
 S.pads=v.map((_,i)=>{const p=mesh(cyl(1,1,.08,20),COL.idle,X(i),.1,0);S.objs.push(p);return p});
 $('log').innerHTML='';H(S,[],`Batch ready: ${tx(S.a)}. Pick an algorithm, then press Next step or Auto sort.`);S.log=[];render();btns()}
function render(){const h=S.hl,n=S.a.length,alg=S.alg,fx=x=>x==null?'-':x;
 $('viz').innerHTML=S.a.map((c,i)=>{const s=st(i),tag={mov:'MOVING',key:alg==='selection'?'MIN':'KEY',cmp:'COMPARE',ok:'SORTED',act:'ACTIVE',idle:''}[s],col=COL[s];
  return `<div class="ab" style="background:${hex(col)};color:${s==='cmp'?'#111':'#fff'}"><small>[${i}]</small><b>${c?c.v:'·'}</b><em>${tag}</em></div>`}).join('')+(S.key?`<div class="ab" style="background:${hex(COL.key)}"><small>key</small><b>${S.key.v}</b><em>LIFTED</em></div>`:'');
 const a=S.a,v={bubble:`i=${fx(S.i)} j=${fx(S.j)} arr[j]=${S.j!=null&&a[S.j]?a[S.j].v:'-'} arr[j+1]=${S.j!=null&&a[S.j+1]?a[S.j+1].v:'-'}`,selection:`i=${fx(S.i)} j=${fx(S.j)} minIndex=${fx(S.min)} arr[minIndex]=${S.min!=null&&a[S.min]?a[S.min].v:'-'}`,insertion:`i=${fx(S.i)} j=${fx(S.j)} key=${S.key?S.key.v:'-'}`}[alg];
 $('state').textContent=`${NAMES[alg]}  |  Pass ${S.pass}\n${v}\nArray:  ${tx(S.a)}\nTarget: ${goal()}\nComparisons ${S.cmp}   Swaps ${S.swp}   Shifts ${S.sft}\nSorted: ${S.sorted.filter(Boolean).length}/${n}   Unsorted: ${n-S.sorted.filter(Boolean).length}\n${BIG[alg]}`;
 $('code').innerHTML=CODE[alg].map((l,i)=>`<div class="${S.line.includes(i)?'on':''}">${l.replace(/</g,'&lt;').replace(/>/g,'&gt;')}</div>`).join('');
 $('why').textContent=(S.msg?S.msg+'  ':'')+'\n'+WHY[alg];
 $('log').innerHTML=S.log.slice(-7).reverse().map(t=>`<li>${t}</li>`).join('');
 $('msg').textContent=S.flashT>0?S.flash:S.started&&!S.done?S.msg:`ORDER #${String(S.order).padStart(3,'0')}: ${ORDERS[S.order%ORDERS.length].toUpperCase()}. Sort ${n} candies ascending. Required: ${goal()}`}
const say=t=>{S.flash=t;S.flashT=4;render()};
function btns(){$('ctl').innerHTML=['bubble','selection','insertion'].map(a=>`<button data-f="${a}" ${S.alg===a?'class="need"':''}>${NAMES[a]}</button>`).join('')+
 `<button data-f="next">Next step (N)</button><button data-f="auto">${S.auto?'Stop auto (A)':'Auto sort (A)'}</button><button data-f="reset">Reset batch (R)</button><button data-f="new">Start production</button><button data-f="pack">Package candies (P)</button><button data-f="speed">Speed: ${SPD[S.spd||0][0]}</button><button data-f="learn">Learn</button><button data-f="sound">${profile.mute?'🔇':'🔊'}</button><button data-f="pause">Pause (Esc)</button>`}
function step(){if(!S||S.paused||S.over)return;if(S.done)return say('Already sorted! Press Package candies (P).');
 if(!S.gen){S.gen=Gen[S.alg](S);S.started=true}
 const r=S.gen.next();
 if(r.done){S.done=true;S.auto=false;S.a.forEach((_,i)=>S.sorted[i]=true);S.hl={cmp:[],mov:[],min:-1,key:-1};S.line=[CODE[S.alg].length-1];S.msg='The algorithm finished. Package the batch!';S.log.push(S.msg);beep(880,.3);btns()}
 else beep(S.hl.mov.length?330:520,.08);
 render()}
function pack(){if(!S||S.paused||S.over)return;const a=S.a,bad=[];
 for(let i=0;i<a.length-1;i++)if(!a[i]||!a[i+1]||a[i].v>a[i+1].v)bad.push(`[${i}] and [${i+1}]`);
 if(bad.length||!S.done){beep(150,.4);const m=bad.length?`Packaging machine refused the batch. Out of order at ${bad.join(', ')}.`:'Let the sorting algorithm finish before packaging.';S.log.push(m);say(m);return}
 const mine=S.cmp+S.swp+S.sft,best=Math.min(...Object.keys(Gen).map(k=>ops(k,S.init))),stars=mine<=best?3:mine<=best*1.5?2:1,xp=50+stars*30,coins=stars*25;
 S.over=true;S.auto=false;S.P.lamp.material.color.set(0x22c55e);for(let i=0;i<50;i++){const m=mesh(box(.2,.2,.05),PAL[i%8],16.5,6,0);m.userData.v=[Math.random()*8-2,6+Math.random()*6,Math.random()*6-3];S.conf.push(m);S.objs.push(m)}
 profile.candy=profile.candy||{};profile.candy[S.level]=Math.max(stars,profile.candy[S.level]||0);profile.xp+=xp;profile.coins+=coins;save();beep(660,.2);setTimeout(()=>beep(990,.5),200);
 const lv=S.level,sec=Math.round(S.time);
 modal('🍬 BATCH SUCCESSFULLY SORTED!',`${'⭐'.repeat(stars)} ${NAMES[S.alg]}\nStart: ${tx(S.init.map(v=>({v})))}\nFinal: ${tx(S.a)}\nComparisons ${S.cmp}, swaps ${S.swp}, shifts ${S.sft} (total ${mine}; cheapest algorithm for this batch: ${best})\nTime ${sec}s. +${xp} XP, +${coins} coins.\n${BIG[S.alg]}`,[['Next batch',()=>startCandy(lv)],['Dashboard',hub]])}
function setAlg(a){if(S.alg===a)return;S.alg=a;fill(S.init);beep(440,.1)}
function pause(){if(!S||S.paused||S.over)return;S.paused=true;modal('Paused','The factory is waiting.',[['Resume',()=>S.paused=false],['Restart',()=>startCandy(S.level)],['Dashboard',hub]])}
function learn(){S.paused=true;modal('Learn sorting','Comparison: one test of two values. Swap: two candies exchange places. Shift: one candy slides one slot to make room.\nBubble: swaps neighbours, biggest sinks to the end each pass.\nSelection: finds the minimum, then swaps it to the front.\nInsertion: lifts a KEY, shifts bigger candies right, drops the key in.\n\nBest / Average / Worst / Space / Stable\nBubble: O(n) optimized / O(n²) / O(n²) / O(1) / Yes\nSelection: O(n²) / O(n²) / O(n²) / O(1) / No\nInsertion: O(n) / O(n²) / O(n²) / O(1) / Yes\nStable means equal values keep their original order.',[['Back to the factory',()=>S.paused=false]])}

function update(dt,t){const P=S.P,h=S.hl;if(S.flashT>0){S.flashT-=dt;if(S.flashT<=0)render()}if(!S.paused&&!S.over&&!S.done&&S.started)S.time+=dt;
 if(S.auto&&!S.paused&&!S.over){S.wait-=dt;if(S.wait<=0){step();S.wait=LV[S.level].delay*SPD[S.spd||0][1]}}
 const mv=S.paused?0:1;P.stripes.forEach(b=>{b.position.x+=dt*1.2*mv;if(b.position.x>12)b.position.x-=24});
 P.decor.forEach(d=>{d.position.x+=dt*mv;if(d.position.x>12)d.position.x=-12});P.gears.forEach((g,i)=>g.rotation.z+=dt*(i%2?1:-1));P.robot.position.y=.3+Math.abs(Math.sin(t*3))*.2;
 S.cs.forEach(c=>{let i=S.a.indexOf(c);const key=i<0;if(key)i=Math.max(S.hole,0);const g=c.g,k=Math.min(1,dt*9);
  const ty=key?2.6:h.mov.includes(i)?1.5:h.cmp.includes(i)?.5+Math.abs(Math.sin(t*8))*.15:0;
  g.position.x+=(X(i)-g.position.x)*k;g.position.y+=(ty-g.position.y)*k;g.rotation.y=Math.sin(t*2+c.id)*.3});
 S.pads.forEach((p,i)=>{const c=COL[st(i)];p.material.color.set(c);p.material.emissive.set(c);p.material.emissiveIntensity=.35;p.position.x=X(i)});
 const mi=h.min>=0&&S.alg==='selection'?h.min:h.key>=0?h.key:-1;S.tag.visible=mi>=0;if(mi>=0){S.tag.position.set(X(mi),3.4,0);if(S.tagFor!==(S.alg==='selection'))retag()}
 const pts=h.mov.length?h.mov:h.cmp.length?h.cmp:mi>=0?[mi]:[],ax=pts.length?pts.reduce((s,i)=>s+X(i),0)/pts.length:0;
 P.arm.position.x+=(ax-P.arm.position.x)*Math.min(1,dt*5);const L=h.mov.length||h.key>=0?5.2:3.6;P.L=(P.L||3.6)+(L-(P.L||3.6))*Math.min(1,dt*6);
 P.shaft.scale.y=P.L;P.shaft.position.y=-P.L/2;P.hand.position.y=-P.L;P.cx=(P.cx||0)+(ax*.3-(P.cx||0))*Math.min(1,dt*2);
 cam.position.set(P.cx,9.5,pts.length?16.5:19.5);cam.lookAt(P.cx*.6,1.8,0);
 for(const m of[...S.conf]){const v=m.userData.v;v[1]-=18*dt;m.position.x+=v[0]*dt;m.position.y+=v[1]*dt;m.position.z+=v[2]*dt;m.rotation.x+=dt*6;if(m.position.y<-1){scene.remove(m);S.conf.splice(S.conf.indexOf(m),1)}}
 const hud=[`⏱ ${Math.round(S.time)}s`,NAMES[S.alg],`Pass ${S.pass}`,`Compares ${S.cmp}`,`Swaps ${S.swp}`,`Shifts ${S.sft}`,`Lv ${1+(profile.xp/500|0)}`,`${profile.coins} 🪙`].map(v=>`<span>${v}</span>`).join('');if(hud!==S.h)$('hud').innerHTML=S.h=hud}
function retag(){S.tagFor=S.alg==='selection';scene.remove(S.tag);S.tag=lab(S.tagFor?'MIN ▼':'KEY ▼','#ea580c','#fff',1.8,.7)}

window.stopCandy=()=>S=null;
window.startCandy=level=>{$('menu').hidden=true;$('game').hidden=$('panel').hidden=false;resize();
 const P=factory();S={level,alg:'bubble',P,paused:true,over:false,conf:[],order:1+rnd(40),h:'',objs:null};S.tag=lab('KEY ▼','#ea580c','#fff',1.8,.7);S.tag.visible=false;
 fill(batch(level));$('pt').textContent='Array of candies';$('viz').className='cf';tick=(dt,t)=>{if(!S)return;try{update(dt,t)}catch(e){console.error(e);$('msg').textContent='Display error: '+e.message}};
 modal('Candy Factory','Sort the sweetness! Each candy is an array element. Choose Bubble, Selection or Insertion sort, then press Next step or Auto sort and watch the real algorithm run. Package the batch only when it is sorted. Fewer operations earn more stars, so choose your algorithm wisely.',[['Start production',()=>S.paused=false]])};
const run=k=>{if(!S||S.over&&k!=='sound')return;
 if(k==='pause')return pause();if(k==='learn'&&!S.paused)return learn();if(S.paused)return;
 if(k==='sound'){profile.mute=!profile.mute;save();return btns()}
 if(k==='next'){S.auto=false;btns();step()}else if(k==='auto'){S.auto=!S.auto&&!S.done;S.wait=0;btns();say(S.auto?'Auto sort running. Press A to stop.':'Auto sort stopped.')}
 else if(k==='speed'){S.spd=((S.spd||0)+1)%3;btns();say('Auto speed: '+SPD[S.spd][0])}else if(k==='reset'){fill(S.init);say('Batch reset to '+tx(S.a))}else if(k==='new'){fill(batch(S.level));say('New batch: '+tx(S.a))}else if(k==='pack')pack();else if(Gen[k])setAlg(k)};
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('#ctl [data-f]');if(b&&S){b.blur();try{run(b.dataset.f)}catch(err){console.error(err);$('msg').textContent='Error: '+err.message}}},true);
addEventListener('keydown',e=>{const k={n:'next',a:'auto',r:'reset',p:'pack',escape:'pause'}[e.key.toLowerCase()];if(k&&S&&$('modal').hidden){e.preventDefault();run(k)}});
})();
