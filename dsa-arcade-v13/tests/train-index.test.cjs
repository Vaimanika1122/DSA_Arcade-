// Run with: node --test tests/train-index.test.cjs
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
function harness(values=[]){
 const elements={};
 const element=id=>elements[id]??={value:'0',textContent:'',innerHTML:'',children:[],addEventListener(){},prepend(x){this.children.unshift(x)}};
 const context={window:{},$:element,addEventListener(){},beep(){},modal(h,p){context.error=p},document:{querySelectorAll:()=>[],createElement:()=>({})}};
 let source=fs.readFileSync(path.join(__dirname,'../js/train.js'),'utf8');
 source=source.replace('window.stopTrain=()=>S=null;',`window.testTrain={OPS,CODE,act,mission,list,set(s){S=s},state(){return S}}; carriage=data=>({data,next:null,g:{position:{x:0}}}); window.stopTrain=()=>S=null;`);
 vm.runInNewContext(source,context);
 const api=context.window.testTrain;
 const nodes=values.map(data=>({data,next:null}));nodes.forEach((node,i)=>node.next=nodes[i+1]??null);
 api.set({head:nodes[0]??null,path:[],all:[],level:'easy',m:{k:'search',v:values[0],pos:0},i:0});
 return {api,element,context,nodes,values:()=>Array.from(api.list(),n=>n.data)};
}
const drain=generator=>Array.from(generator);
test('HEAD and subsequent search-by-index operations use 0-based indexes',()=>{
 for(let index=0;index<3;index++){
  const h=harness([10,20,30]);const steps=drain(h.api.OPS.get(index));
  assert.equal(h.api.state().cur.data,[10,20,30][index]);
  assert.match(steps.at(-1)[1],new RegExp(`Index ${index} holds carriage ${[10,20,30][index]}`));
 }
});
test('Insert at index 0, middle, and length; delete at index 0, middle, and last',()=>{
 for(const [index,expected] of [[0,[99,10,20,30]],[1,[10,99,20,30]],[3,[10,20,30,99]]]){
  const h=harness([10,20,30]);drain(h.api.OPS.at({data:99,next:null},index));assert.deepEqual(h.values(),expected);
 }
 for(const [index,expected] of [[0,[20,30]],[1,[10,30]],[2,[10,20]]]){
  const h=harness([10,20,30]);drain(h.api.OPS.delAt(null,index));assert.deepEqual(h.values(),expected);
 }
});
test('Value search reports index 0 for HEAD but counts one comparison',()=>{
 for(const [value,index] of [[10,0],[30,2]]){
  const h=harness([10,20,30]);const steps=drain(h.api.OPS.search(value));
  assert.match(steps.at(-1)[1],new RegExp(`index ${index} after ${index+1} comparisons`));
 }
 const h=harness([10,20,30]);assert.match(drain(h.api.OPS.search(99)).at(-1)[1],/3 comparisons/);
});
test('Index 0 is accepted and resolves the right search mission',()=>{
 const h=harness([10,20,30]);h.element('tpos').value='0';h.api.act('get');
 assert.equal(h.api.state().task,true);assert.ok(h.api.state().gen);
});
test('Reject negative, fractional and length indexes for existing nodes',()=>{
 for(const value of ['-1','0.5','3']){
  const h=harness([10,20,30]);h.element('tpos').value=value;h.api.act('get');
  assert.equal(h.api.state().gen,undefined);assert.ok(h.context.error);
 }
});
test('End insertion uses length and end deletion uses length minus one',()=>{
 const h=harness([10,20,30]);h.api.act('end');drain(h.api.state().gen);assert.equal(h.values().length,4);assert.deepEqual(h.values().slice(0,3),[10,20,30]);
 const d=harness([10,20,30]);d.api.act('delEnd');drain(d.api.state().gen);assert.deepEqual(d.values(),[10,20]);
});
test('Empty-list insertion accepts index 0 and rejects index 1',()=>{
 const h=harness();h.api.act('at');drain(h.api.state().gen);assert.equal(h.values().length,1);
 const bad=harness();bad.element('tpos').value='1';bad.api.act('at');assert.ok(bad.context.error);
});
