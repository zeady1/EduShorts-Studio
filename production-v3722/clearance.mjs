import fs from 'node:fs'
import * as T from '../.vite-v319/deps/three.js'
import {native} from '../production-v3710/native.mjs'
const V=()=>new T.Vector3(),ray=new T.Ray(),hit=V(),near=V(),dir=V(),A=V(),B=V(),C=V(),cross=V()
function hand(actor){
 const edges=new Map(),points=new Map(),faces=[]
 for(const p of actor.bodyParts.filter(p=>/^HandR_[12]$/.test(p.m.name))){
  const ids=p.points.map(v=>{const key=v.toArray().join(',');points.set(key,v);return key})
  for(let i=0;i<p.idx.length;i+=3){
   const pts=[0,1,2].map(j=>p.points[p.idx[i+j]])
   for(let j=0;j<3;j++){
    const a=ids[p.idx[i+j]],b=ids[p.idx[i+(j+1)%3]],key=[a,b].sort().join('|')
    const e=edges.get(key)??[0,0];e[0]++;e[1]+=a<b?1:-1;edges.set(key,e)
   }
   const tri=new T.Triangle(...pts)
   if(tri.getArea()<=1e-14)throw Error('degenerate face')
   faces.push({tri,pts,box:new T.Box3().setFromPoints(pts)})
  }
 }
 if(!faces.length||[...edges.values()].some(([n,w])=>n!==2||w!==0))throw Error('open or inconsistent hand mesh')
 return {faces,points:[...points.values()]}
}
function inside(p,faces){
 let sum=0
 for(const {pts:[a,b,c]} of faces){
  A.subVectors(a,p);B.subVectors(b,p);C.subVectors(c,p)
  const l=A.length(),m=B.length(),n=C.length()
  sum+=2*Math.atan2(A.dot(cross.crossVectors(B,C)),l*m*n+A.dot(B)*n+B.dot(C)*l+C.dot(A)*m)
 }
 if(Math.abs(sum)>1e-4)return true
 return false
}
function clearance(a,b){
 if(a.points.some(p=>inside(p,b.faces))||b.points.some(p=>inside(p,a.faces)))throw Error('inside or ambiguous winding')
 let best=Infinity
 const box=new T.Box3()
 for(const f of a.faces)for(const g of b.faces){
  if(!box.copy(f.box).expandByScalar(Math.sqrt(best)).intersectsBox(g.box))continue
  for(const [x,y] of [[f,g],[g,f]])for(let i=0;i<3;i++){
   const p=x.pts[i],q=x.pts[(i+1)%3],len=dir.subVectors(q,p).length()
   ray.set(p,dir.normalize())
   if(ray.intersectTriangle(...y.pts,false,hit)&&hit.distanceTo(p)<=len)throw Error('triangle crossing')
   best=Math.min(best,p.distanceToSquared(y.tri.closestPointToPoint(p,near)))
   for(let j=0;j<3;j++){
    const d=ray.distanceSqToSegment(y.pts[j],y.pts[(j+1)%3],near)
    if(near.distanceTo(p)<=len)best=Math.min(best,d)
   }
  }
 }
 if(!(best>1e-16&&Number.isFinite(best)))throw Error('touching or unresolved')
 return Math.sqrt(best)
}
import * as R from '../.vite-v319/deps/@dimforge_rapier3d-compat.js'
await R.init()
const pos=V(),rot=new T.Quaternion()
function query(a,b){
 let min=Infinity
 for(const f of a.faces){
 const box=f.box.clone().expandByScalar(.003)
 for(const g of b.faces)if(box.intersectsBox(g.box)){
 const c=new R.Triangle(...f.pts).contactShape(pos,rot,new R.Triangle(...g.pts),pos,rot,.003)
 if(c)min=Math.min(min,c.distance)
 }}
 return min
}
const rows=[]
for(let n=84;n<=156;n++){
 native.at(n/24)
 const pair=native.actorsRaw.map(hand)
 const distance=clearance(...pair),rapier=query(...pair)
 if(n===84)console.log(distance,rapier)
 if(!Number.isFinite(rapier)||rapier<=0||Math.abs(distance-rapier)>.00005)throw Error('Rapier discrepancy at '+n+' '+distance+' '+rapier)
 rows.push({frame:n,distance,rapier})
}
fs.writeFileSync(new URL('./clearance.json',import.meta.url),JSON.stringify(rows,null,2),{flag:'wx'})
console.log('Contact samples',rows.length)