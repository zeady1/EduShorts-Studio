import * as T from '../.vite-v319/deps/three.js'
let ref
export function measure(native,s,t,frame){
 const [a,b]=native.actorsRaw.map(x=>x.a)
 const o=[a.orientation(),b.orientation()]
 const phase=s.contact?(t===3.5?'establish':'hold'):t<1||t>=9?'rest':t<3.5?'approach':'release'
 const result={phase,o,intersections:s.intersections,own:s.selfHits,digitCross:s.digitCross,footDrift:s.footDrift,floorDepth:s.floorDepth,endpointError:s.endpointError,details:s.details}
 if(!s.contact){ref=null;return {...result,track:{frame,active:false}}}
 const palms=[a,b].map(x=>x.geometry().filter(f=>f.label===4))
 const tri=new T.Triangle(),v=new T.Vector3()
 if(!ref){
  let best=Infinity
  for(const [i,f] of palms[0].entries())for(const [j,g] of palms[1].entries()){
   tri.set(...g.pts)
   for(const [k,p] of f.pts.entries()){
    tri.closestPointToPoint(p,v)
    if(p.distanceTo(v)<best&&tri.getArea()>1e-12){best=p.distanceTo(v);ref={i,j,k,w:tri.getBarycoord(v,new T.Vector3()).toArray()}}
   }
  }
 }
 const {i,j,k,w}=ref,point=palms[0][i].pts[k],face=palms[1][j].pts
 const anchor=face.reduce((p,x,l)=>p.addScaledVector(x,w[l]),new T.Vector3())
 const expected=new T.Vector3(...o[1].palm).negate().normalize()
 const delta=point.clone().sub(anchor)
 const tangent=delta.clone().addScaledVector(expected,-delta.dot(expected))
 if(!ref.start)ref.start=tangent.clone()
 return {...result,slipWorldM:tangent.distanceTo(ref.start),anchorGapM:delta.length(),track:{frame,active:true,contact_id:'right-pair',point:point.toArray(),anchor:anchor.toArray(),normal:o[0].palm,expected_normal:expected.toArray()}}
}