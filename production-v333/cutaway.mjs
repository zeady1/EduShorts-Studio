// Standalone reusable visual cutaway. No simulation or scientific claim implied.
import * as T from '../.vite-v319/deps/three.js';
export function createPipeCutaway(scene,{length=3.8,radius=.56,thickness=.09}={}){
 if(![length,radius,thickness].every(Number.isFinite)||length<=0||radius<=0||thickness<=0||thickness>=radius)throw Error('Invalid cutaway dimensions');
 const root=new T.Group();root.name='pipe-cutaway';scene.add(root);
 const mats=[],geos=[];const mat=(color)=>{const m=new T.MeshStandardMaterial({color,side:T.DoubleSide,roughness:.55});mats.push(m);return m;};
 const outer=mat(0x7898a9),inner=mat(0xd4e2e5),flow=mat(0x1f88be),end=mat(0xf3bc71);
 function add(name,g,m){const o=new T.Mesh(g,m);o.name=name;geos.push(g);root.add(o);return o;}
 // Custom half-pipe shell: back half (negative z), open front. Axis X.
 const v=[],idx=[];const segments=40;for(let i=0;i<=segments;i++){const a=Math.PI*i/segments;for(const x of [-length/2,length/2])for(const r of [radius,radius-thickness])v.push(x,r*Math.cos(a),-r*Math.sin(a));}
 for(let i=0;i<segments;i++){const j=i*4,k=j+4;idx.push(j,k,j+2,k,k+2,j+2,j+1,j+3,k+1,k+1,j+3,k+3,j,j+1,k,j+1,k+1,k,j+2,k+2,j+3,j+3,k+2,k+3);}
 for(const j of [0,segments*4])idx.push(j,j+2,j+1,j+1,j+2,j+3);
 const shell=new T.BufferGeometry();shell.setAttribute('position',new T.Float32BufferAttribute(v,3));shell.setIndex(idx);shell.computeVertexNormals();add('shell',shell,outer);
 for(const y of [radius-thickness/2,-radius+thickness/2]){const o=add('cut-edge-'+y,new T.BoxGeometry(length,thickness,.035),end);o.position.y=y;}
 for(const x of [-length/2,length/2]){const o=add('ring-'+x,new T.TorusGeometry(radius-thickness/2,thickness/2,8,48,Math.PI),inner);o.rotation.set(0,Math.PI/2,Math.PI/2);o.position.x=x;}
 const water=add('flow-core',new T.CylinderGeometry(radius-thickness-.06,radius-thickness-.06,length-.08,24,1,false,0,Math.PI),flow);water.rotation.z=Math.PI/2;water.rotation.x=Math.PI;water.scale.z=.55;water.position.y=-.06;
 const markers=Array.from({length:6},(_,i)=>{const o=add('flow-marker-'+i,new T.SphereGeometry(.065,12,8),inner);o.position.set(0,.04,.09);return o;});
 function sample(t){if(!Number.isFinite(t)||t<0)throw Error('Invalid time');markers.forEach((o,i)=>o.position.x=-length/2+.16+((t*.72+i*(length-.32)/markers.length)%(length-.32)));root.updateMatrixWorld(true);}
 sample(0);return {root,sample,dispose(){root.removeFromParent();geos.forEach(g=>g.dispose());mats.forEach(m=>m.dispose());}};
}
