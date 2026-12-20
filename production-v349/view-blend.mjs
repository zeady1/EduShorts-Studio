// Symmetric angular crossfade in a narrow band around the existing view boundaries.
// This is a texture transition, not a continuous 3D mesh rotation.
const deg=180/Math.PI;
export function viewBlend(yaw,halfWidth=8){
 if(!Number.isFinite(yaw)||!(halfWidth>0&&halfWidth<22.5))throw Error('Invalid view blend');
 yaw=Math.atan2(Math.sin(yaw),Math.cos(yaw));const a=Math.abs(yaw)*deg;
 const views=['front','quarter','side','back'];const edges=[22.5,67.5,112.5];
 const suffix=v=>v==='front'?'':'_'+v+(yaw<0&&v!=='back'?'_mirror':'');
 for(let i=0;i<edges.length;i++){const e=edges[i];if(a>=e-halfWidth&&a<=e+halfWidth){const u=(a-e+halfWidth)/(2*halfWidth),mix=u*u*(3-2*u);return {primary:suffix(views[i]),secondary:suffix(views[i+1]),mix};}}
 return {primary:suffix(views[edges.filter(e=>a>e).length]),secondary:null,mix:0};
}
export function variantNames(spec,suffix,expression){
 const head=suffix?'head'+suffix:spec.parts['head_'+expression]?'head_'+expression:'head';
 return [head,'torso'+suffix,...['L','R'].map(s=>spec.parts['foot'+s+suffix]?'foot'+s+suffix:'foot'+s)];
}
