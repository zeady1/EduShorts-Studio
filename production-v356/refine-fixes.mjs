import {fixSource as original} from './source-fixes-r1.mjs';
export function fixSource(src,kind){
 const replace=(a,b)=>{if(!src.includes(a))throw Error('Missing source anchor '+a);src=src.replace(a,b);};
 if(kind==='sit'||kind==='stairs'){
  src=original(src,kind,'v356');
  if(kind==='sit'){
   // Continuous hip lift through rise, not a discontinuous drop at the end of seating.
   replace('if(st.needsSeat){st.drop+= (p.leanSeat??0)*st.lean;}','st.drop+=(p.leanSeat??0)*st.lean;');
   const a=src.indexOf('const candidates=[];'),b=src.indexOf('const chair=chairFor(chosen);',a);
   if(a<0||b<0)throw Error('sit search anchors');
   src=src.slice(0,a)+`const prev=JSON.parse(fs.readFileSync(process.env.EDU_PRIOR,'utf8')).plan;const {audit,...seed}=prev;
const candidates=[];for(const leanSeat of [-.006,-.009,-.012,-.015,-.018,-.021,-.024,-.03,-.036,-.045])for(const lean of [seed.lean,.14,.22])candidates.push({...seed,leanSeat,lean});
function assess(p,rate){const ch=chairFor(p),times=Array.from({length:DURATION*rate+1},(_,i)=>i/rate);times.push(.8,1.3,SEATED,RISE,6,8);times.sort((a,b)=>a-b);return {...p,audit:sitAudit([...new Set(times)].map(t=>pose(t,p,ch))) };}
const coarse=candidates.map(p=>assess(p,8)).sort(compareSit);let chosen,checked=0;for(const p of coarse.slice(0,6)){const f=assess(p,60);checked++;if(!chosen||compareSit(f,chosen)<0)chosen=f;if(f.audit.pass)break;}
`+src.slice(b);
  } else {
   // Accelerate the pelvis forward after touchdown, keeping the foot trajectory unchanged.
   replace('import {stairState,stairHeight,','import {stairState as originalStairState,stairHeight,');
   const i=src.indexOf('const V=');src=src.slice(0,i)+`function stairState(t,p,mode){const st=originalStairState(t,p,mode);if(mode==='down'&&st.active){const k=(t-START)/STEP,phase=Math.floor(k)%2, u=st.u;const ease=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)};const w=phase===0?ease((u-.35)/.65):1-ease(u/.65);st.rootZ+=(p.forward??0)*w;st.rootY+=(p.lift??0)*w;}return st;}\n`+src.slice(i);
   const a=src.indexOf('const candidates=[];'),b=src.indexOf('const mat=color=>',a);if(a<0||b<0)throw Error('stair search anchors');
   src=src.slice(0,a)+`const prev=JSON.parse(fs.readFileSync(process.env.EDU_PRIOR,'utf8')).plan;const {audit,...seed}=prev;const candidates=[];
for(const forward of [.04,.08,.12,.16,.20])for(const lift of [.0,.04,.08])for(const drop of [.075,.115,.155])candidates.push({...seed,forward,lift,drop});
function assess(p,rate){const times=Array.from({length:DURATION*rate+1},(_,i)=>i/rate);for(let n=0;n<6;n++)for(const u of [0,.06,.28,.5,.59,.78,1])times.push(START+(n+u)*STEP);times.sort((a,b)=>a-b);return {...p,audit:stairAudit([...new Set(times)].map(t=>poseStair(t,p)))};}
const coarse=candidates.map(p=>assess(p,4)).sort(compareStair);let chosen,checked=0;for(const p of coarse.slice(0,5)){const f=assess(p,60);checked++;if(!chosen||compareStair(f,chosen)<0)chosen=f;if(f.audit.pass)break;}
`+src.slice(b);
  }
 }else throw Error('Unsupported refinement');
 return src;
}
