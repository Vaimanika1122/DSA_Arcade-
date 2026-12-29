// One scenery set and obstacle style per world
let decor=[];
const glow=(r,c,x,y,z,p)=>{const m=mesh(ball(r),c,x,y,z,p);m.material.emissive.set(c);return m};
function person(p,x,z,c,hat){mesh(cyl(.25,.35,.9),c,x,.6,z,p);mesh(ball(.28),0xf2b48c,x,1.33,z,p);if(hat)mesh(cyl(.3,.2,.45),0xffffff,x,1.7,z,p)}
const SCENE={
 stack(g,s,i){ // temple
  mesh(box(1.6,.6,1.6),0x8d2f1f,s*.6,.3,0,g);mesh(cyl(.45,.55,4.5,12),0xd9693a,s*.6,2.8,0,g);mesh(box(1.5,.35,1.5),0xf2b632,s*.6,5.2,0,g);
  mesh(box(3,1,5),i%4<2?0xb3261e:0x1f7a5a,s*2.5,5.8,0,g);mesh(box(3.4,.3,5),0xffc83d,s*2.5,6.4,0,g);
  if(i%3==0){mesh(box(.8,1.3,.8),0xc62828,-s*.7,.65,2,g);mesh(box(1,.2,1),0xffc83d,-s*.7,1.4,2,g);glow(.38,0xffa726,-s*.7,1.85,2,g)}},
 queue(g,s,i){ // sushi kitchen
  mesh(box(1.6,1,5),0x127c7c,0,.5,0,g);mesh(box(1.8,.12,5),0xf4f7f7,0,1.06,0,g);
  for(let k=-2;k<3;k+=1.3){mesh(cyl(.4,.4,.08,16),0x243b53,0,1.17,k,g);mesh(cyl(.22,.22,.22),0xffffff,0,1.32,k,g);mesh(box(.5,.14,.3),[0xff7043,0xe53950,0xffca28][(i+k+3|0)%3],0,1.48,k,g)}
  person(g,s*1.7,0,i%3?0xffffff:0xe8833a,i%3);mesh(box(.3,6,5),0x8fd8d2,s*3.2,3,0,g);mesh(box(.4,.2,5),0x0f5e5e,s*3,3.6,0,g);
  if(i%3==0)glow(.45,0xff5a36,0,4,0,g)},
 list(g,s,i){ // desert rail station
  if(s<0){mesh(box(3.5,.5,5),0xb39ddb,0,.25,0,g);for(let k=0;k<3;k++)person(g,.3,k*1.3-1.3,[0x43a047,0xec407a,0xfb8c00,0x1e88e5][(i+k)%4]);if(i%4==0)mesh(box(.4,3,4),0x7e57c2,-1.8,1.5,0,g)}
  else if(i%6<3){mesh(box(2.2,1.8,4.4),0x5e35b1,1,1.5,0,g);mesh(box(2.4,.25,4.6),0xffc83d,1,2.5,0,g);for(const k of[-1.4,1.4])mesh(cyl(.5,.5,2.4,14),0x212121,1,.5,k,g).rotation.z=Math.PI/2}
  else{mesh(cyl(.35,.35,2.6),0x43a047,1,1.3,0,g);mesh(cyl(.2,.2,1),0x43a047,1.6,1.8,0,g);mesh(ball(1.4),0xd8743a,4,.4,1,g)}},
 search(g,s,i){ // jungle
  mesh(cyl(.3,.5,5),0x6d4323,s,2.5,0,g);for(let k=0;k<6;k++){const l=mesh(box(3,.12,.8),k%2?0x2e9e48:0x1f7a38,s,5,0,g);l.rotation.set(0,k,-.35)}
  for(let k=0;k<3;k++)mesh(ball(.7),0x3fae4a,-s*.3+k*.5*s,.4,k-1,g);
  if(i%5==0){mesh(box(1.4,2.4,1.2),0x8f9779,-s*.4,1.2,2,g);mesh(box(1.7,1.2,1.4),0xa4ad8b,-s*.4,3,2,g);for(const e of[-.35,.35])glow(.13,0xffd54f,-s*.4+e,3.1,2.75,g)}
  if(i%7==0){mesh(box(1.1,.7,.8),0x8d5524,-s,.35,-1,g);mesh(box(1.2,.2,.9),0xffc83d,-s,.8,-1,g)}},
 sort(g,s,i){ // candy factory
  const c=[0xff5da2,0x4dd0e1,0xffd54f,0xab7df6][i%4];
  mesh(box(1.4,.8,5),0x26a6b5,0,.4,0,g);for(let k=-2;k<3;k++)glow(.28,[0xff5da2,0xffd54f,0x66bb6a][(k+i+2)%3],0,1.1,k,g).material.emissiveIntensity=.3;
  if(i%3==0){mesh(box(2.6,3,3),c,s*2.5,1.5,0,g);mesh(cyl(.9,.9,.3,20),0xffffff,s*1.1,1.8,0,g).rotation.z=Math.PI/2;mesh(ball(1.1),0xff8ac4,s*2.5,4,0,g)}
  else{mesh(cyl(.1,.1,3.5),0xffffff,s*2,1.7,0,g);mesh(cyl(1,1,.3,24),c,s*2,4,0,g).rotation.x=Math.PI/2;mesh(cyl(.5,.5,.34,24),0xffffff,s*2,4,0,g).rotation.x=Math.PI/2}
  mesh(box(.3,7,.3),0xfff3e0,s*5,3.5,0,g)}};
const LOOK={stack:[0x1d5670,0x6b5a52,0x30262b,0x3d2f2a,.08],queue:[0xffe3a8,0xf2a541,0xc97b2a,0xffd27f,.08],list:[0xffc766,0xc9975a,0xedb95e,0x5d3a1a,.3],search:[0xa8e6b0,0x9c7443,0x2f6b34,0x7d5a32,.05],sort:[0x9fe3ff,0xfbe3c4,0xf7b8d2,0xf3a6c0,.15]};
function theme(w){
  const [sky,rd,ln,st,d]=LOOK[w.id];
  scene.background=new THREE.Color(sky);scene.fog=new THREE.Fog(sky,28,80);road.material.color.set(rd);land.material.color.set(ln);
  stripes.forEach(s=>{s.material.color.set(st);s.scale.set(30,1,d*3)});
  decor.forEach(o=>scene.remove(o));decor=[];
  const group=(x,z,still)=>{const g=new THREE.Group();g.position.set(x,0,z);g.userData.still=still;scene.add(g);decor.push(g);return g};
  for(let i=0;i<36;i++){const s=i%2?1:-1;SCENE[w.id](group(s*5,6-(i>>1)*5),s,i>>1)}
  if(w.id=='list'){const g=group(0,0,true);for(const x of[-2.8,-1.6,-.6,.6,1.6,2.8])mesh(box(.12,.15,100),0xcfd8dc,x,.08,-40,g)}
  if(w.id=='stack'||w.id=='search'){const g=group(0,-78,true);for(let k=-4;k<5;k++)if(k)mesh(ball(7),w.id=='stack'?0x24495c:0x4c8c5c,k*7,3+Math.abs(k),0,g);
    if(w.id=='search'){mesh(box(5,22,1),0xbdefff,0,8,-4,g)}}
}
function obstacle(id,g){
  if(id=='queue')for(let k=0;k<3;k++)mesh(cyl(.8-k*.12,.8-k*.12,.35,16),k%2?0x90a4ae:0x546e7a,0,.2+k*.37,0,g);
  else if(id=='search'){mesh(cyl(.45,.45,1.9),0x7c4a21,0,.55,0,g).rotation.z=Math.PI/2}
  else if(id=='sort'){mesh(cyl(.55,.8,1,16),0xe91e63,0,.5,0,g);mesh(ball(.45),0xff80ab,0,1,0,g)}
  else if(id=='list'){mesh(box(1.8,.35,.3),0xe53935,0,.8,0,g);for(const x of[-.7,.7])mesh(box(.2,1,.3),0xffffff,x,.5,0,g)}
  else{mesh(box(1.7,.9,1),0x8d6e63,0,.45,0,g);glow(.3,0xff7043,0,1.05,0,g)}
}
