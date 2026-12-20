import fs from 'node:fs';
import {spawnSync} from 'node:child_process';
import {parts,joints,anchorGap,lowest,norm,LIMITS} from './ragdoll-spec-v318.mjs';
import {DIRECTIONS,FRICTIONS,MOTION_LIMITS} from './ragdoll-calibration-v3181.mjs';
import {ANGLE_TOL} from './ragdoll-anatomy-v3187.mjs';
const read=name=>JSON.parse(fs.readFileSync(name,'utf8'));
const gains=process.argv.slice(2).filter(a=>a!=='--existing').map(Number);
if(!gains.length)gains.push(.5);
if(gains.some(g=>!Number.isFinite(g)||g<0||g>1))throw Error('Invalid gain');
const existing=process.argv.includes('--existing');
const cases=[];
for(const gain of gains)for(const dir of DIRECTIONS)for(const mu of FRICTIONS){
 const id=dir+mu, file=`trial-v3199-g${gain}-${id}.json`;
 if(!existing){const run=spawnSync(process.execPath,['active-v3199.mjs',id,String(gain)],{stdio:'inherit',env:process.env});if(run.status!==0)throw Error('Simulation failed '+id);}
 if(!fs.existsSync(file))continue;
 const d=read(file),m=d.metrics,end=d.handoff?d.rows[d.handoff.index]:null,raw=read(id+'.json'),base=raw.findIndex(f=>f.stage==='settled-hold');
 const finite=d.rows.every(r=>r.poses.length===15&&r.poses.every(p=>[...p.p,...p.q,...p.v,...p.w].every(Number.isFinite)));
 const checks={
  metadata:d.gain===gain&&d.direction===dir&&d.friction===mu&&d.engine==='0.21.0',
  trace:finite&&d.rows.length===480-base&&d.rows.every(r=>joints.every(j=>anchorGap(j,r.poses)<=LIMITS.joint)&&parts.every((p,k)=>lowest(p,r.poses[k])>=-LIMITS.floor)),
  floor:m.depth<=LIMITS.floor,joints:m.gap<=LIMITS.joint,speed:m.speed<=MOTION_LIMITS.speed,angular:m.angular<=MOTION_LIMITS.angular,angles:m.angleError<=ANGLE_TOL,
  energy:Number.isFinite(d.deltaJ)&&Number.isFinite(m.actualJ+m.assistJ)&&d.deltaJ<=m.actualJ+m.assistJ,
  handoff:!!end&&base+d.handoff.index+1<479&&end.t>=4.1+LIMITS.settledTime&&end.poses[0].p[1]>.99&&end.poses.every(p=>norm(p.v)<=LIMITS.settledSpeed&&norm(p.w)<=LIMITS.settledAngular)&&parts.every((p,k)=>!p.id.startsWith('foot')||Math.abs(lowest(p,end.poses[k]))<=LIMITS.floor),
  noExternalAssist:gain===0&&m.peakNm===0&&m.assistJ===0
 };
 const rawPass=Object.entries(checks).filter(([k])=>k!=='noExternalAssist').every(([,v])=>v);
 cases.push({id,gain,rawPass,selfRecoveryPass:rawPass&&checks.noExternalAssist,checks,finalHeight:d.finalHeight,handoff:d.handoff,deltaJ:d.deltaJ,metrics:m});
}
const profiles=gains.map(gain=>{const c=cases.filter(x=>x.gain===gain);return {gain,completed:c.length,rawPassed:c.filter(x=>x.rawPass).length,allSixRawPass:c.length===6&&c.every(x=>x.rawPass),allSixSelfRecoveryPass:c.length===6&&c.every(x=>x.selfRecoveryPass)};});
const report={version:'3.19.9',scope:'Actual Rapier recovery tests from frozen 3.19.8 settled poses; raw-only. No new skin/geometry/support-slip or visual certification. Gain scales PD external torso assist, not its actual peak or work. Acceleration diagnostic only. Prior passive benchmark preserved, not rerun here.',limits:{...LIMITS,...MOTION_LIMITS,angleError:ANGLE_TOL},profiles,fullEngineeringPass:false,visualApproval:false,cases};
fs.writeFileSync('recovery-v3199-qa.json',JSON.stringify(report,null,2));console.table(profiles);console.table(cases.map(c=>({id:c.id,gain:c.gain,rawPass:c.rawPass,finalHeight:c.finalHeight,peakNm:c.metrics.peakNm,accel:c.metrics.peakAcceleration})));if(!profiles.every(p=>p.allSixRawPass))process.exitCode=1;
