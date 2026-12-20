// Contact-aware internal torque allocator; no external actuator or pose write.
import {norm,rotate,mul} from '../ragdoll-spec-v318.mjs';
import {relativeRotation} from '../ragdoll-anatomy-v3187.mjs';
export const chains=[{end:'footL',parent:'pelvis',child:'thighL'},{end:'footR',parent:'pelvis',child:'thighR'},{end:'handL',parent:'torso',child:'upperArmL'},{end:'handR',parent:'torso',child:'upperArmR'}];
export function distribute(torque,loads,cap){
 if(![...torque,cap,...chains.map(c=>loads[c.end]??0)].every(Number.isFinite)||cap<0)throw Error('invalid allocator input');
 const weights=chains.map(c=>Math.max(0,loads[c.end]??0)),total=weights.reduce((a,b)=>a+b,0),mag=norm(torque);
 if(total<1||mag===0)return [];
 const limited=mul(torque,Math.min(1,cap/mag)*Math.min(1,total/120));
 return chains.flatMap((c,i)=>weights[i]>0?[{...c,weight:weights[i]/total,rootTorque:mul(limited,weights[i]/total)}]:[]);
}
export function rootTarget(pelvis,target,kp,kd){return rotate(pelvis.q,relativeRotation(pelvis.q,target)).map((v,i)=>kp*v-kd*pelvis.w[i]);}
export function readLoads(world,colliders,dt,supplement){const out={};for(const c of chains){let impulse=0;world.contactPair(colliders.get('ground'),colliders.get(c.end),m=>{for(let i=0;i<m.numContacts();i++)impulse+=Math.max(0,m.contactImpulse(i));});out[c.end]=impulse/dt+(supplement[c.end]??0);}return out;}
