// Accept externally aligned words; do not invent timings or claim alignment from script.
import {validatePlan,normalizeCaption} from '../story-camera/planner.mjs';
const words=s=>s.trim().split(/\s+/u).filter(Boolean);
export function withNarration(plan,{file,duration,alignedWords}){
 if(typeof file!=='string'||!file.trim()||!Number.isFinite(duration)||Math.abs(duration-plan.duration)>1e-6)throw Error('Narration must match the existing scene duration');
 if(!Array.isArray(alignedWords)||JSON.stringify(alignedWords.map(w=>w.word))!==JSON.stringify(words(plan.script)))throw Error('Aligned transcript must match script exactly');
 const out=structuredClone(plan);out.words=alignedWords.map(w=>({word:w.word,start:w.start,end:w.end,caption:normalizeCaption(w.caption??w.word)}));out.narration={file,duration};out.timingStatus='aligned';
 for(const shot of out.shots){shot.say=out.words.filter(w=>w.start>=shot.start-1e-6&&w.start<shot.end-1e-6).map(w=>w.word).join(' ');}
 validatePlan(out);return out;
}
const stamp=t=>{let ms=Math.round(t*1000);const h=Math.floor(ms/3600000);ms%=3600000;const m=Math.floor(ms/60000);ms%=60000;const s=Math.floor(ms/1000);ms%=1000;return [h,m,s].map(v=>String(v).padStart(2,'0')).join(':')+','+String(ms).padStart(3,'0');};
export function toSRT(plan,{allowDraft=false}={}){
 validatePlan(plan);if(!allowDraft&&plan.timingStatus!=='aligned')throw Error('Real alignment required; use allowDraft only for a marked preview');
 return plan.words.map((w,i)=>{if(Math.round(w.end*1000)<=Math.round(w.start*1000))throw Error('Caption shorter than timestamp resolution');return `${i+1}\n${stamp(w.start)} --> ${stamp(w.end)}\n${normalizeCaption(w.caption??w.word)}\n`;}).join('\n');
}
