// Train Station Panic: the 3D train is drawn by following node.next from head
(()=>{
let S=null;
const CODE={
 get:['temp = head;','for (i = 0; i < index; i++)','    temp = temp->next;','return temp;'],
 front:['newNode = createNode(x);','newNode->next = head;','head = newNode;'],
 at:['cur = head;  /* walk to position-1 */','for (i = 0; i < pos - 1; i++) cur = cur->next;','newNode->next = cur->next;','cur->next = newNode;'],
 delFront:['temp = head;','head = head->next;','free(temp);'],
 delAt:['cur = head;','for (i = 0; i < pos - 1; i++) cur = cur->next;','temp = cur->next;','cur->next = temp->next;','free(temp);'],
 traverse:['struct Node *temp = head;','while (temp != NULL) {','    printf("%d ", temp->data);','    temp = temp->next;','}'],
 search:['temp = head;','while (temp != NULL) {','    if (temp->data == key) return 1;','    temp = temp->next;','}','return 0;'],
 reverse:['struct Node *prev = NULL, *curr = head, *next = NULL;','while (curr != NULL) {','    next = curr->next; curr->next = prev;','    prev = curr; curr = next;','}','head = prev;']};
// Each yield is [C line, explanation], shown right after that statement has run
const OPS={
 *front(n){yield[0,'A new node is created with NEXT = NULL.'];n.next=S.head;yield[1,'Connect the new node to the old first node first, so nothing is lost.'];S.head=n;yield[2,'Now HEAD moves to the new node.']},
 *at(n,pos){if(pos===0)return yield*OPS.front(n);let c=S.head;S.cur=c;yield[0,'Start at HEAD.'];for(let i=0;i<pos-1;i++){c=S.cur=c.next;yield[1,'Follow NEXT to the next node.']}
  n.next=c.next;yield[2,'The new node points to the rest of the train.'];c.next=n;yield[3,'The previous node now points to the new node.']},
 *delFront(){const t=S.cur=S.head;yield[0,'TEMP remembers the first node.'];S.head=t.next;yield[1,'HEAD moves to the second node.'];t.freed=true;yield[2,'free() releases the old node.']},
 *delAt(n,pos){if(pos===0)return yield*OPS.delFront();let c=S.head;S.cur=c;yield[0,'Start at HEAD.'];for(let i=0;i<pos-1;i++){c=S.cur=c.next;yield[1,'Find the node before the target.']}
  const t=S.cur=c.next;yield[2,'TEMP is the node to delete.'];c.next=t.next;yield[3,'Bypass TEMP by linking to the node after it.'];t.freed=true;yield[4,'free() releases the node.']},
 *traverse(){let t=S.cur=S.head,i=0;yield[0,'temp starts at HEAD.'];while(t){visit(t,++i);yield[2,`Visit ${i}: print ${t.data}.`];t=S.cur=t.next;yield[3,t?'temp = temp->next moves to the next carriage.':'temp is NULL, so the loop ends.']}S.path.push('NULL')},
 *search(key){let t=S.cur=S.head,i=0;yield[0,'temp starts at HEAD.'];while(t){visit(t,i+1);if(t.data===key){t.found=true;yield[2,`Found ${key} at index ${i} after ${i+1} comparisons.`];return}yield[2,`Index ${i}: ${t.data} is not ${key}.`];t=S.cur=t.next;i++;yield[3,'Move to the next carriage.']}S.path.push('NULL');yield[5,`${key} is not in the train. ${i} comparisons.`]},
 *get(index){let t=S.cur=S.head,i=0;visit(t,i+1);yield[0,'temp starts at HEAD, which is index 0.'];while(i<index){t=S.cur=t.next;visit(t,++i+1);yield[2,`Follow NEXT to index ${i}.`]}t.found=true;yield[3,`Index ${index} holds carriage ${t.data}. A list must walk there; it cannot jump.`]}};
const visit=(t,i)=>{t.seen=true;t.visit=i;S.path.push(t.data)};
function badge(o,key,text,color,y,z=0){const c=o[key];if((c?c.userData.t:'')===text)return;if(c){o.g.remove(c);c.material.map.dispose();c.material.dispose();o[key]=null}
  if(!text)return;const b=tag(text,color,1.5);b.position.set(0,y,z);b.userData.t=text;o.g.add(b);o[key]=b}
const NAME={front:'Add at front',end:'Add at end',at:'Add at position',delFront:'Remove front',delEnd:'Remove end',delAt:'Remove at position',traverse:'Traverse',search:'Search by value',get:'Search by index',reverse:'Reverse list'};
const BIG={front:'O(1)',end:'O(n) without a tail pointer',at:'O(n)',delFront:'O(1)',delEnd:'O(n)',delAt:'O(n)',traverse:'O(n)',search:'O(n)',get:'O(n)',reverse:'O(n)'};
const PLAN=['front','end','front','at','end','at','delFront','delEnd','delAt','traverse','search','at','delAt','search','traverse'];
const rnd=n=>Math.random()*n|0;
const list=()=>{const r=[];for(let p=S.head;p;p=p.next)r.push(p);return r};
const text=()=>['HEAD',...list().map(n=>n.data),'NULL'].join(' → ');
function tag(t,bg,w=1.6){const c=document.createElement('canvas');c.width=256;c.height=96;const x=c.getContext('2d');x.fillStyle=bg;x.fillRect(0,0,256,96);x.fillStyle='#fff';x.font='bold 52px sans-serif';x.textAlign='center';x.fillText(t,128,66,236);
  const s=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(c),depthTest:false}));s.scale.set(w,w*.375,1);scene.add(s);return s}
function wheels(g,xs){for(const x of xs){const w=group(x,.45,0,g);for(const z of[-.8,.8]){mesh(cyl(.45,.45,.2),0x1f2937,0,0,z,w).rotation.x=Math.PI/2;mesh(box(.7,.1,.25),0xcbd5e1,0,0,z,w)}S.wheels.push(w)}}
function carriage(data){const g=group(14,0,5),c=[0xef4444,0x3b82f6,0x22c55e,0xf59e0b,0x8b5cf6,0x14b8a6][data%6];
  mesh(box(2.7,1.5,1.7),c,0,1.55,0,g);mesh(box(2.9,.25,1.9),0xf8fafc,0,2.42,0,g);mesh(box(2.8,.15,1.75),0xfacc15,0,1.05,0,g);for(const x of[-.8,0,.8])mesh(box(.5,.55,1.75),0xbae6fd,x,1.8,0,g);wheels(g,[-.8,.8]);
  const l=tag(data,'#111827',1.3);l.position.set(0,3.05,0);g.add(l);
  const arrow=group();mesh(box(1,.09,.09),0xfde047,0,0,0,arrow);const tip=mesh(new THREE.ConeGeometry(.2,.45,8),0xfde047,.5,0,0,arrow);tip.rotation.z=-Math.PI/2;
  return {data,next:null,g,arrow,tip}}
function station(){newScene(0xffc99a);mesh(box(240,1,60),0x8fbc6a,-20,-.6,0);
  for(const z of[0,-4.5,5]){for(let x=z===0?-80:-24;x<44;x+=1.2)mesh(box(.4,.12,2.4),0x6b4423,x,0,z);for(const d of[-.8,.8])mesh(box(z===0?124:68,.12,.14),0xcbd5e1,z===0?-18:10,.1,z+d)}
  mesh(box(56,.8,4),0xb8b2a7,8,.4,-9);mesh(box(56,.05,.3),0xfacc15,8,.83,-7.2);mesh(box(34,7,3),0xc2634a,8,3.5,-13);mesh(box(40,.4,6),0x7f1d1d,8,6,-9.5);
  for(let x=-10;x<28;x+=6){mesh(cyl(.18,.18,5.4),0x374151,x,3.3,-7.8);mesh(box(1.8,2,.1),0xfde68a,x+3,2.6,-11.4);mesh(box(2,.3,.6),0x92400e,x+2,1.4,-9)}
  mesh(cyl(1,1,.3,24),0xffffff,8,7.4,-9).rotation.x=Math.PI/2;mesh(box(.1,.8,.1),0x111111,8,7.7,-8.8);
  const b=tag('PLATFORM 1','#1e3a8a',5);b.position.set(0,5,-7.5);
  S.people=Array.from({length:8},(_,i)=>{const g=group(-10+i*5,.8,-8.5-rnd(2));mesh(cyl(.25,.4,1.1),[0xdb2777,0x2563eb,0x059669,0x7c3aed][i%4],0,.55,0,g);mesh(ball(.3),0xf2c29b,0,1.4,0,g);mesh(box(.3,.35,.2),0x78350f,.45,.3,0,g);return g});
  S.lamps=[-13,30].map(x=>{mesh(cyl(.12,.12,4),0x1f2937,x,2,2.5);return mesh(ball(.35),0x22c55e,x,4.2,2.5)});
  const e=group(-8.6,0,0);mesh(cyl(.9,.9,2.4),0x1d4ed8,-.4,1.7,0,e).rotation.z=Math.PI/2;mesh(box(1.4,2.4,1.9),0xb91c1c,1,2,0,e);mesh(box(1.7,.3,2.1),0x111827,1,3.3,0,e);mesh(cyl(.35,.22,1),0x111827,-1.1,2.9,0,e);mesh(ball(.3),0xfff3a0,-1.75,1.8,0,e);mesh(box(3.4,.4,1.6),0x111827,0,.85,0,e);wheels(e,[-1.2,0,1.1]);S.engine=e;
  S.smoke=[0,1,2,3,4].map(()=>mesh(ball(.35),0xf1f5f9,-9.7,4,0));
  S.headTag=tag('HEAD','#dc2626');S.nullTag=tag('NULL','#475569')}
function view(){const nodes=list();
  $('viz').innerHTML=(S.path.length?`<small>Path: ${S.path.join(' → ')}</small>`:'')+'<b>HEAD →</b>'+nodes.map(n=>`<span class="node${n===S.cur?' on':''}${n.seen?' seen':''}"><i>${n.data}</i><i>${n.next?'next':'∅'}</i></span><b>→</b>`).join('')+'<b>NULL</b>'+(S.loose?`<small>new: ${S.loose.data} → ${S.loose.next?.data??'NULL'}</small>`:'')+(S.cur?`<small>TEMP / CURRENT = ${S.cur.data}</small>`:'')}
function code(k,line){$('code').innerHTML=CODE[k].map((l,i)=>`<div class="${i===line?'on':''}">${l.replace(/</g,'&lt;').replace(/>/g,'&gt;')}</div>`).join('')}
const log=t=>{const li=document.createElement('li');li.textContent=t;$('log').prepend(li);while($('log').children.length>7)$('log').lastChild.remove()};
function mission(){if(S.i>=PLAN.length)return finish(true,'All missions complete');let k=PLAN[S.i];const n=list().length;
  if(n<3&&k.startsWith('del'))k='end';
  const m=S.m={k,v:10+rnd(90),pos:k==='at'||k==='delAt'?1+rnd(Math.max(1,n-1)):0};
  while(list().some(x=>x.data===m.v)&&k!=='search')m.v=10+rnd(90);
  if(k==='search'&&Math.random()<.7)m.v=list()[rnd(n)].data;
  const say={front:`Emergency! Attach carriage ${m.v} at the FRONT.`,end:`Attach carriage ${m.v} at the END.`,at:`Attach carriage ${m.v} at position ${m.pos}.`,delFront:'The first carriage is damaged. Remove it.',delEnd:'Remove the last carriage.',delAt:`Remove the carriage at position ${m.pos}.`,traverse:'Inspector here: check every carriage.',search:`A passenger needs carriage ${m.v}. Search for it.`}[k];
  $('msg').textContent=`${S.i<11?'Mission '+(S.i+1):'CHAOS EXPRESS'}: ${say}${S.level==='easy'?' (Use “'+NAME[k]+'”)':''}`;
  if(k==='at'||k==='delAt')$('tpos').value=m.pos;$('tval').value=k==='search'&&S.level==='easy'?m.v:'';document.querySelectorAll('#ctl [data-t]').forEach(b=>b.classList.toggle('need',S.level==='easy'&&b.dataset.t===k))}
function fresh(){let v;do v=10+rnd(90);while(v===S.m.v||list().some(x=>x.data===v));return v}
function syncListFromServer(op,k,v,pos,data){
  if(!S||!data||!Array.isArray(data.items))return;
  if(data.session_id)S.sid=data.session_id;
  if(op==='reverse'){
    const arr=list();arr.reverse();
    for(let i=0;i<arr.length;i++)arr[i].next=arr[i+1]||null;
    S.head=arr[0]||null;
    code('reverse',5);$('why').textContent='C reverseList() flipped every NEXT pointer in place.';
    $('state').textContent=`Reverse list [C backend]\nAfter:  ${text()}\nNodes: ${list().length}\nTime: O(n)`;
    view();log('Reverse list (C backend)');beep(700,.2);
    return;
  }
}
function act(k){if(!S||S.paused||S.gen||S.leaving)return;
  if(k==='reverse'){
    if(!list().length){beep(150,.3);$('why').textContent='The train has no carriages to reverse.';return}
    if(typeof window!=='undefined'&&window.DSA_API&&DSA_API.state.online){
      DSA_API.llOp({session_id:S.sid,operation:'reverse'}).then(r=>{if(S&&r.ok)syncListFromServer('reverse',k,0,0,r.data)});
    }else{
      const arr=list();arr.reverse();for(let i=0;i<arr.length;i++)arr[i].next=arr[i+1]||null;S.head=arr[0]||null;
      code('reverse',5);$('why').textContent='List reversed in place.';view();log('Reverse list (O(n))');
    }
    return;
  }
  const m=S.m,n=list().length,pos=+$('tpos').value,needs=k==='at'||k==='delAt'||k==='get',key=parseInt($('tval').value,10),adds=k==='front'||k==='end'||k==='at',max=n-(k==='at'?0:1);
  const bad=needs&&!(Number.isInteger(pos)&&pos>=0&&pos<=max),what=k==='at'?'Insert position':'Index',
    idxMsg=!Number.isInteger(pos)||pos<0?`${what}: enter a whole number starting from 0.`:`${what} ${pos} is out of range! The train has only ${n} carriage${n===1?'':'s'}, so ${k==='at'?'you can insert at positions 0 to '+max:'valid indexes are 0 to '+max}.`;
  const err=!adds&&!n?'The train has no carriages yet. Add one first.':bad?idxMsg:adds&&n>=8?'The station fits 8 carriages. Remove one first.':k==='search'&&Number.isNaN(key)?'Type the carriage number in the Value box first.':'';
  if(err){beep(150,.3);$('why').textContent=err;if(err===idxMsg){S.paused=true;modal('Index out of range',err,[['OK',()=>{if(S)S.paused=false}]])}return}
  S.task=k==='get'?m.k==='search'&&list()[pos].data===m.v:k==='search'?m.k==='search'&&key===m.v:k===m.k&&(!needs||pos===m.pos);
  const v=k==='search'?key:k==='get'?pos:S.task?m.v:fresh();
  if(typeof window!=='undefined'&&window.DSA_API&&DSA_API.state.online){
    const payload={session_id:S.sid,operation:k,max_length:8};
    if(adds||k==='search')payload.value=v;
    if(needs)payload.position=pos;
    DSA_API.llOp(payload).then(r=>{
      if(S&&r.ok&&r.data){
        if(r.data.session_id)S.sid=r.data.session_id;
        S.lastServerInfo=r.data;
        if(S.task)DSA_API.llOp({session_id:S.sid,operation:'award',task_ok:true});
      }
    });
  }
  S.path=[];S.walk=['traverse','search','get'].includes(k);
  list().forEach(x=>{x.seen=x.found=false;x.visit=0});S.before=text();S.op=k;let kind=k,node=null,p=pos;
  if(k==='end'){kind='at';p=n}if(k==='delEnd'){kind='delAt';p=n-1}
  if(p===0&&kind==='at')kind='front';if(p===0&&kind==='delAt')kind='delFront';
  if(kind==='front'||kind==='at'){node=S.loose=carriage(v);S.all.push(node);node.g.position.x=-5.4+3.6*(kind==='at'?p:0)}
  S.kind=kind;S.gen=OPS[kind](kind==='search'||kind==='get'?v:node,p);S.wait=0;log(`${NAME[k]} (${BIG[k]})`)}
function advance(){const r=S.gen.next();
  if(!r.done){const[line,why]=r.value;if(S.loose&&list().includes(S.loose))S.loose=null;code(S.kind,line);$('why').textContent=why;view();beep(440+line*90,.08);return}
  S.gen=S.cur=null;beep(880,.35);if(S.task){S.combo++;S.score+=100+S.combo*10;S.ops++;S.i++}else S.miss++;
  $('state').textContent=`${NAME[S.op]}${S.sid?' [C backend]':''}\nBefore: ${S.before}\nAfter:  ${text()}\nNodes: ${list().length}\nTime: ${BIG[S.op]}`;view();const m=S.m,n=list().length;
  if(S.task||(m.k==='at'&&m.pos>n)||(m.k==='delAt'&&m.pos>=n)||(m.k.startsWith('del')&&!n))mission();else $('why').textContent+=' (Practice move. The mission above is still waiting.)'}
function update(dt,t){const nodes=list(),n=nodes.length;
  const cx=-7+Math.max(2,n)*1.8,d=S.dist+n*1.1;cam.position.set(cx+Math.sin(S.yaw)*d,S.pitch*d,Math.cos(S.yaw)*d);cam.lookAt(cx,1.5,-1);
  if(S.leaving)return leave(dt,t,cx);
  if(!S.paused){if(S.gen){S.wait-=dt;if(S.wait<=0){S.wait=S.walk?1.3:S.L.step;advance()}}else if(!S.leaving)S.time-=dt;if(!S)return}
  let moving=0;const go=(g,x,z)=>{const dx=x-g.position.x,dz=z-g.position.z;moving+=Math.abs(dx)+Math.abs(dz);g.position.x+=dx*Math.min(1,dt*4);g.position.z+=dz*Math.min(1,dt*4)};
  nodes.forEach((o,i)=>{go(o.g,-5.4+3.6*i,0);badge(o,'ix','index '+i,'#334155',.35,1.5);badge(o,'vb',o.found?'FOUND':o.visit?'visit '+o.visit:'',o.found?'#dc2626':'#15803d',4.4)});
  const at=S.walk&&(S.cur||nodes.find(o=>o.found));S.glow.visible=!!at;if(at)S.glow.position.set(at.g.position.x,1.6+at.g.position.y,0);
  S.inspector.visible=S.walk;if(S.walk)go(S.inspector,at?at.g.position.x:-5.4+3.6*n-.6,2.6);
  for(const o of[...S.all]){if(o.freed){go(o.g,34,-4.5);o.arrow.visible=false;if(o.g.position.x>30){scene.remove(o.g,o.arrow);S.all.splice(S.all.indexOf(o),1)}continue}
    if(!nodes.includes(o))go(o.g,o.g.position.x,5);
    const to=o.next;o.arrow.visible=!!to;if(to){const a=o.g.position,b=to.g.position,dx=b.x-a.x,dz=b.z-a.z,len=Math.hypot(dx,dz);
      o.arrow.position.set((a.x+b.x)/2,3.7,(a.z+b.z)/2);o.arrow.rotation.y=-Math.atan2(dz,dx);const s=Math.max(.3,len-1.5);o.arrow.children[0].scale.x=s;o.tip.position.x=s/2}
    o.g.position.y=o===S.cur?.25+Math.sin(t*10)*.15:o.seen?.2:0}
  S.headTag.position.set(S.head?S.head.g.position.x:-5.4,5.3,S.head?S.head.g.position.z:0);S.nullTag.position.set(-5.4+3.6*n-.6,1.8,0);
  if(moving>.3)S.wheels.forEach(w=>w.rotation.z+=dt*7);
  S.smoke.forEach((p,i)=>{const a=(t*.5+i/5)%1;p.position.set(-9.7+a*2,3.6+a*4,0);p.scale.setScalar(.4+a*1.6)});
  S.people.forEach((p,i)=>{p.position.x+=dt*(i%2?.8:-.8);if(p.position.x>30)p.position.x=-12;if(p.position.x<-12)p.position.x=30});
  S.lamps.forEach(l=>{l.material.color.set(S.gen?0xef4444:0x22c55e);l.material.emissive.set(S.gen?0x770000:0x006622)});
  const h=[`⏱ ${Math.ceil(S.time)}s`,`Mission ${Math.min(S.i+1,PLAN.length)}/${PLAN.length}`,`Score ${S.score}`,`🔥 ×${S.combo}`,`Practice moves ${S.miss}`].map(v=>`<span>${v}</span>`).join('');
  if(h!==S.h)$('hud').innerHTML=S.h=h;
  if(S.time<=0&&!S.leaving)finish(false,'Time is up')}
// All missions done: couple the carriages, whistle, and let the engine pull the whole list away
function depart(why){S.leaving={t:0,v:0,why,chuff:0,init:false};
  $('msg').textContent='🎉 All missions complete! Every carriage is linked, so the whole train departs. Choo choo!';
  $('why').textContent='Each carriage follows the one before it through its NEXT pointer, from HEAD to NULL.';
  document.querySelectorAll('#ctl [data-t]').forEach(b=>b.classList.remove('need'))}
function leave(dt,t,cx){const L=S.leaving,e=S.engine,nodes=list(),WAIT=1.4;L.t+=dt;
  if(!L.init){L.init=true;
    for(const o of[...S.all])if(o.freed||!nodes.includes(o)){scene.remove(o.g,o.arrow);S.all.splice(S.all.indexOf(o),1)}
    nodes.forEach((o,i)=>{o.arrow.visible=false;o.seen=o.found=false;badge(o,'ix','','');badge(o,'vb','','');o.g.position.set(-5.4+3.6*i,0,0);mesh(box(1,.14,.14),0x1f2937,-1.8,.75,0,o.g)});
    [S.headTag,S.nullTag,S.glow,S.inspector].forEach(x=>x.visible=false);S.cur=null;view();
    beep(660,.45);setTimeout(()=>beep(880,.7),300)}
  if(L.t>WAIT)L.v=Math.min(26,L.v+6*dt);
  const dx=L.v*dt;e.position.x-=dx;nodes.forEach((o,i)=>{o.g.position.x-=dx;o.g.position.y=Math.sin(t*22+i*1.7)*.035*Math.min(1,L.v/8)});
  S.wheels.forEach(w=>w.rotation.z+=dt*L.v/.45);
  L.chuff-=dt;if(L.chuff<=0&&L.t>WAIT){beep(80+L.v*3,.06);L.chuff=Math.max(.1,.5-L.v*.018)}
  S.smoke.forEach((p,i)=>{const a=(t*(.5+L.v*.08)+i/5)%1;p.position.set(e.position.x-1.1+a*(2+L.v*.25),3.6+a*4,0);p.scale.setScalar(.4+a*1.6)});
  S.people.forEach((p,i)=>{p.position.x+=dt*(i%2?.8:-.8);if(p.position.x>30)p.position.x=-12;if(p.position.x<-12)p.position.x=30});
  S.lamps.forEach(l=>{l.material.color.set(0x22c55e);l.material.emissive.set(0x006622)});
  const rear=nodes.length?nodes[nodes.length-1].g.position.x+1.6:e.position.x;
  if(rear<cx-34||L.t>14)finish(true,L.why)}
function finish(win,why){if(win&&!S.leaving)return depart(why);const s=S;S=null;tick=()=>{};const stars=win?Math.max(1,3-(s.miss/3|0)):0,score=s.score+(win?Math.ceil(s.time)*3:0),acc=Math.round(100*s.ops/Math.max(1,s.ops+s.miss));
  profile.train=profile.train||{};profile.train[s.level]=Math.max(stars,profile.train[s.level]||0);profile.xp+=score/10|0;profile.coins+=s.ops*5;save();
  if(win&&typeof window!=='undefined'&&window.DSA_API&&DSA_API.state.online&&s.sid){
    DSA_API.llOp({session_id:s.sid,operation:'complete',time_left:Math.ceil(s.time),misses:s.miss}).then(()=>DSA_API.submitScore('linked-list',s.sid));
  }
  modal(win?'🚂 Express departed':'Station closed',`${why}. ${'⭐'.repeat(stars)} Score ${score}, ${s.ops} operations, ${acc}% accuracy, ${Math.round(s.L.time-s.time)}s taken, +${s.ops*5} coins.`,[['Play again',()=>startTrain(s.level)],['Dashboard',hub]])}
function pause(){if(!S||S.paused||S.leaving)return;S.paused=true;modal('Paused','The station is waiting.',[['Resume',()=>S.paused=false],['Restart',()=>startTrain(S.level)],['Dashboard',hub]])}
window.stopTrain=()=>S=null;
window.startTrain=level=>{$('menu').hidden=true;$('game').hidden=$('panel').hidden=false;resize();
  const L={easy:{time:300,step:1.2},medium:{time:210,step:.9},hard:{time:150,step:.7}}[level];
  S={level,L,head:null,cur:null,loose:null,all:[],wheels:[],time:L.time,i:0,score:0,miss:0,combo:0,ops:0,paused:true,sid:null,lastServerInfo:null,yaw:.25,pitch:.55,dist:17};
  if(typeof window!=='undefined'&&window.DSA_API&&DSA_API.state.online){
    DSA_API.llOp({operation:'init',level}).then(r=>{if(S&&r.ok&&r.data.session_id)S.sid=r.data.session_id});
  }
  station();S.path=[];S.walk=false;
  S.glow=mesh(box(3.15,2.5,2.2),0xfde047);Object.assign(S.glow.material,{transparent:true,opacity:.4,depthWrite:false});S.glow.material.emissive.set(0xaa8800);S.glow.visible=false;
  const p=S.inspector=group(-5.4,0,2.6);mesh(cyl(.3,.4,1.2),0x1e3a8a,0,.7,0,p);mesh(ball(.34),0xf2c29b,0,1.6,0,p);mesh(cyl(.38,.38,.25),0xdc2626,0,1.95,0,p);p.visible=false;$('pt').textContent='Singly linked list';$('viz').className='ll';$('log').innerHTML='';$('hud').innerHTML='';$('state').textContent='head = NULL (empty list)';code('front',-1);view();
  $('ctl').innerHTML='<label>Index <input id="tpos" type="number" min="0" value="0"></label><label>Value <input id="tval" type="number"></label>'+Object.entries(NAME).map(([k,v])=>`<button data-t="${k}">${v}</button>`).join('')+'<button data-t="reset">Reset train</button><button data-t="sound">Sound</button><button data-t="pause">Pause</button>';
  tick=update;mission();beep(220,.7);
  modal('Train Station Panic','Every carriage is a node and every yellow arrow is its NEXT pointer. Follow each mission. The number box is the position, counted from 0 at HEAD. Drag to turn the camera, scroll to zoom.',[['Open the station',()=>S.paused=false]])};
$('ctl').addEventListener('click',e=>{const b=e.target.closest('[data-t]');if(!b||!S)return;b.blur();const k=b.dataset.t;
  if(k==='pause')pause();else if(k==='reset')startTrain(S.level);else if(k==='sound'){profile.mute=!profile.mute;save()}else act(k)});
// Pop up as soon as a too-large index is typed (on Enter or when leaving the box)
$('ctl').addEventListener('change',e=>{if(e.target.id!=='tpos'||!S||S.paused||S.gen||S.leaving)return;const n=list().length,pos=+e.target.value;
  if(Number.isInteger(pos)&&pos>n){beep(150,.3);const msg=`Index ${pos} exceeds the size of the train! The train has only ${n} carriage${n===1?'':'s'}.`;$('why').textContent=msg;S.paused=true;modal('Index exceeds the size',msg,[['OK',()=>{if(S)S.paused=false}]])}});
let drag=null;$('c').addEventListener('pointerdown',e=>drag=[e.clientX,e.clientY]);addEventListener('pointerup',()=>drag=null);
addEventListener('pointermove',e=>{if(!drag||!S)return;S.yaw=Math.max(-.9,Math.min(.9,S.yaw-(e.clientX-drag[0])*.005));S.pitch=Math.max(.2,Math.min(1.1,S.pitch+(e.clientY-drag[1])*.004));drag=[e.clientX,e.clientY]});
$('c').addEventListener('wheel',e=>{if(!S)return;e.preventDefault();S.dist=Math.max(9,Math.min(32,S.dist+e.deltaY*.01))},{passive:false});
addEventListener('keydown',e=>{if(e.key==='Escape')pause()});
})();
