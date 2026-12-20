import assert from 'node:assert/strict';
import {stairState,stairHeight,stairAudit,rootHeightWindow,DURATION,START,STEP,COUNT} from './stair-motion.mjs';
const p={rise:.16,tread:.58,clearance:.14,drop:.12,extra:.055};let checks=0;
function check(v,msg){assert.ok(v,msg);checks++;}const near=(a,b,e=1e-8)=>Math.abs(a-b)<=e;
for(const mode of ['up','down']){
 const samples=Array.from({length:DURATION*240+1},(_,i)=>stairState(i/240,p,mode));
 for(let k=0;k<samples.length;k++){const s=samples[k];check(Number.isFinite(s.rootY)&&Number.isFinite(s.rootZ),'finite root');check(s.offsets.some(o=>o.stance),'at least one stance foot');for(const o of s.offsets){check(o.z>=-1e-8&&o.z<=COUNT*p.tread+1e-8,'foot in range');if(o.stance){check(near(o.z,o.index*p.tread),'stance z');check(near(o.y,stairHeight(o.index,mode,p.rise)),'stance height');}else {const i=o.index,hi=Math.max(stairHeight(i,mode,p.rise),stairHeight(i+1,mode,p.rise));if(s.u>.28&&s.u<.59)check(near(o.y,hi+p.clearance),'clear riser before advance');}}
 if(k>0){const a=samples[k-1];check(Math.abs(s.rootY-a.rootY)<.01&&Math.abs(s.rootZ-a.rootZ)<.01,'root continuity');for(let j=0;j<2;j++)check(Math.hypot(s.offsets[j].y-a.offsets[j].y,s.offsets[j].z-a.offsets[j].z)<.015,'foot continuity');}}
 const final=stairState(DURATION,p,mode);for(const o of final.offsets){check(near(o.y,stairHeight(COUNT,mode,p.rise)),'final height');check(near(o.z,COUNT*p.tread),'final tread');}
 for(let n=0;n<COUNT*2;n++){const a=stairState(START+n*STEP+STEP*.5,p,mode);check(a.swinging===n%2,'alternate feet');check(a.offsets[1-a.swinging].stance,'opposite planted');}
 const mock=Array.from({length:DURATION*30},(_,i)=>{const s=stairState(i/30,p,mode);return {t:i/30,tag:s.tag,mode,joints:[[0,s.rootY,s.rootZ]],failures:[],hits:[],pairs:[],stanceDrift:0,stanceGap:0,ankleError:0,kneeFlex:0,floorDepth:0,balanceOffset:0};});check(stairAudit(mock).pass,'synthetic audit passes');mock[90].failures=['stair intersection'];mock[90].hits=['step-1'];check(!stairAudit(mock).pass,'audit rejects collision');}
// Every lead foot settles before its associated vertical transfer, and neither foot slides in stance.
for(const mode of ['up','down'])for(let i=0;i<COUNT;i++){
 const begin=START+i*2*STEP;
 const start=stairState(begin,p,mode),pre=stairState(begin+.77*STEP,p,mode),land=stairState(begin+.78*STEP,p,mode),after=stairState(begin+.99*STEP,p,mode);
 check(!pre.offsets[0].stance,'lead still moving before touchdown');check(land.offsets[0].stance&&land.offsets[1].stance,'double support on touchdown');check(near(land.offsets[0].y,stairHeight(i+1,mode,p.rise)),'lead seated at target tread');check(near(land.offsets[0].z,(i+1)*p.tread),'lead seated forward');check(near(after.offsets[0].y,land.offsets[0].y)&&near(after.offsets[0].z,land.offsets[0].z),'lead planted throughout root transfer');
}
// Verify the reachable-height interval against actual Euclidean distances in representative rigs.
for(const mode of ['up','down'])for(const rise of [.16,.20])for(let i=0;i<=DURATION*120;i++){
 const s=stairState(i/120,{...p,rise},mode),legs=s.offsets.map((o,j)=>({hip:[j*.28,s.rootY+.91,s.rootZ],target:[j*.28,o.y,o.z],l1:.49,l2:.48}));
 const w=rootHeightWindow(legs);check(w.feasible,'representative leg reach');const d=Math.min(w.max,Math.max(w.min,0));for(const l of legs)check(Math.hypot(l.target[0]-l.hip[0],l.target[1]-l.hip[1]-d,l.target[2]-l.hip[2])<=l.l1+l.l2-.002+1e-9,'projected leg reach');
}
check(!rootHeightWindow([{hip:[0,1,0],target:[0,0,2],l1:.5,l2:.5}]).feasible,'impossible horizontal reach rejected');
console.log(`PASS: ${checks} synthetic stair assertions (no GLB or browser)`);
