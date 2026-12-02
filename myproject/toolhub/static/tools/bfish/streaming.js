/* V4.2 viewport streaming: collision data is permanent; visual assets are disposable. */
'use strict';
var STREAM_CHUNK=2048;
var STREAM={worker:null,busy:null,disabled:false,job:0,resident:0,maxBytes:(navigator.deviceMemory&&navigator.deviceMemory<=2?32:window.innerWidth<700?64:96)*1024*1024,loaded:0,evicted:0,failed:0,fallback:null,frame:0,nextScan:0,scanCount:0,lastScan:null,entries:null};
var streamWorkerURL=new URL('streaming-worker.js?v=6.53',document.currentScript.src).href;
var originalRockBake=rkBake;
function rockBounds(r){
 var x0=Infinity,y0=Infinity,x1=-Infinity,y1=-Infinity;
 for(var i=0;i<r.blobs.length;i+=3){var x=r.blobs[i],y=r.blobs[i+1],radius=r.blobs[i+2];x0=Math.min(x0,x-radius);y0=Math.min(y0,y-radius);x1=Math.max(x1,x+radius);y1=Math.max(y1,y+radius);}
 var boxes=r.boxes||[];
 for(var j=0;j<boxes.length;j+=5){x0=Math.min(x0,boxes[j]-boxes[j+2]);y0=Math.min(y0,boxes[j+1]-boxes[j+3]);x1=Math.max(x1,boxes[j]+boxes[j+2]);y1=Math.max(y1,boxes[j+1]+boxes[j+3]);}
 var pad=(r.organic||0)*2+Math.max(26,r.k*.5+10)+(r.terrainWave?r.terrainWave[0]*1.3:0);
 r.ox=x0-pad;r.oy=y0-pad;r.w=Math.ceil(x1-x0+pad*2);r.h=Math.ceil(y1-y0+pad*2);
 r.wx0=r.ax+r.ox;r.wy0=r.ay+r.oy;r.wx1=r.wx0+r.w;r.wy1=r.wy0+r.h;
}
function rockPixels(r,width,height){
 var c=newCanvas(width,height),g=c.getContext('2d'),im=g.createImageData(c.width,c.height);
 fillRockRows(r,im,0,im.height);g.putImageData(im,0,0);return c;
}
function fillRockRows(r,im,from,to){
 var tint=r.tint||RK_TINT[r.z],tintBuffer=[0,0,0],hard=r.ice||r.mine,
     texel=Math.max(r.w/im.width,r.h/im.height),edgeAA=texel*(hard?.78:1);
 for(var y=from;y<to;y++)for(var x=0;x<im.width;x++){
  var px=r.ox+(x+.5)*r.w/im.width,py=r.oy+(y+.5)*r.h/im.height,d=rkField(r,px,py),i=(y*im.width+x)*4;
  if(d>texel)continue;
  var wx=px+r.ax,wy=py+r.ay,lightD=terrainLightDistance(r,px,py,d),
      tint=geologyTint(r,wx,wy,tintBuffer,texel),shade=geologyFaceLight(r,wx,wy,lightD);
  var rim=1+(hard?.16:.20)*Math.exp(Math.min(lightD,0)/(hard?9:14));

  im.data[i]=tint[0]*shade*rim;im.data[i+1]=tint[1]*shade*rim;im.data[i+2]=tint[2]*shade*rim;
  im.data[i+3]=clamp(.5-d/edgeAA,0,1)*255;
 }
}
rkBake=function(r){
 rockBounds(r);
 r.preview=newCanvas(2,2);
 r.spr=r.preview;r.streamBytes=0;r.streamTouch=0;r.streamPending=false;
};
function makeSeabedPreview(x,w){
 var c=newCanvas(96,Math.ceil(96*FSTRIP_H/w)),g=c.getContext('2d');
 g.scale(c.width/w,c.height/FSTRIP_H);g.beginPath();
 for(var dx=0;dx<=w;dx+=w/95){var y=floorAt(x+dx)-FSTRIP_Y0;if(dx===0)g.moveTo(dx,y);else g.lineTo(dx,y);}
 g.lineTo(w,FSTRIP_H);g.lineTo(0,FSTRIP_H);g.closePath();
 var color=['#d8c48a','#e0b4a0','#22334a','#b8a87e'][zoneAt(x+w/2,floorAt(x+w/2)-30)];
 var gr=g.createLinearGradient(0,0,0,FSTRIP_H);gr.addColorStop(0,color);gr.addColorStop(1,'#08121e');g.fillStyle=gr;g.fill();return c;
}
var terrainTiles=[];
// Only the uncut outer shell can prove a tile empty from one center
// sample. Warps invalidate the usual 1-Lipschitz SDF bound; account for
// their maximum point-to-point displacement. The cave field is never used
// to discard visible walls or thin roof lips.
function safeRockTileOutside(r,hull,t){
 var cover=Math.hypot(t.w,t.h)/2,warp=(r.organic||0)*2*Math.SQRT2+
     (r.terrainWave?Math.abs(r.terrainWave[0])*2.6:0);
 if(rkField(hull,t.ox+t.w*.5,t.oy+t.h*.5)>cover+warp+22)return true;
 // Large chambers still shouldn't occupy the cache. A single convex cut
 // whose eroded SDF contains all four corners proves the whole tile water.
 var corners=[[t.ox,t.oy],[t.ox+t.w,t.oy],[t.ox,t.oy+t.h],[t.ox+t.w,t.oy+t.h]],
     rect=r.rectCuts||[],cv=r.caves,rectSafety=(r.organic||0)*Math.SQRT2+22,
     tubeSafety=rectSafety+(r.ship?0:33);
 for(var i=0;i<rect.length;i+=5){
  if(Math.min(rect[i+2],rect[i+3])<Math.min(t.w,t.h)*.5+rectSafety)continue;
  if(corners.every(p=>{
   var qx=Math.abs(p[0]-rect[i])-rect[i+2]+rect[i+4],
       qy=Math.abs(p[1]-rect[i+1])-rect[i+3]+rect[i+4];
   return Math.hypot(Math.max(qx,0),Math.max(qy,0))+Math.min(Math.max(qx,qy),0)-rect[i+4]<-rectSafety;
  }))return true;
 }
 for(var i=0;i<cv.length;i+=5){
  var rr=cv[i+4]-tubeSafety,dx=cv[i+2]-cv[i],dy=cv[i+3]-cv[i+1],len2=dx*dx+dy*dy;
  if(rr<Math.min(t.w,t.h)*.5||len2<1)continue;
  if(corners.every(p=>{
   var a=p[0]-cv[i],b=p[1]-cv[i+1],u=clamp((a*dx+b*dy)/(len2+.001),0,1);
   return (a-u*dx)*(a-u*dx)+(b-u*dy)*(b-u*dy)<rr*rr;
  }))return true;
 }
 return false;
}
function rockOverviewScale(r){
 var span=Math.max(r.w,r.h),short=Math.min(r.w,r.h);
 // Retain roughly the same overview pixel budget for ordinary shapes but
 // spend it on both axes of thin shelves. A 29k-wide shelf at a fixed 768px
 // blurred every exposed lip across ~38 world units, even beside fine tiles.
 var edge=r.mine||r.name==='冰冠主冰盖'?1152:768,
     elongated=short>0?Math.min(1536,Math.sqrt(span/short*126000)):edge;
 return Math.min(.35,Math.max(edge,elongated)/span);
}
function buildTerrainTiles(){
 terrainTiles=[];STREAM.entries=null;
 RK_list.forEach(function(r){
  if(r.w*r.h<1100000){r.textureScale=window.innerWidth<700?1:1.35;terrainTiles.push(r);return;}
  r.tiles=[];var hull=Object.assign({},r,{caves:[],rectCuts:[]});
  for(var y=0;y<r.h;y+=768)for(var x=0;x<r.w;x+=768){
   var t={ax:r.ax,ay:r.ay,blobs:r.blobs,boxes:r.boxes,tint:r.tint,organic:r.organic,fusionNeighbors:r.fusionNeighbors,ship:!!r.ship,ice:!!r.ice,terrainWave:r.terrainWave,caves:r.caves,rectCuts:r.rectCuts,temple:r.temple,mine:r.mine,k:r.k,glow:r.glow,z:r.z,ox:r.ox+x,oy:r.oy+y,w:Math.min(768,r.w-x),h:Math.min(768,r.h-y),wx0:r.wx0+x,wy0:r.wy0+y,tile:true,textureScale:window.innerWidth<700?1:1.35,streamBytes:0,streamPending:false,streamTouch:0,preview:null,spr:null};
   t.wx1=t.wx0+t.w;t.wy1=t.wy0+t.h;t.parentRock=r;
   if(safeRockTileOutside(r,hull,t))continue;
   terrainTiles.push(t);r.tiles.push(t);
  }
 });
}
function streamEntryList(){if(!STREAM.entries)STREAM.entries=terrainTiles.concat(FSTRIP);return STREAM.entries;}
function streamView(){var desired=player.size?cameraTargetZoom(player.size,0):cam.z,z=Math.max(.15,Math.min(cam.z,desired)),hw=W/(2*z),hh=H/(2*z),speed=Math.hypot(player.vx||0,player.vy||0),pad=Math.min(3500,Math.max(1050,Math.hypot(hw,hh)*.7)+speed*.5),dx=clamp((player.vx||0)*1.4,-1800,1800),dy=clamp((player.vy||0)*1.4,-1800,1800),size=STREAM_CHUNK;return {z:z,hw:hw,hh:hh,pad:pad,l:Math.floor((cam.x-hw-pad+Math.min(0,dx))/size)*size,r:Math.ceil((cam.x+hw+pad+Math.max(0,dx))/size)*size,t:Math.floor((cam.y-hh-pad+Math.min(0,dy))/size)*size,b:Math.ceil((cam.y+hh+pad+Math.max(0,dy))/size)*size,cx:cam.x,cy:cam.y,dx:dx,dy:dy};}
function streamRectPriority(x,y,w,h,v){var ax=Math.max(0,Math.abs(x+w/2-v.cx)-w/2),ay=Math.max(0,Math.abs(y+h/2-v.cy)-h/2),visible=x<cam.x+W/(2*cam.z)&&x+w>cam.x-W/(2*cam.z)&&y<cam.y+H/(2*cam.z)&&y+h>cam.y-H/(2*cam.z),soon=x<v.cx+v.hw&&x+w>v.cx-v.hw&&y<v.cy+v.hh&&y+h>v.cy-v.hh,near=x<v.cx+v.hw+v.pad*.45+v.dx&&x+w>v.cx-v.hw-v.pad*.45+v.dx&&y<v.cy+v.hh+v.pad*.45+v.dy&&y+h>v.cy-v.hh-v.pad*.45+v.dy;return {tier:visible?0:soon?1:near?2:3,d:ax*ax+ay*ay};}
function streamScale(tier,z,rear){var max=rear?1:window.innerWidth<700?1:1.35;if(tier<=1)return rear?Math.min(max,Math.max(.5,Math.ceil(z*1.1/.1)*.1)):Math.min(max,Math.max(.65,Math.ceil(z*Math.min(2,Math.max(1.25,DPR))/.15)*.15));return tier===2?.45:.25;}

function textureOf(e){return e.blobs?e.spr:e.c;}
function setTexture(e,t){if(e.blobs)e.spr=t;else e.c=t;}
function evictStreamEntry(e){
 if(!e.streamBytes)return;var t=textureOf(e);if(t&&typeof t.close==='function')t.close();
 STREAM.resident-=e.streamBytes;e.streamBytes=0;e.loadedScale=0;setTexture(e,e.preview);STREAM.evicted++;
}
// Sample the complete preview under the tile clip and retain it along a
// streamed tile's edges. Both paths use the same world-to-preview transform.
var rockTileFeatherMasks=[],rockTileScratch=null;
function terrainTileMask(hard,detail){
 var kind=detail?2:hard?1:0;if(rockTileFeatherMasks[kind])return rockTileFeatherMasks[kind];
 // Keep the broad transition for coarse prefetch; do not soften a resolved silhouette.
 var side=detail?256:128,fade=detail?1.35:hard?4:6,hold=detail?0:.012,
     c=newCanvas(side,side),g=c.getContext('2d');
 for(var axis=0;axis<2;axis++){
  var gr=g.createLinearGradient(0,0,axis?0:side,axis?side:0);
  gr.addColorStop(0,'#0000');if(hold)gr.addColorStop(hold,'#0000');
  gr.addColorStop(fade/side,'#000');gr.addColorStop(1-fade/side,'#000');
  if(hold)gr.addColorStop(1-hold,'#0000');gr.addColorStop(1,'#0000');
  g.globalCompositeOperation=axis?'destination-in':'source-over';
  g.fillStyle=gr;g.fillRect(0,0,side,side);
 }
 rockTileFeatherMasks[kind]=c;return c;
}
function featherStreamedRock(e,texture){
 var rock=e.parentRock;
 if(!rock||!rock.preview||rock.preview.width<=2)return texture;
 var w=texture.width,h=texture.height,detail=Math.min(w/e.w,h/e.h)>=.65,
     out=newCanvas(w,h),g=out.getContext('2d'),mask=terrainTileMask(rock.ice||rock.mine,detail);
 // Clip is the output bounds, not a cropped source region that clamps interpolation.
 g.drawImage(rock.preview,(rock.ox-e.ox)*w/e.w,(rock.oy-e.oy)*h/e.h,rock.w*w/e.w,rock.h*h/e.h);
 g.globalCompositeOperation='destination-out';g.drawImage(mask,0,0,w,h);
 if(!rockTileScratch)rockTileScratch=newCanvas(w,h);
 if(rockTileScratch.width!==w)rockTileScratch.width=w;
 if(rockTileScratch.height!==h)rockTileScratch.height=h;
 var layer=rockTileScratch.getContext('2d');layer.globalCompositeOperation='copy';layer.drawImage(texture,0,0);
 layer.globalCompositeOperation='destination-in';layer.drawImage(mask,0,0,w,h);
 // Sum weighted, premultiplied color/alpha (not two source-over layers).
 g.globalCompositeOperation='lighter';g.drawImage(rockTileScratch,0,0);
 if(texture.close)texture.close();
 return out;
}
function finishStream(e,texture){
 e.streamPending=false;STREAM.nextScan=0;var now=performance.now(),v=streamView(),x=e.blobs?e.wx0:e.x,y=e.blobs?e.wy0:FSTRIP_Y0,h=e.blobs?e.h:FSTRIP_H;
 if(x>v.r+768||x+e.w<v.l-768||y>v.b+768||y+h<v.t-768){if(texture.close)texture.close();return;}
 e.streamTouch=now;var bytes=texture.width*texture.height*4,oldBytes=e.streamBytes||0,entries=streamEntryList().filter(other=>other!==e&&other.streamBytes&&other.streamPriority>e.streamPriority+1);entries.sort((a,b)=>b.streamPriority-a.streamPriority||a.streamTouch-b.streamTouch);
 var reclaimable=entries.reduce((sum,other)=>sum+other.streamBytes,0);
 if(bytes>STREAM.maxBytes||STREAM.resident-oldBytes+bytes-reclaimable>STREAM.maxBytes){if(texture.close)texture.close();e.streamRetry=now+600;return;}
 while(STREAM.resident-oldBytes+bytes>STREAM.maxBytes&&entries.length)evictStreamEntry(entries.shift());
 if(e.tile)texture=featherStreamedRock(e,texture);
 var old=textureOf(e);setTexture(e,texture);if(old&&old!==e.preview&&old!==texture&&old.close)old.close();e.streamBytes=bytes;e.loadedScale=e.streamRequestScale||e.textureScale||1;STREAM.resident+=bytes-oldBytes;STREAM.loaded++;
}
function startStreamWorker(){
 if(typeof Worker==='undefined'||typeof OffscreenCanvas==='undefined'){STREAM.disabled=true;if(window.requestWorldAtlas)requestWorldAtlas(true);return;}
 try{
  STREAM.worker=new Worker(streamWorkerURL);
  STREAM.worker.onmessage=function(event){
   var m=event.data,job=STREAM.busy;if(m.id<=-1000&&window.finishCaveBacking){finishCaveBacking(m);return;}
   if(m.id===-1){if(m.error){if(window.requestWorldAtlas)requestWorldAtlas(true);}else{var atlas=newCanvas(m.bitmap.width,m.bitmap.height);atlas.getContext('2d').drawImage(m.bitmap,0,0);m.bitmap.close();replaceWorldAtlas(atlas);}return;}
   if(!job||m.id!==job.id){if(m.bitmap&&m.bitmap.close)m.bitmap.close();return;}
   STREAM.busy=null;
   if(m.error){job.entry.streamPending=false;disableStreamWorker();return;}
   finishStream(job.entry,m.bitmap);
  };
  STREAM.worker.onerror=function(event){event.preventDefault();disableStreamWorker();};
  STREAM.worker.postMessage({type:'init',floor:FLOOR,worldW:CONF.WORLD_W,worldH:CONF.WORLD_H});
  if(window.requestWorldAtlas)requestWorldAtlas();
 }catch(_){disableStreamWorker();}
}
function disableStreamWorker(){
 if(STREAM.worker)STREAM.worker.terminate();STREAM.worker=null;STREAM.disabled=true;STREAM.failed++;
 if(window.requestWorldAtlas)requestWorldAtlas(true);
 if(STREAM.busy)STREAM.busy.entry.streamPending=false;STREAM.busy=null;
}
function requestStreamTexture(e){
 var scale=e.streamNextScale||e.targetScale||(e.blobs?e.textureScale||1:FSTRIP_BS);e.streamRequestScale=scale;var estimate=Math.ceil(e.w*scale)*Math.ceil((e.blobs?e.h:FSTRIP_H)*scale)*4;
 if(estimate>STREAM.maxBytes){e.streamNoHigh=true;return;}
 var reclaimable=streamEntryList().reduce(function(sum,other){return sum+(other!==e&&other.streamBytes&&other.streamPriority>e.streamPriority+1?other.streamBytes:0);},0);
 if(STREAM.resident-(e.streamBytes||0)+estimate-reclaimable>STREAM.maxBytes){e.streamRetry=performance.now()+1500;return;}
 e.streamPending=true;
 if(STREAM.worker){
  var id=++STREAM.job;STREAM.busy={id:id,entry:e,time:performance.now()};
  var m={id:id,seed:((e.ax||e.x)*1009+(e.ay||0)*917)|0};
  if(e.blobs){m.type='rockTile';m.rock={ax:e.ax,ay:e.ay,blobs:e.blobs,boxes:e.boxes,tint:e.tint,organic:e.organic,fusionNeighbors:e.fusionNeighbors,ship:!!e.ship,ice:!!e.ice,terrainWave:e.terrainWave,caves:e.caves,rectCuts:e.rectCuts,temple:e.temple,mine:e.mine,k:e.k,glow:e.glow,z:e.z,ox:e.ox,oy:e.oy,w:e.w,h:e.h};m.scale=scale;}
  else{m.type='seabed';m.x=e.x;m.w=e.w;m.scale=scale;}
  try{STREAM.worker.postMessage(m);}catch(_){e.streamPending=false;disableStreamWorker();}
 }else if(e.blobs){
  // Unsupported/CSP-blocked workers: yield between small raster row batches.
  var scale=Math.min(e.streamRequestScale||1,1280/Math.max(e.w,e.h));
  var c=newCanvas(e.w*scale,e.h*scale),g=c.getContext('2d');
  STREAM.fallback={entry:e,canvas:c,g:g,image:g.createImageData(c.width,c.height),row:0};
 }else{
  // The preview is permanent in fallback mode: no large synchronous seabed task.
  e.streamPending=false;e.streamNoHigh=true;
 }
}
function stepStreamFallback(){
 var job=STREAM.fallback;if(!job)return;
 var deadline=performance.now()+2;
 do{var to=Math.min(job.row+3,job.image.height);fillRockRows(job.entry,job.image,job.row,to);job.row=to;}
 while(job.row<job.image.height&&performance.now()<deadline);
 if(job.row===job.image.height){job.g.putImageData(job.image,0,0);finishStream(job.entry,job.canvas);STREAM.fallback=null;}
}
function streamTick(){
 var now=performance.now();STREAM.frame++;if(STREAM.busy&&now-STREAM.busy.time>8000)disableStreamWorker();stepStreamFallback();
 var v=streamView(),old=STREAM.lastScan,changed=!old||Math.abs(v.cx-old.cx)>100||Math.abs(v.cy-old.cy)>100||Math.abs(v.z-old.z)>.025||Math.abs(v.hw-old.hw)>80||Math.abs(v.hh-old.hh)>80;
 if(!changed&&now<STREAM.nextScan)return;STREAM.lastScan=v;STREAM.nextScan=now+80;STREAM.scanCount++;
 var nearest=null,best=Infinity,entries=streamEntryList();
 for(var i=0;i<entries.length;i++){
  var e=entries[i],x=e.blobs?e.wx0:e.x,y=e.blobs?e.wy0:FSTRIP_Y0,h=e.blobs?e.h:FSTRIP_H,eligible=x<v.r&&x+e.w>v.l&&y<v.b&&y+h>v.t,p=streamRectPriority(x,y,e.w,h,v);
  e.streamPriority=(eligible?p.tier:9)*1e10+p.d;e.targetScale=e.blobs?streamScale(p.tier,v.z,false):p.tier<=1?FSTRIP_BS:p.tier===2?.2:.12;
  if(eligible){e.streamTouch=now;var needs=!e.streamBytes||(p.tier<=1&&(e.loadedScale||0)<e.targetScale*.85);var score=e.streamPriority+(e.streamBytes?4e9:0);e.streamNextScale=e.blobs&&!e.streamBytes&&p.tier<=1?Math.min(.22,e.targetScale):e.targetScale;if(needs&&!e.streamPending&&!e.streamNoHigh&&(!e.streamRetry||now>e.streamRetry)&&score<best){best=score;nearest=e;}}
  else if(e.streamBytes){var far=x>v.r+STREAM_CHUNK||x+e.w<v.l-STREAM_CHUNK||y>v.b+STREAM_CHUNK||y+h<v.t-STREAM_CHUNK;if(now-e.streamTouch>(far?3000:16000))evictStreamEntry(e);}
 }
 if(nearest&&!STREAM.busy&&!STREAM.fallback)requestStreamTexture(nearest);
}
var decorChunks=new Map();
function buildDecorChunks(){
 decorChunks.clear();
 for(var i=0;i<WORLD_DECORS.length;i++){var d=WORLD_DECORS[i],key=Math.floor(d.x/1024)+','+Math.floor(d.y/1024);if(!decorChunks.has(key))decorChunks.set(key,[]);decorChunks.get(key).push(d);}
}
var visibleDecorScratch=[];
function streamedDecors(left,top,right,bottom){
 visibleDecorScratch.length=0;
 for(var x=Math.floor((left-250)/1024);x<=Math.floor((right+250)/1024);x++)for(var y=Math.floor((top-50)/1024);y<=Math.floor((bottom+700)/1024);y++){
  var items=decorChunks.get(x+','+y);if(items)for(var i=0;i<items.length;i++)visibleDecorScratch.push(items[i]);
 }return visibleDecorScratch;
}
var bakeBeforeStreaming=bakeBackgrounds;
bakeBackgrounds=async function(){await bakeBeforeStreaming();await bootYield();
 for(var i=0;i<FSTRIP.length;i++){var e=FSTRIP[i];e.preview=e.c;e.streamBytes=0;e.streamTouch=0;e.streamPending=false;}
 buildTerrainTiles();buildDecorChunks();startStreamWorker();
};
var renderBeforeStreaming=render;
render=function(time){streamTick();renderBeforeStreaming(time);};
// Only clear occupied fish-grid buckets; the whole world has thousands of empty buckets.
var activeGridBuckets=[],insertBeforeStreaming=gridInsert;
gridInsert=function(f){
 var x=clamp(Math.floor((f.x+GRID_MX)/GRID_CELL),0,gridCols-1),y=clamp(Math.floor((f.y+GRID_MY)/GRID_CELL),0,gridRows-1),index=y*gridCols+x;
 if(gridCells[index].length===0)activeGridBuckets.push(index);insertBeforeStreaming(f);
};
gridClear=function(){for(var i=0;i<activeGridBuckets.length;i++)gridCells[activeGridBuckets[i]].length=0;activeGridBuckets.length=0;};
window.addEventListener('pagehide',function(){if(STREAM.worker)STREAM.worker.terminate();});

// Prevent gameplay input before the incremental boot has initialized object pools.
STREAM.ready=false;el('t-start').disabled=true;el('t-start').textContent='海域准备中…';
var startBeforeStreaming=startOrRestart;
startOrRestart=function(){if(STREAM.ready)startBeforeStreaming();};

async function finishBootTerrain(){
 buildTerrainLightingNeighbors();
 var deadline=performance.now()+7;
 for(var r of RK_list){
  var scale=rockOverviewScale(r),
      c=newCanvas(Math.max(8,Math.ceil(r.w*scale)),Math.max(8,Math.ceil(r.h*scale))),
      g=c.getContext('2d'),im=g.createImageData(c.width,c.height);
  // Do as much useful work as a short time slice allows. Yielding every four
  // rows burned hundreds of clamped timers even when those rows took <1 ms.
  for(var row=0;row<c.height;){
   var end=Math.min(row+4,c.height);
   fillRockRows(r,im,row,end);row=end;
   if(performance.now()>=deadline){await bootYield();deadline=performance.now()+7;}
  }
  g.putImageData(im,0,0);r.preview=c;r.spr=c;
  // Since V6.37 only authored masonry rooms use an exact rear hull.
  // Through-shafts have their own art and natural depressions use water.
  r.rearUnderlay=(r===LOST_REALMS.temple||r===LOST_REALMS.mine)?exactShelfRear(r,null):null;
  if(performance.now()>=deadline){await bootYield();deadline=performance.now()+7;}
 }
}

// Only lighting uses the combined solid. Collision and each material's opacity stay unchanged.
function terrainLightDistance(r,x,y,d){if(d< -320)return d;var wx=x+r.ax,wy=y+r.ay,neighbors=r.fusionNeighbors||[];for(var q of neighbors){if(wx<q.wx0||wx>q.wx1||wy<q.wy0||wy>q.wy1)continue;var other=rkField(q,wx-q.ax,wy-q.ay);if(other<d)d=other;if(d< -320)break;}return d;}

function buildTerrainLightingNeighbors(){for(var r of RK_list){r.fusionNeighbors=r.ship?[]:RK_list.filter(q=>q!==r&&!q.ship&&q.wx0<r.wx1&&q.wx1>r.wx0&&q.wy0<r.wy1&&q.wy1>r.wy0).map(q=>({ax:q.ax,ay:q.ay,blobs:q.blobs,boxes:q.boxes,caves:q.caves,rectCuts:q.rectCuts,organic:q.organic,terrainWave:q.terrainWave,k:q.k,ship:q.ship,wx0:q.wx0,wx1:q.wx1,wy0:q.wy0,wy1:q.wy1}));if(r.tiles)for(var t of r.tiles)t.fusionNeighbors=r.fusionNeighbors;}}
