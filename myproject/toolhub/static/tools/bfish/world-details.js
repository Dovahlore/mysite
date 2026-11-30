var sprintCooldown=0,sprintExhausted=false;
function advanceSprint(dt,held){
 if(sprintCooldown>0){sprintCooldown=Math.max(0,sprintCooldown-dt);return false;}
 if(sprintExhausted){expedition.stamina=clamp(expedition.stamina+19*dt,0,100);if(expedition.stamina>=25)sprintExhausted=false;return false;}
 if(held&&expedition.stamina>0){expedition.stamina=Math.max(0,expedition.stamina-30*dt);if(expedition.stamina<=.0001){expedition.stamina=0;sprintCooldown=2;sprintExhausted=true;}return true;}
 expedition.stamina=clamp(expedition.stamina+19*dt,0,100);return false;
}
var resetBeforeDetails=resetGame;resetGame=function(){sprintCooldown=0;sprintExhausted=false;GIANT_CLAM.claimed=false;EMPTY_OYSTERS.length=0;resetBeforeDetails();};
var detailsSync=fullSync;fullSync=function(){detailsSync();var small=el('t-dash').querySelector('small');if(small)small.textContent=sprintCooldown>0?'冷却 '+sprintCooldown.toFixed(1)+'s':sprintExhausted?'恢复中':'按住加速';};
var MORAY_POCKETS=[],EMPTY_OYSTERS=[],GIANT_CLAM={x:6230,y:7540,claimed:false};
var rkBeforeDetails=rkBake;rkBake=function(r){
 if(r.boxes&&r.boxes.length&&!r.ice&&!r.ship)r.organic=22;
 if(!r.denPrepared&&!r.ice&&!r.ship&&r.ay>2700&&r.ay<10400&&MORAY_POCKETS.length<35){r.denPrepared=true;rockBounds(r);var width=r.w;for(var j=0;j<2;j++){var x=r.ax+(j?1:-1)*Math.min(width*.23,650),localX=x-r.ax;if(x<400||x>CONF.WORLD_W-400)continue;var hit=null;for(var y=r.oy-40;y<r.oy+r.h;y+=25){if(rkField(r,localX,y)<-12){hit=y;break;}}if(hit===null||hit+r.ay<1600||hit+r.ay>10200)continue;var radius=82,entryY=hit-45;r.caves.push(localX,entryY,localX+18,hit+160,radius,localX+18,hit+160,localX+18,hit+160,110);MORAY_POCKETS.push({x:x,y:r.ay+entryY+24,entryY:r.ay+entryY,angle:-Math.PI/2,rock:r,id:'moray-'+MORAY_POCKETS.length});}}
 rkBeforeDetails(r);
};
findMorayDen=function(x,y,size){var best=null,distance=1000*1000;for(var i=0;i<MORAY_POCKETS.length;i++){var den=MORAY_POCKETS[i],d=dist2(x,y,den.x,den.y);if(d>=distance||rkInside(den.x,den.y,size*.45+5))continue;if(fishes.some(function(f){return !f.dead&&f.morayDen&&f.morayDen.id===den.id;}))continue;best=den;distance=d;}return best;};
var bakeBeforeDetails=bakeBackgrounds;bakeBackgrounds=async function(){MORAY_POCKETS.length=0;await bakeBeforeDetails();await bootYield();};
FOOD_INFO.giantpearl={cap:1,respawn:0,score:500,hunger:6,grow:3,pIdx:1,unique:true};GUIDE_FOOD_NAMES.giantpearl='砗磲黑珍珠';GUIDE_FOOD_HABITAT.giantpearl='第二层蓝潮陆架 · 观察岩缝附近的微光';
function giantClamReachable(range){
 var c=GIANT_CLAM;
 return dist2(player.x,player.y,c.x,c.y)<range*range&&denSightline(player.x,player.y,c.x,c.y,14,2);
}
function leaveEmptyOyster(f){EMPTY_OYSTERS.push({x:f.x,y:f.y,seed:f.seed||0});if(EMPTY_OYSTERS.length>60)EMPTY_OYSTERS.shift();}
function paintClam(g,x,y,s,black,claimed){
 g.save();g.translate(x,y);g.scale(s,s);var shell=g.createLinearGradient(0,-35,0,35);shell.addColorStop(0,'#a2b6b9');shell.addColorStop(.5,'#7c90a1');shell.addColorStop(1,'#435d74');g.fillStyle=shell;g.strokeStyle='#d0ded5';g.lineWidth=1.5;g.beginPath();g.moveTo(-62,16);for(var i=0;i<=10;i++){var xx=-62+i*12.4;g.lineTo(xx,-8-Math.sin(i*Math.PI/10)*31+(i%2?6:0));}g.lineTo(62,22);g.quadraticCurveTo(0,49,-62,16);g.closePath();g.fill();g.stroke();g.fillStyle='#1a3546';g.beginPath();g.ellipse(0,14,51,18,0,0,Math.PI*2);g.fill();g.strokeStyle='#bec7cc';g.lineWidth=1.2;for(var i=0;i<13;i++){g.beginPath();g.moveTo(-56+i*9.3,22);g.quadraticCurveTo((-56+i*9.3)*.6,39,(-56+i*9.3)*.2,39);g.stroke();}if(!claimed){var pearl=g.createRadialGradient(-8,-8,1,0,0,22);pearl.addColorStop(0,black?'#678eab':'#fffdec');pearl.addColorStop(.28,black?'#354e70':'#e1d8ec');pearl.addColorStop(.6,black?'#28283d':'#b2cad9');pearl.addColorStop(.84,black?'#5f486e':'#c7aac8');pearl.addColorStop(1,black?'#10182b':'#8885aa');g.fillStyle=pearl;g.strokeStyle=black?'#7a8a9f':'#e9e1e7';g.lineWidth=.8;g.beginPath();g.arc(0,1,21,0,Math.PI*2);g.fill();g.stroke();g.fillStyle=black?'#d1e4dc88':'#ffffffbb';g.beginPath();g.ellipse(-7,-7,7,3,-.6,0,Math.PI*2);g.fill();}g.restore();
}
var detailsFoodDraw=drawFood;drawFood=function(f,time){if(f.type==='giantpearl'){paintClam(ctx,f.x,f.y,.55,true,false);return;}detailsFoodDraw(f,time);};
var detailsWorld=drawExpeditionWorld;drawExpeditionWorld=function(time){detailsWorld(time);var margin=400;EMPTY_OYSTERS.forEach(function(o){if(Math.abs(o.x-cam.x)<W/(2*cam.z)+100&&Math.abs(o.y-cam.y)<H/(2*cam.z)+100)paintClam(ctx,o.x,o.y,.28,false,true);});if(giantClamReachable(460)&&Math.abs(GIANT_CLAM.x-cam.x)<W/(2*cam.z)+300&&Math.abs(GIANT_CLAM.y-cam.y)<H/(2*cam.z)+300)paintClam(ctx,GIANT_CLAM.x,GIANT_CLAM.artY??GIANT_CLAM.y,1.4,true,GIANT_CLAM.claimed);};
var detailsUpdate=update;update=function(dt){detailsUpdate(dt);if(gameState!=='playing'||!player.alive)return;if(!GIANT_CLAM.claimed&&giantClamReachable(Math.min(122,player.size*.45+62))){GIANT_CLAM.claimed=true;score+=500;player.hunger=Math.min(100,player.hunger+6);var before=player.size;player.size=Math.min(CONF.P_MAX_SIZE,player.size+3);ensurePlayerSprite();unlockFoodGuide('giantpearl');addPopup(player.x,player.y-45,'黑珍珠 +500 · 体长 +'+(player.size-before).toFixed(1),'#c5b5ef',true);}};
var detailsGuide=buildGuideEntries;buildGuideEntries=function(){var entries=detailsGuide();entries.forEach(function(e){if(e.food==='giantpearl')e.lines=['蓝潮陆架隐藏砗磲 · 黑色虹彩珍珠','积分 +500 · 体长 +3 · 饱食 +6','每局仅一颗 · 不会按时间刷新','拾取后留下张开的砗磲'];if(e.spec&&e.spec.n==='海鳗')e.lines[2]='同体型扑咬 -20 饱食 · 更大个体可吞食你';});return entries;};
var BACKGROUND_SHELLS=[];
var bakeShellScenery=bakeBackgrounds;bakeBackgrounds=async function(){await bakeShellScenery();await bootYield();BACKGROUND_SHELLS=[];for(var x=1900;x<19000;x+=790){var y=shallowGround(x);if(y!==null&&!plantTouchesIce({x:x,y:y}))BACKGROUND_SHELLS.push({x:x,y:y-3,s:.17+(Math.floor(x/790)%3)*.045});}var assets=[['普通白珍珠贝',false,false],['空贝壳',false,true],['秘境砗磲与黑珍珠',true,false],['领取后的砗磲',true,true]];assets.forEach(function(d){var c=document.createElement('canvas');c.width=480;c.height=300;c.logicalWidth=160;c.logicalHeight=100;var g=c.getContext('2d');g.scale(3,3);paintClam(g,80,d[1]?54:52,d[1]?.9:1,d[1],d[2]);DECOR_CATALOGUE.push({name:d[0],kind:'贝类',region:d[1]?'第二层蓝潮陆架秘境':'浅海岩床',canvas:c,width:160,height:100,note:d[1]?'固定位置 · 黑珍珠每局仅一颗':'贝壳与珍珠来自同一贝类'});});};
var shellWorldDraw=drawExpeditionWorld;drawExpeditionWorld=function(time){shellWorldDraw(time);BACKGROUND_SHELLS.forEach(function(o){if(Math.abs(o.x-cam.x)<W/(2*cam.z)+100&&Math.abs(o.y-cam.y)<H/(2*cam.z)+100)paintClam(ctx,o.x,o.y,o.s,false,true);});};
