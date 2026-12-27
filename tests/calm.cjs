const fs=require('node:fs'),assert=require('node:assert/strict'),vm=require('node:vm');
const game=fs.readFileSync('docs/game.js','utf8');
const model=fs.readFileSync('docs/base.js','utf8');
const timing=game.slice(game.indexOf('function teaAmount('),game.indexOf('function stopInput('));
const store=new Map();
const context={assert,console,matchMedia:()=>({matches:false}),document:{getElementById:()=>null},localStorage:{getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)}};
vm.runInNewContext(model+'\n'+timing+'\n'+`
let tested=0,o;
assert.equal(state.line[0].name,'珍珠鮮奶茶');
assert.equal(state.line[0].amount,250);
for(let i=0;i<9;i++)for(let b=0;b<3;b++)for(let s=0;s<4;s++)for(let ice=0;ice<3;ice++){
 o=makeOrder(0,i,b,s,ice);
 const c={...o,ml:o.amount};assert.ok(c.ml>=200&&c.ml<=400);
 const a=assess(o,c,0);assert.equal(a.total,o.price+8);assert.equal(a.stars,5);
 for(const k of [...fields,'tea']){const bad=assess(o,{...c,[k]:(c[k]+1)%3},0);assert.ok(bad.stars<5);assert.equal(bad.errors.length,1)}
 assert.equal(assess(o,{...c,ml:o.amount+15},0).stars,5);
 assert.equal(assess(o,{...c,ml:o.amount-16},0).stars,4);
 const hold=212+(o.amount-22)/.147+22/.046;
 assert.equal(Math.round(teaAmount({ml:0,realStart:100},100+hold)),o.amount);
 assert.equal(teaAmount({ml:0,realStart:100},30000),460);
 tested++
}
for(let day=1;day<=100;day++){
 const q=day===1?state.line:newDay(day,state.stamps);state.line=q;state.results=[];
 assert.equal(q.length,5);
 assert.equal(new Set(q.map(o=>o.recipe)).size,5);
 assert.equal(new Set(q.map(o=>o.g)).size,5);
 for(let i=0;i<q.length;i++){
  const o=q[i];const result=assess(o,{...o,ml:o.amount},streak());
  if(!state.stamps.includes(o.recipe))state.stamps.push(o.recipe);
  state.results.push(result);state.index=i+1;state.saved+=result.total;
  assert.equal(streak(),i+1);persist();assert.equal(restore().saved,state.saved)
 }
 if(day===1)assert.equal(total(),[65,30,70,45,45].reduce((x,y)=>x+y)+8+10+12+14+16);
 if(day>=2)assert.equal(state.stamps.length,9);
}
console.log(tested+' recipe combinations, 100 shifts, saving, tea metering, scoring and stamps OK');
`,context);
