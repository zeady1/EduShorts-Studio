// Structured scene composition over the existing environment, physics and story layers.
import {PRESETS,environmentLayout,PROP_TYPES} from '../environment-v329/environment.mjs';
import {placeRequestedProps} from '../environment-v330/placement.mjs';
import {validateSilentProductionPlan} from './plan.mjs';
export function composeSilentScene(plan,{actorFrames=[],props=[]}={}){
 const planQA=validateSilentProductionPlan(plan);if(!PRESETS.includes(plan.scene.preset))throw Error('Unsupported environment preset');
 const layout=environmentLayout(plan.scene.preset);let placement=null;
 if(props.length){if(!actorFrames.length)throw Error('Actor path samples are required for safe prop placement');for(const p of props)if(!PROP_TYPES.includes(p.type))throw Error('Unsupported prop type '+p.type);placement=placeRequestedProps(plan.scene.preset,props,actorFrames);}
 return {pass:true,plan:planQA,preset:plan.scene.preset,layout,placement,visualMode:'2d-in-3d',audio:false,engines:{motion:'existing-hidden-skeleton',physics:'existing-rapier',environment:'existing-v330',camera:'existing-story-planner',characterDisplay:'illustrated-2d'}};
}
