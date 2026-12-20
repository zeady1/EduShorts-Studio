// Production-facing validation wrapper. The legacy planner remains unchanged and owns timeline semantics.
import {validatePlan as validateLegacy,samplePlan as sampleLegacy} from '../story-camera/planner.mjs';
const ACTIONS=new Set(['approach','fall','recover','walk-stop','hold','cutaway']);
export function validateSilentProductionPlan(plan){
 if(plan?.visualMode!=='2d-in-3d')throw Error('Production visual mode must be 2d-in-3d');
 if(plan?.motionSource!=='hidden-native-skeleton-and-existing-physics')throw Error('Motion source must reuse the existing hidden rig');
 if(plan?.audioPolicy!=='deferred-final-stage'||plan?.renderProfile?.audio!==false)throw Error('Audio must remain deferred for this batch');
 const base=validateLegacy(plan);
 for(const [i,s] of plan.shots.entries())if(!ACTIONS.has(s.action_key))throw Error('Unsupported action key in shot '+i);
 return {...base,visualMode:plan.visualMode,audioDeferred:true,actionKeys:[...new Set(plan.shots.map(s=>s.action_key))]};
}
export function sampleProductionPlan(plan,time){validateSilentProductionPlan(plan);const f=sampleLegacy(plan,time);const shot=plan.shots.find(s=>s.id===f.shot);return {...f,action:shot.action_key,cutaway:shot.cutaway===true,expression:shot.expression|| (shot.beat==='problem'?'surprised':shot.beat==='twist'?'happy':'neutral')};}
