const style = document.createElement('style');
style.textContent = `
#mobile-pad{position:fixed;inset:auto 0 max(12px,env(safe-area-inset-bottom));z-index:20;display:none;pointer-events:none;font:12px system-ui;color:#f8e8d3}
#mobile-pad .mp-stick{position:absolute;left:18px;bottom:76px;width:116px;height:116px;border:1px solid #f0c58a80;border-radius:50%;background:#17131acc;pointer-events:auto;touch-action:none}
#mobile-pad .mp-knob{position:absolute;width:48px;height:48px;left:33px;top:33px;border-radius:50%;background:#d7a66c88;border:1px solid #ffe0b5}
#mobile-pad .mp-actions{position:absolute;right:12px;bottom:80px;display:grid;grid-template-columns:repeat(2,62px);gap:7px;pointer-events:auto}
#mobile-pad button{min-height:42px;padding:0 7px;border:1px solid #f5d9a966;border-radius:9px;background:#17131add;color:#fff;font-size:11px}
#mobile-pad .mp-look{position:absolute;right:12px;bottom:188px;padding:6px 10px;background:#17131acc;border:1px solid #f5d9a966;border-radius:8px;pointer-events:none}
#mobile-pad .mp-camera{position:absolute;right:12px;top:95px;pointer-events:auto}
#mobile-pad .mp-status{position:absolute;right:12px;top:139px;max-width:150px;text-align:right;color:#f4d6aa;text-shadow:0 1px 5px #000}
#mp-video{position:fixed;width:1px;height:1px;opacity:.01;right:0;bottom:0;pointer-events:none}
#mp-preview{position:fixed;right:12px;top:178px;width:104px;height:78px;object-fit:cover;transform:scaleX(-1);border:1px solid #d9b27d88;border-radius:8px;z-index:21;display:none}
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
<button class="mp-camera" id="mp-camera">开启手势识别</button>
<div class="mp-status" id="mp-status">触屏控制就绪</div>`;
document.body.append(root);
const video=document.createElement('video');
video.id='mp-video';video.playsInline=true;video.autoplay=true;video.muted=true;
document.body.append(video);
const preview=document.createElement('video');
preview.id='mp-preview';preview.playsInline=true;preview.autoplay=true;preview.muted=true;
document.body.append(preview);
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
 const action=b.dataset.action;if(action==='reset'){release();return;}emit('action',{action});
}));
let lookPointer=null,lastLook=null;
const canvas=()=>document.querySelector('#viewport canvas');
document.addEventListener('pointerdown',e=>{
 if(!matchMedia('(pointer:coarse)').matches||e.target.closest('#mobile-pad'))return;
 if(e.clientX<innerWidth*.43)return;
 lookPointer=e.pointerId;lastLook={x:e.clientX,y:e.clientY};
},{passive:true});
document.addEventListener('pointermove',e=>{
 if(e.pointerId!==lookPointer||!lastLook)return;
 const dx=e.clientX-lastLook.x,dy=e.clientY-lastLook.y;lastLook={x:e.clientX,y:e.clientY};
 emit('look',{dx,dy});
},{passive:true});
function endLook(e){if(e.pointerId===lookPointer){lookPointer=null;lastLook=null;}}
document.addEventListener('pointerup',endLook);document.addEventListener('pointercancel',endLook);
let stream=null,landmarker=null,lastVideoTime=-1,lastHand=null,lastPinch=0,raf=0;
const cameraButton=root.querySelector('#mp-camera');
cameraButton.addEventListener('click',async()=>{
 if(stream){stream.getTracks().forEach(t=>t.stop());stream=null;video.srcObject=null;preview.srcObject=null;preview.style.display='none';cameraButton.textContent='开启手势识别';status.textContent='手势识别已关闭';cancelAnimationFrame(raf);return;}
 cameraButton.disabled=true;status.textContent='正在请求摄像头权限…';
 try{
  stream=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:'user',width:{ideal:640},height:{ideal:480}}});
  video.srcObject=stream;preview.srcObject=stream;await video.play();await preview.play();preview.style.display='block';
  status.textContent='正在加载手掌识别模型…';
  const vision=await import('https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/+esm');
  const files=await vision.FilesetResolver.forVisionTasks('https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm');
  landmarker=await vision.HandLandmarker.createFromOptions(files,{baseOptions:{modelAssetPath:'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task',delegate:'GPU'},runningMode:'VIDEO',numHands:1,minHandDetectionConfidence:.55,minHandPresenceConfidence:.5,minTrackingConfidence:.5});
  cameraButton.textContent='关闭手势识别';status.textContent='摄像头已连接，等待手掌进入画面';processFrame();
 }catch(err){if(stream){stream.getTracks().forEach(t=>t.stop());stream=null;}status.textContent='启动失败：'+(err?.name==='NotAllowedError'?'请在 Safari 允许摄像头权限':String(err?.message||err).slice(0,70));cameraButton.textContent='重试手势识别';}
 finally{cameraButton.disabled=false;}
});
function processFrame(){
 if(!landmarker||!stream)return;
 if(video.currentTime!==lastVideoTime&&video.readyState>=2){
  lastVideoTime=video.currentTime;
  const result=landmarker.detectForVideo(video,performance.now());
  const hand=result.landmarks?.[0];
  if(hand){
   const palm={x:(hand[0].x+hand[5].x+hand[9].x+hand[13].x+hand[17].x)/5,y:(hand[0].y+hand[5].y+hand[9].y+hand[13].y+hand[17].y)/5};
   if(lastHand){const dx=(lastHand.x-palm.x)*innerWidth*1.25,dy=(lastHand.y-palm.y)*innerHeight*1.25;if(Math.hypot(dx,dy)>1.2)emit('look',{dx,dy,source:'hand'});}
   lastHand=palm;
   const pinch=Math.hypot(hand[4].x-hand[8].x,hand[4].y-hand[8].y)<.055;
   const fingers=[8,12,16,20].filter((tip,i)=>Math.hypot(hand[tip].x-hand[[5,9,13,17][i]].x,hand[tip].y-hand[[5,9,13,17][i]].y)>.12).length;
   if(pinch&&!lastPinch){emit('select');status.textContent='已识别手掌 · 捏合触发交互';}
   else status.textContent='已识别手掌 · '+(fingers>=3?'张开手掌':'手势跟踪中')+' · 捏合可交互';
   lastPinch=pinch?1:0;
  }else{lastHand=null;lastPinch=0;status.textContent='摄像头正常 · 未检测到手掌，请将手放入画面';}
 }
 raf=requestAnimationFrame(processFrame);
}
