import {rotateXZ} from './turning.mjs';
import {rootStep} from './run-support.mjs';
export const DURATION=15,HZ=120;
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const s=x=>{x=clamp(x);return x*x*(3-2*x);};
const s5=x=>{x=clamp(x);return x*x*x*(10+x*(-15+6*x));};
export function groupState(t,mode='turn'){
 if(!Number.isFinite(t)||!['turn','straight'].includes(mode))throw Error('Invalid group motion');t=clamp(t,0,DURATION);
 const blend=s((t-1)/.8)*s((13.5-t)/1),run=s((t-3.5)/1.2)*s((8.5-t)/1.3),yaw=mode==='turn'?Math.PI/2*s5((t-8.5)/4):0;
 const tag=t<1?'ready':t<3.5?'walk':t<4.7?'accelerate':t<7.2?'run':t<8.5?'decelerate':t<12.5&&mode==='turn'?'turn-90':t<13.5?'walk-out':'rest';
 return {t,tag,blend,run,yaw};
}
export function phases(walk,run,mode='turn'){if(!(walk>0&&run>0))throw Error('Invalid native cycle');const p=[0];for(let i=1;i<=DURATION*HZ;i++){const st=groupState((i-.5)/HZ,mode);p.push(p.at(-1)+(st.blend>0?((1-st.run)/walk+st.run/run)/HZ:0));}return p;}
export function interpolate(table,t,hz=HZ){const f=clamp(t*hz,0,table.length-1),i=Math.floor(f),j=Math.min(i+1,table.length-1),u=f-i;return table[i].map((x,k)=>x+(table[j][k]-x)*u);}
export function formation(center,yaw,spacing){if(!(spacing>0))throw Error('Invalid spacing');return [-1,1].map(sign=>{const d=rotateXZ([sign*spacing/2,0],yaw);return [center[0]+d[0],center[1]+d[1]];});}
// Two identical native cycles share the center velocity; both offset paths are
// accounted for in the actual support residual, including during turns.
export function advance(prev,now,yaw0,yaw1,spacing,previous,air,active,dt=1/HZ){
 const raw=rootStep(prev,now,air,previous,dt),local=active?raw.delta.map((v,k)=>previous[k]+.28*(v-previous[k])):[0,0];
 const mid=(yaw0+yaw1)/2,base=rotateXZ(local,mid),old=prev.map(p=>rotateXZ([p.x,p.z],yaw0)),next=now.map(p=>rotateXZ([p.x,p.z],yaw1));
 const correction=[0,0];if(!air&&active)for(let i=0;i<2;i++){const expected=rotateXZ([now[i].x-prev[i].x,now[i].z-prev[i].z],mid);for(let k=0;k<2;k++)correction[k]-=raw.weights[i]*(next[i][k]-old[i][k]-expected[k]);}
 const n=Math.hypot(...correction);if(n>dt)for(let k=0;k<2;k++)correction[k]*=dt/n;
 const delta=base.map((x,k)=>x+correction[k]),f0=formation([0,0],yaw0,spacing),f1=formation(delta,yaw1,spacing);
 const residuals=f0.map((f,j)=>air?0:raw.weights.reduce((sum,w,i)=>sum+w*Math.hypot(...next[i].map((x,k)=>x-old[i][k]+f1[j][k]-f[k])),0));
 return {delta,local,residuals,weights:raw.weights};
}
export function groupAudit(samples,mode){const failures=samples.filter(s=>s.failures.length),tags=new Set(samples.map(s=>s.tag));const max=k=>Math.max(0,...samples.map(s=>s[k]||0));const complete=['ready','walk','run','rest',...(mode==='turn'?['turn-90']:[])].every(t=>tags.has(t));return {pass:complete&&!failures.length,complete,samples:samples.length,failedFrames:failures.length,maxAnkleError:max('ankleError'),maxFloorDepth:max('floorDepth'),maxSupportResidual:max('supportResidual'),maxIntersections:max('intersections'),minLateralGap:Math.min(...samples.map(s=>s.lateralGap)),maxFormationError:max('formationError'),maxRootSpeed:max('rootSpeed'),selfCollisionFrames:samples.filter(s=>s.selfHits?.some(x=>x.length)).length};}
