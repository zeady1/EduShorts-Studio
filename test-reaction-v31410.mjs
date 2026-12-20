import assert from 'node:assert/strict';
import {fitSupportTrack,projectSupport,supportDistance} from './reaction-support-track-v31410.mjs';
let n=0;const check=x=>{assert.ok(x);n++};
const N=601;const raw=Array.from({length:N},(_,i)=>[i>=240&&i<265?-.19:0,0]);
const constraints=raw.map((v,i)=>i>=240&&i<265?{point:[.32,0],min:[-.1,-.1],max:[.02,.1]}:{point:[0,0],min:[-.3,-.1],max:[.3,.1]});
for(const margin of [.13,.145,.16]){
 const x=fitSupportTrack(raw,constraints,{margin});
 for(let i=0;i<N;i++){check(x[i].every(Number.isFinite));check(Math.abs(x[i][0])<=.23000001&&Math.abs(x[i][1])<=.19000001);if(i)check(Math.hypot(...x[i].map((v,j)=>v-x[i-1][j]))*60<6);if(i>1)check(Math.hypot(...x[i].map((v,j)=>v-2*x[i-1][j]+x[i-2][j]))*3600<100);}
 check(x[235][0]<-.01);check(Math.max(...x.map((v,i)=>supportDistance(v,constraints[i])))<.18);check(Math.abs(x[0][0])<1e-9);check(Math.abs(x.at(-1)[0])<1e-9);
}
for(let i=0;i<1000;i++){const p=[Math.sin(i)*.2,Math.cos(i)*.15],c={point:p,min:[-.05,-.05],max:[.05,.05]};const v=projectSupport([0,0],c,.12);check(supportDistance(v,c)<=.120000001);check(Math.abs(v[0])<=.23&&Math.abs(v[1])<=.19);}
console.log(`PASS ${n} synthetic support corridor checks`);
