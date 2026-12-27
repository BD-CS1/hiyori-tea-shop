'use strict';
// Local coordinate system for each glass. The base is at (0, 0), the lip at (0, -300).
const TAU=Math.PI*2;
const palettes=[
 ['#691607','#c33c0b','#ec6d12','#ffb42c'],
 ['#72631a','#a39d1f','#cad13c','#f6eb6b'],
 ['#732c0a','#ac460e','#dd7b0e','#fcb12c'],
 ['#894528','#c9814f','#e7a569','#ffe0a7'],
 ['#6c7635','#a3ae5d','#d0ca83','#fff3b7'],
 ['#8e5731','#bc8047','#daa16f','#ffe0b0'],
 ['#933710','#df6911','#fca121','#ffee76'],
 ['#84801a','#ada727','#e0d341','#fff586'],
 ['#94530e','#ca7116','#f4b138','#ffed80']
];
const noise=i=>{const n=Math.sin(i*143.245+8.726)*56789;return n-Math.floor(n)};
function path2(c,d,color,stroke,width=1){
 let p=typeof d==='string'?new Path2D(d):d;
 if(color){c.fillStyle=color;c.fill(p)}
 if(stroke){c.lineWidth=width;c.strokeStyle=stroke;c.stroke(p)}
}
function oval(c,x,y,w,h,fill,stroke,width=1,angle=0){
 c.beginPath();c.ellipse(x,y,Math.max(.01,w),Math.max(.01,h),angle,0,TAU);
 if(fill){c.fillStyle=fill;c.fill()}
 if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke()}
}
function gradient(c,x,y,x2,y2,colors){
 let g=c.createLinearGradient(x,y,x2,y2);colors.forEach((color,i)=>Array.isArray(color)?g.addColorStop(...color):g.addColorStop(i/(colors.length-1),color));return g
}
function shine(c,x,y,r){
 let g=c.createRadialGradient(x,y,0,x,y,r);
 g.addColorStop(0,'#fffbccab');g.addColorStop(1,'#ffebb900');
 oval(c,x,y,r,r,g)
}
function shadow(c,x,y,w,h,alpha=.52){
 c.save();c.translate(x,y);c.scale(w,h);
 let g=c.createRadialGradient(0,0,0,0,0,1);g.addColorStop(0,'rgba(52,16,4,'+alpha+')');g.addColorStop(.53,'rgba(52,16,4,'+alpha*.6+')');g.addColorStop(1,'rgba(52,16,4,0)');
 oval(c,0,0,1,1,g);c.restore()
}
function teaPearl(c,x,y,r){
 let g=c.createRadialGradient(x-r*.33,y-r*.55,.6,x,y,r);
 g.addColorStop(0,'#994b29');g.addColorStop(.34,'#562212');g.addColorStop(.78,'#240f10');g.addColorStop(1,'#471e11');
 oval(c,x,y,r,r*.97,g,'#451a10',1);oval(c,x-r*.4,y-r*.48,r*.28,r*.14,'#fff7d9d9',null,0,-.55);
 oval(c,x-r*.03,y-r*.66,r*.09,r*.08,'#fffff3');
}
function cube(c,x,y,size,i,jelly=false){
 c.save();c.translate(x,y);c.scale(size/45,size/45);c.rotate((noise(i)-.5)*1.8);
 let fill=gradient(c,-23,-18,20,22,jelly?['#ffff9e','#ffb622','#b64202']:['#fffef9c7','#fffef337','#fff9d217','#ffffff8a']);
 path2(c,'M-22 -13 Q-22 -18 -17 -18 L5 -23 Q8 -24 11 -21 L23 -12 Q25 -10 24 -6 L19 16Q18 21 11 21L-9 23Q-14 24 -17 17L-22 11Z',fill,jelly?'#e3850d':'#fff8ebaa',1.6);
 path2(c,'M-22 -15L7 -23L22 -10L-8 -5Z','#ffffed55');
 path2(c,'M-21 -15L-8 -5L22 -10M-8 -5L-11 21',null,'#fffbe0ad',1.2);
 path2(c,'M-17 -14L-6 -19L-13 -11Z','#fffde8');
 path2(c,'M-6 -3L14 -6L-2 -1L-9 15Z','#fffcf595');
 oval(c,12,5,2,3,'#fff6d6a1');c.restore()
}
function lemon(c,x,y,r){
 c.save();c.translate(x,y);c.rotate(-.48);c.scale(1,.9);
 oval(c,0,0,r,r,'#fff6b3','#ffbf09',5);
 for(let i=0;i<9;i++){
  c.rotate(TAU/9);c.beginPath();c.moveTo(3,1);c.arc(0,0,r*.89,.07,.636);c.closePath();
  c.fillStyle=i%2?'#ffcb1d':'#ffd73e';c.fill();
  oval(c,r*.68,r*.22,r*.12,r*.03,'#fff6ab');
 }
 c.restore()
}
function logo(c,x,y,s,ink){
 c.save();c.translate(x-16*s,y-16*s);c.scale(s,s);
 path2(c,leafPath,ink);path2(c,'M16 16V30M16 27L9 19M16 27L24 18',null,ink,1.3);c.restore()
}
function straw(c,inside){
 c.save();c.translate(22,-300);c.rotate(.21);
 const base=inside?258:0;
 c.fillStyle=gradient(c,-12,0,12,0,['#235545','#53946e','#84b78c','#498663','#215846']);
 c.fillRect(-11,-88,22,base+90);
 c.fillStyle='#f2fff8a0';c.fillRect(-7,-87,2,base+89);
 oval(c,0,-88,11,3.8,'#163c2d','#88bb8b',2);c.restore()
}
function glass(c,x,bottom,h,drink,time,attributes={}){
 const {measure=false,goal=0,stream=false,top=0,lid=0,strawIn=false,mini=false,tilt=0,jiggle=0,drop=1,print=true}=attributes;
 const t=time/1000,flavor=Math.max(0,drink.flavor||0),tea=Math.max(0,drink.tea||0),ice=Math.max(0,drink.ice||0);
 const p=palettes[tea+flavor*3];
 const ratio=clamp(drink.level||0,0,.969);
 const y=-19-272*ratio,wide=79+ratio*25;
 c.save();c.translate(x,bottom);c.rotate(tilt);c.scale(h/320,h/320);
 c.lineJoin='round';c.lineCap='round';
 const shell=new Path2D('M-107 -301Q-109 -296 -105 -284L-83 -18Q-83 -5 -72 -4Q-5 10 72 -4Q83 -5 83 -18L105 -284Q109 -296 107 -301Z');
 // Outer edges reflect the table, the garden and the serving window.
 const plastic=gradient(c,-108,0,108,0,['#6a4c2db8',[.05,'#ffffff8a'],[.16,'#fffcd840'],[.42,'#fffdeb1f'],[.75,'#5b453624'],[.87,'#55402f55'],[.94,'#e9fffca6'],'#483623ae']);
 path2(c,shell,plastic,'#624a32a8',3.4);oval(c,0,-14,82,14,'#7c492a45','#fff5d4ac',2.5);
 oval(c,0,-19,79,11,'#e5edeb26','#613b2577',2);
 oval(c,0,-301,108,17,'#693c203d','#633e299c',6);
 oval(c,0,-303,109,17,'#fffdf016','#fffbebec',3.2);
 c.save();c.clip(shell);
 if(strawIn)straw(c,true);
 if(ratio>.005){
  let wave=Math.sin(7.8*t)*(stream?5.2:1.1)+jiggle*3;
  const lower=gradient(c,0,0,0,y,[p[0],p[1],p[2],p[2],p[3]]);
  const liquid=new Path2D('M-111 '+(y-wave)+'Q-50 '+(y-4+wave)+' 0 '+y+'T111 '+(y+wave)+'V10H-111Z');
  c.save();c.clip(liquid);c.globalAlpha=flavor===1?1:.91;c.fillStyle=lower;c.fillRect(-110,y-20,220,355);c.globalAlpha=1;
  if(flavor===1){
   for(let k=0;k<7;k++){
    let u=y+27+k*32;
    path2(c,'M-107 '+u+' Q-64 '+(u-55)+' -14 '+u+' T107 '+(u-12)+' L110 '+(u+24)+'Q60 '+(u+40)+' 0 '+(u+19)+'T-106 '+(u+10)+'Z',gradient(c,0,u-27,0,u+31,['#fff4c100','#fff4c123','#fff2b500']))
   }
  }
  if(drink.topping>0){
   let jelly=drink.topping===2,n=jelly?13:23;
   for(let k=0;k<n;k++){
    let count=jelly?5:7,dx=jelly?36:24,dy=jelly?21:16;
    let xx=((k%count)-(count-1)/2)*dx +noise(k)*7-4, yy=-11-Math.floor(k/count)*dy-noise(k*13)*13;
    yy-=Math.max(0,1-drop*1.5+k/n*.5)*230;
    if(jelly)cube(c,xx,yy,33,k,true);else teaPearl(c,xx,yy,12+noise(k*5)*2);
   }
  }
  if(drink.second===2){
   for(let n=0;n<9;n++)cube(c,(n%5-2)*34+noise(n)*8,-64-24*Math.floor(n/5)-noise(n)*11,30,n,true);
  }
  if(flavor===2)lemon(c,51,y+94,51);
  if(!mini)for(let j=0;j<33;j++){
   let xx=(noise(j*32)-.5)*157,yy=(y+25)*((noise(j*18)+t*(.025+noise(j)*.04))%1)-21;
   oval(c,xx,yy,noise(j)*2+1,noise(j)*2+1,'#ffffff33','#ffffe381',.7);
  }
  c.restore();
  c.save();c.translate(0,y);c.rotate(wave/90);
  oval(c,0,0,wide,12,p[3],p[1],2);
  oval(c,0,1,wide-4,9,flavor===1?'#ffdc97aa':p[2],'#fff4abbd',1.8);
  if(ice){
   for(let j=0;j<(ice===1?5:10);j++){
    let xx=((j%4)-1.5)*43+noise(j*2)*16-8,yy=31*Math.floor(j/4)+7*noise(j);
    cube(c,xx,yy+Math.sin(t*2+j)*1.5,38+10*noise(j),j+4)
   }
  }
  if(top||stream||ice){
   for(let i=0;i<(mini?22:64);i++){
    let r=1.1+noise(i*2)*3.7,dx=(noise(i*2+10)-.5)*171;
    let dy=8-Math.pow(dx/88,2)*6+noise(i*7)*7;
    oval(c,dx,dy,r,r*.72,flavor===1?'#fff2c4c9':'#fffad2a8','#fff9dfae',.7)
   }
  }
  if(stream){oval(c,0,0,17+(t*75)%38,4,'#fff4ab4a','#ffefb4',1.7)}
  c.restore()
 }
 // Curvature, specular reflections and condensation on the cup wall.
 c.fillStyle=gradient(c,-98,0,100,0,['#48251377',[.048,'#ffeabf9c'],[.11,'#fffdf634'],[.16,'#fffdd48c'],[.21,'#ffffd90f'],[.48,'#fffadb06'],[.77,'#5d31101c'],[.87,'#3d201044'],[.96,'#fff8c89e'],'#71371677']);
 c.fillRect(-120,-331,240,350);
 path2(c,'M-91 -292L-81 -291L-67 -67L-74 -51Z','#fffef4a6');
 path2(c,'M-75 -286L-66 -283L-67 -199Z M83 -289L94 -291L74 -30L66 -31Z','#fffeee79');
 if(print){
  oval(c,0,-161,44,45,'#fff2d4e0','#174b39',1.6);oval(c,0,-161,39,40,null,'#a28a48',.95);
  logo(c,0,-170,1.15,'#154832');c.font='bold 14px serif';c.textAlign='center';c.fillStyle='#173e2b';c.fillText('日和茶舖',0,-140)
 }
 if(measure){
  c.font='bold 12px Arial';c.textAlign='left';
  for(let ml=50;ml<=450;ml+=25){
   let yy=-19-272*ml/480;
   const start=ml%50?37:23;
   path2(c,'M'+start+' '+yy+'H47',null,'#482d19bb',4);
   path2(c,'M'+start+' '+(yy-.5)+'H47',null,'#fff7e3',2.1);
   if(ml%100===0){c.lineWidth=2;c.strokeStyle='#54321b';c.strokeText(ml,51,yy+4);c.fillStyle='#fffae6';c.fillText(ml,51,yy+4)}
  }
  if(goal){
   let yy=-19-272*goal/480;
   c.fillStyle='#baef734f';c.fillRect(-108,yy-8.5,216,17);
   path2(c,'M-106 '+yy+'H106',null,'#214734',4.8);
   c.setLineDash([10,5]);path2(c,'M-105 '+yy+'H105',null,'#faff86',3);c.setLineDash([])
  }
 }
 if(!mini&&ratio>.45){
  for(let i=1;i<58;i++){
   let xx=(noise(12*i)-.5)*157,yy=-34+noise(8*i)*(y+46),r=1+noise(5*i)*2.7;
   if(Math.abs(xx)<46&&yy>-201&&yy<-113)continue;
   oval(c,xx,yy,r,r*1.18,'#64350e3f','#fff8ca57',.68);oval(c,xx-r*.3,yy-r*.6,r*.48,r*.29,'#fff9edde')
  }
 }
 c.restore();
 path2(c,'M-81 -14Q0 11 81 -14',null,'#fff6d8ad',3.2);
 path2(c,'M-108 -301 C-102 -275 102 -275 108 -301',null,'#5f3b22b3',8);
 path2(c,'M-108 -301 C-102 -275 102 -275 108 -301',null,'#fffbeaee',4.1);
 path2(c,'M-95 -293Q-80 -287 -53 -287',null,'white',4.6);
 if(lid){
  c.save();c.translate(0,-(1-lid)*100);
  oval(c,0,-299,114,19,'#c1a362','#503622',1.5);
  oval(c,0,-304,115,19,gradient(c,-110,0,110,0,['#d59e4e','#ffe7a3','#fff4cc','#ffe9b4','#ba8b51']),'#673e16',1.7);
  oval(c,0,-305,106,15,'#24563c','#fff6da',2);
  c.save();c.translate(-6,-306);c.scale(1,.45);logo(c,0,0,1.45,'#fff0be');c.restore();
  if(strawIn)straw(c,false);c.restore()
 }
 if(!mini)shine(c,-84,-292,19);
 c.restore()
}
function drawSmall(el,drink){
 if(!el)return;
 el.width=280;el.height=434;let c=el.getContext('2d');
 c.translate(140,208);c.rotate(.1);c.translate(-140,-208);
 glass(c,139,405,308,{...drink,level:.934},0,{lid:1,mini:true,strawIn:true,top:1})
}
function drawFlow(ctx,x,from,to,tea,time,radius=7,alpha=1){
 let [dark,middle,light,cream]=tea===-1?['#d7b584','#f5e5bf','#fff3d7','#fffef1']:palettes[tea];
 let h=to-from;if(h<1)return;
 ctx.save();ctx.translate(x,from);ctx.globalAlpha=alpha;
 let stripe=gradient(ctx,-radius,0,radius,0,[dark,middle,light,cream,light,middle,dark]);
 let flow=new Path2D();
 flow.moveTo(-radius,0);flow.quadraticCurveTo(-radius*.39,h*.61,-radius*.76,h);
 flow.quadraticCurveTo(0,h+9,radius*.77,h);flow.quadraticCurveTo(radius*.35,h*.5,radius,0);flow.closePath();
 path2(ctx,flow,stripe,dark+'7f',.8);
 ctx.save();ctx.clip(flow);ctx.fillStyle='#fffbe0bb';
 for(let i=1;i<7;i++)ctx.fillRect(Math.sin(i)*radius*.45,((time*.56+noise(i)*h)%h)-10,radius*.15,noise(i)*24+5);
 ctx.restore();
 for(let i=0;i<12;i++){
  let u=(time*.003+i*.17)%1;
  oval(ctx,(i%2?1:-1)*(u*radius*4.6),h-Math.sin(u*Math.PI)*radius*(1+noise(i)*2.1),radius*(.28-u*.15),radius*.23,cream,'#ffffdb93',.75)
 }
 ctx.restore()
}
