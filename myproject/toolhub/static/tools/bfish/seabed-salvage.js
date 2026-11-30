/* Two off-chart pirate caches and small, grounded deposits of lost gear. */
'use strict';
var PIRATE_CACHES=[
 {id:'stern',title:'船尾海盗宝箱',points:180,theme:0},
 {id:'coral',title:'珊瑚暗道海盗宝箱',points:280,theme:1}
];
var SEABED_DEBRIS=[],SALVAGE_ART={};
function salvagePoly(g,vertices,fill,stroke){
 g.beginPath();vertices.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();
 if(fill){g.fillStyle=fill;g.fill();}if(stroke){g.strokeStyle=stroke;g.stroke();}
}
function salvageLine(g,vertices,stroke,w){
 g.beginPath();vertices.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.strokeStyle=stroke;g.lineWidth=w;g.stroke();
}
function makeChestSprite(theme,open){
 var c=newCanvas(176,124),g=c.getContext('2d');g.translate(88,103);g.lineWidth=2;
 var oak=theme?'#495252':'#644b40',dark=theme?'#354346':'#46383b',brass=theme?'#a49364':'#c0a16b',edge='#263336';
 g.fillStyle='#17292d90';g.beginPath();g.ellipse(1,-2,75,9,-.025,0,Math.PI*2);g.fill();
 salvagePoly(g,[[-57,-36],[52,-36],[65,-52],[66,-14],[54,-4],[-56,-4]],oak,edge);
 salvagePoly(g,[[52,-36],[65,-52],[66,-14],[54,-4]],dark,edge);
 for(var k=0;k<3;k++)salvageLine(g,[[-53,-28+k*8],[9,-29+k*8],[50,-27+k*8]],k===1?'#241f2c':'#84715a',1.5);
 if(open){
  salvagePoly(g,[[-55,-36],[51,-36],[65,-52],[-43,-53]],'#231d24',edge);
  salvagePoly(g,[[-55,-50],[-48,-88],[52,-84],[64,-51]],oak,edge);
  salvageLine(g,[[-54,-52],[63,-51]],brass,4);
  salvageLine(g,[[-40,-82],[47,-79]],brass,3);

 }else{
  g.beginPath();g.moveTo(-59,-36);g.quadraticCurveTo(-62,-67,-39,-71);g.lineTo(49,-71);
  g.quadraticCurveTo(66,-68,66,-52);g.lineTo(53,-36);g.closePath();g.fillStyle=oak;g.fill();g.strokeStyle=edge;g.stroke();
  salvageLine(g,[[-55,-50],[17,-51],[49,-51],[62,-60]],'#927152',2);
  salvageLine(g,[[-54,-38],[52,-38],[64,-52]],brass,2.4);
 }
 for(var x of [-43,40]){
  salvagePoly(g,[[x,-37],[x+7,-37],[x+8,-5],[x,-5]],brass,edge);
  for(var y of [-31,-12]){g.fillStyle='#403b36';g.fillRect(x+2,y,3,3);}
 }
 salvagePoly(g,[[-9,-42],[9,-41],[9,-26],[-9,-26]],brass,edge);
 g.fillStyle=edge;g.beginPath();g.arc(0,-34,2.4,0,Math.PI*2);g.fill();
 for(var j=0;j<36;j++){
  var px=Math.sin(j*9.84)*49,py=-6-Math.pow(Math.cos(j*16.19),2)*23;
  g.fillStyle=j%4?'#9e9578a0':'#637e70';g.fillRect(px,py,1+j%3,1+j%2);
 }
 return c;
}
function makeDebrisSprite(kind){
 var c=newCanvas(160,94),g=c.getContext('2d');g.translate(80,70);g.lineWidth=1.8;
 g.fillStyle='#13233270';g.beginPath();g.ellipse(0,0,48,5,0,0,Math.PI*2);g.fill();
 if(kind==='bottle'){
  salvagePoly(g,[[-36,-9],[-31,-28],[9,-23],[22,-16],[37,-16],[37,-8],[21,-7],[8,-4],[-30,-3]],'#4b796c','#243f41');
  salvageLine(g,[[-27,-24],[7,-19],[17,-16]],'#adc8a190',2);salvageLine(g,[[31,-17],[31,-8]],'#a58f69',2.9);
 }else if(kind==='can'){
  salvagePoly(g,[[-27,-21],[-13,-29],[17,-24],[28,-13],[21,-3],[-18,-4]],'#6e6052','#34434a');
  for(var j=0;j<5;j++)salvageLine(g,[[-16+j*7,-21+(j%2)*3],[-14+j*6,-9]],j%2?'#a58d77':'#51493f',2);
  g.strokeStyle='#8d9c89';g.beginPath();g.ellipse(-22,-13,6,9,-.4,0,Math.PI*2);g.stroke();
 }else if(kind==='net'){
  for(var i=0;i<7;i++){salvageLine(g,[[-62+i*8,-5],[-29+i*6,-27],[-5+i*8,-14],[9+i*9,-3]],'#778675b5',1.5);}
  for(var i=0;i<4;i++)salvageLine(g,[[-54+i*8,-9-i*5],[-18+i*7,-8-i*4],[45+i*3,-3-i*3]],'#5e746b',1.3);
  for(var j=0;j<4;j++){g.fillStyle=j%2?'#ab8861':'#6c8d87';g.beginPath();g.ellipse(-57+j*36,-6-(j%2)*3,5,3,0,0,Math.PI*2);g.fill();}
 }else if(kind==='tire'){
  for(var i=0;i<2;i++){g.beginPath();g.ellipse(i*4,-12-i*3,35,12,-.16,0,Math.PI*2);g.strokeStyle=i?'#4c5759':'#242e38';g.lineWidth=7;g.stroke();}
  for(var j=0;j<6;j++)salvageLine(g,[[-23+j*9,-20],[-18+j*9,-25]],'#768779',1.4);
 }else if(kind==='pot'){
  salvagePoly(g,[[-37,-4],[-43,-21],[-28,-35],[-7,-31],[-9,-23],[7,-28],[16,-16],[11,-6]],'#866b62','#4c4546');
  salvageLine(g,[[-41,-20],[-28,-17],[-6,-18],[15,-14]],'#b5987a',2);
  salvagePoly(g,[[25,-4],[28,-17],[45,-15],[52,-5]],'#aa8d71','#5f5350');
 }else{
  salvagePoly(g,[[-62,-4],[-60,-17],[-15,-18],[-9,-22],[47,-17],[56,-21],[65,-10],[47,-5]],'#6c6655','#344d4b');
  salvageLine(g,[[-59,-11],[-13,-10],[7,-14],[50,-11]],'#a2936c',1.6);
 }
 return c;
}
function salvageFloor(x,start,end){
 if(rkInside(x,start,0)||start>=floorAt(x))return null;
 for(var y=start+8;y<=end;y+=8)if(y>=floorAt(x)||rkInside(x,y,0)){
  var a=y-8,b=y;
  for(var j=0;j<6;j++){var m=(a+b)/2;if(m>=floorAt(x)||rkInside(x,m,0))b=m;else a=m;}
  return b;
 }
 return null;
}
function placePirateCache(c,x,start,end){
 var y=salvageFloor(x,start,end);
 c.x=x;c.floor=y;c.y=y===null?0:y-59;
 c.enabled=y!==null&&!rkInside(c.x,c.y,22)&&!rkInside(c.x,c.y-45,47);
}
function placeDebrisPile(cx,y,range,kinds,spread,scale){
 kinds.forEach(function(kind,i){
  var x=cx+(i-(kinds.length-1)/2)*spread,start=y+(i%2)*14,h=salvageFloor(x,start,start+range);
  if(h===null||h>CONF.WORLD_H-40||rkInside(x,h-22,8))return;
  SEABED_DEBRIS.push({kind,x,y:h,s:scale*(.78+(i%4)*.105),mirror:i%2===1});
 });
}
var salvagePreviousBake=bakeBackgrounds;
bakeBackgrounds=async function(){
 await salvagePreviousBake();await bootYield();
 var s=SHALLOW_WRECK;
 placePirateCache(PIRATE_CACHES[0],s.x-952,s.y+24,s.y+160);
 placePirateCache(PIRATE_CACHES[1],9590,5800,6320);
 SEABED_DEBRIS.length=0;
 placeDebrisPile(s.x-780,s.y-240,105,['bottle','can','plank','pot'],104,.76);
 placeDebrisPile(s.x-510,s.y+43,110,['net','plank','bottle','tire','can'],94,.79);
 placeDebrisPile(9975,5350,440,['pot','plank','bottle'],110,.76);
 placeDebrisPile(13600,13250,440,['net','tire','pot','can'],128,.90);
 placeDebrisPile(9580,5690,680,['net','bottle','tire','can','plank'],125,1.05);
 placeDebrisPile(11100,2420,590,['bottle','pot','net','tire','can'],125,.95);
 placeDebrisPile(7400,2730,590,['net','plank','can','tire'],121,1.02);
 placeDebrisPile(24400,8840,520,['pot','plank','bottle','net'],100,.72);
 placeDebrisPile(16800,14790,515,['net','pot','plank','can','tire'],120,.92);
 for(var k of ['bottle','can','net','tire','pot','plank'])SALVAGE_ART[k]=makeDebrisSprite(k);
 for(var theme of [0,1])for(var open of [0,1])SALVAGE_ART['cache'+theme+open]=makeChestSprite(theme,open);
};
function tryPirateCaches(){
 if(gameState!=='playing'||!player.alive||typeof mapPreview!=='undefined'&&mapPreview)return;
 for(var c of PIRATE_CACHES){
  if(!c.enabled||c.claimed||dist2(player.x,player.y,c.x,c.y)>112*112||!denSightline(player.x,player.y,c.x,c.y,10,2))continue;
  c.claimed=true;c.openedAt=survivalTime;score+=c.points;banner(c.title+' · +'+c.points);
  addPopup(c.x,c.y-28,'+'+c.points,'#f2d39a',true);
 }
}
var salvagePreviousUpdate=update;
update=function(dt){salvagePreviousUpdate(dt);tryPirateCaches();};
var salvagePreviousReset=resetGame;
resetGame=function(){for(var c of PIRATE_CACHES)c.claimed=false;salvagePreviousReset();};
var salvagePreviousDraw=drawExpeditionWorld;
drawExpeditionWorld=function(t){
 salvagePreviousDraw(t);
 var hw=W/(2*cam.z),hh=H/(2*cam.z);
 for(var d of SEABED_DEBRIS){
  if(Math.abs(d.x-cam.x)>hw+85*d.s||d.y<cam.y-hh-15||d.y>cam.y+hh+70*d.s)continue;
  ctx.save();ctx.translate(d.x,d.y);ctx.scale(d.mirror?-d.s:d.s,d.s);
  ctx.drawImage(SALVAGE_ART[d.kind],-80,-70);ctx.restore();
 }
 for(var c of PIRATE_CACHES){
  if(!c.enabled||Math.abs(c.x-cam.x)>hw+88||c.floor<cam.y-hh-20||c.floor>cam.y+hh+112)continue;
  ctx.drawImage(SALVAGE_ART['cache'+c.theme+(c.claimed?1:0)],c.x-88,c.floor-103);
  if(c.claimed&&survivalTime-c.openedAt<.45){
   var u=clamp((survivalTime-c.openedAt)/.45,0,1),ease=1-Math.pow(1-u,2);
   ctx.save();ctx.globalAlpha=(1-u)*.8;
   for(var i=0;i<5;i++){
    ctx.fillStyle=i%2?'#b89755':'#e8ce88';ctx.beginPath();
    ctx.ellipse(c.x+(i-2)*(8+ease*11),c.floor-45-ease*(34+i%3*12),4,1.3+1.5*Math.abs(Math.sin(i+u*9)),i*.28+u*4,0,Math.PI*2);ctx.fill();
   }
   ctx.restore();
  }else if(!c.claimed&&dist2(player.x,player.y,c.x,c.y)<215*215){
   var glint=Math.pow(Math.max(0,Math.sin(t*1.7+c.theme*1.23)),12);
   if(glint>.2){ctx.fillStyle='rgba(255,232,166,'+(glint*.65)+')';ctx.fillRect(c.x-1,c.floor-35,3,3);}
  }
 }
};
