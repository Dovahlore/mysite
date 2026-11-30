/* Authored incident rays, accepted only if they cross an open exterior aperture. */
'use strict';
var CAVERN_MOUTH_LIGHTS=[];
var CAVERN_LIGHT_SOURCES=[
 {key:'coral-shaft',host:'第一层：珊瑚大陆架',src:[6580,2600],aim:[6860,3750],len:1940,spread:.16,rgb:[157,225,229],strength:.37},
 {key:'coral-arch',host:'中层珊瑚巨洞',src:[8000,4540],aim:[8890,4840],len:1570,spread:.23,rgb:[141,217,222],strength:.31},
 {key:'kelp-gallery',host:'海藻巨柱林',src:[7200,6530],aim:[6500,6745],len:1160,spread:.25,rgb:[117,204,196],strength:.32},
 {key:'ice-mouth',host:'冰海淹没冰洞',src:[23920,1640],aim:[24850,1970],len:1770,spread:.18,rgb:[153,223,253],strength:.40}
];
function traceCavernLight(ray,rock,hull,theta){
 var ox=ray.src[0],oy=ray.src[1],ux=Math.cos(theta),uy=Math.sin(theta),from=null,to=ray.len;
 // An interior origin or an origin already hidden by a shelf cannot generate a ray.
 if(rkField(hull,ox-rock.ax,oy-rock.ay)<18||rkInside(ox,oy,3))return null;
 for(var d=6;d<=ray.len;d+=6){
  var x=ox+ux*d,y=oy+uy*d;
  if(y<0||y>=floorAt(x)||rkInside(x,y,3)){to=d-7;break;}
  if(from===null&&rkField(hull,x-rock.ax,y-rock.ay)<-10)from=d;
 }
 if(from===null||to-from<105)return null;
 return {from,to};
}
function bakeCavernLight(source,rock){
 var hull=Object.assign({},rock,{caves:[],rectCuts:[]}),[ox,oy]=source.src,
     angle=Math.atan2(source.aim[1]-oy,source.aim[0]-ox),n=60,rays=[];
 for(var i=0;i<=n;i++)rays.push(traceCavernLight(source,rock,hull,angle+lerp(-source.spread,source.spread,i/n)));
 if(rays.filter(Boolean).length<5)return null;
 var ends=rays.flatMap((r,i)=>{
  if(!r)return [];
  var a=angle+lerp(-source.spread,source.spread,i/n),ux=Math.cos(a),uy=Math.sin(a),start=Math.max(10,r.from-48);
  return [[ox+ux*start,oy+uy*start],[ox+ux*r.to,oy+uy*r.to]];
 });
 var l=Math.floor(Math.min(...ends.map(v=>v[0])))-4,t=Math.floor(Math.min(...ends.map(v=>v[1])))-4,
     w=Math.ceil(Math.max(...ends.map(v=>v[0])))-l+4,h=Math.ceil(Math.max(...ends.map(v=>v[1])))-t+4;
 var c=newCanvas(w/5,h/5),g=c.getContext('2d'),im=g.createImageData(c.width,c.height);
 for(var py=0;py<c.height;py++)for(var px=0;px<c.width;px++){
  var dx=l+(px+.5)*w/c.width-ox,dy=t+(py+.5)*h/c.height-oy,
      d=Math.hypot(dx,dy),relative=Math.atan2(Math.sin(Math.atan2(dy,dx)-angle),Math.cos(Math.atan2(dy,dx)-angle)),
      u=(relative/source.spread*.5+.5)*n,j=Math.floor(u);
  if(j<0||j>=n||!rays[j]||!rays[j+1])continue;
  var start=Math.max(rays[j].from,rays[j+1].from),end=Math.min(rays[j].to,rays[j+1].to);
  // Two adjacent rays must both clear the aperture, including the side sampled
  // farther inward. Never interpolate a bright pixel across a blocked ray.
  if(d<start-45||d>end-4)continue;
  var ingress=oceanEase(start-46,start+40,d),tail=1-oceanEase(start+Math.min(90,(end-start)*.18),end-6,d),
      fan=(1-oceanEase(.10,.99,Math.abs(relative)/source.spread)),
      refracted=.67+.20*Math.sin(u*.85+d*.005)+.12*Math.cos(u*1.66-d*.008),
      a0=source.strength*ingress*tail*fan*refracted,k=(py*c.width+px)*4;
  for(var z=0;z<3;z++)im.data[k+z]=source.rgb[z];im.data[k+3]=Math.round(255*a0);
 }
 g.putImageData(im,0,0);
 return {key:source.key,l,t,w,h,c,rays,source};
}
var lightPreviousBake=bakeBackgrounds;
bakeBackgrounds=async function(){
 await lightPreviousBake();
 CAVERN_MOUTH_LIGHTS.length=0;
 for(var s of CAVERN_LIGHT_SOURCES){
  await bootYield();
  var rock=RK_list.find(r=>r.name===s.host);
  if(rock){var b=bakeCavernLight(s,rock);if(b)CAVERN_MOUTH_LIGHTS.push(b);}
 }
};
var lightPreviousDraw=drawCavernRearWalls;
drawCavernRearWalls=function(){
 lightPreviousDraw();
 var hw=W/(2*cam.z),hh=H/(2*cam.z);ctx.save();ctx.globalCompositeOperation='screen';
 for(var b of CAVERN_MOUTH_LIGHTS)if(b.l<cam.x+hw&&b.l+b.w>cam.x-hw&&b.t<cam.y+hh&&b.t+b.h>cam.y-hh)
  ctx.drawImage(b.c,b.l,b.t,b.w,b.h);
 ctx.restore();
};
