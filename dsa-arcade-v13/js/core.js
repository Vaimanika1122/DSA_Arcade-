// Shared renderer, models, profile, sound and modal
const $=id=>document.getElementById(id);
const R=new THREE.WebGLRenderer({canvas:$('c'),antialias:true});R.shadowMap.enabled=true;R.setPixelRatio(Math.min(devicePixelRatio,2));
const cam=new THREE.PerspectiveCamera(50,1,.1,300);
let scene, tick=()=>{};
function resize(){const w=$('c').clientWidth,h=$('c').clientHeight;if(!w||!h)return;R.setSize(w,h,false);cam.aspect=w/h;cam.fov=w<h?70:50;cam.updateProjectionMatrix()}
addEventListener('resize',resize);
function newScene(sky){scene=new THREE.Scene();scene.background=new THREE.Color(sky);scene.fog=new THREE.Fog(sky,40,110);
  scene.add(new THREE.HemisphereLight(0xffffff,0x555577,.8));const s=new THREE.DirectionalLight(0xfff1d0,.85);s.position.set(10,20,12);s.castShadow=true;s.shadow.mapSize.set(2048,2048);
  Object.assign(s.shadow.camera,{left:-20,right:20,top:20,bottom:-20});scene.add(s)}
function mesh(g,c,x=0,y=0,z=0,p=scene){const m=new THREE.Mesh(g,new THREE.MeshStandardMaterial({color:c,roughness:.6,flatShading:true}));m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;p.add(m);return m}
const box=(w,h,d)=>new THREE.BoxGeometry(w,h,d),cyl=(a,b,h,n=16)=>new THREE.CylinderGeometry(a,b,h,n),ball=r=>new THREE.IcosahedronGeometry(r,1);
const group=(x=0,y=0,z=0,p=scene)=>{const g=new THREE.Group();g.position.set(x,y,z);p.add(g);return g};
let profile={xp:0,coins:0,stars:{},best:{}};
try{Object.assign(profile,JSON.parse(localStorage.getItem('dsa3')))}catch(e){}
const save=()=>{try{localStorage.setItem('dsa3',JSON.stringify(profile))}catch(e){}};
let audio;
function beep(f,d=.12){if(profile.mute)return;try{audio=audio||new AudioContext();const o=audio.createOscillator(),g=audio.createGain();o.frequency.value=f;g.gain.setValueAtTime(.08,audio.currentTime);g.gain.exponentialRampToValueAtTime(.001,audio.currentTime+d);o.connect(g).connect(audio.destination);o.start();o.stop(audio.currentTime+d)}catch(e){}}
function modal(h,p,buttons){$('mh').textContent=h;$('mp').textContent=p;$('mb').innerHTML='';
  buttons.forEach(([t,fn])=>{const b=document.createElement('button');b.textContent=t;b.style.margin='6px';b.onclick=()=>{$('modal').hidden=true;fn()};$('mb').append(b)});$('modal').hidden=false}
const clock=new THREE.Clock();
function loop(){requestAnimationFrame(loop);tick(Math.min(clock.getDelta(),.05),clock.elapsedTime);R.render(scene,cam)}
