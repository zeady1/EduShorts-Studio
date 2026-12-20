import fs from 'node:fs'
import {fileURLToPath} from 'node:url'
import {checkContacts} from '../production-v3718/kit/contacts.ts'
import {testLight} from './light.mjs'
import * as T from '../.vite-v319/deps/three.js'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const read=f=>JSON.parse(fs.readFileSync(f))
const alpha=read('../production-v353/alpha-samples.json')
const stance=read('../production-v3722/stance.json'),seat=read('../production-v3715/seat.json')
const native=read('../production-v3710/audit.json'),clear=read('../production-v3710/clearance.json')
const baseline=read('../production-v3711/backup/baseline.json')
for(const b of baseline)assert.equal(createHash('sha256').update(fs.readFileSync(b.Path)).digest('hex').toUpperCase(),b.Hash)
const checks={unchanged:true,light:testLight(),seat,stance,previousNative:native.audit,productionApproved:false}
assert(native.audit.pass&&seat.every(r=>r.pass)&&clear.length===181)
const skin=native.records.filter(r=>r.m.track.active)
assert(skin.length===clear.length&&skin.every(({m,t},i)=>Number.isFinite(m.anchorGapM)&&m.anchorGapM<=.003&&m.angle<=.035&&clear[i].frame60===Math.round(t*60)&&clear[i].min_clearance>0))
checks.skin=checkContacts({frames:skin.length,touches:[{name:'fixed anchors',point:i=>[0,skin[i].m.anchorGapM,0],surface:p=>p[1],maxGap:.003,maxBite:0}],clear:[{name:'hand skin',air:i=>clear[i].min_clearance,minAir:0}]})
assert(checks.skin.pass)
for(const style of Object.keys(stance)){
 const m=read('../production-v3722/raw/'+style+'/meta.json'),d=new Float32Array(Uint8Array.from(fs.readFileSync('../production-v3722/'+style+'.bin')).buffer)
 assert(stance[style].pass&&d.length===m.count*3*240&&d.every(Number.isFinite))
 const {qa,results}=read('../production-v3722/raw/'+style+'/contact-report.json')
 const rows=read('../production-v3722/clearance.json')
 const current=results.filter(r=>r.skin.track.active)
 const grips=current.flatMap(r=>r.poses.map(p=>p.grip))
 assert(qa.pass&&qa.nativeSearch==='full'&&qa.nativePlanAudit.samples===601&&qa.invalidGripSamples===0&&grips.length===146)
 assert(grips.every(g=>g.valid&&g.binding.ratio>=.55&&g.binding.ratio<=1.5&&g.binding.lengthError<1e-6&&g.binding.seam<1e-6&&g.gap<=.003))
 assert(rows.length===73&&current.length===rows.length)
 const samples=results.map((r,n)=>{
  const s=r.skin.track
  if(!s.active)return s
  const c=rows[n-84]
  const angle=Math.acos(s.normal.reduce((v,x,j)=>v+x*s.expected_normal[j],0))
  assert(c.frame===n&&c.distance>0&&c.rapier>0&&Math.abs(c.distance-c.rapier)<=.00005&&r.skin.anchorGapM<=.003&&angle<=.035)
  return {...s,min_clearance:c.distance}
 })
 const record={schema_version:1,units:'m',fps:24,position_tolerance:.003,angle_tolerance_degrees:.035*180/Math.PI,penetration_tolerance:.003,require_clearance:true,samples}
 fs.writeFileSync(style+'-track.json',JSON.stringify(record,null,2),{flag:'wx'})
 checks[style+'Binding']={validated:grips.length,maxGapM:Math.max(...grips.map(x=>x.gap)),maxMarkerGapM:qa.retarget.maxContactMarkerGapM,framingFailures:qa.framingFailures,search:qa.nativeSearch,maxRapierDeviationM:Math.max(...rows.map(r=>Math.abs(r.distance-r.rapier))),minClearanceM:Math.min(...rows.map(r=>r.distance))}
 const feet=[]
 for(const actor of [0,1])for(const side of ['L','R']){
 const track=m.frames.map((f,n)=>{
 const i=f.visibleParts.find(i=>m.parts[i].actor===actor&&m.parts[i].name.startsWith('foot'+side))
 const get=j=>new T.Vector3().fromArray(d,n*m.count*3+12*i+j*3)
 const a=get(0),u=get(1).sub(a),v=get(3).sub(a)
 const sole=alpha[style][m.parts[i].name].edge.map(([s,t])=>a.clone().addScaledVector(u,s).addScaledVector(v,t)).sort((a,b)=>a.y-b.y)[0]
 assert(sole.toArray().every(Number.isFinite))
 return sole.toArray()
 })
 feet.push({name:actor+side,foot:i=>track[i],tol:.003,maxSlide:1e-6,minOnGround:1})
 }
 checks[style]=checkContacts({frames:240,feet})
 assert(checks[style].pass)
 console.log(style,checks[style].pass)
}
checks.scope='Geometry of corrected cutouts and unchanged native motion separately. Calibrated motion. No force proof. Current grip gate checked against full search.'
fs.writeFileSync('qa.json',JSON.stringify(checks,null,2),{flag:'wx'})