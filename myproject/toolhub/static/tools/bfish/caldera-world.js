/* Collapsed basalt caldera, fossilized flow ledges and active vent lighting.
   The wide caldera and side lookout are scenery/terrain. The central jet
   and the tube use the existing volcano phase and damage envelopes. */
var CALDERA={
 rock:null,lookout:[13430,13240],
 galleries:[
  {name:'西侧入山拱洞',p:[[11900,12740],[12450,12780],[12900,12930],[13190,13210],[13430,13240],[13775,13435],[14120,13472],[14700,13465]],r:180},
  {name:'东侧坍塌破口',p:[[18160,13320],[17600,13240],[17050,13180],[16680,12950],[16140,12880],[15680,13055],[15170,13105],[14700,13025]],r:204}
 ],
 bands:[],glow:null,soot:null
};
var terrainBeforeCaldera=RK_init;
RK_init=function(){
 terrainBeforeCaldera();
 var r=RK_list.find(q=>q.name==='深层火山');if(!r)return;
 CALDERA.rock=r;
 // Real volcanic shield: shallow cooling shelves buttress a broken cone.
 // Centers are relative to the shifted magma chimney, not the camera.
 r.blobs=[
  -2440,1790,1130,-1810,1450,1200,-740,1670,1500,650,1740,1550,1930,1500,1240,2530,1680,1080,
  -1980,620,710,-1545,340,780,-1170,-85,725,-875,-720,645,-675,-1320,565,-625,-1620,445,
  625,-1270,480,910,-940,560,1160,-550,635,1620,-65,670,2050,460,735
 ];
 r.boxes=[-1420,1190,1210,515,280,1490,1230,1350,515,330];r.terrainWave=[53,1.05];r.organic=22;r.k=99;r.tint=[89,64,65];
 var basin=[{p:[[14700,11500],[14700,12200]],r:610},
            {p:[[14700,12110],[14700,12610]],r:486},
            {p:[[14700,12590],[14700,13040]],r:298},
            {p:[[14700,12970],[14700,14900]],r:248}];
 var chamber={p:[CALDERA.lookout],r:304};
 // Leave original current + chimney lines, but reopen their clearance in
 // the reprofiled shield and any older surrounding basalt and seam patches.
 var lava=WORLD_ROUTES.find(q=>q.name==='熔岩顺流管'),shaft=WORLD_ROUTES.find(q=>q.name==='火山烟囱');
 var routes=basin.concat(CALDERA.galleries,[chamber,{p:lava.points,r:248},{p:shaft.points,r:204}]);
 rockBounds(r);
 var tube=RK_list.find(q=>q.name==='熔岩管外壳');
 if(tube){
  // Terraced lower flows support the cone without an artificial thin roof
  // suspended over the horizontal current lane.
  tube.blobs=[-2480,540,630,-1120,590,680,970,560,710,2350,540,660];
  tube.boxes=[-1880,450,1280,455,195,1000,480,1560,430,218];
  tube.terrainWave=[54,2.14];tube.tint=[78,58,63];rockBounds(tube);
 }
 for(var outcrop of RK_list){
  if(outcrop.ship||outcrop.name==='第三层：深渊顶板'||outcrop.wx1<11700||outcrop.wx0>18390||outcrop.wy1<11900||outcrop.wy0>15200)continue;
  if(outcrop!==r&&outcrop!==tube&&!outcrop.seamJoin&&!outcrop.name.includes('火山深部玄武基座'))continue;
  for(var q of routes){
   if(q.p.length===1){var pp=q.p[0];if(outcrop===r||outcrop===tube)carvePath(outcrop,[pp,pp],q.r);continue;}
   carvePath(outcrop,q.p,q.r);
  }
  outcrop.surfaceCache=null;outcrop.rearUnderlay=null;rkBake(outcrop);
 }
 // A chamber's visible rear is real adjacent geology, never a silhouette
 // drawn across open ocean. Leave the exterior of the crater unpainted.
 if(typeof addCavernRearPaths==='function'){
  addCavernRearPaths(r,basin.slice(2).concat(CALDERA.galleries,[chamber]));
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
 CALDERA.bands.length=0;
 var rock=CALDERA.rock;
 if(rock)for(var xx=12440;xx<=17460;xx+=210){
  if(Math.abs(xx-VOLCANO.x)<440)continue;
  var get=(x)=>surfaceBands(rock,x).find(y=>y>11800&&y<15200);
  var yy=get(xx),x1=xx+60+Math.sin(xx)*19,y1=get(x1);
  if(!Number.isFinite(yy)||!Number.isFinite(y1)||Math.abs(yy-y1)>68)continue;
  if(rkField(rock,(xx+x1)*.5-rock.ax,(yy+y1)*.5+19-rock.ay)<0)CALDERA.bands.push([xx,yy+19,x1,y1+19]);
 }

};
function calderaVisible(){
 return CALDERA.glow&&Math.abs(cam.x-VOLCANO.x)<W/(2*cam.z)+4050&&Math.abs(cam.y-13900)<H/(2*cam.z)+2780;
}
function drawCalderaRelief(time){
 if(!calderaVisible())return;
 var phase=volcanoPhase(),r=VOLCANO,x=r.x,y=r.y,p=ctx,
     strength=phase.active?.93:phase.warning?.48+.32*(phase.phase/r.warning):.24,
     timePhase=survivalTime;
 p.save();
 p.globalCompositeOperation='screen';
 p.globalAlpha=.12+strength*.29;
 p.drawImage(CALDERA.glow,x-1300,y-620,2600,2060);
 p.globalAlpha=.37+strength*.35;
 p.drawImage(CALDERA.glow,x-405,y-100,810,630);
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
function drawCalderaRim(time,phase){
 // Short, discontinuous seams sunken into actual basalt surfaces. No line
 // is drawn across a free-water span or through the navigable throat.
 var p=ctx;p.save();p.lineCap='round';
 for(var band of CALDERA.bands){
  p.beginPath();p.moveTo(band[0],band[1]);p.lineTo(band[2],band[3]);
  p.lineWidth=8;p.strokeStyle='#442a30';p.stroke();
  p.lineWidth=phase.active?3.3:2.4;
  p.strokeStyle='rgba(232,121,71,'+((phase.active?.46:.24)+.16*Math.sin(time*.9+band[0]))+')';p.stroke();
 }
 p.restore();
}
var reliefBeforeCaldera=drawOceanRelief;
drawOceanRelief=function(t){reliefBeforeCaldera(t);drawCalderaRelief(t);};
var expeditionBeforeCaldera=drawExpeditionWorld;
drawExpeditionWorld=function(t){
 expeditionBeforeCaldera(t);if(!calderaVisible())return;
 drawCalderaRim(t,volcanoPhase());
};
