import {parts,rotate} from './ragdoll-spec-v318.mjs';
export const PROFILES = Object.freeze([
 {id:'hard960',substeps:4,hz:6000,prediction:.008,internal:2,inertia:1,motor:0,angular:1.6,distal:3.5},
 {id:'hard960-inertia',substeps:4,hz:6000,prediction:.008,internal:2,inertia:2.5,motor:1,angular:1.6,distal:3.5},
 {id:'hard1920-inertia',substeps:8,hz:12000,prediction:.012,internal:2,inertia:2.5,motor:1,angular:1.6,distal:3.5},
 {id:'hard960-damped',substeps:4,hz:12000,prediction:.012,internal:2,inertia:2.5,motor:2,angular:2.2,distal:6},
 {id:'hard1920-damped',substeps:8,hz:24000,prediction:.012,internal:2,inertia:2.5,motor:2,angular:2.2,distal:6},
 {id:'hard1920-moderate',substeps:8,hz:6000,prediction:.006,internal:2,inertia:1.75,motor:1,angular:1.6,distal:3.5},
].map(p=>Object.freeze({...p,iterations:48,slop:.00005,skin:0,predict:false,dampingScale:0})));
// The same box mass and COM. Scale inertia only for hands/feet; 3x is the
// corner-mass upper bound for this box, not a human anatomy calibration.
export function principalInertia(p,scale=1){if(!Number.isFinite(scale)||scale<1||scale>3)throw Error('inertia scale outside box bounds');const [x,y,z]=p.half,m=p.mass/3,s=/^(hand|foot)/.test(p.id)?scale:1;return [m*(y*y+z*z)*s,m*(x*x+z*z)*s,m*(x*x+y*y)*s];}
export function configureHard(world,profile){const ip=world.integrationParameters;world.numSolverIterations=profile.iterations;world.maxCcdSubsteps=8;for(const k of ['normalizedAllowedLinearError','normalizedPredictionDistance','contact_natural_frequency','contact_erp','numInternalPgsIterations'])if(!(k in ip))throw Error('Missing required Rapier parameter: '+k);const previousErp=ip.contact_erp;ip.normalizedAllowedLinearError=profile.slop;ip.normalizedPredictionDistance=profile.prediction;ip.numInternalPgsIterations=profile.internal;ip.contact_natural_frequency=profile.hz;const erp=ip.contact_erp;if(!Number.isFinite(erp)||erp<=0||Math.abs(ip.normalizedAllowedLinearError-profile.slop)>1e-7||Math.abs(ip.normalizedPredictionDistance-profile.prediction)>1e-7||ip.numInternalPgsIterations!==profile.internal)throw Error('Solver calibration readback failed');return {iterations:world.numSolverIterations,ccd:world.maxCcdSubsteps,slop:ip.normalizedAllowedLinearError,prediction:ip.normalizedPredictionDistance,internal:ip.numInternalPgsIterations,requestedFrequencyHz:profile.hz,previousErp,erp};}
export function massError(actual,expected){return Math.max(...actual.map((v,i)=>Math.abs(v-expected[i])/Math.max(1e-12,Math.abs(expected[i]))));}

// Audit full local inertia tensor, independent of the engine's eigenvalue ordering.
export function tensorError(principal,frame,expected){const axes=[[1,0,0],[0,1,0],[0,0,1]].map(a=>rotate(frame,a));const scale=Math.max(...expected,1e-12);let error=0;for(let r=0;r<3;r++)for(let c=0;c<3;c++){const actual=axes.reduce((v,a,k)=>v+principal[k]*a[r]*a[c],0);error=Math.max(error,Math.abs(actual-(r===c?expected[r]:0))/scale);}return error;}
