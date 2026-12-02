/* Periodic world-space albedo for terrain faces and cavern back walls.
   Real cave masks, collision SDF, and existing light sources are independent. */
'use strict';
var WORLD_STONE_MATERIALS={
 limestone:{seed:9351,cols:[73,90,79,151,145,112],spanX:430,spanY:390},
 slate:{seed:2541,cols:[39,60,78,96,121,134],spanX:480,spanY:410},
 ice:{seed:6754,cols:[59,105,152,169,211,229],spanX:510,spanY:420},
 mine:{seed:2326,cols:[51,56,61,126,119,105],spanX:450,spanY:376},
 basalt:{seed:9072,cols:[49,36,42,157,81,72],spanX:490,spanY:462},
 temple:{seed:1043,cols:[39,51,55,132,146,142],spanX:465,spanY:444}
};
var WORLD_STONE_SIDE=384;
function stoneClamp(v){return Math.max(0,Math.min(1,v));}
function stoneEase(v){v=stoneClamp(v);return v*v*(3-2*v);}
function stoneMod(x,m){return ((x%m)+m)%m;}
function worldStoneGrid(span,seed){
 var a=new Float32Array(span*span),s=seed;
 for(var i=0;i<a.length;i++){s=(Math.imul(s,1664525)+1013904223)>>>0;a[i]=(s>>>8)/16777216;}
 return a;
}
function worldStoneNoise(a,g,u,v){
 var p=u*g,q=v*g,i=Math.floor(p),j=Math.floor(q),x=p-i,y=q-j;x=x*x*(3-2*x);y=y*y*(3-2*y);
 i=stoneMod(i,g);j=stoneMod(j,g);
 var k=(i+1)%g,l=(j+1)%g,b=j*g,c=l*g,e=a[b+i]+(a[b+k]-a[b+i])*x,f=a[c+i]+(a[c+k]-a[c+i])*x;
 return e+(f-e)*y;
}
function worldStoneCanvas(n){
 var c=typeof OffscreenCanvas!=='undefined'?new OffscreenCanvas(n,n):document.createElement('canvas');
 c.width=c.height=n;return c;
}
function worldStoneAtlas(kind){
 var cfg=WORLD_STONE_MATERIALS[kind]||WORLD_STONE_MATERIALS.limestone;
 if(cfg.mips)return cfg;
 const size=WORLD_STONE_SIDE,canvas=worldStoneCanvas(size),g=canvas.getContext('2d',{willReadFrequently:true}),
       data=g.createImageData(size,size),rgba=data.data,base=cfg.cols;
 const a=worldStoneGrid(5,cfg.seed), b=worldStoneGrid(13,cfg.seed+172),
       c=worldStoneGrid(33,cfg.seed+299), d=worldStoneGrid(73,cfg.seed+395);
 const tau=2*Math.PI;
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const u=(x+.5)/size,v=(y+.5)/size,
        low=worldStoneNoise(a,5,u,v),med=worldStoneNoise(b,13,u,v),
        fine=worldStoneNoise(c,33,u,v),micro=worldStoneNoise(d,73,u,v),
        slant=tau*(6*v+u)+1.72*(low-.5)+.52*(med-.5),
        vein1=Math.abs(Math.sin(tau*(3*u-v)+1.9*low+.52*med)),
        vein2=Math.abs(Math.sin(tau*(2*u+4*v)+1.92*med)),
        band=.5+.5*Math.sin(slant);
  let lum=.37+.34*low+.26*(med-.5)+.17*(fine-.5)+.075*(micro-.5);
  let strength=.87, hues=0;
  if(kind==='limestone'){
   const bed=stoneEase((band-.44)/.41), pore=stoneEase((fine-.68)/.26)*stoneEase((med-.24)/.65);
   lum+=.13*(bed-.45)-.16*pore+.059*(vein1<.07);
  }else if(kind==='slate'){
   const split=(1-stoneEase(vein1/.14))*(.31+.69*band),fleck=stoneEase((micro-.79)/.18)*fine;
   lum+=.12*(band-.44)-.16*split+.17*fleck;
  }else if(kind==='ice'){
   const stria=.5+.5*Math.sin(tau*(8*v+u)+.84*Math.sin(tau*u)+1.55*low),
         split=(1-stoneEase(vein1/.13))*.17+(1-stoneEase(vein2/.10))*.12;
   lum+=.14*(stria-.42)+split+.05*(fine-.3);
   hues=1.3*(stria-.5);strength=.79;
  }else if(kind==='mine'){
   const seep=stoneEase((low+.55*band-.53)/.72), grain=stoneEase((fine-.78)/.18);
   lum+=.12*(band-.36)-.14*seep+.11*grain;hues=(seep-.4)*10;
  }else if(kind==='basalt'){
   const split=(1-stoneEase(vein1/.095))*(.52+.48*low),
         char=stoneEase((med+fine*.32-.59)/.63);
   lum+=.14*(band-.56)-.23*char-.15*split;
   hues=10.7*split+5.7*(band-.3);strength=.92;
  }else if(kind==='temple'){
   const row=Math.floor(6*v),sy=6*v-row,sx=stoneMod(3*u+.5*(row%2),1),
         chipped=(med-.5)*.023+(fine-.5)*.012,
         joint=Math.min(sx,1-sx,sy*.53,(1-sy)*.53)+chipped,
         mortar=1-stoneEase(joint/.021),lip=1-stoneEase((joint-.018)/.022);
   lum=.50+.24*(low-.5)+.16*(med-.5)+.12*(fine-.5)+.058*(micro-.5)
     -.42*mortar+.14*lip*(1-mortar)+.03*(.55-sy);
   hues=4*(low-.48);strength=1;
  }
  lum=stoneClamp(lum);
  const i=(y*size+x)*4;
  rgba[i]=base[0]+(base[3]-base[0])*lum+hues;
  rgba[i+1]=base[1]+(base[4]-base[1])*lum-hues*.15;
  rgba[i+2]=base[2]+(base[5]-base[2])*lum-hues*.24;
  rgba[i+3]=Math.round(255*strength);
 }
 g.putImageData(data,0,0);
 cfg.mips=[{n:size,a:rgba}];
 for(let n=size/2;n>=24;n/=2){
  let c2=worldStoneCanvas(n),g2=c2.getContext('2d',{willReadFrequently:true});
  g2.imageSmoothingEnabled=true;g2.imageSmoothingQuality='high';
  g2.drawImage(canvas,0,0,n,n);cfg.mips.push({n,a:g2.getImageData(0,0,n,n).data});
 }
 return cfg;
}
function worldStoneKind(r,x,y){
 if(r.temple)return 'temple';
 if(r.ice)return 'ice';
 if(r.mine)return 'mine';
 if(r.glow)return 'basalt';
 return y>=7150?'slate':'limestone';
}
/* Sample independent of procedural zoom. Select an anti-alias mip by the
   actual pixel footprint of the receiving raster, not by camera motion. */
function worldStonePattern(kind,x,y,texel,out){
 const cfg=worldStoneAtlas(kind);
 let d=Math.max(1,(texel||1)*WORLD_STONE_SIDE/Math.min(cfg.spanX,cfg.spanY)),
     index=Math.min(cfg.mips.length-1,Math.max(0,Math.round(Math.log2(d)))),
     m=cfg.mips[index],n=m.n;
 let ux=x/cfg.spanX,vy=y/cfg.spanY;
 ux-=Math.floor(ux);vy-=Math.floor(vy);
 let i=(Math.floor(vy*n)*n+Math.floor(ux*n))*4;
 out[0]=m.a[i];out[1]=m.a[i+1];out[2]=m.a[i+2];
 return m.a[i+3]/255;
}
