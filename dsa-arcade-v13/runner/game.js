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
let things=[],slide=0,coins=0,gems=0,W=null,mode='menu',lane=1,y=0,vy=0,speed=12,score,lives,done,next=0,rows=0;
function label(text,color){const c=document.createElement('canvas');c.width=256;c.height=128;const x=c.getContext('2d');
  x.fillStyle=color;x.fillRect(0,0,256,128);x.fillStyle='#fff';x.font='800 '+(text.length>2?64:96)+'px sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText(text,128,68);
  return new THREE.CanvasTexture(c)}
function add(type,l,z=-75){const g=new THREE.Group();g.position.set((l-1)*2.2,0,z);scene.add(g);things.push({g,type,l});return g}
function spawn(){
  rows++;
  if(W.gates&&rows%3==0){const g=add('gate',1);
    W.gates.forEach((t,i)=>{if(!t)return;const x=(i-1)*2.2;mesh(box(.15,3.4,.3),0xffffff,x-1,1.7,0,g);mesh(box(.15,3.4,.3),0xffffff,x+1,1.7,0,g);
      const s=new THREE.Mesh(new THREE.PlaneGeometry(2,1),new THREE.MeshBasicMaterial({map:label(t,'#5b21b6')}));s.position.set(x,3.5,0);g.add(s)});return}
  const l=rnd(3);
  if(Math.random()<(W.gates?.5:.4)){
    if(Math.random()<.3){const g=add('bar',l);mesh(box(2,.6,.5),0xef4444,0,2,0,g);for(const x of[-1,1])mesh(box(.14,2.3,.14),0xffffff,x,1.15,0,g)}
    else obstacle(W.id,add('rock',l))}
  else if(!W.gates){const g=add('item',l), id=W.id;
    if(id=='stack'){mesh(box(1,1,1),0xfbbf24,0,1,0,g)}
    else if(id=='queue'){mesh(cyl(.35,.5,1),0xf472b6,0,.9,0,g);mesh(ball(.35),0xf2b48c,0,1.7,0,g)}
    else{mesh(box(1.1,.8,1.3),0x0ea5e9,0,1,0,g);for(const x of[-.4,.4])mesh(ball(.25),0x111827,x,.45,0,g)}}
  const c=(l+1+rnd(2))%3; for(let i=0;i<3;i++){const g=add('coin',c,-75-i*2);mesh(cyl(.35,.35,.1,16),0xffd21f,0,1,0,g).rotation.x=Math.PI/2}
}
const log=t=>{const li=document.createElement('li');li.textContent=t;$('log').prepend(li);while($('log').children.length>5)$('log').lastChild.remove()};
function draw(line){
  $('viz').innerHTML=W.view().map(([v,c,s])=>`<span class="${c}">${v}<small>${s??''}</small></span>`).join('');
  $('code').innerHTML=W.code.map((t,i)=>`<div class="${i==line?'on':''}">${t.replace(/</g,'&lt;')}</div>`).join('');
  $('ask').textContent=W.ask?W.ask():W.help; hud();
}
const hud=()=>$('stats').textContent=`🪙 ${coins}  💎 ${gems}  Score ${score}   Goal ${done}/${W.goal}   ${'❤️'.repeat(lives)}`;
function apply(r){
  if(r.set!==undefined)done=r.set; if(r.good){done+=r.good;score+=100;gems++;toast('💎 +100')} if(r.bad)lives--;
  $('op').textContent=r.op; log(r.op); draw(r.line);
  if(lives<=0)end(false); else if(done>=W.goal)end(true);
}
const best=id=>{try{return +localStorage.getItem('dsa_'+id)||0}catch(e){return 0}};
function modal(h,p,ok,fn){$('mh').textContent=h;$('mp').textContent=p;$('ok').textContent=ok;$('ok').onclick=()=>{$('modal').hidden=true;fn()};$('modal').hidden=false;$('ok').focus()}
const get=k=>{try{return +localStorage.getItem(k)||0}catch(e){return 0}}, put=(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}};
function toast(t){const d=document.createElement('div');d.className='toast';d.textContent=t;document.body.append(d);setTimeout(()=>d.remove(),800)}
function end(win,why){mode='over';if(score>best(W.id))put('dsa_'+W.id,score);put('dsa_coins',get('dsa_coins')+coins+(win?50:0));if(win)put('dsa_win_'+W.id,1);
  const n=win?3:Math.min(2,Math.floor(done/W.goal*3));
  modal(win?'🏆 World cleared':'Game over',(why?why+'. ':'')+'⭐'.repeat(n)+'☆'.repeat(3-n)+`  ${coins} coins, ${gems} gems, score ${score}.`+(win?' Bonus: 50 coins.':''),'Play again',()=>start(W))}
const clear=()=>{things.forEach(t=>scene.remove(t.g));things=[]};
function start(w){W=w;w.init();theme(w);clear();score=done=rows=next=coins=gems=slide=0;lives=3;lane=1;y=vy=0;speed=w.gates?11:13;mode='pause';
  $('menu').hidden=true;$('hud').hidden=false;$('title').textContent=w.name;$('dsname').textContent=w.ds;$('big').textContent=w.big;$('op').textContent='';$('log').innerHTML='';
  $('act').hidden=!w.act;$('act').textContent=w.action||'';draw(-1);modal(w.name,w.help,'Start running',()=>mode='play')}
function menu(){mode='menu';clear();theme(WORLDS[0]);$('hud').hidden=$('modal').hidden=true;$('menu').hidden=false;$('cards').innerHTML='';$('bank').textContent=`🪙 ${get('dsa_coins')} coins`;
  WORLDS.forEach(w=>{const b=document.createElement('button');b.className='card';b.style.cssText=`--a:${w.a};--b:${w.b};--img:url(${thumbs[w.id]})`;
    b.innerHTML=`<i>${w.icon}</i><strong>${w.name}</strong><small>${w.ds}</small><em>${get('dsa_win_'+w.id)?'🏆 ':''}Best ${best(w.id)}</em>`;b.onclick=()=>start(w);$('cards').append(b)})}
const move=d=>lane=Math.max(0,Math.min(2,lane+d)), jump=()=>{if(!y)vy=9.5}, act=()=>{if(mode=='play'&&W.act)apply(W.act())};
const pause=()=>{if(mode!='play')return;mode='pause';modal('Paused','Take a moment to read the data structure panel.','Resume',()=>mode='play')};
const down=()=>{slide=.75;if(y)vy=-12}, go={l:()=>move(-1),r:()=>move(1),u:jump,d:down}, steer=k=>{if(mode=='play')go[k]()};
addEventListener('keydown',e=>{if(mode!='play')return;const k=e.key.toLowerCase(),d={arrowleft:'l',a:'l',arrowright:'r',d:'r',arrowup:'u',w:'u',' ':'u',arrowdown:'d',s:'d'}[k];
  if(d){e.preventDefault();steer(d)}if(k=='e')act();if(k=='p'||k=='escape')pause()});
const free=e=>!e.target.closest('button,#panel,#modal,#menu');
let from=null,wheelAt=0;
const swipe=(dx,dy)=>steer(Math.abs(dx)>Math.abs(dy)?(dx<0?'l':'r'):(dy<0?'u':'d'));
addEventListener('pointerdown',e=>from=free(e)?[e.clientX,e.clientY]:null);
addEventListener('pointermove',e=>{if(!from)return;const dx=e.clientX-from[0],dy=e.clientY-from[1];if(Math.hypot(dx,dy)>30){swipe(dx,dy);from=null}});
addEventListener('pointerup',()=>from=null);
addEventListener('wheel',e=>{if(mode!='play'||!free(e))return;e.preventDefault();const now=Date.now();if(now-wheelAt>300&&Math.hypot(e.deltaX,e.deltaY)>8){swipe(e.deltaX,e.deltaY)}wheelAt=now},{passive:false});
$('act').onclick=e=>{act();e.target.blur()};$('pause').onclick=e=>{e.target.blur();pause()};$('back').onclick=$('quit').onclick=menu;
const clock=new THREE.Clock();let t=0;
function loop(){requestAnimationFrame(loop);const dt=Math.min(clock.getDelta(),.05);
  if(mode=='play'||mode=='menu'){t+=dt;const d=(mode=='menu'?7:speed)*dt;
    stripes.forEach(s=>{s.position.z+=d;if(s.position.z>10)s.position.z-=80});
    decor.forEach(o=>{if(o.userData.still)return;o.position.z+=d;if(o.position.z>10)o.position.z-=90});
    vy-=26*dt;y=Math.max(0,y+vy*dt);if(!y)vy=0;slide=Math.max(0,slide-dt);hero.scale.y=slide?.5:1;
    const sw=Math.sin(t*11)*.9;legs[0].rotation.x=sw;legs[1].rotation.x=-sw;arms[0].rotation.x=-sw;arms[1].rotation.x=sw}
  if(mode=='play'){
    next-=speed*dt;if(next<=0){spawn();next=W.gates?16:12}
    speed+=dt*.08;
    for(const o of [...things]){if(mode!='play')break;o.g.position.z+=speed*dt;
      if(o.type=='coin')o.g.children[0].rotation.z+=dt*5; if(o.type=='item')o.g.rotation.y+=dt*2;
      if(!o.hit&&o.g.position.z>-.4){o.hit=true;const same=o.l==lane;
        if(o.type=='gate')apply(W.gate(lane));
        else if(o.type=='rock'||o.type=='bar'){if(same&&(o.type=='rock'?y<.9:!slide))end(false,'You hit an obstacle')}
        else if(same&&y<1.6){o.g.visible=false;if(o.type=='coin'){coins++;score+=10;hud()}else apply(W.pick())}}
      if(o.g.position.z>10){scene.remove(o.g);things.splice(things.indexOf(o),1)}}}
  hero.position.x+=((lane-1)*2.2-hero.position.x)*Math.min(1,dt*14);hero.position.y=y;
  cam.position.set(hero.position.x*.5,5,8.5);cam.lookAt(hero.position.x*.3,1.2,-7);
  // shift the view so the hero stays clear of the side panel
  const off=mode!='menu'&&innerWidth>760?165:0;cam.setViewOffset(innerWidth,innerHeight,off,0,innerWidth,innerHeight);
  R.render(scene,cam)}
const thumbs={};
WORLDS.forEach(w=>{theme(w);cam.position.set(0,5,8.5);cam.lookAt(0,1.5,-7);R.render(scene,cam);thumbs[w.id]=R.domElement.toDataURL('image/jpeg',.7)});
menu();loop();const hw=WORLDS.find(w=>"#"+w.id==location.hash);if(hw)start(hw);
