// Geometry-based stance estimates; preserve native airborne intervals instead of
// manufacturing a contact every frame. No collision tolerance is relaxed.
export const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export function flightClearance(low,baseline,runWeight,blend){return clamp(low-baseline,0,.14)*clamp(runWeight,0,1)*clamp(blend,0,1);}
export function rootStep(prev,now,flight,previous,dt){
 const lo=Math.min(...now.map(p=>p.y));const w=now.map(p=>Math.max(0,1-(p.y-lo)/.025));const sum=w[0]+w[1];const weights=w.map(v=>v/sum);
 let dx=weights.reduce((s,v,i)=>s+v*(prev[i].x-now[i].x),0),dz=weights.reduce((s,v,i)=>s+v*(prev[i].z-now[i].z),0);
 if(flight){dx=previous[0];dz=previous[1];}
 return {delta:[clamp(dx,-2*dt,2*dt),clamp(dz,0,5*dt)],weights};
}
export function supportResidual(prev,now,delta,weights){return weights.reduce((s,w,i)=>s+w*Math.hypot(now[i].x-prev[i].x+delta[0],now[i].z-prev[i].z+delta[1]),0);}
