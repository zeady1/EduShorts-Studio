import {bodyBasis,components,sub,dot,norm,ease,pulse,clamp} from './reaction-hybrid-v31413.mjs';
import {smoothTrack,unwrapAngles} from './reaction-smoothing-v3149.mjs';
const limit=(x,a)=>Math.max(-a,Math.min(a,x));
const midpoint=(a,b)=>a.map((v,i)=>(v+b[i])*.5);
// Angles in the source's right/up/forward basis, relative to its initial pose.
// Pelvis heading derives from the hip line, trunk inclination from hip/shoulder centers.
export function bodyFeatures(hips,shoulders){
 const basis=bodyBasis(...hips),s=components(sub(shoulders[0],shoulders[1]),basis),u=components(sub(midpoint(...shoulders),midpoint(...hips)),basis),h=norm(sub(hips[0],hips[1]));
 return [Math.atan2(basis[0][2],-basis[0][0]),Math.atan2(u[2],u[1]),Math.atan2(u[0],u[1]),Math.atan2(s[2],s[0]),Math.asin(limit(h[1],1)),Math.asin(limit(s[1],1))];
}
export function relativeBodyTrack(raw,rate=60){if(raw.length<3||raw.some(v=>v.length!==6||v.some(x=>!Number.isFinite(x))))throw Error('Invalid captured body track');const unwrapped=raw.map(v=>v.slice());for(const j of [0,3])unwrapAngles(raw.map(v=>v[j])).forEach((v,i)=>unwrapped[i][j]=v[0]);const track=smoothTrack(unwrapped,rate,.08),first=track[0];return track.map(v=>v.map((x,i)=>x-first[i]));}
export const BODY_PROFILES=Object.freeze([
 {id:'integrated',a:.55,b:.55,contact:.45,yaw:1,tilt:1},
 {id:'counterbalanced',a:.42,b:.5,contact:.22,yaw:.7,tilt:1},
 {id:'protected-contact',a:.45,b:.55,contact:0,yaw:.8,tilt:1},
 {id:'moderate-protected',a:.32,b:.4,contact:0,yaw:.65,tilt:.8},
 {id:'pitch-only',a:.45,b:.5,contact:0,yaw:0,tilt:1},
 {id:'gentle',a:.22,b:.3,contact:0,yaw:.4,tilt:.7},
 {id:'gentle-post',a:.28,b:.32,contact:0,yaw:.35,tilt:.7,postOnly:true},
 {id:'reference',a:0,b:0,contact:0,yaw:0,tilt:0}
].map(Object.freeze));
export function bodyControl(track,t,isPusher,p){
 if(!p||!track?.length)return {pitch:0,yaw:0,roll:0,spineYaw:0,spineRoll:0,weight:0};
 const start=isPusher?.55:2.98,end=isPusher?5.8:5.9;
 const phase=clamp((t-start)/(end-start)),i=phase*(track.length-1),k=Math.floor(i),f=i-k,v=track[k].map((a,j)=>a+(track[Math.min(k+1,track.length-1)][j]-a)*f);
 const pre=1-ease((t-2.32)/.30),post=ease((t-3.62)/.30),guard=Math.max(pre,post,p.contact);
 const envelope=isPusher?pulse(t,.55,1.35,4.65,5.8):pulse(t,2.98,3.48,4.75,5.9);
 const w=(isPusher?p.a:p.b)*envelope*guard*(p.postOnly?post:1);
 return {pitch:limit(v[1]*p.tilt,.18)*w,yaw:limit(v[0]*p.yaw,.24)*w,roll:limit((-v[4]+v[2])*.5*p.tilt,.12)*w,spineYaw:limit(v[3]*p.yaw,.22)*w,spineRoll:limit(-v[5]*p.tilt,.12)*w,weight:w};
}
// Actual target landmarks, not just requested input amplitudes.
export function bodyEffect(base,trial){if(base.length!==trial.length||!base.length)throw Error('Missing body comparison');const out={A:{shoulderMax:0,hipMax:0,headMax:0,rootAngleMax:0,contactShoulderMax:0,contactRootAngleMax:0},B:{shoulderMax:0,hipMax:0,headMax:0,rootAngleMax:0,contactShoulderMax:0,contactRootAngleMax:0}};
 for(let i=0;i<base.length;i++){const ref=new Map(base[i].landmarks.map(v=>[v.id,v]));for(const v of trial[i].landmarks){const old=ref.get(v.id);if(!old)throw Error('Missing baseline joint '+v.id);const [actor,name]=v.id.split(':'),o=out[actor];if(!o)continue;const d=Math.hypot(...sub(v.position,old.position));if(/^UpperArm/.test(name)){o.shoulderMax=Math.max(o.shoulderMax,d);if(trial[i].contact)o.contactShoulderMax=Math.max(o.contactShoulderMax,d);}if(/^UpperLeg/.test(name))o.hipMax=Math.max(o.hipMax,d);if(name==='Head')o.headMax=Math.max(o.headMax,d);if(name==='BodyRoot'){const a=2*Math.acos(Math.min(1,Math.abs(dot(v.rotation,old.rotation))));o.rootAngleMax=Math.max(o.rootAngleMax,a);if(trial[i].contact)o.contactRootAngleMax=Math.max(o.contactRootAngleMax,a);}}}
 return {...out,pass:Object.values(out).every(v=>v.shoulderMax>=.012&&v.headMax>=.012&&v.rootAngleMax>=.02)};
}
