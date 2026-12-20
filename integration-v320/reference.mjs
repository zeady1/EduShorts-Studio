// Use the existing Three.js keyframe engine, not a replacement physics solver.
import {AnimationClip, QuaternionKeyframeTrack, Quaternion, REVISION} from '../.vite-v319/deps/three.js';
import {joints} from '../ragdoll-spec-v318.mjs';
export const threeRevision=REVISION;
const active=joints.filter(j=>j.kind!=='fixed');
const relative=(a,b)=>new Quaternion().fromArray(a).invert().multiply(new Quaternion().fromArray(b)).normalize();
export function createReference(initial,rows){
 if(!initial?.poses||!rows?.length)throw Error('Missing reference');
 const frames=[{t:0,poses:initial.poses},...rows];
 if(frames.some((f,i)=>!Number.isFinite(f.t)||(i&&f.t<=frames[i-1].t)))throw Error('Nonmonotonic reference');
 const maps=frames.map(f=>new Map(f.poses.map(p=>[p.id,p])));
 const tracks=active.map(j=>{
  const values=[];let previous=null;
  for(const m of maps){const a=m.get(j.a)?.q,b=m.get(j.b)?.q;if(!a||!b||[...a,...b].some(x=>!Number.isFinite(x)))throw Error('Invalid reference joint '+j.b);
   const q=relative(a,b);if(previous&&previous.dot(q)<0)q.set(-q.x,-q.y,-q.z,-q.w);values.push(...q.toArray());previous=q;
  }
  return new QuaternionKeyframeTrack(j.b+'.quaternion',frames.map(f=>f.t),values);
 });
 const clip=new AnimationClip('approved-assisted-reference',-1,tracks);
 if(!clip.validate())throw Error('Invalid animation clip');
 const interpolants=new Map(tracks.map((tr,i)=>[active[i].b,tr.createInterpolant()]));
 return {clip,duration:clip.duration,sample(t){if(!Number.isFinite(t))throw Error('Invalid sample time');const tt=Math.max(0,Math.min(t,clip.duration));return new Map([...interpolants].map(([id,ip])=>[id,new Quaternion().fromArray(ip.evaluate(tt)).normalize().toArray()]));}};
}
// Quaternion error from actual local orientation to keyframe target, expressed in parent frame.
export function trackingError(a,b,target){const actual=relative(a,b),error=actual.multiply(new Quaternion().fromArray(target).invert()).normalize();if(error.w<0)error.set(-error.x,-error.y,-error.z,-error.w);const s=Math.hypot(error.x,error.y,error.z),k=s<1e-10?2:2*Math.atan2(s,error.w)/s;return [error.x*k,error.y*k,error.z*k];}
