/* World-anchored transitions and rear geology; nothing depends on the player's layer ID. */
function oceanEase(a,b,v){var t=clamp((v-a)/(b-a),0,1);return t*t*(3-2*t);}
// A through-shaft has a back, but an arbitrary recess beside it doesn't.
// Explicit passage/shelf pairs rather than "has caves", and a finite capsule
// around each authored segment rather than painting a whole rock's hull.
var SHAFT_REAR_ROUTES={
 '第一层：珊瑚大陆架':['珊瑚潜井','蓝潮中井','冰冠裂口'],
 '第二层：蓝潮断层':['西侧返程井','单向落潮','水母大门'],
 '第三层：深渊顶板':['深渊入口','火山烟囱'],
 '冰下神庙上层石基':['东侧回升井']
};
var SHAFT_REARS=[];
function bakeShaftRear(r,route,a,b){
 var pad=route.r+64,left=Math.max(r.wx0,Math.min(a[0],b[0])-pad),right=Math.min(r.wx1,Math.max(a[0],b[0])+pad),
     top=Math.max(r.wy0,Math.min(a[1],b[1])-pad),bottom=Math.min(r.wy1,Math.max(a[1],b[1])+pad);
 if(left>=right||top>=bottom)return;
 var dx=b[0]-a[0],dy=b[1]-a[1],length2=dx*dx+dy*dy;
 if(!length2)return;
 // The western return shaft continues between overlapping shelves. Its
 // short upper lip needs a tighter fade, while the exterior still stays
 // clear wherever the original shelf had no material.
 var entryFade=r.name==='第二层：蓝潮断层'&&route.name==='西侧返程井'?112:330;
 var w=right-left,h=bottom-top,c=newCanvas(Math.ceil(w/6),Math.ceil(h/6)),g=c.getContext('2d'),
     im=g.createImageData(c.width,c.height),base=Object.assign({},r,{caves:[],rectCuts:[]}),tint=[0,0,0],visible=false;
 for(var y=0;y<c.height;y++)for(var x=0;x<c.width;x++){
  var wx=left+(x+.5)*w/c.width,wy=top+(y+.5)*h/c.height,
      u=clamp(((wx-a[0])*dx+(wy-a[1])*dy)/length2,0,1),
      toAxis=Math.hypot(wx-a[0]-u*dx,wy-a[1]-u*dy),cross=oceanEase(0,118,pad-toAxis);
  if(!cross)continue;
  var inward=-rkField(base,wx-r.ax,wy-r.ay),mouth=oceanEase(4,entryFade,inward);
  if(!mouth)continue;
  var rgba=geologyTint(r,wx,wy,tint),phase=wy*.017+wx*.0028+Math.sin(wx*.005)*1.5,
      stratum=Math.sin(phase),splinter=Math.sin(phase*2.48+Math.sin(wx*.012)),
      ledge=Math.max(0,splinter-.48)*Math.max(0,Math.sin(wx*.009+wy*.002)),
      light=.348+.065*(1-mouth)+.034*stratum+.018*splinter+.090*ledge,i=4*(y*c.width+x);
  im.data[i]=rgba[0]*light;im.data[i+1]=rgba[1]*light+3;im.data[i+2]=rgba[2]*light+10;
  im.data[i+3]=Math.round(255*cross*mouth*.96);visible=true;
 }
 if(!visible)return;g.putImageData(im,0,0);SHAFT_REARS.push({left,top,right,bottom,c,route:route.name});
}
var bakeBeforeShaftRears=bakeBackgrounds;
bakeBackgrounds=async function(){await bakeBeforeShaftRears();SHAFT_REARS.length=0;
 // Bake the local drift mask independently from faraway chambers on the same
 // long shelf, so the low-resolution cache doesn't smear either set.
 for(var host of RK_list)if(host.mineDriftRearPaths)
  await bakeNaturalCavernRear(Object.assign({},host,{cavernRearPaths:host.mineDriftRearPaths}));
 for(var r of RK_list)for(var name of SHAFT_REAR_ROUTES[r.name]||[]){
  var route=WORLD_ROUTES.find(q=>q.name===name);if(!route)continue;
  for(var j=1;j<route.points.length;j++)bakeShaftRear(r,route,route.points[j-1],route.points[j]);
  await bootYield();
 }
};
function drawShaftRears(l,t,right,bottom){
 for(var p of SHAFT_REARS)if(p.left<right&&p.right>l&&p.top<bottom&&p.bottom>t)
  ctx.drawImage(p.c,p.left,p.top,p.right-p.left,p.bottom-p.top);
}
function drawLivingSky(time,left,right,top){
 ctx.save();ctx.clip();var sky=ctx.createLinearGradient(0,Math.min(top,-1700),0,0);sky.addColorStop(0,'#477fae');sky.addColorStop(.55,'#86c4df');sky.addColorStop(.86,'#c9e6e9');sky.addColorStop(1,'#e4eee4');ctx.fillStyle=sky;ctx.fillRect(left,top,right-left,-top+30);
 var sx=cam.x+(3200-cam.x)*.12,sy=-650;var glow=ctx.createRadialGradient(sx,sy,20,sx,sy,400);glow.addColorStop(0,'#fff6d5a0');glow.addColorStop(1,'#fff3d000');ctx.fillStyle=glow;ctx.fillRect(sx-400,sy-400,800,800);ctx.fillStyle='#fff6df';ctx.beginPath();ctx.arc(sx,sy,42,0,Math.PI*2);ctx.fill();
 for(var i=Math.floor((left-cam.x*.92)/800)-1;i<(right-cam.x*.92)/800+1;i++){var cx=i*800+cam.x*.92+Math.sin(i*2.1)*180+time*2,cy=-220-((i*173%460)+460)%460;ctx.fillStyle='#f5f4e3b5';ctx.beginPath();ctx.ellipse(cx,cy,155,24,0,0,Math.PI*2);ctx.ellipse(cx-67,cy-13,66,35,0,0,Math.PI*2);ctx.ellipse(cx+28,cy-22,77,43,0,0,Math.PI*2);ctx.fill();}
 for(var i=0;i<3;i++){var ix=cam.x+(2500+i*9000-cam.x)*.07;if(ix<left-550||ix>right+550)continue;ctx.fillStyle=['#6d9ca9','#568696','#3c7084'][i];ctx.beginPath();ctx.moveTo(ix-400,4);ctx.bezierCurveTo(ix-330,-4,ix-280,-80,ix-190,-65);ctx.bezierCurveTo(ix-110,-52,ix-50,-165,ix+55,-125);ctx.bezierCurveTo(ix+170,-90,ix+220,-10,ix+420,4);ctx.closePath();ctx.fill();}
 ctx.strokeStyle='#4e7587';ctx.lineWidth=2;for(var i=0;i<9;i++){var x=left+((i*379+time*14)%(right-left)),y=-110-((i*83)%420),wing=7+Math.sin(time*2+i)*3;ctx.beginPath();ctx.moveTo(x-12,y-wing);ctx.quadraticCurveTo(x-5,y-wing-3,x,y);ctx.quadraticCurveTo(x+5,y-wing-3,x+12,y-wing);ctx.stroke();}ctx.restore();
}

oceanZoomCap=function(){var ice=oceanEase(18400,20200,player.x)*(1-oceanEase(6200,7200,player.y)),upper=lerp(1.2,.95,oceanEase(2700,3900,player.y));return lerp(lerp(upper,.95,ice),.72,oceanEase(6200,7800,player.y));};
