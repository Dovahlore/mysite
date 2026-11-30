/* Reconcile surveyed passages with formations assembled late in the world.
   These are specific joints, not a second full-width cut of every shelf. */
'use strict';
var PUBLIC_ROUTE_JOINTS={
 '中层珊瑚巨洞':{'蓝潮中井':210,'单向落潮':250,'沉城主廊':158,'沉城回环':150},
 '冰冠贯层冰洞根部':{'冰冠裂口':210,'冰下横廊':172,'冰下回环':172},
 '西部沉没矿井陆架':{'西侧返程井':205,'海藻林回廊':160},
 '第三层：深渊顶板':{'火山烟囱':225}
};
var PUBLIC_CITY_ROUTES=WORLD_ROUTES.filter(r=>r.name==='沉城主廊'||r.name==='沉城回环')
 .map(r=>({name:r.name,points:r.points}));
var terrainBeforeMainRouteLinkage=RK_init;
RK_init=function(){
 // Restore the original two paths used by the base sculpting passes. Atlas
 // lines are replaced only once those rooms and pillars have been built.
 PUBLIC_CITY_ROUTES.forEach(function(original){WORLD_ROUTES.find(r=>r.name===original.name).points=original.points;});
 terrainBeforeMainRouteLinkage();
 // Reuse existing glacial and carved temple connectors rather than opening
 // a new vertical cut through the historical rooms.
 var east=WORLD_ROUTES.find(r=>r.name==='东侧回升井');
 east.points=LOST_REALMS.links[0].p.map(q=>q.slice());
 WORLD_ROUTES.find(r=>r.name==='冰冠深井').points=[[24700,5800],[24600,6500],[24550,7650],[24500,8500],[24800,9040]];
 // The volcano moved west; publish its real route before the shafts' artwork
 // or chart is baked. Keep the shifted tube's one-way axis intact.
 WORLD_ROUTES.find(r=>r.name==='火山烟囱').points=[[14700,12100],[14700,14900]];
 WORLD_ROUTES.find(r=>r.name==='熔岩顺流管').points=[[11400,13800],[18100,13800]];
 // Local corridor cuts meet the existing natural rooms; atlas lines below
 // take the actual clear side of the preserved pillars.
 WORLD_ROUTES.find(r=>r.name==='沉城主廊').points=[
  [10300,5200],[11000,5480],[11700,4800],[12900,4800],[12900,5600],
  [13530,5280],[14350,5220],[14570,5600],[15300,5600],[15300,6400],[16600,6400]
 ];
 WORLD_ROUTES.find(r=>r.name==='沉城回环').points=[
  [11700,4800],[11700,6400],[12040,6490],[12550,6740],[13150,6450],
  [13600,6400],[14400,6350],[14460,5660],[14350,5220],[14100,4800],[15300,4800],[16600,4800]
 ];
 var changed=new Set();
 Object.keys(PUBLIC_ROUTE_JOINTS).forEach(function(host){
  var rock=RK_list.find(r=>r.name===host);if(!rock)return;
  var joints=PUBLIC_ROUTE_JOINTS[host];
  Object.keys(joints).forEach(function(name){
   var route=WORLD_ROUTES.find(r=>r.name===name),width=joints[name];
   for(var i=1;i<route.points.length;i++){
    var a=route.points[i-1],b=route.points[i];
    if(Math.max(a[0],b[0])+width<rock.wx0||Math.min(a[0],b[0])-width>rock.wx1||
       Math.max(a[1],b[1])+width<rock.wy0||Math.min(a[1],b[1])-width>rock.wy1)continue;
    carvePath(rock,[a,b],width);changed.add(rock);
   }
  });
 });
 changed.forEach(function(r){r.surfaceCache=null;r.rearUnderlay=null;rkBake(r);});
 WORLD_ROUTES.find(r=>r.name==='沉城主廊').points=[
  [10300,5200],[11200,5380],[11425,5335],[11515,5245],[11700,4800],[12900,4800],
  [12900,5600],[13845,4925],[14570,5600],[15300,5600],[15300,6400],[16600,6400]
 ];
 WORLD_ROUTES.find(r=>r.name==='沉城回环').points=[
  [11700,4800],[11700,6400],[12375,5995],[12690,5815],[13600,6400],[14320,6310],
  [14365,6175],[14410,5815],[14570,5600],[14100,4800],[15300,4800],[16600,4800]
 ];

};
// The return trail labelled by the hot current is its true local counterpart;
// the old eastern vertical marker now denotes the connected temple ramp.
var lavaReturn=OCEAN_CURRENTS.find(c=>c.id==='lava');
lavaReturn.returnHint='返程走西侧深渊入口';
var chimneyHint=CAVE_HINTS.find(h=>h.title==='火山烟囱');
if(chimneyHint)Object.assign(chimneyHint,{x:14700,y:12100});

// Actual host materials remain visible behind bounded through-passages.
Object.assign(SHAFT_REAR_ROUTES,{
 '中层珊瑚巨洞':['蓝潮中井','单向落潮'],
 '冰冠贯层冰洞根部':['冰冠裂口','冰冠深井'],
 '西部沉没矿井陆架':['西侧返程井'],
 '第三层冰光洞穴陆架':['东侧回升井'],
 '冰下神秘神庙遗迹':['东侧回升井'],
 '深层火山':['火山烟囱']
});
