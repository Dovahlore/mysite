/* Collapsed basalt caldera, fossilized flow ledges and active vent lighting.
   The wide caldera and side lookout are scenery/terrain. The central jet
   and the tube use the existing volcano phase and damage envelopes. */
var CALDERA={
 rock:null,lookout:[13370,13530],floor:13640,
 west:[[13080,13620],[13220,13590],[13310,13505],[13495,13465],[13660,13520],[13750,13605]],
 east:[[15525,13425],[15695,13380],[15790,13470],[15980,13540],[16140,13515],[16300,13600]],
 glow:null,soot:null
};
var terrainBeforeCaldera=RK_init;
RK_init=function(){
 terrainBeforeCaldera();
 var r=RK_list.find(q=>q.name==='深层火山');if(!r)return;
 CALDERA.rock=r;
 // Preserve the axial chimney and tube cuts already on this host. Rebuild
 // only its parent mass: a broken double rim over a broad lava shield, with
 // the east shoulder collapsed into a sequence of uneven flow terraces.
 r.blobs=[
  0,820,2100,-1140,330,960,1260,430,880,
  -1670,-300,560,-1260,-665,650,-930,-1100,660,-690,-1500,605,-890,-1520,445,
  590,-1220,710,880,-970,675,1360,-700,620,1790,-390,520
 ];
 r.boxes=[-1360,-410,530,225,155,1210,-430,540,245,136,1720,0,505,200,140];
 r.terrainWave=[59,.91];r.organic=19;r.k=78;r.tint=[93,61,59];
 // Quiet west rim pocket: a sheltered route overview, not another damage
 // zone. Its first segment opens to the exterior instead of a dead end.
 var arch={p:[[12460,13610],[12910,13525],[13370,13530],[13675,13595],[14060,13745]],r:210};
 carvePath(r,arch.p,arch.r);carveChamber(r,13370,13530,285);
 if(typeof addCavernRearPaths==='function')addCavernRearPaths(r,[arch,{p:[[13370,13530]],r:285}]);
 r.surfaceCache=null;r.rearUnderlay=null;rkBake(r);
 // Replace the old continuous tube roof with broad offset steppes so the
 // upper rim is actually visible from the approach. Its carved flow still
 // passes through the very same local tube, with no extra hazard strips.
 var tube=RK_list.find(q=>q.name==='熔岩管外壳');
 if(tube){
  tube.blobs=[-2540,385,520,-1020,460,510,930,420,580,2370,370,550];
  tube.boxes=[-2140,294,1090,389,150,0,245,1150,450,167,2090,230,1100,406,186];
  tube.terrainWave=[65,2];tube.organic=11;tube.tint=[79,52,53];
  carvePath(tube,arch.p,arch.r);carveChamber(tube,13370,13530,285);
  tube.surfaceCache=null;tube.rearUnderlay=null;rkBake(tube);
 }
};
function calderaHalo(size,colors){
 var c=newCanvas(size,size),p=size/2,g=c.getContext('2d'),gr=g.createRadialGradient(p,p,0,p,p,p);
 for(var i=0;i<colors.length;i++)gr.addColorStop(colors[i][0],colors[i][1]);
 g.fillStyle=gr;g.fillRect(0,0,size,size);return c;
}
var bakeBeforeCaldera=bakeBackgrounds;
bakeBackgrounds=async function(){
 await bakeBeforeCaldera();await bootYield();
 CALDERA.glow=calderaHalo(256,[[0,'rgba(255,199,102,.95)'],[.12,'rgba(255,113,49,.81)'],[.44,'rgba(199,51,32,.39)'],[.74,'rgba(141,27,31,.14)'],[1,'rgba(117,27,31,0)']]);
 CALDERA.soot=calderaHalo(128,[[0,'rgba(17,15,26,.82)'],[.4,'rgba(25,20,25,.54)'],[1,'rgba(24,15,25,0)']]);
};
function calderaVisible(){
 return CALDERA.glow&&Math.abs(cam.x-VOLCANO.x)<W/(2*cam.z)+4050&&Math.abs(cam.y-13900)<H/(2*cam.z)+2780;
}
function drawCalderaMass(p,profile,top,bottom){
 p.beginPath();p.moveTo(profile[0][0],profile[0][1]);
 for(var j=1;j<profile.length;j++)p.lineTo(profile[j][0],profile[j][1]);
 p.lineTo(profile[profile.length-1][0],bottom);p.lineTo(profile[0][0],bottom);p.closePath();
 var shade=p.createLinearGradient(0,top,0,bottom);
 shade.addColorStop(0,'#432b32');shade.addColorStop(.27,'#291d29');shade.addColorStop(.67,'rgba(22,24,37,.78)');shade.addColorStop(1,'rgba(18,20,33,0)');p.fillStyle=shade;p.fill();
}
function drawCalderaFlow(p,points,intensity,t){
 p.save();p.lineJoin='round';p.lineCap='round';
 var thick=12+8*Math.sin(t*.7)*intensity;
 p.beginPath();p.moveTo(points[0][0],points[0][1]);
 for(var j=1;j<points.length;j++)p.lineTo(points[j][0],points[j][1]);
 p.strokeStyle='rgba(61,24,26,.9)';p.lineWidth=thick+27;p.stroke();
 p.strokeStyle='rgba(176,53,28,'+(.51+intensity*.25)+')';p.lineWidth=thick+6;p.stroke();
 p.strokeStyle='rgba(255,132,59,'+(.64+intensity*.23)+')';p.lineWidth=5.2;p.stroke();
 p.strokeStyle='rgba(255,216,142,'+(.35+intensity*.5)+')';p.lineWidth=2.1;
 p.setLineDash([29,51,8,43]);p.lineDashOffset=-t*50;p.stroke();p.restore();
}
function drawCalderaRelief(time){
 if(!calderaVisible())return;
 var phase=volcanoPhase(),r=VOLCANO,x=r.x,y=r.y,p=ctx,
     strength=phase.active?.93:phase.warning?.48+.32*(phase.phase/r.warning):.24,
     timePhase=survivalTime;
 p.save();
 // Two offset basalt amphitheatres frame the approach. Position locally
 // drifts with parallax without shifting with the frame or camera zoom.
 var offset=clamp((cam.x-x)*.065,-140,140);
 p.save();p.translate(offset,0);
 drawCalderaMass(p,[[11020,15100],[11700,14060],[12220,13980],[12670,13250],[13130,13000],[13620,12510],[13970,12780],[14330,13240],[14900,13500],[15350,13300],[15740,12890],[16120,13080],[16410,13600],[16930,13710],[17650,14500],[18780,15450]],12500,16200);
 drawCalderaFlow(p,CALDERA.west,strength,timePhase);
 drawCalderaFlow(p,CALDERA.east,strength,timePhase+.6);
 p.restore();
 p.globalCompositeOperation='screen';
 p.globalAlpha=.24+strength*.48;
 p.drawImage(CALDERA.glow,x-1900,y-630,3800,2600);
 p.globalAlpha=.52+strength*.34;
 p.drawImage(CALDERA.glow,x-540,y-110,1080,610);
 // Through-lane stays readable in blue. Only the lower vent pocket pulses
 // along the existing y+990..1280 tube scald strip during pressure buildup.
 if(phase.warning||phase.active){
  for(var j=0;j<6;j++){
   var px=x-1550+j*590,py=y+1100+34*Math.sin(j*1.8+timePhase*2);
   p.globalAlpha=strength*(.38+.16*Math.sin(j*1.9+timePhase*2));
   p.drawImage(CALDERA.glow,px-630,py-95,1260,190);
  }
 }
 p.globalCompositeOperation='source-over';
 var count=qLevel===0?9:qLevel===1?17:25;
 for(var i=0;i<count;i++){
  var seed=decorNoise(i,41),u=(timePhase*(phase.active?.51:.22)+i*.127+seed*.381)%1,
      vx=(decorNoise(i,1)-.5)*(phase.active?190:130),
      sy=y+328-u*1478,sx=x+Math.sin(u*7.6+i)*25+vx*(.6+u*.55),scale=30+u*125+seed*35;
  // Soot softens into the water near the chimney; the glowing jet inside
  // follows the same phase and footprint as the actual damage check.
  p.globalAlpha=(.21+strength*.44)*(1-u)*Math.min(1,u*8);
  p.drawImage(CALDERA.soot,sx-scale,sy-scale,scale*2,scale*2);
  if(phase.active||phase.warning){
   p.globalCompositeOperation='screen';p.globalAlpha=(1-u)*strength*.56;
   p.drawImage(CALDERA.glow,sx-scale*.58,sy-scale*.9,scale*1.16,scale*1.8);
   p.globalCompositeOperation='source-over';
  }
 }
 p.restore();
}
// Feed the same localized emitters into the depth mask as into the scene.
// Deep pressure darkness remains outside the caldera: do not lift global fog.
function visitCalderaLight(light){
 if(!calderaVisible())return;
 var p=volcanoPhase(),x=VOLCANO.x,y=VOLCANO.y,
     pressure=p.active?1:p.warning?.48+.36*p.phase/VOLCANO.warning:.22;
 light(x-660,y+105,1240,.48+pressure*.30);
 light(x+700,y+350,1170,.48+pressure*.27);
 light(x,y+300,820,.67+pressure*.27);
 light(x,y-460,860,.24+pressure*.57);
 light(x-1280,y+510,740,.61);
 light(x+1060,y+420,850,.49+pressure*.14);
 if(p.active||p.warning){
  light(x-900,y+1100,690,.59*pressure);
  light(x+900,y+1120,690,.58*pressure);
 }
}
function drawCalderaPhaseGauge(p,strength,phase){
 // A no-text sequence of three physical-looking reflector beads on each
 // chimney lip: amber gathers upward, then the whole warning burns bright.
 for(var i=0;i<6;i++){
  var x=VOLCANO.x+(i%2?1:-1)*(181+i*3),y=VOLCANO.y-907+Math.floor(i/2)*204,
      lit=phase.active||phase.warning&&i/6<phase.phase/VOLCANO.warning;
  p.save();p.translate(x,y);p.rotate((i%2?1:-1)*.4);
  p.fillStyle='#20161c';p.beginPath();p.moveTo(-15,-29);p.lineTo(11,-18);p.lineTo(14,17);p.lineTo(-9,28);p.closePath();p.fill();
  p.strokeStyle=lit?'#ffbf72':'#7d4d46';p.lineWidth=3.8;p.stroke();
  if(lit){p.globalCompositeOperation='screen';p.globalAlpha=strength*.69;p.drawImage(CALDERA.glow,-48,-48,96,96);}
  p.restore();
 }
}
var reliefBeforeCaldera=drawOceanRelief;
drawOceanRelief=function(t){reliefBeforeCaldera(t);drawCalderaRelief(t);};
var expeditionBeforeCaldera=drawExpeditionWorld;
drawExpeditionWorld=function(t){
 expeditionBeforeCaldera(t);if(!calderaVisible())return;
 var phase=volcanoPhase(),strength=phase.active?.93:phase.warning?.54:.20;
 drawCalderaPhaseGauge(ctx,strength,phase,survivalTime);
};
