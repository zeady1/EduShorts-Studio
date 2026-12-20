import {availableEntities,DURATION,validatePlan} from './planner.mjs';
const preset='room',visible=availableEntities(preset),pose=(z,x=-.15,y=5,ty=.75)=>({position:[x,y,z],target:[x,ty,.35]});
const beats=[
 ['hook',0,2,'وش يصير إذا اختل التوازن؟','stand','contact-ready','اقتراب الشخصيتين',pose(16,-1.25),pose(14.8,-1.25),'push'],
 ['problem',2,5.2,'الجسم يميل وتبدأ حركة السقوط.','contact-ready','grounded','دفع وسقوط من المشهد الحالي',pose(20),pose(20),'hold'],
 ['response',5.2,10,'بعد السقوط تبدأ حركة النهوض.','grounded','standing','النهوض الهجين الموجود',pose(20),pose(19.5),'push'],
 ['payoff',10,14,'وبعدها يرجع يمشي ثم يوقف.','standing','stopped','المشي والتوقف الموجودان',pose(17,-1.05),pose(18,-1.05),'pull']
];
const shots=beats.map(([beat,start,end,say,initial_state,final_state,action,a,b,move],i)=>({id:'shot-'+(i+1),beat,start,end,say,scene_id:'approved-two-actor',visible_entities:[...visible],excluded_entities:[],action,initial_state,final_state,cutaway:false,camera:{framing:'wide',move,easing:'smoothstep',start:a,end:b},transition:'cut',sfx:[],continuity_notes:'Same existing actor models, scale and motion timeline; no new animation requested.'}));
// Deliberately synthetic word timing for development; real speech must replace this.
const words=shots.flatMap(s=>{const ws=s.say.split(/\s+/u),span=(s.end-s.start-.24)/ws.length;return ws.map((word,i)=>({word,start:s.start+.12+i*span,end:s.start+.12+(i+1)*span-.025}));});
const p={sourceVersion:'3.30',scene:{id:'approved-two-actor',preset,dir:'left',mu:.8},rig:'3d',duration:DURATION,timingStatus:'draft',claimsVerified:false,script:shots.map(s=>s.say).join(' '),words,shots};validatePlan(p);console.log(JSON.stringify(p,null,2));
