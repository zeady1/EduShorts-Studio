import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as T from '../.vite-v319/deps/three.js';
import {environmentLayout,validateLayout,buildEnvironment,boundsFor,auditActorBounds,PRESETS} from './environment.mjs';
const data=JSON.parse(fs.readFileSync(new URL('./approved-scene-bounds.json',import.meta.url)));let checks=0;const check=(v)=>{assert.ok(v);checks++;};const cases=[];
for(const preset of PRESETS){
 const layout=environmentLayout(preset);check(validateLayout(layout));const scene=new T.Scene(),actor=new T.Group();scene.add(actor);const env=buildEnvironment(T,scene,layout);check(scene.children.find(n=>n.isGroup)===actor);check(env.root.children.length===layout.objects.length);check(env.staticCollisionDescriptors.length===layout.objects.length);
 for(const o of layout.objects){const mesh=env.root.getObjectByName(o.id),actual=new T.Box3().setFromObject(mesh),expected=boundsFor(o);check(actual.min.distanceTo(new T.Vector3(...expected.min))<1e-6);check(actual.max.distanceTo(new T.Vector3(...expected.max))<1e-6);}
 const audit=auditActorBounds(layout,data.frames);check(audit.pass);check(audit.frames===420);check(audit.minFloorEdge>.15);check(audit.maxFloorDepth<.002);
 if(preset==='room'){const wall=layout.objects.find(o=>o.role==='wall');check(!auditActorBounds(layout,[boundsFor(wall)]).pass);}
 assert.throws(()=>buildEnvironment(T,scene,layout));checks++;env.dispose();check(!scene.getObjectByName('edushort-environment'));check(scene.children.length===1);
 cases.push({preset,objects:layout.objects.length,...audit});
}
assert.throws(()=>environmentLayout('unknown'));checks++;
const invalid=environmentLayout();invalid.objects[0].center[1]=.5;assert.throws(()=>validateLayout(invalid));checks++;
check(!auditActorBounds(environmentLayout('studio'),[{min:[9,0,0],max:[10,2,1]}]).pass);
const report={version:'3.28-environment-preview',scope:'Node Three.js geometry + conservative combined-actor AABBs over exported V3.27 left0.8 frames. Not WebGL render, continuous collision, other motion cases, or runtime Rapier environment collisions.',assertions:checks,cases,pass:true};
console.log(JSON.stringify(report,null,2));
