import {timeline,smooth,DURATION} from './interaction.mjs';
export const WALK_START=5.5,WALK_END=10.5,GAIT_HZ=120;
export function carryTimeline(t){
 if(t<5)return timeline(t);
 return {tag:t<WALK_START?'hold':t<WALK_END?'walk':'carry-stop',approach:1,grip:1,lift:1,held:true};
}
export function gaitBlend(t){return smooth((t-WALK_START)/.55)*smooth((WALK_END-t)/.65);}
// Weights from actual sole heights. Both feet may share support during transfer.
export function stanceWeights(a,b,band=.035){
 const low=Math.min(a,b),w=[a,b].map(v=>1-smooth((v-low)/band));const sum=w[0]+w[1];return w.map(v=>v/sum);
}
// Choose planar root displacement that minimizes weighted sole motion (least squares).
export function stanceStep(prev,now){
 const w=stanceWeights(now[0].y,now[1].y);const delta=[0,0];
 for(let j=0;j<2;j++){delta[0]+=w[j]*(prev[j].x-now[j].x);delta[1]+=w[j]*(prev[j].z-now[j].z);}
 const residual=now.map((p,j)=>Math.hypot(p.x-prev[j].x+delta[0],p.z-prev[j].z+delta[1]));
 return {delta,weights:w,residual,weightedResidual:w.reduce((a,v,j)=>a+v*residual[j],0)};
}
export function pathAt(path,t){const f=Math.min(path.length-1,Math.max(0,(t-WALK_START)*GAIT_HZ)),i=Math.floor(f),j=Math.min(path.length-1,i+1),u=f-i;return path[i].map((v,k)=>v+(path[j][k]-v)*u);}
