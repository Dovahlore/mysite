/* Singular, non-interactive discoveries, composed on the real rear-wall layer. */
'use strict';
var OCEAN_RELICS=[
 {key:'diver',name:'留在礁洞里的潜水员',zone:'蓝潮陆架 · 珊瑚骨洞',x:9680,y:5310,hw:260,hh:127},
 {key:'court',name:'亚特兰蒂斯 · 潮汐王庭',zone:'东部冰下遗迹 · 深层正厅',x:24660,y:14600,hw:590,hh:315}
];
function relicShape(g,points,fill,stroke,width){
 g.beginPath();g.moveTo(points[0][0],points[0][1]);
 for(var i=1;i<points.length;i++)g.lineTo(points[i][0],points[i][1]);
 g.closePath();if(fill){g.fillStyle=fill;g.fill();}if(stroke){g.strokeStyle=stroke;g.lineWidth=width||1;g.stroke();}
}
function relicLine(g,points,col,width){
 g.beginPath();g.moveTo(points[0][0],points[0][1]);for(var i=1;i<points.length;i++)g.lineTo(points[i][0],points[i][1]);
 g.strokeStyle=col;g.lineWidth=width;g.stroke();
}
function relicEllipse(g,x,y,rx,ry,color,angle){
 g.beginPath();g.ellipse(x,y,rx,ry,angle||0,0,Math.PI*2);g.fillStyle=color;g.fill();
}
function diverRelic(g){
 // Long bones lie askew in the silt; period kit identifies the lost diver.
 g.lineJoin='round';g.lineCap='round';
 var dark='#625d52',bone='#b9ac86',ridge='#d5c3a2';
 var bones=[[[-72,12],[-132,23],[-178,43]],[[-65,24],[-115,44],[-148,57]],
 [[27,-5],[67,20],[111,25]],[[14,7],[51,35],[78,41]]];
 bones.forEach(p=>{relicLine(g,p,dark,13);relicLine(g,p,bone,8);
  p.forEach(v=>relicEllipse(g,v[0],v[1],5,4,ridge));});
 for(var i=0;i<10;i++){var x=-71+i*10,y=15-Math.sin(i*.32)*19;relicEllipse(g,x,y,5,4,bone);}
 for(i=0;i<6;i++){
  x=-41+i*9;y=-3-i*.6;g.beginPath();g.moveTo(x+4,y+21);g.bezierCurveTo(x+21,y+7,x+17,y-10,x-1,y-17);
  g.strokeStyle=i%2?'#bda986':'#d4c3a0';g.lineWidth=3.5;g.stroke();
 }
 relicShape(g,[[-88,5],[-81,-4],[-65,0],[-57,12],[-67,23],[-85,20]],dark,bone,3);
 g.save();g.translate(50,-25);g.rotate(.18);
 relicEllipse(g,0,0,24,23,'#364247');relicEllipse(g,0,-4,21,22,'#5d786f');relicEllipse(g,-2,-4,15,15,'#283944');
 relicEllipse(g,-5,-5,11,11,'#b6ae86');
 relicEllipse(g,-6,-4,3.8,4.5,'#3a3830');relicEllipse(g,3,-4,3.4,4.2,'#3a3830');
 relicShape(g,[[-12,8],[7,7],[6,15],[-10,15]],'#888066','#b7ad8c',1.5);
 for(var i=0;i<8;i++){var a=i*Math.PI/4;relicEllipse(g,18*Math.cos(a),-4+18*Math.sin(a),1.65,1.65,'#b0a784');}
 g.restore();
 g.beginPath();g.moveTo(69,-13);g.bezierCurveTo(131,-61,141,19,203,0);g.bezierCurveTo(225,-6,220,-24,236,-30);
 g.strokeStyle='#778373';g.lineWidth=3;g.stroke();relicLine(g,[[236,-30],[246,-34]],'#aab497',1);
 g.save();g.translate(122,37);g.rotate(.24);relicShape(g,[[-23,-16],[21,-16],[22,15],[-21,15]],'#6d5d3e','#a69061',2);
 relicLine(g,[[-18,-10],[16,-10],[15,9],[-17,9],[-18,-10]],'#99906f',1.4);relicLine(g,[[-9,-9],[-8,8]],'#b3a285',2);
 g.restore();
}
function courtStatue(g,x,mirror){
 g.save();g.translate(x,111);g.scale(mirror,1);g.lineJoin='round';
 var side='#32484b',front='#5d7773',lit='#8ba59a',edge='#9eb3a096';
 relicShape(g,[[-127,28],[113,28],[103,47],[-103,47]],side,edge,2);
 relicShape(g,[[-103,8],[93,8],[113,28],[-127,28]],front,edge,2);
 relicShape(g,[[-86,-11],[73,-11],[89,8],[-100,8]],side,edge,2);
 // Long robed figure, eroded and missing its outer hand.
 relicShape(g,[[-59,-17],[-35,-123],[-43,-164],[-34,-217],[-18,-236],[18,-234],[41,-212],
 [35,-171],[57,-126],[55,-110],[35,-104],[23,-137],[27,-80],[49,-22],[10,-10],[-21,-22]],front,edge,2);
 relicShape(g,[[-12,-144],[2,-158],[15,-111],[19,-33],[4,-18],[-17,-26]],side);
 relicShape(g,[[3,-274],[18,-263],[20,-247],[9,-233],[-9,-235],[-18,-254],[-13,-272]],front,edge,2);
 relicShape(g,[[-24,-270],[-24,-287],[-15,-281],[-4,-296],[8,-282],[21,-288],[23,-272]],side,edge,2);
 for(var i=0;i<4;i++)relicLine(g,[[-31+i*14,-192],[-22+i*12,-131],[-29+i*14,-59],[-41+17*i,-27]],lit,1.5);
 relicLine(g,[[-24,-283],[-16,-263],[-11,-253],[-15,-248],[-6,-243]],'#3b4c44',2);
 relicLine(g,[[36,-132],[23,-120],[18,-98],[3,-91]],'#354847',3);
 g.restore();
}
function atlasCourt(g){
 var ash='#536f6f',gold='#928667',grout='#273e46';
 // Limestone relief behind the statuary, with individual eroded mosaic tiles.
 relicShape(g,[[-338,85],[-338,-94],[-287,-161],[-147,-230],[-46,-245],[80,-239],[235,-194],
 [314,-130],[333,-70],[333,85]],'#354e54',ash,3.5);
 g.save();g.beginPath();g.ellipse(0,-71,133,133,0,0,Math.PI*2);g.clip();
 for(var y=-204;y<66;y+=11)for(var x=-137;x<138;x+=12){
  var f=Math.sin(x*.127+y*.183)*Math.sin(x*.259-y*.19);
  if(f<-.61)continue;
  var wave=Math.sin(x*.023)*23-47,below=y>wave;
  var tile=below?(f>.46?'#899981':f>-.1?'#617f7d':'#4c7475'):(f>.5?'#8f8c70':f>0?'#766b56':'#55615b');
  var c=y<wave-4&&y>wave-60&&Math.abs(x)<48&&y>-167;if(c)tile=y<-142?'#c1a273':'#b3a780';
  g.fillStyle=tile;g.fillRect(x+(y%2)*2,y,10,9);
 }
 g.restore();
 for(var i=0;i<48;i++){
  var a=i*Math.PI/24,h=145+(i%4===0?4:0);g.save();g.translate(Math.cos(a)*h,Math.sin(a)*h-71);g.rotate(a);
  relicShape(g,[[-8,-6],[8,-5],[7,6],[-8,5]],i%5?ash:gold,grout,1.4);g.restore();
 }
 // Fractures cut across the image instead of creating another UI icon.
 relicLine(g,[[38,-224],[28,-191],[15,-162],[30,-148],[28,-116],[58,-94],[52,-78],[85,-42],[75,11],[91,35]],'#253d45',3);
 relicLine(g,[[-314,-130],[-250,-98],[-234,-72],[-195,-57],[-180,-28]],'#2a4447',3);
 // Cracked sill continues between the two bases and ties them into the room.
 relicShape(g,[[-519,154],[-329,151],[-295,154],[-121,148],[-86,151],[91,150],[130,155],[286,151],[477,153],
 [508,176],[321,183],[212,177],[43,180],[-11,184],[-170,179],[-331,180],[-505,173]],'#33494e','#62747799',2);
 relicLine(g,[[-423,157],[-398,169],[-419,179]],grout,3);
 relicLine(g,[[57,151],[74,163],[60,173],[65,181]],grout,3);
 relicLine(g,[[214,152],[223,172],[219,177]],grout,3);
 courtStatue(g,-397,1);courtStatue(g,389,-1);
 for(var i=0;i<12;i++){
  var ax=-465+i*82,b=8+(i*23)%26,ay=151+Math.sin(i*3)*22;
  relicShape(g,[[ax-b,ay],[ax-7,ay-12],[ax+b,ay-8],[ax+b+4,ay+2],[ax,ay+9]],i%4?'#425859':'#778478',grout,1.5);
 }
}
var bakeBeforeOceanRelics=bakeBackgrounds;
bakeBackgrounds=async function(){
 await bakeBeforeOceanRelics();await bootYield();
 // Ensure the lost diver lies on this recess's real floor even when its rim is tweaked.
 var diver=OCEAN_RELICS[0],ledge=RK_list.find(r=>r.name==='珊瑚骨洞下行礁脊');
 var floor=ledge&&surfaceBands(ledge,diver.x).find(y=>y>5390&&y<5700);
 if(Number.isFinite(floor))diver.y=floor-49;
 for(var r of OCEAN_RELICS){
  var scale=r.key==='court'?.66:1,c=newCanvas(r.hw*2*scale,r.hh*2*scale),g=c.getContext('2d');
  g.scale(scale,scale);g.translate(r.hw,r.hh);if(r.key==='court')atlasCourt(g);else diverRelic(g);
  r.canvas=c;
  DECOR_CATALOGUE.push({name:r.name,kind:'世界遗迹',region:r.zone,canvas:c,width:r.hw*2,height:r.hh*2,
   note:r.key==='court'?'风化石像和潮汐马赛克 · 无额外奖励':'黄铜盔与断裂引导索 · 无额外奖励'});
 }
};
var drawRearBeforeOceanRelics=drawCavernRearWalls;
drawCavernRearWalls=function(){
 drawRearBeforeOceanRelics();
 var hw=W/(cam.z*2),hh=H/(cam.z*2);
 for(var r of OCEAN_RELICS)if(r.canvas&&Math.abs(r.x-cam.x)<hw+r.hw&&Math.abs(r.y-cam.y)<hh+r.hh)
  ctx.drawImage(r.canvas,r.x-r.hw,r.y-r.hh,r.hw*2,r.hh*2);
};
