/* Shared main/worker palette. Ordinary adjoining rocks share world-space colour. */
// World-anchored reef stone, used for the solid face and its distant rear.
// Each patch contains mineral beds and rounded corallite cups, rather than
// colour-noise or a repeated large decal. No per-texel allocations.
function reefEase(n){n=Math.max(0,Math.min(1,n));return n*n*(3-2*n);}
function reefMaterialAt(x,y){
 if(x>2170&&x<5150&&y>2770&&y<4380)return reefEase(Math.min(x-2170,5150-x,y-2770,4380-y)/210);
 if(x>6460&&x<8050&&y>4620&&y<6000)return reefEase(Math.min(x-6460,8050-x,y-4620,6000-y)/180);
 return 0;
}
function reefCorallite(x,y){
 var yy=y+x*.12+Math.sin(x*.0063)*14+Math.sin(x*.027)*3,
     row=Math.floor(yy/31),xx=x+row*16.5, col=Math.floor(xx/37),
     seed=(Math.imul(col,1597334677)^Math.imul(row,3812015801))>>>0;
 seed^=seed>>>15;
 var dx=(xx-col*37-18.5+(((seed>>>7)&7)-3.5))*.91,
     dy=yy-row*31-15.5+(((seed>>>12)&7)-3.5);
 var rr=dx*dx+dy*dy,r2=51+((seed>>>4)&31)*1.55;
 if(rr>r2*1.62||(seed&7)===0)return 0;
 var rim=1-Math.min(1,Math.abs(rr-r2)/(r2*.46));
 var well=1-Math.min(1,rr/(r2*.63));
 var radial=Math.max(.06,Math.sqrt(rr));
 var ribs=Math.abs((dx*dx-dy*dy)/(radial*radial))*(.92-.22*Math.min(1,rr/r2));
 return rim*(.65+.55*ribs)-well*.73;
}

var reefColonyRGB=[0,0,0],worldStoneFaceRGB=[0,0,0],worldStoneTransitionRGB=[0,0,0];
function geologyTint(r,x,y,out,texel){
 var special=r.ice||r.temple||r.mine||r.glow;
 var t=Math.max(0,Math.min(1,(y-2800)/4000)),u=Math.max(0,Math.min(1,(y-7200)/4000));t=t*t*(3-2*t);u=u*u*(3-2*u);
 out=out||[0,0,0];
 if(special){
  var base=r.tint||(r.ice?[133,184,205]:[81,49,54]);
  out[0]=base[0];out[1]=base[1];out[2]=base[2];
 }else{
  out[0]=90+(72-90)*t+(48-72)*u;out[1]=117+(99-117)*t+(68-99)*u;out[2]=106+(112-106)*t+(88-112)*u;
 }
 // Only callers that rasterize a foreground face pass a texel footprint.
 // Backdrop renderers choose the same atlas explicitly at a softer blend.
 if(texel>0&&!r.ship&&typeof worldStonePattern==='function'){
  var stone=worldStoneKind(r,x,y),blend=!special&&y>6710&&y<7600,
      opaque=worldStonePattern(blend?'limestone':stone,x,y,texel,worldStoneFaceRGB);
  // Weathering becomes slate over a broad interval, not at a sharp layer line.
  if(blend){
   var trans=reefEase((y-6710)/890);
   worldStonePattern('slate',x,y,texel,worldStoneTransitionRGB);
   for(var tCh=0;tCh<3;tCh++)worldStoneFaceRGB[tCh]+=(worldStoneTransitionRGB[tCh]-worldStoneFaceRGB[tCh])*trans;
  }
  var mix=opaque*(r.temple?.78:r.ice?.62:r.glow?.64:r.mine?.58:.49);
  for(var ch=0;ch<3;ch++)out[ch]+=(worldStoneFaceRGB[ch]-out[ch])*mix;
 }
 if(special)return out;
 var reef=r.ship?0:reefMaterialAt(x,y);
 if(reef){
  var bed=Math.sin(y*.064+x*.0066+Math.sin(x*.013)*.55),
      bloom=Math.sin(x*.009+y*.014)*.60+.40*Math.sin(y*.039-x*.015),
      cup=reefCorallite(x,y),grain=Math.sin(x*.159+y*.105)*Math.sin(y*.143-x*.137);
  out[0]+=reef*(21+12*bed+8*bloom+17*cup+4*grain);
  out[1]+=reef*(-10+3*bed-6*bloom+12*cup+3*grain);
  out[2]+=reef*(-9+4*bed+3*bloom+12*cup+3*grain);
  if(typeof reefColonySample==='function'){
   var motif=reefColonySample(x,y,false,reefColonyRGB)*reef*.59;
   out[0]+=(reefColonyRGB[0]-out[0])*motif;
   out[1]+=(reefColonyRGB[1]-out[1])*motif;
   out[2]+=(reefColonyRGB[2]-out[2])*motif;
  }
 }
 return out;
}

// One sampler for collision-face sprites, streamed tiles and catalogue art.
// All coordinates are world-space: a block or sediment lens crosses LOD/tile
// boundaries without a change of origin. No random state or per-pixel objects.
function stoneBlockLight(x,y,grain){
 var course=y+2.6*Math.sin(x*.009)+1.4*Math.sin(x*.032+y*.006);
 var row=Math.floor(course/79),v=course-row*79;
 var width=171+27*Math.sin(row*2.31),along=x+row*97+2.3*Math.sin(y*.035+x*.007);
 var col=Math.floor(along/width),u=along-col*width;
 var joint=Math.min(u,width-u,v,79-v);
 var bevel=Math.max(0,1-Math.min(u,v)/9)-.55*Math.max(0,1-Math.min(width-u,79-v)/7);
 var mortar=Math.max(0,1-joint/4.7),block=Math.sin(col*7.13+row*4.83);
 return .79+.052*block+.023*grain+.074*bevel-.24*mortar;
}
function geologyFaceLight(r,wx,wy,lightD){
 var exposure=Math.exp(Math.min(lightD,0)/98);
 // Tilted sediment, long discontinuous lenses and modest mineral grain;
 // keep playable surfaces distinctly lighter than distant background relief.
 var dip=wy*.014+wx*.0024+Math.sin(wx*.0031)*1.23;
 var bed=Math.sin(dip),grain=Math.sin(wx*.055+wy*.038)*Math.sin(wy*.063-wx*.031);
 if(r.temple)return typeof worldStonePattern==='function' ? .83+.12*exposure+.028*grain : stoneBlockLight(wx,wy,grain);
 if(r.ice||r.ship)return (.72+.28*Math.exp(Math.min(lightD,0)/180))*
    (1+.06*Math.sin(wy*.017+wx*.002))*(.96+.04*Math.sin(wx*.035+Math.sin(wy*.022)*2));
 var fine=Math.sin(dip*2.76+Math.sin(wx*.009)*.7);
 var lens=Math.max(0,(fine-.62)*2.6)*Math.max(0,Math.sin(wx*.005+wy*.002));
 if(r.mine)return .73+.066*bed+.055*lens+.027*grain+.045*exposure;
 if(r.glow&&wx>11000&&wx<18700&&wy>12650&&wy<17800){
  // Cooling cracks in the caldera run through stacked basalt flow bands;
  // anchored in world space so neither tiles nor outer shells show a join.
  var ash=wy*.020+Math.sin(wx*.0041)*1.15+wx*.0019,
      pillar=wx*.031+wy*.0018+Math.sin(wy*.012)*.35,
      joint=Math.max(0,.36-Math.abs(Math.sin(pillar))),rib=Math.sin(pillar)*.027;
  return .725+.16*exposure+.043*Math.sin(ash)+.035*lens+.03*grain+rib-.22*joint;
 }
 return .73+.18*exposure+.043*bed+.025*fine+.052*lens+.022*grain;
}
