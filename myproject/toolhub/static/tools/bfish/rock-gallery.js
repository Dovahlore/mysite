/* A proper rock hall inside the kelp massif, not a small pocket cut open to sea. */
'use strict';
var ROCK_GALLERY={
 name:'海藻石窟',
 center:[5820,6420],
 routes:[
  {p:[[5800,5920],[5580,6130],[5700,6340],[5820,6420]],r:150},
  {p:[[5820,6420],[6150,6400],[6440,6260],[6490,6035]],r:145},
  {p:[[6100,6560],[6250,6720],[6540,6750],[6760,6690],[7070,6620]],r:140}
 ],
 chambers:[{p:[[5720,6420],[6030,6420]],r:405}]
};
var beforeRockGallery=RK_init;
RK_init=function(){
 beforeRockGallery();
 var reef=RK_list.find(r=>r.name==='海藻巨柱林');if(!reef)return;
 // Add a substantial basal shoulder before carving; leave an uninterrupted
 // roof and three staggered side passages instead of notching little unsupported triangles.
 reef.boxes.push(110,362,1000,900,270);
 reef.cavernRearTheme='kelp-basalt';
 reef.cavernRearPaths=[];
 var passages=ROCK_GALLERY.routes.concat(ROCK_GALLERY.chambers);
 passages.forEach(p=>carvePath(reef,p.p,p.r));
 // Keep the original surveyed gallery and its open mouths at the same coordinates.
 var main=WORLD_ROUTES.find(r=>r.name==='海藻林回廊');
 if(main){carvePath(reef,main.points,248);addCavernRearPaths(reef,[{p:main.points,r:275}]);}
 addCavernRearPaths(reef,passages);
 RK_chambers.push({x:ROCK_GALLERY.center[0],y:ROCK_GALLERY.center[1],r:415});
 reef.surfaceCache=null;reef.rearUnderlay=null;rkBake(reef);
};
