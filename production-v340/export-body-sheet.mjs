import fs from 'node:fs';import * as T from '../.vite-v319/deps/three.js';
import {GLTFLoader} from '../.vite-v319/deps/three_addons_loaders_GLTFLoader__js.js';
import {clone} from '../.vite-v319/deps/three_addons_utils_SkeletonUtils__js.js';
import {bindCharacterV340} from './character.mjs';
const V=()=>new T.Vector3();const bytes=fs.readFileSync(new URL('../assets/RobotExpressive.glb',import.meta.url));
const gltf=await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'');const template=gltf.scene;template.updateMatrixWorld(true);const bounds=new T.Box3().setFromObject(template),height=bounds.max.y-bounds.min.y;
const scene=new T.Scene(),camera=new T.PerspectiveCamera(38,16/9,.05,80);camera.position.set(0,4.2,17.5);camera.lookAt(0,4.0,0);camera.updateMatrixWorld(true);
const xs=[-3.9,-1.3,1.3,3.9],ys=[5.6,2.8,0],angles=[0,Math.PI/2,Math.PI],views=['front','side','back'],rigs=[],tags=[];
for(let row=0;row<3;row++)for(let profile=0;profile<4;profile++){
 const group=new T.Group(),model=clone(template),scale=2.05/height;scene.add(group);group.position.set(xs[profile],ys[row],0);group.rotation.y=angles[row];group.add(model);model.scale.setScalar(scale);model.position.set(-bounds.getCenter(V()).x*scale,-bounds.min.y*scale,-bounds.getCenter(V()).z*scale);model.updateMatrixWorld(true);
 const mixer=new T.AnimationMixer(model);mixer.clipAction(gltf.animations.find(c=>c.name==='Idle')).play();mixer.setTime(.35);group.updateMatrixWorld(true);const rig=bindCharacterV340(group,profile);scene.add(rig.root);rig.update(camera,'neutral');rigs.push(rig);tags.push(`profile${profile}-${views[row]}`);
}
scene.updateMatrixWorld(true);
const parts=[],values=[];let partIndex=0;
for(let actor=0;actor<rigs.length;actor++)for(const m of rigs[actor].root.children){const g=m.geometry,count=g.attributes.position.count,color=m.material.color.toArray(),idx=Array.from(g.index?.array??Array.from({length:count},(_,k)=>k));parts.push({name:m.name,count,color,idx,flat:true,tag:tags[actor],actor,partIndex,visible:m.visible});for(let j=0;j<count;j++){const p=V().fromBufferAttribute(g.attributes.position,j).applyMatrix4(m.matrixWorld);values.push(p.x,p.y,p.z);}partIndex++;}
const out=process.argv[2]||'production-v340/body-sheet';fs.mkdirSync(out,{recursive:true});fs.writeFileSync(out+'/vertices.bin',Buffer.from(new Float32Array(values).buffer));
const meta={count:values.length/3,parts,envMeshes:[],background:0xf2f0eb,fps:30,fov:38,frames:[{camera:{position:camera.position.toArray(),target:[0,4.0,0]},visible:tags,visibleParts:parts.filter(p=>p.visible).map(p=>p.partIndex),caption:null}]};fs.writeFileSync(out+'/meta.json',JSON.stringify(meta));
for(const r of rigs)r.dispose();console.log(JSON.stringify({pass:true,profiles:4,views,actors:rigs.length,parts:parts.length,vertices:values.length/3,output:out}));
