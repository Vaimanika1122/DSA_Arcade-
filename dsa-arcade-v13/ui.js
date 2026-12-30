// Home screen skin only; game logic is untouched.
(()=>{
const svg=(body,w=300,h=180)=>`url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 ${w} ${h}' preserveAspectRatio='xMidYMid slice'>${body}</svg>`)}")`;
const art=(a,b,e)=>svg(`<defs><linearGradient id='g' x2='1' y2='1'><stop stop-color='${a}'/><stop offset='1' stop-color='${b}'/></linearGradient></defs><rect width='300' height='180' fill='url(#g)'/><circle cx='240' cy='40' r='60' fill='#fff' opacity='.15'/><path d='M0 150L70 90l60 50 60-70 110 90v20H0z' fill='#000' opacity='.25'/><text x='150' y='105' font-size='78' text-anchor='middle'>${e}</text>`);
const arts=[['#ff9f1c','#7b2d8e','🏗️'],['#ff6b9d','#5b2a86','🍣'],['#19c3b1','#23307a','🚂'],['#0ea5e9','#1e3a8a','🧩'],['#f59e0b','#7c2d12','🏃']].map(a=>art(...a));
document.head.insertAdjacentHTML('beforeend',`<style>:root{--train:${arts[2]}}${arts.map((a,i)=>`#cards .card:nth-child(${i+1}){--art:${a}}`).join('')}</style>`);
const icon={Dashboard:'M3 3h8v8H3zM13 3h8v8h-8zM3 13h8v8H3zM13 13h8v8h-8z',Game:'M7 7h10a6 6 0 010 12l-3-3h-4l-3 3A6 6 0 017 7zM11 3h2v4h-2z',Favorites:'M12 21C-6 9 6-2 12 7c6-9 18 2 0 14z',Store:'M7 8a5 5 0 0110 0h3l1 13H3L4 8zm2 0h6a3 3 0 00-6 0z',Following:'M12 3a3 3 0 110 6 3 3 0 010-6zM5 11a3 3 0 110 6 3 3 0 010-6zM19 11a3 3 0 110 6 3 3 0 010-6zM12 15a3 3 0 110 6 3 3 0 010-6z',Setting:'M12 2l9 5v10l-9 5-9-5V7zm0 6a4 4 0 100 8 4 4 0 000-8z','Log out':'M10 3h10v18H10v-6h5V9h-5zM2 12l6-6v4h6v4H8v4z'};
const badge={Game:5};
const who=(e,a,b)=>`<div class="who"><span class="av">${e}</span><div>${a}<small>${b}</small></div></div>`;
const c=(f,x,y,r)=>`<circle cx='${x}' cy='${y}' r='${r}' fill='${f}'/>`;
const hair=[[34,62],[30,82],[40,48],[106,62],[110,82],[100,48]].map(p=>c('#3b2016',...p,16)).join('');
const boy=`<svg id="mascot" viewBox="0 0 140 250" aria-hidden="true"><defs><radialGradient id="sk" cx=".35" cy=".3"><stop stop-color="#e0a27a"/><stop offset="1" stop-color="#8a5134"/></radialGradient></defs>
<path d="M48 190h20v45H48zM74 190h20v45H74z" fill="#374151"/><path d="M38 232h32v14H36zM72 232h32l2 14H72z" fill="#a85d24" stroke="#fff" stroke-width="2"/>
<path d="M36 130q34-18 70 0l14 68-18 4-6-34v34H46v-34l-6 34-18-4z" fill="#8b4a2b"/><path d="M58 126h26l4 76H54z" fill="#4a3228"/><text x="71" y="164" font-size="17" font-weight="800" fill="#eee" text-anchor="middle">DSA</text>
${hair.replace(/&/g,'')}${c('url(#sk)',70,82,38)}${c('#22130c',56,86,6)}${c('#22130c',84,86,6)}${c('#fff',58,84,2)}${c('#fff',86,84,2)}<path d="M62 106q8-4 16 0" stroke="#5a2a1c" stroke-width="3" fill="none"/>
<path d="M32 66Q36 14 70 14t38 52q-38-14-76 0z" fill="#d9bb8c"/><path d="M32 66q38-14 76 0v-12q-38-13-76 0z" fill="#c4a373"/>${c('#d9bb8c',70,13,9)}${c('url(#sk)',28,204,9)}${c('url(#sk)',114,204,9)}</svg>`;
document.body.insertAdjacentHTML('afterbegin',`<aside id="side">${who('🧑‍💻','Player','DSA Arcade')}<nav>${Object.entries(icon).map(([n,d])=>`<button data-m="${n}"><svg viewBox="0 0 24 24"><path fill-rule="evenodd" d="${d}"/></svg>${n}${badge[n]?`<em>${badge[n]}</em>`:''}</button>`).join('')}</nav><div id="promo"><div class="pic"></div><button class="x" aria-label="Close">✕</button><b>Train Panic</b>Practise linked lists at the busy station.<button id="go">Start playing</button></div>${boy}</aside>`);
const menu=$('menu'),cards=$('cards'),canvas=$('c');
cards.insertAdjacentHTML('beforebegin',`<div class="top"><h2>Learn how games actually work!</h2><input id="find" type="search" placeholder="🔍 Search" aria-label="Search games"><button id="bag" aria-label="Store">🛍️</button><button id="bell" aria-label="Notifications">🔔</button></div><div class="hero"><div id="slot"></div><div id="stats"></div></div>`);
// Drop your own licensed character at assets/mascot.png to replace the drawn one.
const img=new Image();img.id='mascot';img.alt='';img.onload=()=>$('mascot').replaceWith(img);img.src='assets/mascot.png';
const stats=()=>$('stats').innerHTML=who('🏆','Level '+(1+(profile.xp/500|0)),'Player level')+who('⚡',profile.xp+' XP','Experience')+who('🪙',profile.coins+' coins','Wallet');
const place=()=>{const home=!menu.hidden;document.body.classList.toggle('g',!home);(home?$('slot'):$('stage')).prepend(canvas);if(home)stats();resize()};
new MutationObserver(place).observe(menu,{attributes:true,attributeFilter:['hidden']});place();
addEventListener('resize',resize);
const soon=n=>modal(n,'This section is coming soon.',[['OK',()=>{}]]);
$('side').onclick=e=>{const b=e.target.closest('button');if(!b)return;const m=b.dataset.m;b.blur();
  if(menu.hidden){const q=[...$('ctl').querySelectorAll('button')].find(x=>x.textContent.includes('Pause'));if(q)q.click();return}
  if(b.id==='go')cards.querySelector('[data-n]').click();
  else if(b.className==='x')$('promo').hidden=true;
  else if(m==='Dashboard')menu.scrollTo({top:0,behavior:'smooth'});
  else if(m==='Game')cards.scrollIntoView({behavior:'smooth'});
  else if(m==='Setting')modal('Settings','Sound is '+(profile.mute?'off':'on')+'.',[[profile.mute?'Turn sound on':'Turn sound off',()=>{profile.mute=!profile.mute;save()}],['Close',()=>{}]]);
  else if(m==='Following'&&window.DSA_API)DSA_API.openLeaderboardModal('all');
  else if(m==='Log out'&&window.DSA_API)DSA_API.openAccountModal();
  else soon(m)};
$('bag').onclick=()=>soon('Store');$('bell').onclick=()=>modal('Notifications','You have no new notifications.',[['OK',()=>{}]]);
$('find').oninput=e=>{for(const d of cards.children)d.hidden=!d.textContent.toLowerCase().includes(e.target.value.toLowerCase())};
})();
