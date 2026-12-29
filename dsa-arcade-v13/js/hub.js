// Dashboard: five floating islands
function islands(){newScene(0x2b2670);const all=[0xef4444,0xf472b6,0x14b8a6,0x22c55e,0xa855f7].map((c,i)=>{
  const a=i/5*Math.PI*2,g=group(Math.cos(a)*9,0,Math.sin(a)*9);mesh(cyl(2.4,2.4,.6),0x4ade80,0,0,0,g);mesh(cyl(2.3,.2,3),0x8b5a3c,0,-1.8,0,g);
  mesh(new THREE.TorusGeometry(1.7,.18,8,32),c,0,2.2,0,g);
  if(i===0)for(let k=0;k<4;k++)mesh(box(1.4,.5,1.2),[c,0x3b82f6,0xfacc15,0x22c55e][k],0,.6+k*.55,0,g);
  if(i===1){mesh(cyl(.8,.8,.8),0xffffff,0,.8,0,g);mesh(box(1.3,.4,.7),0xfb7185,0,1.4,0,g)}
  if(i===2){mesh(box(2,1,1),c,0,1.2,0,g);for(const x of[-.6,.6])mesh(cyl(.35,.35,1.2),0x111827,x,.65,0,g).rotation.x=Math.PI/2}
  if(i===3){mesh(new THREE.TorusGeometry(.7,.15,8,24),0xfacc15,0,1.8,0,g);mesh(box(.25,1.2,.25),0x7c4a21,0,.7,0,g)}
  if(i===4)for(let k=0;k<5;k++)mesh(ball(.45),[0xff5da2,0x4dd0e1,0xffd54f][k%3],Math.sin(k*2)*.9,.8,Math.cos(k*2)*.9,g);
  return g});
  for(let i=0;i<120;i++)mesh(ball(.08),0xffffff,Math.random()*70-35,Math.random()*30-8,-15-Math.random()*25);
  return all}
function hub(){T=null;stopSushi();stopTrain();stopCandy();stopImposter();$('game').hidden=$('panel').hidden=$('modal').hidden=true;$('menu').hidden=false;resize();
  const all=islands();tick=(dt,t)=>{all.forEach((g,i)=>{g.position.y=Math.sin(t+i)*.5;g.rotation.y+=dt*.3});cam.position.set(Math.sin(t*.15)*7,9,24);cam.lookAt(0,0,0)};
  const s=profile.stars,total=(s.easy||0)+(s.medium||0)+(s.hard||0);
  $('profile').textContent=`Player level ${1+(profile.xp/500|0)}  |  ${profile.xp} XP  |  ${profile.coins} coins  |  ${total}/9 stars${total?'  |  🏅 First tower':''}`;
  const lv=(k,label,open)=>`<button data-l="${k}" ${open?'':'disabled'}>${open?'':'🔒 '}${label} ${'⭐'.repeat(s[k]||0)}</button>`;
  $('cards').innerHTML=`<div class="card" style="--c:#ffc83d"><b>Tower Tumble</b><span>Stack, construction site</span>${lv('easy','Easy',true)}${lv('medium','Medium',true)}${lv('hard','Hard',true)}<small>Best ${Math.max(0,...Object.values(profile.best))}</small></div>`+
   `<div class="card" style="--c:#f472b6"><b>Sushi Rush</b><span>Queue, restaurant</span>${['easy','medium','hard'].map((k,i,a)=>{const q=profile.sushi||{},open=true;return `<button data-q="${k}" ${open?'':'disabled'}>${open?'':'🔒 '}${k} ${'⭐'.repeat(q[k]||0)}</button>`}).join('')}<small>Best ${profile.sushiBest||0} coins</small></div>`+`<div class="card" style="--c:#2dd4bf"><b>Train Station Panic</b><span>Linked list, railway station</span>${['easy','medium','hard'].map((k,i,a)=>{const q=profile.train||{},open=true;return `<button data-n="${k}" ${open?'':'disabled'}>${open?'':'🔒 '}${k} ${'⭐'.repeat(q[k]||0)}</button>`}).join('')}</div>`+`<div class="card" style="--c:#c084fc"><b>Candy Factory</b><span>Bubble, selection, insertion sort</span>${['easy','medium','hard'].map((k,i,a)=>{const q=profile.candy||{},open=true;return `<button data-c="${k}" ${open?'':'disabled'}>${open?'':'🔒 '}${k} ${'⭐'.repeat(q[k]||0)}</button>`}).join('')}</div>`+`<div class="card" style="--c:#4ade80"><b>Find the Imposter</b><span>Linear and binary search, detective office</span>${['easy','medium','hard'].map((k,i,a)=>{const q=profile.imp||{},open=true;return `<button data-i="${k}" ${open?'':'disabled'}>${open?'':'🔒 '}${k} ${'⭐'.repeat(q[k]||0)}</button>`}).join('')}</div>`+
   []
   .map(([id,n,d,c])=>`<div class="card" style="--c:${c}"><b>${n}</b><span>${d}. Earlier runner version.</span><button data-r="${id}">Play runner</button></div>`).join('')}
$('cards').onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.n)startTrain(b.dataset.n);else if(b.dataset.q)startSushi(b.dataset.q);else if(b.dataset.l)startTower(b.dataset.l);else if(b.dataset.c)startCandy(b.dataset.c);else if(b.dataset.i)startImposter(b.dataset.i);else location.href='runner/index.html#'+b.dataset.r};
hub();loop();
