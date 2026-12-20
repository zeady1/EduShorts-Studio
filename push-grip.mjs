// V3.11.2: grip-specific ranking; no change to mass, travel, posture or timing.
import {handContact} from './transfer.mjs';
import {wrappedGrasp,wrapLoss} from './wrap-fit.mjs';
export function knobLoss(m){
 if(!m.gaps?.every(Number.isFinite))return Infinity;
 const gaps=m.gaps.map(Math.abs);
 // Penalise a visibly unwrapped finger as well as failed opposition.
 return wrapLoss(m)+3*gaps[0]+3*gaps[1]+3*gaps[2]+12*Math.max(0,Math.max(...gaps.slice(0,4))-.003);
}
export function rankFits(a,b){return Number(wrappedGrasp(b.m))-Number(wrappedGrasp(a.m))||Number(handContact(b.m))-Number(handContact(a.m))||(a.m.pathCrossings||0)-(b.m.pathCrossings||0)||knobLoss(a.m)-knobLoss(b.m);}
export function fitFingers(seed,evaluate,passes=18){
 // Keep the anchor fixed: preserve arm lengths and existing reach path.
 const x=seed.slice();let m=evaluate(x),score=knobLoss(m);
 for(let p=0;p<passes;p++)for(const i of [9,10,11,0,1,2,3,4,5,6,7,8])for(const sign of [-1,1]){
  const y=x.slice(),lim=i%3===2?.55:1.65,step=(i%3===2?.18:.32)*Math.pow(.78,p);
  y[i]=Math.max(-lim,Math.min(lim,y[i]+step*sign));if(y[i]===x[i])continue;
  const n=evaluate(y),s=knobLoss(n);if(s<score){x[i]=y[i];m=n;score=s;}
 }
 return {x,m,score};
}
export function gripSummary(samples){
 const held=samples.filter(s=>s.engaged),metrics=held.flatMap(s=>s.metrics);
 const max=(f)=>metrics.length?Math.max(...metrics.map(f)):Infinity;
 return {heldFrames:held.length,missingContact:held.filter(s=>!s.contact).length,strictFailures:held.filter(s=>!s.strict).length,meanLoss:metrics.length?metrics.reduce((a,m)=>a+knobLoss(m),0)/metrics.length:Infinity,maxFingerGap:max(m=>Math.max(...m.gaps.slice(0,4).map(Math.abs))),maxPalmGap:max(m=>Math.abs(m.palmGap)),maxAnchorMiss:max(m=>m.anchorMiss),palmFacingLoss:metrics.length?metrics.reduce((a,m)=>a+1+(m.normals?.[4]?.[2]??1),0)/metrics.length:Infinity};
}
export function rankPaths(a,b){const x=a.audit,y=b.audit,g=a.gripAudit,h=b.gripAudit;return Number(y.geometryPass)-Number(x.geometryPass)||x.physical-y.physical||x.missingContactFrames-y.missingContactFrames||x.strictGripFrames-y.strictGripFrames||g.maxAnchorMiss-h.maxAnchorMiss||g.meanLoss-h.meanLoss||g.palmFacingLoss-h.palmFacingLoss||x.maxDepth-y.maxDepth;}
