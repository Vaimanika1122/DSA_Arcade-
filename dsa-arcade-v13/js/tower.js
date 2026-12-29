// Tower Tumble: the 3D tower is always drawn from the Stack's contents
const COLORS=[['Red',0xef4444],['Blue',0x3b82f6],['Green',0x22c55e],['Yellow',0xfacc15]];
const LEVELS={easy:{time:150,cap:8,plans:[3,4],miss:6},medium:{time:120,cap:7,plans:[4,5],miss:4},hard:{time:90,cap:6,plans:[5,6],miss:3}};
const rand=n=>Math.random()*n|0;
let T=null;
function block(item,x,y){const g=group(x,y,0);mesh(box(2.4,.8,2),COLORS[item.c][1],0,0,0,g);for(const i of[-.7,0,.7])mesh(cyl(.2,.2,.15),COLORS[item.c][1],i,.47,0,g);return g}
function site(){
  newScene(0x8fd3ff);mesh(box(90,1,90),0xc99a5b,0,-.5,0);mesh(box(5,.6,4),0x9ca3af,0,.3,0);
  for(let i=-9;i<10;i++){const h=5+rand(14),x=i*4.5;mesh(box(3.5,h,3),[0x64748b,0x7c8db5,0x94a3b8][rand(3)],x,h/2,-32);for(let y=1;y<h-1;y+=2)mesh(box(2.6,.6,.1),0xfff3b0,x,y,-30.4)}
  for(let y=0;y<13;y++){mesh(box(1,.2,1),0xf59e0b,-7,y,-1);for(const d of[-.45,.45])mesh(box(.15,1,.15),0xfbbf24,-7+d,y+.5,-1)}
  mesh(box(14,.4,.6),0xfbbf24,-2,13,-1);mesh(box(2,1.4,1.2),0x374151,-8.5,12.5,-1);mesh(box(1.4,1.2,1.2),0x38bdf8,-7,12.2,0);
  const w=group(4,0,1.5);mesh(box(.8,1,.5),0xf97316,0,1.2,0,w);mesh(ball(.35),0xf2b48c,0,2,0,w);mesh(cyl(.25,.45,.3),0xfacc15,0,2.3,0,w);for(const x of[-.22,.22])mesh(box(.3,.8,.3),0x1e3a8a,x,.4,0,w);
  const arm=group(-.5,1.6,0,w);mesh(box(.25,.8,.25),0xf2b48c,0,-.3,0,arm);
  const mix=group(6,1.3,-3);mesh(cyl(.7,1.1,2),0xf97316,0,0,0,mix).rotation.z=.7;mesh(box(2,.4,1),0x374151,0,-1.1,0,mix);
  for(let i=0;i<6;i++)mesh(box(1.8,.5,.9),i%2?0xb45309:0x92400e,-5+(i%3)*.1,.25+(i>>1)*.5,2.5-(i%2));
  for(let i=0;i<3;i++)mesh(cyl(.35,.35,2.5),0x94a3b8,5.5+i*.7,.35,2).rotation.x=Math.PI/2;
  const clouds=[0,1,2,3].map(i=>{const g=group(-25+i*15,15+i%2*3,-24);for(let k=0;k<3;k++)mesh(ball(1.4-k*.2),0xffffff,k*1.5,k%2*.5,0,g).castShadow=false;return g});
  const cable=mesh(box(.06,3.2,.06),0x111827,0,11.3,0);
  return {arm,mix,clouds,cable}
}
const bounce=(dt,t)=>{T.parts.clouds.forEach(c=>{c.position.x+=dt*.6;if(c.position.x>35)c.position.x=-35});T.parts.arm.rotation.z=Math.sin(t*3)*.7-.6;T.parts.mix.children[0].rotation.y+=dt*2;
  if(T.hang)T.hang.position.x=Math.sin(t*1.5)*.4;
  T.meshes.forEach((m,i)=>{const y=1+i*.95;m.userData.v=(m.userData.v||0)-30*dt;m.position.y+=m.userData.v*dt;m.position.x*=.85;if(m.position.y<y){m.position.y=y;m.userData.v=m.userData.v<-3?-m.userData.v*.2:0}});
  for(const m of[...T.gone]){m.position.x+=dt*14;m.position.y+=dt*4;m.rotation.z-=dt*5;if(m.position.x>18){scene.remove(m);T.gone.splice(T.gone.indexOf(m),1)}}
  cam.position.set(Math.sin(t*.2)*1.5,8,21);cam.lookAt(0,5.2,0);
  if(!T.paused){T.time-=dt;hud();if(T.time<=0)finish(false,'Time ran out')}};
function nextBlock(){if(T.hang)scene.remove(T.hang);const want=T.plan[correct()];
  T.next={c:want!==undefined&&Math.random()<.55?want:rand(4),n:++T.id};T.hang=block(T.next,0,9.4)}
const correct=()=>{let i=0;const s=T.s.items();while(i<s.length&&s[i].c===T.plan[i])i++;return i};
const label=x=>x?COLORS[x.c][0][0]+x.n:'–', list=()=>'['+T.s.items().map(label).join(', ')+']';
function hud(){const vals=[`⏱ ${Math.ceil(T.time)}s`,`Score ${T.score}`,`Height ${T.s.top+1}`,`Plan ${T.round+1}/${T.L.plans.length}`,`Mistakes ${T.miss}/${T.L.miss}`];$('hud').innerHTML=vals.map(v=>`<span>${v}</span>`).join('')}
function goal(){const names=T.plan.map(c=>COLORS[c][0]).join(' → ');
  $('msg').textContent=T.crack!=null?`Block ${label(T.crack)} is cracked. Pop down to it!`:'Build bottom to top: '+names}
function show(op,fn,before,why){
  $('viz').innerHTML=T.s.a.map((x,i)=>`<div class="cell"><i>${i}</i><span style="${x?'background:#'+COLORS[x.c][1].toString(16).padStart(6,'0')+';color:#111':''}">${label(x)}</span><em>${i===T.s.top?'← TOP':''}</em></div>`).join('');
  $('state').textContent=`${op}\nBefore: ${before}\nAfter:  ${list()}\nTOP = ${T.s.top}   SIZE = ${T.s.top+1}\nTime complexity: O(1)`;
  $('code').textContent=C_CODE[fn];$('why').textContent=why;const li=document.createElement('li');li.textContent=op;$('log').prepend(li);while($('log').children.length>6)$('log').lastChild.remove()}
function mistake(){T.miss++;beep(150,.3);if(T.miss>=T.L.miss)finish(false,'Too many mistakes')}
function doOp(k){if(!T||T.paused)return;if(k==='pause')return pause();const s=T.s,before=list();
  if(k==='skip'){T.time-=3;nextBlock();return}
  if(k==='push'){const x=T.next,good=correct()===s.top+1&&x.c===T.plan[s.top+1];
    if(!s.push(x)){show('PUSH rejected: stack overflow','push',before,'The array is full, so nothing can be added.');return mistake()}
    T.meshes.push(T.hang);T.hang=null;show(`PUSH(${label(x)})`,'push',before,'TOP moves up one, then the block is stored there.');
    if(good){T.score+=100;beep(660)}else{mistake();if(!T)return}nextBlock()}
  else if(k==='pop'){const x=s.pop();if(!x){show('POP rejected: stack underflow','pop',before,'The stack is empty.');return mistake()}
    T.gone.push(T.meshes.pop());beep(330);show(`POP() returned ${label(x)}`,'pop',before,'Only the top block can leave: last in, first out.');
    if(x===T.crack){T.crack=null;T.score+=200}}
  else if(k==='peek'){const x=s.peek();show('PEEK() → '+label(x),'peek',before,'Reads the top block without removing it.');beep(500)}
  else show(`${k}() → ${s[k]()}`,k,before,'Checks TOP only, so no loop is needed.');
  if(T.crack==null&&s.top+1===T.plan.length&&correct()===T.plan.length)advance();else goal()}
function advance(){beep(880,.4);
  if(!T.repaired){T.repaired=true;const i=rand(T.s.top+1);T.crack=T.s.a[i];T.meshes[i].children[0].material.color.set(0x1f2937);return goal()}
  if(++T.round>=T.L.plans.length)return finish(true,'Tower complete');
  T.repaired=false;while(T.s.pop());T.gone.push(...T.meshes.splice(0));newPlan();show('New blueprint: stack cleared','pop','[previous tower]','A new tower starts with TOP = -1.')}
function newPlan(){T.plan=Array.from({length:T.L.plans[T.round]},()=>rand(4));nextBlock();goal()}
function pause(){T.paused=true;modal('Paused','The timer is stopped.',[['Resume',()=>T.paused=false],['Restart',()=>startTower(T.level)],['Dashboard',hub]])}
function finish(win,why){const t=T;t.paused=true;const stars=win?Math.max(1,3-Math.ceil(t.miss/2)):0,score=t.score+(win?Math.ceil(t.time)*5:0);
  profile.xp+=Math.round(score/10);profile.coins+=stars*25;profile.stars[t.level]=Math.max(stars,profile.stars[t.level]||0);profile.best[t.level]=Math.max(score,profile.best[t.level]||0);save();T=null;tick=()=>{};
  modal(win?'🏆 Victory':'Game over',`${why}. ${'⭐'.repeat(stars)} Score ${score}, +${stars*25} coins.`,[['Play again',()=>startTower(t.level)],['Dashboard',hub]])}
function startTower(level){$('menu').hidden=true;$('game').hidden=$('panel').hidden=false;resize();const L=LEVELS[level];
  T={level,L,s:new Stack(L.cap),meshes:[],gone:[],time:L.time,score:0,miss:0,round:0,id:0,paused:true,parts:site()};
  $('pt').textContent='Stack (array)';$('viz').className='';$('log').innerHTML='';newPlan();show('Stack created','isEmpty','[]','TOP = -1 means the stack is empty.');hud();tick=bounce;
  $('ctl').innerHTML=[['push','Push (Space)'],['pop','Pop (X)'],['peek','Peek (K)'],['isEmpty','isEmpty'],['isFull','isFull'],['skip','Next block (N, -3s)'],['pause','Pause (Esc)']].map(([k,t])=>`<button data-k="${k}">${t}</button>`).join('');
  modal('Tower Tumble',`Push blocks to match the blueprint from bottom to top. Pop wrong or cracked blocks. The array holds ${L.cap}.`,[['Start building',()=>T.paused=false]])}
$('ctl').onclick=e=>{const b=e.target.closest('button');if(b){b.blur();doOp(b.dataset.k)}};
addEventListener('keydown',e=>{const k={' ':'push',x:'pop',k:'peek',n:'skip',escape:'pause'}[e.key.toLowerCase()];if(k&&T){e.preventDefault();doOp(k)}});
