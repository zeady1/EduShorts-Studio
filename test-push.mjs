import assert from 'node:assert/strict';
import {DURATION,DT,TRAVEL,MAX_FORCE,MASSES,command,forceAt,phase,sampleAt,pushAudit,comparePush} from './push-motion.mjs';
let checks=0;function check(v,msg){assert.ok(v,msg);checks++;}
for(const m of Object.values(MASSES))for(let i=0;i<=DURATION/DT;i++){
 const t=i*DT,c=command(t),s=phase(t),f=forceAt(t,c.target,c.velocity,m);
 check(Number.isFinite(f)&&Math.abs(f)<=MAX_FORCE,'force cap');
 check(c.target>=-1e-10&&c.target<=TRAVEL+1e-10,'target bounds');
 check(s.reach>=0&&s.reach<=1&&s.grip>=0&&s.grip<=1,'phase bounds');
 check(!s.engaged||s.grip===1&&s.reach===1,'engaged grip');
 check(s.engaged||f===0,'no force outside engaged phase');
 check(c.direction!==0||f===0,'no force on dwell');
 if(i>0){const last=command(t-DT);check(Math.abs(c.target-last.target)<.002,'target continuity');}
}
check(command(5).target===TRAVEL&&command(8).target===0,'return target');check(forceAt(4,.1,.1,MASSES.heavy)>forceAt(4,.1,.1,MASSES.light),'mass-dependent force');check(forceAt(7,.16,-.1,MASSES.heavy)<0,'pull force');
const f=[{t:0,z:0,y:1,v:0,force:0},{t:DT,z:.02,y:1,v:.2,force:10}];check(Math.abs(sampleAt(f,DT/2).z-.01)<1e-12,'sample interpolation');check(sampleAt(f,99).z===.02,'sample end clamp');
const make=()=>Array.from({length:DURATION*10+1},(_,i)=>({...phase(i/10),t:i/10,physical:[],failures:[],contact:true,strict:true,depth:0,floorDepth:0,footDrift:0,ankleError:0,endpointError:0,kneeFlex:0,balanceOffset:0,pairs:[],boxHits:[],joints:[[0,0,0]]}));
let ss=make();check(pushAudit(ss).pass,'valid audit');ss=make();ss[40].strict=false;check(pushAudit(ss).geometryPass&&!pushAudit(ss).pass,'strict separate');ss=make();ss[40].contact=false;check(!pushAudit(ss).geometryPass,'contact gate');ss=make();ss[40].physical=['collision'];ss[40].boxHits=['stem'];check(!pushAudit(ss).geometryPass,'collision gate');check(comparePush({audit:pushAudit(make())},{audit:pushAudit(ss)})<0,'valid paths preferred');ss=make();ss[40].joints=[[100,0,0]];check(!pushAudit(ss).pass,'joint speed gate');ss=make();ss[40].depth=NaN;check(!pushAudit(ss).pass,'finite gate');check(!pushAudit(make().slice(0,20)).pass,'coverage gate');
console.log(`PASS: ${checks} synthetic assertions (no GLB or Rapier execution)`);
