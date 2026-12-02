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
// Rendering only. PORTAL_FRAGMENT_AUDIT still consumes the original map.
var EXTRA_SHAFT_REARS={
 // These late-assembled formations each contain a measured stretch of
 // the same mapped tunnel with an original solid roof and a real cut.
 '暮光断崖':['水母大门','火山斜谷'],
 '冰下神庙前庭遗址':['火山斜谷','火山侧洞'],
 '珊瑚穿礁岛':['珊瑚穿礁'],
 '深层火山':['熔岩顺流管'],
 '熔岩管外壳':['火山烟囱','熔岩顺流管']
};
var SHAFT_REARS=[];
// Neighbouring hosts and segments share a tile raster. We blend by depth
// inside each solid instead of drawing one independently faded rectangle
// over another; that turns an internal overlap into one continuous wall.
function shaftRearGrid(){
 var stride=480,halo=12,tiles=new Map();
 for(var host of RK_list)for(var name of new Set((SHAFT_REAR_ROUTES[host.name]||[]).concat(EXTRA_SHAFT_REARS[host.name]||[]))){
  var route=WORLD_ROUTES.find(q=>q.name===name);if(!route)continue;
  var raw=Object.assign({},host,{caves:[],rectCuts:[]});
  for(var j=1;j<route.points.length;j++){
   var a=route.points[j-1],b=route.points[j],dx=b[0]-a[0],dy=b[1]-a[1],length2=dx*dx+dy*dy;
   if(!length2)continue;
   var pad=route.r+58,left=Math.max(host.wx0,Math.min(a[0],b[0])-pad),right=Math.min(host.wx1,Math.max(a[0],b[0])+pad),
       top=Math.max(host.wy0,Math.min(a[1],b[1])-pad),bottom=Math.min(host.wy1,Math.max(a[1],b[1])+pad);
   if(left>=right||top>=bottom)continue;
   var seg={x:a[0],y:a[1],dx,dy,inv:1/length2,pad,left,right,top,bottom};
   for(var gy=Math.floor((top-halo)/stride);gy<=Math.floor((bottom+halo)/stride);gy++)for(var gx=Math.floor((left-halo)/stride);gx<=Math.floor((right+halo)/stride);gx++){
    var key=gy*1024+gx,tile=tiles.get(key);
    if(!tile){tile={x:gx*stride,y:gy*stride,side:stride,hosts:new Map()};tiles.set(key,tile);}
    var entry=tile.hosts.get(host);
    if(!entry){entry={host,raw,cuts:null,segments:[]};tile.hosts.set(host,entry);}
    entry.segments.push(seg);
   }
  }
 }
 return tiles;
}
async function bakeShaftRearTile(tile,step){
 var side=tile.side,res=side/step,pad=2,halo=pad*step,imSide=res+pad*2,left=tile.x,top=tile.y,right=left+side,bottom=top+side,
     im=new ImageData(imSide,imSide),hosts=[...tile.hosts.values()],
     tint=[0,0,0],grain=[0,0,0],tone=[0,0,0],minX=imSide,minY=imSide,maxX=-1,maxY=-1,deadline=performance.now()+9;
 for(var e of hosts)e.cuts=typeof portalLocalRock==='function'?portalLocalRock(e.host,left-halo,top-halo,right+halo,bottom+halo):e.host;
 var rowDepth=new Float32Array(hosts.length),rowCross=new Float32Array(hosts.length);
 for(var y=0;y<imSide;y++){
  if(performance.now()>=deadline){await bootYield();deadline=performance.now()+9;}
  var wy=top+(y+.5-pad)*step;
  for(var x=0;x<imSide;x++){
   var wx=left+(x+.5-pad)*step,alpha=0,deepest=0,nextDeepest=0;
   for(var h=0;h<hosts.length;h++){
    rowDepth[h]=0;
    var e=hosts[h],r=e.host,depth=0;
    for(var s of e.segments){
     if(wx<s.left||wx>s.right||wy<s.top||wy>s.bottom)continue;
     var rx=wx-s.x,ry=wy-s.y,u=clamp((rx*s.dx+ry*s.dy)*s.inv,0,1);
     depth=Math.max(depth,s.pad-Math.hypot(rx-u*s.dx,ry-u*s.dy));
    }
    if(depth<=0)continue;
    var inward=-rkField(e.raw,wx-r.ax,wy-r.ay);
    if(inward<=4)continue; // Never shade water outside the original rock union.
    var carved=rkField(e.cuts,wx-r.ax,wy-r.ay);
    if(carved<=-31)continue;
    rowDepth[h]=inward;
    rowCross[h]=oceanEase(0,46,depth)*oceanEase(-31,1,carved);
    var support=inward*rowCross[h];
    if(support>deepest){nextDeepest=deepest;deepest=support;}else nextDeepest=Math.max(nextDeepest,support);
   }
   var weight=0,red=0,green=0,blue=0,lip=lerp(82,29,oceanEase(7,42,nextDeepest));
   for(var h=0;h<hosts.length;h++){
    var inward=rowDepth[h];
    if(!inward)continue;
    var r=hosts[h].host,
        a=rowCross[h]*oceanEase(4,lip,inward);
    if(a<=.001)continue;
    alpha=Math.max(alpha,a);
    var w=a*oceanEase(0,285,inward)*.91+a*.09,
        rgba=geologyTint(r,wx,wy,tint),dip=wy*.018+wx*.0018+Math.sin(wx*.0033)*1.65,
        fold=Math.sin(dip)*.027+Math.sin(dip*2.52+Math.sin(wx*.021))*.017,
        light=(r.ice?.39:.405)+fold;
    cavernMaterialColor(r,null,wx,wy,step,rgba[0]*light+2,rgba[1]*light+7,rgba[2]*light+13,tone,grain);
    red+=tone[0]*w;green+=tone[1]*w;blue+=tone[2]*w;weight+=w;
   }
   if(!weight)continue;
   var i=4*(y*imSide+x);im.data[i]=red/weight;im.data[i+1]=green/weight;im.data[i+2]=blue/weight;
   var opacity=Math.round(255*alpha);
   if(!opacity)continue;
   im.data[i+3]=opacity;
   minX=Math.min(minX,x);minY=Math.min(minY,y);maxX=Math.max(maxX,x);maxY=Math.max(maxY,y);
  }
 }
 if(maxX<0)return;
 // Trim never-sampled transparent regions while retaining a filtering
 // margin and the original grid origin. Sparse arches cost less RAM.
 minX=Math.max(0,minX-2);minY=Math.max(0,minY-2);
 maxX=Math.min(imSide-1,maxX+2);maxY=Math.min(imSide-1,maxY+2);
 var c=newCanvas(maxX-minX+1,maxY-minY+1),drawX=left+(minX-pad)*step,drawY=top+(minY-pad)*step;
 c.getContext('2d').putImageData(im,-minX,-minY,minX,minY,c.width,c.height);
 SHAFT_REARS.push({left,top,right,bottom,c,drawX,drawY,step});
}
var bakeBeforeShaftRears=bakeBackgrounds;
bakeBackgrounds=async function(){await bakeBeforeShaftRears();SHAFT_REARS.length=0;
 // The old mine has explicitly authored lower drift masks, independent of
 // mapped through-passages. Keep them in the unchanged rear draw order.
 for(var host of RK_list)if(host.mineDriftRearPaths)
  await bakeNaturalCavernRear(Object.assign({},host,{cavernRearPaths:host.mineDriftRearPaths}));
 var mobile=typeof matchMedia==='function'&&matchMedia('(pointer: coarse)').matches,step=mobile?5:4;
 for(var tile of shaftRearGrid().values())await bakeShaftRearTile(tile,step);
};
function drawShaftRears(l,t,right,bottom){
 var m=ctx.getTransform(),snap=!m.b&&!m.c&&m.a>0&&m.d>0;
 for(var p of SHAFT_REARS)if(p.left<right&&p.right>l&&p.top<bottom&&p.bottom>t){
  var lx=p.left,ty=p.top,rx=p.right,by=p.bottom;
  if(snap){
   // Adjacent fractional source-over clips would turn 50%+50% into 75%
   // opacity along the tile line. Use one shared device-pixel edge,
   // sampling the overlapping halo for the subpixel part of each tile.
   lx=(Math.round(lx*m.a+m.e)-m.e)/m.a;rx=(Math.round(rx*m.a+m.e)-m.e)/m.a;
   ty=(Math.round(ty*m.d+m.f)-m.f)/m.d;by=(Math.round(by*m.d+m.f)-m.f)/m.d;
  }
  ctx.save();ctx.beginPath();ctx.rect(lx,ty,rx-lx,by-ty);ctx.clip();
  ctx.drawImage(p.c,p.drawX,p.drawY,p.c.width*p.step,p.c.height*p.step);ctx.restore();
 }
}
function drawLivingSky(time,left,right,top){
 ctx.save();ctx.clip();var sky=ctx.createLinearGradient(0,Math.min(top,-1700),0,0);sky.addColorStop(0,'#477fae');sky.addColorStop(.55,'#86c4df');sky.addColorStop(.86,'#c9e6e9');sky.addColorStop(1,'#e4eee4');ctx.fillStyle=sky;ctx.fillRect(left,top,right-left,-top+30);
 var sx=cam.x+(3200-cam.x)*.12,sy=-650;var glow=ctx.createRadialGradient(sx,sy,20,sx,sy,400);glow.addColorStop(0,'#fff6d5a0');glow.addColorStop(1,'#fff3d000');ctx.fillStyle=glow;ctx.fillRect(sx-400,sy-400,800,800);ctx.fillStyle='#fff6df';ctx.beginPath();ctx.arc(sx,sy,42,0,Math.PI*2);ctx.fill();
 for(var i=Math.floor((left-cam.x*.92)/800)-1;i<(right-cam.x*.92)/800+1;i++){var cx=i*800+cam.x*.92+Math.sin(i*2.1)*180+time*2,cy=-220-((i*173%460)+460)%460;ctx.fillStyle='#f5f4e3b5';ctx.beginPath();ctx.ellipse(cx,cy,155,24,0,0,Math.PI*2);ctx.ellipse(cx-67,cy-13,66,35,0,0,Math.PI*2);ctx.ellipse(cx+28,cy-22,77,43,0,0,Math.PI*2);ctx.fill();}
 for(var i=0;i<3;i++){var ix=cam.x+(2500+i*9000-cam.x)*.07;if(ix<left-550||ix>right+550)continue;ctx.fillStyle=['#6d9ca9','#568696','#3c7084'][i];ctx.beginPath();ctx.moveTo(ix-400,4);ctx.bezierCurveTo(ix-330,-4,ix-280,-80,ix-190,-65);ctx.bezierCurveTo(ix-110,-52,ix-50,-165,ix+55,-125);ctx.bezierCurveTo(ix+170,-90,ix+220,-10,ix+420,4);ctx.closePath();ctx.fill();}
 ctx.strokeStyle='#4e7587';ctx.lineWidth=2;for(var i=0;i<9;i++){var x=left+((i*379+time*14)%(right-left)),y=-110-((i*83)%420),wing=7+Math.sin(time*2+i)*3;ctx.beginPath();ctx.moveTo(x-12,y-wing);ctx.quadraticCurveTo(x-5,y-wing-3,x,y);ctx.quadraticCurveTo(x+5,y-wing-3,x+12,y-wing);ctx.stroke();}ctx.restore();
}

oceanZoomCap=function(){var ice=oceanEase(18400,20200,player.x)*(1-oceanEase(6200,7200,player.y)),upper=lerp(1.2,.95,oceanEase(2700,3900,player.y));return lerp(lerp(upper,.95,ice),.72,oceanEase(6200,7800,player.y));};
