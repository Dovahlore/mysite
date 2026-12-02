/* A growing orca and a layered regional food web; append species to preserve guide save keys. */
function orcaBitePose(elapsed){
 // Fast gape, deliberate close and a softer throat pulse as the fish is swallowed.
 var t=elapsed??.34, rising=clamp(t/.075,0,1), closing=clamp((t-.075)/.12,0,1);
 return {open:rising*(1-closing*closing*(3-2*closing)), swallow:Math.sin(Math.PI*clamp((t-.15)/.19,0,1))};
}
// Animate the head's actual outer contour around a shared jaw hinge.
// The recess between the lips is negative space, not a painted mouth decal.
function orcaJawPoint(x,y,c,s){
 var dx=x-.66,dy=y-.11;
 return [.66+dx*c-dy*s,.11+dx*s+dy*c];
}
function paintOrca(g,s,phase,biteAge,power){
 g.save();g.scale(s,s);
 var age=clamp((s-10)/100,0,1),wag=Math.sin(phase)*(.13+.25*(power||0)),bite=orcaBitePose(biteAge);

 g.save();g.translate(-.91,.02);g.rotate(wag);g.fillStyle='#1a303e';g.beginPath();g.moveTo(.05,-.06);g.bezierCurveTo(-.15,-.12,-.28,-.3,-.53,-.3);g.quadraticCurveTo(-.48,-.1,-.29,.02);g.quadraticCurveTo(-.5,.13,-.55,.29);g.bezierCurveTo(-.28,.28,-.16,.1,.05,.08);g.closePath();g.fill();g.restore();
 g.fillStyle='#1a2c3a';g.strokeStyle='#728b97';g.lineWidth=.012;g.beginPath();g.moveTo(-.35,-.29);g.bezierCurveTo(-.24,-.55,-.17,-(.72+age*.35),-.04,-(.78+age*.35));g.quadraticCurveTo(.03,-.61,.22,-.34);g.closePath();g.fill();g.stroke();
 var skin=g.createLinearGradient(0,-.45,0,.48);skin.addColorStop(0,'#496374');skin.addColorStop(.3,'#172c3a');skin.addColorStop(.7,'#0e202b');skin.addColorStop(1,'#2c4754');
 var open=bite.open,upperTilt=-.24*open,lowerTilt=.67*open,
     uc=Math.cos(upperTilt),us=Math.sin(upperTilt),lc=Math.cos(lowerTilt),ls=Math.sin(lowerTilt);
 var upperNose=orcaJawPoint(1.01,-.16,uc,us),upperCurve=orcaJawPoint(1.087,-.055,uc,us),
     upperLip=orcaJawPoint(1.0611,.0598,uc,us),upperInside=orcaJawPoint(.86,.14,uc,us),
     lowerLip=orcaJawPoint(1.0611,.0598,lc,ls),lowerInside=orcaJawPoint(.86,.14,lc,ls),
     lowerCurve=orcaJawPoint(1.05,.109,lc,ls),chin=orcaJawPoint(1.02,.16,lc,ls),
     throat=orcaJawPoint(.8,.43,lc,ls);
 g.fillStyle=skin;g.strokeStyle='#6e8b96';g.beginPath();g.moveTo(-1.01,.01);
 g.bezierCurveTo(-.62,-.13,-.69,-.38,-.21,-.42);
 g.bezierCurveTo(.29,-.48,.83,-.39,...upperNose);
 g.quadraticCurveTo(...upperCurve,...upperLip);
 if(open>.001){
  g.quadraticCurveTo(...upperInside,.66,.11);
  g.quadraticCurveTo(...lowerInside,...lowerLip);
 }
 g.quadraticCurveTo(...lowerCurve,...chin);
 g.bezierCurveTo(...throat,.12,.46,-.31,.28);
 g.quadraticCurveTo(-.7,.1,-1.01,.01);g.closePath();g.fill();g.stroke();
 // The white jaw and belly marking stay inside the moving silhouette.
 g.save();g.clip();
 var whiteTip=orcaJawPoint(1.03,.095,lc,ls),whiteFront=orcaJawPoint(.73,.1,lc,ls),
     whiteChin=orcaJawPoint(1.03,.16,lc,ls),whiteThroat=orcaJawPoint(.87,.37+.055*bite.swallow,lc,ls);
 g.fillStyle='#e5efea';g.beginPath();g.moveTo(...whiteTip);
 g.bezierCurveTo(...whiteFront,.63,.29,.21,.26);
 g.bezierCurveTo(-.02,.23,-.13,.14,-.34,.13);
 g.quadraticCurveTo(-.24,.34,.04,.36);
 g.bezierCurveTo(.43,.45,...whiteThroat,...whiteChin);g.closePath();g.fill();
 if(open>.001){
  g.strokeStyle='#b2c4c1';g.lineWidth=.018;g.beginPath();g.moveTo(.69,.122);
  g.quadraticCurveTo(...lowerInside,...lowerLip);g.stroke();
 }
 g.restore();
 g.fillStyle='#bccdcc';g.beginPath();g.ellipse(-.25,-.3,.21,.08,-.13,0,Math.PI*2);g.fill();
 g.fillStyle='#f0f6ec';g.beginPath();g.ellipse(.57,-.18,.19,.087,-.26,0,Math.PI*2);g.fill();g.fillStyle='#071722';g.beginPath();g.ellipse(.78,-.13,.032,.025,-.1,0,Math.PI*2);g.fill();g.fillStyle='#d6eff0';g.beginPath();g.arc(.79,-.14,.009,0,Math.PI*2);g.fill();
 g.fillStyle='#172e3c';g.strokeStyle='#73909a';g.beginPath();g.moveTo(.18,.15);g.bezierCurveTo(.18,.43,-.06,.76,-.32,.7);g.quadraticCurveTo(-.28,.41,-.12,.18);g.closePath();g.fill();g.stroke();g.strokeStyle='#071b27';g.lineWidth=.018;if(open<=.001){g.beginPath();g.moveTo(1.02,.07);g.quadraticCurveTo(.86,.14,.66,.11);g.stroke();}g.strokeStyle='#b7d0d34d';g.lineWidth=.018;g.beginPath();g.moveTo(-.58,-.19);g.bezierCurveTo(-.28,-.4,.36,-.4,.74,-.26);g.stroke();g.restore();}
PLAYER_SPEC={n:'虎鲸',shape:'orca',ry:.46,c1:'#1e3543',c2:'#edf5e9',c3:'#10232f',pat:'orca',tail:'flukes'};
bakePlayerSprites=function(R){var c=newCanvas(720,520),g=c.getContext('2d');g.translate(360,300);paintOrca(g,200,0);return {body:c,tail:newCanvas(2,2),bakeR:256,tailAmp:.12,tailX:-.9,tailLen:1};};
var spritesBeforeOrca=bakeAllSprites;bakeAllSprites=function(){spritesBeforeOrca();SP.playerGlow=makeGlowSprite(90,'rgba(114,200,211,.2)');};
var drawBeforeOrca=drawFishSprite;drawFishSprite=function(f,x,y,s,a,t,inflate,isPlayer,time){if(!isPlayer){drawBeforeOrca(f,x,y,s,a,t,inflate,isPlayer,time);return;}ctx.save();ctx.translate(x,y);ctx.rotate(a);if(fishMirrored(player,a))ctx.scale(1,-1);paintOrca(ctx,s,t,player.biteAge,player.swimSprint);ctx.restore();};
var WEB_ADDITIONS=[];
function addWebFish(name,min,max,speed,ry,colors,kind,regions,aggr){var sp=oceanSpecies(name,min,max,speed,ry>.5?'tall':'slim',ry,colors,'none',regions,{webKind:kind,aggr:aggr||0,schooling:min<26});sp.bio=[0,0,0,0];WEB_ADDITIONS.push(sp);FISH_MEAL_PROFILES[name]=[min<20?.85:1.1,min<20?.95:1.15];regions.forEach(r=>REGIONS[r].indices.push(SPECIES.indexOf(sp)));return sp;}
var anthiasSpec=addWebFish('金线花鮨',7,13,70,.5,['#df8a9f','#f6d3bc','#9d4e80'],'anthias',[0,2]);
var cardinalSpec=addWebFish('银带天竺鲷',10,18,62,.52,['#b8a9b3','#f0e8d8','#5c506e'],'cardinal',[0,2]);
var fusilierSpec=addWebFish('蓝黄梅鲷',18,29,103,.36,['#548ead','#e0e8d9','#315c85'],'fusilier',[0,2]);
var bigeyeSpec=addWebFish('大眼鲷',23,38,77,.62,['#c57978','#f1c7b4','#8c465f'],'bigeye',[2]);
var snapperSpec=addWebFish('红鳍笛鲷',31,49,92,.48,['#c68578','#e9d2b3','#9c4d58'],'snapper',[2],.3);
var amberjackSpec=addWebFish('高体鰤',45,73,119,.4,['#7b999b','#e2e8d7','#416472'],'amberjack',[2],.45);
var cobiaSpec=addWebFish('军曹鱼',56,88,100,.32,['#786f60','#e3dbbf','#383f45'],'cobia',[2],.45);
var wahooSpec=addWebFish('棘鰆',58,84,155,.25,['#5085a4','#dcebe7','#244a71'],'wahoo',[2],.6);
var whitingSpec=addWebFish('蓝鳕',24,43,88,.37,['#749bac','#e6e9df','#405d78'],'whiting',[3,5],.12);
FISH_BITE_DAMAGE['红鳍笛鲷']=17;FISH_BITE_DAMAGE['高体鰤']=20;FISH_BITE_DAMAGE['军曹鱼']=22;FISH_BITE_DAMAGE['棘鰆']=24;FISH_BITE_DAMAGE['蓝鳕']=16;
var bodyBeforeWebArt=bakeFishBody;bakeFishBody=function(g,sp,R){if(!sp.webKind){bodyBeforeWebArt(g,sp,R);return;}g.save();g.scale(R,R);var ry=sp.ry,kind=sp.webKind,point=kind==='wahoo'?1.15:1;
 var fin=g.createLinearGradient(0,-ry*1.7,0,ry*1.45);fin.addColorStop(0,sp.c1);fin.addColorStop(.45,sp.c3);fin.addColorStop(1,sp.c1);g.fillStyle=fin;g.strokeStyle=sp.c2+'99';g.lineWidth=.012;
 g.beginPath();g.moveTo(-.67,-ry*.65);g.bezierCurveTo(-.54,-ry*1.48,-.15,-ry*(kind==='cobia'?1.12:1.65),.38,-ry*.65);g.closePath();g.fill();g.stroke();g.save();g.clip();g.strokeStyle=sp.c2+'77';g.lineWidth=.009;for(var j=0;j<8;j++){var u=j/8;g.beginPath();g.moveTo(-.57+u*.88,-ry*.62);g.lineTo(-.47+u*.7,-ry*(1.12+.28*Math.sin(u*3.14)));g.stroke();}g.restore();
 g.fillStyle=fin;g.beginPath();g.moveTo(-.1,ry*.6);g.quadraticCurveTo(-.26,ry*1.34,-.42,ry*1.4);g.quadraticCurveTo(.15,ry*1.25,.4,ry*.6);g.closePath();g.fill();g.stroke();
 var grad=g.createLinearGradient(0,-ry,0,ry);grad.addColorStop(0,sp.c3);grad.addColorStop(.35,sp.c1);grad.addColorStop(.75,sp.c2);grad.addColorStop(1,sp.c1);g.fillStyle=grad;g.beginPath();g.moveTo(-.94,0);g.bezierCurveTo(-.5,-ry*.95,.34,-ry*1.2,point,0);g.bezierCurveTo(.52,ry*.91,-.48,ry*.86,-.94,0);g.closePath();g.fill();g.save();g.clip();
 if(['fusilier','amberjack','anthias'].includes(kind)){g.strokeStyle=kind==='anthias'?'#f8c968':'#e4cf71';g.lineWidth=kind==='fusilier'?.06:.035;g.beginPath();g.moveTo(-.85,-ry*.1);g.quadraticCurveTo(.06,-ry*.15,.86,-ry*.07);g.stroke();}
 if(kind==='cobia'||kind==='cardinal'){g.strokeStyle=sp.c3;g.lineWidth=kind==='cobia'?.09:.055;g.beginPath();g.moveTo(-.9,-ry*.13);g.lineTo(.96,-ry*.13);g.stroke();if(kind==='cardinal'){for(var j=0;j<2;j++){g.beginPath();g.moveTo(-.38+j*.63,-ry);g.lineTo(-.46+j*.63,ry);g.stroke();}}}
 if(kind==='wahoo'){g.strokeStyle='#205785';g.lineWidth=.055;for(var j=0;j<13;j++){g.beginPath();g.moveTo(-.7+j*.12,-ry);g.lineTo(-.65+j*.12,ry*.55);g.stroke();}}if(!['wahoo','cobia','cardinal'].includes(kind)){g.strokeStyle=sp.c2+'33';g.lineWidth=.009;for(var row=-1;row<=1;row++)for(var col=0;col<8;col++){g.beginPath();g.arc(-.65+col*.16+(row%2)*.06,ry*row*.3,.075,-1,1);g.stroke();}}g.strokeStyle='#e7f3e944';g.lineWidth=.012;g.beginPath();g.moveTo(-.67,-ry*.4);g.quadraticCurveTo(.1,-ry*.85,.67,-ry*.4);g.stroke();g.restore();
 var pectoral=g.createLinearGradient(.17,ry*.1,-.27,ry*1.2);pectoral.addColorStop(0,sp.c1);pectoral.addColorStop(1,sp.c3);g.fillStyle=pectoral;g.strokeStyle=sp.c2+'77';g.lineWidth=.011;g.beginPath();g.moveTo(.17,ry*.08);g.bezierCurveTo(.02,ry*.4,-.32,ry*.95,-.29,ry*1.24);g.quadraticCurveTo(-.01,ry*1.07,.22,ry*.34);g.closePath();g.fill();g.stroke();g.save();g.clip();g.strokeStyle=sp.c2+'66';g.lineWidth=.008;for(var j=0;j<5;j++){g.beginPath();g.moveTo(.17,ry*.15);g.lineTo(-.28+j*.085,ry*(1.21-j*.09));g.stroke();}g.restore();g.strokeStyle=sp.c3;g.lineWidth=.018;g.beginPath();g.ellipse(.47,0,.13,ry*.63,0,-1.15,1.2);g.stroke();g.fillStyle='#1c2b3b';g.beginPath();g.arc(.73,-ry*.22,['cardinal','bigeye'].includes(kind)?.115:.068,0,Math.PI*2);g.fill();g.strokeStyle=sp.c2;g.lineWidth=.012;g.stroke();g.fillStyle='#eff8ed';g.beginPath();g.arc(.752,-ry*.26,.022,0,Math.PI*2);g.fill();g.strokeStyle=sp.c3;g.beginPath();g.moveTo(point,0);g.lineTo(.83,ry*.16);g.stroke();g.restore();};
var choiceBeforeCompleteWeb=chooseBeforePopulationBalance;
chooseBeforePopulationBalance=function(x,y,small){var region=oceanRegion(x,y),pool=null;if(region===2){pool=[[anthiasSpec,3],[cardinalSpec,3],[fusilierSpec,4],[bigeyeSpec,3],[snapperSpec,2.5],[amberjackSpec,1.3],[cobiaSpec,1],[wahooSpec,.8],[mackerelSpec,2],[pineconeSpec,1.5],[SPECIES.find(s=>s.n==='石斑鱼'),.65],[cuttleSpec,.65],[SPECIES.find(s=>s.n==='海鳗'),.7],[SPECIES.find(s=>s.shape==='puff'),.6],[SPECIES.find(s=>s.shape==='ray'),.35]];}else if(region===0&&Math.random()<.16)pool=[[anthiasSpec,2],[cardinalSpec,1],[fusilierSpec,.5]];else if((region===3||region===5)&&Math.random()<.22)pool=[[whitingSpec,1]];if(!pool)return choiceBeforeCompleteWeb(x,y,small);var nearby=fishes.filter(f=>!f.dead&&dist2(f.x,f.y,x,y)<2600*2600),sum=0,options=[];pool.forEach(([sp,w])=>{if(!sp||(small&&sp.sMin>=26))return;var tier=tierOf(sp);if(tier>0&&aliveTierCount(tier)>=TIER_CAP[tier])return;w/=1+nearby.filter(f=>f.spec===sp).length*.6;if(w>0){sum+=w;options.push([sp,sum]);}});if(!options.length)return region===2?anthiasSpec:choiceBeforeCompleteWeb(x,y,small);var n=Math.random()*sum;return options.find(e=>n<e[1])[0];};
var initBeforeShoalClear=initHabitatFish;initHabitatFish=function(f,sp,x,y,size){initBeforeShoalClear(f,sp,x,y,size);f.shoal=null;return f;};
var guideBeforeCompleteWeb=buildGuideEntries;buildGuideEntries=function(){var entries=guideBeforeCompleteWeb();entries.forEach(e=>{if(e.spec&&e.spec.webKind)e.lines[3]=(e.spec.schooling?'小群聚合、同步转向 · 遇捕食者散开':e.spec.aggr?'分散巡游 · 扑咬 -'+fishBiteDamage({spec:e.spec})+' 饱食':'陆架岩礁的中型猎物');});return entries;};

STAGES=['幼鲸','小虎鲸','青年虎鲸','成年虎鲸','巨型虎鲸','海洋霸主'];
if(el('t-description'))el('t-description').innerHTML='从一只幼年虎鲸，到深海的传奇。<br>追逐鱼群，探索礁洞，记录失落信标。';
ecologyPopulationTarget=function(x,y){var target=y<3200?128:y<6900?Math.round(78-(y-3200)/3700*14):y<10600?Math.round(44-(y-6900)/3700*10):Math.round(28-(y-10600)/5200*6),region=oceanRegion(x,y);return Math.round(target*(region===1?.75:region===4?.75:1));};
