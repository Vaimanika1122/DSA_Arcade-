// Sushi Rush: customers live only inside the circular queue
(()=>{
class Queue{
  constructor(cap){this.cap=cap;this.a=Array(cap).fill(null);this.front=0;this.rear=-1;this.size=0}
  isEmpty(){return !this.size}
  isFull(){return this.size===this.cap}
  enqueue(c){if(this.isFull())return false;this.rear=(this.rear+1)%this.cap;this.a[this.rear]=c;this.size++;return true}
  dequeue(){if(this.isEmpty())return null;const c=this.a[this.front];this.a[this.front]=null;this.front=(this.front+1)%this.cap;this.size--;return c}
  getFront(){return this.isEmpty()?null:this.a[this.front]}
  getRear(){return this.isEmpty()?null:this.a[this.rear]}
  displayQueue(){return Array.from({length:this.size},(_,i)=>this.a[(this.front+i)%this.cap])}
}
const CODE={enqueue:'void enqueue(Customer c) {\n  if (size == MAX) {\n    printf("Queue Overflow"); return;\n  }\n  rear = (rear + 1) % MAX;\n  queue[rear] = c;\n  size++;\n}',
 dequeue:'Customer dequeue(void) {\n  if (size == 0) {\n    printf("Queue Underflow"); exit(1);\n  }\n  Customer c = queue[front];\n  front = (front + 1) % MAX;\n  size--;\n  return c;\n}'};
const LV={easy:{time:90,cap:4,every:7,pat:50,target:6,lose:4},medium:{time:120,cap:7,every:5,pat:38,target:12,lose:4},hard:{time:120,cap:8,every:3.2,pat:28,target:18,lose:3}};
const DISH=[['🍣','Salmon'],['🐟','Tuna roll'],['🥑','California roll'],['🥒','Cucumber roll'],['🍱','Platter']];
const TYPES=['Businessman','Student','Girl','Elder','Tourist','Regular','Hoodie','Kimono'],OUT=[0x1e293b,0x2563eb,0xec4899,0x78716c,0xf59e0b,0x16a34a,0x7c3aed,0xdc2626];
const rnd=n=>Math.random()*n|0, slot=i=>[4-i*1.6,.6];
let S=null;
function person(v){const g=group(-11,0,.6),c=OUT[v];
  g.legs=[-.2,.2].map(x=>mesh(box(.22,.7,.25),0x334155,x,.35,0,g));
  mesh(v===2||v===7?cyl(.25,.55,1):cyl(.35,.4,1),c,0,1.2,0,g);mesh(ball(.38),0xf2c29b,0,2.05,0,g);
  mesh(ball(.39),v===3?0xe5e7eb:[0x3f2a1d,0x111827,0x92400e][v%3],0,2.2,-.08,g);
  if(v===0)mesh(box(.12,.6,.05),0xdc2626,0,1.3,.4,g);if(v===1)mesh(box(.6,.7,.3),0xef4444,0,1.3,-.45,g);
  if(v===2)mesh(box(.5,.18,.2),0xf472b6,0,2.6,0,g);if(v===3)mesh(cyl(.05,.05,1.3),0x7c4a21,.6,.65,.2,g);
  if(v===4)mesh(box(.4,.28,.2),0x111827,0,1.3,.45,g);if(v===5)mesh(cyl(.3,.4,.2),0xfacc15,0,2.5,0,g);
  if(v===6)mesh(ball(.45),c,0,2.1,-.2,g);if(v===7)mesh(cyl(.42,.42,.22),0xfacc15,0,1.25,0,g);
  const tag=new THREE.Sprite(new THREE.SpriteMaterial({depthTest:false}));tag.position.y=3.35;tag.scale.set(1.5,1,1);g.add(tag);g.tag=tag;return g}
function bubble(c){const step=Math.ceil(c.p/c.max*20);if(step===c.step)return;c.step=step;
  const cv=document.createElement('canvas');cv.width=192;cv.height=128;const x=cv.getContext('2d');
  x.fillStyle='#fff';x.fillRect(0,0,192,128);x.fillStyle='#1d1a4d';x.textAlign='center';x.font='bold 30px sans-serif';x.fillText(c.id+(step<7?' 😠':''),96,34);x.font='40px sans-serif';x.fillText(c.qty+'× '+DISH[c.d][0],96,84);
  x.fillStyle=step>10?'#22c55e':step>6?'#f59e0b':'#ef4444';x.fillRect(12,102,168*step/20,16);
  const m=c.g.tag.material;if(m.map)m.map.dispose();m.map=new THREE.CanvasTexture(cv);m.needsUpdate=true}
function restaurant(){newScene(0x3b1f3a);const P={chefs:[],plates:[],doors:[]};
  for(let x=-11;x<=11;x+=2)for(let z=-8;z<=8;z+=2)mesh(box(2,.4,2),(x+z)%4?0xd9a066:0xc68b4e,x,-.2,z);
  mesh(box(24,9,.4),0xfbe3c0,0,4.5,-9);for(let x=-11;x<12;x+=2.75)mesh(box(.2,9,.2),0x7c3f1d,x,4.5,-8.7);
  for(const x of[-7,7]){mesh(box(3,2.2,.2),0x9fd8ff,x,5,-8.6);for(let i=0;i<14;i++)mesh(ball(.3),0xffb7d5,x-2+rnd(40)/10,6+rnd(14)/10,-8.3)}
  mesh(box(5,1.2,.3),0x991b1b,0,6.6,-8.6);for(let i=0;i<5;i++)mesh(box(.7,1.1,.2),0xfff7ed,-2+i,4.8,-8.6);
  mesh(cyl(.7,.7,.2,24),0xffffff,3.8,6.5,-8.6).rotation.x=Math.PI/2;mesh(box(.08,.5,.05),0x111111,3.8,6.7,-8.45);
  mesh(box(13,1.3,1.4),0x8b4513,-1,.65,-2.2);mesh(box(13.4,.18,1.7),0xf2c27d,-1,1.4,-2.2);
  mesh(box(1,.7,.8),0x374151,4.6,1.85,-2.2);P.bell=mesh(ball(.28),0xfacc15,3.4,1.7,-1.8);
  P.dish=mesh(cyl(.5,.5,.12),0x0f766e,2.2,1.55,-2);mesh(box(.5,.25,.35),0xfb7185,0,.2,0,P.dish);P.dish.visible=false;
  mesh(box(13,1,1),0x475569,-1,.6,-4.3);
  for(let i=0;i<10;i++){const g=group(-7+i*1.3,1.2,-4.3);mesh(cyl(.45,.45,.1),[0xef4444,0x0ea5e9,0x22c55e][i%3],0,0,0,g);mesh(cyl(.22,.22,.22),0xffffff,0,.15,0,g);mesh(box(.45,.15,.3),[0xfa8072,0xb91c1c,0xf97316,0x4ade80,0xfacc15][i%5],0,.33,0,g);P.plates.push(g)}
  for(const x of[-5,-1,3]){const g=group(x,0,-6);mesh(cyl(.5,.6,2),0xffffff,0,1.4,0,g);mesh(ball(.45),0xf2c29b,0,2.8,0,g);mesh(cyl(.45,.35,.6),0xffffff,0,3.4,0,g);g.hand=mesh(box(.25,.25,.9),0xf2c29b,.4,1.9,.6,g);P.chefs.push(g);
    mesh(box(1.8,.2,.8),0xc08457,x,1.5,-5.3);mesh(cyl(.3,.25,.4),0x92400e,x+.6,1.8,-5.3)}
  for(const x of[-8,-3,2,7]){mesh(cyl(.6,.6,1),0xff5533,x,5.6,-3).material.emissive.set(0xaa2200);mesh(box(.04,2,.04),0x222222,x,7,-3)}
  for(const x of[-9.5,8.5]){mesh(cyl(.5,.35,.9),0x9a3412,x,.45,-3);mesh(ball(.9),0x15803d,x,1.5,-3)}
  for(const z of[-1,2.2])mesh(box(.4,4.2,.4),0x7c3f1d,-10,2.1,z);mesh(box(.5,.5,3.8),0x991b1b,-10,4.3,.6);
  P.doors=[-.2,1.4].map(z=>mesh(box(.12,3.6,1.5),0xf5deb3,-10,1.9,z));
  for(const x of[-4,3,8]){mesh(cyl(1,1,.15),0x8b4513,x,1,5);mesh(cyl(.15,.3,1),0x5b3216,x,.5,5);mesh(cyl(.35,.35,.1),0xffffff,x,1.15,5)}
  return P}
const toast=t=>$('msg').textContent=t;
const ids=()=>'['+S.q.displayQueue().map(c=>c.id+(c.gone?'✗':'')).join(', ')+']';
function panel(op,fn,before,why){const q=S.q;const src=S.sid?' [C backend]':' [offline]';
  $('viz').innerHTML=q.a.map((c,i)=>`<div class="slot${c&&i===q.front?' head':''}${c&&c.gone?' gone':''}"><small>[${i}]</small><b>${c?c.id:'–'}</b><span>${c?DISH[c.d][0]:''}</span><em>${q.size&&i===q.front?'FRONT ':''}${q.size&&i===q.rear?'REAR':''}</em></div>`).join('');
  $('state').textContent=`${op}${src}\nBefore: ${before}\nAfter:  ${ids()}\nFRONT = ${q.front}  REAR = ${q.rear}\nSIZE = ${q.size}  CAPACITY = ${q.cap}\nENQUEUE, DEQUEUE, FRONT: O(1)`;
  $('code').innerHTML=CODE[fn].replace(/\b(void|if|return|Customer)\b/g,'<mark>$1</mark>');$('why').textContent=why;
  const li=document.createElement('li');li.textContent=op;$('log').prepend(li);while($('log').children.length>6)$('log').lastChild.remove()}
function syncQueueFromServer(data){
  if(!S||!data)return;
  if(data.session_id)S.sid=data.session_id;
  if(typeof data.front==='number')S.q.front=data.front;
  if(typeof data.rear==='number')S.q.rear=data.rear;
  if(typeof data.size==='number')S.q.size=data.size;
}
function arrive(){const q=S.q,before=ids();
  if(q.isFull()){
    if(window.DSA_API&&DSA_API.state.online&&S.sid)DSA_API.queueOp({session_id:S.sid,operation:'enqueue',value:999});
    S.lost++;S.combo=0;panel('ENQUEUE rejected: overflow','enqueue',before,'The queue is full, so the new customer is turned away.');toast('Queue full! A customer left.');return}
  const v=rnd(8),numId=++S.n+100,c={id:'C'+numId,numId,type:TYPES[v],d:rnd(S.level==='easy'?3:5),qty:1+rnd(S.level==='easy'?2:3),max:S.L.pat,p:S.L.pat,arrived:S.time,g:person(v)};
  q.enqueue(c);bubble(c);beep(520);toast('NEW CUSTOMER ARRIVED! '+c.type);panel(`ENQUEUE(${c.id})`,'enqueue',before,'A new customer joins at the REAR.');
  if(window.DSA_API&&DSA_API.state.online&&S.sid){
    DSA_API.queueOp({session_id:S.sid,operation:'enqueue',value:numId,label:c.id,dish:c.d,qty:c.qty,type:v}).then(r=>{if(S&&r.ok)syncQueueFromServer(r.data)});
  }}
function leave(c,x){c.g.tag.visible=false;c.g.path=[[c.g.position.x,3.2],[x,3.2]];S.leaving.push(c.g)}
function remove(why,opts){const before=ids(),c=S.q.dequeue();S.cook=null;S.dish.visible=false;
  if(window.DSA_API&&DSA_API.state.online&&S.sid){
    DSA_API.queueOp({session_id:S.sid,operation:'dequeue',cancelled:!!(opts&&opts.cancelled||c.gone),quick:!!(opts&&opts.quick)}).then(r=>{if(S&&r.ok)syncQueueFromServer(r.data)});
  }
  panel(`DEQUEUE() → ${c.id}`,'dequeue',before,why);return c}
function cook(){const c=S.q.getFront();if(!c)return toast('No one is waiting.');if(S.cook)return;
  if(window.DSA_API&&DSA_API.state.online&&S.sid)DSA_API.queueOp({session_id:S.sid,operation:'peek'});
  S.cook={t:1.2+c.qty*.4};toast(`Preparing ${c.qty}× ${DISH[c.d][1]}…`);beep(300)}
function serve(){if(S.q.isEmpty()){
  if(window.DSA_API&&DSA_API.state.online&&S.sid)DSA_API.queueOp({session_id:S.sid,operation:'dequeue'});
  panel('DEQUEUE rejected: underflow','dequeue',ids(),'An empty queue has nothing to remove.');return toast('Queue is empty')}
  if(!S.cook||S.cook.t>0)return toast('Prepare the order first, then serve when the bell rings.');
  const front=S.q.getFront(),quick=front.p/front.max>.6;
  const c=remove('FIFO: the customer who arrived first is served first.',{quick}),gain=c.qty*10+(quick?15:0)+S.combo*5;
  S.combo++;S.served++;S.coins+=gain;leave(c,13);beep(880,.3);toast(`😊 +${gain} coins${quick?' quick bonus!':''}`);
  if(S.served>=S.L.target)finish(true,'Target reached')}
function step(g,dt,to){const dx=to[0]-g.position.x,dz=to[1]-g.position.z,d=Math.hypot(dx,dz),m=Math.min(d,dt*4.5);
  if(d>.05){g.position.x+=dx/d*m;g.position.z+=dz/d*m}const s=d>.05?Math.sin(performance.now()/90)*.5:0;g.legs[0].rotation.x=s;g.legs[1].rotation.x=-s;return d<=.05}
function update(dt,t){const P=S.P;cam.position.set(Math.sin(t*.2)*.6,11,16);cam.lookAt(-1,1.2,-2);if(S.paused)return;
  S.time-=dt;S.next-=dt;if(S.next<=0){arrive();S.next=S.L.every*(.8+Math.random()*.4)}
  S.q.displayQueue().forEach((c,i)=>{if(c.gone)return;step(c.g,dt,slot(i));c.p-=dt;bubble(c);
    if(c.p<=0){c.gone=true;S.lost++;S.combo=0;leave(c,-13);if(i===0){S.cook=null;P.dish.visible=false}beep(160,.4);
      if(window.DSA_API&&DSA_API.state.online&&S.sid)DSA_API.queueOp({session_id:S.sid,operation:'markGone',value:c.numId});
      panel(`CANCEL(${c.id})`,'dequeue',ids(),'Out of patience. A queue cannot delete from the middle, so the ticket is marked ✗ and dequeued when it reaches FRONT.')}});
  if(S.q.getFront()?.gone)remove('A cancelled ticket reached FRONT, so it is removed.',{cancelled:true});
  for(const g of[...S.leaving])if(step(g,dt,g.path[0])){g.path.shift();if(!g.path.length){scene.remove(g);S.leaving.splice(S.leaving.indexOf(g),1)}}
  if(S.cook){const was=S.cook.t;S.cook.t-=dt;if(was>0&&S.cook.t<=0){P.dish.visible=true;beep(1200,.4);toast('🔔 Order ready. Serve!')}}
  P.plates.forEach(p=>{p.position.x+=dt*1.2;if(p.position.x>5.3)p.position.x=-7.6});
  P.chefs.forEach((g,i)=>g.hand.position.y=1.9+Math.abs(Math.sin(t*(S.cook?.t>0?12:2)+i))*.3);
  P.bell.scale.setScalar(S.cook&&S.cook.t<=0?1+Math.sin(t*14)*.2:1);
  const open=Math.hypot(S.q.getRear()?.g.position.x+10||9,0)<2.5;P.doors.forEach((d,i)=>d.position.z+=((i?1.4:-.2)+(open?(i?.9:-.9):0)-d.position.z)*dt*6);
  const h=[`⏱ ${Math.ceil(S.time)}s`,`🍣 Served ${S.served}/${S.L.target}`,`🔥 Combo ×${S.combo}`,`🪙 ${S.coins}`,`😠 Lost ${S.lost}/${S.L.lose}`].map(v=>`<span>${v}</span>`).join('');
  if(h!==S.h)$('hud').innerHTML=S.h=h;
  if(S.lost>=S.L.lose)finish(false,'Too many customers left');else if(S.time<=0)finish(false,'Time is up')}
function finish(win,why){const s=S;S=null;tick=()=>{};const stars=win?Math.max(1,3-s.lost):0,xp=s.served*20+stars*50;
  profile.sushi=profile.sushi||{};profile.sushi[s.level]=Math.max(stars,profile.sushi[s.level]||0);profile.coins+=s.coins;profile.xp+=xp;profile.sushiBest=Math.max(s.coins,profile.sushiBest||0);save();
  if(win&&window.DSA_API&&DSA_API.state.online&&s.sid){
    DSA_API.queueOp({session_id:s.sid,operation:'complete'}).then(()=>DSA_API.submitScore('queue',s.sid));
  }
  modal(win?'🎉 Lunch rush cleared':'Mission failed',`${why}. ${'⭐'.repeat(stars)} Served ${s.served}, lost ${s.lost}, ${s.coins} coins, ${xp} XP. Arrivals: ${s.n}.`,[['Play again',()=>startSushi(s.level)],['Dashboard',hub]])}
function pause(){if(!S||S.paused)return;S.paused=true;modal('Paused','The restaurant is waiting.',[['Resume',()=>S.paused=false],['Restart',()=>startSushi(S.level)],['Dashboard',hub]])}
window.stopSushi=()=>S=null;
window.startSushi=level=>{$('menu').hidden=true;$('game').hidden=$('panel').hidden=false;resize();const L=LV[level],P=restaurant();
  S={level,L,P,dish:P.dish,q:new Queue(L.cap),leaving:[],time:L.time,next:.5,n:0,served:0,lost:0,coins:0,combo:0,paused:true,sid:null};
  if(window.DSA_API&&DSA_API.state.online){
    DSA_API.queueOp({operation:'init',level,capacity:L.cap}).then(r=>{if(S&&r.ok){syncQueueFromServer(r.data);panel('Queue created in C backend','enqueue','[]','First In, First Out: join at REAR, leave from FRONT.')}});
  }
  $('pt').textContent='Circular queue';$('viz').className='q';$('log').innerHTML='';$('hud').innerHTML='';toast('');
  panel('Queue created','enqueue','[]','First In, First Out: join at REAR, leave from FRONT.');tick=update;
  $('ctl').innerHTML=`<button data-s="cook">🔪 Prepare (P)</button><button data-s="serve">🔔 Serve front (Space)</button><button data-s="sound">${profile.mute?'🔇':'🔊'}</button><button data-s="pause">Pause (Esc)</button>`;
  modal('Sushi Rush',`Serve fast, keep the queue moving! Prepare the front order, then serve it. Target: ${L.target} customers. Queue capacity: ${L.cap}.`,[['Open the restaurant',()=>S.paused=false]])};
const run=k=>{if(!S)return;if(k==='pause')return pause();if(k==='sound'){profile.mute=!profile.mute;save();$('ctl').querySelector('[data-s=sound]').textContent=profile.mute?'🔇':'🔊';return}if(!S.paused)k==='cook'?cook():serve()};
$('ctl').addEventListener('click',e=>{const b=e.target.closest('[data-s]');if(b){b.blur();run(b.dataset.s)}});
addEventListener('keydown',e=>{const k={p:'cook',' ':'serve',escape:'pause'}[e.key.toLowerCase()];if(k&&S){e.preventDefault();run(k)}});
$('c').addEventListener('pointerdown',e=>{if(!S||S.paused)return;const r=$('c').getBoundingClientRect(),ray=new THREE.Raycaster();
  ray.setFromCamera({x:(e.clientX-r.left)/r.width*2-1,y:1-(e.clientY-r.top)/r.height*2},cam);
  const i=S.q.displayQueue().findIndex(c=>!c.gone&&ray.intersectObject(c.g,true).length);
  if(i===0)cook();else if(i>0)toast('FIFO: only the FRONT customer can be served.')});
})();
