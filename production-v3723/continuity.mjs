import fs from 'node:fs'
import * as T from '../.vite-v319/deps/three.js'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const read=f=>JSON.parse(fs.readFileSync(f)),all={cached:[],styles:{}}
const base='D:/ChatGPT/EduShorts-v370-QA-20261216-232630/'
for(const name of ['sit-standard','sit-low','stairs-up','stairs-down']){
 const q=read(base+name+'/qa.json')
 for(const s of q.scenarios){
 assert(s.nativePlanPass&&s.presentationPass&&s.support.supportPass&&!s.support.failedSupportSamples&&!s.nativeFailureFrames)
 all.cached.push({name,style:s.style,frames:s.frames,maxLengthErrorM:s.maxLengthErrorM,source:base+name+'/qa.json'})
 }}
for(const style of ['cartoon','advanced-stickman']){
 const spec=read('../production-v349/art/manifest.json')[style].parts
 const m=read('../production-v3722/raw/'+style+'/meta.json')
 const buf=new Float32Array(Uint8Array.from(fs.readFileSync('../production-v3722/'+style+'.bin')).buffer)
 all.styles[style]=[]
 for(const actor of [0,1]){
 const points=m.frames.map((f,n)=>{
 const i=f.visibleParts.find(i=>m.parts[i].actor===actor&&m.parts[i].name.startsWith('handL'))
 const {a:[x,y],sourceRect:[l,t,r,h]}=spec[m.parts[i].name]
 const v=j=>new T.Vector3().fromArray(buf,n*m.count*3+12*i+3*j)
 const o=v(0)
 return o.clone().addScaledVector(v(1).sub(o),(x-l)/(r-l)).addScaledVector(v(3).sub(o),(y-t)/(h-t))
 })
 const velocities=points.slice(1).map((p,j)=>p.clone().sub(points[j]).multiplyScalar(m.fps))
 const accelerations=velocities.slice(1).map((v,j)=>v.clone().sub(velocities[j]).multiplyScalar(m.fps))
 const speed=velocities.map(v=>v.length()),acceleration=accelerations.map(v=>v.length())
 assert([...speed,...acceleration].every(Number.isFinite))
 const summary={actor,maxSpeedMps:Math.max(...speed),maxAccelerationMps2:Math.max(...acceleration),maxAccelAtFrame:acceleration.indexOf(Math.max(...acceleration))+2,boundaryStepsMM:[84,157].map(n=>speed[n-1]*1000/m.fps)}
 console.log(style,summary)
 all.styles[style].push({summary,speed,acceleration})
 }}
fs.writeFileSync('continuity.json',JSON.stringify(all,null,2),{flag:'wx'})