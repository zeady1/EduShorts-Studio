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
const stance=read('../production-v3716/stance.json'),seat=read('../production-v3715/seat.json')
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
 const m=read('../production-v3710/raw/'+style+'/meta.json'),d=new Float32Array(Uint8Array.from(fs.readFileSync('../production-v3716/'+style+'.bin')).buffer)
 assert(stance[style].pass&&d.length===m.count*3*120&&d.every(Number.isFinite))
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
 checks[style]=checkContacts({frames:120,feet})
 assert(checks[style].pass)
 console.log(style,checks[style].pass)
}
checks.scope='Geometry of corrected cutouts and unchanged native motion separately. Calibrated motion. No force proof. Prior preliminary grip gate remains false.'
fs.writeFileSync('qa.json',JSON.stringify(checks,null,2),{flag:'wx'})