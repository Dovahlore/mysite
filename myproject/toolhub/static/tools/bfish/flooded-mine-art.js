/* Flooded rail beds: ordinary visual dressing anchored to the actual solid,
   independent of the mine's gameplay, chart, collision, and reward logic. */
'use strict';
var FLOODED_MINE_TRACKS=[],FLOODED_MINE_CARTS=[],FLOODED_MINE_LITTER=[],FLOODED_MINE_ART=null;
function mineArtFloor(x,y,drop){
 if(rkInside(x,y,4))return null;
 var prior=y;
 for(var py=y+9;py<=y+drop;py+=9){
  if(!rkInside(x,py,0)){prior=py;continue;}
  var lo=prior,hi=py;
  for(var j=0;j<8;j++){var m=(lo+hi)*.5;if(rkInside(x,m,0))hi=m;else lo=m;}
  var at=(lo+hi)*.5;
  if(!rkInside(x,at+8,0)||rkInside(x,at-15,0))return null;
  return at;
 }
 return null;
}
function mineArtExclude(x,y){
 // Shared optional gameplay hint, defined by geometry if a collapse is added.
 if(typeof floodedMineArtReserved==='function'&&floodedMineArtReserved(x,y))return true;
 if(typeof MINE_DEPTHS!=='undefined'&&MINE_DEPTHS.collapse&&Math.abs(x-2700)<160&&Math.abs(y-7340)<240)return true;
 return false;
}
function mineArtRuns(room){
 var out=[],run=[],start=room[0]-room[2]+92,end=room[0]+room[2]-110;
 function flush(){if(run.length>=9)out.push(run);run=[];}
 for(var x=start;x<=end;x+=18){
  var y=mineArtFloor(x,room[1]+55,room[3]+220),prev=run[run.length-1];
  if(y===null||y>room[1]+room[3]+95||mineArtExclude(x,y)){flush();continue;}
  if(prev&&Math.abs(prev.y-y)>13)flush(); // don't draw iron across cliff faces or openings
  run.push({x:x,y:y});
 }
 flush();return out;
}
function mineArtCartAsset(){
 var c=newCanvas(244,174),g=c.getContext('2d');g.translate(122,149);
 function face(points,fill,edge){
  g.beginPath();points.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));g.closePath();
  g.fillStyle=fill;g.fill();g.strokeStyle=edge;g.lineWidth=1.5;g.stroke();
 }
 g.fillStyle='#233137';g.fillRect(-76,-34,152,12);
 for(var x of [-47,47]){
  g.beginPath();g.ellipse(x,-15,15,15,0,0,Math.PI*2);g.fillStyle='#273239';g.fill();g.strokeStyle='#998378';g.lineWidth=3;g.stroke();
  g.beginPath();g.arc(x,-15,5,0,Math.PI*2);g.fillStyle='#9b8069';g.fill();
  g.strokeStyle='#334247';g.lineWidth=2;for(var a=0;a<6;a++){g.beginPath();g.moveTo(x,-15);g.lineTo(x+Math.cos(a*Math.PI/3)*12,-15+Math.sin(a*Math.PI/3)*12);g.stroke();}
 }
 var shade=g.createLinearGradient(0,-95,0,-31);shade.addColorStop(0,'#ab7b64');shade.addColorStop(.48,'#684e49');shade.addColorStop(1,'#374349');
 face([[-96,-99],[62,-99],[89,-113],[-69,-115]],'#252d33','#b6977b');
 for(var i=0;i<9;i++){
  var xx=-62+i*15,yy=-104+Math.sin(i+1)*5;
  face([[xx-8,yy+8],[xx-5,yy-6],[xx+6,yy-8],[xx+11,yy+5]],i%2?'#76817a':'#4f5c5b','#455259');
 }
 face([[-95,-96],[62,-96],[52,-31],[-58,-31]],shade,'#9e806d');
 face([[62,-96],[89,-112],[78,-47],[52,-31]],'#474348','#8b7469');
 face([[-96,-99],[62,-99],[62,-93],[-92,-93]],'#a88b71','#c2a486');
 g.fillStyle='#392f2c';g.fillRect(-83,-85,137,3);g.fillRect(-67,-42,113,3);
 for(var i=0;i<10;i++){
  var xx=-74+i*13,yy=-82+Math.sin(i*8.1)*9;g.fillStyle=i%2?'#ae7d61aa':'#c8a98c9a';
  g.fillRect(xx,yy,2,2);
  g.fillStyle='#35484c78';g.fillRect(xx+3,yy+20,4,10);
 }
 g.fillStyle='#39464b';g.fillRect(76,-28,22,6);
 return c;
}
function mineArtRailY(run,x){
 var i=Math.floor((x-run[0].x)/18);
 if(i<0||i>=run.length-1)return null;
 return lerp(run[i].y,run[i+1].y,(x-run[i].x)/18);
}
function mineArtCartOn(run,desired){
 for(var shift of [0,-54,54,-108,108,-162,162]){
  var x=desired+shift,y=mineArtRailY(run,x),a=mineArtRailY(run,x-47),b=mineArtRailY(run,x+47);
  if(y===null||a===null||b===null||Math.abs(a-b)>24||Math.abs((a+b)*.5-y)>5||mineArtExclude(x,y))continue;
  var clear=true;
  for(var dx of [-82,-43,0,43,82])for(var dy of [-90,-55,-17])
   if(rkInside(x+dx,y+dy,5))clear=false;
  if(clear)return {x:x,y:(a+b)*.5,angle:Math.atan2(b-a,94),railA:a,railB:b};
 }
 return null;
}
function mineArtRearAlpha(mask,data,x,y){
 if(x<mask.left||x>=mask.right||y<mask.top||y>=mask.bottom)return 0;
 var a=Math.floor((x-mask.left)*mask.c.width/(mask.right-mask.left)),b=Math.floor((y-mask.top)*mask.c.height/(mask.bottom-mask.top));
 return data[(b*mask.c.width+a)*4+3];
}
function groundExistingMineFrames(){
 MINE_FRAMES=MINE_FRAMES.filter(f=>{
  for(var half of [160,142,118,98]){
   var left=mineArtFloor(f.x-half,f.y-75,177),right=mineArtFloor(f.x+half,f.y-75,177);
   if(left===null||right===null||Math.abs(left-f.y)>32||Math.abs(right-f.y)>32)continue;
   f.leftFoot=left+1;f.rightFoot=right+1;f.w=2*half;
   return true;
  }
  // A frame that lost a side to a collapse is gone, not hanging in the water.
  return false;
 });
}
var bakeBeforeFloodedMineArt=bakeBackgrounds;
bakeBackgrounds=async function(){
 await bakeBeforeFloodedMineArt();
 FLOODED_MINE_TRACKS=[];FLOODED_MINE_CARTS=[];FLOODED_MINE_LITTER=[];
 if(!LOST_REALMS.mine||!LOST_REALMS.mineRooms)return;
 groundExistingMineFrames();
 var rooms=LOST_REALMS.mineRooms.slice(0,3),anchors=[1870,4840,1970];
 for(var i=0;i<rooms.length;i++){
  var runs=mineArtRuns(rooms[i]);FLOODED_MINE_TRACKS.push(...runs);
  for(var run of runs){
   var adjacent=run[0].x+95<anchors[i]&&run[run.length-1].x-95>anchors[i];
   var cart=adjacent?mineArtCartOn(run,anchors[i]):null;
   if(cart)FLOODED_MINE_CARTS.push(cart);
  }
  await bootYield();
 }
 // Continue along the old west working level, stopping before its
 // physical fall. This is not a clue pointing at the blind lower sump.
 if(typeof MINE_DEPTHS!=='undefined'&&MINE_DEPTHS.rock){
  var west=mineArtRuns([2145,7025,595,150,35]);
  for(var run of west)run.broken=true;
  FLOODED_MINE_TRACKS.push(...west);
 }
 FLOODED_MINE_ART=FLOODED_MINE_ART||mineArtCartAsset();
 // Background litter only: hand-bounded drifts within the opaque mine rear.
 var mask=AUTHORED_CAVERN_REARS.find(p=>p.theme==='mine');
 if(!mask)return;
 var pixels=mask.c.getContext('2d').getImageData(0,0,mask.c.width,mask.c.height).data;
 for(var i=0;i<rooms.length;i++)for(var j=0;j<31;j++){
  var r=rooms[i],s=i*31+j,x=r[0]+(decorNoise(s,18)-.5)*(r[2]*1.75),y=r[1]+(decorNoise(s,21)-.5)*r[3]*1.13;
  if(mineArtExclude(x,y)||mineArtRearAlpha(mask,pixels,x,y)<215)continue;
  if([[-34,0],[34,0],[0,-28],[0,28],[0,0]].some(q=>rkInside(x+q[0],y+q[1],7)||mineArtRearAlpha(mask,pixels,x+q[0],y+q[1])<180))continue;
  FLOODED_MINE_LITTER.push({x:x,y:y,seed:s,size:4+decorNoise(s,19)*12});
 }
};
function drawMineArtTrack(run,left,right,top,bottom){
 var pts=run.filter(p=>p.x>left-45&&p.x<right+45);
 if(pts.length<2||pts.every(p=>p.y<top-20||p.y>bottom+20))return;
 // Sleepers lie ON the lip; the near and far rails sit just above them.
 ctx.save();ctx.lineCap='round';ctx.lineJoin='round';
 for(var i=0;i<pts.length;i++){
  var p=pts[i];if(Math.round((p.x-run[0].x)/18)%2)continue;
  ctx.strokeStyle='#50463e';ctx.lineWidth=7;ctx.beginPath();ctx.moveTo(p.x-6,p.y+2);ctx.lineTo(p.x+9,p.y-15);ctx.stroke();
  ctx.strokeStyle='#8b7660';ctx.lineWidth=1.3;ctx.stroke();
 }
 for(var d of [5,11]){
  ctx.beginPath();pts.forEach((p,i)=>i?ctx.lineTo(p.x,p.y-d):ctx.moveTo(p.x,p.y-d));
  ctx.strokeStyle=d===5?'#322f32':'#494749';ctx.lineWidth=5;ctx.stroke();
  ctx.strokeStyle=d===5?'#93877b':'#706c66';ctx.lineWidth=1.7;ctx.stroke();
 }
 if(run.broken){
  var end=run[run.length-1];
  if(end.x>left-20&&end.x<right+20){
   ctx.fillStyle='#927363';ctx.fillRect(end.x-5,end.y-14,7,11);
   ctx.strokeStyle='#b39170';ctx.lineWidth=1.6;ctx.beginPath();ctx.moveTo(end.x-3,end.y-14);ctx.lineTo(end.x+2,end.y-7);ctx.stroke();
  }
 }
 ctx.restore();
}
var worldBeforeFloodedMineArt=drawExpeditionWorld;
drawExpeditionWorld=function(time){
 worldBeforeFloodedMineArt(time);
 if(Math.abs(cam.x-3500)>W/(2*cam.z)+3210||Math.abs(cam.y-5600)>H/(2*cam.z)+1820)return;
 var hw=W/(2*cam.z),hh=H/(2*cam.z),l=cam.x-hw,r=cam.x+hw,t=cam.y-hh,b=cam.y+hh;
 for(var run of FLOODED_MINE_TRACKS)if(run[0].x<r+45&&run[run.length-1].x>l-45)drawMineArtTrack(run,l,r,t,b);
 for(var p of FLOODED_MINE_CARTS){
  if(p.x<l-140||p.x>r+140||p.y<t-30||p.y>b+120)continue;
  ctx.save();ctx.translate(p.x,p.y-5);ctx.rotate(p.angle);ctx.drawImage(FLOODED_MINE_ART,-122,-149);ctx.restore();
 }
};
var rearBeforeFloodedMineArt=drawCavernRearWalls;
drawCavernRearWalls=function(){
 rearBeforeFloodedMineArt();
 if(Math.abs(cam.x-3500)>W/(2*cam.z)+3210||Math.abs(cam.y-5600)>H/(2*cam.z)+1820)return;
 var hw=W/(2*cam.z)+70,hh=H/(2*cam.z)+70,t=survivalTime;
 ctx.save();
 for(var p of FLOODED_MINE_LITTER){
  if(Math.abs(cam.x-p.x)>hw||Math.abs(cam.y-p.y)>hh)continue;
  var n=p.size,k=p.seed,i=k%4;
  ctx.save();ctx.translate(p.x+Math.sin(t*.24+k)*20,p.y+Math.sin(t*.18+k*.9)*12);ctx.rotate(k+Math.sin(t*.31+k)*.37);
  ctx.globalAlpha=.35+(k%3)*.07;
  ctx.fillStyle=['#b9986f','#7a847e','#7f6757','#b4ada1'][i];
  ctx.beginPath();ctx.moveTo(-n*.9,-n*.25);ctx.lineTo(n*.67,-n*.34);ctx.lineTo(n*.94,n*.24);ctx.lineTo(-n*.65,n*.31);ctx.closePath();ctx.fill();
  ctx.restore();
 }
 ctx.restore();
};
