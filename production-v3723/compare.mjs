import fs from 'node:fs'
import {chromium} from 'playwright'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const b=await chromium.launch({args:['--disable-gpu']})
try{
const p=await b.newPage({viewport:{width:1280,height:788}})
const img=f=>'data:image/jpeg;base64,'+fs.readFileSync(f).toString('base64')
await p.setContent('<style>body{margin:0;background:#182e39;display:flex;text-align:center;color:white;font:bold 24px Arial}header{height:68px;line-height:68px}span{color:#84e3c8}img{display:block}</style>'+['V3.71.9','V3.72.3'].map((label,i)=>'<div><header dir="rtl">'+(i?'<span>'+label+'</span>':label)+'</header><img src="'+img(i?'frames/112.jpg':'../production-v3719/frames/56.jpg')+'"></div>').join(''))
await p.screenshot({path:'comparison.png'})
}finally{await b.close()}