/* An open-ended passage is a cavern too: same rear wall, many connected exits. */
var CORAL_CATHEDRAL=null;
// Staggered mouths narrow before they feed the sheltered ribbed basin. All
// coordinates are world-space, shared by cut geometry and natural rear art.
var CORAL_BONE_GALLERIES=[
 {p:[[7900,4580],[8370,4610],[8780,4810],[9110,4980],[9470,5050]],r:182},
 {p:[[9120,5070],[9530,5260],[10000,5320],[10460,5450]],r:340},
 {p:[[9350,4980],[9660,4910],[10030,4950],[10270,5100],[10420,5330]],r:255},
 {p:[[9450,5320],[9210,5715],[9540,5860],[10010,5750],[10480,5540]],r:180},
 {p:[[9540,5860],[9760,6100],[10190,6230],[10460,6420],[10440,6650]],r:157}
];
var terrainBeforeCoralHall=RK_init;RK_init=function(){terrainBeforeCoralHall();var r={name:'中层珊瑚巨洞',ax:12400,ay:5500,blobs:[],boxes:[0,0,2800,1600,460,-2960,-260,1340,1000,505,-2480,430,1200,690,410,-3000,-840,870,490,320],caves:[],k:75,z:1,tint:[99,105,124],organic:20,hang:false,cavernRearTheme:'coral-bone'};rockBounds(r);RK_list.push(r);CORAL_CATHEDRAL=r;
 var eastConnector={p:[[13600,5400],[14600,5050],[15800,5200]],r:250};
 var paths=[{p:[[10600,5000],[11350,4660],[12600,4720],[13800,5140]],r:340},{p:[[10500,5450],[11400,5300],[12900,5500],[14100,5400]],r:480},{p:[[10800,6000],[11900,6270],[13200,6080],[14200,5870]],r:300},{p:[[9000,4700],[10100,5200],[11000,5300]],r:240},eastConnector,{p:[[11800,5000],[11600,4020],[11300,3450]],r:190},{p:[[12800,6050],[12900,6970],[13500,7600]],r:230},{p:[[13900,5800],[15000,6500],[15800,6300]],r:155}];
 addCavernRearPaths(r,paths.concat(CORAL_BONE_GALLERIES));
 // The existing eastern cut crosses a second host. Give that portion the
 // same authored rear, clipped to the Sunk City's solid hull; the actual
 // mouth and exterior beyond the city stay open.
 var city=RK_list.find(q=>q.name==='沉城矩形迷宫');
 if(city)addCavernRearPaths(city,[eastConnector]);
 CORAL_BONE_GALLERIES.forEach(g=>carvePath(r,g.p,g.r));
 RK_list.forEach(function(rock){if(rock.ice||rock.ship||rock.wx1<8700||rock.wx0>16200||rock.wy1<3200||rock.wy0>7900)return;paths.forEach(p=>carvePath(rock,p.p,p.r));DEN_DEFS.forEach(d=>{if(!d.vault&&!DEN_TRAILS[d.id]&&d.x>rock.wx0&&d.x<rock.wx1&&d.y>rock.wy0&&d.y<rock.wy1){carvePath(rock,[d.entry,[d.x,d.y]],180);carveChamber(rock,d.x,d.y,d.r||180);}});rkBake(rock);});
 var formations=[
  {name:'珊瑚骨洞下行礁脊',ax:9670,ay:5600,blobs:[-130,5,105,10,-8,125,142,-12,108],boxes:[0,22,113,66,40],caves:[],k:45,z:1,tint:[103,86,111],organic:18},
  {name:'珊瑚骨洞垂骨',ax:9400,ay:4770,blobs:[0,-185,179,-18,-57,101,9,-10,70],boxes:[],caves:[],k:40,z:1,tint:[107,89,115],organic:18},
  {name:'珊瑚巨洞悬垂礁柱',ax:11200,ay:4920,blobs:[],boxes:[0,-250,110,320,70,40,110,170,230,90],caves:[],k:45,z:1,tint:[113,99,119],organic:18},{name:'珊瑚巨洞层叠礁台',ax:12550,ay:6250,blobs:[-150,80,190,0,-70,155,130,100,160],boxes:[0,210,270,150,90],caves:[],k:55,z:1,tint:[113,103,121],organic:18},{name:'珊瑚巨洞侧厅礁柱',ax:13900,ay:5550,blobs:[],boxes:[0,250,160,440,100,-90,-150,140,230,80],caves:[],k:50,z:1,tint:[112,99,118],organic:18}];formations.forEach(rock=>{rkBake(rock);RK_list.push(rock);});
};
function isLargeOceanPredator(sp){return !!(sp.leviathan||sp.shape==='shark'||sp.aggr&&sp.sMax>=50);}
function regionalSmallPrey(x,y){var region=oceanRegion(x,y);return region===1?polarCodSpec:region>=3?(Math.random()<.5?lanternSpec:hatchetSpec):region===2?(Math.random()<.5?mackerelSpec:pineconeSpec):(Math.random()<.5?sardineSpec:anchovySpec);}
var chooseBeforePopulationBalance=chooseHabitatSpecies;chooseHabitatSpecies=function(x,y,small){var sp=chooseBeforePopulationBalance(x,y,small),region=oceanRegion(x,y);if(sp.sMax>=70&&!sp.leviathan&&fishes.filter(f=>!f.dead&&f.size>=60&&dist2(f.x,f.y,x,y)<2800*2800).length>=(region===1?3:5))return regionalSmallPrey(x,y);if(sp.penguin&&fishes.filter(f=>!f.dead&&f.spec.penguin).length>=5)return polarCodSpec;if(isLargeOceanPredator(sp)){var predators=fishes.filter(f=>!f.dead&&isLargeOceanPredator(f.spec)&&(region===1?(oceanRegion(f.hx,f.hy)===1||oceanRegion(f.x,f.y)===1):dist2(f.x,f.y,x,y)<2600*2600));var sharks=predators.filter(f=>f.spec.shape==='shark');if(predators.length>=(region===1?2:region>=3?4:3)||region===1&&sp.shape==='shark'&&sharks.length>=2)return regionalSmallPrey(x,y);}return sp;};
TIER_CAP[2]=10;TIER_CAP[3]=4;
function addResidentPenguin(){if(player.x<19000||player.y>3000||fishes.filter(f=>!f.dead&&f.spec.penguin&&dist2(f.x,f.y,player.x,player.y)<3300*3300).length>=3)return false;for(var i=0;i<30;i++){var x=clamp(player.x+(i%2?-1:1)*rand(1100,2400),19800,26800),y=rand(200,2300);if(rkInside(x,y,42)||caveAirAt(x,y)||Math.abs(x-cam.x)<W/(2*cam.z)+150&&Math.abs(y-cam.y)<H/(2*cam.z)+150)continue;var f=fishPool.length?fishPool.pop():newFish();initHabitatFish(f,penguinSpec,x,y,rand(34,46));fishes.push(f);return true;}return false;}
var balanceClock=0,updateBeforeResidents=update;update=function(dt){updateBeforeResidents(dt);if(gameState!=='playing'||!player.alive)return;balanceClock+=dt;if(balanceClock>.75){balanceClock=0;addResidentPenguin();}};
var bakeBeforeCoralCatalogue=bakeBackgrounds;bakeBackgrounds=async function(){await bakeBeforeCoralCatalogue();await bootYield();MORAY_POCKETS=MORAY_POCKETS.filter(d=>{var walls=0;for(var i=0;i<8;i++){var a=i*Math.PI/4;if(rkField(d.rock,d.x-d.rock.ax+Math.cos(a)*180,d.entryY-d.rock.ay+110+Math.sin(a)*180)<0)walls++;}return walls>=2;});var c=caveSectionArt(CORAL_CATHEDRAL,800,Math.round(800*CORAL_CATHEDRAL.h/CORAL_CATHEDRAL.w)),cg=c.getContext('2d'),scale=800/CORAL_CATHEDRAL.w;RK_list.filter(r=>r.name.startsWith('珊瑚巨洞')).forEach(r=>{var image=rockPixels(r,Math.ceil(r.w*scale),Math.ceil(r.h*scale));cg.drawImage(image,(r.wx0-CORAL_CATHEDRAL.wx0)*scale,(r.wy0-CORAL_CATHEDRAL.wy0)*scale,r.w*scale,r.h*scale);});DECOR_CATALOGUE.push({name:'中层珊瑚巨洞与多向出口',kind:'洞穴剖面',zone:'shelf',region:'中层水域',canvas:c,width:CORAL_CATHEDRAL.w,height:CORAL_CATHEDRAL.h,note:'珊瑚骨洞：宽阔主厅与礁脊回环，上下错开的洞口均保留自然后壁'});};
