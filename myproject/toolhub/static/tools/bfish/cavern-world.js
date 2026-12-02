/* Authored cavern back walls and rooted ceiling life. */
var ICE_CAVERN=null,ICE_AIR={x:23900,y:170,r:270,rx:560,ry:1000,waterline:155},CEILING_DECORS=[];
var NATURAL_CAVERN_REARS=[];
var AUTHORED_CAVERN_REARS=[];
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
async function bakeNaturalCavernRear(r,detail){
 var margin=52,grid=448,pieces=[],cells=new Map(),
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
 if(detail){left=Math.max(left,detail.x0);right=Math.min(right,detail.x1);top=Math.max(top,detail.y0);bottom=Math.min(bottom,detail.y1);}
 var w=right-left,h=bottom-top;if(w<=0||h<=0)return;
 // Tight caverns retain one readable field; very large exterior hosts
 // keep a hard density cap and use scoped detail layers at close views.
 var coarsePointer=typeof matchMedia==='function'&&matchMedia('(pointer: coarse)').matches,
     step=detail?Math.max(1.15,Math.sqrt(w*h/1000000)):Math.max(coarsePointer?5.8:4.8,Math.sqrt(w*h/(coarsePointer?250000:310000))),c=newCanvas(Math.ceil(w/step),Math.ceil(h/step)),g=c.getContext('2d'),
     im=g.createImageData(c.width,c.height),base=Object.assign({},r,{caves:[],rectCuts:[]}),
     tint=[0,0,0],rear=[0,0,0],grainBuffer=[0,0,0],valid=false,deadline=performance.now()+10;
 for(var y=0;y<c.height;y++){
  if(y&&(!detail?y%24===0:performance.now()>=deadline)){await bootYield();deadline=performance.now()+10;}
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
   var lip=oceanEase(6,Math.min(118,62+depth),inward),alpha=lip*oceanEase(0,36,depth);
   var bed=wy*.018+wx*.0018+Math.sin(wx*.0033)*1.65+Math.sin(wx*.008)*.37,
       vein=Math.sin(bed*(r.ice?1.98:2.52)+Math.sin(wx*.021)),
       slope=Math.sin(bed*.71)*.018+Math.sin(bed)*.028+vein*.014,
       seam=Math.max(0,.055-Math.abs(Math.sin(wx*.0087-wy*(r.ice?.013:.0035)+Math.sin(wy*.015))))*1.05,
       tone=geologyTint(r,wx,wy,tint),light=(r.ice?.44:.415)+slope+seam+.075*(1-lip),
       i=4*(y*c.width+x);
   if(r.cavernRearTheme==='ice-crown'){
    // Compressed ice flows in arcuate strata; restrained seams read as
    // fractures along a rear cliff, not planar triangles or a second lip.
    var bending=(wy+123*Math.sin(wx*.00171)+33*Math.sin(wx*.0041+wy*.0034))/176,
        layer=bending-Math.floor(bending),crest=(1-oceanEase(.018,.112,layer))*.8,
        compression=(1-oceanEase(.012,.057,Math.abs(layer-.51)))*oceanEase(-.6,.68,Math.sin(wx*.0062+wy*.0017)),
        fold=Math.sin(bending*2*Math.PI)*.075,
        crack=(1-oceanEase(.02,.09,Math.abs(Math.sin(wx*.0129-wy*.009+Math.sin(wy*.021)*.25))))*
              oceanEase(.38,.94,Math.sin(wx*.0029+wy*.008))*lip,
        glacial=.35+fold+crest*.09+compression*.062+crack*.055;
    im.data[i]=tone[0]*glacial+2+crack*7;
    im.data[i+1]=tone[1]*glacial+7+compression*11+crack*13;
    im.data[i+2]=tone[2]*glacial+15+compression*20+crack*18;
   }else if(r.ice){
    // Large, slanted prisms on a solid ice background. Keep fracture detail cool and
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
   if(r.cavernRearTheme==='coral-bone'){
    // Curved fossil ribs sit within the authored rear, never in the mouth or collision layer.
    var rhythm=(wx-8920+Math.sin(wy*.0023)*124+Math.sin(wy*.009)*9)/273,
        ribX=rhythm-Math.round(rhythm),
        ribBand=(1-oceanEase(.027,.102,Math.abs(ribX)))*oceanEase(.03,.68,Math.sin(wy*.0037+Math.floor(rhythm+.5)*1.77)),
        buried=(1-oceanEase(.035,.16,Math.abs(ribX+.07)))*.61,
        west=oceanEase(8350,8900,wx)*(1-oceanEase(10500,11300,wx))*lip,
        grain=.76+Math.sin(wx*.053+wy*.079)*.24,
        fossil=ribBand*west*grain,shade=buried*west*(1-ribBand);
    im.data[i]+=fossil*34-shade*12;im.data[i+1]+=fossil*24-shade*10;im.data[i+2]+=fossil*22-shade*7;
   }else if(r.cavernRearTheme==='kelp-basalt'){
    var bend=wx+Math.sin(wy*.0028)*101+Math.sin(wy*.013)*11,
        foliation=(1-oceanEase(.07,.28,Math.abs(Math.sin(bend*.0122+Math.sin(wy*.004)*.29))))*lip,
        algae=foliation*oceanEase(.26,.95,Math.sin(wy*.0103+wx*.0039));
    im.data[i]+=foliation*4;im.data[i+1]+=foliation*8+algae*15;im.data[i+2]+=foliation*9+algae*13;
   }
   if(detail){
    // Fade over the coarser version only within the same SDF aperture,
    // so this local lens never has a rectangular texture boundary.
    var inset=Math.min(wx-detail.x0,detail.x1-wx,wy-detail.y0,detail.y1-wy);
    alpha*=oceanEase(0,92,inset);
    var frost=(Math.sin(wx*.21+wy*.27)*Math.sin(wy*.178-wx*.061))*(2.25+1.9*(compression||0));
    im.data[i]+=frost*.72;im.data[i+1]+=frost;im.data[i+2]+=frost*1.19;
   }
   cavernMaterialColor(r,null,wx,wy,step,im.data[i],im.data[i+1],im.data[i+2],rear,grainBuffer);
   im.data[i]=rear[0];im.data[i+1]=rear[1];im.data[i+2]=rear[2];
   im.data[i+3]=Math.round(255*alpha);valid=true;
  }
 }
 if(valid){g.putImageData(im,0,0);NATURAL_CAVERN_REARS.push({name:r.name,left,top,right,bottom,c,detail:!!detail});}
}
function drawNaturalCavernRears(l,t,right,bottom){
 for(var p of NATURAL_CAVERN_REARS)if(p.left<right&&p.right>l&&p.top<bottom&&p.bottom>t)
  ctx.drawImage(p.c,p.left,p.top,p.right-p.left,p.bottom-p.top);
}
// The ice-cap and mine reuse the actual carve field, not a radial gradient
// or a room's decorative outline. Extend beneath the lip so antialiasing and
// streamed terrain LOD cannot reveal a strip of open water at a join.
async function bakeAuthoredCavernRear(r,area,theme){
 var left=Math.max(r.wx0,area.x0),right=Math.min(r.wx1,area.x1);
 var top=Math.max(r.wy0,area.y0),bottom=Math.min(r.wy1,area.y1);
 var w=right-left,h=bottom-top;if(w<=0||h<=0)return;
 var step=Math.max(3.1,Math.sqrt(w*h/340000)),c=newCanvas(Math.ceil(w/step),Math.ceil(h/step)),
     g=c.getContext('2d'),im=g.createImageData(c.width,c.height),
     base=Object.assign({},r,{caves:[],rectCuts:[]}),ice=theme==='ice-cap',coral=theme==='coral-shelf',rear=[0,0,0],grainBuffer=[0,0,0],deadline=performance.now()+8;
 for(var y=0;y<c.height;y++){
  if(performance.now()>=deadline){await bootYield();deadline=performance.now()+8;}
  for(var x=0;x<c.width;x++){
   var wx=left+(x+.5)*w/c.width,wy=top+(y+.5)*h/c.height;
   var inward=-rkField(base,wx-r.ax,wy-r.ay);
   if(inward<=3)continue; // A real entrance opens to water outside the original solid.
   var carved=rkField(r,wx-r.ax,wy-r.ay);
   if(carved<=-45)continue;
   var lip=oceanEase(3,ice?61:82,inward),mask=oceanEase(-45,-18,carved);
   var phase=wy*(ice?.026:.021)+wx*.004+Math.sin(wx*.010)*1.15,
       stratum=Math.sin(phase),grain=Math.sin(wx*.093+wy*.112)*Math.sin(wx*.072-wy*.083),
       seam=(1-oceanEase(.034,.145,Math.abs(Math.sin(wx*(ice?.015:.009)-wy*.012+Math.sin(wy*.016)*.6)))),
       tone=stratum*5+grain*2.4+seam*(ice?12:7),i=4*(y*c.width+x);
   if(ice){
    var cellX=Math.floor((wx+wy*.58)/171),cellY=Math.floor((wy-wx*.16)/148),
        facet=Math.sin(cellX*5.8+cellY*7.6)*5.6;
    im.data[i]=57+tone*.62+facet;im.data[i+1]=101+tone+facet;im.data[i+2]=128+tone+facet;
   }else if(coral){
    // Faded warm coral limestone, distinct from both open teal water and
    // the cool gray mine masonry immediately below it.
    var fossil=(1-oceanEase(.054,.14,Math.abs(Math.sin(wx*.0161+wy*.024+Math.sin(wy*.0034)*2.9))));
    im.data[i]=48+tone+fossil*9;im.data[i+1]=55+tone*.83+fossil*6;im.data[i+2]=56+tone*.78+fossil*3;
   }else{
    var ore=seam*oceanEase(.38,.83,Math.sin(wx*.019+wy*.017));
    im.data[i]=45+tone+ore*8;im.data[i+1]=49+tone+ore*19;im.data[i+2]=51+tone+ore*19;
   }
   cavernMaterialColor(r,theme,wx,wy,step,im.data[i],im.data[i+1],im.data[i+2],rear,grainBuffer);
   im.data[i]=rear[0];im.data[i+1]=rear[1];im.data[i+2]=rear[2];
   im.data[i+3]=Math.round(255*mask*lip);
  }
 }
 g.putImageData(im,0,0);AUTHORED_CAVERN_REARS.push({left,top,right,bottom,c,theme});
}

// First-shelf hidden bay and upper mine share one existing flooded shaft.
// The two original rears fade into their individual host lips; in the
// overlap those lips are not entrances. Resolve them as one wall here.
async function bakeCoralMineRearJoin(shelf,mine){
 var coral=AUTHORED_CAVERN_REARS.find(t=>t.theme==='coral-shelf'),ore=AUTHORED_CAVERN_REARS.find(t=>t.theme==='mine');
 if(!coral||!ore||!shelf||!mine)return;
 var left=2310,right=3150,top=4060,bottom=4390,w=right-left,h=bottom-top,
     c=newCanvas(Math.ceil(w/3),Math.ceil(h/3)),g=c.getContext('2d'),im=g.createImageData(c.width,c.height),
     rawShelf=Object.assign({},shelf,{caves:[],rectCuts:[]}),rawMine=Object.assign({},mine,{caves:[],rectCuts:[]}),
     field=(r,x,y)=>rkField(r,x-r.ax,y-r.ay),cutoff=performance.now()+8;
 var sampleA=rearSampler(coral),sampleB=rearSampler(ore);
 function rearSampler(p){
  var w=p.c.width,h=p.c.height,rows=p.c.getContext('2d').getImageData(0,0,w,h).data;
  return function(x,y){
   var a=clamp((x-p.left)*w/(p.right-p.left)-.5,0,w-1),b=clamp((y-p.top)*h/(p.bottom-p.top)-.5,0,h-1);
   var ax=Math.floor(a),bx=Math.min(ax+1,w-1),ay=Math.floor(b),by=Math.min(ay+1,h-1),fx=a-ax,fy=b-ay;
   var out=[0,0,0,0],i0=(ay*w+ax)*4,i1=(ay*w+bx)*4,i2=(by*w+ax)*4,i3=(by*w+bx)*4;
   for(var i=0;i<4;i++)out[i]=lerp(lerp(rows[i0+i],rows[i1+i],fx),lerp(rows[i2+i],rows[i3+i],fx),fy);
   return out;
  };
 }
 for(var iy=0;iy<c.height;iy++){
  if(performance.now()>=cutoff){await bootYield();cutoff=performance.now()+8;}
  for(var ix=0;ix<c.width;ix++){
   var x=left+(ix+.5)*w/c.width,y=top+(iy+.5)*h/c.height,
       s0=field(rawShelf,x,y),m0=field(rawMine,x,y),d0=field(shelf,x,y),d1=field(mine,x,y);
   var burial=-Math.min(s0,m0),route=Math.min(d0-s0,d1-m0);
   // Bury the join only where both surveyed shafts were cut through the
   // original rock. Do not bridge an uncarved surface or open ocean.
   var blend=oceanEase(4065,4132,y)*(1-oceanEase(4300,4380,y)),
       alpha=blend*oceanEase(5,28,burial)*oceanEase(16,60,route)*oceanEase(-42,-5,Math.min(d0,d1));
   if(alpha<=.002)continue;
   var a=sampleA(x,y),b=sampleB(x,y);
   if(a[3]<24){var tmp=sampleA(x,y-70);if(tmp[3]>a[3])a=tmp;}
   if(b[3]<24){tmp=sampleB(x,y+88);if(tmp[3]>b[3])b=tmp;}
   if(a[3]<16&&b[3]<16)continue;
   if(a[3]<16)a=b;else if(b[3]<16)b=a;
   var term=oceanEase(4150,4270,y+7*Math.sin(x*.008)),i=(iy*c.width+ix)*4;
   for(var j=0;j<3;j++)im.data[i+j]=lerp(a[j],b[j],term);
   im.data[i+3]=Math.round(255*alpha);
  }
 }
 g.putImageData(im,0,0);AUTHORED_CAVERN_REARS.push({left,top,right,bottom,c,theme:'coral-mine-join'});
}

var terrainBeforeCaverns=RK_init;RK_init=function(){var oldDen=DEN_DEFS.findIndex(d=>d.id==='ice-secret');if(oldDen>=0)DEN_DEFS.splice(oldDen,1);terrainBeforeCaverns();var cap=RK_list.find(r=>r.name==='冰冠主冰盖');if(cap){carvePath(cap,[[23580,145],[23700,115],[23800,165],[23920,110],[24020,140],[24140,105],[24280,180]],75);carvePath(cap,[[23600,260],[23780,280],[23960,250],[24100,300],[24250,250]],100);[[23680,135,23680,260],[23920,110,23920,250],[24130,120,24130,290]].forEach(p=>carvePath(cap,[[p[0],p[1]],[p[2],p[3]]],90));carvePath(cap,[[23900,1260],[23960,760],[23830,480],[23940,310]],135);cap.airPocket=ICE_AIR;rkBake(cap);}
 ICE_CAVERN={name:'冰海淹没冰洞',ax:25500,ay:2600,blobs:[-450,-1000,520,350,-820,590],boxes:[0,0,1390,840,240],caves:[],k:90,z:3,tint:[133,184,205],ice:true,hang:false};carvePath(ICE_CAVERN,[[23800,2600],[24450,2670],[24800,2500],[25200,2680],[25850,2640],[26350,2780],[27000,2600]],210);carvePath(ICE_CAVERN,[[24600,2600],[24800,2100],[25350,1940],[26000,2090],[26550,2250]],175);carvePath(ICE_CAVERN,[[24900,2500],[25100,2230],[25500,2340],[25850,2110]],200);carvePath(ICE_CAVERN,[[24800,2700],[25000,3100],[25500,3220],[26100,3020],[26400,2780]],180);carvePath(ICE_CAVERN,[[25500,3200],[25600,3700]],190);carvePath(ICE_CAVERN,[[23600,1800],[24200,1830],[24500,1800],[24800,2100]],210);carvePath(ICE_CAVERN,[[26100,3020],[26280,3070],[26320,3270],[26540,3250]],95);carvePath(ICE_CAVERN,[[26460,3260],[26600,3210],[26710,3270]],125);addCavernRearCuts(ICE_CAVERN,ICE_CAVERN.caves.length);rkBake(ICE_CAVERN);RK_list.push(ICE_CAVERN);DEN_DEFS.push({id:'ice-secret',name:'冰下隐湾',x:26570,y:3250,entry:[26100,3020],r:145,min:34,size:28,iceDen:true,rock:ICE_CAVERN});var lower=RK_list.find(r=>r.name==='冰下多层洞窟');if(lower){carvePath(lower,[[26100,3020],[26280,3070],[26320,3270],[26540,3250]],95);carvePath(lower,[[26460,3260],[26600,3210],[26710,3270]],125);carvePath(lower,[[25500,3200],[25600,3750],[25600,4250],[25000,4800]],210);rkBake(lower);}
};
function isInsideIceCave(x,y){for(var i=0;i<RK_list.length;i++){var r=RK_list[i];if(!r.ice||r.iceberg||r.name==='冰冠主冰盖'||x<r.wx0-30||x>r.wx1+30||y<r.wy0-30||y>r.wy1+30)continue;var base=Object.assign({},r,{caves:[]});if(rkField(base,x-r.ax,y-r.ay)<40)return true;}return false;}
// Authored architecture registers its own interior artwork in ruins-art.js.
function decorateCavernRear(r,l,t,right,bottom){}
// Negative space in a rock field may be an open inlet, not a room. Never
// fill its bounding hull or a through-route just because it has carve data.
function drawCavernRearWalls(){
 var l=cam.x-W/(2*cam.z)-100,right=cam.x+W/(2*cam.z)+100,t=cam.y-H/(2*cam.z)-100,b=cam.y+H/(2*cam.z)+100;
 ctx.save();drawNaturalCavernRears(l,t,right,b);drawShaftRears(l,t,right,b);
 for(var p of AUTHORED_CAVERN_REARS)if(p.left<right&&p.right>l&&p.top<b&&p.bottom>t)
  ctx.drawImage(p.c,p.left,p.top,p.right-p.left,p.bottom-p.top);
 for(var r of RK_list){
  if(r.wx1<l||r.wx0>right||r.wy1<t||r.wy0>b)continue;
  var rooms=r===LOST_REALMS.temple?LOST_REALMS.rooms.slice(0,6):r===LOST_REALMS.mine?LOST_REALMS.mineRooms:null;
  if(!rooms)continue;
  var visible=rooms.filter(q=>q[0]+q[2]>l&&q[0]-q[2]<right&&q[1]+q[3]>t&&q[1]-q[3]<b);
  if(!visible.length)continue;
  ctx.save();ctx.beginPath();
  for(var q of visible)ctx.roundRect(q[0]-q[2],q[1]-q[3],q[2]*2,q[3]*2,q[4]||36);
  ctx.clip();decorateCavernRear(r,l,t,right,b);ctx.restore();
 }
 ctx.restore();
}
var reliefBeforeCaverns=drawOceanRelief;drawOceanRelief=function(time){reliefBeforeCaverns(time);drawCavernRearWalls();};
function paintCeilingCluster(g,kind){if(kind==='rock'||kind==='ice'){g.fillStyle=kind==='ice'?'#a4d0df':'#546875';g.strokeStyle=kind==='ice'?'#d8edf1':'#879b9f';g.lineWidth=1;for(var i=0;i<5;i++){var x=17+i*21,len=35+(i*31)%85;g.beginPath();g.moveTo(x-13,1);g.lineTo(x+14,2);g.lineTo(x+8,len*.6);g.lineTo(x-2,len);g.lineTo(x-10,len*.45);g.closePath();g.fill();g.stroke();g.strokeStyle=kind==='ice'?'#e2f4f5aa':'#b2c0b744';g.beginPath();g.moveTo(x-2,3);g.lineTo(x-2,len-5);g.stroke();}}else{g.save();g.translate(0,160);g.scale(1,-1);if(kind==='warm')paintBranchCoral(g,19,true,false);else if(kind==='cold')paintColdCoral(g,23);else if(kind==='sponge')paintGlassSponge(g,25);else paintAnemone(g,8);g.restore();}}
var bakeBeforeCaverns=bakeBackgrounds;bakeBackgrounds=async function(){await bakeBeforeCaverns();await bootYield();NATURAL_CAVERN_REARS.length=0;for(var r of RK_list)if(r.cavernRearPaths)await bakeNaturalCavernRear(r);
 // The ice hall is framed close enough to reveal the atlas texel size.
 // Refine only its real overlapping rear hosts, preserving the lit lip.
 var iceDetail={x0:23660,x1:25340,y0:4030,y1:5160};
 for(var r of RK_list)if(r.cavernRearTheme==='ice-crown'&&r.cavernRearPaths)await bakeNaturalCavernRear(r,iceDetail);
 CEILING_DECORS=[];var assets={};[['rock','顶壁倒挂岩簇','shelf'],['warm','浅海垂枝珊瑚','shallow'],['cold','冷水垂生珊瑚','deep'],['sponge','悬挂玻璃海绵','deep'],['anemone','顶壁海葵','shelf'],['ice','冰洞冰锥','ice']].forEach(function(d){var c=decorCanvas(72,108,g=>paintCeilingCluster(g,d[0]));assets[d[0]]=c;DECOR_CATALOGUE.push({name:d[1],kind:'倒挂装饰',zone:d[2],region:'岩体下表面',canvas:c,width:72,height:108,note:'根部固定在实际顶壁轮廓 · 向下延伸'});});
 RK_list.forEach(function(r,ri){if(r.ship||r.seamJoin||r.iceberg||r.w<800)return;for(var x=r.wx0+140,col=0;x<r.wx1-120;x+=560,col++){var previous=rkField(r,x-r.ax,r.wy0-r.ay),last=-1000;for(var y=Math.max(80,r.wy0+90);y<Math.min(CONF.WORLD_H-100,r.wy1);y+=90){var d=rkField(r,x-r.ax,y-r.ay);if(previous<0&&d>=0&&y-last>250){var lo=y-90,hi=y;for(var k=0;k<9;k++){var mid=(lo+hi)/2;if(rkField(r,x-r.ax,mid-r.ay)<0)lo=mid;else hi=mid;}if(!rkInside(x,hi+28,10)){var kind=(r.ice||isInsideIceCave(x,hi))?'ice':y<3900?['warm','rock','anemone'][(col+ri)%3]:['cold','sponge','rock','anemone'][(col+ri)%4];CEILING_DECORS.push({surfaceRef:r,x:x,y:hi-3,sprite:assets[kind],w:55+(col%3)*17,h:75+(col%4)*25});last=y;}}previous=d;}}});
 AUTHORED_CAVERN_REARS.length=0;
 var cap=RK_list.find(r=>r.name==='冰冠主冰盖');
 if(cap)await bakeAuthoredCavernRear(cap,{x0:23390,x1:24460,y0:-45,y1:1140},'ice-cap');
 var mine=LOST_REALMS.mine;
 if(mine)await bakeAuthoredCavernRear(mine,{x0:mine.wx0,x1:mine.wx1,y0:mine.wy0,y1:mine.wy1},'mine');
 // The hidden bay shares its western pocket with the mine approach cut.
 // Allow the cut to reach its actual rock contour, not this texture's edge.
 // The original-rock/collision-cut difference still leaves outside water clear.
 var upperShelf=RK_list.find(r=>r.name==='第一层：珊瑚大陆架');
 if(upperShelf)await bakeAuthoredCavernRear(upperShelf,{x0:2320,x1:5070,y0:2830,y1:4390},'coral-shelf');
 if(upperShelf&&mine)await bakeCoralMineRearJoin(upperShelf,mine);
 [['淹没冰洞后壁与通道',ICE_CAVERN],['冰盖空气夹层',Object.assign({},RK_list.find(r=>r.name==='冰冠主冰盖'),{ox:ICE_AIR.x-23900-460,oy:-90,w:920,h:760})]].forEach(function(d){var r=d[1],c=caveSectionArt(r,555,Math.round(555*r.h/r.w));DECOR_CATALOGUE.push({name:d[0],kind:'洞穴剖面',zone:'ice',region:'冰冠海域',canvas:c,width:r.w,height:r.h,note:d[0].includes('空气')?'冰盖内有独立空气层与水面 · 下方水下通道进入':'真实冰体洞腔 · 左右入口与向下支路 · 后壁不透明'});});
};
var worldBeforeCeilings=drawExpeditionWorld;drawExpeditionWorld=function(time){worldBeforeCeilings(time);ctx.save();ctx.globalAlpha=1;for(var i=0;i<CEILING_DECORS.length;i++){var p=CEILING_DECORS[i];if(Math.abs(p.x-cam.x)>W/(2*cam.z)+100||p.y>cam.y+H/(2*cam.z)+50||p.y+p.h<cam.y-H/(2*cam.z)-50)continue;ctx.save();ctx.translate(p.x,p.y);ctx.rotate(p.surfaceAngle||0);ctx.drawImage(p.sprite,-p.w/2,0,p.w,p.h);ctx.restore();}ctx.restore();};

// Back-wall lips follow the same warped outer field as the visible shelf.
function drawIceRearDetail(r,l,t,right,bottom){ctx.save();ctx.translate(r.ax,r.ay);ctx.clip(r.rearUnderlay);ctx.translate(-r.ax,-r.ay);for(var row=Math.floor(t/340);row<=bottom/340;row++)for(var col=Math.floor(l/440);col<=right/440;col++){var x=col*440,y=row*340,seed=Math.abs(col*13+row*31),shift=Math.sin(seed)*90;ctx.fillStyle=seed%2?'#add9e424':'#204e731c';ctx.beginPath();ctx.moveTo(x-100,y+shift);ctx.lineTo(x+260,y-160);ctx.lineTo(x+430,y+90);ctx.lineTo(x+60,y+250);ctx.closePath();ctx.fill();ctx.strokeStyle='#c2e8ef80';ctx.lineWidth=2.4;ctx.beginPath();ctx.moveTo(x-80,y-130);ctx.lineTo(x+90,y-40+shift);ctx.lineTo(x+160,y+70);ctx.lineTo(x+330,y+160);ctx.stroke();ctx.strokeStyle='#d9f0ef44';ctx.lineWidth=1.1;ctx.beginPath();ctx.moveTo(x+160,y+70);ctx.lineTo(x+120,y+170);ctx.lineTo(x+180,y+230);ctx.moveTo(x+90,y-40+shift);ctx.lineTo(x+260,y-100);ctx.stroke();}ctx.restore();}
function exactShelfRear(r,fallback){var base=Object.assign({},r,{caves:[],rectCuts:[]}),top=[],bottom=[];
 for(var x=r.ox;x<=r.ox+r.w;x+=40){var hits=[];for(var y=r.oy;y<=r.oy+r.h;y+=60)if(rkField(base,x,y)<0)hits.push(y);if(!hits.length)continue;
 var lo=hits[0]-60,hi=hits[0];for(var j=0;j<9;j++){var m=(lo+hi)/2;if(rkField(base,x,m)<0)hi=m;else lo=m;}top.push([x,(lo+hi)/2]);lo=hits[hits.length-1];hi=lo+60;for(var j=0;j<9;j++){var m=(lo+hi)/2;if(rkField(base,x,m)<0)lo=m;else hi=m;}bottom.push([x,(lo+hi)/2]);
 }if(!top.length)return fallback;var path=new Path2D();top.forEach((v,i)=>i?path.lineTo(v[0],v[1]):path.moveTo(v[0],v[1]));bottom.reverse().forEach(v=>path.lineTo(v[0],v[1]));path.closePath();return path;}
