import assert from 'node:assert/strict';
import {delayedRecovery,approachArc,chestFollow,compareAudit,PATHS} from './reaction-path-v3145.mjs';
import {reactionState} from './reaction-motion-v3142.mjs';
let n=0;const check=x=>{assert.ok(x);n++;};
for(const mode of ['light','medium','strong'])for(const delay of [0,.13,.22])for(let i=0;i<=600;i++){
 const t=i/60,z=.24*Math.min(1,Math.max(0,(t-3)/1.2)),s=delayedRecovery(t,z,.24,mode,delay),base=reactionState(t,z,.24,mode);
 for(const k of ['reach','contact','load','z','pitch','drop','effort'])check(s[k]===base[k]);
 check(s.lifts.every(x=>x>=-1e-10&&x<=.095+1e-10));
 if(t<=3.45+delay)check(Math.abs(s.stepOffsets[0])<1e-10&&Math.abs(s.lifts[0])<1e-10);
 if(t>=5+delay)check(s.lifts.every(x=>Math.abs(x)<1e-10));
 if(delay===0)check(JSON.stringify(s)===JSON.stringify(base));
}
for(const p of PATHS){for(const u of [0,1]){const a=approachArc(u,p.arcHeight,p.arcSide);check(Math.abs(a.height)<1e-10&&Math.abs(a.side)<1e-10);}for(let i=0;i<1000;i++){const a=approachArc(i/1000,p.arcHeight,p.arcSide),b=approachArc((i+1)/1000,p.arcHeight,p.arcSide);check(Math.abs(b.height-a.height)<.001);check(Math.abs(b.side-a.side)<.001);}}
check(chestFollow(-.12,[-.15,0],0)===-.12);check(Math.abs(chestFollow(-.12,[-.15,0],1)-.03)<1e-10);
check(compareAudit({failedFrames:0},{failedFrames:1})<0);
console.log(`PASS: ${n} synthetic path and timing checks`);
