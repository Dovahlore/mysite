/* Physical ice chambers, viewport-streamed cavern back walls and rooted ceiling life. */
var AIR_WALL_ART=null,AIR_WALL_RECT=null,ICE_CAVERN=null,ICE_AIR={x:23900,y:170,r:270,rx:560,ry:1000,waterline:155},CEILING_DECORS=[];
var CAVERN={cache:new Map(),pending:null,sequence:0,bytes:0,maxBytes:(window.innerWidth<700?32:48)*1024*1024,fallback:null,worker:null,disabled:false,meta:new Map(),nextScan:0};
var terrainBeforeCaverns=RK_init;RK_init=function(){var oldDen=DEN_DEFS.findIndex(d=>d.id==='ice-secret');if(oldDen>=0)DEN_DEFS.splice(oldDen,1);terrainBeforeCaverns();var cap=RK_list.find(r=>r.name==='冰冠主冰盖');if(cap){carvePath(cap,[[23580,145],[23700,115],[23800,165],[23920,110],[24020,140],[24140,105],[24280,180]],75);carvePath(cap,[[23600,260],[23780,280],[23960,250],[24100,300],[24250,250]],100);[[23680,135,23680,260],[23920,110,23920,250],[24130,120,24130,290]].forEach(p=>carvePath(cap,[[p[0],p[1]],[p[2],p[3]]],90));carvePath(cap,[[23900,1260],[23960,760],[23830,480],[23940,310]],135);cap.airPocket=ICE_AIR;rkBake(cap);}
 ICE_CAVERN={name:'冰海淹没冰洞',ax:25500,ay:2600,blobs:[-450,-1000,520,350,-820,590],boxes:[0,0,1390,840,240],caves:[],k:90,z:3,tint:[133,184,205],ice:true,hang:false};carvePath(ICE_CAVERN,[[23800,2600],[24450,2670],[24800,2500],[25200,2680],[25850,2640],[26350,2780],[27000,2600]],210);carvePath(ICE_CAVERN,[[24600,2600],[24800,2100],[25350,1940],[26000,2090],[26550,2250]],175);carvePath(ICE_CAVERN,[[24900,2500],[25100,2230],[25500,2340],[25850,2110]],200);carvePath(ICE_CAVERN,[[24800,2700],[25000,3100],[25500,3220],[26100,3020],[26400,2780]],180);carvePath(ICE_CAVERN,[[25500,3200],[25600,3700]],190);carvePath(ICE_CAVERN,[[23600,1800],[24200,1830],[24500,1800],[24800,2100]],210);carvePath(ICE_CAVERN,[[26100,3020],[26280,3070],[26320,3270],[26540,3250]],95);carvePath(ICE_CAVERN,[[26460,3260],[26600,3210],[26710,3270]],125);rkBake(ICE_CAVERN);RK_list.push(ICE_CAVERN);DEN_DEFS.push({id:'ice-secret',name:'冰下隐湾',x:26570,y:3250,entry:[26100,3020],r:145,min:34,size:28,iceDen:true,rock:ICE_CAVERN});var lower=RK_list.find(r=>r.name==='冰下多层洞窟');if(lower){carvePath(lower,[[26100,3020],[26280,3070],[26320,3270],[26540,3250]],95);carvePath(lower,[[26460,3260],[26600,3210],[26710,3270]],125);carvePath(lower,[[25500,3200],[25600,3750],[25600,4250],[25000,4800]],210);rkBake(lower);}
};
function isInsideIceCave(x,y){for(var i=0;i<RK_list.length;i++){var r=RK_list[i];if(!r.ice||r.iceberg||r.name==='冰冠主冰盖'||x<r.wx0-30||x>r.wx1+30||y<r.wy0-30||y>r.wy1+30)continue;var base=Object.assign({},r,{caves:[]});if(rkField(base,x-r.ax,y-r.ay)<40)return true;}return false;}
function cavernRockData(r,x,y,w,h){return {ax:r.ax,ay:r.ay,blobs:r.blobs,boxes:r.boxes,organic:r.organic,terrainWave:r.terrainWave,caves:r.caves,rectCuts:r.rectCuts,temple:r.temple,mine:r.mine,k:r.k,z:r.z,tint:r.tint,ice:!!r.ice,airPocket:r.airPocket,ox:x,oy:y,w:w,h:h};}
function finishCaveBacking(m){var job=CAVERN.pending;if(!job||m.id!==job.id){if(m.bitmap&&m.bitmap.close)m.bitmap.close();return;}CAVERN.pending=null;CAVERN.nextScan=0;if(m.error)return;var c=m.bitmap,bytes=c.width*c.height*4,old=CAVERN.cache.get(job.key),oldBytes=old?old.width*old.height*4:0,v=streamView(),meta=CAVERN.meta.get(job.key);if(!meta){if(c.close)c.close();return;}var p=streamRectPriority(meta.x,meta.y,meta.w,meta.h,v),entries=[];CAVERN.cache.forEach((tex,key)=>{if(key===job.key)return;var e=CAVERN.meta.get(key),priority=e?streamRectPriority(e.x,e.y,e.w,e.h,v):{tier:9,d:1e12};if(priority.tier>p.tier||(priority.tier===p.tier&&priority.d>p.d+1))entries.push({key:key,tex:tex,p:priority});});entries.sort((a,b)=>b.p.tier-a.p.tier||b.p.d-a.p.d);var reclaimable=entries.reduce((n,e)=>n+e.tex.width*e.tex.height*4,0);if(CAVERN.bytes-oldBytes+bytes-reclaimable>CAVERN.maxBytes){if(c.close)c.close();meta.retry=performance.now()+700;return;}while(CAVERN.bytes-oldBytes+bytes>CAVERN.maxBytes&&entries.length){var e=entries.shift();evictCaveBacking(e.key);}if(old&&old.close)old.close();CAVERN.cache.set(job.key,c);CAVERN.bytes+=bytes-oldBytes;meta.scale=job.scale;meta.touch=performance.now();}
function evictCaveBacking(key){var c=CAVERN.cache.get(key);if(!c)return;CAVERN.bytes-=c.width*c.height*4;if(c.close)c.close();CAVERN.cache.delete(key);var meta=CAVERN.meta.get(key);if(meta)meta.scale=0;}
function requestCaveBacking(key,r,scale){if(CAVERN.pending)return;scale=scale||streamScale(0,streamView().z,true);var id=-1000-++CAVERN.sequence;CAVERN.pending={id:id,key:key,start:performance.now(),scale:scale};if(!CAVERN.meta.has(key))CAVERN.meta.set(key,{x:r.ax+r.ox,y:r.ay+r.oy,w:r.w,h:r.h,scale:0,touch:performance.now()});if(!CAVERN.worker&&!CAVERN.disabled&&typeof Worker!=='undefined'&&typeof OffscreenCanvas!=='undefined'){try{CAVERN.worker=new Worker(streamWorkerURL);CAVERN.worker.onmessage=e=>finishCaveBacking(e.data);CAVERN.worker.onerror=e=>{e.preventDefault();CAVERN.worker.terminate();CAVERN.worker=null;CAVERN.disabled=true;CAVERN.pending=null;};}catch(e){CAVERN.disabled=true;}}if(CAVERN.worker){CAVERN.worker.postMessage({type:'cavernRear',id:id,rock:r,scale:scale});}else{var c=newCanvas(r.w*scale,r.h*scale),g=c.getContext('2d');CAVERN.fallback={r:r,c:c,g:g,im:g.createImageData(c.width,c.height),row:0,id:id};}}
function prefetchCavernBackings(){var now=performance.now();if(CAVERN.pending&&now-CAVERN.pending.start>8000){if(CAVERN.worker)CAVERN.worker.terminate();CAVERN.worker=null;CAVERN.disabled=true;CAVERN.pending=null;CAVERN.fallback=null;}if(now<CAVERN.nextScan)return;CAVERN.nextScan=now+100;var v=streamView(),best=null,priority=Infinity,size=512;CAVERN.cache.forEach((c,key)=>{var e=CAVERN.meta.get(key);if(!e)return;if(e.x<v.r&&e.x+e.w>v.l&&e.y<v.b&&e.y+e.h>v.t)e.touch=now;else{var far=e.x>v.r+STREAM_CHUNK||e.x+e.w<v.l-STREAM_CHUNK||e.y>v.b+STREAM_CHUNK||e.y+e.h<v.t-STREAM_CHUNK;if(now-e.touch>(far?3000:16000))evictCaveBacking(key);}});
 if(CAVERN.pending)return;RK_list.forEach((r,ri)=>{if(r.ship||r.seamJoin||r.ice||!(r.caves.length||(r.rectCuts||[]).length)||r.wx1<v.l||r.wx0>v.r||r.wy1<v.t||r.wy0>v.b)return;for(var y=Math.max(0,Math.floor((v.t-r.wy0)/size));y<Math.ceil(r.h/size)&&r.wy0+y*size<v.b;y++)for(var x=Math.max(0,Math.floor((v.l-r.wx0)/size));x<Math.ceil(r.w/size)&&r.wx0+x*size<v.r;x++){var key=ri+':'+x+':'+y,wx=r.wx0+x*size,wy=r.wy0+y*size,w=Math.min(size,r.w-x*size),h=Math.min(size,r.h-y*size),p=streamRectPriority(wx,wy,w,h,v),score=p.tier*1e10+p.d+(CAVERN.cache.has(key)?4e9:0),scale=streamScale(p.tier,v.z,true),meta=CAVERN.meta.get(key);if(!meta){meta={x:wx,y:wy,w:w,h:h,scale:0,touch:now};CAVERN.meta.set(key,meta);}if((!CAVERN.cache.has(key)||(p.tier<=1&&meta.scale<scale*.85))&&(!meta.retry||now>meta.retry)&&score<priority){best={key:key,rock:r,x:x,y:y,w:w,h:h,scale:!CAVERN.cache.has(key)&&p.tier<=1?Math.min(.45,scale):scale};priority=score;}}});if(best)requestCaveBacking(best.key,cavernRockData(best.rock,best.rock.ox+best.x*size,best.rock.oy+best.y*size,best.w,best.h),best.scale);}
function stepCavernFallback(){var j=CAVERN.fallback;if(!j)return;var deadline=performance.now()+2;do{var end=Math.min(j.row+2,j.im.height);fillCavernRearRows(j.r,j.im,j.row,end);j.row=end;}while(j.row<j.im.height&&performance.now()<deadline);if(j.row===j.im.height){j.g.putImageData(j.im,0,0);CAVERN.fallback=null;finishCaveBacking({id:j.id,bitmap:j.c});}}
function cavernSolidUnderlay(r){if(!r.rearUnderlay){var path=new Path2D(),shrink=0;for(var i=0;i<r.blobs.length;i+=3){var rad=Math.max(1,r.blobs[i+2]-shrink);path.moveTo(r.blobs[i]+rad,r.blobs[i+1]);path.arc(r.blobs[i],r.blobs[i+1],rad,0,Math.PI*2);}for(var i=0;i<(r.boxes||[]).length;i+=5){var box=r.boxes,hw=Math.max(1,box[i+2]-shrink),hh=Math.max(1,box[i+3]-shrink);path.roundRect(box[i]-hw,box[i+1]-hh,hw*2,hh*2,Math.min(box[i+4],hw,hh));}path=exactShelfRear(r,path);r.rearUnderlay=path;}ctx.save();ctx.translate(r.ax,r.ay);var tint=r.tint||[76,98,114];ctx.fillStyle=r.ice?'#568fa9':'rgb('+Math.round(tint[0]*.38)+','+Math.round(tint[1]*.38)+','+Math.round(tint[2]*.38+5)+')';if(!r.ice&&!r.mine&&!r.temple&&!r.glow){var a=geologyTint(r,r.ax,r.wy0),b=geologyTint(r,r.ax,r.wy1),grad=ctx.createLinearGradient(0,r.wy0-r.ay,0,r.wy1-r.ay);function color(v){return 'rgb('+Math.round(v[0]*.38)+','+Math.round(v[1]*.38)+','+Math.round(v[2]*.38+5)+')';}grad.addColorStop(0,color(a));grad.addColorStop(1,color(b));ctx.fillStyle=grad;}ctx.fill(r.rearUnderlay);ctx.restore();}
function decorateCavernRear(r,l,t,right,bottom){if(r.ice){drawIceRearDetail(r,l,t,right,bottom);return;}ctx.save();ctx.translate(r.ax,r.ay);ctx.clip(r.rearUnderlay);ctx.translate(-r.ax,-r.ay);ctx.lineWidth=1.5;ctx.strokeStyle=r.ice?'rgba(182,223,235,.13)':'rgba(149,168,174,.09)';for(var y=Math.floor(t/170)*170;y<bottom+170;y+=170){ctx.beginPath();for(var x=l;x<=right+40;x+=70){var yy=y+Math.sin(x*.009+y)*15+Math.sin(x*.027)*4;if(x===l)ctx.moveTo(x,yy);else ctx.lineTo(x,yy);}ctx.stroke();}ctx.strokeStyle=r.ice?'rgba(212,239,244,.16)':'rgba(5,16,25,.17)';for(var x=Math.floor(l/310)*310;x<right+310;x+=310){ctx.beginPath();for(var y=t;y<bottom+50;y+=60){var xx=x+Math.sin(y*.012+x)*26+Math.sin(y*.041)*7;if(y===t)ctx.moveTo(xx,y);else ctx.lineTo(xx,y);}ctx.stroke();}ctx.restore();}
// World-space scenic lighting. Sample the existing cave shape once per terrain rebuild.
var CAVE_LIGHT_ANCHORS={
 '西部大陆岬角':[[1910,2400]]
};
var CAVE_LIGHT_CACHE=new WeakMap(),CAVE_BEAM_TEXTURE=null;
function caveBeamTexture(){
 if(CAVE_BEAM_TEXTURE)return CAVE_BEAM_TEXTURE;
 var c=newCanvas(256,256),g=c.getContext('2d'),im=g.createImageData(256,256);
 for(var y=0;y<256;y++){
  var v=y/255,center=90+38*v,half=17+95*v,attenuation=.43*Math.pow(1-v,.65)+.045;
  for(var x=0;x<256;x++){
   var d=Math.abs((x-center)/half),a=clamp((1-d)/.72,0,1),i=(y*256+x)*4;
   im.data[i]=170;im.data[i+1]=229;im.data[i+2]=236;
   im.data[i+3]=Math.round(255*attenuation*a*a*(3-2*a));
  }
 }
 g.putImageData(im,0,0);
 CAVE_BEAM_TEXTURE=c;
 return c;
}
function caveLightBoundary(r,x,y,dir){
 var open=y;
 for(var span=12;span<=780;span+=12){
  var probe=y+span*dir;
  if(rkField(r,x-r.ax,probe-r.ay)<=0){
   for(var i=0;i<6;i++){
    var mid=(open+probe)*.5;
    if(rkField(r,x-r.ax,mid-r.ay)>0)open=mid;else probe=mid;
   }
   return open;
  }
  open=probe;
 }
 return null;
}
function caveLightsFor(r){
 if(CAVE_LIGHT_CACHE.has(r))return CAVE_LIGHT_CACHE.get(r);
 var lights=[];
 for(var p of CAVE_LIGHT_ANCHORS[r.name]||[]){
  var x=p[0],y=p[1],topX=x-38;
  if(rkField(r,x-r.ax,y-r.ay)<30||rkField(r,topX-r.ax,y-r.ay)<30)continue;
  var top=caveLightBoundary(r,topX,y,-1),floor=caveLightBoundary(r,x,y,1);
  var left=caveLightBoundary(r,x-62,y,1),right=caveLightBoundary(r,x+62,y,1);
  if(top===null||floor===null||left===null||right===null||floor-top<180||
     Math.abs(left-floor)>65||Math.abs(right-floor)>65)continue;
  lights.push({x:x,topX:topX,top:top,floor:floor,slope:(right-left)/124});
 }
 CAVE_LIGHT_CACHE.set(r,lights);
 return lights;
}
function drawCaveLights(r,l,t,right,bottom){
 if(!Object.prototype.hasOwnProperty.call(CAVE_LIGHT_ANCHORS,r.name))return;
 for(var s of caveLightsFor(r)){
  if(s.x+140<l||s.x-160>right||s.top>bottom||s.floor+30<t)continue;
  var height=s.floor-s.top,bed=s.floor-13;
  ctx.save();
  ctx.drawImage(caveBeamTexture(),s.x-128,s.top-10,256,height+24);
  ctx.translate(s.x,bed);
  ctx.rotate(Math.atan(s.slope));
  ctx.scale(1,.19);
  var sand=ctx.createRadialGradient(0,0,0,0,0,108);
  sand.addColorStop(0,'rgba(213,206,158,.65)');
  sand.addColorStop(.45,'rgba(176,174,135,.40)');
  sand.addColorStop(1,'rgba(159,176,144,0)');
  ctx.fillStyle=sand;
  ctx.fillRect(-108,-108,216,216);
  var u=(player.y-s.top)/height;
  if((gameState==='playing'||gameState==='paused')&&player.alive&&u>0&&u<1){
   var beamX=s.topX+(s.x-s.topX)*u;
   var halfW=15+79*u,edge=1-Math.abs(player.x-beamX)/halfW;
   if(edge>0){
    var offset=(player.x-beamX)/halfW*70;
    var size=clamp(player.size*.86+12,18,40);
    ctx.translate(offset,-19);
    if(Math.cos(player.angle)<0)ctx.scale(-1,1);
    ctx.globalAlpha=.68*Math.min(1,edge*3)*(.45+.55*u);
    ctx.fillStyle='#0c222d';
    ctx.beginPath();
    ctx.moveTo(-size*.45,0);
    ctx.lineTo(-size*.95,-size*.49);
    ctx.lineTo(-size*.88,size*.43);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(0,0,size*.59,size*.36,0,0,Math.PI*2);
    ctx.fill();
   }
  }
  ctx.restore();
 }
}
function drawCavernRearWalls(){if(CAVERN.pending&&!CAVERN.fallback&&!CAVERN.worker)CAVERN.pending=null;stepCavernFallback();var l=cam.x-W/(2*cam.z)-100,rgt=cam.x+W/(2*cam.z)+100,t=cam.y-H/(2*cam.z)-100,b=cam.y+H/(2*cam.z)+100;ctx.save();ctx.globalAlpha=1;
 RK_list.forEach(function(r,ri){if(r.ship||r.seamJoin||!(r.caves.length||(r.rectCuts||[]).length)||r.wx1<l||r.wx0>rgt||r.wy1<t||r.wy0>b)return;ctx.save();if(window.clipLayerPassageRear)clipLayerPassageRear(r);cavernSolidUnderlay(r);var size=512;for(var y=Math.max(0,Math.floor((t-r.wy0)/size));y<Math.ceil(r.h/size)&&r.wy0+y*size<b;y++)for(var x=Math.max(0,Math.floor((l-r.wx0)/size));x<Math.ceil(r.w/size)&&r.wx0+x*size<rgt;x++){var key=ri+':'+x+':'+y,wx=r.wx0+x*size,wy=r.wy0+y*size,w=Math.min(size,r.w-x*size),h=Math.min(size,r.h-y*size),c=CAVERN.cache.get(key);if(c&&!r.ice){ctx.drawImage(c,wx,wy,w,h);}}decorateCavernRear(r,l,t,rgt,b);drawCaveLights(r,l,t,rgt,b);ctx.restore();});if(AIR_WALL_ART&&Math.abs(ICE_AIR.x-cam.x)<W/(2*cam.z)+600&&Math.abs(ICE_AIR.y-cam.y)<H/(2*cam.z)+600)ctx.drawImage(AIR_WALL_ART,AIR_WALL_RECT.x,AIR_WALL_RECT.y,AIR_WALL_RECT.w,AIR_WALL_RECT.h);ctx.restore();prefetchCavernBackings();}
var reliefBeforeCaverns=drawOceanRelief;drawOceanRelief=function(time){reliefBeforeCaverns(time);drawCavernRearWalls();};
function paintCeilingCluster(g,kind){if(kind==='rock'||kind==='ice'){g.fillStyle=kind==='ice'?'#a4d0df':'#546875';g.strokeStyle=kind==='ice'?'#d8edf1':'#879b9f';g.lineWidth=1;for(var i=0;i<5;i++){var x=17+i*21,len=35+(i*31)%85;g.beginPath();g.moveTo(x-13,1);g.lineTo(x+14,2);g.lineTo(x+8,len*.6);g.lineTo(x-2,len);g.lineTo(x-10,len*.45);g.closePath();g.fill();g.stroke();g.strokeStyle=kind==='ice'?'#e2f4f5aa':'#b2c0b744';g.beginPath();g.moveTo(x-2,3);g.lineTo(x-2,len-5);g.stroke();}}else{g.save();g.translate(0,160);g.scale(1,-1);if(kind==='warm')paintBranchCoral(g,19,true,false);else if(kind==='cold')paintColdCoral(g,23);else if(kind==='sponge')paintGlassSponge(g,25);else paintAnemone(g,8);g.restore();}}
var bakeBeforeCaverns=bakeBackgrounds;bakeBackgrounds=async function(){await bakeBeforeCaverns();await bootYield();CAVERN.cache.forEach(c=>{if(c.close)c.close();});CAVERN.cache.clear();CAVERN.bytes=0;CAVERN.pending=null;CAVERN.meta.clear();CAVERN.nextScan=0;CEILING_DECORS=[];var assets={};[['rock','顶壁倒挂岩簇','shelf'],['warm','浅海垂枝珊瑚','shallow'],['cold','冷水垂生珊瑚','deep'],['sponge','悬挂玻璃海绵','deep'],['anemone','顶壁海葵','shelf'],['ice','冰洞冰锥','ice']].forEach(function(d){var c=decorCanvas(72,108,g=>paintCeilingCluster(g,d[0]));assets[d[0]]=c;DECOR_CATALOGUE.push({name:d[1],kind:'倒挂装饰',zone:d[2],region:'岩体下表面',canvas:c,width:72,height:108,note:'根部固定在实际顶壁轮廓 · 向下延伸'});});
 RK_list.forEach(function(r,ri){if(r.ship||r.seamJoin||r.iceberg||r.w<800)return;for(var x=r.wx0+140,col=0;x<r.wx1-120;x+=560,col++){var previous=rkField(r,x-r.ax,r.wy0-r.ay),last=-1000;for(var y=Math.max(80,r.wy0+90);y<Math.min(CONF.WORLD_H-100,r.wy1);y+=90){var d=rkField(r,x-r.ax,y-r.ay);if(previous<0&&d>=0&&y-last>250){var lo=y-90,hi=y;for(var k=0;k<9;k++){var mid=(lo+hi)/2;if(rkField(r,x-r.ax,mid-r.ay)<0)lo=mid;else hi=mid;}if(!rkInside(x,hi+28,10)){var kind=(r.ice||isInsideIceCave(x,hi))?'ice':y<3900?['warm','rock','anemone'][(col+ri)%3]:['cold','sponge','rock','anemone'][(col+ri)%4];CEILING_DECORS.push({surfaceRef:r,x:x,y:hi-3,sprite:assets[kind],w:55+(col%3)*17,h:75+(col%4)*25});last=y;}}previous=d;}}});
 var cap=RK_list.find(r=>r.name==='冰冠主冰盖'),airCrop=Object.assign({},cap,{ox:ICE_AIR.x-cap.ax-520,oy:-160,w:1040,h:920});AIR_WALL_ART=cavernRearPixels(airCrop,832,736);AIR_WALL_RECT={x:cap.ax+airCrop.ox,y:cap.ay+airCrop.oy,w:airCrop.w,h:airCrop.h};
 [['淹没冰洞后壁与通道',ICE_CAVERN],['冰盖空气夹层',Object.assign({},RK_list.find(r=>r.name==='冰冠主冰盖'),{ox:ICE_AIR.x-23900-460,oy:-90,w:920,h:760})]].forEach(function(d){var r=d[1],c=caveSectionArt(r,555,Math.round(555*r.h/r.w));DECOR_CATALOGUE.push({name:d[0],kind:'洞穴剖面',zone:'ice',region:'冰冠海域',canvas:c,width:r.w,height:r.h,note:d[0].includes('空气')?'冰盖内有独立空气层与水面 · 下方水下通道进入':'真实冰体洞腔 · 左右入口与向下支路 · 后壁不透明'});});
};
var worldBeforeCeilings=drawExpeditionWorld;drawExpeditionWorld=function(time){worldBeforeCeilings(time);ctx.save();ctx.globalAlpha=1;for(var i=0;i<CEILING_DECORS.length;i++){var p=CEILING_DECORS[i];if(Math.abs(p.x-cam.x)>W/(2*cam.z)+100||p.y>cam.y+H/(2*cam.z)+50||p.y+p.h<cam.y-H/(2*cam.z)-50)continue;ctx.save();ctx.translate(p.x,p.y);ctx.rotate(p.surfaceAngle||0);ctx.drawImage(p.sprite,-p.w/2,0,p.w,p.h);ctx.restore();}ctx.restore();};

window.addEventListener('pagehide',function(){if(CAVERN.worker)CAVERN.worker.terminate();});

// Back-wall lips follow the same warped outer field as the visible shelf.
function drawIceRearDetail(r,l,t,right,bottom){ctx.save();ctx.translate(r.ax,r.ay);ctx.clip(r.rearUnderlay);ctx.translate(-r.ax,-r.ay);for(var row=Math.floor(t/340);row<=bottom/340;row++)for(var col=Math.floor(l/440);col<=right/440;col++){var x=col*440,y=row*340,seed=Math.abs(col*13+row*31),shift=Math.sin(seed)*90;ctx.fillStyle=seed%2?'#add9e424':'#204e731c';ctx.beginPath();ctx.moveTo(x-100,y+shift);ctx.lineTo(x+260,y-160);ctx.lineTo(x+430,y+90);ctx.lineTo(x+60,y+250);ctx.closePath();ctx.fill();ctx.strokeStyle='#c2e8ef80';ctx.lineWidth=2.4;ctx.beginPath();ctx.moveTo(x-80,y-130);ctx.lineTo(x+90,y-40+shift);ctx.lineTo(x+160,y+70);ctx.lineTo(x+330,y+160);ctx.stroke();ctx.strokeStyle='#d9f0ef44';ctx.lineWidth=1.1;ctx.beginPath();ctx.moveTo(x+160,y+70);ctx.lineTo(x+120,y+170);ctx.lineTo(x+180,y+230);ctx.moveTo(x+90,y-40+shift);ctx.lineTo(x+260,y-100);ctx.stroke();}ctx.restore();}
function exactShelfRear(r,fallback){var base=Object.assign({},r,{caves:[],rectCuts:[]}),top=[],bottom=[];
 for(var x=r.ox;x<=r.ox+r.w;x+=40){var hits=[];for(var y=r.oy;y<=r.oy+r.h;y+=60)if(rkField(base,x,y)<0)hits.push(y);if(!hits.length)continue;
 var lo=hits[0]-60,hi=hits[0];for(var j=0;j<9;j++){var m=(lo+hi)/2;if(rkField(base,x,m)<0)hi=m;else lo=m;}top.push([x,(lo+hi)/2]);lo=hits[hits.length-1];hi=lo+60;for(var j=0;j<9;j++){var m=(lo+hi)/2;if(rkField(base,x,m)<0)lo=m;else hi=m;}bottom.push([x,(lo+hi)/2]);
 }if(!top.length)return fallback;var path=new Path2D();top.forEach((v,i)=>i?path.lineTo(v[0],v[1]):path.moveTo(v[0],v[1]));bottom.reverse().forEach(v=>path.lineTo(v[0],v[1]));path.closePath();return path;}
