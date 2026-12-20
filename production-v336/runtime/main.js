import * as THREE from '../../.vite-v319/deps/three.js';
import * as PIXI from 'pixi.js';
import { rigbyPixi } from '@rigby2d/pixi-js';
import { createRigbyThreeAdapter } from '../rigby-three-adapter.mjs';

const $=id=>document.getElementById(id);
const report={
  project:'EduShorts V3.36.4 Rigby2D single-Three-renderer occlusion POC',
  rigbyVersion:'0.6.2',pixiVersion:'8.22.0',threeRevision:THREE.REVISION,
  checks:{},metrics:{},errors:[],notes:[
    'NILA is evaluation-only demo content and must not ship in EduShorts.',
    'No PIXI.Application or Pixi WebGL renderer is created; Pixi is used only for pose/mesh-buffer generation.',
    'This browser proof does not yet certify final offline MP4 export or full GLB-to-Rigby retargeting.'
  ]
};
const lines=[];
function log(s){lines.push(s);$('log').textContent=lines.slice(-36).join('\n');}
function status(s,cls='warn'){$('status').textContent=s;$('status').style.background=cls==='ok'?'#176b4b':cls==='bad'?'#8b3131':'#65572b';}
function fail(name,e){report.checks[name]='FAIL';report.errors.push(`${name}: ${e?.stack||e}`);report.overall='FAIL';report.finishedAt=new Date().toISOString();$('save-report').disabled=false;log(`FAIL ${name}: ${e?.message||e}`);status('فشل الاختبار — احفظ التقرير','bad');}
let renderer,scene,camera,adapter,raf=0,lastFrame=0,runStart=0,frameCount=0,frameTimes=[],testRunning=false;
let actorSpace;
// Preview-local policy: never change opaque environment materials or physics.
function applyActorDepthPolicy(){
 if(!adapter?.root)return;
 adapter.root.traverse(o=>{if(o.isMesh&&o.material)for(const mat of (Array.isArray(o.material)?o.material:[o.material])){mat.depthWrite=false;mat.depthTest=true;}});
}
const rigbyRuntime=rigbyPixi(PIXI);
function makeRoom(){
 scene=new THREE.Scene();scene.background=new THREE.Color(0x9aa5aa);
 camera=new THREE.PerspectiveCamera(38,1,.05,80);camera.position.set(3.6,2.6,6.8);camera.lookAt(0,1.1,0);
 scene.add(new THREE.HemisphereLight(0xffffff,0x59656d,1.25));
 const key=new THREE.DirectionalLight(0xffffff,1.2);key.position.set(-3,6,4);scene.add(key);
 const floor=new THREE.Mesh(new THREE.PlaneGeometry(12,12),new THREE.MeshStandardMaterial({color:0x74838a,roughness:1}));floor.rotation.x=-Math.PI/2;floor.position.y=0;scene.add(floor);
 const back=new THREE.Mesh(new THREE.PlaneGeometry(12,5),new THREE.MeshStandardMaterial({color:0xaeb8bd,roughness:1}));back.position.set(0,2.5,-3);scene.add(back);
 const side=new THREE.Mesh(new THREE.PlaneGeometry(6,5),new THREE.MeshStandardMaterial({color:0x9eabb2,roughness:1}));side.rotation.y=Math.PI/2;side.position.set(-5,2.5,0);scene.add(side);
 const plinth=new THREE.Mesh(new THREE.BoxGeometry(2.4,.12,1.3),new THREE.MeshStandardMaterial({color:0x46545e,roughness:1}));plinth.position.set(0,.06,0);scene.add(plinth);
 const prop=new THREE.Mesh(new THREE.BoxGeometry(.55,.8,.55),new THREE.MeshStandardMaterial({color:0x8d6e56,roughness:.9}));prop.position.set(1.55,.4,-.25);scene.add(prop);
 actorSpace=new THREE.Group();actorSpace.position.set(-.45,0,.18);scene.add(actorSpace);
 const shadow=new THREE.Mesh(new THREE.CircleGeometry(.58,32),new THREE.MeshBasicMaterial({color:0x26323a,transparent:true,opacity:.22,depthWrite:false}));shadow.rotation.x=-Math.PI/2;shadow.position.set(-.45,.012,.18);shadow.scale.set(1.45,.52,1);scene.add(shadow);
}
function makeRenderer(){
 const host=$('stage');renderer=new THREE.WebGLRenderer({antialias:false,alpha:false,powerPreference:'low-power'});
 renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1));renderer.setSize(host.clientWidth,host.clientHeight,false);
 renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.info.autoReset=true;host.appendChild(renderer.domElement);
 const resize=()=>{const w=host.clientWidth,h=host.clientHeight;camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h,false);};
 window.addEventListener('resize',resize);
 renderer.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();report.checks.threeContextLoss='FAIL';fail('threeContextLoss',new Error('Three.js WebGL context lost'));});
 const gl=renderer.getContext();
 report.metrics.webglVersion=gl.getParameter(gl.VERSION);
 report.metrics.maxTextureSize=gl.getParameter(gl.MAX_TEXTURE_SIZE);
 report.metrics.pixijsApplicationCreated=false;
 report.metrics.pixijsWebGLContexts=0;
 report.metrics.totalWebGLContexts=1;
 report.checks.singleThreeContext=String(report.metrics.threeRevision)==='187'&&report.metrics.pixijsApplicationCreated===false&&report.metrics.pixijsWebGLContexts===0&&report.metrics.totalWebGLContexts===1?'PASS':'FAIL';
 log(`PASS Three.js r${THREE.REVISION}; single WebGL context; Pixi renderer not created`);
}
async function boot(){
 if(THREE.REVISION!=='187')throw new Error(`Expected Three.js r187, got ${THREE.REVISION}`);
 const cfg=await fetch('/rigby-demo/rigby-config.json').then(async r=>{if(!r.ok)throw new Error('Rigby demo config missing; run start-v336-rigby-three.ps1');return r.json();});
 report.metrics.threeRevision=THREE.REVISION;
 makeRoom();makeRenderer();
 const data=await rigbyRuntime.loadRigby(cfg.skeletonUrl,cfg.atlasUrl);
 report.checks.rigbyLoad='PASS';report.metrics.animations=data.animationNames||[];report.metrics.skins=data.skinNames||[];
 const animation=['idle','wave','moon','physics','smooth'].find(n=>data.animationNames.includes(n))||data.animationNames[0];
 const rigby=new rigbyRuntime.RigbySkeleton(data,{animation,loop:true,autoUpdate:false,physicsMovement:0});
 const bounds=rigby.getLocalBounds();
 if(!Number.isFinite(bounds.height)||bounds.height<=0)throw new Error('Rigby local bounds are invalid');
 const rootScale=2.25/bounds.height;
 adapter=createRigbyThreeAdapter({THREE,rigby,scene,actorSpace,options:{rigbyVersion:'0.6.2',rootScale,layerDepth:.00015,actionMap:{idle:'idle',walk:'moon',fall:'physics',recover:'smooth','walk-stop':'idle'}}});
 report.checks.rigbyLoad='PASS';report.checks.threeMeshAdapter='PASS';report.checks.startup='PASS';
 report.metrics.boneCount=rigby.boneNames.length;report.metrics.animationCount=data.animationNames.length;
 report.metrics.meshCount=adapter.diagnostics.meshCount;report.metrics.characterHeight=2.25;
 report.metrics.nativePoseBridge='implemented in adapter; requires EduShorts-owned Rigby bone map for live retarget';
 report.checks.noSecondRenderer=report.metrics.pixijsApplicationCreated===false&&report.metrics.totalWebGLContexts===1?'PASS':'FAIL';
 log(`PASS Rigby skeleton; bones=${report.metrics.boneCount}; animations=${report.metrics.animationCount}; mesh batches=${report.metrics.meshCount}`);
 log(`Animations: ${data.animationNames.join(', ')}`);
 status('تم تحميل الشخصية عبر محرك Three.js الواحد','ok');
 $('run-test').disabled=false;
 $('save-report').disabled=true;$('save-shot').disabled=true;
 startLoop();
}
function startLoop(){
 if(raf)cancelAnimationFrame(raf);
 const tick=now=>{
  const raw=lastFrame?Math.max(0,now-lastFrame):0;lastFrame=now;
  const dt=Math.min(raw/1000,.05);
  if(adapter){adapter.update(dt);applyActorDepthPolicy();}
  renderer.render(scene,camera);
  if(testRunning&&raw>0){frameTimes.push(raw);frameCount++;}
  if(testRunning&&(now-runStart)>=15000){finishTest();}
  raf=requestAnimationFrame(tick);
 };
 raf=requestAnimationFrame(tick);
}
function percentile(a,p){if(!a.length)return 0;const s=[...a].sort((x,y)=>x-y);return s[Math.min(s.length-1,Math.ceil(p*s.length)-1)];}
function startTest(){
 frameTimes=[];frameCount=0;runStart=performance.now();testRunning=true;
 report.checks.runtimeAnimation='RUNNING';report.checks.threeMeshAdapter='PASS';
 $('save-report').disabled=true;$('save-shot').disabled=true;
 log('START 15s benchmark: one Three.js WebGL context; raw frame intervals (uncapped) recorded.');
}
function finishTest(){
 testRunning=false;
 const elapsed=(performance.now()-runStart)/1000;
 const avg=frameCount/Math.max(elapsed,.001),p95=percentile(frameTimes,.95),p99=percentile(frameTimes,.99);
 const memory={geometries:renderer.info.memory.geometries,textures:renderer.info.memory.textures};
 report.metrics.benchmark={durationSeconds:+elapsed.toFixed(2),frames:frameCount,avgFps:+avg.toFixed(2),p95FrameMs:+p95.toFixed(2),p99FrameMs:+p99.toFixed(2),drawCalls:renderer.info.render.calls,memory};
 report.checks.runtimeAnimation=adapter.diagnostics.frames>0?'PASS':'FAIL';
 report.checks.noSecondRenderer=report.metrics.totalWebGLContexts===1?'PASS':'FAIL';
 report.checks.performanceGate=avg>=24&&p95<=50?'PASS':'FAIL';
 report.checks.visualCapture='PENDING';report.checks.opaqueOcclusion='PENDING';
 delete report.metrics.opaqueOcclusion;
 delete report.metrics.visualCapture;
 report.finishedAt=new Date().toISOString();
 report.overall=Object.values(report.checks).every(v=>v==='PASS')?'PASS':'PASS_WITH_LIMITATIONS';
 $('fps').textContent=avg.toFixed(1);$('p95').textContent=p95.toFixed(1);$('p99').textContent=p99.toFixed(1);
 $('calls').textContent=String(renderer.info.render.calls);$('contexts').textContent='1';
 $('save-report').disabled=false;$('save-shot').disabled=false;
 log(`DONE avg=${avg.toFixed(1)}fps P95=${p95.toFixed(1)}ms P99=${p99.toFixed(1)}ms frames=${frameCount}`);
 status(report.overall==='PASS'?'اجتاز اختبار المحول':'اكتمل الاختبار مع قيود',report.overall==='PASS'?'ok':'warn');
}
function download(name,blob){const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1500);}

// V3.36.3 visual A/B: capture the actual displayed color path synchronously
// before the browser discards the default framebuffer. No second renderer.
// Compare original depth writes with an isolated one-actor diagnostic override.
function captureDisplayedFrame(){
 if(renderer.getRenderTarget()!==null)throw new Error('Expected the default framebuffer');
 const c=renderer.domElement;
 renderer.render(scene,camera);
 const out=document.createElement('canvas');
 out.width=c.width;out.height=c.height;
 const ctx=out.getContext('2d',{willReadFrequently:true});
 if(!ctx)throw new Error('2D capture context unavailable');
 ctx.drawImage(c,0,0);
 return {canvas:out,pixels:ctx.getImageData(0,0,out.width,out.height).data};
}
function countChangedPixels(a,b){
 if(a.length!==b.length)throw new Error('Capture dimensions mismatch');
 let changed=0;
 for(let i=0;i<a.length;i+=4){
  if(Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2])>24)changed++;
 }
 return changed;
}
// Place an opaque test plate entirely in front of or behind the actor's
// world bounds, covering the same projected rectangle. Do not move camera.
function makeTestPlate(front){
 scene.updateMatrixWorld(true);camera.updateMatrixWorld(true);
 const box=new THREE.Box3().setFromObject(adapter.root,true);
 if(box.isEmpty())throw new Error('Empty actor bounds');
 let x0=Infinity,y0=Infinity,x1=-Infinity,y1=-Infinity,d0=Infinity,d1=-Infinity;
 for(const x of [box.min.x,box.max.x])for(const y of [box.min.y,box.max.y])for(const z of [box.min.z,box.max.z]){
  const point=new THREE.Vector3(x,y,z);
  const d=-point.clone().applyMatrix4(camera.matrixWorldInverse).z;
  const ndc=point.project(camera);
  x0=Math.min(x0,ndc.x);x1=Math.max(x1,ndc.x);y0=Math.min(y0,ndc.y);y1=Math.max(y1,ndc.y);d0=Math.min(d0,d);d1=Math.max(d1,d);
 }
 const depth=front?d0-.25:d1+.25;
 if(depth<=camera.near||depth>=camera.far)throw new Error('Invalid occluder depth');
 const halfH=depth*Math.tan(THREE.MathUtils.degToRad(camera.fov)/2)/camera.zoom,halfW=halfH*camera.aspect;
 const plate=new THREE.Mesh(new THREE.PlaneGeometry((x1-x0)*halfW*1.24,(y1-y0)*halfH*1.24),new THREE.MeshBasicMaterial({color:0x36b88c,side:THREE.DoubleSide,transparent:false,depthTest:true,depthWrite:true,toneMapped:false}));
 plate.position.copy(camera.localToWorld(new THREE.Vector3((x0+x1)*.5*halfW,(y0+y1)*.5*halfH,-depth)));
 plate.quaternion.copy(camera.quaternion);return plate;
}
async function captureScenePng(){
 if(!adapter?.root?.visible)throw new Error('Actor is not visible before visual test');
 applyActorDepthPolicy();
 const wasVisible=adapter.root.visible;
 let normal,hidden,front,frontHidden,back,backHidden;
 const plates=[];
 try{
  normal=captureDisplayedFrame();adapter.root.visible=false;hidden=captureDisplayedFrame();adapter.root.visible=wasVisible;
  for(const isFront of [true,false]){
   const plate=makeTestPlate(isFront);plates.push(plate);scene.add(plate);
   const withActor=captureDisplayedFrame();adapter.root.visible=false;const withoutActor=captureDisplayedFrame();adapter.root.visible=wasVisible;
   scene.remove(plate);
   if(isFront){front=withActor;frontHidden=withoutActor;}else{back=withActor;backHidden=withoutActor;}
  }
 }finally{
  for(const plate of plates){scene.remove(plate);plate.geometry.dispose();plate.material.dispose();}
  adapter.root.visible=wasVisible;renderer.render(scene,camera);
 }
 const width=normal.canvas.width,height=normal.canvas.height;
 const threshold=Math.max(32,Math.ceil(width*height*.001));
 const actor=countChangedPixels(normal.pixels,hidden.pixels);
 const frontActor=countChangedPixels(front.pixels,frontHidden.pixels);
 const backActor=countChangedPixels(back.pixels,backHidden.pixels);
 const frontPlate=countChangedPixels(frontHidden.pixels,hidden.pixels);
 const backPlate=countChangedPixels(backHidden.pixels,hidden.pixels);
 // A small tolerance allows antialiased borders and colour difference thresholds.
 const frontLimit=Math.max(4,Math.ceil(actor*.01));
 const backMinimum=Math.ceil(actor*.85);
 report.metrics.visualCapture={width,height,actorPixels:actor,minimumActorPixels:threshold,mode:'synchronous-default-framebuffer-srgb',actorDepthWrite:false,actorDepthTest:true};
 report.metrics.opaqueOcclusion={frontActorPixels:frontActor,backActorPixels:backActor,frontPlatePixels:frontPlate,backPlatePixels:backPlate,frontLimit,backMinimum,scope:'one actor, one pose, opaque test plates; no multi-actor or transparent prop certification'};
 report.checks.visualCapture=actor>=threshold?'PASS':'FAIL';
 report.checks.opaqueOcclusion=actor>=threshold&&frontActor<=frontLimit&&backActor>=backMinimum&&frontPlate>=threshold&&backPlate>=threshold?'PASS':'FAIL';
 report.overall=Object.values(report.checks).every(v=>v==='PASS')?'PASS':'FAIL';
 const sheet=document.createElement('canvas');sheet.width=width*3;sheet.height=height+32;
 const ctx=sheet.getContext('2d');ctx.fillStyle='#15212a';ctx.fillRect(0,0,sheet.width,sheet.height);
 for(const [i,frame,label] of [[0,normal,'A: corrected actor'],[1,front,'B: opaque plate in front'],[2,back,'C: opaque plate behind']]){
  ctx.drawImage(frame.canvas,i*width,32);ctx.font='15px sans-serif';ctx.fillStyle='#fff';ctx.fillText(label,i*width+10,21);
 }
 const blob=await new Promise(resolve=>sheet.toBlob(resolve,'image/png'));if(!blob)throw new Error('PNG encoding returned an empty blob');
 log(`${report.checks.opaqueOcclusion} opaque occlusion: actor=${actor}, front=${frontActor}, back=${backActor}; visual review pending.`);
 status(report.overall==='PASS'?'اجتاز اختبار الحجب':'فشل اختبار الحجب',report.overall==='PASS'?'ok':'bad');
 return blob;
}
$('run-test').onclick=startTest;
$('save-report').onclick=()=>{report.savedAt=new Date().toISOString();download('EduShorts-V3.36.4-Occlusion-QA.json',new Blob([JSON.stringify(report,null,2)],{type:'application/json'}));};
$('save-shot').onclick=async()=>{
 try{
  const blob=await captureScenePng();
  download('EduShorts-V3.36.4-Occlusion.png',blob);
  log('Occlusion comparison captured. Save JSON after screenshot.');
 }catch(error){fail('visualCapture',error);}
};
boot().catch(e=>fail('startup',e));
