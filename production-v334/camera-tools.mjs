import * as T from '../.vite-v319/deps/three.js';
const V=()=>new T.Vector3();
export function fitPerspectiveCamera(camera,bounds,{margin=1.22,focusHeight=.52}={}){
 if(!camera?.isPerspectiveCamera||!bounds?.isBox3||!Number.isFinite(margin)||margin<1||!Number.isFinite(focusHeight)||focusHeight<0||focusHeight>1)throw Error('Invalid camera fit');
 const size=bounds.getSize(V()),center=bounds.getCenter(V()),sphere=bounds.getBoundingSphere(new T.Sphere()),vFov=T.MathUtils.degToRad(camera.fov),hFov=2*Math.atan(Math.tan(vFov/2)*camera.aspect),dist=Math.max(sphere.radius/Math.sin(vFov/2),sphere.radius/Math.sin(hFov/2))*margin;
 const direction=camera.position.clone().sub(center);if(direction.lengthSq()<1e-8)direction.set(0,.2,1);direction.normalize();camera.position.copy(center).addScaledVector(direction,dist);camera.lookAt(center.x,center.y-size.y*(.5-focusHeight),center.z);camera.updateProjectionMatrix();camera.updateMatrixWorld(true);return {distance:dist,target:center.toArray(),bounds:{min:bounds.min.toArray(),max:bounds.max.toArray()}};
}
export function cameraImpactShake(camera,time,{start=0,duration=.42,amplitude=.035,frequency=24}={}){
 if(!camera?.isCamera||![time,start,duration,amplitude,frequency].every(Number.isFinite)||duration<=0||amplitude<0||frequency<=0)throw Error('Invalid camera shake');
 const u=(time-start)/duration;if(u<0||u>1)return [0,0,0];const envelope=(1-u)*(1-u),x=Math.sin(u*frequency*Math.PI*2)*amplitude*envelope,y=Math.cos(u*frequency*Math.PI*1.6)*amplitude*.38*envelope;camera.position.x+=x;camera.position.y+=y;camera.updateMatrixWorld(true);return [x,y,0];
}
export function cameraSafeArea(projectedPoints,{margin=.06}={}){
 if(!Array.isArray(projectedPoints)||!projectedPoints.length||!Number.isFinite(margin)||margin<0||margin>=.5)throw Error('Invalid safe-area points');
 const xs=projectedPoints.map(p=>p.x),ys=projectedPoints.map(p=>p.y),bounds={minX:Math.min(...xs),maxX:Math.max(...xs),minY:Math.min(...ys),maxY:Math.max(...ys)};
 return {...bounds,pass:bounds.minX>=-1+margin&&bounds.maxX<=1-margin&&bounds.minY>=-1+margin&&bounds.maxY<=1-margin};
}
