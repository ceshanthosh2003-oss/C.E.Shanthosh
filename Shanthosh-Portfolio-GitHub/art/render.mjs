// Rebuild the silent local player study. Requires Chrome and ffmpeg.
import { chromium } from 'playwright-core'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import fs from 'node:fs'
import ts from 'typescript'
import sharp from 'sharp'
const browser=await chromium.launch({channel:'chrome'})
const page=await browser.newPage()
const js=ts.transpile(fs.readFileSync('app/optics.ts','utf8'),{target:ts.ScriptTarget.ES2020,module:ts.ModuleKind.CommonJS})
await page.addScriptTag({content:'window.exports={};'+js})
await page.evaluate(async (svg)=>{
  const {dust,helix,shutter,fibres,ease}=window.exports
  const name = new Image()
  name.src='data:image/svg+xml;base64,'+svg
  await name.decode()
  const c=document.createElement('canvas')
  c.width=1280
  c.height=720
  const g=c.getContext('2d')
  window.draw=(t,poster=false)=>{
    g.setTransform(.72,0,0,.72,640,360)
    const wash=g.createRadialGradient(0,0,10,0,0,1000)
    wash.addColorStop(0,'#102010')
    wash.addColorStop(1,'#010402')
    g.fillStyle=wash
    g.fillRect(-900,-510,1800,1020)
    dust(g,t,675)
    g.save()
    if(t<5.95){
      const k=ease((t-3.48)/2.6)
      const zoom=poster?1.26:t<2.3?3.8-1.6*ease(t/2.3):1.24+1.35*k
      g.scale(zoom,zoom)
      g.rotate((poster? .54 : t<2.3? .08+t*.12 : .68-k*.9))
      g.translate(poster?0:t<2.3?0:90*(1-k),0)
      helix(g,t*.74,1,k,1.35)
    }else if(t<9.68){
      const k=ease((t-5.94)/2.95)
      const zoom=2.46-1.14*k
      g.scale(zoom,zoom)
      fibres(g,t*1.4,1.65)
      shutter(g,100,.13+.8*ease((t-6)/1.2)-.32*ease((t-7.2)/1.3),k*1.25)
    } else {
      g.drawImage(name,-445,-68,890,134)
    }
    g.restore()
    const f=minFade(t)
    function minFade(t){return Math.min(ease(t/.36),ease((12-t)/.46),1-ease((t-9.16)/.48)+ease((t-9.68)/.45))}
    if(!poster){g.fillStyle='rgba(2,4,2,'+(1-f)+')';g.fillRect(-900,-510,1800,1020)}
    return c.toDataURL('image/jpeg',.95).split(',')[1]
  }
},fs.readFileSync('public/name-dark.svg').toString('base64'))
const poster=await page.evaluate(()=>window.draw(3.2,true))
await sharp(Buffer.from(poster,'base64')).webp({quality:92}).toFile('public/helix.webp')
const proc=spawn('ffmpeg',['-loglevel','error','-f','image2pipe','-c:v','mjpeg','-framerate','24','-i','pipe:0','-an','-pix_fmt','yuv420p','-c:v','libx264','-threads','4','-crf','18','-movflags','+faststart','-y','public/creative-dna.mp4'],{stdio:['pipe','inherit','inherit']})
const done=once(proc,'exit')
for(let i=0;i<288;i++){
  const encoded=await page.evaluate(t=>window.draw(t),i/24)
  if(!proc.stdin.write(Buffer.from(encoded,'base64')))await once(proc.stdin,'drain')
}
proc.stdin.end()
await browser.close()
const [code]=await done
if(code)throw Error('ffmpeg exited '+code)
