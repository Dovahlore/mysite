/* Preview QA: clean only confirmed detached chips at authored portals.
   The resulting small cuts go through the same SDF as collision and both
   terrain raster paths. This never widens a connected wall or cuts props. */
var PORTAL_FRAGMENT_AUDIT=[];
function portalProbes(rocks){
 var out=[];
 for(var r of rocks){
  if(r.ship||r.seamJoin||r.w*r.h<900000)continue;
  var paths=(r.cavernRearPaths||[]).slice(),names=SHAFT_REAR_ROUTES[r.name]||[];
  for(var route of WORLD_ROUTES)if(names.includes(route.name))paths.push({p:route.points,r:route.r});
  if(!paths.length)continue;
  var hull=Object.assign({},r,{caves:[],rectCuts:[]});
  for(var path of paths)for(var j=1;j<path.p.length;j++){
   var a=path.p[j-1],b=path.p[j],dx=b[0]-a[0],dy=b[1]-a[1],len=Math.hypot(dx,dy);
   if(len<1||Math.max(a[0],b[0])<r.wx0||Math.min(a[0],b[0])>r.wx1||
      Math.max(a[1],b[1])<r.wy0||Math.min(a[1],b[1])>r.wy1)continue;
   var n=Math.ceil(len/96),prev=0,last=rkField(hull,a[0]-r.ax,a[1]-r.ay);
   for(var i=1;i<=n;i++){
    var u=i/n,d=rkField(hull,a[0]+dx*u-r.ax,a[1]+dy*u-r.ay);
    if((d<0)!==(last<0)){
     var lo=prev,hi=u;
     for(var k=0;k<9;k++){var m=(lo+hi)*.5;if((rkField(hull,a[0]+dx*m-r.ax,a[1]+dy*m-r.ay)<0)===(last<0))lo=m;else hi=m;}
     var at=(lo+hi)*.5,x=a[0]+dx*at,y=a[1]+dy*at,ux=dx/len,uy=dy/len;
     if(!out.some(q=>q.rock===r&&Math.hypot(q.x-x,q.y-y)<70))
      out.push({rock:r,x:x,y:y,ux:ux,uy:uy,r:Math.min(550,path.r)});
    }
    prev=u;last=d;
   }
  }
 }
 return out;
}
function portalLocalRock(r,l,t,rt,b){
 var cuts=[],rect=[],cv=r.caves;
 // Discard cut primitives too far to affect occupancy in this small window.
 for(var i=0;i<cv.length;i+=5){
  var ax=r.ax+cv[i],ay=r.ay+cv[i+1],bx=r.ax+cv[i+2],by=r.ay+cv[i+3],pad=cv[i+4]*1.5+66;
  if(Math.max(ax,bx)+pad>=l&&Math.min(ax,bx)-pad<=rt&&Math.max(ay,by)+pad>=t&&Math.min(ay,by)-pad<=b)
   cuts.push(cv[i],cv[i+1],cv[i+2],cv[i+3],cv[i+4]);
 }
 for(var i=0;i<(r.rectCuts||[]).length;i+=5){
  var q=r.rectCuts,x=r.ax+q[i],y=r.ay+q[i+1],w=q[i+2]+52,h=q[i+3]+52;
  if(x+w>=l&&x-w<=rt&&y+h>=t&&y-h<=b)rect.push(q[i],q[i+1],q[i+2],q[i+3],q[i+4]);
 }
 return Object.assign({},r,{caves:cuts,rectCuts:rect});
}
function detectPortalChips(p,rocks){
 var step=7,half=124,side=2*Math.ceil(half/step)+1,mid=(side-1)/2,rows=side*side;
 var chips=[],ux=p.ux,uy=p.uy;
 // Separate small windows across the aperture avoid scanning entire shelves.
 for(var sideOffset=-p.r-14;sideOffset<=p.r+90;sideOffset+=106){
  var cx=p.x-uy*sideOffset,cy=p.y+ux*sideOffset,l=cx-mid*step,t=cy-mid*step,
      rt=cx+mid*step,b=cy+mid*step,host=portalLocalRock(p.rock,l,t,rt,b),
      hull=Object.assign({},host,{caves:[],rectCuts:[]}),locally=rocks.filter(r=>r!==p.rock&&r.wx0<=rt+6&&r.wx1>=l-6&&r.wy0<=b+6&&r.wy1>=t-6)
      .map(r=>portalLocalRock(r,l,t,rt,b)),occ=new Uint8Array(rows),depth=new Float32Array(rows),seen=new Uint8Array(rows);
  for(var idx=0;idx<rows;idx++){
   var x=l+(idx%side)*step,y=t+Math.floor(idx/side)*step;
   var d=rkField(host,x-host.ax,y-host.ay);
   if(d<4.5){occ[idx]=1;depth[idx]=d;}
   for(var other of locally){
    if(x<other.wx0-5||x>other.wx1+5||y<other.wy0-5||y>other.wy1+5)continue;
    if(rkField(other,x-other.ax,y-other.ay)<4.5){occ[idx]=2;break;}
   }
  }
  for(var seed=0;seed<rows;seed++)if(occ[seed]&&!seen[seed]){
   var queue=[seed],xmin=Infinity,ymin=Infinity,xmax=-Infinity,ymax=-Infinity,capped=false,core=0,maxDepth=0;
   seen[seed]=1;
   for(var k=0;k<queue.length;k++){
    var a=queue[k],gx=a%side,gy=Math.floor(a/side);
    if(occ[a]===2||gx<=1||gx>=side-2||gy<=1||gy>=side-2)capped=true;
    if(depth[a]<0){core++;maxDepth=Math.max(maxDepth,-depth[a]);}
    xmin=Math.min(xmin,gx);xmax=Math.max(xmax,gx);ymin=Math.min(ymin,gy);ymax=Math.max(ymax,gy);
    for(var y0=Math.max(0,gy-1);y0<=Math.min(side-1,gy+1);y0++)for(var x0=Math.max(0,gx-1);x0<=Math.min(side-1,gx+1);x0++){
     var b0=y0*side+x0;if(occ[b0]&&!seen[b0]){seen[b0]=1;queue.push(b0);}
    }
   }
   var width=(xmax-xmin)*step,height=(ymax-ymin)*step,x=l+(xmin+xmax)*step/2,y=t+(ymin+ymax)*step/2;
   if(capped||!core||core*step*step>2100||maxDepth>18||Math.max(width,height)>84||x<0||x>CONF.WORLD_W||
      Math.abs((x-p.x)*ux+(y-p.y)*uy)>98||Math.abs(-(x-p.x)*uy+(y-p.y)*ux)>p.r+53)continue;
   // The clip encloses only this component. Demand a completely separate
   // margin even at the cut's corners.
   for(var gy=ymin-2;gy<=ymax+2&&!capped;gy++)for(var gx=xmin-2;gx<=xmax+2;gx++){
    var n=gy*side+gx;if(occ[n]&&!queue.includes(n)){capped=true;break;}
   }
   if(capped)continue;
   var reached=0;
   for(var j=0;j<8;j++){
    var angle=j*Math.PI/4;
    if(rkField(hull,x+65*Math.cos(angle)-host.ax,y+65*Math.sin(angle)-host.ay)<-4)reached++;
   }
   if(reached<3)continue; // an originally separate decoration isn't a carve fragment
   var dw=width/2+6,dh=height/2+6;
   // Check a finer sample before writing the cut: no foreign contributor
   // or appendage hidden between the coarse cells in this bounded rectangle.
   var members=new Set(queue);
   for(var sy=y-dh-2;sy<=y+dh+2&&!capped;sy+=2.5)for(var sx=x-dw-2;sx<=x+dw+2;sx+=2.5){
    var nearest=Math.round((sy-t)/step)*side+Math.round((sx-l)/step);
    if(rkField(host,sx-host.ax,sy-host.ay)<0&&!members.has(nearest)){capped=true;break;}
    if(locally.some(other=>rkField(other,sx-other.ax,sy-other.ay)<0)){capped=true;break;}
   }
   if(capped)continue;
   chips.push({x:x,y:y,w:width/2+6,h:height/2+6,area:core*step*step,depth:maxDepth});
  }
 }
 return chips;
}
async function removePortalChips(rocks){
 var changed=new Set();
 PORTAL_FRAGMENT_AUDIT.length=0;
 for(var p of portalProbes(rocks)){
  await bootYield();
  for(var chip of detectPortalChips(p,rocks)){
  var r=p.rock;
  if(PORTAL_FRAGMENT_AUDIT.some(q=>q.rock===r.name&&Math.hypot(q.x-chip.x,q.y-chip.y)<18))continue;
  (r.rectCuts||(r.rectCuts=[])).push(chip.x-r.ax,chip.y-r.ay,chip.w,chip.h,5);
  changed.add(r);PORTAL_FRAGMENT_AUDIT.push(Object.assign({rock:r.name},chip));
 }
 }
 for(var r of changed){r.surfaceCache=null;r.rearUnderlay=null;rkBake(r);}
}
