const fs=require('node:fs'),assert=require('node:assert/strict'),vm=require('node:vm');
const store=new Map();
const context={assert,console,matchMedia:()=>({matches:false}),document:{getElementById:()=>null},localStorage:{getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)}};
const source=['base','shift'].map(k=>fs.readFileSync('docs/'+k+'.js','utf8')).join('\n');
function test(){
const before=JSON.stringify(state);persist();
let tested=0;
const good=r=>({...currentOrder(r),ml:currentOrder(r).amount});
for(let j=0;j<4;j++){
 let l=levels[j];
 for(let i=0;i<100;i++){
  let r=openShift(j);assert.equal(new Set(r.orders.map(g=>g.g)).size,l.sizes.length);
  assert.equal(waiting(r),l.open-1);
  if(j>1)assert.ok(currentOrder(r).second);
  for(let a of r.orders){
   assert.equal(new Set(a.cups.map(c=>c.recipe)).size,a.cups.length);
   for(let d of a.cups){
    assert.equal(currentOrder(r),d);
    let labels=stickerChoices(d);
    assert.equal(new Set(labels.map(v=>v.sugar+'-'+v.ice)).size,3);
    assert.equal(labels.filter(v=>v===d).length,1);
    tickShift(r,11.5);assert.equal(shiftResult(r),'');
    let res=checkTray(r,good(r));assert.ok(res.exact);
    assert.ok(r.patience<=100);tested++;
   }
   assert.equal(r.tray.length,0);
  }
  assert.equal(shiftResult(r),'win');assert.equal(r.done,l.total);assert.equal(scoreShift(r).stars,3);
 }
 let r=openShift(j),r2=JSON.parse(JSON.stringify(r));
 tickShift(r,l.interval*2+.1);
 for(let i=0;i<l.interval*20+1;i++)tickShift(r2,.1);
 assert.ok(Math.abs(r.patience-r2.patience)<.0001);assert.equal(r.arrived,r2.arrived);
 checkTray(r,good(r));assert.equal(r.tray.length,1);
 let d=currentOrder(r);
 for(let m=l.hearts;m>0;m--){let res=checkTray(r,{...good(r),ml:d.amount+16});assert.ok(res.error);assert.equal(r.hearts,m-1);assert.equal(r.tray.length,1);assert.equal(currentOrder(r),d)}
 assert.equal(shiftResult(r),'hearts');assert.equal(scoreShift(r).stars,0);
 r=openShift(j);r.elapsed=l.limit-1;tickShift(r,1.2);assert.equal(shiftResult(r),'time');
 r=openShift(j);tickShift(r,120);assert.equal(shiftResult(r),'patience');
 r=openShift(j);slip(r);assert.equal(remaining(r),l.limit-3);
 if(j>1)assert.ok(checkTray(r,{...good(r),second:1}).error);
 shifts.run=r;shifts.active=true;saveShifts();assert.equal(JSON.stringify(readShifts()),JSON.stringify(shifts));assert.equal(localStorage.getItem(saveKey),before);
 for(let pace of [10,11,12,13,14,15,16,18,21,24,28,32]){
  r=openShift(j);
  while(!shiftResult(r)){tickShift(r,pace);if(!shiftResult(r))checkTray(r,good(r))}
  if(shiftResult(r)!=='win'){console.log(l.name,pace,'sec/cup first failed',shiftResult(r),r.done);break}
 }
}
console.log('PASS',tested,'drinks, 400 shifts. Unique orders, queue drain, success + all three failures, 3-star threshold, stickers, two toppings, independent saves.');
}
vm.runInNewContext(source+'\n('+test.toString()+')()',context);
