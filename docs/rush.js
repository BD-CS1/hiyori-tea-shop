'use strict';
icons.bolt='<path d="M18 2 5 18h9l-1 12 14-17h-9z" fill="currentColor" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>';
icons.line='<circle cx="11" cy="10" r="5"/><path d="M2 27v-3a9 8 0 0 1 18 0v3zM21 6a5 5 0 0 1 0 10m3 3q6 1 6 8h-6"/>';
opts.second=opts.topping;
const activeFields=()=>rush&&o.second?['flavor','topping','second','sugar','ice']:fields;
const marker=()=>.5-.5*Math.cos(Math.max(0,t-started-(state.motion?890:0))*.00365);
const targetLock=p=>p>=.29&&p<=.71;
const notes=d=>opts.sugar[d.sugar]+' ・ '+opts.ice[d.ice];
const stars3=n=>[1,2,3].map(i=>icon('star',i<=n?'lit':'dim')).join('');
let lastBeat=0,clockSaved=0,paintAt=0,barText='',lastSecond=-1,stickerSet=[],settled=null;
function shiftTheme(level){
 document.body.classList.toggle('peak',level>=0);
 document.body.dataset.shift=level;
 const track=$('track'),src='sounds/'+(level>=0?'rush':'hiyori')+'.mp3';
 if(track.getAttribute('src')!==src){track.src=src;sound.sync()}
 $('queue').innerHTML='';$('rushBar').innerHTML='';barText='';lastSecond=-1;
}
function captureShift(){
 if(!rush||phase==='shiftEnd')return;
 let drink=inject?inject.old:cup;
 rush.pending={phase,sub,cup:{...drink,ml:Math.round(drink.ml)},progress:phase==='shake'?progress:0};
 saveShifts();clockSaved=actualTime()
}
function restoreShake(n){
 if(!n||phase!=='shake')return;
 progress=Math.min(n,8);$('shakeNum').textContent=progress+' / 8';
 $('shakeMeter').querySelector('i').style.width=progress*12.5+'%';
 if(progress===8){lock=true;stepTime=t}
}
function clearStation(){
 stopInput(true);sealing=false;inject=null;handOff=-1;sub=0;cup=tempDrink();lock=false;
 particles.length=0;parX=parY=0;progress=0
}
function loadRushCup(next='greet',animate=true){
 clearStation();o=currentOrder(rush);who=guests[o.g];
 let pending=next==='restore'?rush.pending:null;
 if(pending){cup={...pending.cup};sub=pending.sub}
 show(pending?.phase||(next==='restore'?'greet':next),animate);
 if(pending?.phase==='shake'){restoreShake(pending.progress);captureShift()}
}
function enterShift(resume=false){
 if(!rush&&phase!=='shiftEnd'&&phase){
  shifts.calmResult=phase==='result';
  if(state.pending&&phase==='shake'){state.pending.progress=progress;persist()}
 }
 if(modal.open)modal.close();
 settled=null;shifts.active=true;
 if(!resume)shifts.run=openShift(shifts.selected);
 rush=shifts.run;shifts.selected=rush.level;
 shiftTheme(rush.level);loadRushCup(resume?'restore':'greet',!resume);
 last=lastBeat=actualTime();sound.fx('bell')
}
function backToDay(){
 if(rush)captureShift();
 if(modal.open)modal.close();
 if(!rush&&phase!=='shiftEnd')return;
 shifts.active=false;saveShifts();
 clearStation();rush=null;settled=null;shiftTheme(-1);
 if(shifts.calmResult&&state.index){
  o=state.line[state.index-1];who=guests[o.g];cup={...o,ml:o.amount};show('result')
 }else visit(false,true);
 last=actualTime()
}
function peakBar(){
 hud.innerHTML='';
 const l=levels[rush.level];
 $('rushBar').innerHTML='<div class="dashIn">'+
 btn('modes','<span>'+l.name+'</span>','bolt','peakName','aria-label="切換經營模式"')+
 '<div id="timer">'+icon('clock')+'<b></b></div><div id="lives" aria-label="剩餘愛心"></div>'+
 '<div class="pressure"><div>'+icon('line')+'<span id="queueCount"></span><span id="temper"></span></div><div class="rail"><i></i></div></div>'+
 btn('list','<span id="completed"></span>','receipt','taskPage','aria-label="查看完整訂單"')+
 '<div class="points"><b id="points"></b><small id="chain"></small></div><div class="quick">'+
 roundBtn('mute',state.mute?'開啟聲音':'關閉聲音',state.mute?'mute':'sound')+roundBtn('pause','暫停遊戲','pause')+'</div></div>';
 paintMeters(true)
}
function paintMeters(force=false){
 const now=actualTime();
 if(!force&&now-paintAt<90)return;
 paintAt=now;
 const r=rush,l=levels[r.level],sec=Math.ceil(remaining(r)),m=Math.ceil(r.patience);
 const key=[r.at,r.arrived,r.hearts,r.points,sec,m].join('.');
 if(!force&&key===barText)return;
 barText=key;
 $('timer').querySelector('b').textContent=timeText(sec);
 $('timer').classList.toggle('critical',sec<=20);
 if(sec<=10&&lastSecond!==sec&&sec>0)sound.fx('tap');
 lastSecond=sec;
 $('lives').innerHTML=Array.from({length:l.hearts},(_,i)=>icon('heart',i<r.hearts?'alive':'gone')).join('');
 $('lives').setAttribute('aria-label','還有 '+r.hearts+' 顆愛心');
 $('queueCount').textContent='排隊 '+waiting(r)+' 人';
 $('temper').textContent='耐心 '+m+'%';
 $('rushBar').querySelector('.rail i').style.width=r.patience+'%';
 $('rushBar').classList.toggle('low',m<=25);
 $('completed').textContent='出杯 '+r.done+' / '+l.total;
 $('points').textContent=r.points+' 分';
 $('chain').textContent=r.chain?'連續 '+r.chain+' 杯':'第 '+(r.at+1)+' / '+l.sizes.length+' 單'
}
function advanceClock(now){
 const gap=Math.max(0,now-lastBeat);lastBeat=Math.max(lastBeat,now);
 if(!rush||modal.open||document.hidden||handOff>=0)return false;
 const old=rush.arrived,above=rush.patience>25;
 tickShift(rush,gap/1000);
 let reason=shiftResult(rush);
 if(reason){endShift(reason);return true}
 if(old!==rush.arrived){
  lineUp();sound.fx('bell');
  if(usingStreet())say(guests[rush.orders[rush.arrived-1].g].name+'來了，還有 '+waiting(rush)+' 人排隊',1350)
 }
 if(above&&rush.patience<=25){
  sound.fx('warn');say('耐心快耗盡了！完成一杯回復 10 點',1800)
 }
 paintMeters();
 if(now-clockSaved>1000)captureShift();
 return false;
}
function lineUp(){
 const line=$('queue');line.innerHTML='';
 if(!rush||!usingStreet())return;
 const portrait=matchMedia('(max-aspect-ratio:21/25)').matches,horizon=ledge-sy;
 const count=Math.min(portrait?2:4,waiting(rush));
 for(let i=count-1;i>=0;i--){
  const id=rush.orders[rush.at+1+i].g,p=guests[id];
  const h=Math.min(portrait?W*1.08:H*.695,H*(portrait?.54:.71))*Math.pow(.875,i);
  const w=(p.b-p.a)*h/1024;
  const center=sceneW*.5+(portrait?[.175,.331]:[.087,.193,.283,.356])[i]*Math.min(W,H*1.85);
  const actor=document.createElement('div');
  box(actor,center-w*.5,horizon-h*(.885+i*.025),w,h);
  Object.assign(actor.style,{backgroundImage:'url(art/guests'+(id>2?'2':'')+'.webp)',backgroundSize:px(h*1.5)+' '+px(h),backgroundPosition:px(-p.a*h/1024)+' 0',filter:'brightness('+(1-i*.045)+') blur('+(i*.45+.25)+'px)',animationDelay:(-1.3*i)+'s'});
  line.appendChild(actor)
 }
}
function trayRows(small=false){
 return group(rush).cups.map((d,i)=>'<div class="cupLine '+(i<rush.tray.length?'ready':'')+'">'+
 '<canvas data-mini="'+i+'"></canvas><div><strong>'+d.name+'</strong><small>'+notes(d)+'</small></div>'+
 (small?'<b>'+(i<rush.tray.length?'已備妥':i===rush.tray.length?'本杯':'待製作')+'</b>':'')+'</div>').join('')
}
function drawRow(el){
 el.querySelectorAll('canvas[data-mini]').forEach(n=>drawSmall(n,group(rush).cups[+n.dataset.mini]))
}
function rushChat(){
 const n=group(rush).cups.length;
 return counterHotspots()+'<section class="dialogue paper multi" data-size="'+n+'"><div class="name">'+icon('leaf')+who.name+' ・ 外帶 '+n+' 杯</div><div class="orders">'+trayRows()+'</div>'+btn('accept','接下訂單','pen')+'</section>'
}
function tagChoices(){
 stickerSet=stickerChoices(o);
 return '<div class="labels"><strong>核對甜度和冰量，貼上正確杯貼</strong><div>'+stickerSet.map((d,i)=>
 btn('sticker'+i,'<small>日和茶舖　#'+pad(rush.at+1)+'-'+(rush.tray.length+1)+'</small><b>'+d.name+'</b><span>'+notes(d)+'</span><i></i>','','label')).join('')+'</div></div>'
}
function loseTime(reason){
 slip(rush);sound.fx('thud');
 if(shiftResult(rush)){endShift(shiftResult(rush));return}
 say(reason+'　−3 秒',1250);paintMeters(true);captureShift()
}
function stick(i){
 if(!rush||phase!=='label'||!stickerSet[i])return;
 if(stickerSet[i]!==o){
  const b=action.querySelectorAll('.label')[i];b.disabled=true;b.classList.add('wrong');
  loseTime('杯貼不符，換一張');return
 }
 sound.fx('yes');show('serve',true)
}
function rushServe(){
 const n=group(rush).cups.length,last=rush.tray.length+1===n;
 return counterHotspots()+'<div id="give" aria-label="往上推飲料"></div><div class="foot giveFoot"><span>'+who.name+' ・ 第 '+(rush.tray.length+1)+' / '+n+' 杯</span>'+btn('deliver',last?(n===1?'遞給'+who.name:'整單交付'):'放上托盤','cup')+'</div>'
}
function acceptCup(){
 handOff=-1;
 const result=checkTray(rush,cup),outcome=shiftResult(rush);
 if(outcome){endShift(outcome,result.error);return}
 if(result.error){
  sound.fx('thud');loadRushCup('tap',false);
  say('−1 顆心　'+result.error+'，請重做這杯',2600);return
 }
 sound.fx(result.full?'coin':'yes');
 loadRushCup(result.full?'greet':'tap',true);
 burst(W*.5,H*.36,20);
 say((result.full?'整單送達':'已放上托盤')+'　+'+result.add+' 分　耐心 +'+(result.full?18:10),1450)
}
function endShift(reason,lastError=''){
 const r=rush,won=reason==='win',s=scoreShift(r);
 const record=shifts.records[r.level]||{stars:0,score:0};
 settled={...r,...s,won,reason,lastError,newBest:won&&s.score>record.score};
 if(won)shifts.records[r.level]={stars:Math.max(record.stars,s.stars),score:Math.max(record.score,s.score)};
 shifts.run=null;shifts.active=false;shifts.selected=r.level;saveShifts();
 clearStation();rush=null;shiftTheme(-1);document.body.dataset.shift=r.level;show('shiftEnd',true);
 if(won){sound.fx('chime');burst(W*.23,H*.32,24);burst(W*.77,H*.33,24)}else sound.fx('thud')
}
function endPanel(){
 const r=settled,l=levels[r.level],success=r.won;
 const heading={hearts:'愛心用完了',time:'時間到了',patience:'客人等太久了',win:'人潮消化完畢！'}[r.reason];
 const advice={hearts:r.lastError?'最後一杯出錯了。'+r.lastError+'。':'對照小票檢查每一步，茶量誤差要在 15 ml 內。',time:'試著按住搖杯。'+(r.level===3?'貼標和封膜失手各會扣 3 秒。':'注意核對杯貼，貼錯會扣 3 秒。'),patience:'出一杯回復 10 點耐心，整單交付再加 8 點。',win:r.stars===3?'零失誤，三星通關！':'整場不做錯飲料可拿兩星。零失誤並剩下至少 15% 時間可拿三星。'}[r.reason];
 return '<div class="backdrop"><section class="sheet paper shiftEnd"><div class="kicker">'+icon('bolt')+'第 '+(r.level+1)+' 關 ・ '+l.name+'</div><h1>'+heading+'</h1>'+
 '<div class="trophy">'+stars3(r.stars)+'</div><div class="scoreTotal">'+r.score+' 分'+(r.newBest?'<small>新紀錄</small>':'')+'</div>'+
 '<div class="metrics"><div>交單<b>'+r.at+' / '+l.sizes.length+'</b></div><div>出杯<b>'+r.done+' / '+l.total+'</b></div><div>剩餘<b>'+timeText(remaining(r))+'</b></div></div>'+
 '<p>最高連續 '+r.longest+' 杯　做錯 '+r.faults+' 杯　扣時 '+r.penalty+' 秒</p><small>'+((r.reason==='time'&&r.level===0)?'按住正確的茶桶出茶，輕點補量。按住搖杯可以連續搖。':advice)+'</small>'+
 '<div class="endBtns">'+btn('modes','選擇關卡','bolt','creamBtn')+btn('againShift','再試一次','undo',success&&r.level<3?'creamBtn':'mainBtn')+
 (success&&r.level<3?btn('nextShift','下一關','play'):'')+'</div>'+btn('calm','回到療癒經營','leaf','softBtn')+'</section></div>'
}
function rulesCard(i){
 const l=levels[i];
 return '<div class="levelGoal"><b>'+icon('clock')+timeText(l.limit)+'</b><span>'+l.sizes.length+' 位客人</span><span>共 '+l.total+' 杯</span><span>'+icon('heart')+' × '+l.hearts+'</span></div><p class="special">'+l.tip+'</p>'
}
function switchPage(){
 const s=shifts.selected,paused=shifts.run;
 const has=paused?.level===s;
 return '<div class="levels">'+levels.map((l,i)=>{
  const rec=shifts.records[i];
  return btn('level'+i,'<div class="postcard pc'+i+'"><span>'+l.rank+'</span><b>'+pad(i+1)+'</b></div><div class="caption"><b>'+l.name+'</b><div>'+stars3(rec?.stars||0)+'</div><small>'+(paused?.level===i?'挑戰中 ・ '+timeText(remaining(paused)):rec?'最高 '+rec.score+' 分':l.total+' 杯 ・ '+timeText(l.limit))+'</small></div>','','levelCard','aria-pressed="'+(i===s)+'"')
 }).join('')+'</div>'+rulesCard(s)+
 '<div class="rules">限時完成所有訂單。排隊越長，耐心掉得越快，每杯回復 10 點，整單再加 8 點。做錯一杯扣一顆心。<b>時間、耐心或愛心耗盡即失敗。</b></div>'+
 '<div class="levelBtns">'+btn('calm',rush||settled?'回到療癒經營':'療癒經營','leaf','creamBtn')+
 (has?btn('newShift','重開','','softBtn'):'')+btn(has?'continueShift':'newShift',has?'繼續挑戰':'開始挑戰',has?'play':'bolt','mainBtn hot')+'</div>'
}
function rushMenu(page){
 if(page==='modes')return ['尖峰挑戰',switchPage()];
 if(page==='overwrite')return ['重新挑戰？','<p>將結束「'+levels[shifts.run.level].name+'」未完成的挑戰，開始「'+levels[shifts.selected].name+'」。最高紀錄和療癒經營的進度都會保留。</p><div class="pairBtn">'+btn('modes','返回','','creamBtn')+btn('startOver','重新挑戰','bolt','mainBtn hot')+'</div>'];
 if(page==='list')return [who.name+'的訂單','<div class="listAll">'+trayRows(true)+'</div><p class="note">整單做好才交付。做錯只需要重做該杯。</p>'+btn('resume','繼續製作','play')];
 if(page==='help'&&rush)return ['尖峰挑戰玩法',rulesCard(rush.level)+'<ol class="how"><li>按住正確的茶桶，茶量誤差須在 15 ml 以內。輕點補 10 ml，重泡不扣心。</li><li>按小票調味，加雙料時先珍珠後茶凍。長按搖杯或上下拖曳 8 下，再封膜。</li><li>按「放上托盤」備好下一杯。最後一杯完成後整單交付。做錯扣一顆心，只重做當杯。</li><li>越多人排隊，耐心下降越快。完成一杯回復 10 點，整單再加 8 點。時間、耐心或愛心歸零即失敗。</li><li>準時交完所有訂單即過關。飲料全對得兩星，零失誤並剩下至少 15% 時間可得三星。</li></ol>'+btn('resume','繼續挑戰','play')];
}
function handleRushMenu(op){
 if(op.startsWith('level')){
  shifts.selected=Number(op.slice(5));saveShifts();
  const y=modal.scrollTop;pop('modes');modal.scrollTop=y;
  modal.querySelector('[aria-pressed=true]').focus({preventScroll:true});return true
 }
 if(op==='newShift'){if(shifts.run)pop('overwrite');else enterShift();return true}
 if(op==='continueShift'){if(rush)modal.close();else enterShift(true);return true}
 if(op==='startOver'){enterShift();return true}
 if(op==='calm'){backToDay();return true}
 if(op==='modes'||op==='list'){pop(op);return true}
 return false
}
function shiftAction(key){
 if(key==='calm'){backToDay();return true}
 if(key==='modes'||key==='list'){if(rush)shifts.selected=rush.level;pop(key);return true}
 if(key==='againShift'||key==='nextShift'){
  if(!settled)return true;
  shifts.selected=settled.level+Number(key==='nextShift');enterShift();return true
 }
 if(key.startsWith('sticker')){stick(Number(key.slice(-1)));return true}
 return false
}
function drawTray(){
 if(!rush||group(rush).cups.length===1)return;
 const isFinal=rush.tray.length+1===group(rush).cups.length;
 const move=isFinal&&handOff>=0?ease((t-handOff)/495):0;
 const half=ch*(.61+.39*rush.tray.length),lift=move*H*.204;
 ctx.save();
 ctx.globalAlpha=1-ease((move-.73)*4);
 ctx.translate(W/2,cy-lift);ctx.scale(half,ch*(1-move*.26));
 const ovalTray=(y,rx,ry,paint)=>{
  ctx.beginPath();ctx.ellipse(0,y,rx,ry,0,0,Math.PI*2);ctx.fillStyle=paint;ctx.fill()
 };
 ovalTray(.068,1.028,.161,'#4016036b');
 ovalTray(.028,1,.165,'#241a0f');
 ovalTray(.017,.995,.16,'#91551d');
 ovalTray(.011,.995,.157,'#142a21');
 ovalTray(0,1,.155,'#ffdd88');
 ovalTray(-.001,.987,.149,'#52614b');
 ovalTray(-.002,.974,.145,'#1b392b');
 ovalTray(.003,.911,.123,'#765831');
 const surface=ctx.createLinearGradient(0,-.16,0,.12);
 surface.addColorStop(0,'#0a1f18');surface.addColorStop(.7,'#35513b');surface.addColorStop(1,'#172f25');
 ovalTray(.004,.902,.118,surface);
 ctx.restore();
 rush.tray.forEach((drink,i)=>{
  let x=cx-(rush.tray.length-i)*ch*.78,h=ch*(1-move*.26),y=cy-move*H*.204;
  ctx.globalAlpha=1-ease((move-.73)*4);
  shadow(ctx,x,Math.max(ledge,y),h*.43,h*.076);
  glass(ctx,x,y,h,{...drink,level:.945},t,{lid:1,top:1});
  ctx.globalAlpha=1
 })
}
function drawLabel(){
 shadow(ctx,cx,cy,ch*.43,ch*.076);
 glass(ctx,cx,cy,ch,{...cup,level:.945},t,{lid:1,top:1})
}
function sealTool(){
 return '<div id="sealTest"><b>指針進入金色區時封膜</b><div><i></i><em></em></div></div>'
}
function moveMeter(){
 if(!$('sealTest')||sealing)return;
 let m=marker();$('sealTest').querySelector('em').style.left=(m*100)+'%';
 $('sealTest').classList.toggle('hit',targetLock(m)&&!lock)
}
function restoreGame(){
 if(shifts.active&&shifts.run){enterShift(true);pop('pause')}
 else visit(false,true)
}
$('rushBar').addEventListener('click',e=>{
 let key=e.target.closest('button')?.dataset.do;
 if(!key||modal.open||!rush)return;
 if(key==='pause'||key==='modes'||key==='list'){
  if(advanceClock(actualTime())||handOff>=0)return;
  sound.start();stopInput(true);shifts.selected=rush.level;pop(key);return
 }
 trigger(key)
});
window.addEventListener('pagehide',()=>{if(rush)captureShift()});
document.addEventListener('visibilitychange',()=>{
 if(!rush)return;
 lastBeat=actualTime();
 if(document.hidden){stopInput(true);captureShift();if(!modal.open&&handOff<0)pop('pause')}
});
