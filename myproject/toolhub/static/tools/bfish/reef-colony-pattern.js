/*
 * Seamless 320×320 colony albedo, built once on either renderer.
 * Branching corals, encrusting polyps and tentacled anemones are painted
 * into the bitmap itself; they are not sprites, obstacles or shadow blobs.
 */
'use strict';
var REEF_COLONY_ATLAS=null,REEF_COLONY_N=320;
function buildReefColonyTexture(rear){
 var s=REEF_COLONY_N,c=typeof OffscreenCanvas!=='undefined'?new OffscreenCanvas(s,s):document.createElement('canvas');
 c.width=c.height=s;
 var g=c.getContext('2d',{willReadFrequently:true}),seed=rear?13410463:9124021;
 function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;}
 function ellipse(x,y,rx,ry,a,fill){g.beginPath();g.ellipse(x,y,rx,ry,a,0,Math.PI*2);g.fillStyle=fill;g.fill();}
 function mark(p){for(var sy=-1;sy<=1;sy++)for(var sx=-1;sx<=1;sx++){
  var x=p.x+sx*s,y=p.y+sy*s,m=p.r*2.3;
  if(x+m<0||y+m<0||x-m>s||y-m>s)continue;
  g.save();g.translate(x,y);g.rotate(p.angle);g.scale(p.r,p.r*p.oval);
  g.lineCap='round';g.lineJoin='round';
  if(p.kind==='anemone'){
   ellipse(0,.06,1.24,.94,0,'rgba(48,43,57,.64)');
   for(var i=0;i<p.n;i++){
    var a=i/p.n*Math.PI*2+Math.sin(i*2.6)*.16,l=.74+.32*(.5+.5*Math.sin(i*4.21+p.mix));
    var ax=Math.cos(a),ay=Math.sin(a),curl=.20*Math.sin(i*2.34+p.mix);
    g.beginPath();g.moveTo(ax*.20,ay*.20);
    g.bezierCurveTo(ax*.50-ay*.18,ay*.47+ax*.16,ax*l-ay*curl,ay*l+ax*curl,ax*(l*.96),ay*(l*.92));
    g.lineWidth=.22;g.strokeStyle='rgba(68,47,70,.96)';g.stroke();
    g.lineWidth=.116;g.strokeStyle=p.light;g.stroke();
    ellipse(ax*l*.96,ay*l*.92,.085,.075,a,p.tip);
   }
   ellipse(0,0,.34,.28,.25,'#764e62');ellipse(0,-.018,.24,.19,-.1,'#c48f89');
   ellipse(-.042,.013,.088,.062,.4,'#694050');ellipse(.045,-.04,.046,.034,0,'#efb793');
  }else if(p.kind==='branch'){
   ellipse(0,.10,.84,.90,0,'rgba(72,43,46,.60)');
   for(var j=0;j<5;j++){
    var b=-2.7+j*.65+p.mix*.055,dx=Math.cos(b),dy=Math.sin(b),
        k=.72+.23*Math.sin(j*2.1+p.mix);
    for(var side=-1;side<=1;side+=2){
     var u=.50+.05*side;
     g.beginPath();g.moveTo(0,.53);g.quadraticCurveTo(dx*.18,.19+dy*.29,dx*k,dy*k*.88);
     g.moveTo(dx*u,dy*u+.13);
     g.quadraticCurveTo(dx*(u+.14)-side*dy*.06,dy*(u+.05)+side*dx*.16,dx*(k*.91)-side*dy*.31,dy*(k*.82)+side*dx*.28);
     g.lineWidth=.145;g.strokeStyle='#804d47';g.stroke();g.lineWidth=.074;g.strokeStyle=p.light;g.stroke();
     ellipse(dx*(k*.91)-side*dy*.31,dy*(k*.82)+side*dx*.28,.052,.054,0,p.tip);
    }
   }
  }else{
   ellipse(0,0,1.12,.85,0,p.base);
   for(var j=0;j<17;j++){
    var a=j*2.4,d=Math.sqrt((j+.35)/17)*.97,px=Math.cos(a)*d,py=Math.sin(a)*d*.71;
    ellipse(px,py,.128,.097,a,p.light);ellipse(px+.018,py+.012,.069,.054,a,'rgba(80,46,49,.74)');
    if(j%3===0)ellipse(px-.023,py-.028,.037,.028,a,p.tip);
   }
  }
  g.restore();
 }}
 var n=rear?11:23;
 var pal=[
  ['#d28080','#e9ae91','rgba(145,83,78,.68)'],
  ['#ab819e','#e4b0ae','rgba(108,69,92,.67)'],
  ['#cf9b71','#edbf8d','rgba(131,90,67,.66)'],
  ['#b1979d','#efd0b5','rgba(112,89,91,.67)'],
  ['#bc786b','#e3a190','rgba(134,74,60,.69)']
 ];
 for(var i=0;i<n;i++){
  var u=rand(),v=rand(),z=rear?8+rand()*12:9+rand()*15,k=pal[i%pal.length];
  mark({x:(u*s+i*37)%s,y:(v*s+i*63)%s,r:z,oval:.73+rand()*.33,angle:(rand()-.5)*6.3,mix:rand()*6,
    kind:i%5<2?'anemone':i%5<4?'branch':'polyp',n:9+Math.floor(rand()*5),light:k[0],tip:k[1],base:k[2]});
 }
 return c;
}
function reefColonySample(x,y,rear,out){
 if(!REEF_COLONY_ATLAS){
  REEF_COLONY_ATLAS=[false,true].map(r=>{
   var c=buildReefColonyTexture(r);return c.getContext('2d').getImageData(0,0,c.width,c.height).data;
  });
 }
 var s=REEF_COLONY_N,u=Math.floor(x+y*.12),v=Math.floor(y+x*.065);
 u=(u%s+s)%s;v=(v%s+s)%s;
 var m=REEF_COLONY_ATLAS[rear?1:0],i=(v*s+u)*4;
 out[0]=m[i];out[1]=m[i+1];out[2]=m[i+2];return m[i+3]/255;
}
