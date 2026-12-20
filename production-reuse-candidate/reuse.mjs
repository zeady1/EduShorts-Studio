import CharRig from './vendor/charai/rig.cjs';
import action from './vendor/charai/handshake.cjs';
import {Easing} from './vendor/animation-skill/easing.mjs';
import {solveLegIK,chain2,gaitFoot,GROUND_Y} from './vendor/stick-motion/gait.mjs';
import {GRIP_OBJECTS,grip,realHand} from './vendor/ricksclips/grips.mjs';
export {CharRig, Easing, GRIP_OBJECTS,grip,realHand};
export const handshakeKeys=action.CharActions.handshake;
// Strict 3D->2D plane adapter; never accept a clamped wrist or stretched bone.
export function solveInPlane(shoulder,wrist,l1,l2,pole){
 const axis=wrist.clone().sub(shoulder),dist=axis.length();
 if(![dist,l1,l2].every(Number.isFinite)||l1<=0||l2<=0||dist<=Math.abs(l1-l2)+1e-5||dist>=l1+l2-1e-5)return null;
 axis.divideScalar(dist);const normal=pole.clone().addScaledVector(axis,-pole.dot(axis));if(normal.lengthSq()<1e-10)return null;normal.normalize();
 const q=CharRig.ik2([0,0],[dist,0],l1,l2,1,1);
 if(Math.hypot(q.end[0]-dist,q.end[1])>1e-10)return null;
 return shoulder.clone().addScaledVector(axis,q.mid[0]).addScaledVector(normal,q.mid[1]);
}
// Extracted gait is in px, y down. Return relative offsets in metres, y up.
export function gaitReference(t,period,duty,speedM,stepM,phase){
 if(![t,period,duty,speedM,stepM,phase].every(Number.isFinite)||period<=0||duty<=0||duty>=1||stepM<0)throw Error('invalid gait input');
 const g=gaitFoot(t,period,duty,speedM*1000,stepM*1000,phase);
 return {x:g.relX/1000,y:(GROUND_Y-g.y)/1000,stance:g.phi<duty};
}
export function legReference(hip,foot,upper,lower,facing=1){
 const [x,y]=hip.map(v=>v*1000),[fx,fy]=foot.map(v=>v*1000),l1=upper*1000,l2=lower*1000,d=Math.hypot(fx-x,fy-y);
 if(![x,y,fx,fy,l1,l2].every(Number.isFinite)||l1<=0||l2<=0||d<Math.abs(l1-l2)+.5||d>l1+l2-.01)return null;
 const {thighAngle,kneeBend}=solveLegIK(x,y,fx,fy,l1,l2,facing);const q=chain2(x,y,thighAngle,l1,kneeBend,l2,facing);
 return {joint:[q.joint.x/1000,q.joint.y/1000],end:[q.end.x/1000,q.end.y/1000]};
}
// CharAI uses a 14-component hand vector. Animation Skill easing is used only in reference profile.
export function fingerReference(seconds,role='a'){
 const keys=handshakeKeys[role].keys.filter(k=>k.hands);let prev={t:0,hands:'relaxed'},next=keys[0];
 for(const k of keys){next=k;if(seconds<=k.t)break;prev=k;}
 const u=next.t===prev.t?1:Easing.power2InOut(Math.max(0,Math.min(1,(seconds-prev.t)/(next.t-prev.t))));
 const a=CharRig.handVec(prev.hands),b=CharRig.handVec(next.hands);return a.map((v,i)=>v+(b[i]-v)*u);
}
