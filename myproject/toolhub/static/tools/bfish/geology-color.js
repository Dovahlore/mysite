/* Shared main/worker palette. Ordinary adjoining rocks share world-space colour. */
function geologyTint(r,x,y,out){
 if(r.ice||r.temple||r.mine||r.glow)return r.tint||(r.ice?[133,184,205]:[81,49,54]);
 var t=Math.max(0,Math.min(1,(y-2800)/4000)),u=Math.max(0,Math.min(1,(y-7200)/4000));t=t*t*(3-2*t);u=u*u*(3-2*u);
 out=out||[0,0,0];out[0]=90+(72-90)*t+(48-72)*u;out[1]=117+(99-117)*t+(68-99)*u;out[2]=106+(112-106)*t+(88-112)*u;return out;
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
 if(r.temple)return stoneBlockLight(wx,wy,grain);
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
