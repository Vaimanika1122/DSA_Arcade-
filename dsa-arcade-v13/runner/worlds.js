// Each world holds a real data structure; methods return {op,line,good,bad}
const L = () => String.fromCharCode(65 + Math.random() * 26 | 0);
const rnd = n => Math.random() * n | 0;
const WORLDS = [
{ id:'stack', name:'Tower Tumble', ds:'Stack', icon:'🏛️', a:'#f97316', b:'#7c2d12', sky:0xffa95c, ground:0x8a5a3b, goal:12, item:'BLOCK',
  help:'Collect blocks to push. E pops. Capacity is 6.', action:'Pop top (E)', big:'push, pop, peek: O(1)',
  code:['push(x): if (size==CAP) overflow();','         a[++top] = x;','pop():   return a[top--];'],
  init(){ this.s=[]; },
  pick(){ if(this.s.length==6) return {op:'Stack overflow',line:0,bad:true}; const x=L(); this.s.push(x); return {op:'push('+x+')',line:1,good:1}; },
  act(){ return this.s.length ? {op:'pop() → '+this.s.pop(),line:2} : {op:'Underflow: stack is empty',line:2}; },
  hit(){ return this.act(); },
  view(){ return this.s.map((x,i)=>[x,i==this.s.length-1?'hot':'',i==this.s.length-1?'top':i]).reverse(); } },
{ id:'queue', name:'Sushi Rush', ds:'Circular queue', icon:'🍣', a:'#ec4899', b:'#831843', sky:0xffc2d1, ground:0x9f4b5f, goal:10, item:'GUEST',
  help:'Pick up guests to enqueue them. Press E to serve whoever is at the front.', action:'Serve front (E)', big:'enqueue, dequeue: O(1)',
  code:['if (size==CAP) full();','a[(front+size++) % CAP] = x;','x = a[front]; front=(front+1)%CAP; size--;'],
  init(){ this.q=Array(6).fill(null); this.f=0; this.n=0; this.id=1; },
  pick(){ if(this.n==6) return {op:'Queue full, a guest left',line:0,bad:true}; const x='G'+this.id++; this.q[(this.f+this.n++)%6]=x; return {op:'enqueue('+x+')',line:1}; },
  act(){ if(!this.n) return {op:'Queue is empty',line:2}; const x=this.q[this.f]; this.q[this.f]=null; this.f=(this.f+1)%6; this.n--; return {op:'dequeue() → '+x,line:2,good:1}; },
  hit(){ return {op:'You tripped',line:0}; },
  view(){ return this.q.map((x,i)=>[x||'–',x?(i==this.f?'hot':''):'dim',i==this.f?'front':i]); } },
{ id:'list', name:'Train Station Panic', ds:'Linked list', icon:'🚂', a:'#14b8a6', b:'#134e4a', sky:0x8ee3f5, ground:0x3f6b57, goal:8, item:'COACH',
  help:'Collect coaches to insert at the tail. Build 8. E removes the head.', action:'Delete head (E)', big:'walk to tail or node: O(n), delete head: O(1)',
  code:['while (p.next != null) p = p.next;','p.next = new Node(x);','head = head.next;','prev.next = prev.next.next;'],
  init(){ this.head=null; this.n=0; },
  nodes(){ const r=[]; for(let p=this.head;p;p=p.next) r.push(p); return r; },
  pick(){ const node={v:L()+rnd(10),next:null}, t=this.nodes().pop(); t?t.next=node:this.head=node; this.n++; return {op:'insertTail('+node.v+')',line:1,set:this.n}; },
  act(){ if(!this.head) return {op:'List is empty',line:2}; const v=this.head.v; this.head=this.head.next; this.n--; return {op:'deleteHead() → '+v,line:2,set:this.n}; },
  hit(){ const r=this.nodes(), i=rnd(r.length); if(i==0) return this.act(); const v=r[i].v; r[i-1].next=r[i].next; this.n--; return {op:'delete('+v+')',line:3,set:this.n}; },
  view(){ return this.nodes().map((p,i)=>[p.v+' →',i?'':'hot',i?'node':'head']).concat([['null','dim']]); } },
{ id:'search', name:'Find the Impostor', ds:'Binary search', icon:'🕵️', a:'#22c55e', b:'#14532d', sky:0x86c98f, ground:0x2f5d34, goal:4, gates:['<','=','>'],
  help:'Run through the gate that compares the target with mid: smaller, equal or larger.', big:'O(log n)',
  code:['mid = (lo + hi) / 2;','if (t < a[mid]) hi = mid - 1;','else if (t > a[mid]) lo = mid + 1;','else return mid;'],
  init(){ let v=0; this.arr=Array.from({length:15},()=>v+=1+rnd(6)); this.reset(); },
  reset(){ this.lo=0; this.hi=14; this.t=this.arr[rnd(15)]; },
  mid(){ return (this.lo+this.hi)>>1; },
  ask(){ return 'Find '+this.t+'. Compare it with a[mid] = '+this.arr[this.mid()]; },
  gate(l){ const m=this.mid(), v=this.arr[m], c=this.t<v?0:this.t==v?1:2;
    if(l!=c) return {op:'Wrong gate, try again',line:0,bad:true};
    if(c==1){ const op='Found '+v+' at index '+m; this.reset(); return {op,line:3,good:1}; }
    c?this.lo=m+1:this.hi=m-1; return {op:c?'lo = '+this.lo:'hi = '+this.hi,line:c?2:1}; },
  view(){ return this.arr.map((v,i)=>[v,i<this.lo||i>this.hi?'dim':i==this.mid()?'hot':'',i]); } },
{ id:'sort', name:'Candy Factory', ds:'Bubble sort', icon:'🍬', a:'#8b5cf6', b:'#3b0764', sky:0xc4a7ff, ground:0x5b3f8c, goal:2, gates:['SWAP','','KEEP'],
  help:'Look at the highlighted pair. Take the left gate to swap it or the right gate to keep it.', big:'O(n²) comparisons',
  code:['for (end = n-1; end > 0; end--)','  for (i = 0; i < end; i++)','    if (a[i] > a[i+1]) swap(i, i+1);'],
  init(){ this.a=Array.from({length:6},()=>1+rnd(99)); this.i=0; this.end=5; },
  ask(){ return 'Is '+this.a[this.i]+' > '+this.a[this.i+1]+'? Swap or keep.'; },
  gate(l){ if(l==1) return {op:'Missed the gates',line:1}; const a=this.a,i=this.i,s=a[i]>a[i+1];
    if(s!=(l==0)) return {op:'Wrong choice, try again',line:2,bad:true};
    if(s)[a[i],a[i+1]]=[a[i+1],a[i]];
    if(++this.i>=this.end){ this.i=0; this.end--; }
    if(a.every((v,k)=>!k||a[k-1]<=v)){ this.init(); return {op:'Array sorted!',line:0,good:1}; }
    return {op:s?'swap':'keep',line:2}; },
  view(){ return this.a.map((v,i)=>[v,i>this.end?'ok':i==this.i||i==this.i+1?'hot':'',i]); } }
];
