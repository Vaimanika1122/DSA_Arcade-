// Find the Imposter: Linear and Binary Search run as step generators over the suspect array.
// Photos, magnifier, LOW/MID/HIGH markers, panel, counters and C-code highlight all read the same state S.
(()=>{
const CODE={
linear:['int linearSearch(int arr[], int n, int key) {','  for (int i = 0; i < n; i++) {','    if (arr[i] == key) {','      return i;','    }','  }','  return -1;','}'],
binary:['int binarySearch(int arr[], int n, int key) {','  int low = 0, high = n - 1;','  while (low <= high) {','    int mid = low + (high - low) / 2;','    if (arr[mid] == key)','      return mid;','    else if (arr[mid] < key)','      low = mid + 1;','    else','      high = mid - 1;','  }','  return -1;','}']};
const NAME={linear:'Linear Search',binary:'Binary Search'};
const BIG={linear:'Best O(1) | Average O(n) | Worst O(n) | works on unsorted data',binary:'Best O(1) | Average O(log n) | Worst O(log n) | needs SORTED data'};
const WHY={linear:'Linear Search checks suspects one by one from index 0 until it finds the target or runs out of suspects (return -1).',binary:'Binary Search checks the MIDDLE suspect. Because the list is sorted, one comparison tells us which half cannot contain the target, so half the suspects are eliminated each time.'};
const COL={cur:0xfacc15,mid:0xfb923c,lo:0x22c55e,hi:0x3b82f6,out:0x475569,ok:0x22c55e,idle:0x94a3b8};
const hex=c=>'#'+c.toString(16).padStart(6,'0');
const RANKS=[[0,'Rookie'],[300,'Detective'],[800,'Inspector'],[1500,'Chief']];
const rank=()=>RANKS.filter(r=>profile.xp>=r[0]).pop()[1];
const SPD=[['Normal',1],['Fast',.45],['Slow',1.8]];
const NAMES=['Alex Gray','Bella Cruz','Carl Voss','Dina Park','Eli Stone','Fay Moreno','Gus Hale','Hana Lee','Ivo Blank','Jade Ross','Kai Dunn','Lena Fox'];
const SKIN=[0xf2c29b,0xd9a066,0x8d5524,0xffdbac],HAIR=[0x2b1b0e,0x111827,0xb45309,0x9ca3af,0x7c2d12];
const rnd=n=>Math.random()*n|0;
let S=null;
const slot=(i,n)=>{const rows=n>6?2:1,cols=Math.ceil(n/rows),r=i/cols|0,c=i%cols;return[(c-(cols-1)/2)*2.5,rows===1?6.6:r?5.1:8.7]};

// ---------- cases ----------
const isSortedArr=a=>a.every((x,i)=>!i||a[i-1]<=x);
function mkIds(n,sorted){const a=[];let v=100+rnd(30);for(let i=0;i<n;i++){a.push(v);v+=3+rnd(14)}
 if(!sorted){for(let i=n-1;i>0;i--){const j=rnd(i+1);[a[i],a[j]]=[a[j],a[i]]}if(isSortedArr(a))[a[0],a[1]]=[a[1],a[0]]}return a}
function cases(level){return{
 easy:[{t:'The Missing Wallet',n:8,sorted:true},{t:'The Shuffled Lineup',n:8,sorted:false},{t:'Not on the List',n:8,sorted:true,missing:true}],
 medium:[{t:'The Night Shift',n:10,sorted:false},{t:'The Vanishing Witness',n:10,sorted:false,missing:true},{t:'Pick Your Method',n:10,sorted:rnd(2)===0,choose:true,limit:120}],
 hard:[{t:'Rush Hour Heist',n:12,sorted:false,limit:80},{t:'The Ghost Suspect',n:12,sorted:true,missing:true,limit:60},{t:'THE MASTER IMPOSTER',n:12,sorted:false,limit:90,boss:true,choose:true}]}[level]}

// ---------- algorithms ----------
const ST=(s,line,msg)=>{s.line=[].concat(line);s.msg=msg;s.log.push(msg);s.prev=s.now;s.now=s.alg==='linear'?`i=${s.cur<0?'-':s.cur}`:`low=${s.lo} mid=${s.mid<0?'-':s.mid} high=${s.hi}`};
const G={
*linear(s){const a=s.arr;
 for(let i=0;i<a.length;i++){s.cur=i;s.cmp++;ST(s,2,`Is arr[${i}] = ${a[i].id} equal to the target ${s.target}?`);yield;
  if(a[i].id===s.target){s.found=i;s.result=i;ST(s,3,`Match! The imposter is at index ${i}. return ${i};`);yield;return}
  s.elim[i]=true;ST(s,2,`${a[i].id} is not ${s.target}. Clear this suspect and move to the next index.`);yield}
 s.cur=-1;s.result=-1;ST(s,6,'End of the list and no match. return -1; (suspect not in the lineup).');yield},
*binary(s){const a=s.arr;s.lo=0;s.hi=a.length-1;ST(s,1,`low = 0, high = ${s.hi}. Every suspect is still in range.`);yield;
 while(s.lo<=s.hi){ST(s,2,`low (${s.lo}) <= high (${s.hi}), so the range is not empty.`);yield;
  s.mid=s.lo+((s.hi-s.lo)>>1);ST(s,3,`mid = low + (high - low) / 2 = ${s.mid}.`);yield;
  s.cmp++;const m=a[s.mid].id;ST(s,4,`Compare arr[${s.mid}] = ${m} with the target ${s.target}.`);yield;
  if(m===s.target){s.found=s.mid;s.result=s.mid;ST(s,5,`Equal! The imposter is at index ${s.mid}. return ${s.mid};`);yield;return}
  if(m<s.target){const o=s.lo;for(let k=s.lo;k<=s.mid;k++)s.elim[k]=true;s.lo=s.mid+1;ST(s,[6,7],`${m} < ${s.target}: the target must be to the RIGHT. Eliminate indices ${o} to ${s.mid}. low = ${s.lo}.`);yield}
  else{const o=s.hi;for(let k=s.mid;k<=s.hi;k++)s.elim[k]=true;s.hi=s.mid-1;ST(s,[8,9],`${m} > ${s.target}: the target must be to the LEFT. Eliminate indices ${s.mid} to ${o}. high = ${s.hi}.`);yield}}
 s.mid=-1;s.result=-1;ST(s,11,`low (${s.lo}) > high (${s.hi}): nothing left to search. return -1;`);yield}};

// ---------- 3D ----------
function lab(t,bg,fg,w,h,cw=256,ch=96){const c=document.createElement('canvas');c.width=cw;c.height=ch;const x=c.getContext('2d');if(bg){x.fillStyle=bg;x.fillRect(0,0,cw,ch)}x.fillStyle=fg;x.font=`bold ${ch*.6|0}px sans-serif`;x.textAlign='center';x.fillText(t,cw/2,ch*.72,cw-12);
 const s=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(c),depthTest:false,transparent:true}));s.scale.set(w,h,1);scene.add(s);return s}
function faceTex(p){const c=document.createElement('canvas');c.width=160;c.height=200;const x=c.getContext('2d'),sk=hex(SKIN[p.id%4]),hr=hex(HAIR[p.id%5]);
 x.fillStyle='#f3ead3';x.fillRect(0,0,160,200);x.fillStyle='#cbd5e1';x.fillRect(0,0,160,150);x.fillStyle='#475569';x.beginPath();x.arc(80,170,52,Math.PI,0);x.fill();
 x.fillStyle=sk;x.beginPath();x.arc(80,78,42,0,7);x.fill();x.fillStyle=hr;x.beginPath();x.arc(80,66,44,Math.PI,0);x.fill();
 x.fillStyle='#111';x.fillRect(64,78,8,8);x.fillRect(90,78,8,8);x.fillRect(70,102,22,4);
 x.fillStyle='#111827';x.fillRect(0,150,160,50);x.fillStyle='#fde047';x.font='bold 34px sans-serif';x.textAlign='center';x.fillText('ID '+p.id,80,186);
 return new THREE.CanvasTexture(c)}
function screenTex(t){const c=document.createElement('canvas');c.width=256;c.height=160;const x=c.getContext('2d');x.fillStyle='#052e16';x.fillRect(0,0,256,160);x.fillStyle='#4ade80';x.font='bold 22px monospace';x.textAlign='center';x.fillText(t[0],128,40);x.font='bold 64px monospace';x.fillText(t[1],128,105);x.font='16px monospace';x.fillText(t[2],128,140);return new THREE.CanvasTexture(c)}
function office(){newScene(0x1b1840);const P={lights:[],fan:null};
 mesh(box(80,1,50),0x6b4a2f,0,-.5,0);mesh(box(70,22,.5),0x7c5c8a,0,10,-12);mesh(box(.5,22,40),0x6d5180,-30,10,-2);mesh(box(.5,22,40),0x6d5180,30,10,-2);
 for(let i=-14;i<15;i++){const h=5+rnd(14);mesh(box(2.4,h,2),0x1f2a55,i*2.6,h/2-2,-28);for(let y=0;y<h-2;y+=1.6)if(rnd(3))P.lights.push(mesh(box(.5,.6,.1),0xfde047,i*2.6+(rnd(3)-1)*.6,y+.4-2,-26.9))}
 for(const x of[-22,-16,16,22]){mesh(box(5.6,8,.3),0x0b1230,x,9,-11.6);mesh(box(.3,8.4,.4),0xf1f5f9,x,9,-11.4);mesh(box(5.9,.3,.4),0xf1f5f9,x,9,-11.4)}
 const moon=mesh(ball(1.4),0xfff7c2,-19,16,-27);moon.material.emissive.set(0xfff7c2);
 const bw=14.5,bh=11;mesh(box(bw+2,bh+1.2,.3),0xb08968,0,6.9,-11.7);mesh(box(bw+2.4,bh+1.6,.15),0x5b3a1e,0,6.9,-11.8);
 mesh(box(24,.5,5.5),0x8b5a2b,0,1.5,3);for(const x of[-11,11])mesh(box(.6,1.5,4.8),0x6b4423,x,.7,3);
 P.screens=[-7,7].map(x=>{mesh(box(4,2.6,.3),0x111827,x,3.2,1.6);return mesh(box(3.6,2.2,.1),0xffffff,x,3.2,1.8)});mesh(box(.6,.5,.4),0x374151,-7,2,1.6);mesh(box(.6,.5,.4),0x374151,7,2,1.6);
 mesh(box(3,.1,1.6),0x1f2937,0,1.8,2.6);for(let i=0;i<4;i++)mesh(box(1.3,.12,1.8),[0xfde68a,0xfecaca,0xbfdbfe,0xd9f99d][i],-3+i*1.1,1.85+i*.04,4);
 mesh(cyl(.4,.5,.15),0x111827,4,1.8,3.4);mesh(cyl(.05,.05,1.4),0x111827,4,2.5,3.4);const lampH=mesh(cyl(.2,.8,.7),0x22c55e,4,3.3,3.4);P.lampL=new THREE.PointLight(0xffd9a0,.9,34);P.lampL.position.set(4,3.5,3.4);scene.add(P.lampL);
 const g=group(10,2.6,3.5);mesh(ball(.55),0x38bdf8,0,.5,0,g);mesh(cyl(.5,.3,.3),0x92400e,0,0,0,g);
 for(const x of[-26,26]){mesh(box(3.4,8,2.6),0x64748b,x,4,-9.5);for(let y=1;y<8;y+=2)mesh(box(2.9,1.6,.2),0x94a3b8,x,y,-8.1);mesh(box(.8,.15,.15),0x111827,x,6.3,-7.9)}
 for(let i=0;i<5;i++)mesh(box(1.6,1.2,1.6),[0xc08457,0xb45309,0xa16207][i%3],-18+(i%3)*1.8,.6+(i>>1)*1.25,-6);
 mesh(box(22,.2,.2),0xfef9c3,0,19.5,-4).material.emissive.set(0xfef08a);
 P.fan=group(14,18.6,-4);for(let i=0;i<4;i++){const b=mesh(box(4,.08,.6),0x78350f,2,0,0,P.fan);b.parent.remove(b);const h=group(0,0,0,P.fan);h.rotation.y=i*Math.PI/2;h.add(b)}
 P.mag=group(0,6,-7.2);mesh(new THREE.TorusGeometry(.8,.12,8,24),0xfacc15,0,0,0,P.mag);const gl=mesh(cyl(.72,.72,.04,24),0xbae6fd,0,0,0,P.mag);gl.rotation.x=Math.PI/2;gl.material.transparent=true;gl.material.opacity=.35;mesh(cyl(.1,.12,1.4),0x7c2d12,.9,-.9,0,P.mag).rotation.z=.7;
 return P}

function build(c){if(S.objs)S.objs.forEach(o=>scene.remove(o));S.objs=[];const n=c.n,rows=n>6?2:1,cols=Math.ceil(n/rows),W=cols*2.5+1.6,Hh=rows===1?5:9;
 const bd=mesh(box(W,Hh,.25),0xc08a4a,0,rows===1?6.6:6.9,-9.9);S.objs.push(bd);
 const ids=mkIds(n,c.sorted);S.target=c.missing?(()=>{let t=ids[rnd(n)]+1;while(ids.includes(t))t++;return t})():ids[rnd(n)];
 S.arr=ids.map((id,k)=>({id,name:NAMES[(id*7+k)%12]}));S.orig=S.arr.slice();
 S.arr.forEach((p,i)=>{const[x,y]=slot(i,n),g=group(x,y,-9.6);const fr=mesh(box(1.95,2.45,.1),0xf8fafc,0,0,0,g);fr.material.transparent=true;
  const pl=new THREE.Mesh(new THREE.PlaneGeometry(1.75,2.2),new THREE.MeshBasicMaterial({map:faceTex(p),transparent:true}));pl.position.z=.08;g.add(pl);
  p.g=g;p.fr=fr;p.pl=pl;p.alpha=1;S.objs.push(g)});
 for(let i=0;i<n;i++){const[x,y]=slot(i,n),t=lab('['+i+']','','#fde047',.9,.45,128,64);t.position.set(x,y-1.75,-9.4);S.objs.push(t);S.objs.push(mesh(ball(.12),0xef4444,x,y+1.15,-9.45));
  if(i+2<n){const[x2,y2]=slot(i+2,n),ln=new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(x,y+1.15,-9.4),new THREE.Vector3((x+x2)/2,(y+y2)/2+.6,-9.2),new THREE.Vector3(x2,y2+1.15,-9.4)]),new THREE.LineBasicMaterial({color:0xdc2626}));scene.add(ln);S.objs.push(ln)}}
 const wp=group(-W/2-2.2,6.6,-9.6);mesh(box(2.6,3.4,.1),0xfef3c7,0,0,0,wp);S.objs.push(wp);
 const tx=screenTex(['CASE FILE',c.missing?'ID '+S.target+' ?':'ID '+S.target,'FIND THE IMPOSTER']),wm=new THREE.Mesh(new THREE.PlaneGeometry(2.3,1.45),new THREE.MeshBasicMaterial({map:tx}));wm.position.set(0,.7,.08);wp.add(wm);
 const wl=lab('WANTED',null,'#b91c1c',2,.7,256,96);wl.position.set(wp.position.x,wp.position.y+1.75,-9.4);S.objs.push(wl);
 S.P.screens.forEach(m=>{m.material.map=screenTex(['TARGET ID','#'+S.target,c.missing?'may be absent!':'is in the list']);m.material.needsUpdate=true})}

// ---------- state / panel ----------
const isSorted=()=>isSortedArr(S.arr.map(p=>p.id));
const st=i=>S.found===i?'ok':i===S.mid?'mid':(S.alg==='binary'&&S.lo!=null&&i===S.lo&&!S.elim[i])?'lo':(S.alg==='binary'&&S.hi!=null&&i===S.hi&&!S.elim[i])?'hi':S.elim[i]?'out':i===S.cur?'cur':'idle';
function reset(){Object.assign(S,{gen:null,started:false,done:false,auto:false,cmp:0,cur:-1,mid:-1,lo:null,hi:null,found:-1,elim:[],result:undefined,line:[],log:[],msg:'',prev:'-',now:'-',wait:0,endT:0,flashT:0,sortCmp:0});S.msg=`Pick Linear or Binary Search, then press Next step or Auto search.`}
function load(ci){S.ci=ci;const c=S.cs[ci];S.c=c;build(c);reset();S.alg='linear';S.time=0;S.limit=c.limit||0;S.over=false;S.usedSort=false;render();btns()}
function render(){const n=S.arr.length,c=S.c,alg=S.alg,lh={};
 if(alg==='binary'&&S.lo!=null){(lh[S.lo]=lh[S.lo]||[]).push('LOW');(lh[S.hi]=lh[S.hi]||[]).push('HIGH')}if(S.mid>=0)(lh[S.mid]=lh[S.mid]||[]).push('MID');
 $('viz').innerHTML=S.arr.map((p,i)=>{const s=st(i);return `<div class="ab" style="background:${hex(COL[s])};color:${s==='cur'?'#111':'#fff'};opacity:${s==='out'?.45:1}"><small>[${i}]</small><b>${p.id}</b><em>${(lh[i]||(s==='cur'?['CHECK']:s==='ok'?['FOUND']:[''])).join('/')}</em></div>`}).join('');
 const cleared=S.elim.filter(Boolean).length,vars=alg==='linear'?`i = ${S.cur<0?'-':S.cur}`:`low = ${S.lo??'-'}   mid = ${S.mid<0?'-':S.mid}   high = ${S.hi??'-'}`;
 $('state').textContent=`${NAME[alg]}   |   Target ID: ${S.target}${c.missing?'  (may be absent)':''}\n${vars}\nCurrent: ${S.now}\nPrevious: ${S.prev}\nComparisons: ${S.cmp}   Progress: ${cleared}/${n} cleared\nLineup sorted: ${isSorted()?'YES':'NO'}${S.sortCmp?'  (sort comparisons '+S.sortCmp+')':''}\nResult: ${S.result===undefined?'?':S.result}\n${BIG[alg]}`;
 $('code').innerHTML=CODE[alg].map((l,i)=>`<div class="${S.line.includes(i)?'on':''}">${l.replace(/</g,'&lt;').replace(/>/g,'&gt;')}</div>`).join('');
 $('why').textContent=(S.msg?S.msg+'\n':'')+WHY[alg];$('log').innerHTML=S.log.slice(-7).reverse().map(t=>`<li>${t}</li>`).join('');
 $('msg').textContent=S.flashT>0?S.flash:S.started?S.msg:`CASE ${S.ci+1}/${S.cs.length}: ${c.t.toUpperCase()}. Find suspect ID ${S.target}${c.missing?' (they might not be here, return -1)':''}.${c.choose?' Choose your algorithm wisely.':''}`}
const say=t=>{S.flash=t;S.flashT=5;render()};
function btns(){$('ctl').innerHTML=['linear','binary'].map(a=>`<button data-m="${a}" ${S.alg===a?'class="need"':''}>${NAME[a]}</button>`).join('')+
 `<button data-m="sort">Sort suspects (S)</button><button data-m="next">Next step (N)</button><button data-m="auto">${S.auto?'Stop auto (A)':'Auto search (A)'}</button><button data-m="reset">Reset case (R)</button><button data-m="speed">Speed: ${SPD[S.spd||0][0]}</button><button data-m="learn">Learn</button><button data-m="sound">${profile.mute?'🔇':'🔊'}</button><button data-m="pause">Pause (Esc)</button>`}
function typing(){beep(1100,.02);setTimeout(()=>beep(900,.02),70);setTimeout(()=>beep(1250,.02),140)}
function step(){if(!S||S.paused||S.over)return;if(S.done)return say('Search finished. The case is being closed.');
 if(!S.started&&S.alg==='binary'&&!isSorted()){beep(150,.4);return say('Binary Search needs SORTED data: it assumes everything left of MID is smaller and everything right is larger. In this shuffled lineup that is false and the imposter could be thrown away. Press Sort suspects first!')}
 if(!S.gen){S.gen=G[S.alg](S);S.started=true}
 const r=S.gen.next();if(r.done){S.done=true;S.auto=false;S.endT=1.6;btns()}else typing();render()}
function sortSuspects(){const a=S.arr;reset();let sc=0,mv=0;for(let i=1;i<a.length;i++){const k=a[i];let j=i-1;while(j>=0){sc++;if(a[j].id>k.id){a[j+1]=a[j];mv++;j--}else break}a[j+1]=k}
 S.usedSort=true;S.sortCmp=sc;S.msg=`Suspects sorted by ID (insertion sort: ${sc} comparisons, ${mv} moves). Binary Search is now allowed.`;S.log.push(S.msg);beep(660,.15);render();btns();say(S.msg)}
function finish(){const c=S.c,n=S.arr.length,mine=S.cmp,stars=mine<=Math.ceil(Math.log2(n))+1?3:mine<=Math.ceil(n/2)?2:1,mult=c.boss?3:1,xp=(40+stars*20)*mult,coins=stars*20*mult;
 S.over=true;profile.imp=profile.imp||{ach:{},cases:0};const A=profile.imp.ach,got=[],ach=(k,t)=>{if(!A[k]){A[k]=1;got.push(t)}};
 ach('first','🏅 First Case Solved');if(S.alg==='binary'&&n>=10)ach('bin','🏅 Binary Detective');if(S.result===-1)ach('miss','🏅 Not on the List');if(S.usedSort&&S.alg==='binary')ach('sort','🏅 Sorted Out');if(c.boss)ach('boss','🏅 Master Imposter Caught');
 S.stars=(S.stars||[]);S.stars[S.ci]=stars;profile.xp+=xp;profile.coins+=coins;profile.imp.cases++;
 for(let i=0;i<40;i++){const m=mesh(box(.2,.2,.05),[0xfacc15,0xef4444,0x22c55e,0x38bdf8][i%4],0,8,-6);m.userData.v=[Math.random()*10-5,6+Math.random()*6,Math.random()*4];S.conf.push(m);S.objs.push(m)}
 beep(660,.2);setTimeout(()=>beep(990,.5),200);const last=S.ci===S.cs.length-1,lv=S.level,txt=`${'⭐'.repeat(stars)} ${NAME[S.alg]}: ${S.result===-1?'returned -1 (not in the lineup)':'imposter found at index '+S.result}.\nComparisons ${mine}. +${xp} XP, +${coins} coins. Rank: ${rank()}.${got.length?'\n'+got.join('\n'):''}`;
 if(last){const avg=Math.max(1,Math.round(S.stars.reduce((a,b)=>a+b,0)/S.stars.length));profile.imp[lv]=Math.max(avg,profile.imp[lv]||0)}save();
 modal(last?(c.boss?'🕵️ THE MASTER IMPOSTER IS CAUGHT!':'🎉 Level cleared'):'🔍 CASE SOLVED!',txt,last?[['Replay level',()=>startImposter(lv)],['Dashboard',hub]]:[['Next case',()=>load(S.ci+1)],['Dashboard',hub]])}
function fail(){S.over=true;beep(150,.5);modal('⏰ Time is up','The trail went cold before you solved it.',[['Retry case',()=>load(S.ci)],['Dashboard',hub]])}
function pause(){if(!S||S.paused||S.over)return;S.paused=true;modal('Paused','The office is quiet.',[['Resume',()=>S.paused=false],['Restart level',()=>startImposter(S.level)],['Dashboard',hub]])}
function learn(){S.paused=true;modal('Learn searching','Linear Search: look at each suspect in order. Works on any list. Up to n comparisons.\nBinary Search: only on a SORTED list. Check the middle, throw away the half that cannot hold the target. About log2(n) comparisons.\nBoth return the index of the target, or -1 if it is not there.\n\nSorting first costs extra work, so for one search on a small shuffled list Linear can win. For many searches, sort once and use Binary.',[['Back to the case',()=>S.paused=false]])}

function update(dt,t){const P=S.P,n=S.arr.length;if(S.flashT>0){S.flashT-=dt;if(S.flashT<=0)render()}
 if(!S.paused&&!S.over){S.time+=dt;if(S.limit&&S.time>=S.limit)return fail()}
 if(S.auto&&!S.paused&&!S.over){S.wait-=dt;if(S.wait<=0){step();S.wait=.9*SPD[S.spd||0][1]}}
 if(S.done&&!S.over&&!S.paused){S.endT-=dt;if(S.endT<=0)finish()}
 P.fan.rotation.y+=dt*2;P.lampL.intensity=.85+Math.sin(t*9)*.05+(Math.random()<.02?-.3:0);if(Math.random()<.03){const l=P.lights[rnd(P.lights.length)];if(l)l.material.color.set(Math.random()<.6?0xfde047:0x1f2a55)}
 S.arr.forEach((p,i)=>{const[x,y]=slot(i,n),s=st(i),k=Math.min(1,dt*8),g=p.g;g.position.x+=(x-g.position.x)*k;g.position.y+=(y-g.position.y)*k;
  const hot=s!=='idle'&&s!=='out',tgt=s==='out'?.22:1;p.alpha+=(tgt-p.alpha)*Math.min(1,dt*5);p.fr.material.opacity=p.pl.material.opacity=p.alpha;
  p.fr.material.color.set(s==='idle'?0xf8fafc:COL[s]);p.fr.material.emissive.set(hot?COL[s]:0x000000);p.fr.material.emissiveIntensity=s==='ok'?.8+Math.sin(t*8)*.3:.35;
  const sc=s==='ok'?1.12+Math.sin(t*6)*.04:hot?1.05:1;g.scale.set(sc,sc,1);g.position.z=-9.6+(hot?.35:0)});
 const f=S.found>=0?S.found:S.alg==='linear'?S.cur:S.mid,vis=f>=0&&!S.over||S.found>=0;P.mag.visible=!!vis;
 if(f>=0){const[x,y]=slot(f,n);P.mag.position.x+=(x+.3-P.mag.position.x)*Math.min(1,dt*6);P.mag.position.y+=(y-.2-P.mag.position.y)*Math.min(1,dt*6);P.mag.position.z=-8.6;P.mag.rotation.z=Math.sin(t*5)*.15}
 const pos=(m,i,dx,dy)=>{m.visible=i!=null&&i>=0&&S.alg==='binary'&&S.started&&!S.done;if(m.visible){const[x,y]=slot(i,n);m.position.set(x+dx,y+dy,-9)}};
 pos(S.tags.lo,S.lo,-.45,1.65);pos(S.tags.hi,S.hi,.45,1.65);pos(S.tags.mid,S.mid,0,2.15);
 const cx=f>=0?slot(f,n)[0]*.25:0;S.cx=(S.cx||0)+(cx-(S.cx||0))*Math.min(1,dt*2);cam.position.set(S.cx+Math.sin(t*.2)*.8,8,f>=0?16:18.5);cam.lookAt(S.cx*.5,6.4,-9);
 for(const m of[...S.conf]){const v=m.userData.v;v[1]-=16*dt;m.position.x+=v[0]*dt;m.position.y+=v[1]*dt;m.position.z+=v[2]*dt;m.rotation.x+=dt*6;if(m.position.y<-1){scene.remove(m);S.conf.splice(S.conf.indexOf(m),1)}}
 const left=S.limit?Math.max(0,Math.ceil(S.limit-S.time)):Math.round(S.time),h=[`⏱ ${left}s`,`Case ${S.ci+1}/${S.cs.length}`,NAME[S.alg],`Compares ${S.cmp}`,`${rank()}`,`${profile.xp} XP`,`${profile.coins} 🪙`].map(v=>`<span>${v}</span>`).join('');if(h!==S.h)$('hud').innerHTML=S.h=h}

window.stopImposter=()=>S=null;
window.startImposter=level=>{$('menu').hidden=true;$('game').hidden=$('panel').hidden=false;resize();
 const P=office();S={level,cs:cases(level),P,paused:true,conf:[],objs:null,h:'',cx:0,spd:0,stars:[]};
 S.tags={lo:lab('LOW','#16a34a','#fff',1,.4,128,56),hi:lab('HIGH','#2563eb','#fff',1,.4,128,56),mid:lab('MID','#ea580c','#fff',1,.4,128,56)};Object.values(S.tags).forEach(x=>x.visible=false);
 $('pt').textContent='Suspect array';$('viz').className='cf';load(0);
 tick=(dt,t)=>{if(!S)return;try{update(dt,t)}catch(e){console.error(e);$('msg').textContent='Display error: '+e.message}};
 modal('Find the Imposter',`Detective, one suspect in the lineup matches the target ID. Pick Linear or Binary Search and step through it. Binary Search only works on sorted data, so sort first if the lineup is shuffled. If the ID is not in the lineup, the search must return -1. Fewer comparisons earn more stars. ${S.cs.length} cases await.`,[['Open the case file',()=>S.paused=false]])};
const run=k=>{if(!S||S.over&&k!=='sound')return;
 if(k==='pause')return pause();if(k==='learn'&&!S.paused)return learn();if(S.paused)return;
 if(k==='sound'){profile.mute=!profile.mute;save();return btns()}
 if(k==='linear'||k==='binary'){if(S.alg!==k){const o=S.arr;reset();S.alg=k;S.arr=o;btns();render();say(NAME[k]+' selected. '+(k==='binary'&&!isSorted()?'Warning: the lineup is NOT sorted yet.':''))}}
 else if(k==='sort')sortSuspects();else if(k==='next'){S.auto=false;btns();step()}
 else if(k==='auto'){if(S.done)return;S.auto=!S.auto;S.wait=0;btns();say(S.auto?'Auto search running. Press A to stop.':'Auto search stopped.')}
 else if(k==='reset'){const al=S.alg,o=S.orig.slice();reset();S.alg=al;S.arr=o;btns();render();say('Case reset: the lineup is back to its original order.')}
 else if(k==='speed'){S.spd=((S.spd||0)+1)%3;btns();say('Auto speed: '+SPD[S.spd][0])}};
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('#ctl [data-m]');if(b&&S){b.blur();try{run(b.dataset.m)}catch(err){console.error(err);$('msg').textContent='Error: '+err.message}}},true);
addEventListener('keydown',e=>{const k={n:'next',a:'auto',r:'reset',s:'sort',escape:'pause'}[e.key.toLowerCase()];if(k&&S&&$('modal').hidden){e.preventDefault();run(k)}});
})();
