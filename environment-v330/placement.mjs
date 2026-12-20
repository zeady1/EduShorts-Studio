import {environmentLayout,makeProp,PROP_TYPES,auditActorBounds,boundsFor,validateLayout} from '../environment-v329/environment.mjs';
const gap=(a,b)=>Math.hypot(...a.min.map((v,i)=>Math.max(0,v-b.max[i],b.min[i]-a.max[i])));
// Structured placement from a requested list; no language model or path-generation claim.
export function placeRequestedProps(preset,requests,actorFrames,{margin=.25}={}){
 if(!Array.isArray(requests)||!Number.isFinite(margin)||margin<.1)throw Error('Invalid placement request');
 const layout=environmentLayout(preset);if(!auditActorBounds(layout,actorFrames,margin).pass)throw Error('Base layout conflicts with actor path');
 const occupied=layout.objects.filter(o=>o.role!=='floor').map(boundsFor),floor=boundsFor(layout.objects.find(o=>o.role==='floor'));
 const placed=[],unplaced=[],ids=new Set();
 const candidates=[];for(const z of [-4,-3,-2,-1,0,1,2,3,4,5])for(const x of [-5,-4,4,5,-3,3,0])candidates.push([x,z]);
 for(const req of requests){if(!req||!PROP_TYPES.includes(req.type)||typeof req.id!=='string'||!req.id||ids.has(req.id))throw Error('Invalid requested prop');ids.add(req.id);let selected=null;
  for(const [x,z] of candidates){for(const turn of [0,1,2,3]){const items=makeProp(req.type,'auto-'+req.id,x,z,{scale:req.scale??1,turn});const b=items.map(boundsFor);if(b.some(a=>a.min[0]<floor.min[0]+margin||a.max[0]>floor.max[0]-margin||a.min[2]<floor.min[2]+margin||a.max[2]>floor.max[2]-margin||occupied.some(c=>gap(a,c)<margin)))continue;const next={...layout,objects:[...layout.objects,...items]};if(!auditActorBounds(next,actorFrames,margin).pass)continue;selected={x,z,turn,items,b};break;}if(selected)break;}
  if(!selected){unplaced.push({id:req.id,type:req.type,reason:'No safe slot'});continue;}layout.objects.push(...selected.items);occupied.push(...selected.b);placed.push({id:req.id,type:req.type,x:selected.x,z:selected.z,turn:selected.turn});
 }
 validateLayout(layout);return {layout,placed,unplaced,audit:auditActorBounds(layout,actorFrames,margin)};
}
