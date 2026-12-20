import {reactionState,smooth} from './reaction-motion-v3142.mjs';
// Retiming only the recovery feet preserves the applied force and root trajectory.
export function delayedRecovery(t,z,final,mode,delay=0){
 const s=reactionState(t,z,final,mode),feet=reactionState(t-delay,z,final,mode);
 return {...s,stepOffsets:feet.stepOffsets,lifts:feet.lifts};
}
// A continuous arc offset, zero at either endpoint. No per-frame pose switches.
export function approachArc(amount,height=.10,side=.20){
 const w=Math.sin(Math.PI*Math.max(0,Math.min(1,amount)));
 return {height:w*height,side:w*side};
}
export function chestFollow(x,compensation,gain=0){return x-compensation[0]*gain;}
export function compareAudit(a,b){return a.failedFrames-b.failedFrames||a.contactFailed-b.contactFailed||a.maxIntersections-b.maxIntersections||a.maxContactGap-b.maxContactGap||a.maxEndpointError-b.maxEndpointError;}
export const PATHS=[{arcHeight:.10,arcSide:.20},{arcHeight:.20,arcSide:.12},{arcHeight:.24,arcSide:.20},{arcHeight:.17,arcSide:.06},{arcHeight:.13,arcSide:.30}];
