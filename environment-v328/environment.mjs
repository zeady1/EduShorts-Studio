// Environment module. Geometry is independent from actor motion and the fall solver.
const box=(id,role,center,size,color)=>({id,role,center,size,color});
const floor=()=>box('floor','floor',[0,-.1,0],[16,.2,16],0x8f9b9b);
export const PRESETS=Object.freeze(['studio','room']);
export function environmentLayout(preset='room'){
 if(!PRESETS.includes(preset))throw new RangeError('Unknown environment preset: '+preset);
 const objects=[floor()];
 if(preset==='studio')objects[0].color=0x37495a;
 else objects.push(
  box('back-wall','wall',[0,1.8,-5.8],[13.2,3.6,.2],0xd4d9d7),
  box('left-wall','wall',[-6.5,1.8,-1.5],[.2,3.6,8.4],0xc5d2d3),
  box('right-wall','wall',[6.5,1.8,-1.5],[.2,3.6,8.4],0xc5d2d3),
  box('back-trim','trim',[0,.09,-5.665],[12.8,.18,.07],0x54646a),
  box('bench-seat','prop',[-3.8,.61,-4.65],[2.3,.14,.65],0x927350),
  box('bench-leg-l','prop',[-4.65,.27,-4.65],[.18,.54,.48],0x535d62),
  box('bench-leg-r','prop',[-2.95,.27,-4.65],[.18,.54,.48],0x535d62),
  box('cabinet','prop',[4.3,.8,-4.65],[1.5,1.6,.8],0x46616a),
  box('cabinet-top','prop',[4.3,1.64,-4.65],[1.6,.08,.86],0x62777e)
 );
 return {preset,background:preset==='room'?0xd4dbdd:0x1b2638,objects};
}
export function boundsFor(o){return {min:o.center.map((v,i)=>v-o.size[i]/2),max:o.center.map((v,i)=>v+o.size[i]/2)};}
export function validateLayout(layout){
 if(!layout||!PRESETS.includes(layout.preset)||!Array.isArray(layout.objects))throw Error('Invalid layout');
 const ids=new Set();let floors=0;
 for(const o of layout.objects){
  if(!o.id||ids.has(o.id))throw Error('Duplicate or missing object id');ids.add(o.id);
  if(!['floor','wall','trim','prop'].includes(o.role))throw Error('Unknown role');
  if(!Array.isArray(o.center)||o.center.length!==3||!o.center.every(Number.isFinite)||!Array.isArray(o.size)||o.size.length!==3||!o.size.every(x=>Number.isFinite(x)&&x>0))throw Error('Invalid geometry: '+o.id);
  if(!Number.isInteger(o.color)||o.color<0||o.color>0xffffff)throw Error('Invalid color');
  if(o.role==='floor'){floors++;if(Math.abs(boundsFor(o).max[1])>1e-8)throw Error('Floor must be at y=0');}
 }
 if(floors!==1)throw Error('Exactly one floor required');return true;
}
// A non-Group root preserves V3.27's legacy actor lookup via isGroup.
export function buildEnvironment(T,scene,layout=environmentLayout()){
 validateLayout(layout);if(scene.getObjectByName('edushort-environment'))throw Error('Environment already attached');
 const root=new T.Object3D();root.name='edushort-environment';
 for(const o of layout.objects){const mesh=new T.Mesh(new T.BoxGeometry(...o.size),new T.MeshStandardMaterial({color:o.color,roughness:.88}));mesh.name=o.id;mesh.position.fromArray(o.center);mesh.receiveShadow=true;mesh.castShadow=o.role!=='floor';mesh.userData.environmentRole=o.role;root.add(mesh);}
 scene.add(root);scene.background=new T.Color(layout.background);root.updateMatrixWorld(true);
 return {root,layout,staticCollisionDescriptors:layout.objects.map(o=>({id:o.id,center:[...o.center],halfExtents:o.size.map(v=>v/2)})),dispose(){root.removeFromParent();root.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose();}});}};
}
// Conservative AABB clearance, not a continuous mesh collision or physics test.
export function auditActorBounds(layout,frames,margin=.15){
 validateLayout(layout);if(!Number.isFinite(margin)||margin<0||!Array.isArray(frames)||!frames.length)throw Error('Invalid audit input');
 const floor=boundsFor(layout.objects.find(o=>o.role==='floor'));const obstacles=layout.objects.filter(o=>o.role!=='floor').map(o=>({id:o.id,...boundsFor(o)}));
 const failures=[];let minClearance=Infinity,minFloorEdge=Infinity,maxFloorDepth=0;
 for(const [i,a] of frames.entries()){
  if(!a.min||!a.max||a.min.length!==3||a.max.length!==3||!a.min.every((x,k)=>Number.isFinite(x)&&Number.isFinite(a.max[k])&&x<=a.max[k]))throw Error('Invalid frame bounds');
  const edge=Math.min(a.min[0]-floor.min[0],floor.max[0]-a.max[0],a.min[2]-floor.min[2],floor.max[2]-a.max[2]);minFloorEdge=Math.min(minFloorEdge,edge);maxFloorDepth=Math.max(maxFloorDepth,-a.min[1]);
  if(edge<margin||a.min[1]<-.002)failures.push({frame:i,reason:'floor-bounds'});
  for(const o of obstacles){const d=Math.hypot(...a.min.map((v,k)=>Math.max(0,v-o.max[k],o.min[k]-a.max[k])));minClearance=Math.min(minClearance,d);if(d<margin||d===0)failures.push({frame:i,obstacle:o.id,d});}
 }
 return {pass:failures.length===0,frames:frames.length,margin,minClearance:Number.isFinite(minClearance)?minClearance:null,minFloorEdge,maxFloorDepth,failures};
}
