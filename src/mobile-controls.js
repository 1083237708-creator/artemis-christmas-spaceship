const style = document.createElement('style');
style.textContent = `
#mobile-pad{position:fixed;inset:auto 0 max(12px,env(safe-area-inset-bottom));z-index:20;display:none;pointer-events:none;font:12px system-ui;color:#f8e8d3}
#mobile-pad .mp-stick{position:absolute;left:18px;bottom:76px;width:116px;height:116px;border:1px solid #f0c58a80;border-radius:50%;background:#17131acc;pointer-events:auto;touch-action:none}
#mobile-pad .mp-knob{position:absolute;width:48px;height:48px;left:33px;top:33px;border-radius:50%;background:#d7a66c88;border:1px solid #ffe0b5}
#mobile-pad .mp-actions{position:absolute;right:12px;bottom:80px;display:grid;grid-template-columns:repeat(2,62px);gap:7px;pointer-events:auto}
#mobile-pad button{min-height:42px;padding:0 7px;border:1px solid #f5d9a966;border-radius:9px;background:#17131add;color:#fff;font-size:11px}
#mobile-pad .mp-look{position:absolute;right:12px;bottom:188px;padding:6px 10px;background:#17131acc;border:1px solid #f5d9a966;border-radius:8px;pointer-events:none}
#mobile-pad .mp-status{position:absolute;right:12px;top:95px;max-width:150px;text-align:right;color:#f4d6aa;text-shadow:0 1px 5px #000}
@media(pointer:coarse){#mobile-pad{display:block}.masthead{max-width:100%}#mobile-pad .mp-stick{bottom:86px}#mobile-pad .mp-actions{bottom:90px}}
`;
document.head.append(style);
const root=document.createElement('div');
root.id='mobile-pad';
root.innerHTML=`
<div class="mp-stick" aria-label="虚拟摇杆"><div class="mp-knob"></div></div>
<div class="mp-look">拖动屏幕右侧可转动视角</div>
<div class="mp-actions">
<button data-action="gift">拆礼盒</button><button data-action="gravity">失重</button>
<button data-action="voyage">穿窗 / 回舱</button><button data-action="wire">工程视图</button>
<button data-action="crouch">蹲下 / 站起</button><button data-action="reset">松开移动</button>
</div>
<div class="mp-status" id="mp-status">虚拟摇杆已就绪 · 无需摄像头</div>`;
document.body.append(root);
const status=root.querySelector('#mp-status');
const emit=(name,detail={})=>window.dispatchEvent(new CustomEvent('artemis:'+name,{detail}));
const movement={KeyW:false,KeyA:false,KeyS:false,KeyD:false};
function setMove(code,on){if(movement[code]===on)return;movement[code]=on;emit('move',{code,on});}
function release(){Object.keys(movement).forEach(k=>setMove(k,false));}
const stick=root.querySelector('.mp-stick'),knob=root.querySelector('.mp-knob');
let stickId=null,origin=null;
stick.addEventListener('pointerdown',e=>{stickId=e.pointerId;origin={x:e.clientX,y:e.clientY};stick.setPointerCapture(e.pointerId);updateStick(e);});
function updateStick(e){
 if(stickId!==e.pointerId||!origin)return;
 const dx=e.clientX-origin.x,dy=e.clientY-origin.y,len=Math.hypot(dx,dy),scale=Math.min(34/Math.max(len,1),1);
 const x=dx*scale,y=dy*scale;knob.style.transform=`translate(${x}px,${y}px)`;
 const ax=Math.abs(x),ay=Math.abs(y),dead=10;
 setMove('KeyW',y < -dead && ay>ax*.72);setMove('KeyS',y>dead&&ay>ax*.72);
 setMove('KeyA',x < -dead && ax>ay*.72);setMove('KeyD',x>dead&&ax>ay*.72);
}
stick.addEventListener('pointermove',updateStick);
function endStick(e){if(stickId!==e.pointerId)return;stickId=null;origin=null;knob.style.transform='';release();}
stick.addEventListener('pointerup',endStick);stick.addEventListener('pointercancel',endStick);
root.querySelectorAll('[data-action]').forEach(b=>b.addEventListener('click',()=>{
 const action=b.dataset.action;if(action==='reset'){release();status.textContent='已停止移动';return;}emit('action',{action});
}));
