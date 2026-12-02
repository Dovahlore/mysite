/* Flooded mining district gameplay: three nonlethal moving obstacles and
   an optional shell reward in the sump. All effects are game-only. */
'use strict';
var MINE_FLOATERS=[
 {x:1750,y:7035,rx:48,ry:42,phase:.55,r:32,cool:0},
 {x:3115,y:7150,rx:39,ry:54,phase:2.1,r:33,cool:0},
 {x:2670,y:7550,rx:62,ry:35,phase:4.2,r:34,cool:0}
];
var mineHazardsTime=0;
var MINE_CLAM={x:0,y:0,artY:0,claimed:false};
GUIDE_FOOD_HABITAT.giantpearl='隐秘洞穴与沉没矿区';
var entriesBeforeMineSump=buildGuideEntries;
buildGuideEntries=function(){
 var entries=entriesBeforeMineSump();
 for(var e of entries)if(e.food==='giantpearl')e.lines=[
  '隐秘洞穴与沉没矿区 · 黑色虹彩珍珠',
  '取得后增加积分、体长和饱食 · 奖励视地点而异',
  '每处每局仅一颗 · 不会按时间刷新','拾取后留下张开的砗磲'
 ];
 return entries;
};
var terrainBeforeMineSump=RK_init;
RK_init=function(){
 terrainBeforeMineSump();
 var q=MINE_DEPTHS.chamber,m=MINE_DEPTHS.rock,compare=m&&surfaceBands(m,q[0]).find(y=>y>q[1]+105&&y<q[1]+MINE_DEPTHS.radius+38);
 MINE_CLAM.x=q[0];MINE_CLAM.y=Number.isFinite(compare)?compare-105:q[1];
 MINE_CLAM.artY=Number.isFinite(compare)?compare-76:MINE_CLAM.y;
};
var resetBeforeMineHazards=resetGame;
resetGame=function(){resetBeforeMineHazards();mineHazardsTime=0;MINE_CLAM.claimed=false;for(var h of MINE_FLOATERS)h.cool=0;};
function mineFloaterPosition(h,time){
 var a=time*.67+h.phase;
 return [h.x+Math.cos(a)*h.rx,h.y+Math.sin(a*1.13)*h.ry];
}
function mineClamReachable(range){
 var c=MINE_CLAM;
 return dist2(player.x,player.y,c.x,c.y)<range*range&&denSightline(player.x,player.y,c.x,c.y,14,2);
}
var updateBeforeMineHazards=update;
update=function(dt){
 updateBeforeMineHazards(dt);
 if(gameState!=='playing'||!player.alive)return;
 if(!MINE_CLAM.claimed&&mineClamReachable(Math.min(118,player.size*.45+58))){
  MINE_CLAM.claimed=true;var before=player.size;
  score+=350;player.hunger=Math.min(100,player.hunger+5);
  player.size=Math.min(CONF.P_MAX_SIZE,player.size+1.5);
  ensurePlayerSprite();unlockFoodGuide('giantpearl');
  addPopup(player.x,player.y-42,'矿井黑珍珠 +350 · 体长 +'+(player.size-before).toFixed(1),'#c5b5ef',true);
 }
 mineHazardsTime+=dt;
 for(var h of MINE_FLOATERS){
  h.cool=Math.max(0,h.cool-dt);
  if(h.cool||player.spawnProt>0||player.invulnTimer>0)continue;
  var p=mineFloaterPosition(h,mineHazardsTime),touch=h.r+player.size*.30;
  if(dist2(player.x,player.y,p[0],p[1])>touch*touch||!denSightline(p[0],p[1],player.x,player.y,17,1))continue;
  h.cool=2.6;
  hurtEnvironment('碰到浮雷',14);
  emitRipple(p[0],p[1],88);
 }
};
var sceneBeforeMineHazards=drawExpeditionWorld;
drawExpeditionWorld=function(time){
 sceneBeforeMineHazards(time);
 var l=W/(2*cam.z)+104,t=H/(2*cam.z)+104;
 if(Math.abs(MINE_CLAM.x-cam.x)<l&&Math.abs(MINE_CLAM.y-cam.y)<t&&mineClamReachable(440))
  paintClam(ctx,MINE_CLAM.x,MINE_CLAM.artY,1.34,true,MINE_CLAM.claimed);
 for(var h of MINE_FLOATERS){
  var p=mineFloaterPosition(h,mineHazardsTime);
  if(Math.abs(p[0]-cam.x)>l||Math.abs(p[1]-cam.y)>t)continue;
  var active=h.cool===0,pl=.6+.3*Math.sin(mineHazardsTime*3.2+h.phase);
  ctx.save();ctx.translate(p[0],p[1]);ctx.rotate(.12*Math.sin(mineHazardsTime+h.phase));
  for(var j=0;j<8;j++){
   ctx.save();ctx.rotate(j*Math.PI/4);ctx.fillStyle='#3f454b';ctx.strokeStyle='#777469';ctx.lineWidth=2;
   ctx.beginPath();ctx.roundRect(-4,-36,8,16,3);ctx.fill();ctx.stroke();ctx.restore();
  }
  var g=ctx.createRadialGradient(-8,-11,2,0,0,27);
  g.addColorStop(0,'#6c6856');g.addColorStop(.62,'#4e4b42');g.addColorStop(1,'#262b31');
  ctx.fillStyle=g;ctx.strokeStyle='#818478';ctx.lineWidth=2.5;ctx.beginPath();ctx.arc(0,0,25,0,Math.PI*2);ctx.fill();ctx.stroke();
  ctx.strokeStyle='#b5a072';ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(-18,2);ctx.quadraticCurveTo(2,14,20,2);ctx.stroke();
  ctx.globalAlpha=active?pl:.28;ctx.fillStyle=active?'#eeae6d':'#52646e';ctx.beginPath();ctx.arc(-5,-10,4,0,Math.PI*2);ctx.fill();
  if(!active){ctx.globalAlpha=Math.min(.7,h.cool/2.6);ctx.strokeStyle='#d8ab72';ctx.beginPath();ctx.arc(0,0,28+(2.6-h.cool)*17,0,Math.PI*2);ctx.stroke();}
  ctx.restore();
 }
};
