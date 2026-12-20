import fs from 'node:fs'
import * as T from '../.vite-v319/deps/three.js'
const rows=[]
for(const kind of ['standard','low'])for(const style of ['cartoon','advanced-stickman']){
 const path='D:/ChatGPT/EduShorts-v370-QA-20261216-232630/sit-'+kind+'/sit-'+kind+'-'+style+'/'
 const m=JSON.parse(fs.readFileSync(path+'meta.json'))
 const v=new Float32Array(Uint8Array.from(fs.readFileSync(path+'vertices.bin')).buffer)
 if(!m.envMeshes.length||v.length!==m.frames.length*m.count*3)throw Error('missing input')
 const boxes=m.envMeshes.filter(x=>x.vertices.length===24).map(x=>new T.Box3().setFromPoints(x.vertices.map(p=>new T.Vector3(...p))))
 if(!boxes.length)throw Error('no chair')
 const hits=[]
 for(const [n,f] of m.frames.entries()){
 const i=f.visibleParts.find(i=>m.parts[i].name.startsWith('head'))
 if(i===undefined||m.parts[i].count!==4)throw Error('head')
 const start=m.count*n+m.parts.slice(0,i).reduce((s,p)=>s+p.count,0)
 const [a,b,c,d]=Array.from({length:4},(_,j)=>new T.Vector3().fromArray(v,3*(start+j)))
 const faces=[new T.Triangle(a,b,c),new T.Triangle(a,c,d)]
 for(const [index,box] of boxes.entries())if(faces.some(t=>box.intersectsTriangle(t)))hits.push({n,index})
 }
 rows.push({style,kind,frames:m.frames.length,boxes:boxes.length,hits,pass:!hits.length})
}
console.log(rows.map(({hits,...x})=>({...x,hits:hits.length})))
fs.writeFileSync(new URL('seat.json',import.meta.url),JSON.stringify(rows,null,2),{flag:'wx'})
if(rows.some(r=>!r.pass))process.exitCode=2