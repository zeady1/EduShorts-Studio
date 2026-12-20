import {environmentLayout as legacyLayout, validateLayout as legacyValidate, auditActorBounds as legacyAudit, buildEnvironment as legacyBuild, boundsFor} from '../environment-v328/environment.mjs';
export const PRESETS=Object.freeze(['studio','room','living-room','bedroom','kitchen','office','school','hospital','street','park','supermarket','gym','desert','factory','lab']);
const B=(id,role,center,size,color)=>({id,role,center,size,color});
const box=(id,x,y,z,w,h,d,c)=>B(id,'prop',[x,y,z],[w,h,d],c);
const wood=0xa87d53, dark=0x344b58, white=0xe5e9e8, steel=0x72838a, teal=0x438b8c;
// Reusable multipart props in meters; center X/Z and ground Y. Each part has its own collider.
const CATALOG={
 table:[[0,.78,0,2,.13,.85,wood],...[-.86,.86].flatMap(x=>[-.32,.32].map(z=>[x,.36,z,.12,.72,.12,dark]))],
 chair:[[0,.47,0,.65,.12,.65,wood],[0,.84,-.27,.65,.67,.12,dark],...[-.24,.24].flatMap(x=>[-.24,.24].map(z=>[x,.21,z,.09,.42,.09,dark]))],
 sofa:[[0,.24,0,2.8,.44,1.05,dark],[0,.55,.05,2.5,.24,.85,teal],[0,.96,-.43,2.8,.77,.22,teal],[-1.3,.7,0,.22,.5,1.05,teal],[1.3,.7,0,.22,.5,1.05,teal]],
 bed:[[0,.24,0,1.8,.48,2.3,wood],[0,.58,0,1.72,.24,2.22,white],[0,.86,-1.12,1.85,1.1,.15,wood],[0,.77,-.72,1.35,.16,.46,0xabcbd6],[0,.73,.40,1.7,.08,1.35,teal]],
 cabinet:[[0,.74,0,1.5,1.48,.65,wood],[0,1.5,0,1.58,.08,.7,white],[-.13,.8,.35,.04,.36,.04,dark],[.13,.8,.35,.04,.36,.04,dark]],
 shelf:[[0,.1,0,1.8,.2,.7,dark],[-.84,1.15,0,.12,2.3,.7,steel],[.84,1.15,0,.12,2.3,.7,steel],...[.55,1.1,1.65,2.2].map(y=>[0,y,0,1.75,.09,.7,white])],
 counter:[[0,.5,0,2.8,1,.8,teal],[0,1.04,0,2.9,.08,.9,white],...[ -.9,0,.9].map(x=>[x,.76,.43,.32,.045,.04,steel])],
 fridge:[[0,1.05,0,.95,2.1,.85,white],[0,1.4,.45,.83,.045,.04,dark],[.32,.78,.47,.06,.44,.05,steel]],
 monitor:[[0,.85,0,.46,.1,.3,steel],[0,1.04,0,.08,.36,.08,steel],[0,1.36,-.05,.74,.48,.10,dark],[0,1.36,.01,.66,.4,.025,0x79b8d6]],
 board:[[0,1.8,0,2.7,1.25,.12,dark],[0,1.8,.07,2.55,1.1,.025,0x316f61]],
 hospitalBed:[[0,.45,0,1.12,.35,2.25,steel],[0,.72,0,1.1,.22,2.17,white],[0,.88,-.8,.82,.14,.44,0xc5e3ec],[0,.88,.3,1.08,.09,1.4,0x86b9ce],[-.6,.88,0,.07,.23,1.2,steel],[.6,.88,0,.07,.23,1.2,steel]],
 bench:[[0,.51,0,2.1,.14,.6,wood],[-.8,.24,0,.18,.48,.48,dark],[.8,.24,0,.18,.48,.48,dark],[0,.95,-.25,2.1,.53,.12,wood]],
 tree:[[0,1,0,.32,2,.32,0x735539],[0,2.6,0,1.75,1.65,1.65,0x507c49],[0,3.37,0,1.12,.82,1.12,0x71985b]],
 lamp:[[0,1.5,0,.13,3,.13,steel],[0,3.04,0,.58,.18,.42,white]],
 building:[[0,1.65,0,2.9,3.3,1.9,0xb7a69b],...[-.8,.8].flatMap(x=>[1.1,2.3].map(y=>[x,y,1,.65,.65,.09,0x476e87]))],
 treadmill:[[0,.15,0,1.05,.3,2.05,dark],[0,.32,.08,.86,.06,1.62,steel],[-.43,.9,-.73,.1,1.3,.1,steel],[.43,.9,-.73,.1,1.3,.1,steel],[0,1.52,-.73,.93,.26,.29,dark]],
 rack:[[0,.18,0,1.8,.36,.72,steel],[0,.66,0,1.7,.13,.6,dark],...[-.6,0,.6].map(x=>[x,.83,0,.42,.23,.35,0x303a41])],
 crate:[[0,.5,0,1,1,1,wood],[0,.95,.51,1,.1,.045,dark],[0,.05,.51,1,.1,.045,dark]],
 machine:[[0,.85,0,2,1.7,1.25,steel],[0,1.28,.67,1.2,.52,.1,dark],[0,1.28,.73,.85,.35,.04,0x72b5a8],[.72,1.87,0,.35,.34,.35,0xbda451]],
 cactus:[[0,.9,0,.34,1.8,.35,0x48835a],[-.32,1.0,0,.38,.19,.22,0x48835a],[-.48,1.28,0,.2,.65,.22,0x48835a],[.31,1.32,0,.38,.19,.22,0x48835a],[.47,1.56,0,.2,.58,.22,0x48835a]],
 rock:[[0,.28,0,.95,.56,.72,0xa68c70],[.35,.2,.12,.52,.4,.55,0x927b63]],
 labBench:[[0,.53,0,2.6,1.06,.8,steel],[0,1.1,0,2.7,.08,.9,white],[-.75,1.35,-.1,.28,.43,.27,0x78b8c6],[.55,1.28,0,.22,.29,.22,0x71a881],[.9,1.32,-.1,.18,.37,.18,0xc1ab5a]]
};
export const PROP_TYPES=Object.freeze(Object.keys(CATALOG));
export function makeProp(type,id,x,z,{scale=1,y=0,turn=0}={}){
 if(!CATALOG[type]||!id||![x,z,y,scale].every(Number.isFinite)||scale<=0||![0,1,2,3].includes(turn))throw Error('Invalid prop');
 return CATALOG[type].map(([a,b,c,w,h,d,color],i)=>{const xx=[a,-c,-a,c][turn],zz=[c,a,-c,-a][turn];return box(`${id}-${i}`,x+xx*scale,y+b*scale,z+zz*scale,(turn%2?d:w)*scale,h*scale,(turn%2?w:d)*scale,color);});
}
const indoor=new Set(['living-room','bedroom','kitchen','office','school','hospital','supermarket','gym','factory','lab']);
const configs={
 'living-room': [0xb6a694,0xe8ddcb,[['sofa','sofa',-3.9,-4.6],['table','coffee',3.7,-4.6,{scale:.8}],['cabinet','tv',4.9,-2.9,{turn:1}]]],
 bedroom:[0xbca18b,0xe2d9d4,[['bed','bed',-4.8,-4.2,{turn:1}],['cabinet','wardrobe',4.4,-4.8],['chair','chair',5.1,-2.7]]],
 kitchen:[0xadb7b6,0xe7e9db,[['counter','counter',-3.8,-4.8],['fridge','fridge',.3,-4.9],['counter','island',4.8,-3.6,{turn:1}]]],
 office:[0x929da4,0xd2dfe3,[['table','desk',-3.9,-4.5],['monitor','computer',-3.9,-4.65],['chair','chair',-3.9,-3.6],['shelf','files',4.6,-4.8]]],
 school:[0xb9a88d,0xf2e8d0,[['board','board',0,-5.5],['table','desk1',-4.7,-4.4,{scale:.75}],['chair','seat1',-4.7,-3.5,{scale:.75}],['table','desk2',4.7,-4.4,{scale:.75}],['chair','seat2',4.7,-3.5,{scale:.75}]]],
 hospital:[0xb9d5d6,0xe7f1ee,[['hospitalBed','bed',-4.7,-4.2,{turn:1}],['monitor','monitor',-4.5,-2.9],['cabinet','supplies',4.6,-4.8]]],
 street:[0x666f75,0xb4d6e9,[['building','b1',-4.6,-5.2],['building','b2',0,-5.2],['building','b3',4.6,-5.2],['lamp','lamp1',-5,-2.7],['lamp','lamp2',5,-2.7]]],
 park:[0x87a36d,0xbad6e7,[['tree','tree1',-4.8,-4.5],['tree','tree2',0,-5.4],['tree','tree3',4.9,-4.6],['bench','bench',-4.8,-2.5,{turn:1}],['bench','bench2',4.8,-2.5,{turn:1}]]],
 supermarket:[0xc5c6ba,0xf1eee1,[['shelf','shelf1',-4.3,-4.7],['shelf','shelf2',0,-4.7],['shelf','shelf3',4.3,-4.7],['counter','checkout',5,-2.6,{turn:1}]]],
 gym:[0x747d82,0xd4dadf,[['treadmill','t1',-4.8,-4.2,{turn:1}],['treadmill','t2',-1.6,-4.2,{turn:1}],['rack','weights',4.4,-4.6]]],
 desert:[0xd7b784,0xf3d5a9,[['cactus','c1',-4.5,-4.1],['cactus','c2',4.6,-4.5,{scale:1.25}],['rock','r1',0,-4.8,{scale:1.8}],['rock','r2',-5,-2.7]]],
 factory:[0x7c8689,0xc5cdcf,[['machine','m1',-4.6,-4.4],['machine','m2',0,-4.7],['crate','crate',4.6,-4.5],['crate','crate2',4.6,-4.5,{y:1}]]],
 lab:[0xbfcad0,0xe6edf1,[['labBench','bench1',-4.4,-4.6],['labBench','bench2',4.4,-4.6],['cabinet','storage',0,-4.8]]]
};
export function environmentLayout(preset='room',additions=[]){
 if(!PRESETS.includes(preset))throw RangeError('Unknown preset: '+preset);
 let layout;
 if(preset==='studio'||preset==='room')layout=legacyLayout(preset);
 else {const [floor,bg,props]=configs[preset];layout=legacyLayout(indoor.has(preset)?'room':'studio');layout.preset=preset;layout.background=bg;layout.objects=layout.objects.filter(o=>o.role!=='prop'&&o.role!=='trim');layout.objects[0].color=floor;for(const o of layout.objects.filter(o=>o.role==='wall'))o.color=bg;for(const p of props)layout.objects.push(...makeProp(...p));}
 for(const p of additions)layout.objects.push(...makeProp(p.type,p.id,p.x,p.z,p.options));validateLayout(layout);return layout;
}
export function validateLayout(layout){if(!layout||!PRESETS.includes(layout.preset))throw Error('Invalid preset');if(!Number.isInteger(layout.background)||layout.background<0||layout.background>0xffffff)throw Error('Invalid background');return legacyValidate({...layout,preset:'room'});}
export function auditActorBounds(layout,frames,margin=.15){validateLayout(layout);return legacyAudit({...layout,preset:'room'},frames,margin);}
export function buildEnvironment(T,scene,layout){validateLayout(layout);const result=legacyBuild(T,scene,{...layout,preset:'room'});return {...result,layout,dispose(){for(const o of [...result.root.children].filter(o=>o.name.endsWith('-glb'))){o.traverse(n=>{if(n.isMesh){n.geometry.dispose();for(const m of Array.isArray(n.material)?n.material:[n.material])m.dispose();}});o.removeFromParent();}result.dispose();}};}
// Replace a reserved proxy with a locally supplied static GLB. Uniform scale preserves proportions;
// the conservative proxy remains the collider. Reject skinned/animated/empty content.
export async function importPropGLB(T,loader,environment,id,url){
 const mesh=environment.root.getObjectByName(id);if(environment.root.getObjectByName(id+'-glb'))throw Error('Prop already imported');if(!mesh?.isMesh||mesh.userData.environmentRole!=='prop')throw Error('Unknown prop proxy');
 if(typeof url!=='string'||!url.endsWith('.glb')||url.includes('..')||!url.startsWith('/assets/'))throw Error('Use a local /assets/*.glb URL');
 const gltf=await loader.loadAsync(url);if(!gltf.scene||gltf.animations?.length)throw Error('Static GLB only');
 let count=0,skinned=false;gltf.scene.traverse(o=>{if(o.isMesh)count++;if(o.isSkinnedMesh)skinned=true;});if(!count||skinned)throw Error('Invalid static GLB');
 const target=new T.Box3().setFromObject(mesh);const source=new T.Box3().setFromObject(gltf.scene);const size=source.getSize(new T.Vector3()),ext=target.getSize(new T.Vector3());if(![size.x,size.y,size.z].every(v=>Number.isFinite(v)&&v>1e-6))throw Error('Degenerate GLB');
 const factor=Math.min(ext.x/size.x,ext.y/size.y,ext.z/size.z);const holder=new T.Object3D();holder.name=id+'-glb';holder.add(gltf.scene);holder.scale.setScalar(factor);const center=source.getCenter(new T.Vector3()).multiplyScalar(factor);const dest=target.getCenter(new T.Vector3());holder.position.copy(dest.sub(center));holder.position.y=target.min.y-source.min.y*factor;environment.root.add(holder);holder.updateMatrixWorld(true);const bounds=new T.Box3().setFromObject(holder);if(!target.clone().expandByScalar(1e-5).containsBox(bounds)){holder.removeFromParent();throw Error('Asset exceeds proxy');}mesh.visible=false;return holder;
}
export {boundsFor};
