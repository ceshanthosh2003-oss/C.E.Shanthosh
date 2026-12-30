// Render our own projected curves offline. No footage, fonts or network input.
import {chromium} from 'playwright-core'
import ts from 'typescript'
import fs from 'node:fs'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import sharp from 'sharp'
const b=await chromium.launch({channel:process.env.TEST_BROWSER||'chrome',args:['--disable-gpu']})
const code=ts.transpile(fs.readFileSync('app/loom.ts','utf8'),{target:ts.ScriptTarget.ES2020,module:ts.ModuleKind.CommonJS})
const render=async (name,width,height,portrait)=>{
 const p=await b.newPage()
 await p.addScriptTag({content:'window.exports={};'+code})
 await p.evaluate(([w,h,portrait])=>{
   const c=document.createElement('canvas');c.width=w;c.height=h
   const g=c.getContext('2d',{alpha:false,willReadFrequently:true})
   window.frame=t=>{
     exports.drawArrival(g,w,h,t,w*(portrait?.5:.79),h*(portrait?.28:.504),w*(portrait?.29:.166),true)
     return c.toDataURL('image/jpeg',.975).split(',')[1]
   }
 },[width,height,portrait])
 const out='public/'+name
 const worker=spawn('ffmpeg',['-hide_banner','-loglevel','error','-f','image2pipe','-c:v','mjpeg','-framerate','30','-i','pipe:0','-an','-vf','scale=out_color_matrix=bt709,format=yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-c:v','libx264','-threads','3','-preset','fast','-crf','21','-movflags','+faststart','-y',out+'.mp4'],{stdio:['pipe','inherit','inherit']})
 const done=once(worker,'exit')
 for(let i=0;i<115;i++){
  const data=Buffer.from(await p.evaluate(t=>window.frame(t),i/30),'base64')
  if(!i)await sharp(data).webp({quality:85}).toFile(out+'.webp')
  if(!worker.stdin.write(data))await once(worker.stdin,'drain')
  if(i%30===0)console.log(name,'frame',i)
 }
 worker.stdin.end()
 const [status]=await done
 if(status)throw Error(name+' render failed')
 await p.close()
 console.log(out,fs.statSync(out+'.mp4').size)
}
try{await Promise.all([render('arrival-wide',1440,900,false),render('arrival-tall',720,1440,true)])}finally{await b.close()}
