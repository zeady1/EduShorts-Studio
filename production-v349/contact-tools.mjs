// Read-only contact measurement for illustrated quads. No changes to physics state.
import * as T from '../.vite-v319/deps/three.js';
export function artworkPoint(mesh,spec,x,y){
 const [x0,y0,x1,y1]=spec.sourceRect,u=(x-x0)/(x1-x0),v=(y-y0)/(y1-y0),p=mesh.geometry.attributes.position;
 const a=new T.Vector3().fromBufferAttribute(p,0),b=new T.Vector3().fromBufferAttribute(p,1),d=new T.Vector3().fromBufferAttribute(p,3);
 return a.clone().addScaledVector(b.sub(a),u).addScaledVector(d.sub(a),v).applyMatrix4(mesh.matrixWorld);
}
export function limbAnchor(rig,spec,kind,side){
 if(!['hand','foot'].includes(kind)||!['L','R'].includes(side))throw Error('Invalid contact request');
 const suffix=side==='L'?'R':'L'; // artwork order is opposite anatomical order
 const mesh=rig.root.children.find(o=>o.visible&&o.name.startsWith(kind+suffix));
 if(!mesh)throw Error('Missing visible contact part');
 const p=spec.parts[mesh.name],world=artworkPoint(mesh,p,...p.a),bone=rig.actor.getObjectByName((kind==='hand'?'Palm2':'Foot')+side);
 const native=bone.getWorldPosition(new T.Vector3());return {mesh,world,native,error:world.distanceTo(native)};
}
// Contact-marker on the *illustration*, not the native grip surface. Used to diagnose
// rigid prop attachment drift; never moves a physical prop or claims force closure.
export function visualGripMarker(rig,spec,side){
 const {mesh}=limbAnchor(rig,spec,'hand',side),p=spec.parts[mesh.name];
 if(p.pose!=='grip'&&p.pose!=='handshake')throw Error('Grip artwork required');
 const f=.48;return artworkPoint(mesh,p,p.a[0]+f*(p.b[0]-p.a[0]),p.a[1]+f*(p.b[1]-p.a[1]));
}
