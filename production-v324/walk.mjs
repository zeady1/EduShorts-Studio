// Reuse native GLB Walking and the existing gait binding/stance solver.
import {Vector3,Quaternion} from '../.vite-v319/deps/three.js';
import {bindNativeGait} from '../gait-binding.mjs';
import {stanceStep} from '../gait.mjs';
const V=()=>new Vector3(), Q=()=>new Quaternion();
const smooth=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)};
export const RECOVERY_FRAMES=480,WALK_FRAMES=240,TOTAL_FRAMES=720;
export function createWalk({group,model,nodes,legs,bodyParts,captureBody,clip}){
 if(!clip||!(clip.duration>0))throw Error('Missing Walking clip');
 const native=bindNativeGait(nodes,clip.tracks);const names=new Set([...native.bindings.map(b=>b.track.name),'Body.position','Body.quaternion']);
 const bindings=clip.tracks.filter(t=>names.has(t.name)).map(track=>{const [name,prop]=track.name.split('.'),node=nodes.find(n=>n.name===name);if(!node)throw Error('Missing gait node '+name);return {node,prop,start:node[prop].clone(),sample:track.createInterpolant(),value:prop==='quaternion'?Q():V()}});
 const arms=nodes.filter(n=>/^LowerArm[LR]$/.test(n.name)).map(n=>[n,n.quaternion.clone()]);const start=group.position.clone(), path=start.clone();let previous=null, last=-1;
 const feet=['L','R'].map(side=>bodyParts.filter(p=>p.m.name.startsWith('Foot'+side)));if(feet.some(a=>!a.length))throw Error('Missing foot meshes');
 const pos=o=>o.getWorldPosition(V()),rot=o=>o.getWorldQuaternion(Q());
 function aim(b,child,target){const d=pos(child).sub(pos(b)).normalize(),q=Q().setFromUnitVectors(d,target.clone().normalize()).multiply(rot(b));b.quaternion.copy(rot(b.parent).invert().multiply(q));model.updateMatrixWorld(true);}
 function correctLeg(l,dx,dz){const a=pos(l.upper),b=pos(l.lower),c=pos(l.foot),goal=c.clone().add(V().set(dx,0,dz)),ab=a.distanceTo(b),bc=b.distanceTo(c);let axis=goal.clone().sub(a),d=axis.length();if(d<1e-8)return;axis.normalize();d=Math.min(ab+bc-1e-6,Math.max(Math.abs(ab-bc)+1e-6,d));goal.copy(a).addScaledVector(axis,d);const x=(ab*ab-bc*bc+d*d)/(2*d),pole=b.clone().sub(a);pole.addScaledVector(axis,-pole.dot(axis));if(pole.lengthSq()<1e-10)pole.set(0,0,1).addScaledVector(axis,-axis.z);pole.normalize();const knee=a.clone().addScaledVector(axis,x).addScaledVector(pole,Math.sqrt(Math.max(0,ab*ab-x*x))),fq=rot(l.foot);aim(l.upper,l.lower,knee.clone().sub(a));const ankle=l.lower.localToWorld(l.ankleLocal.clone()),cur=ankle.sub(pos(l.lower)).normalize(),desired=goal.clone().sub(pos(l.lower)).normalize(),qq=Q().setFromUnitVectors(cur,desired).multiply(rot(l.lower));l.lower.quaternion.copy(rot(l.lower.parent).invert().multiply(qq));model.updateMatrixWorld(true);l.foot.position.copy(l.foot.parent.worldToLocal(l.lower.localToWorld(l.ankleLocal.clone())));l.foot.quaternion.copy(rot(l.foot.parent).invert().multiply(fq));model.updateMatrixWorld(true);}
 const capture=()=>{group.updateMatrixWorld(true);captureBody();};
 const floor=()=>Math.min(...bodyParts.map(p=>p.bounds.min.y));
 const markers=()=>feet.map(a=>{const y=Math.min(...a.map(p=>p.bounds.min.y)),p=V();let count=0;for(const m of a)for(const v of m.points)if(v.y<=y+.008){p.add(v);count++;}return p.multiplyScalar(1/Math.max(1,count));});
 capture();const soleRefs=feet.map(a=>a.flatMap(m=>m.points.map((v,i)=>({m,i,y:v.y}))).sort((a,b)=>a.y-b.y).slice(0,Math.max(3,Math.ceil(a.reduce((n,m)=>n+m.points.length,0)*.2))));
 const stableMarkers=()=>soleRefs.map((a,k)=>{const p=V();for(const {m,i} of a)p.add(m.points[i]);p.divideScalar(a.length);p.y=Math.min(...feet[k].map(m=>m.bounds.min.y));return p;});previous=stableMarkers();let prior=feet.map(a=>a.map(m=>m.points.map(v=>v.clone())));
 return function step(k){if(k!==last+1||k<0||k>=WALK_FRAMES)throw Error('Nonsequential gait frame');last=k;const t=(k+1)/60,blend=smooth(t/1.2)*smooth((4-t)/1.2),phase=((t*.42)%clip.duration);
 for(const a of bindings){a.value.fromArray(a.sample.evaluate(phase));if(a.prop==='quaternion')a.node.quaternion.copy(a.start).slerp(a.value.normalize(),blend);else a.node.position.copy(a.start).lerp(a.value,blend);}
 for(const [n,q] of arms)n.quaternion.copy(q);model.updateMatrixWorld(true);
 // Keep recovery arm posture at the seam; gently raise forearms during gait.
 for(const side of ['L','R']){const upper=nodes.find(n=>n.name==='UpperArm'+side),fore=nodes.find(n=>n.name==='LowerArm'+side),hand=nodes.find(n=>n.name==='Palm2'+side);if(upper&&fore&&hand){const d=pos(hand).sub(pos(fore)).normalize();d.y+=.65*blend;d.x+=(side==='L'?1:-1)*.18*blend;aim(fore,hand,d);}}
 for(const l of legs){l.foot.position.copy(l.foot.parent.worldToLocal(l.lower.localToWorld(l.ankleLocal.clone())));model.updateMatrixWorld(true);}
 group.position.copy(path);capture();group.position.y-=floor();capture();const now=stableMarkers();const s=stanceStep(previous,now);let n=0,dx=0,dz=0;for(let k=0;k<2;k++)for(let j=0;j<feet[k].length;j++){const m=feet[k][j];for(let l=0;l<m.points.length;l++){const v=m.points[l],p=prior[k][j][l];if(Math.max(v.y,p.y)<=.003){dx+=p.x-v.x;dz+=p.z-v.z;n++;}}}if(n){s.delta=[dx/n,dz/n];}path.x+=s.delta[0];path.z+=s.delta[1];group.position.x=path.x;group.position.z=path.z;capture();
 for(let k=0;k<2;k++){let x=0,z=0,n=0;for(let j=0;j<feet[k].length;j++)for(let l=0;l<feet[k][j].points.length;l++){const v=feet[k][j].points[l],p=prior[k][j][l];if(Math.max(v.y,p.y)<=.003){x+=p.x-v.x;z+=p.z-v.z;n++;}}if(n&&Math.hypot(x/n,z/n)>1e-5)correctLeg(legs[k],x/n,z/n);}
 capture();group.position.y-=floor();capture();previous=stableMarkers();prior=feet.map(a=>a.map(m=>m.points.map(v=>v.clone())));return {blend,phase,displacement:Math.hypot(path.x-start.x,path.z-start.z),travel:[path.x-start.x,path.z-start.z],supportWeights:s.weights,rootResidual:s.weightedResidual};
 };
}
