import {parts,lowest,norm,joints,anchorGap,LIMITS} from './ragdoll-spec-v318.mjs';
export const FRICTIONS=[.6,.8,1.05], DIRECTIONS=['left','right'];
export const PROFILES=Object.freeze([
 {id:'precision',iterations:24,slop:.00015,hz:80,angular:1.6,distal:3.5},
 {id:'precision-damped',iterations:32,slop:.0001,hz:100,angular:2.2,distal:6},
 {id:'high-precision',iterations:48,slop:.00005,hz:120,angular:2.2,distal:8},
 {id:'high-damped',iterations:48,slop:.00005,hz:160,angular:3,distal:12}
]);
export const MOTION_LIMITS=Object.freeze({speed:6,angular:20}); // conservative review gates, not human biomechanical validation
export function damping(part,profile){return /^(hand|foot)/.test(part.id)?profile.distal:profile.angular;}
export function inspect(poses){const depths=parts.map((p,i)=>({id:p.id,value:Math.max(0,-lowest(p,poses[i]))})).sort((a,b)=>b.value-a.value);const gaps=joints.map(j=>({id:`${j.a}/${j.b}`,value:anchorGap(j,poses)})).sort((a,b)=>b.value-a.value);const speed=poses.map(p=>({id:p.id,value:norm(p.v)})).sort((a,b)=>b.value-a.value);const angular=poses.map(p=>({id:p.id,value:norm(p.w)})).sort((a,b)=>b.value-a.value);return {depth:depths[0],gap:gaps[0],speed:speed[0],angular:angular[0]};}
export function commonPass(attempts){return DIRECTIONS.every(direction=>FRICTIONS.every(friction=>attempts.some(a=>a.direction===direction&&a.friction===friction&&a.pass===true)));}
export function configure(world,profile){world.numSolverIterations=profile.iterations;world.maxCcdSubsteps=8;const ip=world.integrationParameters;if(!ip||!('normalizedAllowedLinearError' in ip)||!('contact_natural_frequency' in ip))throw Error('Runtime lacks required Rapier contact calibration setters; no fallback to relaxed QA');ip.normalizedAllowedLinearError=profile.slop;ip.contact_natural_frequency=profile.hz;if(Math.abs(ip.normalizedAllowedLinearError-profile.slop)>1e-7)throw Error('Contact slop was not applied');return {iterations:world.numSolverIterations,ccd:world.maxCcdSubsteps,slop:ip.normalizedAllowedLinearError,requestedFrequencyHz:profile.hz};}
