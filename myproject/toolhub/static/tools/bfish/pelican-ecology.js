/* Surface predator: rare brown pelican. Sighting, plunge, grab and surface
   recovery happen in the same simulation used by ordinary play and captures. */
var pelicanSpec={n:'褐鹈鹕',sMin:35,sMax:49,spd:165,ry:.55,shape:'bird',c1:'#967e65',c2:'#e5d7bf',c3:'#504f4c',pat:'none',tail:'none',bio:[0,0,0,0],bird:true,divingBird:true,pelican:true,nativeSize:true,neutralWildlife:true};
SPECIES.push(pelicanSpec);
function createPelican(x,y,size,dir){
 var f=fishPool.length?fishPool.pop():newFish();initHabitatFish(f,pelicanSpec,x,y,size);
 f.birdState='glide';f.birdTimer=1;f.birdDir=dir;f.birdHomeY=y;f.birdPrey=null;f.birdCaught=0;f.angle=dir>0?0:Math.PI;f.vx=dir*145;f.vy=0;
 f.born=survivalTime;fishes.push(f);return f;
}
function pelicanTarget(f){
 var best=null,score=Infinity;
 for(var p of fishes){
  if(p.dead||p.spec.bird||p.spec.neutralWildlife||p.size>f.size*.55)continue;
  var wy=SF_waveY(p.x,survivalTime),dx=p.x-f.x,dy=p.y-wy;
  if(dy< -70||dy>160||Math.abs(dx)>540||rkInside(p.x,wy+65,24))continue;
  var d=Math.abs(dx)+Math.max(0,dy)*1.7+(p.spec.flying?0:190);
  if(d<score){best=p;score=d;}
 }
 return best;
}
function updatePelican(f,dt){
 if(canRecycleFish(f)){f.dead=true;return;}
 var wy=SF_waveY(f.x,survivalTime),before=f.y-wy;
 f.birdTimer-=dt;f.tailPhase+=dt*(f.birdState==='dive'?2.1:5.7);
 if(f.birdState==='glide'){
  f.vx=f.birdDir*142;f.vy=(f.birdHomeY+Math.sin(survivalTime*.8+f.hx)*16-f.y)*1.6;
  if(f.birdTimer<=0){
   var p=pelicanTarget(f);f.birdTimer=.44;
   if(p){f.birdPrey=p;f.birdState='bank';f.birdTimer=.38;f.birdStart=survivalTime;f.birdDir=p.x>f.x?1:-1;}
  }
 }else if(f.birdState==='bank'){
  f.vx*=Math.exp(-dt*4);f.vy=-55;
  if(f.birdTimer<=0){f.birdState='dive';f.birdTimer=1.45;}
 }else if(f.birdState==='dive'){
  var p=f.birdPrey,live=p&&!p.dead&&Math.abs(p.x-f.x)<650&&p.y<SF_waveY(p.x,survivalTime)+185;
  var mx=live?p.x+clamp((p.vx||0)*.12,-27,27):f.x+42*f.birdDir;
  var my=live?Math.max(SF_waveY(p.x,survivalTime)+66,p.y+10):wy+100;
  var a=Math.atan2(my-f.y,mx-f.x),rate=before>0?285:505;
  f.vx=Math.cos(a)*rate;f.vy=Math.sin(a)*rate;
  if(live&&before>=5&&dist2(f.x,f.y,p.x,p.y)<(f.size*.95+p.size*.55)**2){
   p.dead=true;f.birdCaught++;f.birdPrey=null;f.birdState='bob';f.birdTimer=.74;
  }else if(f.birdTimer<=0||(!live&&before>82)){
   f.birdPrey=null;f.birdState='bob';f.birdTimer=.57;
  }
 }else if(f.birdState==='bob'){
  f.vx=f.birdDir*30;f.vy=(wy-10-f.y)*5.2;
  if(f.birdTimer<=0){f.birdState='lift';f.birdTimer=1.3;emitRipple(f.x,wy,52);}
 }else{
  f.vx=f.birdDir*151;f.vy=-172;
  if(f.y<=f.birdHomeY||f.birdTimer<=0){f.birdState='glide';f.birdTimer=5;}
 }
 f.x+=f.vx*dt;f.y+=f.vy*dt;
 if(f.x<430||f.x>18900){f.x=clamp(f.x,430,18900);f.birdDir*=-1;}
 if(before<0&&f.y>=SF_waveY(f.x,survivalTime)+2){emitRipple(f.x,wy,92);emitParticles(f.x,wy,16,0);}
 rkCollide(f,false);
 if(Math.abs(f.vx)>12&&f.birdState==='dive')f.birdDir=f.vx>0?1:-1;
 var desired=f.birdState==='dive'?Math.atan2(Math.max(0,f.vy),Math.max(28,Math.abs(f.vx))):f.birdState==='lift'?-.36:f.birdState==='bank'?-.18:0;
 f.angle=lerpAngle(f.angle,desired,1-Math.exp(-dt*9));
 if(dist2(player.x,player.y,f.x,f.y)<225**2&&fishCanSeePlayer(f))unlockGuideRecord('fish:'+pelicanSpec.n,pelicanSpec.n);
}
var beforePelicanFish=updateFish;
updateFish=function(f,dt){if(f.spec===pelicanSpec){updatePelican(f,dt);return;}beforePelicanFish(f,dt);};
var pelicanTick=0,beforePelicanUpdate=update;
update=function(dt){
 beforePelicanUpdate(dt);if(gameState!=='playing'||!player.alive)return;
 pelicanTick+=dt;if(pelicanTick<3.2)return;pelicanTick=0;
 if(player.y>320||player.x>17500||fishes.some(f=>!f.dead&&f.spec===pelicanSpec))return;
 var hw=W/(2*cam.z),dir=player.x>CONF.WORLD_W*.5?-1:1,x=player.x+dir*(hw+180),y=-rand(185,235);
 if(x<460||x>18500||rkInside(x,0,30))return;
 createPelican(x,y,rand(40,48),-dir);
};
var beforePelicanReset=resetGame;
resetGame=function(){beforePelicanReset();pelicanTick=0;};
function paintPelican(g,x,y,s,a,t,f){
 g.save();g.translate(x,y);g.scale(s*(f.birdDir<0?-1:1),s);g.rotate(a||0);
 var tuck=f.birdState==='dive',phase=t||0;
 function oval(x,y,rx,ry,ang,col){g.beginPath();g.ellipse(x,y,rx,ry,ang,0,Math.PI*2);g.fillStyle=col;g.fill();}
 function path(points,col){g.beginPath();points.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));g.closePath();g.fillStyle=col;g.fill();}
 var flap=tuck?.10:Math.sin(phase)*.45;
 path([[-.88,.06],[-1.5,.08],[-1.33,-.19],[-.87,-.22]],'#544e49');
 g.fillStyle='#73675d';g.beginPath();g.moveTo(.28,-.04);g.bezierCurveTo(-.36,-.42,-.63,-.83-flap,-1.70,-.76-flap);g.quadraticCurveTo(-1.20,-.15,-.44,.13);g.closePath();g.fill();
 oval(-.33,.04,.84,.38,.035,'#988571');oval(-.26,.16,.73,.2,.02,'#beb299');
 g.strokeStyle='#ebdfc1';g.lineWidth=.28;g.lineCap='round';g.beginPath();g.moveTo(.30,.06);g.quadraticCurveTo(.72,.10,.76,-.36);g.stroke();
 oval(.85,-.38,.32,.25,0,'#e8dec4');
 g.fillStyle=f.birdState==='bob'&&f.birdCaught?'#bca55a':'#cfb774';
 g.beginPath();g.moveTo(.97,-.41);g.lineTo(2.06,-.25);g.quadraticCurveTo(1.54,.06,1.03,-.20);g.closePath();g.fill();
 g.strokeStyle='#b4865d';g.lineWidth=.06;g.beginPath();g.moveTo(1.00,-.41);g.lineTo(2.05,-.25);g.stroke();
 oval(.98,-.46,.052,.046,0,'#293031');
 var spread=tuck?.13:.62+flap;
 g.fillStyle='#85705d';g.strokeStyle='#ac9b80';g.lineWidth=.024;g.beginPath();g.moveTo(.34,-.06);
 g.bezierCurveTo(-.19,spread*.67,-.79,spread,-1.74,spread+.12);
 g.quadraticCurveTo(-1.18,spread+.40,-.42,.32);g.lineTo(-.02,.18);g.closePath();g.fill();g.stroke();
 g.strokeStyle='#c5b09687';g.lineWidth=.021;for(var i=0;i<5;i++){g.beginPath();g.moveTo(-.22-i*.06,.16+i*.02);g.lineTo(-.62-i*.17,.26+spread*.4+i*.047);g.stroke();}
 g.restore();
}
var paintBeforePelican=drawFishSprite;
drawFishSprite=function(f,x,y,s,a,t,inflate,isPlayer,time){
 if(!isPlayer&&f.spec===pelicanSpec){paintPelican(ctx,x,y,s,a,t,f);return;}
 paintBeforePelican(f,x,y,s,a,t,inflate,isPlayer,time);
};
var guideBeforePelican=buildGuideEntries;
buildGuideEntries=function(){
 var entries=guideBeforePelican(),row=entries.find(e=>e.spec===pelicanSpec);
 if(row){row.type='wildlife';row.edible=false;row.lines=['浪尖附近 · 少量在暖海滑翔','长喙与喉囊 · 俯冲入水捕捉小鱼','偏好靠近水面的飞鱼 · 捕获后浮回水面','不会攻击玩家 · 近距离观察解锁'];}
 return entries;
};
