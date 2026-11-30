/* Occlusion plane: fish pass behind rooted plants and the wreck's broken near hull. */
var OCEAN_FOREGROUND=[];
// A low debris ridge meets the keel. Its uneven bottom stays above the charted coral bypass.
var terrainBeforeWreckRest=RK_init;
RK_init=function(){
 terrainBeforeWreckRest();
 var s=SHALLOW_WRECK,r={name:'沉船碎礁与泥沙',ax:s.x,ay:s.y,blobs:[
  -778,306,91, -645,315,107, -486,330,129, -300,355,128,
  -123,350,119, 30,343,115, 207,351,111, 371,348,102,
  510,329,88, 638,313,72, 742,290,48
 ],caves:[],k:55,z:1,tint:[71,93,94],organic:12,hang:false,wreckBed:true};
 rkBake(r);RK_list.push(r);
};
var bakeBeforeForeground=bakeBackgrounds;bakeBackgrounds=async function(){await bakeBeforeForeground();await bootYield();OCEAN_FOREGROUND=[];
 SHALLOW_SCENERY.plants.forEach(function(p,i){if(i%4!==1||Math.abs(p.x-SHALLOW_WRECK.x)<900||plantTouchesIce(p))return;var s=.65+(i%4)*.1;OCEAN_FOREGROUND.push({x:p.x,y:p.y+6,h:Math.min(720,p.h*s),w:Math.min(180,p.w*s*1.18),sprite:SHALLOW_SCENERY.sprites[p.sprite],phase:p.phase});});
 var lookup=new Map(DECOR_CATALOGUE.map(e=>[e.canvas,e])),corals=0;WORLD_DECORS.forEach(function(d){var art=DECOR[d.z][d.spr],e=lookup.get(art);if(!e||e.kind!=='珊瑚'||e.height>200||Math.abs(d.x-SHALLOW_WRECK.x)<900||plantTouchesIce(d))return;if(corals++%6!==0)return;OCEAN_FOREGROUND.push({x:d.x,y:d.y,h:e.height*d.s*1.45,w:e.width*d.s*1.45,sprite:art,phase:d.ph});});

 [0,1].forEach(function(i){var c=SHALLOW_SCENERY.sprites[i];DECOR_CATALOGUE.push({name:i?'超前景宽叶海草':'超前景长海带',kind:'超前景',zone:i?'shallow':'kelp',region:'浅海岩床',canvas:c,width:192,height:1536,note:'根部附着真实岩床 · 在鱼之后绘制，产生局部遮挡'});});
 var coral=DECOR_CATALOGUE.find(e=>e.name==='粉枝珊瑚');if(coral)DECOR_CATALOGUE.push({name:'超前景分枝珊瑚',kind:'超前景',zone:'shallow',region:'浅海岩床',canvas:coral.canvas,width:coral.width,height:coral.height,note:'前侧珊瑚枝条 · 局部遮住经过的鱼，不添加前景岩块'});
};
function drawOceanForeground(time){ctx.save();ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';for(var i=0;i<OCEAN_FOREGROUND.length;i++){var p=OCEAN_FOREGROUND[i];if(Math.abs(p.x-cam.x)>W/(2*cam.z)+p.w||p.y<cam.y-H/(2*cam.z)-20||p.y-p.h>cam.y+H/(2*cam.z)+30)continue;var shift=0;ctx.save();ctx.translate(p.x+shift,p.y);applyRootTransform(p);if(!p.upright)ctx.rotate(Math.sin(time*.48+p.phase)*.008);ctx.globalAlpha=1;ctx.drawImage(p.sprite,-p.w/2,-p.h,p.w,p.h);ctx.restore();}
 // Only physical hull timbers occlude the player; no independent cover over valid rooms.
 var s=SHALLOW_WRECK,p=s.paint;
 if(p&&Math.abs(s.x-cam.x)<W/(2*cam.z)+1530&&Math.abs(s.y-85-cam.y)<H/(2*cam.z)+430)
  ctx.drawImage(p.skin,s.x+p.x,s.y+p.y,p.w,p.h);
 ctx.restore();}
