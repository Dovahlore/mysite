/* Optional discoveries use their own cul-de-sacs, not through-layer shafts.
   Coordinates are absolute; carve the same polyline from every intersecting solid
   after all layers have been assembled, never a straight entrance-to-room chord. */
'use strict';
var WHALE_GALLERIES=[
 {p:[[10800,10840],[11080,10480],[11510,10540],[11810,10800],[12100,10800]],r:185},
 {p:[[12100,11350],[12460,11720],[13020,11740],[13350,11575],[13800,11500]],r:195},
 {p:[[13020,11740],[13100,11325],[12900,10800]],r:178}
];
var DEN_TRAILS={
 pearl:{path:[[6280,6510],[6220,7150],[5580,7170],[5480,7520],[5920,7610],[6230,7540]],width:132,
        spur:[[5480,7520],[5140,7450]],tint:'#c5b4e0',roomR:207,target:GIANT_CLAM},
 jade:{path:[[4000,2700],[4000,3470],[3450,3540],[3450,3880],[4160,3890],[4350,3700],[4700,3680]],width:105,
       spur:[[3450,3540],[2980,3540],[2830,3670]],tint:'#b0dbbe',
       // The old west spur now descends around the same central rock and
       // reconnects inside the bay. Neither limb opens another surface mouth.
       loop:{p:[[2830,3670],[2820,3790],[2925,3910],[3090,3970],[3250,3970],[3450,3880]],r:124}},
 heart:{path:[[14700,3200],[14750,3550],[15550,3490],[16280,3600],[16220,3930],[15800,3790]],width:110,
        spur:[[15550,3490],[15650,3190]],tint:'#a7d7b7'},
 east:{path:[[8300,6200],[8130,7020],[7590,7200],[7640,7630],[8300,7700],[8480,7420],[8900,7460]],width:125,
       spur:[[7640,7630],[7280,7770],[7040,7670]],tint:'#b3d6e6'},
 'vault-0':{path:[[10800,11120],[10320,11130],[10170,10770],[9800,10820],[9720,11380],[9400,11500]],width:170,
            spur:[[10320,11130],[10200,11530],[10070,11550]],tint:'#d8caa8',roomR:210},
 'ice-secret':{path:[[25500,3200],[25820,3130],[26100,3020],[26280,3070],[26320,3270],[26570,3250]],width:96,tint:'#c0eafa'}
};
// Explicit rear-wall ownership for the authored pockets. Do not derive this
// list from every carve on a rock: open reefs and other notches remain water.
var DEN_REAR_HOSTS={
 heart:['第一层：珊瑚大陆架'],
 east:['第二层：蓝潮断层'],
 'vault-0':['第三层：深渊顶板']
};
var WHALE_REAR_CHAMBERS=[
 {p:[[12100,10800],[11400,10700]],r:220},{p:[[11400,10700]],r:330},
 {p:[[13800,11500],[14500,10800]],r:210},{p:[[14500,10800]],r:330},
 {p:[[11400,11500]],r:390},{p:[[12900,10800]],r:390},{p:[[14900,11500]],r:390}
];
function attachDenRear(id,trail,center,radius){
 var names=DEN_REAR_HOSTS[id];if(!names)return;
 var specs=[{p:trail.path,r:trail.width},{p:[center],r:radius}];
 if(trail.spur)specs.push({p:trail.spur,r:trail.width*.9});
 for(var name of names){
  var host=RK_list.find(r=>r.name===name);
  if(host)addCavernRearPaths(host,specs);
 }
}
var denInitBeforeTrails=RK_init;
RK_init=function(){
 denInitBeforeTrails();
 var whale=RK_list.find(r=>r.name==='第三层：深渊顶板');
 if(whale){
  if(whale.chartCutLength==null)whale.chartCutLength=whale.caves.length;
  WHALE_GALLERIES.forEach(g=>carvePath(whale,g.p,g.r));
  if(typeof addCavernRearPaths==='function')addCavernRearPaths(whale,[{p:MAZE_ROUTE.points,r:MAZE_ROUTE.r}].concat(WHALE_GALLERIES,WHALE_REAR_CHAMBERS));
  whale.surfaceCache=null;whale.rearUnderlay=null;rkBake(whale);
 }
 Object.keys(DEN_TRAILS).forEach(function(id){
  var t=DEN_TRAILS[id],d=t.target||DEN_DEFS.find(v=>v.id===id);if(!d)return;
  var roomR=t.roomR||(id==='ice-secret'?128:157);
  if(id==='vault-0'){
   var last=t.path[t.path.length-1];
   for(var h=0;h<4;h++){var v=DEN_DEFS.find(q=>q.id==='vault-'+h);v.x=last[0]+(h%2)*78;v.y=last[1]-Math.floor(h/2)*72;v.entry=t.path[0];}
  }
  var room=t.target?t.path[t.path.length-1]:[d.x,d.y],x=room[0],y=room[1];
  d.entry=t.path[0];d.r=roomR;
  RK_list.forEach(function(r){
   if(r.ship)return;
   var changed=false,start=r.caves.length;
   function cut(points,width){
    for(var i=1;i<points.length;i++){
     var a=points[i-1],b=points[i];
     if(Math.max(a[0],b[0])+width<r.wx0||Math.min(a[0],b[0])-width>r.wx1||Math.max(a[1],b[1])+width<r.wy0||Math.min(a[1],b[1])-width>r.wy1)continue;
     carvePath(r,[a,b],width);changed=true;
    }
   }
   cut(t.path,t.width);if(t.spur)cut(t.spur,t.width*.9);if(t.loop)cut(t.loop.p,t.loop.r);
   if(x+roomR>=r.wx0&&x-roomR<=r.wx1&&y+roomR>=r.wy0&&y-roomR<=r.wy1)cut([room,room],roomR);
   if(changed){if(r.chartCutLength==null)r.chartCutLength=start;r.surfaceCache=null;r.rearUnderlay=null;rkBake(r);}
  });
  attachDenRear(id,t,room,roomR);
  if(!t.target){RK_chambers.push({x:d.x,y:d.y,r:d.r});return;}
  var shelf=RK_list.find(r=>r.name==='第二层：蓝潮断层');
  if(shelf){
   // Place the shell against the lower chamber wall, not suspended midwater.
   var floor=surfaceBands(shelf,x).find(v=>v>y+120&&v<y+roomR+40);
   d.x=x;d.y=Number.isFinite(floor)?floor-100:y;d.artY=Number.isFinite(floor)?floor-74:y;
   if(typeof addCavernRearPaths==='function')addCavernRearPaths(shelf,[
    {p:t.path,r:t.width},{p:t.spur,r:t.width*.9},{p:[room],r:roomR}
   ]);
  }
 });
};
// A player near a chamber but on the other side of its ceiling hasn't found it.
function denSightline(x,y,tx,ty,step,pad){
 var dx=tx-x,dy=ty-y,n=Math.max(1,Math.ceil(Math.hypot(dx,dy)/step));
 for(var i=1;i<=n;i++)if(rkInside(x+dx*i/n,y+dy*i/n,pad))return false;
 return true;
}
function atDenChamber(d){
 var dx=d.x-player.x,dy=d.y-player.y,len=Math.hypot(dx,dy);
 if(len>Math.min(235,Math.max(108,(d.r||180)*.85)))return false;
 return denSightline(player.x,player.y,d.x,d.y,18,4);
}
// A little train of drifting plankton points into the returning arm, but never
// draws a waypoint through rock or reveals a room from the world map.
var denClueVisibility=Object.create(null),drawBeforeDenTrails=drawExpeditionWorld;
drawExpeditionWorld=function(time){
 drawBeforeDenTrails(time);ctx.save();
 Object.keys(DEN_TRAILS).forEach(function(id){
  var t=DEN_TRAILS[id],p=t.path;if(t.target?t.target.claimed:OCEAN.seen[id])return;ctx.fillStyle=t.tint;
  for(var j=0;j<p.length-1;j++){
   var a=p[j],b=p[j+1],dx=b[0]-a[0],dy=b[1]-a[1],len=Math.hypot(dx,dy);
   if(dist2(player.x,player.y,a[0],a[1])>440*440)continue;
   var key=id+':'+j,last=denClueVisibility[key];
   if(!last||dist2(last.x,last.y,player.x,player.y)>24*24)
    last=denClueVisibility[key]={x:player.x,y:player.y,open:denSightline(player.x,player.y,a[0],a[1],28,1)};
   if(!last.open)continue;
   for(var i=0;i<4;i++){
    var phase=(time*.15+i*.23+j*.31)%1,u=phase*74,v=Math.sin(phase*6.28+j)*9;
    ctx.globalAlpha=.15+.38*Math.sin(phase*Math.PI);ctx.beginPath();
    ctx.arc(a[0]+(dx*u-dy*v)/len,a[1]+(dy*u+dx*v)/len,1.8+i%2*.6,0,Math.PI*2);ctx.fill();
   }
  }
 });ctx.restore();
};

// The chart is a public survey, not an X-ray of secret paths. Both the initial
// low-resolution map and the worker/fallback share this same geometry view.
function surveyedRock(r){
 return r.chartCutLength==null?r:Object.assign({},r,{caves:r.caves.slice(0,r.chartCutLength)});
}

// The optional lower temple chapel has one authored cutout and an angled
// approach. Register its real slab behind the existing decorated foreground.
var terrainBeforeSanctumRear=RK_init;
RK_init=function(){
 terrainBeforeSanctumRear();
 var temple=LOST_REALMS.temple,link=LOST_REALMS.links[4];
 if(temple&&link)addCavernRearPaths(temple,[link]);
};
var bakeBeforeSanctumRear=bakeBackgrounds;
bakeBackgrounds=async function(){
 await bakeBeforeSanctumRear();await bootYield();
 var temple=LOST_REALMS.temple;
 if(temple)await bakeAuthoredCavernRear(temple,{x0:22810,x1:26590,y0:15830,y1:16770},'temple-sanctum');
};
