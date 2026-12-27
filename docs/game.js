'use strict';
const view=$('game'),action=$('action'),hud=$('hud'),paper=$('ticket'),modal=$('modal');
const ctx=$('fx').getContext('2d'),stage=$('world');
const assets={};
for(let name of ['hands','props','guests2']){
 let image=new Image();image.src='art/'+name+'.webp';assets[name]=image;
}
const actualTime=()=>performance.now();
const bgFor={greet:'street',serve:'street',result:'street',summary:'street',tap:'brewers',mix:'kitchen',shake:'kitchen',seal:'kitchen',label:'kitchen',shiftEnd:'street'};
let originY=0,W=0,H=0,DPR=1,compact=false,land=false;
let phase='',o,who,cup,sub=0,last=0,t=0,started=0,choiceAt=-1000,inject=null,progress=0;
let shakeX=0,shakeY=0,kick=0,lastShake=-1000,velocity=0,lock=false;
let input=null,flowing=false,planeX=0,planeY=0,parX=0,parY=0,guestSide=0;
let sceneW,sceneH,sx,sy,ledge,topH,urnW,urnH,urnY,spout,cx,cy,ch,beforeX,startX=-500;
let toastTimeout,justServed=false,modalFocus=null;
let particles=[];
const cues={flavor:'選擇風味',topping:'加入配料',second:'加入第二份配料',sugar:'調整甜度',ice:'加入冰塊'};
const atlas={flavor:[-1,0,1],topping:[-1,3,4],second:[-1,3,4],sugar:[-1,2,2,2],ice:[-1,5,5]};
const tempDrink=()=>({tea:-1,ml:0,flavor:-1,topping:-1,second:-1,sugar:-1,ice:-1});
const usingStreet=()=>bgFor[phase]==='street';
const calledNum=()=>Math.min(5,state.index+(phase==='result'?0:1));
const px=n=>Math.round(n*100)/100+'px';
function box(el,x,y,w,h){if(!el)return;Object.assign(el.style,{left:px(x),top:px(y),width:px(w),height:px(h)})}
function css(name,value){view.style.setProperty('--'+name,value)}
function centerX(k){return W*.5+([.288,.502,.713][k]-.5)*urnW}
function drinkX(){return cup?.tea>=0?centerX(cup.tea):centerX(1)}
function layout(){
 const r=view.getBoundingClientRect();W=r.width;H=r.height;originY=r.top;
 compact=W/H<1.2;land=H<540&&W>H;
 DPR=Math.min(2,window.devicePixelRatio||1,2600/Math.max(W,H));
 $('fx').width=Math.round(W*DPR);$('fx').height=Math.round(H*DPR);
 ctx.setTransform(DPR,0,0,DPR,0,0);
 view.classList.toggle('compact',compact);view.classList.toggle('short',land);
 css('H',px(H*.01));css('W',px(W*.01));
 sceneW=Math.max(W*1.018,H*1.44);sceneH=H*1.016;sx=(W-sceneW)/2;sy=(H-sceneH)/2;
 const portrait=matchMedia("(max-aspect-ratio:21/25)").matches;
 if(portrait){sceneH=H*1.133;sy=-H*.01;sceneW=W*1.036;sx=(W-sceneW)/2}
 const horizon=portrait?.5458:.692;
 ledge=sceneH*horizon+sy;
 box($('scene'),sx,sy,sceneW,sceneH);
 if(rush)lineUp();
 if(who){
  const height=portrait?Math.min(who.size*H*.762,W*1.52,810*W/(who.b-who.a)):who.size*sceneH;
  const w=(who.b-who.a)*height/1024;
  let start=portrait?Math.max((.024+who.y)*H,sceneH*horizon-height*.9):who.y*sceneH;
  const gap=rush&&waiting(rush)?Math.min(W,H*1.85)*(portrait?.128:.093):0;
  box($('guest'),(sceneW-w)/2-gap,start,w,sceneH*horizon-start+1);
  Object.assign($('portrait').style,{height:px(height),width:px(w),backgroundImage:'url(art/guests'+(o.g>2?'2':'')+'.webp)',backgroundSize:px(1.5*height)+' '+px(height),backgroundPosition:px(-who.a*height/1024)+' 0'});
 }
 if(usingStreet()){
  const spots=portrait?[['bell',.077,.53,.13,.077],['pos',0,.372,.1,.215],['wind',.024,.097,.12,.146]]:[['bell',.127,.69,.09,.14],['pos',0,.415,.119,.47],['wind',.191,.119,.08,.286]];
  for(const [id,x,y,w,h] of spots){
   let el=$(id);if(!el)continue;
   let X=sx+sceneW*x,ww=sceneW*w;
   el.hidden=X+ww<16||X>W-16;
   box(el,X,sy+sceneH*y,ww,sceneH*h)
  }
 }
 if(rush)compact=matchMedia('(max-aspect-ratio:6/5)').matches;
 topH=compact?clamp(H*.154,rush?119:111,128):0;
 urnY=topH;
 urnW=compact?Math.min(W*1.48,Math.max(W*1.12,(H-topH)*1.57)):W;
 urnH=compact?Math.min((H-topH)*.601,Math.max((H-topH)*.467,urnW*.359)):H*.659;
 spout=urnY+urnH*.596;
 box($('urns'),(W-urnW)/2,urnY,urnW,urnH+1);
 box($('oak'),(W-urnW)/2,urnY+urnH,urnW,H-urnY-urnH+4);
 css('headH',px(topH));css('shelf',px(urnY+urnH));css('spout',px(spout));
 css('tapText',px(clamp(Math.min(.033*urnW,.049*urnH),15,42)));
 if(phase==='tap'){
  for(let i=0;i<3;i++)box($('tap'+i),centerX(i)-urnW*.094,urnY,urnW*.188,urnH*.638);
  cx=drinkX();beforeX=cx;startX=-500;
 }
 if(phase==='shake'){
  let w=Math.max(Math.min(1.15*H,1.36*W),H*.83),h=w*2/3;
  box($('hands'),(W-w)/2,H-h+H*.038,w,h);
 }
 positionCup();
 if(phase==='serve')box($('give'),cx-ch*.56,cy-ch*1.15,ch*1.12,ch*1.25);
}
function positionCup(){
 if(phase==='tap'){
  cy=H*(land?.742:compact&&H<730?.758:.805);ch=Math.min(cy-spout-H*.045,H*.352,W*(compact?.43:.235));
  if(compact&&cy-spout-ch>H*.125)cy=spout+ch+H*.135;
  let side=cup.tea===2?-1:1,elem=$('ml');
  if(elem){
   let xx=cx+side*(.375*ch+elem.offsetWidth*.5+W*.009);
   elem.style.top=px(cy-ch*(19+272*o.amount/480)/320);
   elem.style.left=px(clamp(xx,elem.offsetWidth/2+8,W-elem.offsetWidth/2-8));
  }
 }else if(phase==='mix'){
  ch=Math.min(H*(compact?.343:.381),W*.51);cx=W/2;
  cy=H*(land?.588:compact?.563:.58);
  if(compact&&cy-ch<topH+27)ch=cy-topH-27;
 }else if(phase==='seal'){
  cx=W*.5;cy=H*(compact?.698:.73);ch=Math.min(H*(compact?.38:.45),W*.62)
  if(rush?.level===3){cy-=H*(land?.11:.053);ch=Math.max(46,Math.min(ch,cy-topH-13))}
 }else if(phase==='label'){
  cx=W*.5;cy=H*(land?.55:compact?.612:.595);ch=Math.max(50,Math.min(H*.397,W*.52,cy-topH-13))
 }else if(phase==='serve'){
  ch=Math.min(H*.335,W*(rush&&rush.tray.length===2?.345:.465));cx=W*.50+(rush?rush.tray.length*ch*.39:0);cy=Math.min(ledge+H*.152,H*.813);
 }
}
function say(msg,duration=1700){
 clearTimeout(toastTimeout);let el=$('message');el.textContent=msg;el.classList.add('show');
 toastTimeout=setTimeout(()=>el.classList.remove('show'),duration);
}
function toolBar(){
 if(rush){peakBar();return}
 const front=usingStreet(),minute=times[Math.max(0,calledNum()-1)];
 const left='<div class="identity"><div class="shopName">'+icon('leaf')+'日和茶舖</div><div class="day">'+icon('sun')+'第 '+state.day+' 天<span></span><b>'+minute+'</b></div></div>';
 const cash='<div class="money">'+icon('coin')+'<small>NT$</small><strong>'+total()+'</strong></div>';
 hud.innerHTML=(front?left+btn('modes','尖峰挑戰','bolt','hot modeEntry'):'')+'<div class="toolbar">'+(front&&phase!=='summary'?cash:'')+
  roundBtn('recipes','茶譜與玩法','book')+roundBtn('mute',state.mute?'開啟聲音':'關閉聲音',state.mute?'mute':'sound')+roundBtn('pause','暫停遊戲','pause')+'</div>';
}
function orderTicket(){
 if(usingStreet()){paper.innerHTML='';return}
 let info=[['tea',teaNames[o.tea]],['flavor',opts.flavor[o.flavor]],['topping',opts.topping[o.topping]],['sugar',opts.sugar[o.sugar]],['ice',opts.ice[o.ice]]];
 if(rush&&o.second)info.splice(3,0,['second',opts.second[o.second]]);
 let title=rush?('第 '+(rush.tray.length+1)+' / '+group(rush).cups.length+' 杯<span>#'+pad(rush.at+1)+'</span>'):('訂單 '+pad(state.index+1)+'<span>／ 05</span>');
 paper.innerHTML='<aside class="stub"><div class="stubHead">'+icon('receipt')+title+'</div><h2>'+o.name+'</h2><div class="pairs">'+info.map(([key,label],i)=>{
  let isCurrent=phase==='tap'&&i===0||phase==='mix'&&key===activeFields()[sub];
  let set=cup[key]!==-1,correct=cup[key]===o[key]&&(i!==0||Math.abs(cup.ml-o.amount)<=15);
  return '<div data-field="'+key+'" class="'+(isCurrent&&(!set||flowing)?'current':set?correct?'done':'miss':'')+'"><i>'+(set&&correct?'✓':set&&(!isCurrent||!flowing)?'!':'')+'</i>'+label+(i===0?' '+o.amount+' ml':'')+'</div>'
 }).join('')+'</div></aside>';
}
function counterHotspots(){
 return '<button id="bell" aria-label="按服務鈴" data-do="bell" class="spot">'+icon('spark')+'</button><button id="wind" aria-label="撥動風鈴" data-do="wind" class="spot"></button><button id="pos" aria-label="打開茶譜" data-do="recipes" class="spot"></button>';
}
function orderText(){
 const other=['今天想試試看','請幫我外帶一杯','這條街變熱鬧了！我要杯','忙完了，想來杯','店裡的花開了！今天要杯','我帶了新歌來，先來杯'];
 let hello=state.day===1?who.hello:state.day%2===0?who.again:other[o.g];
 const tea='<em>'+o.name+'</em>',prefs='<em>'+opts.sugar[o.sugar]+'</em>、<em>'+opts.ice[o.ice]+'</em>';
 return hello+tea+'，<wbr>'+prefs+['，謝謝！','，謝謝你。','就好，感謝啦！','，麻煩你啦！','，好嗎？','，感謝！'][o.g]
}
function feedback(r){
 if(!r.errors.length)return who.like;
 if(cup.tea!==o.tea)return '咦，這是'+teaNames[cup.tea]+'嗎？我點的是'+teaNames[o.tea]+'耶。';
 if(cup.flavor!==o.flavor)return ['我想喝原味的純茶，下次不用加其他風味喔。','這杯少了點奶香，我想喝加鮮奶的。','我點的是檸檬茶，想喝點酸酸的。'][o.flavor];
 if(cup.topping!==o.topping)return o.topping?'我點的'+opts.topping[o.topping]+'呢？下次別忘了喔！':'我今天想喝不加料的，下次再加吧！';
 if(cup.sugar!==o.sugar)return '這杯'+(cup.sugar>o.sugar?'甜了點':'有點淡')+'，我點的是'+opts.sugar[o.sugar]+'喔。';
 if(cup.ice!==o.ice)return '冰塊'+(cup.ice>o.ice?'多':'少')+'了點，我點的是'+opts.ice[o.ice]+'喔。';
 return '茶味有點'+(cup.ml>o.amount?'濃':'淡')+'，下次可以幫我調整一下嗎？';
}
function chat(){
 if(rush)return rushChat();
 const result=phase==='result',end=state.index===5,r=state.results.at(-1);
 let text=orderText(),rating='',button=btn('accept','接下訂單','pen');
 if(result){
  const good=r.stars===5;
  text=good?(o.g===0&&o.topping!==1?'剛剛好的甜度，謝謝你！':who.like):feedback(r);
  rating='<div class="rating">'+[0,1,2,3,4].map(i=>icon('star',i<r.stars?'gold':'empty')).join('')+'<b>+ NT$ '+r.total+'</b>'+(r.tip?'<small>含小費 $'+r.tip+'</small>':'')+'</div>';
  button=btn('next',end?'打烊結算':'下一位',end?'receipt':'cup');
 }
 return counterHotspots()+'<section class="dialogue paper '+(result?'response':'')+'"><div class="name">'+icon('leaf')+who.name+'</div><div class="miniDrink"><canvas id="sample"></canvas>'+icon('spark','s1')+icon('spark','s2')+'</div><div class="words">'+rating+'<div>'+text+'</div></div>'+button+'</section>';
}
function pourPage(){
 return teaNames.map((name,i)=>'<button class="tap" id="tap'+i+'" data-tap="'+i+'" aria-label="按住出茶，'+name+'"><span>'+name+'</span><b></b></button>').join('')+
 '<div id="ml"></div><div class="rack"><div class="pourLine">'+btn('reset','重泡','undo','creamBtn reset')+
 '<div class="pourCenter"><span id="pourHint"></span><button id="hold" class="hold" data-tap="current">'+icon('drop')+'<span>按住出茶</span></button></div>'+
 btn('mix','開始調飲','check','mainBtn','id="proceed"')+'</div></div>';
}
function updatePour(){
 if(phase!=='tap')return;
 const n=Math.round(cup.ml),k=cup.tea,delta=n-o.amount,good=Math.abs(delta)<=15,over=delta>15;
 for(let i=0;i<3;i++)$('tap'+i).classList.toggle('active',i===k);
 $('ml').innerHTML='<b>'+n+' <small>ml</small></b><span>目標 '+o.amount+' ml</span>';
 $('ml').className=good?'fine':over?'over':'';
 $('proceed').disabled=n<50||flowing;
 $('hold').disabled=n>=460;
 $('hold').querySelector('span').textContent=flowing?'放開停茶':n===0?'按住出茶':good?'已達刻度':over?'超過刻度':'按住補茶';
 $('hold').className='hold'+(good?' fine':'')+(over?' over':'');
 $('pourHint').textContent=k<0?'按住茶桶出茶，對準刻度放開':k!==o.tea?'茶底與訂單不同，可以重泡':good?'茶量剛剛好！':over?'茶量過多，可以重泡':'輕點補 10 ml，長按連續出茶';
 $('pourHint').classList.toggle('warn',k>=0&&(k!==o.tea||over));
}
function mixingPage(){
 const key=activeFields()[sub],candidates=opts[key];
 let html='<div class="mixGuide">'+btn('back','上一步','undo','creamBtn back')+'<div class="guide"><b>'+cues[key]+'</b><span>輕點或拖進杯中</span></div><div class="dots">'+activeFields().map((_,i)=>'<i class="'+(i===sub?'on':i<sub?'past':'')+'"></i>').join('')+'</div></div>';
 return html+'<div id="options" class="'+key+'">'+candidates.map((name,i)=>{
  let tile=atlas[key][i],scale=key==='sugar'?.55+i*.15:key==='ice'?.60+i*.23:1;
  let item=tile<0?'<div class="skip">'+icon(key==='flavor'?'leaf':'ban')+'</div>':'<div class="item" style="--ix:'+tile%3+';--iy:'+Math.floor(tile/3)+';--factor:'+scale+'"></div>';
  return '<button class="choice" data-choice="'+i+'" aria-label="'+name+'">'+item+'<span>'+name+'</span></button>'
 }).join('')+'</div>'
}
function shakePage(){
 return '<div id="grab" aria-label="上下拖曳雪克杯"><img id="hands" src="art/hands.webp" draggable="false" alt="雙手握住雪克杯"></div>'+
 '<div class="shakeGuide"><div id="shakeMeter"><b>上下拖曳搖杯</b><span id="shakeNum">0 / 8</span><div><i></i></div></div></div>'+
 '<div class="foot">'+btn('back','上一步','undo','creamBtn')+btn('shaker','按住搖杯','shake')+'</div>';
}
function sealPage(){
 return (rush?.level===3?sealTool():'')+'<div class="sealHalo"></div><div class="foot">'+btn('back','重調配方','undo','creamBtn')+btn('seal','壓下封膜','cup')+'</div>';
}
function servePage(){
 if(rush)return rushServe();
 return counterHotspots()+'<div id="give" aria-label="把飲料往上拖給客人"></div><div class="foot giveFoot"><span>將飲料往上推，或直接點選</span>'+btn('deliver','遞給'+who.name,'cup')+'</div>';
}
function summary(){
 const perfect=state.results.filter(r=>r.stars===5).length,tips=state.results.reduce((a,r)=>a+r.tip,0);
 return '<div class="backdrop"><section class="sheet dayEnd paper"><div class="kicker">'+icon('leaf')+'日和茶舖 ・ 第 '+state.day+' 天</div><h1>今天辛苦了！</h1><div class="earn">'+icon('coin')+'<strong>NT$ '+total()+'</strong></div><p>今日營收含小費 $'+tips+'，共完成 '+perfect+' 杯五星茶飲。</p><div class="summaryList">'+state.results.map((r,i)=>'<div><span>'+guests[state.line[i].g].name+'</span><b>'+state.line[i].name+'</b><span class="stars">'+r.stars+' '+icon('star')+'</span><b>$'+r.total+'</b></div>').join('')+'</div><div class="daily">累計營收 NT$ '+state.saved+'　｜　最佳單日 NT$ '+state.best+'</div>'+'<div class="dayBtns">'+btn('modes','尖峰挑戰','bolt','creamBtn')+btn('tomorrow','明天開店','sun')+'</div>'+'</section></div>';
}
function show(next,transition=false){
 stopInput(true);lock=false;const prev=bgFor[phase];phase=next;started=t;
 $('message').classList.remove('show');
 view.dataset.phase=next;view.dataset.bg=bgFor[next];view.classList.toggle('still',!state.motion);
 const i=rush?[1,2,4,0][rush.level]:clamp(calledNum()-1,0,4);
 $('light').style.background=['#ffe89908','#fffbd305','#eaffff19','linear-gradient(120deg,#ffca6766,#fa734927)','linear-gradient(125deg,#ffac3ca3,#ff855381 50%,#8c65856e)'][i];
 $('outside').style.filter=['none','brightness(1.05)','brightness(1.08) saturate(1.1)','sepia(.15) brightness(1.06)','sepia(.32) brightness(.94) saturate(1.13)'][i];
 $('guest').style.opacity=['summary','shiftEnd'].includes(phase)?'0':'1';
 $('guest').classList.remove('arriving','happy');
 if(next==='greet'&&transition)$('guest').classList.add('arriving');
 if(next==='result'&&state.results.at(-1)?.stars===5)$('guest').classList.add('happy');
 toolBar();
 orderTicket();
 if(next==='greet'||next==='result'){action.innerHTML=chat();if(rush)drawRow(action);else drawSmall($('sample'),next==='greet'?o:cup)}
 if(next==='tap'){action.innerHTML=pourPage();updatePour()}
 if(next==='mix')action.innerHTML=mixingPage();
 if(next==='shake'){progress=0;lastShake=-1000;shakeX=0;shakeY=0;kick=0;velocity=0;action.innerHTML=shakePage()}
 if(next==='seal'){action.innerHTML=sealPage();lock=true;action.querySelectorAll('button').forEach(b=>b.disabled=true)}
 if(next==='label')action.innerHTML=tagChoices();
 if(next==='serve')action.innerHTML=servePage();
 if(next==='shiftEnd')action.innerHTML=endPanel();
 if(next==='summary')action.innerHTML=summary();
 layout();
 
 if(transition&&state.motion&&prev!==bgFor[next]){
  $('curtain').animate([{opacity:.85},{opacity:0}],{duration:400,easing:'ease-out'});
  stage.animate([{transform:'scale(1.055)',filter:'blur(4px)'},{transform:'scale(1)',filter:'blur(0)'}],{duration:440,easing:'ease-out'})
 }
 if(rush)captureShift();
 else if(next==='mix'||next==='tap'||next==='shake'||next==='seal'||next==='serve'){
  state.pending={phase:next,sub,cup:{...cup},progress:next==='shake'?progress:0};persist()
 }
}
function visit(animate=false,restorePending=false){
 o=state.line[Math.min(4,state.index)];who=guests[o.g];
 cup=tempDrink();sub=0;inject=null;justServed=false;
 if(state.index===5){show('summary');return}
 if(restorePending&&state.pending){
  let p=state.pending;cup={...p.cup};sub=p.sub;
  show(p.phase);restoreShake(p.progress);return
 }
 show('greet',animate);if(animate)sound.fx('bell');
}


// The pour, ingredient and shake gestures all share one captured pointer.
let sealing=false,sealAt=0,handOff=-1,rebounds=0,stepTime=-1;
function beginPour(k){
 if(k==='current')k=cup.tea<0?o.tea:cup.tea;
 k=Number(k);
 if(cup.tea>=0&&cup.tea!==k&&cup.ml>0){say('杯中已有'+teaNames[cup.tea]+'，換茶底請先重泡');return false}
 if(cup.ml>=460)return false;
 if(cup.tea!==k){beforeX=cx;startX=t;cup.tea=k;sound.fx('thud')}
 flowing=true;updatePour();orderTicket();return true;
}
function teaAmount(a,now){
 const startDelay=a.ml===0?(state.motion?212:115):105;
 let ms=Math.max(0,now-a.realStart-startDelay);
 let value=a.ml;
 for(const [threshold,rate] of [[o.amount-22,.147],[o.amount+22,.046],[460,.147]]){
  if(value>=threshold)continue;
  let consumed=Math.min(ms,(threshold-value)/rate);
  value+=consumed*rate;
  ms-=consumed;
 }
 return clamp(value,0,460);
}
function stopInput(cancel=false){
 const old=input;input=null;flowing=false;sound.stop();
 if(!old)return;
 if(old.el?.isConnected)old.el.classList.remove('down');
 if(old.mode==='pour'&&phase==='tap'){
  if(!cancel)cup.ml=teaAmount(old,actualTime());
  if(!cancel&&Math.abs(old.ml-cup.ml)<4)cup.ml=Math.min(460,old.ml+10);
  cup.ml=Math.round(cup.ml);
  if(cup.ml===0)cup.tea=-1;
  updatePour();orderTicket();
  if(!cancel&&Math.abs(cup.ml-o.amount)<=15){sound.fx('yes');burst(drinkX(),cy-ch*.66,6)}
  if(rush)captureShift();else if(state.pending){state.pending.cup={...cup};persist()}
 }
 if(old.mode==='auto'&&!cancel&&!lock){
  const target=Math.min(8,old.startProgress+1+Math.floor((actualTime()-old.realStart)/235));
  while(progress<target&&!lock)addShake()
 }
 if(old.mode==='add'&&old.clone)old.clone.remove();
 if(old.mode==='add')action.classList.remove('canDrop');
}
function startGesture(mode,el,id,x,y,k){
 if(input||lock||modal.open)return;
 if(mode==='pour'&&!beginPour(k))return;
 input={mode,el,id,x,y,px:x,py:y,key:k,start:t,realStart:actualTime(),ml:cup.ml,dy:0,dx:0,traveled:0,direction:0,auto:false};
 el?.classList.add('down');
 if(mode==='auto'){input.startProgress=progress;sound.fx('shake');addShake()}
 if(mode==='look'){guestSide=parX}
}
function onDown(e){
 if(modal.open||lock||input||!e.isPrimary||e.button!==0)return;
 sound.start();
 const button=e.target.closest('button');
 if(button?.disabled)return;
 let mode,k,el=button;
 if(button?.dataset.tap!=null){mode='pour';k=button.dataset.tap}
 else if(button?.dataset.choice!=null){mode='add';k=Number(button.dataset.choice)}
 else if(button?.dataset.do==='shaker')mode='auto';
 else if(button)return;
 else if(phase==='shake'){mode='grab';el=$('grab')}
 else if(phase==='serve'&&e.target.closest('#give')){mode='give';el=$('give')}
 else if(phase==='tap'&&Math.abs(e.clientX-cx)<ch*.46&&Math.abs(e.clientY-originY-cy+ch*.5)<ch*.55){mode='pour';k='current'}
 else if(usingStreet())mode='look';
 if(!mode)return;
 if(el?.setPointerCapture)try{el.setPointerCapture(e.pointerId)}catch{}
 startGesture(mode,el,e.pointerId,e.clientX,e.clientY,k)
}
function onMove(e){
 if(modal.open)return;
 if(e.pointerType==='mouse'&&state.motion){planeX=(e.clientX/W-.5)*2;planeY=((e.clientY-originY)/H-.5)*2}
 let a=input;if(!a||a.id!==e.pointerId)return;
 a.dx=e.clientX-a.x;a.dy=e.clientY-a.y;
 if(a.mode==='add'){
  if(!a.clone&&Math.hypot(a.dx,a.dy)>8){
   let ob=a.el.firstElementChild.cloneNode(true);ob.classList.add('dragItem');view.appendChild(ob);a.clone=ob
  }
  if(a.clone){
   a.clone.style.left=px(e.clientX);a.clone.style.top=px(e.clientY-originY);
   a.valid=Math.abs(e.clientX-cx)<Math.max(ch*.65,W*.205)&&e.clientY-originY<cy+24;
   action.classList.toggle('canDrop',a.valid)
  }
 }
 if(a.mode==='look'&&W/H<1.35&&state.motion){
  const limit=Math.max(0,(sceneW-W)/2-4);parX=clamp(guestSide+a.dx,-limit,limit)
 }
 if(a.mode==='grab'){
  let diff=e.clientY-a.py,limit=clamp(H*.056,23,55);
  if(Math.sign(diff)!==a.direction&&Math.abs(diff)>1){a.traveled=0;a.direction=Math.sign(diff)}
  a.traveled+=Math.abs(diff);
  if(a.traveled>=limit&&t-lastShake>=94){addShake();a.traveled=0;sound.fx('rattle')}
  shakeX=clamp(a.dx/W,-.12,.12);shakeY=clamp(a.dy/H,-.09,.11)
 }
 a.px=e.clientX;a.py=e.clientY
}
function finishGesture(e){
 const a=input;if(!a||a.id!==e.pointerId)return;
 const cancel=e.type==='pointercancel';
 stopInput(cancel);if(cancel||lock)return;
 if(a.mode==='add'){
  if(!a.clone||a.valid)choose(a.key);else say('拖到杯子上方，或直接點一下食材')
 }
 if(a.mode==='grab'&&t-a.start<360&&Math.abs(a.dy)<20&&t-lastShake>110){sound.fx('rattle');addShake()}
 if(a.mode==='give'&&(a.dy< -H*.074||Math.hypot(a.dx,a.dy)<14))deliver()
}
function addShake(){
 if(lock||phase!=='shake'||progress>=8)return;
 lastShake=t;kick=1;progress++;
 $('shakeNum').textContent=progress+' / 8';$('shakeMeter').querySelector('i').style.width=progress*12.5+'%';
 if(progress===8){lock=true;stopInput(true);stepTime=t;burst(W*.5,H*.28,14);sound.fx('yes')}
}
function choose(i){
 if(phase!=='mix'||lock||inject)return;
 const k=activeFields()[sub];lock=true;choiceAt=t;
 let r=action.querySelector('[data-choice="'+i+'"]').getBoundingClientRect();
 inject={k,tile:atlas[k][i],i,x:r.x+r.width/2,y:r.y-originY+r.height*.39,old:{...cup},span:i?635:245};
 if(!state.motion)inject.span=165;
 cup[k]=i;orderTicket();
 if(!i)sound.fx('tap');
 else setTimeout(()=>sound.fx(k==='ice'?'ice':(k==='topping'||k==='second')?'pearl':'add'),state.motion?168:0);
 action.querySelectorAll('.choice').forEach((b,j)=>b.classList.add(j===i?'picked':'waiting'))
}
function advanceMix(){
 inject=null;lock=false;
 if(sub<activeFields().length-1){sub++;show('mix')}else show('shake')
}
function stepBack(){
 inject=null;stopInput(true);
 if(phase==='seal'||phase==='shake'){sub=activeFields().length-1;cup.ice=-1;sealing=false;show('mix');return}
 if(phase==='mix'){
  if(sub>0){sub--;cup[activeFields()[sub]]=-1;show('mix')}
  else{cup.flavor=-1;show('tap',true)}
 }
}
function redo(){
 inject=null;sealing=false;cup=tempDrink();sub=0;show('tap',true)
}
function deliver(){
 if(lock||phase!=='serve')return;
 if(rush&&advanceClock(actualTime()))return;
 lock=true;handOff=t;sound.fx('thud');$('give').classList.add('down')
}
function settle(){
 if(rush){acceptCup();return}
 if(phase!=='serve'||state.index!==state.results.length)return;
 const r=assess(o,cup,streak());state.results.push(r);
 state.saved+=r.total;state.index++;state.pending=null;
 if(r.stars===5&&!state.stamps.includes(o.recipe))state.stamps.push(o.recipe);
 if(state.index===5)state.best=Math.max(state.best,total());
 persist();handOff=-1;justServed=true;show('result');sound.fx('coin');
 if(r.stars===5){burst(W*.49,H*.43,27);burst(W*.5,H*.28,6,'heart')}
}
function startTomorrow(){
 state.day++;state.line=newDay(state.day,state.stamps);
 state.index=0;state.results=[];state.pending=null;persist();visit(true)
}
function trigger(key){
 if(!key||modal.open||lock||input)return;
 sound.start();sound.fx('tap');
 if(rush&&advanceClock(actualTime()))return;
 if(shiftAction(key))return;
 switch(key){
  case 'accept':if(phase==='greet'){sound.fx('bell');redo()}break;
  case 'mute':state.mute=!state.mute;sound.sync();persist();toolBar();break;
  case 'bell':sound.fx('bell');burst(W*(W/H<=.84?.118:.17),H*(W/H<=.84?.6:.739),9);$('bell').animate([{transform:'translateY(6px)'},{transform:'none'}],{duration:340});break;
  case 'wind':sound.fx('chime');burst(W*(W/H<=.84?.06:.229),H*(W/H<=.84?.119:.173),6);break;
  case 'pause':pop('pause');break;
  case 'recipes':pop('recipes');break;
  case 'reset':redo();break;
  case 'mix':if(phase==='tap'&&cup.ml>=50){sub=0;show('mix',true)}break;
  case 'back':stepBack();break;
  case 'seal':if(phase==='seal'&&!sealing){if(rush?.level===3&&!targetLock(marker())){loseTime('封膜時機沒對準');break}sealing=true;sealAt=t;lock=true;sound.fx('thud')}break;
  case 'deliver':deliver();break;
  case 'next':if(phase==='result')visit(true);break;
  case 'tomorrow':if(phase==='summary')startTomorrow();break
 }
}
view.addEventListener('pointerdown',onDown);
window.addEventListener('pointermove',onMove);
window.addEventListener('pointerup',finishGesture);
window.addEventListener('pointercancel',finishGesture);
view.addEventListener('contextmenu',e=>e.preventDefault());
view.addEventListener('dragstart',e=>e.preventDefault());
view.addEventListener('click',e=>{
 let b=e.target.closest('button');if(!b||lock||modal.open||input)return;
 if(e.detail===0){
  if(b.dataset.choice!=null){sound.start();choose(Number(b.dataset.choice));return}
  if(b.dataset.tap!=null){sound.start();startGesture('pour',b,'keyboard',0,0,b.dataset.tap);stopInput();return}
  if(b.dataset.do==='shaker'){sound.fx('rattle');addShake();return}
 }
 trigger(b.dataset.do)
});
window.addEventListener('keydown',e=>{
 if(modal.open||e.ctrlKey||e.altKey||e.metaKey)return;
 if(e.key==='Escape'&&phase==='shiftEnd'){pop('modes');return}
 if(e.key==='Escape'){if((!lock||rush)&&handOff<0){stopInput(true);pop('pause')}return}
 if(lock||input||e.repeat)return;
 let k=Number(e.key)-1;const b=document.activeElement;
 if(e.code==='Space'){
  e.preventDefault();sound.start();
  if(phase==='tap')startGesture('pour',null,'key',0,0,b?.dataset.tap??'current');
  else if(phase==='shake')startGesture('auto',null,'key',0,0);
  else if(b?.matches('button')&&b.isConnected)b.click();
  else trigger(({greet:'accept',result:'next',seal:'seal',serve:'deliver',summary:'tomorrow'})[phase]);
 }else if(k>=0&&k<4){
  sound.start();
  if(phase==='tap'&&k<3)startGesture('pour',$('tap'+k),'key',0,0,k);
  else if(phase==='mix'&&k<opts[activeFields()[sub]].length)choose(k);
  else if(phase==='label'&&k<3)action.querySelectorAll('.label')[k].click()
 }else if(e.key==='Enter'&&!b?.matches('button')){
  e.preventDefault();trigger(({greet:'accept',tap:'mix',result:'next',seal:'seal',serve:'deliver',summary:'tomorrow'})[phase])
 }
});
window.addEventListener('keyup',e=>{if(input?.id==='key'&&(e.code==='Space'||/^[1-3]$/.test(e.key)))stopInput()});
window.addEventListener('blur',()=>stopInput(true));
document.addEventListener('visibilitychange',()=>{if(document.hidden)stopInput(true);sound.sync();last=actualTime()});
function pop(page){
 if(rush&&!modal.open&&advanceClock(actualTime()))return;
 stopInput(true);if(rush)captureShift();
 if(!modal.open){modalFocus=document.activeElement;modal.showModal()}
 sound.sync();view.classList.add('paused');modal.dataset.page=page;
 let title='',body='';
 const extra=rushMenu(page);
 if(extra)[title,body]=extra;
 else if(page==='pwa'&&window.teaApp){
  title='安裝與離線遊玩';
  body=window.teaApp.panel()
 }
 else if(page==='recipes'){
  title='日和茶譜';
  body='<div class="guideText">依照訂單選茶底。少冰依下列茶量，去冰多 50 ml，正常冰少 50 ml。珍珠或茶凍另加 $10。</div><div class="menuGrid">'+recipes.map((name,i)=>'<div class="recipe '+(i===o.recipe?'today':'')+'"><canvas id="sample'+i+'"></canvas><div><b>'+name+'</b><span>'+teaNames[i%3]+' '+[350,250,300][Math.floor(i/3)]+' ml</span><span>'+opts.flavor[Math.floor(i/3)]+' ・ $'+basePrice[i]+'</span></div>'+(state.stamps.includes(i)?icon('star','stamp'):'')+'</div>').join('')+'</div><div class="bookBottom"><span>'+icon('star')+'五星收藏 '+state.stamps.length+' / 9</span>'+btn('help','玩法說明','tip','creamBtn')+'</div>'
 }else if(page==='help'){
  title='第一天上工';
  body='<ol class="how"><li><b>接單</b> 每天接待五位街坊，沒有倒數計時。點開茶譜可查配方。</li><li><b>出茶</b> 按住對應的茶桶，在目標前後 15 ml 內放手。輕點一次補 10 ml。茶量過多或選錯茶底都能重泡。</li><li><b>調味</b> 照著訂單點選，或將食材拖入杯中。可用「上一步」重選。</li><li><b>搖勻與封膜</b> 上下拖曳雪克杯，或按住搖杯按鈕。封膜後把飲料往上推給客人。</li><li><b>收款</b> 全部正確獲得五星和小費，茶量誤差在 5 ml 以內及連續五星能多拿小費。</li></ol><p class="keys">鍵盤可按住數字鍵 1–3 出茶、按 1–4 選材料、長按空白鍵搖杯。Enter 繼續，Esc 暫停。</p>'+btn('recipes','查看茶譜','book','creamBtn')
 }else if(page==='confirm'){
  title='重新開始這一杯？';body='<p>'+(rush?'只重做這一杯，托盤上的飲料會保留。':'這位客人的飲料將重新製作，先前的營收與紀錄都會保留。')+'</p><div class="pairBtn">'+btn('pause','先不要','','creamBtn')+btn('redo','重新製作','undo')+'</div>'
 }else{
  title='稍作休息';
  const fs=!!(document.fullscreenEnabled||document.webkitFullscreenEnabled);
  const stats=rush?levels[rush.level].name+'　・　'+timeText(remaining(rush))+'　・　已出杯 '+rush.done+' / '+levels[rush.level].total:'第 '+state.day+' 天　・　已出杯 '+state.results.length+' / 5　・　NT$ '+total();
  body='<p class="stats">'+stats+'</p><div class="settings">'+
   btn('modes','切換模式','bolt','setting')+(rush?btn('calm','療癒經營','leaf','setting'):'')+
   btn('toggleSound','所有聲音 <b>'+(state.mute?'關':'開')+'</b>',state.mute?'mute':'sound','setting')+
   btn('music','店內配樂 <b>'+(state.music?'開':'關')+'</b>','leaf','setting')+
   btn('motion','視角動態 <b>'+(state.motion?'開':'關')+'</b>','shake','setting')+
   btn('help','玩法說明','tip','setting')+
   (fs?btn('full',document.fullscreenElement?'退出全螢幕':'全螢幕','expand','setting'):'')+
   (!usingStreet()||phase==='serve'?btn('confirm','重做這杯','undo','setting'):'')+
   '</div>'+(window.teaApp?.entry()||'')+'<p class="note">'+(storageOK&&shiftStorage?'進度已自動儲存在這台裝置的瀏覽器。':'瀏覽器無法儲存進度，關閉頁面後將會重設。')+'</p>'+btn('resume',rush?'繼續挑戰':'繼續營業','play')
 }
 modal.innerHTML='<div class="sheet"><header><h2 id="modalTitle">'+icon(page==='modes'?'bolt':'leaf')+title+'</h2>'+roundBtn('resume','關閉','close')+'</header>'+body+'</div>';
 if(page==='list')drawRow(modal);
 if(page==='pause'||page==='pwa'){
  window.teaApp?.render();
  if(page==='pwa')window.teaApp?.check()
 }
 if(page==='recipes')recipes.forEach((_,i)=>drawSmall($('sample'+i),{...makeOrder(0,i,0,2,1)}));
 modal.querySelector('button').focus({preventScroll:true});modal.scrollTop=0
}
modal.addEventListener('close',()=>{last=lastBeat=actualTime();sound.sync();view.classList.remove('paused');if(modalFocus?.isConnected)modalFocus.focus({preventScroll:true})});
modal.addEventListener('click',async e=>{
 const op=e.target.closest('button')?.dataset.do;
 if(e.target===modal&&!op){
  const r=modal.getBoundingClientRect();if(e.clientX<r.x||e.clientX>r.right||e.clientY<r.y||e.clientY>r.bottom)modal.close();return
 }
 if(!op)return;sound.start();sound.fx('tap');
 if(handleRushMenu(op))return;
 if(op==='pwa'||op==='pause'){pop(op);return}
 if(op==='installApp'){window.teaApp?.install();return}
 if(op==='retryApp'){window.teaApp?.retry();return}
 if(op==='resume'){modal.close();return}
 if(op==='redo'){modal.close();redo();return}
 if(['pause','confirm','help','recipes'].includes(op)){pop(op);return}
 if(op==='toggleSound')state.mute=!state.mute;
 if(op==='music'){state.music=!state.music;if(state.music)state.mute=false}
 if(op==='motion'){state.motion=!state.motion;view.classList.toggle('still',!state.motion)}
 if(op==='full'){
  try{
   if(document.fullscreenElement)await document.exitFullscreen();
   else if(document.documentElement.requestFullscreen)await document.documentElement.requestFullscreen();
   else document.documentElement.webkitRequestFullscreen()
  }catch{modal.close();say('目前的瀏覽器無法使用全螢幕');return}
 }
 sound.sync();persist();toolBar();pop('pause')
});


function burst(x,y,n,type='spark'){
 if(!state.motion)return;
 for(let i=0;i<n;i++){
  let a=Math.random()*TAU,r=(.045+Math.random()*.16)*H;
  particles.push({x,y,dx:r*Math.cos(a),dy:r*Math.sin(a)-r*.44,start:t+Math.random()*120,life:550+Math.random()*650,size:clamp(.012*H,5,14)*(.5+Math.random()),type})
 }
}
function lights(){
 if(!state.motion)return;
 if(usingStreet()){
  for(let i=0;i<31;i++){
   let xx=W*((noise(i*3)+Math.sin(i+t*.00037)*.026)), yy=ledge*(1-((noise(i*7)+.00004*t)%1));
   let alpha=.35+.32*Math.sin(i+t*.002);
   if(Math.abs(xx-W*.5)<.16*H)alpha*=.13;
   ctx.globalAlpha=alpha;oval(ctx,xx,yy,.9+i%3*.52,.8+i%3*.45,'#fff9c9');if(i%6===0)shine(ctx,xx,yy,7)
  }
 }
 ctx.globalAlpha=1;
 particles=particles.filter(p=>t-p.start<p.life);
 for(let p of particles){
  let u=(t-p.start)/p.life;if(u<0)continue;
  let x=p.x+p.dx*Math.sqrt(u),y=p.y+p.dy*u+u*u*H*.098;
  ctx.save();ctx.translate(x,y);ctx.globalAlpha=1-u*u;
  let r=p.size*Math.sin(Math.PI*Math.pow(u,.65));ctx.scale(r,r);
  if(p.type==='heart'){ctx.translate(0,-8*u);ctx.scale(1.35,1.35);path2(ctx,'M0 .85Q-1 0 -.8 -.5Q-.55 -1 0 -.48Q.55 -1 .8 -.5Q1 0 0 .85Z','#ff8277','#fff1c9',.15)}
  else{ctx.rotate(u*1.35);path2(ctx,'M0 -1.46Q.18 -.22 .93 0Q.18 .16 0 1.46Q-.15 .21 -.93 0Q-.15 -.16 0 -1.46Z','#fff7b0','#ea9a26',.11)}
  ctx.restore()
 }
 ctx.globalAlpha=1
}
function drawTea(dt){
 const a=input;
 if(flowing&&a){
  const amount=teaAmount(a,actualTime());
  if(amount>cup.ml){
   if(!a.auto){sound.fx('pour');a.auto=true}
   const prev=Math.round(cup.ml);cup.ml=amount;
   if(Math.round(cup.ml)!==prev)updatePour();
   if(cup.ml>=460)stopInput()
  }
 }
 cx=lerp(beforeX,drinkX(),state.motion?ease((t-startX)/206):1);
 positionCup();const pouring=flowing&&a?.auto;
 shadow(ctx,cx+ch*.048,cy,ch*.439,ch*.079);
 glass(ctx,cx,cy,ch,{...cup,level:cup.ml/480},t,{goal:o.amount,measure:true,print:false,stream:pouring});
 if(pouring){
  drawFlow(ctx,cx,spout,cy-ch*(19+272*cup.ml/480)/320,cup.tea,t,clamp(urnW*.006,3,10));
 }
}
function drawMix(){
 const u=inject?clamp((t-choiceAt)/inject.span,0,1):1;
 const old=inject?.old||cup;
 const extra=d=>(d.flavor===1?.20:d.flavor===2?.087:0)+(d.topping>0?.054:0)+(d.second>0?.054:0)+(d.sugar>0?.025:0)+(d.ice>0?d.ice*.086:0);
 const v=ease((u-.28)/.65);
 const amount=clamp(cup.ml/520+lerp(extra(old),extra(cup),v),.085,.949);
 const drink={...(u<.38?old:cup),level:amount};
 shadow(ctx,cx+.064*ch,cy,ch*.47,ch*.084);
 const target=action.classList.contains('canDrop');
 if(target){shine(ctx,cx,cy-ch*.55,ch*.78);oval(ctx,cx,cy-ch*.93,ch*.37,ch*.076,null,'#feffc1',4)}
 glass(ctx,cx,cy,ch,drink,t,{print:false,measure:true,drop:inject?.k==='topping'?v:1,jiggle:Math.sin(u*Math.PI*5)*(1-u)});
 if(!inject)return;
 if(inject.tile!==-1&&assets.props.complete&&state.motion){
  const tile=inject.tile,w=Math.min(W*.25,ch*.53);
  const move=ease(u/.38),x=lerp(inject.x,cx+w*(tile===0?.355:tile===2?.22:.14),move),y=lerp(inject.y,cy-ch*(tile===0?1.26:1.22),move)-Math.sin(move*Math.PI)*ch*.38;
  ctx.save();ctx.translate(x,y);ctx.rotate(-move*(tile===0?2.04:tile===2?1.78:.92));ctx.globalAlpha=1-ease((u-.68)/.3);
  ctx.drawImage(assets.props,tile%3*512,Math.floor(tile/3)*512,512,512,-w/2,-w/2,w,w);ctx.restore();
  if(u>.38&&u<.92){
   const progress=(u-.38)/.54,from=cy-ch*1.16,to=cy-ch*(.058+.85*amount);
   if(tile===0||tile===2||tile===1)drawFlow(ctx,cx,from,lerp(from,to,ease(progress*3)),tile===0?-1:tile===2?2:7,t,ch*.026,1-ease((progress-.75)*4));
   else for(let i=0;i<7;i++){
    let d=progress*1.68-noise(i)*.73;if(d<0||d>1)continue;
    let x1=cx+ch*.38*(noise(i*47)-.5),y1=lerp(from,to,d*d);
    if(tile===3)teaPearl(ctx,x1,y1,ch*.034);else cube(ctx,x1,y1,ch*(tile===5?.115:.087),i,tile===4)
   }
  }
 }
 if(u>=1)advanceMix()
}
function drawShake(dt){
 const auto=input?.mode==='auto';
 if(auto&&actualTime()-input.realStart>=235*(progress-input.startProgress))addShake();
 if(input?.mode!=='grab'){shakeX*=.85;shakeY*=.85}
 kick*=Math.pow(.93,dt*.06);
 let u=auto?Math.sin(t*.027):kick*Math.cos((t-lastShake)*.024),exit=lock?ease((t-stepTime)/562):0;
 const x=state.motion?shakeX*W*.55-u*H*.043:0;
 const y=state.motion?Math.max(-H*.029,shakeY*H*.6+u*H*.047+H*.009*Math.sin(t*.002)):0;
 const rot=state.motion?u*3.3:0;
 const el=$('hands');
 if(el)el.style.transform='translate('+px(x)+','+px(y+H*exit)+') rotate('+rot+'deg) scale('+(1+Math.abs(u)*.04)+')';
 if(lock&&exit>=1){sealing=false;show('seal');sound.fx('add')}
}
function drawSeal(){
 if(rush?.level===3)moveMeter();
 let u=state.motion?ease((t-started)/890):1;
 if(u>=1&&!sealing&&lock){lock=false;action.querySelectorAll('button').forEach(b=>b.disabled=false)}
 const lid=sealing?ease((t-sealAt)/280):0;
 shadow(ctx,cx+.083*ch,cy,ch*.47,ch*.081);
 glass(ctx,cx,cy,ch,{...cup,level:.947*u},t,{top:1,lid,stream:u<1,drop:u});
 if(u<1){
  drawFlow(ctx,cx,-4,cy-ch*(19+272*u*.947)/320,cup.tea+cup.flavor*3,t,ch*.037,1-ease((u-.93)*14))
 }
 if(sealing&&t-sealAt>285&&t-sealAt<365&&rebounds!==sealAt){
  sound.fx('yes');rebounds=sealAt;burst(cx,cy-ch*.93,16)
 }
 if(sealing&&t-sealAt>=815){sealing=false;show(rush&&rush.level>=1?'label':'serve',true)}
}
function drawServing(){
 if(rush)drawTray();
 const d=input?.mode==='give'?clamp(-input.dy/H,0,.21):0;
 const u=handOff>=0?ease((t-handOff)/495):0;
 const x=cx+(input?.mode==='give'?clamp(input.dx,-W*.14,W*.14):0);
 const h=ch*(1-u*.26-d*.75),bottom=cy-u*H*.204-H*d;
 ctx.globalAlpha=1-ease((u-.73)*4);
 shadow(ctx,x+ch*.083,Math.max(ledge,cy-u*H*.14-H*d),h*.46,h*.081,.51-d*2);
 glass(ctx,x,bottom,h,{...cup,level:.945},t,{top:1,lid:1});
 ctx.globalAlpha=1;if(u>=1)settle()
}
let prevPaint=0;
function frame(now){
 const dt=clamp(now-last,0,240);last=now;
 requestAnimationFrame(frame);
 if(document.hidden||modal.open||!phase){lastBeat=now;return}
 if(rush&&advanceClock(now))return;
 t+=dt*(rush?1.33:1);
 if(!input&&!lock&&usingStreet()&&now-prevPaint<31)return;
 prevPaint=now;ctx.clearRect(0,0,W,H);
 if(usingStreet()){
  if(input?.mode!=='look'){
   parX=lerp(parX,state.motion?-planeX*W*.007:0,.125);parY=lerp(parY,state.motion?-planeY*H*.0045:0,.12);
  }
  $('scene').style.transform='translate3d('+px(parX)+','+px(parY)+',0)';
  $('outside').style.transform='translate3d('+px(-parX*(compact?.045:.27))+','+px(-parY*.25)+',0) scale(1.002)';
  if(phase==='serve')drawServing()
 }else if(phase==='tap')drawTea(dt);
 else if(phase==='mix')drawMix();
 else if(phase==='shake')drawShake(dt);
 else if(phase==='seal')drawSeal();
 else if(phase==='label')drawLabel();
 lights()
}
window.addEventListener('resize',layout);
new ResizeObserver(()=>{if(Math.abs(W-view.clientWidth)>1||Math.abs(H-view.clientHeight)>1)layout()}).observe(view);
persist();restoreGame();requestAnimationFrame(frame);

