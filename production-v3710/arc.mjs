import {native} from './native.mjs'
for(const k of [.28,.5,.75,1,1.25]){
 process.env.EDU_ARC=String(k)
 const bad=[]
 for(let i=61;i<=140;i+=2){
 const s=native.at(i/60).sample
 if(s.failures.length)bad.push([i,s.failures])
 }
 console.log(k,bad.length,bad[0],bad.at(-1))
 if(!bad.length)break
}