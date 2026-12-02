/* A few protected green turtles, each swimming a verified shallow-water loop. */
var greenTurtleSpec={n:'绿海龟',sMin:37,sMax:51,spd:54,ry:.72,shape:'oval',c1:'#758957',c2:'#c6c298',c3:'#25483d',pat:'none',tail:'none',bio:[0,0,0,0],passive:true,neutralWildlife:true};
SPECIES.push(greenTurtleSpec);
var GREEN_TURTLE_HABITATS=[
 {size:39,loop:[[5480,1100],[5800,1030],[6190,1180],[6290,1400],[6020,1570],[5620,1510],[5340,1320]]},
 {size:46,loop:[[12130,550],[12450,480],[12840,630],[12940,850],[12670,1020],[12270,960],[11990,770]]},
 {size:51,loop:[[17630,4600],[17950,4530],[18340,4680],[18440,4900],[18170,5070],[17770,5010],[17490,4820]]}
],greenTurtleClock=0;
function greenTurtlePoint(h,phase){
 var l=h.loop,i=Math.floor(phase),t=phase-i,n=l.length,a=l[(i+n-1)%n],b=l[i%n],c=l[(i+1)%n],d=l[(i+2)%n];
 function cat(k){return b[k]+.5*t*((c[k]-a[k])+t*((2*a[k]-5*b[k]+4*c[k]-d[k])+t*(3*b[k]-a[k]-3*c[k]+d[k])));}
 return [cat(0),cat(1)];
}
function prepareGreenTurtleHabitats(){
 GREEN_TURTLE_HABITATS.forEach(function(h){
  h.ok=true;
  for(var u=0;u<h.loop.length;u+=.025){
   var p=greenTurtlePoint(h,u);
   if(p[1]<140||p[1]>=6900||oceanRegion(p[0],p[1])===1||rkInside(p[0],p[1],96)){h.ok=false;break;}
  }
 });
}
var greenTurtleBeforeReset=resetGame;
resetGame=function(){greenTurtleBeforeReset();prepareGreenTurtleHabitats();greenTurtleClock=1;};
function syncGreenTurtles(){
 var hw=W/(2*cam.z)+115,hh=H/(2*cam.z)+115;
 GREEN_TURTLE_HABITATS.forEach(function(h,i){
  if(!h.ok||player.y>=6900||fishes.some(f=>!f.dead&&f.spec===greenTurtleSpec&&f.turtleHabitat===h))return;
  var p=h.loop[0];if(dist2(p[0],p[1],player.x,player.y)>2900**2)return;
  var j=h.loop.findIndex(q=>Math.abs(q[0]-cam.x)>hw||Math.abs(q[1]-cam.y)>hh);
  if(j<0)return;
  var f=fishPool.length?fishPool.pop():newFish(),q=h.loop[j],next=h.loop[(j+1)%h.loop.length];
  initHabitatFish(f,greenTurtleSpec,q[0],q[1],h.size);
  f.turtleHabitat=h;f.turtlePhase=j;f.angle=Math.atan2(next[1]-q[1],next[0]-q[0]);f.tailPhase=i*1.8;fishes.push(f);
 });
}
var greenTurtleBeforeUpdate=update;
update=function(dt){
 greenTurtleBeforeUpdate(dt);if(gameState!=='playing'||!player.alive)return;
 greenTurtleClock+=dt;if(greenTurtleClock>=.65){greenTurtleClock=0;syncGreenTurtles();}
};
var greenTurtleBeforeFish=updateFish;
updateFish=function(f,dt){
 if(f.spec!==greenTurtleSpec){greenTurtleBeforeFish(f,dt);return;}
 var h=f.turtleHabitat,u=f.turtlePhase,here=greenTurtlePoint(h,u),ahead=greenTurtlePoint(h,(u+.01)%h.loop.length);
 var speed=greenTurtleSpec.spd*(.86+.14*Math.cos(f.tailPhase));
 var step=dt*speed*.01/Math.max(.1,Math.hypot(ahead[0]-here[0],ahead[1]-here[1]));
 f.turtlePhase=(u+step)%h.loop.length;
 var p=greenTurtlePoint(h,f.turtlePhase);f.x=p[0];f.y=p[1];
 f.angle=lerpAngle(f.angle,Math.atan2(ahead[1]-here[1],ahead[0]-here[0]),1-Math.exp(-dt*2.8));f.tailPhase+=dt*2.2;
 if(dist2(f.x,f.y,player.x,player.y)<230**2&&fishCanSeePlayer(f))unlockGuideRecord('fish:'+greenTurtleSpec.n,greenTurtleSpec.n);
};
function paintGreenTurtle(g,x,y,size,angle,phase){
 g.save();g.translate(x,y);g.scale(size,size);
 // Keep the carapace dorsal-up; limit pitch independently of swim direction.
 var right=Math.cos(angle)>=0,pitch=Math.atan2(Math.sin(angle),Math.abs(Math.cos(angle)));
 g.rotate(clamp(pitch,-.73,.73)*(right?1:-1));g.scale(right?1:-1,1);
 function ellipse(x,y,rx,ry,turn,fill){g.fillStyle=fill;g.beginPath();g.ellipse(x,y,rx,ry,turn,0,Math.PI*2);g.fill();}
 function flipper(px,py,stroke,near,front){
  g.save();g.translate(px,py);g.rotate(stroke);g.fillStyle=near?'#587d65':'#375b55';
  g.strokeStyle=near?'#9ca989':'#74938a';g.lineWidth=.033;g.beginPath();g.moveTo(.11,-.18);
  g.bezierCurveTo(.46,-.16,.22,front?.62:.35,-.39,front?1.05:.57);
  g.quadraticCurveTo(-.66,front?1.24:.73,-.58,front?.85:.37);
  g.quadraticCurveTo(-.58,.26,-.21,-.12);g.closePath();g.fill();g.stroke();
  if(near){g.strokeStyle='#a4ad8266';g.lineWidth=.023;for(var k=0;k<3;k++){
   g.beginPath();g.moveTo(-.3+k*.09,.26+k*.12);g.lineTo(-.05-k*.035,.34+k*.12);g.stroke();
  }}g.restore();
 }
 var flap=Math.sin(phase);
 flipper(.50,.18,-.39+flap*.37,false,true);flipper(-.78,.29,-.48-flap*.19,false,false);
 ellipse(-1.04,.25,.34,.118,-.13,'#497263');
 ellipse(.87,.055,.48,.234,-.15,'#779779');
 ellipse(1.19,-.075,.345,.262,-.16,'#8cac87');
 ellipse(1.437,-.005,.09,.085,.03,'#a7af85');
 g.strokeStyle='#486b57';g.lineWidth=.026;g.beginPath();g.moveTo(1.19,.075);g.quadraticCurveTo(1.37,.112,1.51,.011);g.stroke();
 [[1.06,-.07],[1.16,-.236],[1.32,-.235],[1.14,.09],[1.29,.105],[1.38,-.14]].forEach(p=>ellipse(p[0],p[1],.038,.032,.2,'#4a725c'));
 ellipse(1.333,-.135,.062,.07,0,'#132932');ellipse(1.353,-.165,.018,.018,0,'#e9eac5');
 ellipse(-.065,.22,1.01,.36,.026,'#bbc39a');
 var shell=g.createLinearGradient(0,-.77,0,.42);shell.addColorStop(0,'#b6a06c');shell.addColorStop(.38,'#7c8657');shell.addColorStop(1,'#3b6750');
 g.fillStyle=shell;g.beginPath();g.moveTo(-1.19,.13);g.bezierCurveTo(-1.07,-.52,-.64,-.76,-.11,-.76);g.bezierCurveTo(.52,-.79,.86,-.47,1.02,.052);g.quadraticCurveTo(.4,.49,-.69,.37);g.quadraticCurveTo(-.99,.32,-1.19,.13);g.closePath();
 g.fill();g.strokeStyle='#c6ba8890';g.lineWidth=.035;g.stroke();g.save();g.clip();
 g.strokeStyle='#394936ac';g.lineWidth=.032;
 [[-.79,-.54,-.6,-.34,-.65,-.06,-.92,.13,-1.17,.04],[-.65,-.06,-.33,.04,-.16,.34],[-.6,-.34,-.29,-.5,.001,-.41,.18,-.13,.03,.1,-.33,.04],[-.29,-.5,-.25,-.8],[.001,-.41,.31,-.56,.41,-.81],[.31,-.56,.55,-.31,.51,-.06,.18,-.13],[.55,-.31,.87,-.27],[.51,-.06,.77,.09,.61,.33],[.03,.1,.3,.29,.3,.48],[-1.22,.13,-.92,.235,-.6,.28,-.33,.31,.05,.33,.52,.275,1.05,.08]].forEach(function(q){
  g.beginPath();g.moveTo(q[0],q[1]);for(var i=2;i<q.length;i+=2)g.lineTo(q[i],q[i+1]);g.stroke();
 });g.restore();
 flipper(-.69,.25,.26-.20*flap,true,false);flipper(.46,.22,.38+.31*flap,true,true);
 g.restore();
}
var drawBeforeGreenTurtle=drawFishSprite;
drawFishSprite=function(f,x,y,size,a,phase,inflate,isPlayer,time){
 if(!isPlayer&&f.spec===greenTurtleSpec){paintGreenTurtle(ctx,x,y,ctx.canvas===canvas?size:size*.84,a,phase);return;}
 drawBeforeGreenTurtle(f,x,y,size,a,phase,inflate,isPlayer,time);
};
var guideBeforeGreenTurtle=buildGuideEntries;
buildGuideEntries=function(){
 var entries=guideBeforeGreenTurtle(),e=entries.find(v=>v.spec===greenTurtleSpec);
 if(e){e.type='wildlife';e.edible=false;e.lines=['第 1–2 层 · 温暖、开阔水域少量出现','海洋爬行动物 · 有橄榄色甲壳和宽鳍肢','不会攻击，也不能吞食','靠近观察即可解锁'];}
 return entries;
};
var greenTurtleFilter=document.createElement('button');
greenTurtleFilter.className='t-btn';greenTurtleFilter.dataset.filter='wildlife';greenTurtleFilter.textContent='观察生物';
greenTurtleFilter.setAttribute('aria-pressed','false');greenTurtleFilter.onclick=function(){
 el('t-guide-filter').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b===greenTurtleFilter)));
 renderGuideCards('wildlife');
};
el('t-guide-filter').appendChild(greenTurtleFilter);
