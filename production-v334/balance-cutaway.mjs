// A 3D explanatory cutaway for balance: support base, projected COM and body lean.
import * as T from '../.vite-v319/deps/three.js';
export function createBalanceCutaway(scene){
 const root=new T.Group();root.name='balance-cutaway';scene.add(root);const geometries=[],materials=[];
 const mat=(color,roughness=.65)=>{const m=new T.MeshStandardMaterial({color,roughness,metalness:0});materials.push(m);return m;};
 const add=(name,geometry,color)=>{geometries.push(geometry);const m=new T.Mesh(geometry,mat(color));m.name=name;root.add(m);return m;};
 const floor=add('floor',new T.BoxGeometry(8,.12,5),0x788c91);floor.position.y=-.12;
 const support=add('support-base',new T.BufferGeometry(),0x4b91b2);const verts=new Float32Array([-.62,.01,-.34,.62,.01,-.34,0,.01,.48]);support.geometry.setAttribute('position',new T.BufferAttribute(verts,3));support.geometry.setIndex([0,1,2]);support.geometry.computeVertexNormals();support.material.side=T.DoubleSide;
 const feet=[-0.34,.34].map((x,i)=>{const o=add('foot-'+i,new T.BoxGeometry(.34,.12,.68),0x26394b);o.position.set(x,.07,.04);return o;});
 const body=new T.Group();body.name='leaning-body';root.add(body);
 const sphere=(name,r,color)=>add(name,new T.SphereGeometry(r,16,12),color);
 const segment=(name,a,b,r1,r2,color)=>{const d=new T.Vector3(...b).sub(new T.Vector3(...a)),g=new T.CylinderGeometry(r2,r1,1,12,1);const o=add(name,g,color);o.position.copy(new T.Vector3(...a).add(new T.Vector3(...b)).multiplyScalar(.5));o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.clone().normalize());o.scale.y=d.length();return o;};
 const pelvis=sphere('pelvis',.22,0x2f83a6),torso=segment('torso',[0,.95,0],[0,1.55,0],.22,.31,0x287fa5),neck=segment('neck',[0,1.52,0],[0,1.68,0],.09,.09,0xe9b895),head=sphere('head',.23,0xf0bf9b);head.position.set(0,1.88,0);
 const arms=[-1,1].map((s,i)=>segment('arm-'+i,[s*.23,1.45,0],[s*.48,1.12,.02],.09,.065,0xf0bf9b));
 const forearms=[-1,1].map((s,i)=>segment('forearm-'+i,[s*.48,1.12,.02],[s*.55,.83,.08],.065,.052,0xf0bf9b));
 const thighs=[-1,1].map((s,i)=>segment('thigh-'+i,[s*.13,.8,0],[s*.18,.45,0],.12,.09,0x34435f));
 const shins=[-1,1].map((s,i)=>segment('shin-'+i,[s*.18,.45,0],[s*.34,.14,.04],.09,.065,0x34435f));
 const mass=add('center-of-mass',new T.SphereGeometry(.095,20,16),0xf3bf55);mass.material.emissive=new T.Color(0x5c3c06);mass.material.emissiveIntensity=.22;
 const comLine=add('com-line',new T.CylinderGeometry(.018,.018,1,8),0xf3bf55);
 const arrow=add('balance-arrow',new T.CylinderGeometry(.025,.025,1,8),0xe18b43);
 const arrowHead=add('balance-arrow-head',new T.ConeGeometry(.09,.22,12),0xe18b43);
 const grid=[];for(let x=-3;x<=3;x++){const l=add('grid-x-'+x,new T.BoxGeometry(.012,.006,4.4),0x93a6a8);l.position.set(x,.0,0);grid.push(l);}for(let z=-2;z<=2;z++){const l=add('grid-z-'+z,new T.BoxGeometry(6.2,.006,.012),0x93a6a8);l.position.set(0,.001,z);grid.push(l);}
 function setSegment(o,a,b){const A=new T.Vector3(...a),B=new T.Vector3(...b),d=B.clone().sub(A);o.position.copy(A.add(B).multiplyScalar(.5));o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.clone().normalize());o.scale.y=d.length();}
 function sample(t){if(!Number.isFinite(t)||t<0||t>3)throw Error('Cutaway time outside 0-3 seconds');const u=t/3,lean=.34*Math.sin(Math.PI*u),shift=.48*Math.sin(Math.PI*u),c=Math.cos(lean),s=Math.sin(lean);
  pelvis.position.set(0,.78,0);setSegment(torso,[0,.95,0],[-lean*.34,1.55,0]);setSegment(neck,[-lean*.34,1.52,0],[-lean*.38,1.69,0]);head.position.set(-lean*.38,1.88,0);
  for(let i=0;i<2;i++){const sign=i===0?-1:1;setSegment(arms[i],[ -lean*.34+sign*.22,1.43,0],[-lean*.34+sign*(.48+shift*.15),1.13,.02]);setSegment(forearms[i],[-lean*.34+sign*(.48+shift*.15),1.13,.02],[-lean*.34+sign*(.56+shift*.2),.83,.08]);thighs[i].position.set(sign*.15,.63,0);shins[i].position.set(sign*(.23+shift*.05),.30,.02);}
  const comX=shift;mass.position.set(comX,1.22,.12);setSegment(comLine,[comX,.02,.12],[comX,1.16,.12]);setSegment(arrow,[0,.045,.20],[comX,.045,.20]);arrowHead.position.set(comX,.045,.20);arrowHead.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),new T.Vector3(Math.sign(comX||1),0,0));arrowHead.scale.setScalar(Math.max(.2,Math.abs(shift)));
  root.updateMatrixWorld(true);
 }
 sample(0);return {root,sample,dispose(){root.removeFromParent();for(const g of geometries)g.dispose();for(const m of materials)m.dispose();}};
}
