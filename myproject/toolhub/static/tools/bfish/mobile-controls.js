/* Touch controls: independent captured pointers, analogue steering, safe-area layout. */
// A touch-capable Windows machine can still have mouse/trackpad as its primary pointer.
var preferredPointer=matchMedia('(pointer: coarse)'), primaryFinePointer=matchMedia('(pointer: fine), (hover: hover)');
var MOBILE_INPUT={enabled:!primaryFinePointer.matches&&(preferredPointer.matches||navigator.maxTouchPoints>0),x:0,y:0,dash:false,pointer:null};
var inputModeChosen=false;
var mobileStyle=document.createElement('style');mobileStyle.textContent=`
#t-stick{display:none;position:absolute;width:144px;height:144px;left:calc(26px + env(safe-area-inset-left));bottom:calc(30px + env(safe-area-inset-bottom));border:1px solid #a8f4df66;border-radius:50%;background:radial-gradient(circle,#8ce8c718 0 28%,transparent 29% 58%,#8ce8c714 59%);pointer-events:auto;touch-action:none;user-select:none;box-shadow:inset 0 0 25px #8ce8c714}#t-stick:before,#t-stick:after{content:'';position:absolute;background:#b1f0df25;left:18%;right:18%;height:1px;top:50%}#t-stick:after{transform:rotate(90deg)}#t-stick-knob{position:absolute;width:58px;height:58px;left:42px;top:42px;border-radius:50%;border:1px solid #b9ffebaa;background:radial-gradient(circle at 35% 30%,#c0ffe9a0,#448f9c88);box-shadow:0 5px 20px #001a2c80;pointer-events:none}#t-stick span{position:absolute;top:-25px;width:100%;text-align:center;color:#b6dcd6;font-size:11px;letter-spacing:3px;pointer-events:none}#t-fullscreen-menu{margin-left:12px}.touch-game #t-stick{display:block}.touch-game #t-dash{display:flex;flex-direction:column;align-items:center;justify-content:center;width:112px;height:112px;right:calc(28px + env(safe-area-inset-right));bottom:calc(44px + env(safe-area-inset-bottom));border:2px solid #a1f4cf99;background:radial-gradient(circle at 35% 25%,#83eccb55,#16757566);box-shadow:0 0 30px #67e8c119;user-select:none;font-size:21px;font-weight:700;touch-action:none}.touch-game #t-dash small{font-size:11px;font-weight:400;margin-top:5px;color:#bce8d8}.touch-game #t-dash.held{background:#8ce8c799;transform:scale(.96)}.touch-game #t-dash.exhausted{border-color:#d2ac7066;color:#c3b9a2}.touch-game .t-top{top:calc(10px + env(safe-area-inset-top));left:calc(12px + env(safe-area-inset-left));right:calc(12px + env(safe-area-inset-right));gap:8px}.touch-game .t-stats{min-width:0;width:145px;padding:9px 12px}.touch-game .t-brand{font-size:8px;letter-spacing:2px}.touch-game .t-stats strong{font-size:18px;margin:2px 0}.touch-game .t-meters{width:145px;padding:9px 12px}.touch-game .t-bar{margin:3px 0 5px;height:4px}.touch-game .t-small{font-size:10px;line-height:1.65}.touch-game .t-bottom{top:calc(128px + env(safe-area-inset-top));bottom:auto;left:calc(12px + env(safe-area-inset-left));right:calc(12px + env(safe-area-inset-right));max-width:none;padding:0;border:0;box-shadow:none;background:none;backdrop-filter:none;pointer-events:none}.touch-game .t-bottom .t-kicker,.touch-game #t-shallow-hint{display:none}.touch-game .t-controls{margin-top:6px;gap:6px}.touch-game .t-controls .t-btn{padding:8px 11px;min-height:40px;background:#082332bd;font-size:12px}.touch-game #t-map{inset:calc(12px + env(safe-area-inset-top)) 12px calc(12px + env(safe-area-inset-bottom));z-index:8}.touch-game #t-map button{min-height:44px}.touch-game .t-menu{z-index:10}.touch-game .t-card{max-height:calc(100dvh - 20px);padding:23px}.touch-game canvas#gameCanvas{height:100dvh}.touch-game #t-fullscreen-menu{font-size:13px;padding:13px 16px}
@media (orientation:landscape) and (max-height:560px){.touch-game .t-bottom{top:calc(10px + env(safe-area-inset-top));left:50%;right:auto;transform:translateX(-50%);width:300px;text-align:center}.touch-game .t-controls{justify-content:center}.touch-game #t-goal,.touch-game #t-nav{display:none}.touch-game #t-stick{width:126px;height:126px;bottom:calc(18px + env(safe-area-inset-bottom))}.touch-game #t-stick-knob{left:33px;top:33px}.touch-game #t-dash{bottom:calc(24px + env(safe-area-inset-bottom));width:104px;height:104px}.touch-game .t-card h1{font-size:30px}.touch-game .t-grid{margin:8px 0}.touch-game .t-card p{font-size:12px}}
`;document.head.appendChild(mobileStyle);document.body.classList.toggle('touch-game',MOBILE_INPUT.enabled);
var stick=document.createElement('div');stick.id='t-stick';stick.setAttribute('role','group');stick.setAttribute('aria-label','游动方向摇杆');stick.innerHTML='<span>拖动游动</span><div id="t-stick-knob"></div>';el('t-playing').appendChild(stick);
function clearMobileInput(){
 var sd=MOBILE_INPUT.pointer, dd=dashPointer, dash=el('t-dash');
 MOBILE_INPUT.x=0;MOBILE_INPUT.y=0;MOBILE_INPUT.dash=false;MOBILE_INPUT.pointer=null;dashPointer=null;sprintPointer=false;
 if(sd!==null&&stick.hasPointerCapture(sd))stick.releasePointerCapture(sd);
 if(dd!==null&&dash.hasPointerCapture(dd))dash.releasePointerCapture(dd);
 el('t-stick-knob').style.transform='';dash.classList.remove('held');
}
function setTouchInput(enabled){
 if(MOBILE_INPUT.enabled===enabled)return;
 clearMobileInput();
 MOBILE_INPUT.enabled=enabled;document.body.classList.toggle('touch-game',enabled);
 mouseSX=W/2;mouseSY=H/2;
}
function detectControlInput(e){
 if(!e.isTrusted)return;
 if(e.pointerType==='mouse'||e.pointerType==='pen'){
  if(e.type==='pointermove'&&(MOBILE_INPUT.pointer!==null||dashPointer!==null))return;
  inputModeChosen=true;setTouchInput(false);
 }else if(e.pointerType==='touch'&&e.type==='pointerdown'&&(e.target===canvas||e.target.closest('#t-start,#t-stick,#t-dash'))){
  inputModeChosen=true;setTouchInput(true);
 }
}
document.addEventListener('pointerdown',detectControlInput,true);
document.addEventListener('pointermove',detectControlInput,true);
function refreshInputDefault(){
 if(!inputModeChosen)setTouchInput(!primaryFinePointer.matches&&(preferredPointer.matches||navigator.maxTouchPoints>0));
}
[preferredPointer,primaryFinePointer].forEach(function(media){
 if(media.addEventListener)media.addEventListener('change',refreshInputDefault);
 else if(media.addListener)media.addListener(refreshInputDefault);
});
function stickMove(e){if(MOBILE_INPUT.pointer!==e.pointerId)return;var r=stick.getBoundingClientRect(),dx=e.clientX-r.left-r.width/2,dy=e.clientY-r.top-r.height/2,limit=r.width*.32,d=Math.hypot(dx,dy),mag=Math.min(1,d/limit);if(d<limit*.13){MOBILE_INPUT.x=0;MOBILE_INPUT.y=0;}else{var speed=(mag-.13)/.87;MOBILE_INPUT.x=dx/d*speed;MOBILE_INPUT.y=dy/d*speed;}var scale=d>limit?limit/d:1;el('t-stick-knob').style.transform='translate('+dx*scale+'px,'+dy*scale+'px)';}
stick.addEventListener('pointerdown',function(e){if(e.pointerType!=='touch'||!MOBILE_INPUT.enabled||gameState!=='playing'||expedition.map||MOBILE_INPUT.pointer!==null)return;e.preventDefault();MOBILE_INPUT.pointer=e.pointerId;stick.setPointerCapture(e.pointerId);stickMove(e);});stick.addEventListener('pointermove',function(e){if(MOBILE_INPUT.pointer===e.pointerId){e.preventDefault();stickMove(e);}});
['pointerup','pointercancel','lostpointercapture'].forEach(function(name){stick.addEventListener(name,function(e){if(MOBILE_INPUT.pointer!==e.pointerId)return;MOBILE_INPUT.pointer=null;MOBILE_INPUT.x=0;MOBILE_INPUT.y=0;el('t-stick-knob').style.transform='';});});
var dashPointer=null;el('t-dash').innerHTML='冲刺<small>按住加速</small>';
el('t-dash').onpointerdown=function(e){if(e.pointerType!=='touch'||!MOBILE_INPUT.enabled||gameState!=='playing'||expedition.map||dashPointer!==null)return;e.preventDefault();dashPointer=e.pointerId;e.currentTarget.setPointerCapture(e.pointerId);MOBILE_INPUT.dash=true;e.currentTarget.classList.add('held');};
['pointerup','pointercancel','lostpointercapture'].forEach(function(name){el('t-dash').addEventListener(name,function(e){if(dashPointer!==e.pointerId)return;dashPointer=null;MOBILE_INPUT.dash=false;el('t-dash').classList.remove('held');});});
window.addEventListener('blur',clearMobileInput);document.addEventListener('visibilitychange',function(){if(document.hidden)clearMobileInput();});
var mobileSync=fullSync;fullSync=function(){mobileSync();if(gameState!=='playing'||expedition.map)clearMobileInput();el('t-stick').style.visibility=gameState==='playing'&&!expedition.map?'visible':'hidden';el('t-dash').style.visibility=gameState==='playing'&&!expedition.map?'visible':'hidden';el('t-dash').classList.toggle('exhausted',expedition.stamina<=4);};
function addFullscreenButton(id,container){var b=document.createElement('button');b.id=id;b.className='t-btn';b.textContent='全屏';b.onclick=toggleGameFullscreen;container.appendChild(b);}
addFullscreenButton('t-fullscreen',el('t-pause').parentElement);addFullscreenButton('t-fullscreen-menu',el('t-start').parentElement);
async function toggleGameFullscreen(){
 clearMobileInput();
 try{var active=document.fullscreenElement||document.webkitFullscreenElement;if(active){var exit=document.exitFullscreen||document.webkitExitFullscreen;await exit.call(document);return;}var root=document.documentElement,enter=root.requestFullscreen||root.webkitRequestFullscreen;if(enter){await enter.call(root);if(MOBILE_INPUT.enabled&&screen.orientation&&screen.orientation.lock)screen.orientation.lock('landscape').catch(function(){});return;}}
 catch(error){}
 // iPhone browsers without element fullscreen can still leave the framed tool view.
 if(window.top!==window.self){window.top.location.href=location.href;return;}
 document.body.classList.toggle('immersive');el('t-fullscreen').textContent=document.body.classList.contains('immersive')?'退出沉浸':'全屏';banner('此浏览器不支持原生全屏 · 可横屏或添加到主屏幕游玩');
}
['fullscreenchange','webkitfullscreenchange'].forEach(function(name){document.addEventListener(name,function(){clearMobileInput();var active=!!(document.fullscreenElement||document.webkitFullscreenElement);el('t-fullscreen').textContent=active?'退出全屏':'全屏';el('t-fullscreen-menu').textContent=active?'退出全屏':'全屏';setTimeout(resizeCanvas,80);});});

var immersiveStyle=document.createElement("style");immersiveStyle.textContent=".immersive .t-brand,.immersive #t-goal,.immersive #t-nav,.immersive #t-shallow-hint{display:none!important}";document.head.appendChild(immersiveStyle);
