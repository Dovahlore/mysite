/* Grounded light cues in the dim seas. Geometry and damage are not changed. */
'use strict';
var FLUORITE_LIGHTS=[],FLUORITE_ART=null;
var HADAL_FLUORITE_OUTCROPS=[[4200,19000],[7800,22010],[21400,19850],[24100,22350]];
var initBeforeFluorite=RK_init;
RK_init=function(){
 initBeforeFluorite();
 HADAL_FLUORITE_OUTCROPS.forEach(function(p,i){
  // Small isolated host reefs outside the main leviathan patrol, not a
  // fake ocean floor at y>23800 and not an obstacle across a charted route.
  var reef={name:'深渊萤石礁 '+(i+1),ax:p[0],ay:p[1],blobs:[-125,65,125,0,28,175,104,75,120],
   boxes:[],caves:[],k:40,organic:13,z:2,hang:false};
  rkBake(reef);RK_list.push(reef);
 });
};
var FLUORITE_SCENES={
 deep:[[10600,10940],[12080,11270],[13800,11290],[15730,11360],[3800,13200],[6000,13600],[3120,15600],[4700,17250],[9600,16100],[8300,18250]],
 temple:[[24140,11380],[24690,11470],[22900,12870],[24430,12895],[26320,12800],[22730,14690],[23530,14695],[24500,14675],[26100,14695],[24440,16350],[25580,16350]]
};
// Interior authoring points, separate from the sparse open-water landmarks.
var FLUORITE_CAVE_ANCHORS=[
 ['沉城矩形迷宫',11700,4845],['沉城矩形迷宫',14350,5225],
 ['中层珊瑚巨洞',9650,5300],['中层珊瑚巨洞',12350,5500],
 ['海藻巨柱林',6500,6760],['第二层：蓝潮断层',5920,7610],
 ['第三层：深渊顶板',11520,10575],['第三层：深渊顶板',13020,11740],
 ['第三层冰光洞穴陆架',24800,9060],['冰冠贯层冰洞根部',25380,5460],
 ['西部沉没矿井陆架',2200,5160],['西部沉没矿井陆架',4600,6190],
 ['西侧远古洞穴大陆架',4500,13240],['西侧远古洞穴大陆架',4800,16220],
 ['冰下神秘神庙遗迹',24200,11230,'temple'],['冰下神秘神庙遗迹',23770,14560,'temple'],
 ['冰下神秘神庙遗迹',24880,16260,'temple']
];
function fluoriteCaveFooting(name,x,y){
 var host=RK_list.find(r=>r.name===name);if(!host)return null;
 var hull=Object.assign({},host,{caves:[],rectCuts:[]}),best=null;
 for(var oy of [0,-80,80,-165,165])for(var ox of [0,-80,80,-165,165]){
  var offset=Math.hypot(ox,oy);if(best&&offset>=best.score)continue;
  var sx=x+ox,sy=y+oy;
  if(rkField(hull,sx-host.ax,sy-host.ay)>-36||rkInside(sx,sy,16))continue;
  for(var d=42;d<=660;d+=14){
   if(!rkInside(sx,sy+d,0))continue;
   var lo=sy+d-14,hi=sy+d;
   for(var j=0;j<7;j++){var m=(lo+hi)*.5;if(rkInside(sx,m,0))hi=m;else lo=m;}
   if(rkInside(sx,hi-55,16)||rkField(hull,sx-host.ax,hi-60-host.ay)>-28)break;
   var score=d*.31+offset;
   if(!best||score<best.score)best={x:sx,y:hi,score};
   break;
  }
 }
 return best;
}
function bakeFluoriteSpill(l){
 var radius=l.kind==='temple'?850:l.cave?655:l.y>17500?845:710,n=72,size=144;
 var x=l.x,y=l.y-l.w*.33,c=newCanvas(size,size),g=c.getContext('2d'),
     im=g.createImageData(size,size),ray=new Float32Array(n+1);
 var nearby=RK_list.filter(r=>r.wx0<x+radius&&r.wx1>x-radius&&r.wy0<y+radius&&r.wy1>y-radius);
 function solid(wx,wy){
  for(var r of nearby)if(wx>=r.wx0&&wx<=r.wx1&&wy>=r.wy0&&wy<=r.wy1&&rkField(r,wx-r.ax,wy-r.ay)<0)return true;
  return false;
 }
 for(var j=0;j<n;j++){
  var a=j/n*Math.PI*2,dx=Math.cos(a),dy=Math.sin(a);
  var hit=radius;
  for(var d=10;d<radius;d+=12)if(solid(x+d*dx,y+d*dy)){hit=d;break;}
  ray[j]=hit;
 }
 ray[n]=ray[0];
 for(var iy=0;iy<size;iy++)for(var ix=0;ix<size;ix++){
  var dx=((ix+.5)/size-.5)*radius*2,dy=((iy+.5)/size-.5)*radius*2,d=Math.hypot(dx,dy);
  if(d>=radius)continue;
  var a=Math.atan2(dy,dx),u=(a<0?a+Math.PI*2:a)*n/(Math.PI*2),j=Math.floor(u),
      end=Math.abs(ray[j]-ray[j+1])>100?Math.min(ray[j],ray[j+1]):lerp(ray[j],ray[j+1],u-j),
      // Nearby rock faces receive colour; the beam ends inside their skin
      // instead of brightening the far side of the partition.
      fade=1-oceanEase(end-12,end+73,d),falloff=1-oceanEase(radius*.11,radius,d),
      amount=Math.pow(falloff,.88)*fade*(.94-.10*dy/radius),
      k=(iy*size+ix)*4,temple=l.kind==='temple';
  im.data[k]=temple?222:98;im.data[k+1]=temple?174:236;im.data[k+2]=temple?245:204;
  im.data[k+3]=Math.round(255*amount);
 }
 g.putImageData(im,0,0);
 return {x,y,r:radius,c};
}
function fluoriteLightingVisible(s){
 return Math.abs(s.x-cam.x)<W/(2*cam.z)+s.r&&Math.abs(s.y-cam.y)<H/(2*cam.z)+s.r;
}
// Draw the same world-traced falloff into the half-resolution darkness mask.
// This reveals existing detail under the colour spill rather than just
// rendering a bright sprite in front of an otherwise black room.
function drawFluoriteDepthLight(g){
 for(var l of FLUORITE_LIGHTS){
  var s=l.spill;if(!s||!fluoriteLightingVisible(s))continue;
  var x=((s.x-cam.x)*cam.z+W/2)*.5,y=((s.y-cam.y)*cam.z+H/2)*.5,r=s.r*cam.z*.5;
  g.globalAlpha=l.kind==='temple'?1:.98;g.drawImage(s.c,x-r,y-r,r*2,r*2);
 }
 g.globalAlpha=1;
}
function fluoriteFace(g,pts,color,edge){
 g.beginPath();for(var i=0;i<pts.length;i++){if(i)g.lineTo(pts[i][0],pts[i][1]);else g.moveTo(pts[i][0],pts[i][1]);}g.closePath();g.fillStyle=color;g.fill();
 if(edge){g.strokeStyle=edge;g.lineWidth=1;g.stroke();}
}
function paintFluoriteCube(g,x,y,w,h,cols){
 var z=w*.43,t=h*.33;
 fluoriteFace(g,[[x-w*.5,y-h],[x+w*.5,y-h],[x+w*.5,y],[x-w*.5,y]],cols[1],cols[3]);
 fluoriteFace(g,[[x+w*.5,y-h],[x+w*.5+z,y-h-t],[x+w*.5+z,y-t],[x+w*.5,y]],cols[2],cols[3]);
 fluoriteFace(g,[[x-w*.5,y-h],[x-w*.5+z,y-h-t],[x+w*.5+z,y-h-t],[x+w*.5,y-h]],cols[0],cols[3]);
 g.strokeStyle=cols[4];g.lineWidth=1.2;g.beginPath();g.moveTo(x-w*.37,y-h*.83);g.lineTo(x-w*.37,y-h*.24);g.lineTo(x-w*.14,y-h*.08);g.stroke();
}
function bakeFluoriteAppearance(kind){
 var temple=kind==='temple',sprite=newCanvas(180,132),g=sprite.getContext('2d');
 var cols=temple?['#e8d7e7','#8f77ab','#514974','#d6b3bde1','#e5d7e0bc']:['#bbffe4','#529d9f','#285369','#a1e9d9ed','#c6f7e5bc'];
 var base=temple?'#343845':'#263638';
 g.fillStyle=base;g.beginPath();g.ellipse(91,108,68,12,0,0,Math.PI*2);g.fill();
 if(temple){
  // Carved plinth and paired side stones make these a distinct navigation cue.
  fluoriteFace(g,[[44,105],[125,105],[138,97],[56,97]],'#776878','#ad88a2');
  fluoriteFace(g,[[44,105],[125,105],[125,113],[44,113]],'#51465f','#ad88a2');
  paintFluoriteCube(g,56,98,21,22,cols);paintFluoriteCube(g,114,98,21,22,cols);
  paintFluoriteCube(g,84,102,42,46,cols);
 }else{
  paintFluoriteCube(g,50,105,28,25,cols);paintFluoriteCube(g,104,99,22,25,cols);
  paintFluoriteCube(g,124,106,18,20,cols);paintFluoriteCube(g,80,108,37,46,cols);
 }
 var glow=newCanvas(192,192),gl=glow.getContext('2d'),h=gl.createRadialGradient(96,96,0,96,96,95);
 h.addColorStop(0,temple?'rgba(234,157,222,.44)':'rgba(90,243,217,.44)');
 h.addColorStop(.26,temple?'rgba(197,138,224,.22)':'rgba(61,212,195,.21)');
 h.addColorStop(.64,temple?'rgba(126,88,196,.075)':'rgba(28,136,143,.07)');h.addColorStop(1,'rgba(0,0,0,0)');
 gl.fillStyle=h;gl.fillRect(0,0,192,192);
 return {sprite,glow};
}
function fluoriteFooting(x,probe){
 for(var offset of [0,-65,65,-125,125,-190,190]){
  var sx=x+offset;
  if(sx<180||sx>CONF.WORLD_W-180||rkInside(sx,probe,16))continue;
  var support=foodSurfaceAt(sx,probe),sy=support.surface;
  if(!Number.isFinite(sy)||sy>CONF.WORLD_H-170||sy-probe>770||sy-probe<20||rkInside(sx,sy-58,18))continue;
  if(support.reef? !rkInside(sx,sy+32,2): Math.abs(floorAt(sx)-sy)>12)continue;
  return {x:sx,y:sy};
 }
 return null;
}
var bakeBeforeFluorite=bakeBackgrounds;
bakeBackgrounds=async function(){
 await bakeBeforeFluorite();await bootYield();
 FLUORITE_ART=FLUORITE_ART||{deep:bakeFluoriteAppearance('deep'),temple:bakeFluoriteAppearance('temple')};
 FLUORITE_LIGHTS=[];
 Object.keys(FLUORITE_SCENES).forEach(function(kind){
  var a=FLUORITE_ART[kind],anchors=FLUORITE_SCENES[kind];
  if(kind==='deep'){
   // Keep a few widely separated pools of light even on the deepest floor.
   anchors=anchors.concat(HADAL_FLUORITE_OUTCROPS.map(p=>[p[0],p[1]-315]));
  }
  anchors.forEach(function(p,i){
   var at=fluoriteFooting(p[0],p[1]);if(!at)return;
   if(FLUORITE_LIGHTS.some(l=>dist2(l.x,l.y,at.x,at.y)<285*285))return;
   FLUORITE_LIGHTS.push({x:at.x,y:at.y,kind,art:a,w:kind==='temple'?178:134+(i%3)*22,phase:i*2.4});
  });
 });
 for(var a of FLUORITE_CAVE_ANCHORS){
  await bootYield();
  var at=fluoriteCaveFooting(a[0],a[1],a[2]),kind=a[3]||'deep';
  if(!at)continue;
  // Prefer the verified interior footing to a nearby existing scatter dot.
  var near=FLUORITE_LIGHTS.findIndex(l=>dist2(l.x,l.y,at.x,at.y)<265*265);
  var source={x:at.x,y:at.y,kind,art:FLUORITE_ART[kind],w:kind==='temple'?164:110,cave:a[0],phase:at.x*.014};
  if(near<0)FLUORITE_LIGHTS.push(source);else if(!FLUORITE_LIGHTS[near].cave)FLUORITE_LIGHTS[near]=source;
 }
 for(var l of FLUORITE_LIGHTS){await bootYield();l.spill=bakeFluoriteSpill(l);}
};
var drawBeforeFluorite=drawExpeditionWorld;
drawExpeditionWorld=function(time){
 drawBeforeFluorite(time);
 var hw=W/(2*cam.z)+285,hh=H/(2*cam.z)+285;
 ctx.save();
 ctx.globalCompositeOperation='screen';
 for(var l of FLUORITE_LIGHTS){
  var s=l.spill;if(!s||!fluoriteLightingVisible(s))continue;
  ctx.globalAlpha=(l.kind==='temple'?.27:.20)+.017*Math.sin(time*.6+l.phase);
  ctx.drawImage(s.c,s.x-s.r,s.y-s.r,s.r*2,s.r*2);
 }
 ctx.globalCompositeOperation='source-over';
 for(var l of FLUORITE_LIGHTS){
  if(Math.abs(l.x-cam.x)>hw||Math.abs(l.y-cam.y)>hh)continue;
  var wide=l.kind==='temple'?460:410,h=l.w*.733;
  ctx.globalAlpha=.86+.10*Math.sin(time*.45+l.phase);
  ctx.drawImage(l.art.glow,l.x-wide*.5,l.y-wide*.59,wide,wide);
  ctx.globalAlpha=1;ctx.drawImage(l.art.sprite,l.x-l.w*.5,l.y-h*.85,l.w,h);
 }
 ctx.restore();
};
