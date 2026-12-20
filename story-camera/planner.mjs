// Planning adapter only: binds to the existing V3.30 viewer and environment catalog.
import {PRESETS,environmentLayout} from '../environment-v329/environment.mjs';
import {APPROACH_FRAMES} from '../production-v327/pusher.mjs';
import {TOTAL_FRAMES} from '../production-v324/walk.mjs';
export const FPS=60, FRAME_COUNT=APPROACH_FRAMES+TOTAL_FRAMES, DURATION=FRAME_COUNT/FPS;
export const BEATS=Object.freeze(['hook','action','foil','problem','explanation','response','payoff','twist']);
export const CAPABILITIES=Object.freeze({source:'V3.30 native-two-actor viewer',rig:'3d',cutaway:false,audioPlayback:false,transitions:['cut'],moves:['hold','push','pull','pan','tilt','orbit'],framing:['wide','medium','reaction','close-up','cutaway']});
const eps=1e-6, fail=m=>{throw new Error(m)}, check=(v,m)=>{if(!v)fail(m)}, finite=Number.isFinite;
const text=v=>typeof v==='string'&&v.trim().length>0, tokens=s=>s.trim()?s.trim().split(/\s+/u):[];
const vector=v=>Array.isArray(v)&&v.length===3&&v.every(finite);
const close=(a,b)=>Math.abs(a-b)<eps, same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const unique=a=>Array.isArray(a)&&a.every(text)&&new Set(a).size===a.length;
export function normalizeCaption(s){return s.replace(/[٠-٩۰-۹]/gu,c=>String(c.charCodeAt(0)-(c.charCodeAt(0)>=0x6f0?0x6f0:0x660)));}
export function availableEntities(preset){check(PRESETS.includes(preset),'Unknown existing environment');return ['recipient','pusher',...environmentLayout(preset).objects.map(o=>o.id)];}
function cameraCheck(c,where){
 check(c&&CAPABILITIES.framing.includes(c.framing)&&CAPABILITIES.moves.includes(c.move),where+' camera type');
 check(['linear','smoothstep','easeInOut'].includes(c.easing),where+' camera easing');
 for(const p of [c.start,c.end]){check(p&&vector(p.position)&&vector(p.target),where+' camera pose');check(Math.hypot(...p.position.map((x,k)=>x-p.target[k]))>.1,where+' camera coincides with target');check(Math.hypot(p.position[0]-p.target[0],p.position[2]-p.target[2])>.1,where+' vertical camera singularity');}
 if(c.move==='hold')check(same(c.start,c.end),where+' hold moves');
 const d=p=>Math.hypot(...p.position.map((x,k)=>x-p.target[k]));
 if(c.move==='push')check(d(c.end)<d(c.start)-eps,where+' push must get closer');
 if(c.move==='pull')check(d(c.end)>d(c.start)+eps,where+' pull must move away');
 if(c.move==='orbit'){const a=Math.atan2(c.start.position[0]-c.start.target[0],c.start.position[2]-c.start.target[2]),b=Math.atan2(c.end.position[0]-c.end.target[0],c.end.position[2]-c.end.target[2]);check(Math.abs(Math.atan2(Math.sin(b-a),Math.cos(b-a)))<=Math.PI/4+eps,where+' limited orbit exceeds 45 degrees');}
}
// This is a planning input, not a new physics/animation scene schema.
// Only the currently supported single, existing scene is bound to runtime.
export function validatePlan(p,{production=false}={}){
 check(p&&p.sourceVersion==='3.30'&&text(p.script),'Invalid source version or script');
 check(p.scene?.id==='approved-two-actor'&&PRESETS.includes(p.scene.preset),'Unknown scene binding');
 check(['left','right'].includes(p.scene.dir)&&[.6,.8,1.05].includes(p.scene.mu),'Unsupported physical case');
 check(p.rig==='3d','2D rig unavailable in this runtime');
 check(p.duration===DURATION,'Plan duration must match existing motion timeline');
 check(['draft','aligned'].includes(p.timingStatus),'Specify timingStatus');
 check(Array.isArray(p.words)&&p.words.length,'Missing word timings');
 if(production){check(p.timingStatus==='aligned'&&text(p.narration?.file)&&close(p.narration.duration,p.duration),'Actual aligned narration required for production');check(p.claimsVerified===true,'Editorial fact verification required');}
 let prev=0;
 for(const [i,w] of p.words.entries()){
  check(text(w.word)&&tokens(w.word).length===1&&finite(w.start)&&finite(w.end)&&w.start>=prev-eps&&w.end>w.start&&w.end<=p.duration+eps,'Invalid or overlapping word '+i);
  check(w.caption===undefined||(text(w.caption)&&tokens(w.caption).length===1),'Caption must be one word '+i);prev=w.end;
 }
 check(same(tokens(p.script),p.words.map(w=>w.word)),'Word transcript differs from script');
 check(Array.isArray(p.shots)&&p.shots.length,'No shots');
 const entities=availableEntities(p.scene.preset), ids=new Set(), used=[];let end=0,last=null;const warnings=[];
 for(const [i,s] of p.shots.entries()){
  const where='Shot '+i;
  check(text(s.id)&&!ids.has(s.id),where+' duplicate id');ids.add(s.id);
  check(BEATS.includes(s.beat)&&s.scene_id===p.scene.id,where+' unknown beat or scene');
  check(finite(s.start)&&finite(s.end)&&close(s.start,end)&&s.end>s.start&&s.end<=p.duration+eps,where+' gap, overlap or invalid span');
  check(typeof s.say==='string'&&text(s.action)&&text(s.initial_state)&&text(s.final_state),where+' missing action/state');
  check(typeof s.continuity_notes==='string',where+' continuity notes missing');
  if(last)check(last.final_state===s.initial_state,where+' discontinuous state');
  check(unique(s.visible_entities)&&unique(s.excluded_entities),where+' invalid entity list');
  check(same([...s.visible_entities,...s.excluded_entities].sort(),[...entities].sort()),where+' entities must partition actual scene IDs');
  check(s.visible_entities.includes('recipient'),where+' existing recipient motion must be visible');
  const ws=p.words.filter(w=>w.start>=s.start-eps&&w.start<s.end-eps);
  check(ws.every(w=>w.end<=s.end+eps),where+' cuts a spoken word');
  check(same(tokens(s.say),ws.map(w=>w.word)),where+' spoken text mismatch');used.push(...ws);
  cameraCheck(s.camera,where);
  check(typeof s.cutaway==='boolean'&&(!s.cutaway&&s.camera.framing!=='cutaway'),where+' cutaway geometry not supported yet');
  check(CAPABILITIES.transitions.includes(s.transition),where+' transition not implemented');
  check(Array.isArray(s.sfx)&&s.sfx.every(text),where+' invalid SFX list');if(s.sfx.length)warnings.push(where+': SFX planning only');
  if(s.end-s.start<1.5||s.end-s.start>5)warnings.push(where+': outside suggested shot duration');
  end=s.end;last=s;
 }
 check(close(end,p.duration)&&used.length===p.words.length,'Incomplete shot/word coverage');
 if(p.timingStatus==='draft')warnings.push('Draft timestamps: no narration alignment, not production-ready');
 if(!p.claimsVerified)warnings.push('Editorial verification pending');
 return {pass:true,words:p.words.length,shots:p.shots.length,duration:p.duration,warnings};
}
const lerp=(a,b,t)=>a.map((x,k)=>x+(b[k]-x)*t);
export function sampleCamera(c,u){u=Math.max(0,Math.min(1,u));const t=c.easing==='linear'?u:u*u*(3-2*u);const target=lerp(c.start.target,c.end.target,t);let position=lerp(c.start.position,c.end.position,t);
 if(c.move==='orbit'){const off=p=>p.position.map((x,k)=>x-p.target[k]),a=off(c.start),b=off(c.end),aa=Math.atan2(a[0],a[2]),bb=Math.atan2(b[0],b[2]),theta=aa+t*Math.atan2(Math.sin(bb-aa),Math.cos(bb-aa)),r=(1-t)*Math.hypot(a[0],a[2])+t*Math.hypot(b[0],b[2]);position=[target[0]+r*Math.sin(theta),target[1]+a[1]+t*(b[1]-a[1]),target[2]+r*Math.cos(theta)];}
 return {position,target};}
export function samplePlan(p,time){check(finite(time)&&time>=0&&time<=p.duration,'Time outside timeline');const s=p.shots.find(s=>time>=s.start&&time<s.end)||p.shots.at(-1);const w=p.words.find(w=>time>=w.start&&time<w.end);return {shot:s.id,beat:s.beat,caption:w?normalizeCaption(w.caption??w.word):'',camera:sampleCamera(s.camera,(time-s.start)/(s.end-s.start)),visible:s.visible_entities,excluded:s.excluded_entities};}
export function makeViewerAdapter(p,{captionElement=null}={}){validatePlan(p);return {plan:p,apply({i,camera,target,pusher,environment}){const f=samplePlan(p,i/FPS);camera.position.fromArray(f.camera.position);camera.lookAt(...f.camera.target);camera.updateMatrixWorld(true);const visible=new Set(f.visible);target.visible=visible.has('recipient');pusher.group.visible=visible.has('pusher');for(const obj of environment.root.children){const id=obj.name.replace(/-glb$/,'');if(obj.name.endsWith('-glb'))obj.visible=visible.has(id);else if(!environment.root.getObjectByName(id+'-glb'))obj.visible=visible.has(id);}
 if(captionElement)captionElement.textContent=f.caption;return f;}};}
