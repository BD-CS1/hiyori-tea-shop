'use strict';
const levels=[
 {name:'午休來客',rank:'入門',sizes:[2,1,1],limit:135,hearts:3,open:2,interval:18,base:.44,rate:.24,tip:'逐杯做好放上托盤，最後一杯完成時整單交付。'},
 {name:'放學人潮',rank:'進階',sizes:[2,1,2,2],limit:165,hearts:3,open:3,interval:16,base:.53,rate:.28,tip:'封膜後挑出正確的杯貼，貼錯扣 3 秒。'},
 {name:'下班尖峰',rank:'困難',sizes:[2,2,1,3,2],limit:190,hearts:2,open:3,interval:14,base:.58,rate:.29,tip:'每杯都要核對杯貼。遇到雙料，先加珍珠，再加茶凍。'},
 {name:'夜市團購',rank:'專家',sizes:[3,2,2,3,1,3],limit:210,hearts:2,open:4,interval:11,base:.62,rate:.265,tip:'雙料、杯貼再加限時封膜！指針進入金色區再按，失手扣 3 秒。'}
];
for(const l of levels)l.total=l.sizes.reduce((a,b)=>a+b,0);
const shiftKey='hiyori.tw.rush.1';
function openShift(level){
 const l=levels[level],people=shuffle(guests.map((_,i)=>i));
 let items=0;
 const orders=l.sizes.map((size,i)=>{
  const g=people[i],tea=shuffle([0,1,2]),flavors=shuffle([0,1,2]);
  const cups=tea.slice(0,size).map((base,j)=>{
   let dual=level>=2&&items%(level===2?3:2)===0;
   let topping=dual?1:random(level<2?[0,1,2]:[1,2]);
   const item=makeOrder(g,flavors[j]*3+base,topping,random([0,1,2,3]),random([0,1,2]));
   if(dual){item.second=2;item.name='雙料'+recipes[item.recipe];item.price+=10}
   items++;return item
  });
  return {g,cups}
 });
 return {level,orders,at:0,arrived:l.open,tray:[],done:0,elapsed:0,penalty:0,patience:100,hearts:l.hearts,chain:0,longest:0,points:0,faults:0,misses:0,pending:null}
}
const remaining=r=>Math.max(0,levels[r.level].limit-r.elapsed-r.penalty);
const waiting=r=>Math.max(0,r.arrived-r.at-1);
const group=r=>r.orders[r.at];
const currentOrder=r=>group(r).cups[r.tray.length];
const timeText=sec=>pad(Math.floor(Math.ceil(sec)/60))+':'+pad(Math.ceil(sec)%60);
const shiftResult=r=>r.hearts<=0?'hearts':remaining(r)<=0?'time':r.patience<=0?'patience':r.at>=r.orders.length?'win':'';
function tickShift(r,dt){
 const l=levels[r.level];
 while(dt>0&&r.patience>0&&remaining(r)>0){
  const until=r.arrived<r.orders.length?(r.arrived-l.open+1)*l.interval-r.elapsed:Infinity;
  const span=Math.min(Math.max(0,until),dt,remaining(r));
  r.patience=Math.max(0,r.patience-span*(l.base+waiting(r)*l.rate));
  r.elapsed+=span;dt-=span;
  if(until<=span)r.arrived++;else break
 }
}
function slip(r){r.penalty+=3;r.misses++;r.chain=0}
function checkTray(r,drink){
 const target=currentOrder(r),report=assess(target,drink,0);
 if(target.second&&drink.second!==target.second)report.errors.push('第二份要茶凍');
 if(report.errors.length){
  r.hearts--;r.chain=0;r.faults++;return {error:report.errors.join('、')}
 }
 r.tray.push({...drink});r.done++;r.chain++;r.longest=Math.max(r.chain,r.longest);
 const full=r.tray.length===group(r).cups.length;
 const add=100+(report.exact?20:0)+Math.min(5,r.chain-1)*10+(full?50:0);
 r.points+=add;r.patience=Math.min(100,r.patience+10+(full?8:0));
 if(full){
  r.at++;r.tray=[];
  r.arrived=Math.min(r.orders.length,Math.max(r.arrived,r.at+1))
 }
 return {full,add,exact:report.exact}
}
function scoreShift(r){
 const won=shiftResult(r)==='win',spare=Math.floor(remaining(r));
 const stars=won?1+Number(!r.faults)+Number(!r.faults&&!r.misses&&spare>=levels[r.level].limit*.15):0;
 return {stars,score:r.points+(won?spare*5+Math.round(r.patience):0)}
}
function stickerChoices(target){
 return shuffle([target,{...target,sugar:(target.sugar+random([1,2,3]))%4},{...target,ice:(target.ice+random([1,2]))%3}])
}
function readShifts(){
 try{
  let s=JSON.parse(localStorage.getItem(shiftKey));
  if(s?.v===1&&Array.isArray(s.records)&&levels[s.selected]&&(!s.run||
   (levels[s.run.level]&&s.run.orders?.length===levels[s.run.level].sizes.length&&!shiftResult(s.run)&&currentOrder(s.run))))return s
 }catch{}
 return {v:1,selected:0,run:null,active:false,records:[]}
}
let shifts=readShifts(),rush=null,shiftStorage=true;
function saveShifts(){
 try{localStorage.setItem(shiftKey,JSON.stringify(shifts));shiftStorage=true}catch{shiftStorage=false}
}
