/* Live coral and fossil-studded limestone in the authored Jade cavity only. */
'use strict';
var JADE_CORAL_REARS=[],JADE_CORAL_GROWTH=[];
function jadeCoralMaskAt(mask,x,y){
 if(x<mask.left||x>=mask.right||y<mask.top||y>=mask.bottom)return 0;
 var ix=Math.floor((x-mask.left)*mask.c.width/(mask.right-mask.left));
 var iy=Math.floor((y-mask.top)*mask.c.height/(mask.bottom-mask.top));
 return mask.data[(iy*mask.c.width+ix)*4+3];
}
async function bakeJadeCoralStrata(mask){
 // Keep the baked caverns' paint and edge coverage as-is. Add translucent
 // coloured beds and broken fossil corallites inside that exact footprint.
 var c=newCanvas(mask.c.width,mask.c.height),g=c.getContext('2d'),
     im=g.createImageData(c.width,c.height),w=mask.right-mask.left,h=mask.bottom-mask.top,motifRGB=[0,0,0];
 for(var y=0;y<c.height;y++){
  if(y&&y%48===0)await bootYield();
  for(var x=0;x<c.width;x++){
   var k=(y*c.width+x)*4,inside=mask.data[k+3]/255;
   if(inside<=.02)continue;
   var wx=mask.left+(x+.5)*w/c.width,wy=mask.top+(y+.5)*h/c.height,
       dipped=wy+wx*.11+Math.sin(wx*.009)*18+Math.sin(wx*.003)*46+Math.sin(wx*.034+wy*.018)*3,
       rhythm=dipped*.074,band=Math.sin(rhythm),lamina=Math.sin(rhythm*2.22+.45*Math.sin(wx*.023)),
       seam=oceanEase(.32,.92,Math.sin(rhythm*.49+Math.sin(wx*.008)*.62)),
       split=(wx+wy*.47)/35,row=Math.floor(dipped/29),col=Math.floor(split),
       nx=(split-col-.5)*2+.24*Math.sin(row*4.32+col),ny=(dipped/29-row-.5)*2,
       radial=Math.hypot(nx,ny*.73),broken=decorNoise(col+row*103,7),
       cup=(1-oceanEase(.08,.3,Math.abs(radial-.57-.08*lamina)))*oceanEase(.2,.72,broken)*seam,
       pore=(1-oceanEase(.08,.34,radial))*seam,
       hue=oceanEase(-.8,.85,band*.72+lamina*.28),
       chips=Math.sin(wx*.117-wy*.082)*Math.sin(wy*.103+wx*.128),
       living=reefCorallite(wx,wy)*reefMaterialAt(wx,wy);
   im.data[k]=lerp(45,135,hue)+cup*28-pore*22+chips*7+living*27;
   im.data[k+1]=lerp(89,83,hue)+cup*13-pore*16+chips*6+living*16;
   im.data[k+2]=lerp(90,88,hue)+cup*10-pore*17+chips*5+living*19;
   var motif=reefColonySample(wx,wy,true,motifRGB)*reefMaterialAt(wx,wy)*.66;
   im.data[k]+=(motifRGB[0]*.78-im.data[k])*motif;
   im.data[k+1]+=(motifRGB[1]*.77-im.data[k+1])*motif;
   im.data[k+2]+=(motifRGB[2]*.82-im.data[k+2])*motif;
   im.data[k+3]=Math.round(255*inside*inside*(.20+Math.abs(lamina)*.12+cup*.18+Math.max(0,living)*.13+motif*.19));
  }
 }
 g.putImageData(im,0,0);return {left:mask.left,right:mask.right,top:mask.top,bottom:mask.bottom,c:c};
}
function jadeCaveGrowthFor(rock,mask){
 var kinds=['branch','staghorn','table','fan','pillar','anemone'],art={},items=[];
 function asset(kind,seed){
  var k=kind+':'+seed;
  return art[k]||(art[k]=makeDecorAsset(kind,104,137,seed+71));
 }
 function field(x,y){return rkField(rock,x-rock.ax,y-rock.ay);}
 function wet(x,y){return !rkInside(x,y,4)&&jadeCoralMaskAt(mask,x,y)>173;}
 var normal={x:0,y:0};
 for(var col=Math.ceil((mask.left+40)/94);col<=(mask.right-35)/94;col++){
  var x=col*94+(decorNoise(col,6)-.5)*46,old=field(x,mask.top),last=-2000;
  for(var y=mask.top+12;y<mask.bottom;y+=12){
   var sd=field(x,y);
   if((old<0)!==(sd<0)&&y-last>80){
    var floor=sd<0,lo=y-12,hi=y;
    for(var i=0;i<11;i++){var m=(lo+hi)*.5;if((field(x,m)<0)===floor)hi=m;else lo=m;}
    var root=(lo+hi)*.5,index=col*11+Math.floor(root/131);
    rkGrad(rock,x-rock.ax,root-rock.ay,normal);
    var nx=normal.x,ny=normal.y;
    // Skip any contact that isn't a floor/ceiling lip or points out to sea.
    if(Math.abs(ny)>.44&&wet(x+nx*16,root+ny*16)&&rkInside(x-nx*12,root-ny*12,0)){
     var limit=0;
     for(var d=21;d<=205;d+=9){if(!wet(x+nx*d,root+ny*d))break;limit=d;}
     var h=Math.min(limit*.48,40+decorNoise(index,42)*(floor?114:93)),w;
     if(h>=24){
      var kind=kinds[Math.floor(decorNoise(index,9)*kinds.length)];
      if(!floor&&kind==='table')kind='branch';
      w=h*(kind==='table'?1.25:kind==='fan'?1:.79);
      // Even a fan that sways cannot occupy more than half of a narrow gap.
      while(w>22&&(!wet(x+nx*h*.67-ny*w*.38,root+ny*h*.67+nx*w*.38)||
                    !wet(x+nx*h*.67+ny*w*.38,root+ny*h*.67-nx*w*.38)))w*=.84;
      if(w>22&&!items.some(p=>dist2(p.x,p.y,x,root)<59*59)){
       items.push({x:x,y:root,nx:nx,ny:ny,angle:Math.atan2(nx,-ny),floor:floor,kind:kind,
                   w:w,h:h,art:asset(kind,Math.floor(decorNoise(index,19)*3)),phase:index*.24});
       last=y;
      }
     }
    }
   }
   old=sd;
  }
 }
 // The steeper wall faces get low colonies rather than tall obstacles.
 // Seed from exact horizontal contacts and verify the direction and clearance
 // against the complete collision field and the authored rear bounds.
 for(var row=Math.ceil((mask.top+65)/79);row<=(mask.bottom-40)/79;row++){
  var yy=row*79+(decorNoise(row,117)-.5)*39,prev=field(mask.left,yy);
  for(var xx=mask.left+10;xx<mask.right;xx+=10){
   var nn=field(xx,yy),right=nn<0;
   if((prev<0)!==right){
    var u=xx-10,v=xx;
    for(var j=0;j<10;j++){var mid=(u+v)*.5;if((field(mid,yy)<0)===right)v=mid;else u=mid;}
    var root=(u+v)*.5,idx=row*337+Math.floor(root/104);
    rkGrad(rock,root-rock.ax,yy-rock.ay,normal);
    var gx=normal.x,gy=normal.y;
    if(Math.abs(gx)>.78&&wet(root+gx*16,yy+gy*16)&&rkInside(root-gx*10,yy-gy*10,0)&&
       wet(root+gx*34,yy+gy*34)&&wet(root+gx*30-gy*18,yy+gy*30+gx*18)&&
       wet(root+gx*30+gy*18,yy+gy*30-gx*18)&&!items.some(p=>dist2(p.x,p.y,root,yy)<54*54)){
     var type=decorNoise(idx,223)>.59?'branch':'anemone',hh=28+decorNoise(idx,121)*16;
     items.push({x:root,y:yy,nx:gx,ny:gy,angle:Math.atan2(gx,-gy),floor:false,kind:type,w:hh*.96,h:hh,
                 art:asset(type,Math.floor(decorNoise(idx,137)*3)),phase:idx*.24});
    }
   }
   prev=nn;
  }
 }
 return items;
}
var bakeBeforeJadeCoral=bakeBackgrounds;
bakeBackgrounds=async function(){
 await bakeBeforeJadeCoral();JADE_CORAL_REARS=[];JADE_CORAL_GROWTH=[];
 var rock=RK_list.find(r=>r.name==='第一层：珊瑚大陆架');if(!rock)return;
 for(var tile of AUTHORED_CAVERN_REARS){
  if(tile.theme!=='coral-shelf')continue;
  var mask=Object.assign({},tile,{data:tile.c.getContext('2d').getImageData(0,0,tile.c.width,tile.c.height).data});
  JADE_CORAL_REARS.push(await bakeJadeCoralStrata(mask));await bootYield();
  JADE_CORAL_GROWTH.push(...jadeCaveGrowthFor(rock,mask));
 }
};
var rearBeforeJadeCoral=drawCavernRearWalls;
drawCavernRearWalls=function(){
 rearBeforeJadeCoral();
 var hw=W/(2*cam.z),hh=H/(2*cam.z);
 for(var p of JADE_CORAL_REARS)if(p.left<cam.x+hw&&p.right>cam.x-hw&&p.top<cam.y+hh&&p.bottom>cam.y-hh)
  ctx.drawImage(p.c,p.left,p.top,p.right-p.left,p.bottom-p.top);
};
var worldBeforeJadeCoral=drawExpeditionWorld;
drawExpeditionWorld=function(time){
 worldBeforeJadeCoral(time);if(!JADE_CORAL_GROWTH.length)return;
 var hw=W/(2*cam.z)+140,hh=H/(2*cam.z)+140;
 ctx.save();
 for(var p of JADE_CORAL_GROWTH){
  if(Math.abs(p.x-cam.x)>hw||Math.abs(p.y-cam.y)>hh)continue;
  ctx.save();ctx.translate(p.x-p.nx*2,p.y-p.ny*2);
  ctx.rotate(p.angle+Math.sin(time*.72+p.phase)*(p.kind==='anemone'?.022:.008));
  ctx.globalAlpha=.87;ctx.drawImage(p.art,-p.w/2,-p.h*.983,p.w,p.h);ctx.restore();
 }
 ctx.restore();
};
