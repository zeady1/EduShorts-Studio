// Identify actual support triangles in the standing reference pose using measured
// hip/knee geometry. Does not depend on an exact mesh or bone name.
const sub=(a,b)=>a.map((v,i)=>v-b[i]);
const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);
const norm=a=>Math.hypot(...a);
export function supportTriangleKind(vertices,legs,hip,{arm=false,foot=false,leg=false}={}){
 if(arm||foot||vertices.length!==3||!vertices.every(v=>v.length===3&&v.every(Number.isFinite)))return null;
 const mid=vertices[0].map((_,i)=>vertices.reduce((s,v)=>s+v[i],0)/3);
 const span=Math.abs(legs[0].a[0]-legs[1].a[0]), length=Math.min(...legs.map(l=>norm(sub(l.b,l.a))));
 if(!(length>0))return null;
 const eligible=fn=>vertices.filter(fn).length>=2||(fn(mid)&&vertices.some(fn));
 // Anatomical volume is defined in native standing world coordinates. Include
 // the lower torso/hip shell, but never arm/foot geometry or distal leg skin.
 const pelvis=v=>Math.abs(v[0]-hip[0])<=span/2+length*.65&&v[1]>=hip[1]-length*.40&&v[1]<=hip[1]+length*.75&&Math.abs(v[2]-hip[2])<=length*.95;
 for(const l of legs){const axis=sub(l.b,l.a),ll=dot(axis,axis);if(ll<1e-10)continue;
  const thigh=v=>{const d=sub(v,l.a),t=dot(d,axis)/ll;const radial=norm(d.map((x,i)=>x-t*axis[i]));return t>=-.25&&t<=.92&&radial<=Math.sqrt(ll)*(leg?.80:.60);};
  if(eligible(thigh))return 'thigh-'+l.side;
 }
 if(eligible(pelvis))return 'pelvis';
 return null;
}
