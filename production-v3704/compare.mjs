import fs from 'node:fs'
import * as T from '../.vite-v319/deps/three.js'
const read=f=>JSON.parse(fs.readFileSync(f))
for(const style of ['cartoon','advanced-stickman'])for(const dir of ['control','raw']){
const path='production-v3704/'+dir+'/'+style+'/',m=read(path+'meta.json'),a=new Float32Array(Uint8Array.from(fs.readFileSync(path+'vertices.bin')).buffer),spec=read('production-v349/art/manifest.json')[style]
for(const actor of [0,1]){
const i=m.parts.findIndex(p=>p.name==='lowerL'&&p.actor===actor),{b:[x,y],sourceRect:[l,t,r,h]}=spec.parts.lowerL
function wrist(n){
 const [v,b,,d]=Array.from({length:4},(_,j)=>new T.Vector3().fromArray(a,n*m.count*3+i*12+3*j))
 return v.clone().addScaledVector(b.sub(v),(x-l)/(r-l)).addScaledVector(d.sub(v),(y-t)/(h-t))
}
console.log(style,dir,actor,[42,79].map(n=>wrist(n).distanceTo(wrist(n-1))*1000),m.qa.framingFailures)
}}