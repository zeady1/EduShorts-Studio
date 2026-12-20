import path from 'node:path';
import {fileURLToPath} from 'node:url';
const here=path.dirname(fileURLToPath(import.meta.url));
const projectRoot=path.resolve(here,'../..');
const pocRoot=process.env.EDUSHORTS_RIGBY_POC_ROOT;
if(!pocRoot) throw new Error('EDUSHORTS_RIGBY_POC_ROOT is required; use start-v336-rigby-three.ps1');
export default {
  root:here,
  resolve:{alias:[
    {find:/^pixi\.js$/,replacement:path.join(pocRoot,'node_modules','pixi.js')},
    {find:/^@rigby2d\/pixi-js$/,replacement:path.join(pocRoot,'node_modules','@rigby2d','pixi-js')}
  ]},
  server:{host:'127.0.0.1',port:4180,strictPort:true,fs:{allow:[projectRoot,pocRoot]}}
};
