/* Coral bridge and buried galleries; the flooded mine is reachable without
   crossing exposed water. Surveyed main passages and secret pockets coexist. */
'use strict';
var CORAL_HINTERLAND={
 rock:null,
 routes:[
  {name:'珊瑚腹地主廊',p:[[8370,4610],[7990,4680],[7520,4890],[7330,5170],[6860,5410],[6430,5360],[6070,5250],[5600,5300],[5250,5270],[4630,5210],[3700,5200]],r:215},
  {name:'沉礁回环',p:[[7330,5170],[7540,5480],[7340,5710],[7000,5850],[6670,5740],[6460,5815],[6320,6030],[6070,5980],[5900,5720],[6070,5250]],r:162},
  {name:'矿脉下巷',p:[[7000,5850],[6830,6070],[6560,6150],[6280,6320],[6050,6400],[5620,6220],[5320,6150],[4600,6100]],r:172},
  {name:'珊瑚斜井',p:[[7340,2870],[7390,3160],[7550,3370],[7810,3490],[7710,3890],[7890,4120],[7680,4520],[7520,4890]],r:154},
 ],
 // One deliberately sculpted reef hall at the junction of the original
 // western/eastern main passage and southern loop. These overlapping lobes
 // cut only the host rock. The original narrow routes remain the throats.
 hub:[
  {p:[[7020,5240],[7140,5155],[7320,5150]],r:270},
  {p:[[7140,5145],[7190,5020]],r:210},
  {p:[[7325,5210],[7485,5230]],r:160},
  {p:[[7190,5285],[7280,5362],[7365,5340]],r:163},
  {p:[[6990,5350],[7085,5285]],r:126}
 ],
 hidden:[
  {name:'残贝石穴',p:[[7340,5710],[7550,5880],[7530,6110],[7330,6230]],r:102,room:147},
  {name:'盲枝珊瑚孔',p:[[7990,4680],[8020,5000],[8210,5180],[8410,5270]],r:98,room:144}
 ]
};
var terrainBeforeHinterland=RK_init;
RK_init=function(){
 // On a world rebuild don't let the older broad-cut passes treat a newly
 // surveyed tunnel as an original world shaft.
 for(var i=WORLD_ROUTES.length-1;i>=0;i--)if(WORLD_ROUTES[i].hinterland)WORLD_ROUTES.splice(i,1);
 terrainBeforeHinterland();
 var r={name:'珊瑚腹地古礁桥',ax:6890,ay:5310,boxes:[-500,-100,1520,970,470,679,-400,1280,835,553,-130,500,1250,810,480],
        blobs:[-1330,-220,740,-690,-840,480,40,-950,575,740,-960,455,1290,-520,560,1520,-280,510,880,670,625,230,895,420,-955,610,500],
        caves:[],k:84,z:1,tint:[101,103,123],organic:22,terrainWave:[46,1.4],hang:false,cavernRearTheme:'coral-bone'};
 CORAL_HINTERLAND.rock=r;rockBounds(r);RK_list.push(r);
 var routes=CORAL_HINTERLAND.routes,hidden=CORAL_HINTERLAND.hidden,keepers=[];
 // The new rock may overlap pre-existing passages. Carry just their local
 // crossings/tunnels into the new host, without editing the surveyed routes.
 WORLD_ROUTES.forEach(function(q){keepers.push({p:q.points,r:Math.min(q.r,240)});});
 ROCK_GALLERY.routes.concat(ROCK_GALLERY.chambers).forEach(q=>keepers.push(q));
 CORAL_BONE_GALLERIES.forEach(q=>keepers.push(q));
 // Keep the active late-game mine galleries and both existing den trails clear.
 keepers.push({p:[[2200,5100],[3700,5200],[6700,5300]],r:235},
              {p:[[2500,5700],[4600,6100],[6900,6300]],r:235});
 var addedRear=new Map(),accepted=new Set([r,CORAL_CATHEDRAL,LOST_REALMS.mine,
  RK_list.find(q=>q.name==='海藻巨柱林'),RK_list.find(q=>q.name==='第一层：珊瑚大陆架')]);
 function cut(profile,rock,geo,marked){
  var list=geo?addedRear.get(rock)||[]:null,changed=false;
  for(var i=1;i<profile.p.length;i++){
   var a=profile.p[i-1],b=profile.p[i],pad=profile.r;
   if(Math.max(a[0],b[0])+pad<rock.wx0||Math.min(a[0],b[0])-pad>rock.wx1||
      Math.max(a[1],b[1])+pad<rock.wy0||Math.min(a[1],b[1])-pad>rock.wy1)continue;
   if(marked&&rock.chartCutLength==null)rock.chartCutLength=rock.caves.length;
   carvePath(rock,[a,b],pad);if(list)list.push({p:[a,b],r:pad});changed=true;
  }
  if(list&&changed)addedRear.set(rock,list);
  return changed;
 }
 for(var rock of RK_list){
  if(rock.ship||rock.ice||rock.wx1<3350||rock.wx0>8710||rock.wy1<2600||rock.wy0>6660)continue;
  var touched=false;
  // Public cuts first so the initial immutable survey snapshot includes them.
  if(rock===r)for(var q of keepers)touched=cut(q,rock,true,false)||touched;
  for(var p of routes)touched=cut(p,rock,accepted.has(rock)&&!rock.mine,false)||touched;
  if(rock===r)for(var lobe of CORAL_HINTERLAND.hub)touched=cut(lobe,rock,true,false)||touched;

  if(rock===r){
   // Preserve original secret approach clearances without adding them to the
   // survey or leaving their old thresholds stranded inside the new bridge.
   for(var key of Object.keys(DEN_TRAILS)){
    var secret=DEN_TRAILS[key];
    touched=cut({p:secret.path,r:secret.width},rock,false,true)||touched;
    if(secret.spur)touched=cut({p:secret.spur,r:secret.width*.9},rock,false,true)||touched;
   }
  }
  for(var h of hidden){
   touched=cut(h,rock,rock===r,true)||touched;
   var end=h.p[h.p.length-1];
   touched=cut({p:[end,end],r:h.room},rock,rock===r,true)||touched;
  }
  if(touched){rock.surfaceCache=null;rock.rearUnderlay=null;rkBake(rock);}
 }
 for(var [host,specs] of addedRear)addCavernRearPaths(host,specs);
 // The main avenue and working mine link are charted. The optional loop,
 // slant shaft and both small recesses are left to in-water discovery.
 [routes[0],routes[2]].forEach(p=>WORLD_ROUTES.push({name:p.name,points:p.p,r:p.r,hinterland:true}));
};
