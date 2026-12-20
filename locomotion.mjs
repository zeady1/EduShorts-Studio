import {timeline,smooth} from './interaction.mjs';
import {GAIT_HZ} from './gait.mjs';
export const DURATION=15,WALK_START=5.5,WALK_END=13.5,RUN_UP=7.0,RUN_START=8.2,RUN_END=10.8,RUN_DOWN=12.0;
export const runMix=t=>smooth((t-RUN_UP)/(RUN_START-RUN_UP))*smooth((RUN_DOWN-t)/(RUN_DOWN-RUN_END));
export const gaitBlend=t=>smooth((t-WALK_START)/.55)*smooth((WALK_END-t)/.8);
export function carryTimeline(t){if(t<5)return timeline(t);return {tag:t<WALK_START?'hold':t<RUN_UP?'walk':t<RUN_START?'accelerate':t<RUN_END?'run':t<RUN_DOWN?'decelerate':t<WALK_END?'walk-out':'carry-stop',approach:1,grip:1,lift:1,held:true};}
export const movingTag=tag=>['walk','accelerate','run','decelerate','walk-out'].includes(tag);
// Integrate cycle frequency continuously rather than restarting a clip at transitions.
export function phaseTable(walkDuration,runDuration){if(!(walkDuration>0&&runDuration>0))throw Error('Invalid native gait duration');const a=[0],n=Math.round((WALK_END-WALK_START)*GAIT_HZ);for(let i=1;i<=n;i++){const t=WALK_START+(i-.5)/GAIT_HZ,m=runMix(t);a.push(a.at(-1)+((1-m)/walkDuration+m/runDuration)/GAIT_HZ);}return a;}
export function phaseAt(table,t){const f=Math.max(0,Math.min(table.length-1,(t-WALK_START)*GAIT_HZ)),i=Math.floor(f),u=f-i;return (table[i]+((table[i+1]??table[i])-table[i])*u)%1;}
export function pathAt(path,t){const f=Math.max(0,Math.min(path.length-1,(t-WALK_START)*GAIT_HZ)),i=Math.floor(f),j=Math.min(path.length-1,i+1),u=f-i;return path[i].map((v,k)=>v+(path[j][k]-v)*u);}
// Keep a bounded, opposite-leg arm swing in world forward/back direction.
export function armSwing(base,t,legDifference,amplitude,spread){const k=gaitBlend(t),drive=Math.max(-1,Math.min(1,-legDifference/.40));const a=base.slice();a[0]+=spread*k;a[1]+=amplitude*k*drive*(.7+.3*runMix(t));a[4]+=amplitude*.4*k*drive;return a;}
export function meanPathSpeed(path,a,b){let distance=0;const start=Math.round((a-WALK_START)*GAIT_HZ),end=Math.round((b-WALK_START)*GAIT_HZ);for(let i=start+1;i<=end;i++)distance+=Math.hypot(path[i][0]-path[i-1][0],path[i][1]-path[i-1][1]);return distance/(b-a);}
