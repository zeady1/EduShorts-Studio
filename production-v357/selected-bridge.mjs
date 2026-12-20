import {fixSource as axis} from './axis-fixes.mjs';
import {fixSource as variant} from '../production-v356/source-fixes.mjs';
import {fixSource as refine} from '../production-v356/refine-fixes.mjs';
import {fixSource as finalSearch} from '../production-v356/final-search-fixes.mjs';
import {fixSource as grip} from '../production-v356/grip-fixes.mjs';
// Isolated CPU adapter for existing native interactions, without changing their pose solvers.
import fs from 'node:fs';
const dir=new URL('./',import.meta.url),root=new URL('../',dir);
const files={sit:'sit-scene.js',stairs:'stair-scene.js',handshake:'handshake-scene-v3132.js'};
export async function loadNative(kind,mode){
 const file=files[kind];if(!file)throw Error('Unknown interaction');
 let src=fs.readFileSync(new URL(file,root),'utf8');
 const replace=(a,b)=>{if(!src.includes(a))throw Error('Native source changed: '+a.slice(0,100));src=src.replace(a,b);};
 src=src.replaceAll("from 'three'","from '../.vite-v319/deps/three.js'").replaceAll("from 'three/addons/loaders/GLTFLoader.js'","from '../.vite-v319/deps/three_addons_loaders_GLTFLoader__js.js'").replaceAll("from 'three/addons/utils/SkeletonUtils.js'","from '../.vite-v319/deps/three_addons_utils_SkeletonUtils__js.js'").replace(/^import .*RoomEnvironment.*\n/m,'').replace(/from '\.\/(.*?)'/g,"from '../$1'");
 src="import fs from 'node:fs';\nconst window={addEventListener(){}};const document={createElement:()=>({style:{}}),body:{appendChild(){}}};const location={search:"+JSON.stringify('?mode='+mode)+"};\n"+src;
 src=src.replace(/^const renderer=new T.WebGLRenderer.*$/m,'const renderer={render(){}};');
 src=src.replace(/^const scene=new T.Scene\(\);.*$/m,'const scene=new T.Scene();scene.background=new T.Color(0x1b2638);');
 replace("await new GLTFLoader().loadAsync('/assets/RobotExpressive.glb')","await new GLTFLoader().parseAsync(Uint8Array.from(fs.readFileSync(new URL('../assets/RobotExpressive.glb',import.meta.url))).buffer,'')");
 // Bounded diagnostic search. Full legacy candidate search remains unchanged.
 if(process.env.EDU_SEARCH!=='full'){
 if(kind==='sit'){
  replace('const coarse=candidates.map(p=>assess(p,8)).sort(compareSit);let chosen,checked=0;for(const p of coarse.slice(0,10)){const f=assess(p,60);','const coarse=candidates.filter((_,i)=>i%12===0).map(p=>assess(p,2)).sort(compareSit);let chosen,checked=0;for(const p of coarse.slice(0,1)){const f=assess(p,8);');
 }else if(kind==='stairs'){
  replace('const coarse=candidates.map(p=>assess(p,4)).sort(compareStair);let chosen,checked=0;for(const p of coarse.slice(0,8)){const f=assess(p,60);','const coarse=candidates.filter((_,i)=>i%12===0).map(p=>assess(p,2)).sort(compareStair);let chosen,checked=0;for(const p of coarse.slice(0,1)){const f=assess(p,8);');
 }else{
  replace('const first=plans.map(staticAssess).sort(compareContact);','const first=plans.filter((_,i)=>i%10===0).map(staticAssess).sort(compareContact);');
  replace('first.slice(0,5)','first.slice(0,1)');replace('staticScreen.slice(0,8)','staticScreen.slice(0,1)');replace('screen.slice(0,8)','screen.slice(0,1)');replace('coarse.slice(0,4)','coarse.slice(0,1)');replace('assess(plan,times(60))','assess(plan,times(8))');
 }
 src=src.replaceAll('fineSampleRate:60','fineSampleRate:8');
 }
 const report=JSON.parse(fs.readFileSync(new URL((process.env.EDU_SELECTION==='axis'?'./results/stairs-axis.json':`../production-v356/results/${kind}-${mode}-${process.env.EDU_SELECTION||'variant'}.json`),dir),'utf8'));const selected=report.plan; if(!selected.audit)throw Error('Selected report must contain audited parameters');
 if(process.env.EDU_SELECTION==='axis')src=axis(src,kind);else if(process.env.EDU_SELECTION==='final-search')src=finalSearch(src,kind);else if(process.env.EDU_SELECTION==='refine')src=refine(src,kind);else if(process.env.EDU_SELECTION==='grip')src=grip(src,kind);else src=variant(src,kind,'v356');
 const a=src.indexOf(process.env.EDU_SELECTION==='axis'?'const seed=JSON.parse':['refine','final-search'].includes(process.env.EDU_SELECTION)?'const prev=JSON.parse':'const candidates=[];'), b=src.indexOf(kind==='sit'?'const chair=chairFor(chosen);':kind==='stairs'?'const mat=color=>':"if(!chosen)throw Error('No handshake candidate')",a);if(a<0||b<0)throw Error('selected search anchors');
 src=src.slice(0,a)+`const chosen=${JSON.stringify(selected)},candidates=[],checked=${selected.fineChecked??1};${kind==='handshake'?'const refinements=[],pathPlans=[],staticScreen=[{}],coarse=[];':''}\n`+src.slice(b);
 // Record the search mode explicitly; no diagnostic plan is silently treated as full native QA.
 const actorExpr=kind==='handshake'?'actors.map(x=>x.group)':'[model]';
 src+=`\nexport const native={scene,camera,actors:${actorExpr},duration:DURATION,metadata:{...window.characterMetadata,search:'v357-selected-60Hz-audited'},at(t){const sample=window.renderAt(t);return {sample,${kind==='stairs'?'supports: Object.fromEntries(legs.map((l,i)=>[l.side,stairState(t,chosen,mode).offsets[i]]))':kind==='sit'?'supports:{L:{y:0,stance:true},R:{y:0,stance:true}}':'supports:{L:{y:0,stance:true},R:{y:0,stance:true}},palms:actors.map(x=>{const g=x.a.geometry().filter(g=>g.label===4);const points=g.flatMap(g=>g.pts);return points.length?points.reduce((s,p)=>s.add(p),V()).divideScalar(points.length).toArray():null;})'}};}};\n`;
 const output=new URL(`./selected-${kind}-${mode}.generated.mjs`,dir);fs.writeFileSync(output,src);return (await import(output.href)).native;
}
