import {bodyBasis,sub,dot,clamp,ease} from './reaction-hybrid-v31413.mjs';
import {smoothTrack} from './reaction-smoothing-v3149.mjs';
// Right/left source ankle positions expressed in pelvis-relative body coordinates,
// scaled by each source leg length. Target feet keep native geometry and IK.
export function footFeatures(hips,knees,ankles){const basis=bodyBasis(...hips);return [1,0].flatMap(i=>{const l=Math.hypot(...sub(knees[i],hips[i]))+Math.hypot(...sub(ankles[i],knees[i]));if(!Number.isFinite(l)||l<1e-8)throw Error('Invalid source leg');const v=sub(ankles[i],hips[i]);return [dot(v,basis[1])/l,dot(v,basis[2])/l];});}
export function footTrack(raw,rate=60){if(raw.length<3||raw.some(v=>v.length!==4||v.some(x=>!Number.isFinite(x))))throw Error('Invalid source foot track');const clean=smoothTrack(raw,rate,.065);const ranges=clean[0].map((_,j)=>{const vals=clean.map(v=>v[j]);return [Math.min(...vals),Math.max(...vals)];});const track=clean.map((v,i)=>v.map((x,j)=>{const [lo,hi]=ranges[j];if(hi-lo<1e-5)return 0;if(j%2===0)return clamp((x-lo)/(hi-lo));const f=i/(clean.length-1),line=clean[0][j]*(1-f)+clean.at(-1)[j]*f;return Math.max(-1,Math.min(1,(x-line)/(hi-lo)));}));return {track,ranges};}
export const FOOT_PROFILES=Object.freeze([
 {id:'recorded-swing',lift:.032,advance:.025},
 {id:'recorded-lift',lift:.032,advance:0},
 {id:'balanced-swing',lift:.022,advance:.016},
 {id:'balanced-lift',lift:.022,advance:0},
 {id:'gentle-swing',lift:.014,advance:.008},
 {id:'gentle-lift',lift:.014,advance:0},
 {id:'small-lift',lift:.009,advance:0},
 {id:'reference',lift:0,advance:0}
].map(Object.freeze));
export function footControl(st,source,p,delay=0){const out={...st,stepOffsets:st.stepOffsets.slice(),lifts:st.lifts.slice(),captureFootDelta:[[0,0],[0,0]]};if(!p||!source?.length||st.contact||st.t<=3.55||p.id==='reference')return out;
 for(let i=0;i<2;i++){const start=(i===0?3.45:4.18)+delay,duration=i===0?.68:.72;const phase=clamp((st.t-start)/duration),index=phase*(source.length-1),k=Math.floor(index),f=index-k;const sample=j=>source[k][j]*(1-f)+source[Math.min(k+1,source.length-1)][j]*f;
 // No perturbation near planted intervals or contact. Preserve endpoint and
 // support classification, even at the 10mm grounded-foot threshold.
 const w=ease((st.t-3.55)/.16)*ease((st.lifts[i]-.018)/.025)*ease(phase/.18)*ease((1-phase)/.18);
 const dy=p.lift*sample(i*2)*w,dz=p.advance*sample(i*2+1)*w;
 out.lifts[i]+=dy;out.stepOffsets[i]+=dz;out.captureFootDelta[i]=[dy,dz];}
 return out;}
export function footEffect(base,trial){if(base.length!==trial.length||!base.length)throw Error('Missing foot comparison');const peaks={FootL:0,FootR:0},knees={LowerLegL:0,LowerLegR:0};let contactMax=0,plantedMax=0,activeSamples=0;
 for(let i=0;i<base.length;i++){const old=new Map(base[i].landmarks.map(v=>[v.id,v.position]));let active=false;for(const v of trial[i].landmarks){if(!/^B:(Foot|LowerLeg)[LR]$/.test(v.id))continue;const name=v.id.split(':')[1],d=Math.hypot(...sub(v.position,old.get(v.id)));if(name in peaks){peaks[name]=Math.max(peaks[name],d);if(trial[i].contact)contactMax=Math.max(contactMax,d);if(base[i].lifts[name.endsWith('L')?0:1]<.018)plantedMax=Math.max(plantedMax,d);if(d>=.004)active=true;}else knees[name]=Math.max(knees[name],d);}if(active)activeSamples++;}
 return {peaks,knees,contactMax,plantedMax,activeSamples,pass:Object.values(peaks).every(v=>v>=.005)&&contactMax<.001&&plantedMax<.001&&activeSamples>=8};}
