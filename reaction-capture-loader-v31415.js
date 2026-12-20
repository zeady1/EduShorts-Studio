import * as T from 'three';
import {BVHLoader} from 'three/addons/loaders/BVHLoader.js';
import {SOURCES,bodyBasis,components,sub,windowFor} from './reaction-hybrid-v31413.mjs';
import {smoothTrack} from './reaction-smoothing-v3149.mjs';
import {footFeatures,footTrack} from './reaction-foot-v31415.mjs';
import {bodyFeatures,relativeBodyTrack} from './reaction-body-v31414.mjs';
const key=s=>s.toLowerCase().replace(/[^a-z0-9]/g,'');
const names={R:[['RightArm','RightShoulder','rShldr','rUpperArm'],['RightForeArm','rForeArm','RightElbow'],['RightHand','rHand','RightWrist','rWrist']],L:[['LeftArm','LeftShoulder','lShldr','lUpperArm'],['LeftForeArm','lForeArm','LeftElbow'],['LeftHand','lHand','LeftWrist','lWrist']]};
const vec=b=>b.getWorldPosition(new T.Vector3()).toArray();
async function load(role){
 const src=SOURCES[role],r=await fetch('/assets/mocap/'+src.id+'.bvh');if(!r.ok)throw Error('Missing capture '+src.id);const text=await r.text();if(!/^\s*HIERARCHY\b/.test(text)||!text.includes('MOTION'))throw Error('Invalid BVH '+src.id);
 const {skeleton,clip}=new BVHLoader().parse(text),bones=skeleton.bones,byName=new Map(bones.map(b=>[b.name,b])),byKey=new Map(bones.map(b=>[key(b.name),b]));
 const pick=aliases=>{for(const n of aliases){const b=byKey.get(key(n));if(b)return b;}throw Error('Missing capture joint '+aliases.join('/'));};
 const arms=Object.fromEntries(Object.entries(names).map(([s,v])=>[s,v.map(pick)]));
 const hips=[pick(['RightUpLeg','rThigh','RightHip','RightUpperLeg']),pick(['LeftUpLeg','lThigh','LeftHip','LeftUpperLeg'])];
 const knees=role==='receiver'?[pick(['RightLeg','RightKnee','rShin','RightLowerLeg']),pick(['LeftLeg','LeftKnee','lShin','LeftLowerLeg'])]:null;
 const ankles=role==='receiver'?[pick(['RightFoot','rFoot','RightAnkle']),pick(['LeftFoot','lFoot','LeftAnkle'])]:null;
 const root=bones.find(b=>!b.parent?.isBone);if(!root||!Number.isFinite(clip.duration)||clip.duration<.5)throw Error('Invalid capture skeleton/duration');
 const bindings=clip.tracks.map(track=>{const m=track.name.match(/^(?:\.bones\[([^\]]+)\]|(.+))\.(position|quaternion)$/);if(!m)throw Error('Unsupported BVH track: '+track.name);const b=byName.get(m[1]||m[2]);if(!b)throw Error('Unmapped capture track '+track.name);return {target:b[m[3]],interp:track.createInterpolant()};});
 if(!bindings.length)throw Error('Empty BVH tracks');const rate=60,frames=[],rawBody=[],rawFeet=[];
 for(let i=0;i<=Math.floor(clip.duration*rate);i++){const t=i/rate;for(const {target,interp} of bindings)target.fromArray(interp.evaluate(t));root.updateMatrixWorld(true);const R=arms.R.map(vec),L=arms.L.map(vec),basis=bodyBasis(R[0],L[0]);rawBody.push(bodyFeatures(hips.map(vec),[R[0],L[0]]));if(knees)rawFeet.push(footFeatures(hips.map(vec),knees.map(vec),ankles.map(vec)));frames.push([components(sub(R[1],R[0]),basis),components(sub(R[2],R[1]),basis),components(sub(L[1],L[0]),basis),components(sub(L[2],L[1]),basis)]);}
 const window=windowFor(frames,rate,role),selected=frames.slice(window.start,window.end+1);if(window.score<1e-6)throw Error('No changing recorded arm motion '+src.id);
 // Filter source directions only, before they affect the target bones. QA is unfiltered.
 const clean=smoothTrack(selected.map(f=>f.flat()),rate,.065).map(f=>Array.from({length:4},(_,j)=>{const v=f.slice(j*3,j*3+3);const n=Math.hypot(...v);if(n<1e-6)throw Error('Degenerate smoothed capture');return v.map(x=>x/n);}));
 const body=relativeBodyTrack(rawBody.slice(window.start,window.end+1),rate);
 const feet=knees?footTrack(rawFeet.slice(window.start,window.end+1),rate):null;
 return {frames:clean,body,feet:feet?.track,metadata:{...src,role,duration:clip.duration,sourceSamples:frames.length,selectedSamples:clean.length,sourceWindow:[window.start/rate,window.end/rate],jointNames:Object.fromEntries(Object.entries(arms).map(([s,bs])=>[s,bs.map(b=>b.name)])),tracks:bindings.length,bodyJointNames:{hips:hips.map(b=>b.name),shoulders:[arms.R[0].name,arms.L[0].name]},bodyChannels:['pelvisYaw','trunkPitch','trunkSide','relativeShoulderYaw','pelvisLineTilt','shoulderLineTilt'],bodyRanges:body[0].map((_,i)=>[Math.min(...body.map(v=>v[i])),Math.max(...body.map(v=>v[i]))]),footJointNames:knees?{knees:knees.map(b=>b.name),ankles:ankles.map(b=>b.name)}:null,footRanges:feet?.ranges??null,selection:'maximum arm-direction motion heuristic; not manually labelled impact'}};
}
export async function loadCaptures(){const [pusher,receiver]=await Promise.all([load('pusher'),load('receiver')]);return {pusher,receiver};}
