import fs from 'node:fs';
import {LIMITS,parts,norm,lowest,joints,anchorGap} from './ragdoll-spec-v318.mjs';
import {MOTION_LIMITS} from './ragdoll-calibration-v3181.mjs';
import {ANGLE_TOL} from './ragdoll-anatomy-v3187.mjs';
const read=name=>JSON.parse(fs.readFileSync(name+'.json'));
const geometry=read('geometry-qa'),native=read('native-qa');
const cases=geometry.cases.map(({id,support,geometryPass})=>{
 const {handoff,metrics:m,deltaJ,rows}=read('trial-'+id);
 const end=rows[handoff.index],raw=read(id),base=raw.findIndex(f=>f.stage==='settled-hold');
 const final=end.poses;
 const feet=parts.flatMap((p,k)=>p.id.startsWith('foot')?[lowest(p,final[k])]:[]);
 const maxSlip=Math.max(...Object.values(support).map(s=>s.maxSlip));
 const stopSpeed=Math.max(...final.map(p=>norm(p.v))),stopAngular=Math.max(...final.map(p=>norm(p.w)));
 const netWorkJ=m.actualJ+m.assistJ;
 const pass=geometryPass&&maxSlip<=.003&&support[id.startsWith('left')?'handL':'handR'].frames>0&&
 rows.length===480-base&&base+handoff.index+1<479&&end.t>=4.1+LIMITS.settledTime&&
 final[0].p[1]>.99&&feet.every(y=>Math.abs(y)<=LIMITS.floor)&&stopSpeed<=LIMITS.settledSpeed&&stopAngular<=LIMITS.settledAngular&&
 m.depth<=LIMITS.floor&&m.gap<=LIMITS.joint&&m.speed<=MOTION_LIMITS.speed&&m.angular<=MOTION_LIMITS.angular&&m.angleError<=ANGLE_TOL&&
 Number.isFinite(netWorkJ)&&deltaJ<=netWorkJ&&rows.every(r=>r.poses.length===15&&joints.every(j=>anchorGap(j,r.poses)<=LIMITS.joint));
 return {id,pass,maxSlip,feet,stopSpeed,stopAngular,handoffFrame:base+handoff.index+1,netWorkJ,deltaJ,metrics:m};
});
const pass=read('qa').pass&&native.pass&&geometry.geometryPass&&cases.length===6&&cases.every(c=>c.pass);
fs.writeFileSync('active-qa.json',JSON.stringify({pass,assisted:true,notes:'External torso torque fades to zero by 4.1 s. actualJ and assistJ integrate joint and external impulses against mean step angular velocity. workJ, positiveJ and impulseAssistJ are instantaneous impulse diagnostics before the constraint solver. Slip review limit 3 mm per frame on continuing rendered contacts. Acceleration is diagnostic.',cases},null,2));
console.table(cases.map(({metrics,feet,...r})=>r));
if(!pass)process.exitCode=1;
