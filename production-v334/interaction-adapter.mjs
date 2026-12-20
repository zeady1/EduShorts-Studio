// Reuse existing 3D hand/sit/pickup drivers while displaying the character through the 2D rig.
import * as T from '../.vite-v319/deps/three.js';
import {sitState} from '../sit-motion.mjs';
import {floorState} from '../floor-pickup.mjs';

const V=()=>new T.Vector3(),Q=()=>new T.Quaternion();
export function resolveHandBone(actor,side='R'){
 if(!['L','R'].includes(side))throw Error('Hand side must be L or R');
 const hand=actor.getObjectByName('Palm2'+side)||actor.getObjectByName('Palm1'+side);
 if(!hand)throw Error('Native hand bone not found: '+side);return hand;
}
export function attachPropToHand(actor,prop,{side='R',position=[0,0,.12],rotation=[0,0,0],scale=1}={}){
 if(!actor?.isObject3D||!prop?.isObject3D||!Array.isArray(position)||position.length!==3||!position.every(Number.isFinite)||!Array.isArray(rotation)||rotation.length!==3||!rotation.every(Number.isFinite)||!Number.isFinite(scale)||scale<=0)throw Error('Invalid hand attachment');
 const hand=resolveHandBone(actor,side),oldParent=prop.parent,world=prop.matrixWorld.clone();actor.updateWorldMatrix(true,true);prop.updateWorldMatrix(true,true);prop.removeFromParent();hand.add(prop);prop.position.fromArray(position);prop.rotation.set(...rotation);prop.scale.setScalar(scale);prop.userData.heldBy={side,bone:hand.name};prop.updateMatrixWorld(true);
 let detached=false;
 return {hand,prop,detach(targetParent=oldParent){if(detached)return prop;prop.updateWorldMatrix(true,true);const worldNow=prop.matrixWorld.clone();prop.removeFromParent();(targetParent||actor.parent||actor).add(prop);worldNow.decompose(prop.position,prop.quaternion,prop.scale);prop.userData.heldBy=null;prop.updateMatrixWorld(true);detached=true;return prop;},restore(){if(detached)return;this.detach(oldParent);}};
}
export function syncKinematicProp(body,prop){
 if(!body||!prop?.isObject3D)throw Error('Invalid kinematic prop sync');prop.updateWorldMatrix(true,false);const p=V(),q=Q();prop.matrixWorld.decompose(p,q,new T.Vector3());const translation={x:p.x,y:p.y,z:p.z},rotation={x:q.x,y:q.y,z:q.z,w:q.w};
 if(typeof body.setNextKinematicTranslation==='function'){body.setNextKinematicTranslation(translation);body.setNextKinematicRotation(rotation);}else if(typeof body.setTranslation==='function'){body.setTranslation(translation,true);body.setRotation(rotation,true);}else throw Error('Physics body has no kinematic transform API');return {translation,rotation};
}
export function seatAnchor(seat,{facing=1,backOffset=.18,clearance=.015}={}){
 if(!seat?.isObject3D||![facing,backOffset,clearance].every(Number.isFinite)||Math.abs(facing)!==1||backOffset<0||clearance<0)throw Error('Invalid seat anchor request');
 seat.updateWorldMatrix(true,true);const b=new T.Box3().setFromObject(seat);if(b.isEmpty())throw Error('Seat has no measurable geometry');const c=b.getCenter(V()),s=b.getSize(V());if(s.x<.15||s.z<.15||s.y<.04)throw Error('Seat surface dimensions are invalid');
 return {position:[c.x,b.max.y+clearance,c.z+facing*(s.z*.18-backOffset)],surfaceY:b.max.y,footLine:[c.x,b.min.y,c.z+facing*(s.z*.5+.24)],bounds:{min:b.min.toArray(),max:b.max.toArray()}};
}
export function sampleSitInteraction(time,parameters,seat){const state=sitState(time,parameters);return {...state,seat:state.needsSeat?seatAnchor(seat):null,visualMode:'2d-in-3d'};}
export function samplePickupInteraction(time){return {...floorState(time),visualMode:'2d-in-3d',propAttachmentReady:true};}
