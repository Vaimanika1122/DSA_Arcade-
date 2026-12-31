// Single unified DSA Runner game (no multi-world picker, no difficulty levels).
const $=id=>document.getElementById(id), R=new THREE.WebGLRenderer({canvas:$('c'),antialias:true});
R.setPixelRatio(Math.min(devicePixelRatio,2)); R.shadowMap.enabled=true;
const scene=new THREE.Scene(), cam=new THREE.PerspectiveCamera(62,1,.1,200);
const resize=()=>{R.setSize(innerWidth,innerHeight);cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix()};
addEventListener('resize',resize); resize();
scene.add(new THREE.HemisphereLight(0xffffff,0x443355,.85));
const sun=new THREE.DirectionalLight(0xfff0d0,.8); sun.position.set(8,16,6); sun.castShadow=true; scene.add(sun);
const mat=c=>new THREE.MeshStandardMaterial({color:c,roughness:.7,flatShading:true});
function mesh(g,c,x=0,y=0,z=0,p=scene){const m=new THREE.Mesh(g,mat(c));m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;p.add(m);return m}
const box=(w,h,d)=>new THREE.BoxGeometry(w,h,d), cyl=(a,b,h,n=8)=>new THREE.CylinderGeometry(a,b,h,n), ball=r=>new THREE.IcosahedronGeometry(r,1);
const road=mesh(box(7,1,200),0x888888,0,-.5,-80), land=mesh(box(120,1,200),0x444444,0,-1,-80);
const stripes=[]; for(let i=0;i<40;i++) for(const x of[-1.1,1.1]) stripes.push(mesh(box(.12,.02,2),0xfff3c4,x,.02,-i*4));
// hero
const hero=new THREE.Group(); scene.add(hero);
mesh(box(.8,.9,.45),0x2563eb,0,1.35,0,hero); mesh(ball(.34),0xf2b48c,0,2.12,0,hero); mesh(cyl(.3,.36,.2),0xdc2626,0,2.4,0,hero); mesh(box(.55,.6,.25),0x92400e,0,1.4,.35,hero);
const limb=(x,y,c,len)=>{const g=new THREE.Group();g.position.set(x,y,0);mesh(box(.24,len,.26),c,0,-len/2,0,g);hero.add(g);return g};
const legs=[limb(-.22,.9,0x1e293b,.9),limb(.22,.9,0x1e293b,.9)], arms=[limb(-.55,1.75,0xf2b48c,.75),limb(.55,1.75,0xf2b48c,.75)];

let things=[],slide=0,coins=0,gems=0,phase=null,phaseIdx=0,mode='pause',lane=1,y=0,vy=0,speed=12,score=0,lives=3,solved=0,next=0,rows=0,runnerSid=null;
function label(text,color){const c=document.createElement('canvas');c.width=256;c.height=128;const x=c.getContext('2d');
  x.fillStyle=color;x.fillRect(0,0,256,128);x.fillStyle='#fff';x.font='800 '+(text.length>2?64:96)+'px sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText(text,128,68);
  return new THREE.CanvasTexture(c)}
function add(type,l,z=-75){const g=new THREE.Group();g.position.set((l-1)*2.2,0,z);scene.add(g);things.push({g,type,l});return g}
function spawn(){
  rows++;
  if(rows%3===0){const g=add('gate',1);
    phase.gates.forEach((t,i)=>{if(!t)return;const x=(i-1)*2.2;mesh(box(.15,3.4,.3),0xffffff,x-1,1.7,0,g);mesh(box(.15,3.4,.3),0xffffff,x+1,1.7,0,g);
      const s=new THREE.Mesh(new THREE.PlaneGeometry(2,1),new THREE.MeshBasicMaterial({map:label(t,'#5b21b6')}));s.position.set(x,3.5,0);g.add(s)});return}
  const l=rnd(3);
  if(Math.random()<.55){
    if(Math.random()<.35){const g=add('bar',l);mesh(box(2,.6,.5),0xef4444,0,2,0,g);for(const x of[-1,1])mesh(box(.14,2.3,.14),0xffffff,x,1.15,0,g)}
    else obstacle(phase.id,add('rock',l))}
  const c=(l+1+rnd(2))%3; for(let i=0;i<3;i++){const g=add('coin',c,-75-i*2);mesh(cyl(.35,.35,.1,16),0xffd21f,0,1,0,g).rotation.x=Math.PI/2}
}
const log=t=>{const li=document.createElement('li');li.textContent=t;$('log').prepend(li);while($('log').children.length>5)$('log').lastChild.remove()};
function draw(line){
  $('dsname').textContent=phase.ds+(runnerSid?' [C backend]':'');
  $('big').textContent=phase.big;
  $('viz').innerHTML=phase.view().map(([v,c,s])=>`<span class="${c}">${v}<small>${s??''}</small></span>`).join('');
  $('code').innerHTML=phase.code.map((t,i)=>`<div class="${i===line?'on':''}">${t.replace(/</g,'&lt;')}</div>`).join('');
  $('ask').textContent=phase.ask();
  hud();
}
const get=k=>{try{return +localStorage.getItem(k)||0}catch(e){return 0}}, put=(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}};
const best=()=>get('dsa_runner_best');
const hud=()=>$('stats').textContent=`🪙 ${coins}  💎 ${gems}  Score ${score}  Best ${best()}  ${'❤️'.repeat(Math.max(0,lives))}`;
function toast(t){const d=document.createElement('div');d.className='toast';d.textContent=t;document.body.append(d);setTimeout(()=>d.remove(),900)}
function loadPhase(idx){
  phaseIdx=idx%WORLDS.length;
  phase=WORLDS[phaseIdx].make();
  theme(phase);
  draw(-1);
}
function syncPhaseFromServer(data){
  if(!data||!Array.isArray(data.array))return;
  if(data.session_id)runnerSid=data.session_id;
  if(data.phase==='search'){
    phase=WORLDS[0].make();
    phase.arr=data.array.slice();
    phase.lo=data.lo;
    phase.hi=data.hi;
    phase.t=data.target;
    phaseIdx=0;
  }else if(data.phase==='sort'){
    phase=WORLDS[1].make();
    phase.a=data.array.slice();
    phase.i=data.i;
    phase.end=data.end;
    phaseIdx=1;
  }
  theme(phase);
  draw(-1);
}
function applyGate(chosenLane){
  const r=phase.gate(chosenLane);
  if(window.DSA_API&&DSA_API.state.online&&runnerSid){
    DSA_API.runnerOp({session_id:runnerSid,operation:'gate',lane:chosenLane}).then(res=>{
      if(res.ok&&res.data&&res.data.solved){
        syncPhaseFromServer(res.data);
      }
    });
  }
  apply(r);
}
function apply(r){
  if(r.good){solved++;score+=150;gems++;toast('💎 +150')}
  if(r.bad){lives--;toast('✖ -1 life')}
  $('op').textContent=r.op;
  log(r.op);
  if(lives<=0)return end('Out of lives');
  if(r.solved){
    speed=Math.min(22,speed+0.8);
    toast(phase.id==='search'?'Next: Bubble Sort!':'Next: Binary Search!');
    if(!(window.DSA_API&&DSA_API.state.online&&runnerSid))loadPhase(phaseIdx+1);
    $('op').textContent=r.op+' → Switched!';
  }else{
    draw(r.line);
  }
}
function modal(h,p,ok,fn){$('mh').textContent=h;$('mp').textContent=p;$('ok').textContent=ok;$('ok').onclick=()=>{$('modal').hidden=true;fn()};$('modal').hidden=false;$('ok').focus()}
function end(why){
  mode='over';
  if(window.DSA_API&&DSA_API.state.online&&runnerSid){
    const sid=runnerSid;
    const op=why.includes('obstacle')?'hit':'complete';
    DSA_API.runnerOp({session_id:sid,operation:op}).then(()=>DSA_API.submitScore('runner',sid));
  }
  if(score>best())put('dsa_runner_best',score);
  put('dsa_coins',get('dsa_coins')+coins);
  modal('Game Over',`${why}. Score: ${score}  |  Best: ${best()}  |  Solved: ${solved}  |  Coins: ${coins}`,'Play again',()=>start(false));
}
const clear=()=>{things.forEach(t=>scene.remove(t.g));things=[]};
function start(showIntro){
  clear();
  score=solved=rows=next=coins=gems=slide=0;
  lives=3;lane=1;y=vy=0;speed=12;runnerSid=null;
  $('op').textContent='';$('log').innerHTML='';
  loadPhase(0);
  if(window.DSA_API){
    const startRemote=()=>DSA_API.runnerOp({operation:'init'}).then(res=>{
      if(res.ok&&res.data&&res.data.session_id)syncPhaseFromServer(res.data);
    });
    if(DSA_API.state.online)startRemote();
    else DSA_API.health().then(ok=>{if(ok&&!runnerSid&&mode!=='over')startRemote()});
  }
  if(showIntro){
    mode='pause';
    modal('DSA Runner','Dodge obstacles with A/D or Arrow keys, Space to jump, Down to slide. Run through the right algorithm gate (< = > for Binary Search, SWAP / KEEP for Bubble Sort) to score and level up!','Play',()=>mode='play');
  }else{
    mode='play';
  }
}
const move=d=>lane=Math.max(0,Math.min(2,lane+d)), jump=()=>{if(!y)vy=9.5};
const pause=()=>{if(mode!=='play')return;mode='pause';modal('Paused','Take a breather and inspect the algorithm state.','Resume',()=>mode='play')};
const down=()=>{slide=.75;if(y)vy=-12}, go={l:()=>move(-1),r:()=>move(1),u:jump,d:down}, steer=k=>{if(mode==='play')go[k]()};
addEventListener('keydown',e=>{if(mode!=='play')return;const k=e.key.toLowerCase(),d={arrowleft:'l',a:'l',arrowright:'r',d:'r',arrowup:'u',w:'u',' ':'u',arrowdown:'d',s:'d'}[k];
  if(d){e.preventDefault();steer(d)}if(k==='p'||k==='escape')pause()});
const free=e=>!e.target.closest('button,#panel,#modal');
let from=null,wheelAt=0;
const swipe=(dx,dy)=>steer(Math.abs(dx)>Math.abs(dy)?(dx<0?'l':'r'):(dy<0?'u':'d'));
addEventListener('pointerdown',e=>from=free(e)?[e.clientX,e.clientY]:null);
addEventListener('pointermove',e=>{if(!from)return;const dx=e.clientX-from[0],dy=e.clientY-from[1];if(Math.hypot(dx,dy)>30){swipe(dx,dy);from=null}});
addEventListener('pointerup',()=>from=null);
addEventListener('wheel',e=>{if(mode!=='play'||!free(e))return;e.preventDefault();const now=Date.now();if(now-wheelAt>300&&Math.hypot(e.deltaX,e.deltaY)>8){swipe(e.deltaX,e.deltaY)}wheelAt=now},{passive:false});
$('pause').onclick=e=>{e.target.blur();pause()};
$('back').onclick=$('quit').onclick=()=>location.href='../index.html';
const clock=new THREE.Clock();let t=0;
function loop(){requestAnimationFrame(loop);const dt=Math.min(clock.getDelta(),.05);
  if(mode==='play'||mode==='pause'){t+=dt;const d=(mode==='play'?speed:4)*dt;
    stripes.forEach(s=>{s.position.z+=d;if(s.position.z>10)s.position.z-=80});
    decor.forEach(o=>{if(o.userData.still)return;o.position.z+=d;if(o.position.z>10)o.position.z-=90});
    vy-=26*dt;y=Math.max(0,y+vy*dt);if(!y)vy=0;slide=Math.max(0,slide-dt);hero.scale.y=slide?.5:1;
    const sw=Math.sin(t*11)*.9;legs[0].rotation.x=sw;legs[1].rotation.x=-sw;arms[0].rotation.x=-sw;arms[1].rotation.x=sw}
  if(mode==='play'){
    next-=speed*dt;if(next<=0){spawn();next=15}
    speed=Math.min(22,speed+dt*.05);
    for(const o of [...things]){if(mode!=='play')break;o.g.position.z+=speed*dt;
      if(o.type==='coin')o.g.children[0].rotation.z+=dt*5;
      if(!o.hit&&o.g.position.z>-.4){o.hit=true;const same=o.l===lane;
        if(o.type==='gate')applyGate(lane);
        else if(o.type==='rock'||o.type==='bar'){if(same&&(o.type==='rock'?y<.9:!slide))end('You hit an obstacle')}
        else if(same&&y<1.6){o.g.visible=false;coins++;score+=10;hud();if(window.DSA_API&&DSA_API.state.online&&runnerSid)DSA_API.runnerOp({session_id:runnerSid,operation:'coin'})}}
      if(o.g.position.z>10){scene.remove(o.g);things.splice(things.indexOf(o),1)}}}
  hero.position.x+=((lane-1)*2.2-hero.position.x)*Math.min(1,dt*14);hero.position.y=y;
  cam.position.set(hero.position.x*.5,5,8.5);cam.lookAt(hero.position.x*.3,1.2,-7);
  const off=innerWidth>760?165:0;cam.setViewOffset(innerWidth,innerHeight,off,0,innerWidth,innerHeight);
  R.render(scene,cam)}
start(true);
loop();
