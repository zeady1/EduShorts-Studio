import {loadNative} from './diagnostic.mjs'
export const n=await loadNative('handshake','handshake')
if(process.argv[1].endsWith('probe.mjs'))console.log(n.metadata.dimensions,n.metadata.plan.staticBest,n.at(4).sample.details)