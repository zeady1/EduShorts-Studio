// World-space steering layer. Existing local pose, grip and gait are unchanged.
export const schedules={combined:[{start:6.3,end:8.1,degrees:90},{start:8.3,end:11.7,degrees:-180}],full:[{start:6.3,end:13,degrees:360}]};
export function turnMode(mode='combined'){if(!Object.hasOwn(schedules,mode))throw Error('Unknown turn mode: '+mode);return mode;}
export const radians=d=>d*Math.PI/180;
const smooth5=u=>{u=Math.max(0,Math.min(1,u));return u*u*u*(10+u*(-15+6*u));};
export function yawAt(t,mode='combined'){return schedules[turnMode(mode)].reduce((s,a)=>s+radians(a.degrees)*smooth5((t-a.start)/(a.end-a.start)),0);}
export function turnTag(t,mode='combined'){const a=schedules[turnMode(mode)].find(a=>t>=a.start&&t<a.end);return a?`turn-${Math.abs(a.degrees)}`:null;}
export function rotateXZ([x,z],yaw){const c=Math.cos(yaw),s=Math.sin(yaw);return [c*x+s*z,-s*x+c*z];}
const add=(a,b)=>a.map((x,i)=>x+b[i]),sub=(a,b)=>a.map((x,i)=>x-b[i]);
// Transport the approved local displacement along the heading. A bounded
// stance correction compensates only the extra slip caused by the yaw change.
export function steeringStep({delta,prev,now,weights,air,yaw0,yaw1,dt,maxCorrectionSpeed=1}){
 if(!(dt>0)||!Number.isFinite(yaw0+yaw1)||weights.length!==2)throw Error('Invalid steering sample');
 const mid=(yaw0+yaw1)/2,base=rotateXZ(delta,mid),correction=[0,0];
 const old=prev.map(p=>rotateXZ(p,yaw0)),next=now.map(p=>rotateXZ(p,yaw1));
 if(!air){for(let i=0;i<2;i++){const yawDrift=sub(sub(next[i],old[i]),rotateXZ(sub(now[i],prev[i]),mid));for(let k=0;k<2;k++)correction[k]-=weights[i]*yawDrift[k];}}
 const n=Math.hypot(...correction),limit=maxCorrectionSpeed*dt;if(n>limit)for(let k=0;k<2;k++)correction[k]*=limit/n;
 const world=add(base,correction),residual=air?0:weights.reduce((s,w,i)=>s+w*Math.hypot(...add(sub(next[i],old[i]),world)),0);
 const uncorrectedResidual=air?0:weights.reduce((s,w,i)=>s+w*Math.hypot(...add(sub(next[i],old[i]),base)),0);
 return {delta:world,correction,residual,uncorrectedResidual};
}
