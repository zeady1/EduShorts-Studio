import fs from 'node:fs'
import {native,partnerAudit} from './native.mjs'
import {measure} from '../production-v3704/measure.mjs'
const records=[]
for(let i=0;i<=native.duration*60;i++){
 const t=i/60,{sample}=native.at(t),m=measure(native,sample,t,i)
 if(m.track.active)m.angle=Math.acos(m.track.normal.reduce((v,x,j)=>v+x*m.track.expected_normal[j],0))
 records.push({t,sample,m})
}
const audit=partnerAudit(records.map(r=>r.sample),'handshake')
const active=records.filter(r=>r.m.track.active)
const extra={maxAnchor:Math.max(...active.map(r=>r.m.anchorGapM)),maxAngle:Math.max(...active.map(r=>r.m.angle)),slip:Math.max(...active.map(r=>r.m.slipWorldM)),minDigits:Math.min(...active.flatMap(r=>r.sample.details.digits)),physical:'unverified',signedClearance:null}
const bad=records.filter(r=>r.sample.failures.length)
console.log(audit,extra,bad.slice(0,3).map(r=>[r.t,r.sample.failures]),bad.at(-1)?.t)
fs.writeFileSync(new URL('./audit.json',import.meta.url),JSON.stringify({audit,extra,records}),{flag:'wx'})
if(!audit.pass||extra.maxAnchor>.003||extra.maxAngle>.035)process.exitCode=2