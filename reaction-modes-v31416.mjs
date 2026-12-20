// Only static controls may cross force modes; fitted paths never do.
export function freshPlan(p,mode){if(!['light','medium'].includes(mode))throw Error('Non-strong recalibration only');const q=structuredClone(p);for(const k of ['supportTrack','releaseTarget','rollTrack','angleTrack','offsetTrack','predictedSupportMax','audit','motion','fineFailures','shotBox','footProfile','effect','config'])delete q[k];q.directRoll=false;q.recoveryDepth=0;return q;}
export const MODE_CONFIGS=Object.freeze([
 {radius:.15,rollRadius:.04,offsetRadius:0,margin:.145,spread:.10},
 {radius:.15,rollRadius:.05,offsetRadius:.025,margin:.13,spread:.12},
 {radius:.20,rollRadius:.04,offsetRadius:.035,margin:.14,spread:.13},
 {radius:.12,rollRadius:0,offsetRadius:0,margin:.145,spread:.08},
 {radius:.15,rollRadius:.04,offsetRadius:0,margin:.145,spread:.10,body:'gentle'},
 {radius:.18,rollRadius:.05,offsetRadius:.025,margin:.13,spread:.12,body:'gentle'}
].map(Object.freeze));
