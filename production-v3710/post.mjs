import fs from 'node:fs'
import * as T from '../.vite-v319/deps/three.js'
const read=f=>JSON.parse(fs.readFileSync(new URL(f,import.meta.url)))
const stats={}
for(const style of ['cartoon','advanced-stickman']){
 const folder='./raw/'+style+'/',spec=read('../production-v349/art/manifest.json')[style]
 const m=read(folder+'meta.json'),{results,qa}=read(folder+'contact-report.json')
 const data=new Float32Array(Uint8Array.from(fs.readFileSync(new URL(folder+'vertices.bin',import.meta.url))).buffer)
 let offset=0
 const offsets=m.parts.map(p=>{const i=offset;offset+=3*p.count;return i})
 const errors=[],seams=[],pairs=[]
 for(const [n,r] of results.entries()){
  if(!r.skin.track.active)continue
  const targets=[]
  for(const actor of [0,1]){
   function point(name,f){
    const i=m.frames[n].visibleParts.find(i=>m.parts[i].actor===actor&&m.parts[i].name===name)
    const {a,b,sourceRect:[l,t,u,v]}=spec.parts[name]
    const [x,y]=a.map((z,k)=>z+f*(b[k]-z))
    const vertex=j=>new T.Vector3().fromArray(data,n*offset+offsets[i]+3*j)
    const o=vertex(0)
    return o.clone().addScaledVector(vertex(1).sub(o),(x-l)/(u-l)).addScaledVector(vertex(3).sub(o),(y-t)/(v-t))
   }
   const grip=point('handL_handshake',.48)
   const camera=m.frames[n].camera
   const depth=new T.Vector3(...camera.position).sub(new T.Vector3(...camera.target)).normalize()
   const goal=new T.Vector3(...r.retarget.target).addScaledVector(depth,actor?-.002:.002)
   errors.push(grip.distanceTo(goal))
   seams.push(point('lowerL',1).distanceTo(point('handL_handshake',0)))
   targets.push(grip)
  }
  pairs.push(targets[0].distanceTo(targets[1]))
 }
 stats[style]={bindings:errors.length,preInvalid:qa.invalidGripSamples,inheritedPass:qa.pass,postErrorM:Math.max(...errors),seamM:Math.max(...seams),layerGapM:Math.max(...pairs),framingFailures:qa.framingFailures,armProportionPass:qa.armProportionPass}
 if(errors.length!==2*qa.retarget.contactFrames||![...errors,...seams].every(x=>x<=.003))process.exitCode=2
}
console.log(stats)
fs.writeFileSync(new URL('./post.json',import.meta.url),JSON.stringify(stats,null,2),{flag:'wx'})