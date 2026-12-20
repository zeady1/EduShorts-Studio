import {fixSource as base} from '../production-v356/source-fixes.mjs';
export function fixSource(src,kind){
 const replace=(a,b)=>{if(!src.includes(a))throw Error('Missing anchor '+a);src=src.replace(a,b);};
 if(kind==='stairs'){
  src=base(src,kind,'v357');
  replace('import {stairState,stairHeight,','import {stairState as originalStairState,stairHeight,');
  const at=src.indexOf('const V=');src=src.slice(0,at)+`function stairState(t,p,mode){const st=originalStairState(t,p,mode);if(mode!=='down'||!st.active)return st;const k=(t-START)/STEP,n=Math.floor(k),step=Math.floor(n/2),u=st.u,lead=n%2===0;const ease=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)};const z=step+(lead?.5*ease((u-p.transferStart)/(1-p.transferStart)):.5+.5*ease(u));const y=step+(lead?.5*ease((u-p.lowerStart)/(1-p.lowerStart)):.5+.5*ease(u));st.rootZ=z*p.tread;st.rootY=stairHeight(y,mode,p.rise)-p.drop*st.envelope;return st;}\n`+src.slice(at);
  replace('const wanted=front.clone().addScaledVector(side,p.kneeSpread).normalize();','const wanted=front.clone().multiplyScalar(p.kneeForward).addScaledVector(side,p.kneeSpread).normalize();');
  const a=src.indexOf('const candidates=[];'),b=src.indexOf('const mat=color=>',a);if(a<0||b<0)throw Error('search anchors');
  return src.slice(0,a)+`const seed=JSON.parse(fs.readFileSync(new URL('../production-v356/results/stairs-down-refine.json',import.meta.url),'utf8')).plan;const candidates=[];for(const transferStart of [-.35,0,.25])for(const lowerStart of [0,.35,.65])for(const drop of [.10,.18,.25])for(const kneeForward of [1,2])candidates.push({...seed,transferStart,lowerStart,drop,kneeForward,kneeSpread:.35});
function assess(p,rate){const times=Array.from({length:DURATION*rate+1},(_,i)=>i/rate);for(let n=0;n<6;n++)for(const u of [0,.06,.28,.5,.59,.78,1])times.push(START+(n+u)*STEP);times.sort((a,b)=>a-b);return {...p,audit:stairAudit([...new Set(times)].map(t=>poseStair(t,p)))};}
const coarse=candidates.map(p=>assess(p,5)).sort(compareStair);let chosen,checked=0;for(const p of coarse.slice(0,5)){const f=assess(p,60);checked++;if(!chosen||compareStair(f,chosen)<0)chosen=f;if(f.audit.pass)break;}
`+src.slice(b);
 } else if(kind==='handshake'){
  // Continuous distance objective for ranking only; original collision/contact thresholds stay unchanged.
  replace('digits:[groups.slice(0,4).filter(d=>d<=.012).length,other.slice(0,4).filter(d=>d<=.012).length]','digits:[groups.slice(0,4).filter(d=>d<=.012).length,other.slice(0,4).filter(d=>d<=.012).length],digitDistances:[groups.slice(0,4).map(d=>Math.min(d,.10)),other.slice(0,4).map(d=>Math.min(d,.10))]');
  replace('rank:contactRank(s),staticResult:','rank:contactRank(s)+4500*Math.max(0,(s.details.palm??.1)-.012)+2200*(s.details.digitDistances||[]).reduce((sum,a)=>sum+a.sort((x,y)=>x-y).slice(0,2).reduce((x,y)=>x+y,0),0),staticResult:');
  const a=src.indexOf('const first=plans.map'),b=src.indexOf("if(!chosen)throw Error('No handshake candidate')",a);if(a<0||b<0)throw Error('search anchors');
  return src.slice(0,a)+`const prior=JSON.parse(fs.readFileSync(new URL('../production-v356/results/handshake-handshake-grip.json',import.meta.url),'utf8')).plan;const {rank,staticResult,...best}=prior.staticBest;const refinements=[];const starts=[best,{...best,curlA:[.62,.62,.62,.42],curlB:[.62,.62,.62,.42]},...plans.filter((_,i)=>i%4===0)];let staticScreen=starts.map(staticAssess).sort(compareContact);let count=starts.length;
for(const factor of [1,.75,.5,.25,.125]){const trials=[];for(const {rank,staticResult,...p} of staticScreen.slice(0,6)){for(const key of ['gap','zOffset','yOffset','rollA','rollB','offset','drop','spacing'])for(const sign of [-1,1])trials.push({...p,[key]:p[key]+sign*factor*(key==='rollA'||key==='rollB'?.28:.10)});for(const key of ['curlA','curlB'])for(const sign of [-1,1])for(const digit of [0,1,2,3]){const c=[...p[key]];c[digit]=Math.max(.05,Math.min(1,c[digit]+sign*.23*factor));trials.push({...p,[key]:c});}}count+=trials.length;staticScreen=[...staticScreen,...trials.map(staticAssess)].sort(compareContact);const used=new Set();staticScreen=staticScreen.filter(p=>{const {rank,staticResult,...a}=p,k=JSON.stringify(a);if(used.has(k))return false;used.add(k);return true;}).slice(0,16);}
const pathPlans=staticScreen.slice(0,6).flatMap(({rank,staticResult,...p})=>[.65,1.1].map(clearance=>({...p,clearance})));function assess(p,times){const L=layout(p);return {...p,audit:partnerAudit(times.map(t=>sample(t,p,L)),mode)};}
const times=rate=>Array.from({length:DURATION*rate+1},(_,i)=>i/rate);const coarse=pathPlans.map(p=>assess(p,times(5))).sort(comparePartner);let chosen=null,checked=0;for(const p of coarse.slice(0,2)){const {audit,...plan}=p;const f=assess(plan,times(60));checked++;if(!chosen||comparePartner(f,chosen)<0)chosen=f;if(f.audit.pass)break;}
`+src.slice(b);
 }throw Error('unsupported');
}
