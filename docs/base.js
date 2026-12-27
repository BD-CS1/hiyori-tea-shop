'use strict';
const $ = id=>document.getElementById(id);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)), lerp=(a,b,t)=>a+(b-a)*t;
const ease=t=>{t=clamp(t,0,1);return t*t*(3-2*t)};
const pad=n=>String(n).padStart(2,'0');
const random=arr=>arr[Math.floor(Math.random()*arr.length)];
function shuffle(arr){arr=[...arr];for(let i=arr.length-1;i>0;--i){let j=Math.floor(Math.random()*(i+1));[arr[j],arr[i]]=[arr[i],arr[j]]}return arr}
const leafPath='M16 17C10 11 13 5 16 1C20 6 21 12 16 17M15 25C7 23 2 18 1 10Q12 13 15 25M17 25Q21 13 31 10Q29 21 17 25';
const icons={
 leaf:'<path fill="currentColor" stroke="none" d="'+leafPath+'"/><path stroke-width="1.1" d="M16 16V30M16 27L9 19M16 27L24 18"/>',
 sun:'<g stroke="#ab6715" stroke-width="1.4" fill="#ffc248"><circle cx="16" cy="16" r="7"/><path stroke-width="2.7" d="M16 2V5M16 27V30M2 16H5M27 16H30M6 6L8 8M24 24L26 26M6 26L8 24M24 8L26 6"/></g>',
 coin:'<circle cx="16" cy="17" r="13.7" stroke="#9f561b" stroke-width="1.4" fill="#dd862b"/><circle cx="16" cy="15" r="13" stroke="#b77329" stroke-width="1" fill="#ffcf51"/><path d="M5 15 Q6 6 15 4" stroke="#fff0aa" stroke-width="2.4"/><circle cx="16" cy="15" r="9.5" stroke-width="1" stroke="#e19328" fill="#ffbe33"/><path stroke-width="2.4" d="M20 11C18 9 12 9 12 12Q12 14 16 15Q21 16 20 18C19 21 14 21 12 19M16 8V22" stroke="#a6521e"/>',
 book:'<path fill="#ffe4af" d="M16 8 C12 5 7 5 3 6V25Q10 23 16 26Q22 23 29 25V6Q21 4 16 8Z"/><path d="M16 8V26M7 11L12 12M7 15L12 16"/><path fill="#df8a45" stroke-width="1.4" d="M21 5V16L23.5 14L26 16V5Z"/>',
 sound:'<path d="M4 12V20H9L16 26V6L9 12Z" fill="currentColor"/><path d="M21 11Q26 16 21 21M25 7Q33 16 25 25" stroke-width="2.6"/>',
 mute:'<path d="M3 12V20H8L15 26V6L8 12Z" fill="currentColor"/><path stroke-width="2.8" d="M21 12L29 20M21 20L29 12"/>',
 pause:'<g fill="currentColor" stroke="none"><rect x="7" y="5" width="6.5" height="22" rx="2"/><rect x="18.5" y="5" width="6.5" height="22" rx="2"/></g>',
 play:'<path d="M8 5L26 16L8 27Z" fill="currentColor"/>',
 expand:'<path d="M4 12V5H11M21 5H28V12M28 20V27H21M11 27H4V20"/>',
 close:'<path d="M7 7L25 25M25 7L7 25" stroke-width="3"/>',
 receipt:'<path d="M9 5H23Q27 5 27 9V23L24 21L20 24L16 21L12 24L9 22ZM9 5Q5 5 5 9V12H9M14 10H22M14 15H19"/>',
 pen:'<path d="M18 5H7Q4 5 4 8V25Q4 28 7 28H22Q25 28 25 25V17"/><path d="M12 20L13 15L25 3Q26 2 28 4Q30 6 29 7L17 19Z" fill="currentColor" stroke-width="1.4"/>',
 cup:'<path d="M7 10L10 28H22L25 10M5 9H27L26 6H6Z M17 6L20 1H24"/><path d="M9 16H23M13 23H13.1M17 20H17.1M20 24H20.1" stroke-width="2.7"/>',
 star:'<path fill="currentColor" stroke-width="1.3" d="M16 2.5L20.5 11L30 12.4L23 19L24.6 29L16 24.5L7 29L9 19L2 12L11.6 11Z"/>',
 undo:'<path d="M6 13A11 11 0 1 1 7 23M5 5V14H14" stroke-width="2.7"/>',
 check:'<path d="M5 16L12 23L27 8" stroke-width="3.4"/>',
 clock:'<circle cx="16" cy="16" r="12"/><path d="M16 8V16L21 19"/>',
 tip:'<circle cx="16" cy="16" r="13"/><path d="M16 23V15M16 9V10" stroke-width="3"/>',
 ban:'<circle cx="16" cy="16" r="12"/><path d="M8 8L24 24"/>',
 drop:'<path d="M16 3C13 9 6 15 6 20A10 10 0 0 0 26 20C26 15 19 9 16 3Z"/><path d="M11 19Q11 23 15 24"/>',
 shake:'<g transform="rotate(25 16 16)"><path d="M8 13L11 28H21L24 13L20 8H12ZM8 13H24M12 8L11 3H21L20 8"/></g><path d="M5 9L8 5M26 23L23 27"/>',
 heart:'<path fill="currentColor" d="M16 28C8 22 2 16 2 10C2 3 11 1 16 8C21 1 30 3 30 10C30 16 24 22 16 28Z"/>',
 spark:'<path fill="currentColor" stroke="none" d="M16 0Q18 14 29 16Q18 18 16 32Q14 18 3 16Q14 14 16 0"/>',
};
const icon=(id,cl='')=>'<svg aria-hidden="true" class="i '+cl+'" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round">'+icons[id]+'</svg>';
const btn=(action,label,symbol,cl='mainBtn',attrs='')=>'<button type="button" data-do="'+action+'" class="'+cl+'" '+attrs+'>'+(symbol?icon(symbol):'')+label+'</button>';
const roundBtn=(action,title,symbol)=>btn(action,'',symbol,'round','aria-label="'+title+'" title="'+title+'"');
const times=['10:00','11:30','13:00','15:30','17:00'];
const guests=[
 {name:'小晴',a:0,b:472,y:.102,size:.92,hello:'早安呀！我想來一杯',like:'珍珠好Ｑ，跟我想的一樣好喝！',again:'今天也想喝你們家的'},
 {name:'阿哲',a:474,b:1061,y:.079,size:.96,hello:'你好，麻煩幫我做一杯',like:'這個茶香剛剛好。開會前就靠它了！',again:'趁開會前，來一杯'},
 {name:'林阿嬤',a:1062,b:1536,y:.135,size:.91,hello:'天氣真熱，幫我泡杯',like:'這杯真好喝，明天再來找你！',again:'散步回來，想喝杯'},
 {name:'福伯',a:0,b:545,y:.093,size:.93,hello:'剛送完貨，來一杯',like:'哎呀，真消暑！這杯有夠讚！',again:'今天跑了好幾趟，來杯'},
 {name:'小葵',a:546,b:1022,y:.097,size:.96,hello:'嗨！花店剛忙完，想喝杯',like:'好清爽！下次帶束花來給你。',again:'今天換個口味，我要杯'},
 {name:'阿朗',a:1024,b:1536,y:.096,size:.91,hello:'我想帶一杯',like:'就是這個味道！我要推薦給同學。',again:'今天下課早，來杯'}
];
const teaNames=['紅茶','綠茶','烏龍茶'];
const fields=['flavor','topping','sugar','ice'];
const opts={flavor:['純茶','鮮奶','檸檬'],topping:['不加料','珍珠','茶凍'],sugar:['無糖','微糖','半糖','全糖'],ice:['去冰','少冰','正常冰']};
const recipes=['日月潭紅茶','茉莉綠茶','炭焙烏龍茶','鮮奶茶','茉莉鮮奶綠','烏龍鮮奶茶','檸檬紅茶','檸檬綠茶','檸檬烏龍'];
const basePrice=[30,30,35,55,55,60,45,45,50];
function makeOrder(g,recipe,topping,sugar,ice){
 const tea=recipe%3,flavor=Math.floor(recipe/3),amount=[350,250,300][flavor]+[50,0,-50][ice];
 return {g,recipe,tea,flavor,topping,sugar,ice,amount,name:(topping?opts.topping[topping]:'')+recipes[recipe],price:basePrice[recipe]+(topping?10:0)};
}
function newDay(day,prior=[]){
 if(day===1)return [[0,3,1,2,1],[1,1,0,0,2],[2,5,2,1,0],[4,7,0,2,1],[3,2,1,3,2]].map(p=>makeOrder(...p));
 const people=shuffle([0,1,2,3,4,5]).slice(0,5);
 const menu=shuffle(recipes.map((_,i)=>i)).sort((a,b)=>Number(prior.includes(a))-Number(prior.includes(b)));
 return people.map((g,i)=>makeOrder(g,menu[i],random([0,0,1,2]),random([0,1,2,3]),random([0,1,2])));
}
function assess(o,c,streak){
 let errors=[],delta=Math.abs(o.amount-c.ml),points=100;
 if(o.tea!==c.tea){errors.push('茶底要用'+teaNames[o.tea]);points-=32}
 if(delta>15){errors.push('茶量'+(c.ml>o.amount?'多':'少')+'了 '+delta+' ml');points-=delta>50?22:12}
 for(const [i,k] of fields.entries())if(o[k]!==c[k]){
  let name=opts[k][o[k]];
  errors.push((o[k]===0?'要':'想要')+name);points-=[25,18,14,14][i];
 }
 points=Math.max(0,points);
 const stars=points===100?5:points>=80?4:points>=60?3:points>=40?2:1;
 const tip=stars===5?5+Math.min(10,streak*2)+(delta<=5?3:0):stars===4?2:0;
 const price=Math.round(o.price*[0,.25,.5,.8,1,1][stars]);
 return {errors,points,stars,price,tip,total:price+tip,exact:delta<=5};
}
const saveKey='hiyori.tw.play.1';
function initial(){return {v:1,day:1,line:newDay(1),index:0,results:[],saved:0,stamps:[],best:0,mute:false,music:true,motion:!matchMedia('(prefers-reduced-motion: reduce)').matches,pending:null}}
function restore(){
 try{const s=JSON.parse(localStorage.getItem(saveKey));if(s?.v===1&&s.line?.length===5&&s.index>=0&&s.index<=5)return s}catch{}
 return initial();
}
let state=restore(),storageOK=true;
function persist(){try{localStorage.setItem(saveKey,JSON.stringify(state));storageOK=true}catch{storageOK=false}}
function total(){return state.results.reduce((a,b)=>a+b.total,0)}
function streak(){let n=0; for(let i=state.results.length-1;i>=0&&state.results[i].stars===5;--i)++n;return n}
const sound=(()=>{
 let ctx,buffer,gain,loop=null,ready=false;
 const track=$('track');
 function start(){
  ready=true;
  try{
   if(!ctx){
    ctx=new(window.AudioContext||window.webkitAudioContext)();
    gain=ctx.createGain();gain.connect(ctx.destination);
    fetch('sounds/tea.mp3').then(r=>r.arrayBuffer()).then(a=>ctx.decodeAudioData(a)).then(b=>buffer=b).catch(()=>{});
   }
   if(ctx.state==='suspended')ctx.resume().catch(()=>{});
  }catch{}
  sync()
 }
 function sync(){
  if(gain)gain.gain.value=state.mute?0:1;
  track.volume=$('modal').open?.09:.225;
  if(!ready||document.hidden||!state.music||state.mute)track.pause();
  else if(track.paused)track.play().catch(()=>{});
 }
 function tone(hz,vol=.12,t=.13,delay=0,end=0,kind='sine'){
  if(!ctx||state.mute||document.hidden)return;
  let now=ctx.currentTime+delay,osc=ctx.createOscillator(),env=ctx.createGain();
  osc.type=kind;osc.frequency.setValueAtTime(hz,now);
  if(end)osc.frequency.exponentialRampToValueAtTime(end,now+t*.85);
  env.gain.setValueAtTime(.0001,now);env.gain.exponentialRampToValueAtTime(vol,now+.006);env.gain.exponentialRampToValueAtTime(.0001,now+t);
  osc.connect(env).connect(gain);osc.start(now);osc.stop(now+t+.01);
 }
 function play(from,to,vol=1,repeat=false,rate=1){
  if(!buffer||!ctx||state.mute)return;
  let node=ctx.createBufferSource(),env=ctx.createGain(),t=ctx.currentTime;
  node.buffer=buffer;node.playbackRate.value=rate;node.loop=repeat;
  if(repeat){stop();node.loopStart=from+.04;node.loopEnd=to;loop={node,env}}
  env.gain.setValueAtTime(0,t);env.gain.linearRampToValueAtTime(vol,t+.018);
  node.connect(env).connect(gain);
  if(repeat)node.start(t,from);
  else {let len=(to-from)/rate;env.gain.setValueAtTime(vol,t+len-.05);env.gain.linearRampToValueAtTime(0,t+len);node.start(t,from,to-from)}
 }
 function stop(){
  if(!loop)return;
  const {node,env}=loop;
  env.gain.cancelScheduledValues(ctx.currentTime);
  env.gain.setTargetAtTime(0,ctx.currentTime,.014);node.stop(ctx.currentTime+.07);loop=null;
 }
 function fx(s){
  if(s==='warn'){tone(680,.12,.18,0,410,'triangle');tone(680,.12,.24,.155,350,'triangle')}
  if(s==='tap'){tone(590,.065,.1,0,320);tone(980,.024,.07)}
  if(s==='bell'){tone(1340,.105,1.3);tone(2702,.034,.65);tone(2015,.037,.9,.1)}
  if(s==='chime'){tone(1910,.057,1.55);tone(2432,.035,1.4,.14);tone(3215,.018,1,.21)}
  if(s==='pour')play(.56,3.18,4.6,true);
  if(s==='shake')play(9.26,14.68,6.7,true,.88);
  if(s==='rattle')play(9.22+Math.random()*.2,9.98,6.9,false,.85+Math.random()*.22);
  if(s==='ice')play(6.02,7.25,.64);
  if(s==='add')play(.68,1.47,4,false,1.2);
  if(s==='pearl')for(let i=0;i<5;i++)tone(290+i*48,.08,.12,i*.076,520+i*35);
  if(s==='thud'){tone(148,.2,.19,0,60,'triangle');tone(820,.04,.12,.085,400)}
  if(s==='coin'){tone(1396,.085,.18);tone(1883,.065,.45,.096)}
  if(s==='yes'){tone(923,.08,.23,0,1130);tone(1340,.03,.24,.07)}
 }
 return {start,sync,stop,fx};
})();

