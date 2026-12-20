// RobotExpressive uses independent foot controls; leg rotations cannot be
// selected by asking whether an IK foot control is a descendant of the thigh.
const sides=['L','R'];
export const descends=(node,ancestor)=>{for(let n=node;n;n=n.parent)if(n===ancestor)return true;return false;};
export function bindNativeGait(nodes,tracks){
 const byName=new Map();for(const n of nodes){if(!n.name)continue;if(!byName.has(n.name))byName.set(n.name,[]);byName.get(n.name).push(n);}
 function resolve(name){const a=byName.get(name)||[];if(a.length>1)throw Error('Ambiguous gait target: '+name);return a[0];}
 const trackMap=new Map();for(const t of tracks){if(trackMap.has(t.name))throw Error('Duplicate native track: '+t.name);trackMap.set(t.name,t);}
 const bindings=[],missing=[],legs=[];
 function bind(name,property,required){const node=resolve(name),track=trackMap.get(`${name}.${property}`);if(!node||!track){if(required)missing.push(`${name}.${property} (${!node?'node missing':'track missing'})`);return;}const size=property==='quaternion'?4:3;if(track.getValueSize()!==size){missing.push(`${track.name} (wrong value size)`);return;}bindings.push({node,track,property});}
 for(const side of sides){
  const upper=resolve('UpperLeg'+side),lower=resolve('LowerLeg'+side),foot=resolve('Foot'+side)||resolve('Ankle'+side);
  legs.push({side,upper,lower,foot});
  bind('UpperLeg'+side,'quaternion',true);bind('LowerLeg'+side,'quaternion',true);
  // GLB can store foot targets in a separate branch from deforming legs.
  if(foot){bind(foot.name,'quaternion',false);bind(foot.name,'position',false);}
 }
 if(missing.length)throw Error('Native gait mapping: '+missing.join(', ')+'; available tracks: '+tracks.map(t=>t.name).join(', '));
 return {legs,bindings};
}
export function belongsToLowerLeg(node,leg){return Boolean(node&&((leg.lower&&descends(node,leg.lower))||(leg.foot&&descends(node,leg.foot))));}
