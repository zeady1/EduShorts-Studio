import assert from 'node:assert/strict';import fs from 'node:fs';import * as T from '../.vite-v319/deps/three.js';
import {PRESETS,auditActorBounds} from '../environment-v329/environment.mjs';import {buildEnvironment,environmentLayout} from './style.mjs';import {composeEnvironmentScene,solverObstacles} from './scene.mjs';import {runFall} from '../environment-fall-v330.mjs';import {makeClip} from '../production-v322/recovery.mjs';
const read=n=>JSON.parse(fs.readFileSync(new URL('../'+n,import.meta.url)));const check=(v,m)=>{assert.ok(v,m);checks++;};let checks=0;
const arg=process.argv[2]||'style';let result;
if(arg==='style'){
 const frames=read('environment-v328/approved-scene-bounds.json').frames;const presets=[];
 for(const p of PRESETS){const l=environmentLayout(p),s=new T.Scene(),e=buildEnvironment(T,s,l);check(e.root.children.length===l.objects.length);check(e.style.textured);check(auditActorBounds(l,frames).pass);let maxExcess=0;for(const o of l.objects){const b=new T.Box3().setFromObject(e.root.getObjectByName(o.id));const m=b.min.toArray(),M=b.max.toArray();for(let i=0;i<3;i++)maxExcess=Math.max(maxExcess,o.center[i]-o.size[i]/2-m[i],M[i]-o.center[i]-o.size[i]/2);check(maxExcess<1e-5,o.id);}
 check(solverObstacles(l).length===l.objects.length-1);presets.push({preset:p,...e.style,objects:l.objects.length,maxExcess});e.dispose();check(s.children.length===0);}
 result={pass:true,checks,presets};
}else if(arg==='impact'){
 const obstacle={id:'test-padded-wall',center:[.75,.6,0],size:[.22,1.2,1.6]};const f=runFall('left',.8,undefined,7.85,[obstacle]);check(f.environmentColliders===1);check(f.environmentContacts[obstacle.id]?.impulse>0,'No actual contact');result={pass:true,checks,contacts:f.environmentContacts,peakImpulse:f.peakEnvironmentImpulse,physicsPass:f.physicsPass,motionPass:f.motionPass,transitionPass:f.transitionPass,scope:'Intentional obstacle in proxy fall world; impact measured, recovery not certified'};
}else if(arg==='blocked'){
 const layout=environmentLayout('studio');layout.objects.push({id:'blocking-furniture',role:'prop',center:[.75*1.18,.6*1.18,0],size:[.22*1.18,1.2*1.18,1.6*1.18],color:0x947650});const p=composeEnvironmentScene({dir:'left',mu:.8,library:[],layout});check(p.source==='obstacle-impact-review');check(p.composition===null);check(p.environment.contacts['blocking-furniture']?.impulse>0);result={pass:true,checks,source:p.source,environment:p.environment,scope:'Actual contact rejects inappropriate free-fall recovery'};
}else{
 const [dir,mu,preset]=process.argv.slice(2);const library=['left','right'].flatMap(d=>[.6,.8,1.05].map(m=>makeClip(d+m,read(d+m+'.json'),read('trial-'+d+m+'.json'))));const layout=environmentLayout(preset);const p=composeEnvironmentScene({dir,mu:+mu,library,layout});check(p.environment.colliders===layout.objects.length-1);check(!Object.keys(p.environment.contacts).length);check(!!p.composition,p.reason||p.rejected);check(p.composition.frames.at(-1).poses[0].p[1]>.99);result={pass:true,checks,dir,mu:+mu,preset,source:p.source,environment:p.environment,steps:p.physics.steps,clip:p.composition.clip,standing:p.composition.frames.at(-1).poses[0].p[1]};
}
console.log(JSON.stringify(result,null,2));
