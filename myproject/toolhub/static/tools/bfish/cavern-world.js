/* Authored cavern back walls and rooted ceiling life. */
var AIR_WALL_ART=null,AIR_WALL_RECT=null,ICE_CAVERN=null,ICE_AIR={x:23900,y:170,r:270,rx:560,ry:1000,waterline:155},CEILING_DECORS=[];
var NATURAL_CAVERN_REARS=[];
// Only hand-authored cavities register a rear. Never infer this from all
// carved pixels, an enclosing rectangle, the discovery system or labels.
function addCavernRearPaths(rock,paths){
 if(!rock)return;
 var specs=rock.cavernRearPaths||(rock.cavernRearPaths=[]);
 for(var path of paths)if(path.p.length&&path.r>0)specs.push(path);
}
function addCavernRearCuts(rock,count){
 var paths=[];
 for(var j=0;j<count;j+=5){
  var v=rock.caves,a=[rock.ax+v[j],rock.ay+v[j+1]],b=[rock.ax+v[j+2],rock.ay+v[j+3]];
  paths.push({p:[a,b],r:v[j+4]});
 }
 addCavernRearPaths(rock,paths);
}
async function bakeNaturalCavernRear(r){
 var margin=36,grid=448,pieces=[],cells=new Map(),
     left=r.wx1,right=r.wx0,top=r.wy1,bottom=r.wy0;
 for(var spec of r.cavernRearPaths)for(var i=0;i<Math.max(1,spec.p.length-1);i++){
  var a=spec.p[i],b=spec.p[i+1]||a,pad=spec.r+margin;
  var l=Math.max(r.wx0,Math.min(a[0],b[0])-pad),rt=Math.min(r.wx1,Math.max(a[0],b[0])+pad),
      t=Math.max(r.wy0,Math.min(a[1],b[1])-pad),bt=Math.min(r.wy1,Math.max(a[1],b[1])+pad);
  if(l>=rt||t>=bt)continue;
  var dx=b[0]-a[0],dy=b[1]-a[1],piece=[a[0],a[1],dx,dy,1/(dx*dx+dy*dy||1),pad];
  pieces.push(piece);left=Math.min(left,l);right=Math.max(right,rt);top=Math.min(top,t);bottom=Math.max(bottom,bt);
  for(var gy=Math.floor(t/grid);gy<=Math.floor(bt/grid);gy++)for(var gx=Math.floor(l/grid);gx<=Math.floor(rt/grid);gx++){
   var key=gy*1024+gx,bin=cells.get(key);if(!bin)cells.set(key,bin=[]);bin.push(piece);
  }
 }
 if(!pieces.length)return;
 var w=right-left,h=bottom-top;
 // Complex galleries span many world units. Their distant textures are
 // intentionally low-frequency; cap each host's raster to ~0.9 MiB.
 var step=Math.max(7,Math.sqrt(w*h/220000)),c=newCanvas(Math.ceil(w/step),Math.ceil(h/step)),g=c.getContext('2d'),
     im=g.createImageData(c.width,c.height),base=Object.assign({},r,{caves:[],rectCuts:[]}),
     tint=[0,0,0],valid=false;
 for(var y=0;y<c.height;y++){
  if(y&&y%24===0)await bootYield();
  var wy=top+(y+.5)*h/c.height,gy=Math.floor(wy/grid);
  for(var x=0;x<c.width;x++){
   var wx=left+(x+.5)*w/c.width,bin=cells.get(gy*1024+Math.floor(wx/grid)),depth=0;
   if(!bin)continue;
   for(var seg of bin){
    var rx=wx-seg[0],ry=wy-seg[1],u=clamp((rx*seg[2]+ry*seg[3])*seg[4],0,1);
    depth=Math.max(depth,seg[5]-Math.hypot(rx-u*seg[2],ry-u*seg[3]));
   }
   if(depth<=0)continue;
   var inward=-rkField(base,wx-r.ax,wy-r.ay);
   if(inward<=5)continue;
   var lip=oceanEase(5,Math.min(230,110+depth),inward),alpha=lip*oceanEase(0,85,depth)*.965;
   var bed=wy*.018+wx*.0018+Math.sin(wx*.0033)*1.65+Math.sin(wx*.008)*.37,
       vein=Math.sin(bed*(r.ice?1.98:2.52)+Math.sin(wx*.021)),
       slope=Math.sin(bed*.71)*.018+Math.sin(bed)*.028+vein*.014,
       seam=Math.max(0,.055-Math.abs(Math.sin(wx*.0087-wy*(r.ice?.013:.0035)+Math.sin(wy*.015))))*1.05,
       tone=geologyTint(r,wx,wy,tint),light=(r.ice?.44:.415)+slope+seam+.075*(1-lip),
       i=4*(y*c.width+x);
   if(r.ice){
    // Large, slanted translucent prisms. Keep fracture detail cool and
    // subtler than the foreground ice lip, so it doesn't look collidable.
    var u=(wx+wy*.63)/320,v=(wy-wx*.17)/240,col=Math.floor(u),row=Math.floor(v);
    var fu=u-col,fv=v-row,diag=fu+fv,face=diag<1?0:1,seed=Math.sin(col*5.31+row*7.71+face*1.69);
    var edge=Math.min(fu,1-fu,fv,1-fv,Math.abs(diag-1)*.74);
    var fault=(1-oceanEase(.013,.07,edge))*(.52+.48*Math.sin(wx*.006-wy*.005));
    var prism=seed*.051+(face?.028:-.012),frost=Math.max(0,vein-.54)*.053;
    im.data[i]=tone[0]*(light+prism*.62)+4+fault*6+frost*36;
    im.data[i+1]=tone[1]*(light+prism)+10+fault*15+frost*67;
    im.data[i+2]=tone[2]*(light+prism*.87)+16+fault*17+frost*84;
   }else{
    im.data[i]=tone[0]*light+1;im.data[i+1]=tone[1]*light+6;im.data[i+2]=tone[2]*light+11;
   }
   im.data[i+3]=Math.round(255*alpha*(r.ice?.96:1));valid=true;
  }
 }
 if(valid){g.putImageData(im,0,0);NATURAL_CAVERN_REARS.push({name:r.name,left,top,right,bottom,c});}
}
function drawNaturalCavernRears(l,t,right,bottom){
 for(var p of NATURAL_CAVERN_REARS)if(p.left<right&&p.right>l&&p.top<bottom&&p.bottom>t)
  ctx.drawImage(p.c,p.left,p.top,p.right-p.left,p.bottom-p.top);
}
var terrainBeforeCaverns=RK_init;RK_init=function(){var oldDen=DEN_DEFS.findIndex(d=>d.id==='ice-secret');if(oldDen>=0)DEN_DEFS.splice(oldDen,1);terrainBeforeCaverns();var cap=RK_list.find(r=>r.name==='冰冠主冰盖');if(cap){carvePath(cap,[[23580,145],[23700,115],[23800,165],[23920,110],[24020,140],[24140,105],[24280,180]],75);carvePath(cap,[[23600,260],[23780,280],[23960,250],[24100,300],[24250,250]],100);[[23680,135,23680,260],[23920,110,23920,250],[24130,120,24130,290]].forEach(p=>carvePath(cap,[[p[0],p[1]],[p[2],p[3]]],90));carvePath(cap,[[23900,1260],[23960,760],[23830,480],[23940,310]],135);cap.airPocket=ICE_AIR;rkBake(cap);}
 ICE_CAVERN={name:'冰海淹没冰洞',ax:25500,ay:2600,blobs:[-450,-1000,520,350,-820,590],boxes:[0,0,1390,840,240],caves:[],k:90,z:3,tint:[133,184,205],ice:true,hang:false};carvePath(ICE_CAVERN,[[23800,2600],[24450,2670],[24800,2500],[25200,2680],[25850,2640],[26350,2780],[27000,2600]],210);carvePath(ICE_CAVERN,[[24600,2600],[24800,2100],[25350,1940],[26000,2090],[26550,2250]],175);carvePath(ICE_CAVERN,[[24900,2500],[25100,2230],[25500,2340],[25850,2110]],200);carvePath(ICE_CAVERN,[[24800,2700],[25000,3100],[25500,3220],[26100,3020],[26400,2780]],180);carvePath(ICE_CAVERN,[[25500,3200],[25600,3700]],190);carvePath(ICE_CAVERN,[[23600,1800],[24200,1830],[24500,1800],[24800,2100]],210);carvePath(ICE_CAVERN,[[26100,3020],[26280,3070],[26320,3270],[26540,3250]],95);carvePath(ICE_CAVERN,[[26460,3260],[26600,3210],[26710,3270]],125);addCavernRearCuts(ICE_CAVERN,ICE_CAVERN.caves.length);rkBake(ICE_CAVERN);RK_list.push(ICE_CAVERN);DEN_DEFS.push({id:'ice-secret',name:'冰下隐湾',x:26570,y:3250,entry:[26100,3020],r:145,min:34,size:28,iceDen:true,rock:ICE_CAVERN});var lower=RK_list.find(r=>r.name==='冰下多层洞窟');if(lower){carvePath(lower,[[26100,3020],[26280,3070],[26320,3270],[26540,3250]],95);carvePath(lower,[[26460,3260],[26600,3210],[26710,3270]],125);carvePath(lower,[[25500,3200],[25600,3750],[25600,4250],[25000,4800]],210);rkBake(lower);}
};
function isInsideIceCave(x,y){for(var i=0;i<RK_list.length;i++){var r=RK_list[i];if(!r.ice||r.iceberg||r.name==='冰冠主冰盖'||x<r.wx0-30||x>r.wx1+30||y<r.wy0-30||y>r.wy1+30)continue;var base=Object.assign({},r,{caves:[]});if(rkField(base,x-r.ax,y-r.ay)<40)return true;}return false;}
// Authored architecture registers its own interior artwork in ruins-art.js.
function decorateCavernRear(r,l,t,right,bottom){}
// World-space scenic lighting. Sample the existing cave shape once per terrain rebuild.
var CAVE_LIGHT_ANCHORS={
 '西部大陆岬角':[[1910,2400]]
};
var CAVE_LIGHT_CACHE=new WeakMap(),CAVE_BEAM_TEXTURE=null;
function caveBeamTexture(){
 if(CAVE_BEAM_TEXTURE)return CAVE_BEAM_TEXTURE;
 var c=newCanvas(256,256),g=c.getContext('2d'),im=g.createImageData(256,256);
 for(var y=0;y<256;y++){
  var v=y/255,center=90+38*v,half=17+95*v,attenuation=.43*Math.pow(1-v,.65)+.045;
  for(var x=0;x<256;x++){
   var d=Math.abs((x-center)/half),a=clamp((1-d)/.72,0,1),i=(y*256+x)*4;
   im.data[i]=170;im.data[i+1]=229;im.data[i+2]=236;
   im.data[i+3]=Math.round(255*attenuation*a*a*(3-2*a));
  }
 }
 g.putImageData(im,0,0);
 CAVE_BEAM_TEXTURE=c;
 return c;
}
function caveLightBoundary(r,x,y,dir){
 var open=y;
 for(var span=12;span<=780;span+=12){
  var probe=y+span*dir;
  if(rkField(r,x-r.ax,probe-r.ay)<=0){
   for(var i=0;i<6;i++){
    var mid=(open+probe)*.5;
    if(rkField(r,x-r.ax,mid-r.ay)>0)open=mid;else probe=mid;
   }
   return open;
  }
  open=probe;
 }
 return null;
}
function caveLightsFor(r){
 if(CAVE_LIGHT_CACHE.has(r))return CAVE_LIGHT_CACHE.get(r);
 var lights=[];
 for(var p of CAVE_LIGHT_ANCHORS[r.name]||[]){
  var x=p[0],y=p[1],topX=x-38;
  if(rkField(r,x-r.ax,y-r.ay)<30||rkField(r,topX-r.ax,y-r.ay)<30)continue;
  var top=caveLightBoundary(r,topX,y,-1),floor=caveLightBoundary(r,x,y,1);
  var left=caveLightBoundary(r,x-62,y,1),right=caveLightBoundary(r,x+62,y,1);
  if(top===null||floor===null||left===null||right===null||floor-top<180||
     Math.abs(left-floor)>65||Math.abs(right-floor)>65)continue;
  lights.push({x:x,topX:topX,top:top,floor:floor,slope:(right-left)/124});
 }
 CAVE_LIGHT_CACHE.set(r,lights);
 return lights;
}
function drawCaveLights(r,l,t,right,bottom){
 if(!Object.prototype.hasOwnProperty.call(CAVE_LIGHT_ANCHORS,r.name))return;
 for(var s of caveLightsFor(r)){
  if(s.x+140<l||s.x-160>right||s.top>bottom||s.floor+30<t)continue;
  var height=s.floor-s.top,bed=s.floor-13;
  ctx.save();
  ctx.drawImage(caveBeamTexture(),s.x-128,s.top-10,256,height+24);
  ctx.translate(s.x,bed);
  ctx.rotate(Math.atan(s.slope));
  ctx.scale(1,.19);
  var sand=ctx.createRadialGradient(0,0,0,0,0,108);
  sand.addColorStop(0,'rgba(213,206,158,.65)');
  sand.addColorStop(.45,'rgba(176,174,135,.40)');
  sand.addColorStop(1,'rgba(159,176,144,0)');
  ctx.fillStyle=sand;
  ctx.fillRect(-108,-108,216,216);
  var u=(player.y-s.top)/height;
  if((gameState==='playing'||gameState==='paused')&&player.alive&&u>0&&u<1){
   var beamX=s.topX+(s.x-s.topX)*u;
   var halfW=15+79*u,edge=1-Math.abs(player.x-beamX)/halfW;
   if(edge>0){
    var offset=(player.x-beamX)/halfW*70;
    var size=clamp(player.size*.86+12,18,40);
    ctx.translate(offset,-19);
    if(fishMirrored(player,player.angle))ctx.scale(-1,1);
    ctx.globalAlpha=.68*Math.min(1,edge*3)*(.45+.55*u);
    ctx.fillStyle='#0c222d';
    ctx.beginPath();
    ctx.moveTo(-size*.45,0);
    ctx.lineTo(-size*.95,-size*.49);
    ctx.lineTo(-size*.88,size*.43);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(0,0,size*.59,size*.36,0,0,Math.PI*2);
    ctx.fill();
   }
  }
  ctx.restore();
 }
}
// Negative space in a rock field may be an open inlet, not a room. Never
// fill its bounding hull or a through-route just because it has carve data.
function drawCavernRearWalls(){
 var l=cam.x-W/(2*cam.z)-100,right=cam.x+W/(2*cam.z)+100,t=cam.y-H/(2*cam.z)-100,b=cam.y+H/(2*cam.z)+100;
 ctx.save();drawNaturalCavernRears(l,t,right,b);drawShaftRears(l,t,right,b);
 for(var r of RK_list){
  if(r.wx1<l||r.wx0>right||r.wy1<t||r.wy0>b)continue;
  drawCaveLights(r,l,t,right,b);
  var rooms=r===LOST_REALMS.temple?LOST_REALMS.rooms.slice(0,6):r===LOST_REALMS.mine?LOST_REALMS.mineRooms.slice(0,3):null;
  if(!rooms)continue;
  var visible=rooms.filter(q=>q[0]+q[2]>l&&q[0]-q[2]<right&&q[1]+q[3]>t&&q[1]-q[3]<b);
  if(!visible.length)continue;
  ctx.save();ctx.beginPath();
  for(var q of visible)ctx.roundRect(q[0]-q[2],q[1]-q[3],q[2]*2,q[3]*2,q[4]||36);
  ctx.clip();decorateCavernRear(r,l,t,right,b);ctx.restore();
 }
 if(AIR_WALL_ART&&AIR_WALL_RECT.x<right&&AIR_WALL_RECT.x+AIR_WALL_RECT.w>l&&AIR_WALL_RECT.y<b&&AIR_WALL_RECT.y+AIR_WALL_RECT.h>t)
  ctx.drawImage(AIR_WALL_ART,AIR_WALL_RECT.x,AIR_WALL_RECT.y,AIR_WALL_RECT.w,AIR_WALL_RECT.h);
 ctx.restore();
}
var reliefBeforeCaverns=drawOceanRelief;drawOceanRelief=function(time){reliefBeforeCaverns(time);drawCavernRearWalls();};
function paintCeilingCluster(g,kind){if(kind==='rock'||kind==='ice'){g.fillStyle=kind==='ice'?'#a4d0df':'#546875';g.strokeStyle=kind==='ice'?'#d8edf1':'#879b9f';g.lineWidth=1;for(var i=0;i<5;i++){var x=17+i*21,len=35+(i*31)%85;g.beginPath();g.moveTo(x-13,1);g.lineTo(x+14,2);g.lineTo(x+8,len*.6);g.lineTo(x-2,len);g.lineTo(x-10,len*.45);g.closePath();g.fill();g.stroke();g.strokeStyle=kind==='ice'?'#e2f4f5aa':'#b2c0b744';g.beginPath();g.moveTo(x-2,3);g.lineTo(x-2,len-5);g.stroke();}}else{g.save();g.translate(0,160);g.scale(1,-1);if(kind==='warm')paintBranchCoral(g,19,true,false);else if(kind==='cold')paintColdCoral(g,23);else if(kind==='sponge')paintGlassSponge(g,25);else paintAnemone(g,8);g.restore();}}
var bakeBeforeCaverns=bakeBackgrounds;bakeBackgrounds=async function(){await bakeBeforeCaverns();await bootYield();NATURAL_CAVERN_REARS.length=0;for(var r of RK_list)if(r.cavernRearPaths)await bakeNaturalCavernRear(r);CEILING_DECORS=[];var assets={};[['rock','顶壁倒挂岩簇','shelf'],['warm','浅海垂枝珊瑚','shallow'],['cold','冷水垂生珊瑚','deep'],['sponge','悬挂玻璃海绵','deep'],['anemone','顶壁海葵','shelf'],['ice','冰洞冰锥','ice']].forEach(function(d){var c=decorCanvas(72,108,g=>paintCeilingCluster(g,d[0]));assets[d[0]]=c;DECOR_CATALOGUE.push({name:d[1],kind:'倒挂装饰',zone:d[2],region:'岩体下表面',canvas:c,width:72,height:108,note:'根部固定在实际顶壁轮廓 · 向下延伸'});});
 RK_list.forEach(function(r,ri){if(r.ship||r.seamJoin||r.iceberg||r.w<800)return;for(var x=r.wx0+140,col=0;x<r.wx1-120;x+=560,col++){var previous=rkField(r,x-r.ax,r.wy0-r.ay),last=-1000;for(var y=Math.max(80,r.wy0+90);y<Math.min(CONF.WORLD_H-100,r.wy1);y+=90){var d=rkField(r,x-r.ax,y-r.ay);if(previous<0&&d>=0&&y-last>250){var lo=y-90,hi=y;for(var k=0;k<9;k++){var mid=(lo+hi)/2;if(rkField(r,x-r.ax,mid-r.ay)<0)lo=mid;else hi=mid;}if(!rkInside(x,hi+28,10)){var kind=(r.ice||isInsideIceCave(x,hi))?'ice':y<3900?['warm','rock','anemone'][(col+ri)%3]:['cold','sponge','rock','anemone'][(col+ri)%4];CEILING_DECORS.push({surfaceRef:r,x:x,y:hi-3,sprite:assets[kind],w:55+(col%3)*17,h:75+(col%4)*25});last=y;}}previous=d;}}});
 var cap=RK_list.find(r=>r.name==='冰冠主冰盖'),airCrop=Object.assign({},cap,{ox:ICE_AIR.x-cap.ax-520,oy:-160,w:1040,h:920});AIR_WALL_ART=cavernRearPixels(airCrop,832,736);
 var ag=AIR_WALL_ART.getContext('2d');ag.save();ag.scale(832,736);
 ag.globalCompositeOperation='destination-in';var mask=ag.createRadialGradient(.5,.42,.2,.5,.42,.48);
 mask.addColorStop(0,'#000');mask.addColorStop(1,'transparent');ag.fillStyle=mask;ag.fillRect(0,0,1,1);ag.restore();
 AIR_WALL_RECT={x:cap.ax+airCrop.ox,y:cap.ay+airCrop.oy,w:airCrop.w,h:airCrop.h};
 [['淹没冰洞后壁与通道',ICE_CAVERN],['冰盖空气夹层',Object.assign({},RK_list.find(r=>r.name==='冰冠主冰盖'),{ox:ICE_AIR.x-23900-460,oy:-90,w:920,h:760})]].forEach(function(d){var r=d[1],c=caveSectionArt(r,555,Math.round(555*r.h/r.w));DECOR_CATALOGUE.push({name:d[0],kind:'洞穴剖面',zone:'ice',region:'冰冠海域',canvas:c,width:r.w,height:r.h,note:d[0].includes('空气')?'冰盖内有独立空气层与水面 · 下方水下通道进入':'真实冰体洞腔 · 左右入口与向下支路 · 后壁不透明'});});
};
var worldBeforeCeilings=drawExpeditionWorld;drawExpeditionWorld=function(time){worldBeforeCeilings(time);ctx.save();ctx.globalAlpha=1;for(var i=0;i<CEILING_DECORS.length;i++){var p=CEILING_DECORS[i];if(Math.abs(p.x-cam.x)>W/(2*cam.z)+100||p.y>cam.y+H/(2*cam.z)+50||p.y+p.h<cam.y-H/(2*cam.z)-50)continue;ctx.save();ctx.translate(p.x,p.y);ctx.rotate(p.surfaceAngle||0);ctx.drawImage(p.sprite,-p.w/2,0,p.w,p.h);ctx.restore();}ctx.restore();};

// Back-wall lips follow the same warped outer field as the visible shelf.
function drawIceRearDetail(r,l,t,right,bottom){ctx.save();ctx.translate(r.ax,r.ay);ctx.clip(r.rearUnderlay);ctx.translate(-r.ax,-r.ay);for(var row=Math.floor(t/340);row<=bottom/340;row++)for(var col=Math.floor(l/440);col<=right/440;col++){var x=col*440,y=row*340,seed=Math.abs(col*13+row*31),shift=Math.sin(seed)*90;ctx.fillStyle=seed%2?'#add9e424':'#204e731c';ctx.beginPath();ctx.moveTo(x-100,y+shift);ctx.lineTo(x+260,y-160);ctx.lineTo(x+430,y+90);ctx.lineTo(x+60,y+250);ctx.closePath();ctx.fill();ctx.strokeStyle='#c2e8ef80';ctx.lineWidth=2.4;ctx.beginPath();ctx.moveTo(x-80,y-130);ctx.lineTo(x+90,y-40+shift);ctx.lineTo(x+160,y+70);ctx.lineTo(x+330,y+160);ctx.stroke();ctx.strokeStyle='#d9f0ef44';ctx.lineWidth=1.1;ctx.beginPath();ctx.moveTo(x+160,y+70);ctx.lineTo(x+120,y+170);ctx.lineTo(x+180,y+230);ctx.moveTo(x+90,y-40+shift);ctx.lineTo(x+260,y-100);ctx.stroke();}ctx.restore();}
function exactShelfRear(r,fallback){var base=Object.assign({},r,{caves:[],rectCuts:[]}),top=[],bottom=[];
 for(var x=r.ox;x<=r.ox+r.w;x+=40){var hits=[];for(var y=r.oy;y<=r.oy+r.h;y+=60)if(rkField(base,x,y)<0)hits.push(y);if(!hits.length)continue;
 var lo=hits[0]-60,hi=hits[0];for(var j=0;j<9;j++){var m=(lo+hi)/2;if(rkField(base,x,m)<0)hi=m;else lo=m;}top.push([x,(lo+hi)/2]);lo=hits[hits.length-1];hi=lo+60;for(var j=0;j<9;j++){var m=(lo+hi)/2;if(rkField(base,x,m)<0)lo=m;else hi=m;}bottom.push([x,(lo+hi)/2]);
 }if(!top.length)return fallback;var path=new Path2D();top.forEach((v,i)=>i?path.lineTo(v[0],v[1]):path.moveTo(v[0],v[1]));bottom.reverse().forEach(v=>path.lineTo(v[0],v[1]));path.closePath();return path;}
