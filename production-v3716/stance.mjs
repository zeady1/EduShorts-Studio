import fs from 'node:fs'
import * as T from '../.vite-v319/deps/three.js'
import {solveInPlane} from '../production-reuse-candidate/reuse.mjs'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const read=f=>JSON.parse(fs.readFileSync(f)),V=(...x)=>new T.Vector3(...x)
const alpha=read('../production-v353/alpha-samples.json'),manifest=read('../production-v349/art/manifest.json')
const report={}
for(const style of ['cartoon','advanced-stickman']){
 const path='../production-v3710/raw/'+style+'/',m=read(path+'meta.json'),spec=manifest[style].parts
 const data=new Float32Array(Uint8Array.from(fs.readFileSync(path+'vertices.bin')).buffer)
 if(m.parts.some(p=>p.count!==4))throw Error('Unexpected topology')
 const ids=(n,a)=>m.frames[n].visibleParts.filter(i=>m.parts[i].actor===a)
 const get=(n,i)=>[0,1,2,3].map(j=>V().fromArray(data,n*m.count*3+12*i+j*3))
 const put=(n,i,q)=>q.forEach((v,j)=>v.toArray(data,n*m.count*3+12*i+j*3))
 const name=i=>m.parts[i].name
 const uv=([o,b,,d],u,v)=>o.clone().addScaledVector(b.clone().sub(o),u).addScaledVector(d.clone().sub(o),v)
 function pt(n,i,key){const s=spec[name(i)], [l,t,r,b]=s.sourceRect,[x,y]=s[key];return uv(get(n,i),(x-l)/(r-l),(y-t)/(b-t))}
 function segment(n,i,a,b){
  const s=spec[name(i)], [x,y]=s.a,dx=s.b[0]-x,dy=s.b[1]-y,len=Math.hypot(dx,dy),[l,t,r,h]=s.sourceRect
  const dir=b.clone().sub(a),normal=V(6.9,1.8,2.9).normalize(),across=V().crossVectors(dir,normal).normalize()
  const unit=2.45/(manifest[style].body.bottom-manifest[style].body.top)
  put(n,i,[[l,t],[r,t],[r,h],[l,h]].map(([u,v])=>a.clone().addScaledVector(dir,((u-x)*dx+(v-y)*dy)/(len*len)).addScaledVector(across,unit*((v-y)*dx-(u-x)*dy)/len)))
 }
 const {results}=read(path+"contact-report.json");const stats={armError:0,marker:0,armSeam:0,checks:0,before:0,seam:0,drift:0,sole:0,length:0,framing:0,legBends:[]}
 const L=style==='cartoon'?[.448,.465]:[.447,.454]
 const lift=style==='cartoon'?.328:.344
 for(const actor of [0,1]){
  const find=(n,k)=>ids(n,actor).find(i=>name(i).startsWith(k))
  const hip=['L','R'].map(s=>pt(0,find(0,'thigh'+s),'a'))
  const center=hip[0].clone().lerp(hip[1],.5).add(V(0,lift,0))
  const legs=['L','R'].map((side,j)=>{
   const forward=actor?-1:1,sign=(j?1:-1)*forward
   const toe=find(0,'foot'+side),ankle=pt(0,toe,'a')
   const H=hip[j].clone();H.y=style==="cartoon"?1.108:1.11
   const A=V(center.x+sign*.202,style==="cartoon"?.218:.238,center.z-sign*.125)
   const K=solveInPlane(H,A,...L,V(0,0,forward))
   if(!K)throw Error('leg unreachable '+style+' '+H.distanceTo(A))
   stats.legBends.push(H.clone().sub(K).angleTo(K.clone().sub(A))*180/Math.PI)
   return {H,A,K,side,toe,shoe:get(0,toe).map(v=>v.sub(ankle).multiplyScalar(A.y/ankle.y).add(A))}
  })
  for(let n=0;n<m.frames.length;n++){
   const t=n/m.fps,breath=.005*Math.sin(2*Math.PI*t/3.6+actor),nod=.014*Math.sin(2*Math.PI*t/3.6+actor)+.048*Math.exp(-((t-3.18)**2)/.11)
   for(const i of ids(n,actor)){
    const part=name(i)
    if(/^(foot|thigh|shin)/.test(part))continue
    const q=get(n,i),pivot=pt(n,i,'a')
    if(part.startsWith('head'))for(const v of q)v.sub(pivot).applyAxisAngle(V(1,0,0),(actor?-1:1)*nod).add(pivot).add(V(0,breath,0))
    if(part.startsWith('torso'))for(const v of q)v.y+=breath*(v.y-pivot.y)/.65
    put(n,i,q.map(v=>v.add(V(0,lift,0))))
   }
   const lens=['upperL','lowerL'].map(key=>{const s=spec[key];return Math.hypot(s.a[0]-s.b[0],s.a[1]-s.b[1])*2.45/(manifest[style].body.bottom-manifest[style].body.top)})
   for(const side of ['L','R']){
    const arm=find(n,'upper'+side),fore=find(n,'lower'+side),hand=find(n,'hand'+side)
    const S=pt(n,arm,'a'),W=pt(n,hand,'a')
    if(side==='L'&&!results[n].retarget.results[actor].applied){
     const E=pt(n,arm,'b').sub(S).normalize().multiplyScalar(lens[0]).add(S)
     const target=pt(n,fore,'b').sub(pt(n,fore,'a')).normalize().multiplyScalar(lens[1]).add(E)
     segment(n,arm,S,E);segment(n,fore,E,target)
     if(side==='L')put(n,hand,get(n,hand).map(x=>x.sub(W).add(target)));else segment(n,hand,target,target.clone().addScaledVector(V(0,-1,.13*z).normalize(),manifest[style].handAxisLength*2.45/(manifest[style].body.bottom-manifest[style].body.top)))
    }
    if(side==='R'){
     const z=actor?-1:1
     const span=lens[0]+lens[1],back=style==="cartoon"?.188:.143;const target=S.clone().add(V(.058,-Math.sqrt((.975*span)**2-back**2-.058**2),-back*z))
     const E=solveInPlane(S,target,...lens,V(0,0,-z))
     if(!E)throw Error('free arm unreachable')
     segment(n,arm,S,E);segment(n,fore,E,target)
     if(side==='L')put(n,hand,get(n,hand).map(x=>x.sub(W).add(target)));else segment(n,hand,target,target.clone().addScaledVector(V(0,-1,.13*z).normalize(),manifest[style].handAxisLength*2.45/(manifest[style].body.bottom-manifest[style].body.top)))
    }
    if(side==='L'&&results[n].skin.track.active){
     const target=V(...results[n].retarget.results[actor].marker).add(V(0,lift,0))
     const grip=pt(n,hand,'a').lerp(pt(n,hand,'b'),.48)
     stats.marker=Math.max(stats.marker,grip.distanceTo(target))
    }
    const end=pt(n,arm,'b'),b=pt(n,fore,'a'),w=pt(n,fore,'b')
    stats.armError=Math.max(stats.armError,Math.abs(end.distanceTo(S)-lens[0]),Math.abs(w.distanceTo(b)-lens[1]))
    stats.armSeam=Math.max(stats.armSeam,end.distanceTo(b),w.distanceTo(pt(n,hand,'a')))
   }
   for(const {H,K,A,side,toe,shoe} of legs){
    const thigh=find(n,'thigh'+side),shin=find(n,'shin'+side)
    stats.before=Math.max(stats.before,pt(n,shin,'b').distanceTo(pt(n,toe,'a')))
    segment(n,thigh,H,K);segment(n,shin,K,A);put(n,toe,shoe)
    const [h,k,k2,a,f]=[pt(n,thigh,'a'),pt(n,thigh,'b'),pt(n,shin,'a'),pt(n,shin,'b'),pt(n,toe,'a')]
    stats.seam=Math.max(stats.seam,k.distanceTo(k2),a.distanceTo(f))
    stats.drift=Math.max(stats.drift,A.distanceTo(f))
    stats.length=Math.max(stats.length,Math.abs(h.distanceTo(k)-L[0]),Math.abs(a.distanceTo(k2)-L[1]))
    const sole=alpha[style][name(toe)].edge.map(([u,v])=>uv(get(n,toe),u,v).y)
    stats.sole=Math.max(stats.sole,Math.abs(Math.min(...sole)));stats.checks++
   }
   const cam=new T.PerspectiveCamera(m.fov,9/16,.02,80),fr=m.frames[n].camera
   cam.position.fromArray(fr.position);cam.lookAt(V(...fr.target));cam.updateMatrixWorld()
   if(ids(n,actor).some(i=>get(n,i).some(v=>{v.project(cam);return Math.max(Math.abs(v.x),Math.abs(v.y),Math.abs(v.z))>1})))stats.framing++
  }
 }
 stats.pass=stats.armSeam<1e-6&&stats.armError<1e-6&&stats.marker<1e-6&&stats.seam<1e-6&&stats.length<1e-6&&stats.drift<1e-6&&stats.sole<=.003&&!stats.framing&&data.every(Number.isFinite)
 console.log(style,stats);report[style]=stats
 if(!stats.pass)process.exitCode=2
 else fs.writeFileSync(style+'.bin',Buffer.from(data.buffer),{flag:'wx'})
}
fs.writeFileSync('stance.json',JSON.stringify(report,null,2),{flag:'wx'})