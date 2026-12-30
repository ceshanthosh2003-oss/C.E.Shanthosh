import {chromium} from 'playwright-core'
import sharp from 'sharp'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import next from 'next'
import {createServer} from 'node:http'
const folder='tmp/motion'
fs.mkdirSync(folder,{recursive:true})
const errors=[]
const app=next({dev:false,hostname:'127.0.0.1'})
await app.prepare()
const server=createServer(app.getRequestHandler())
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
const root='http://127.0.0.1:'+server.address().port+'/'
const b=await chromium.launch({channel:process.env.TEST_BROWSER||'chrome',args:['--enable-unsafe-swiftshader']})
const studio=process.env.LOCAL_FILM_STUDIO==='1'
const open=async(mobile=false)=>{
 const p=await b.newPage({viewport:mobile?{width:390,height:844}:{width:1440,height:900},hasTouch:mobile,isMobile:mobile})
 p.setDefaultTimeout(8500)
 p.on('pageerror',e=>errors.push(e.message))
 p.on('console',m=>{if(m.type()==='error'&&!m.text().includes('404'))console.log('Console',m.text().slice(0,260))})
 await p.addInitScript(()=>{
   window.framesSeen=[];window.frameInfo=[]
   const initial=[110,510,1040,1370,1750,2090,2470,2880,3200,3460,3720]
   const trace=now=>{
     if(document.querySelector('.arrival video')){
       window.startTime??=now
       const time=now-window.startTime
       window.framesSeen.push(time)
       const arrival=document.querySelector('.arrival video')
       if(arrival.readyState>=2)window.frameInfo=[arrival.currentTime,arrival.getVideoPlaybackQuality().totalVideoFrames,arrival.getVideoPlaybackQuality().droppedVideoFrames]
       if(time>=initial[0]&&arrival.readyState>=2){
         const c=document.createElement('canvas')
         c.width=innerWidth>700?590:240;c.height=Math.round(c.width*innerHeight/innerWidth)
         const g=c.getContext('2d')
         g.drawImage(arrival,0,0,c.width,c.height)
         ;(window.samples??=[]).push([initial.shift(),c.toDataURL('image/png')])
       }
     }else if(window.startTime)return
     requestAnimationFrame(trace)
   }
   requestAnimationFrame(trace)
 })
 return p
}
async function shot(p,name,width=1000){
 const buf=await p.screenshot({path:folder+'/'+name+'.png'})
 await sharp(buf).resize({width,withoutEnlargement:true}).png().toFile(folder+'/'+name+'-s.png')
}
async function aim(p,selector,dx,dy){
 const r=await p.locator(selector).first().boundingBox()
 await p.mouse.move(r.x+r.width*dx,r.y+dy)
 await p.waitForTimeout(370)
}
async function intro(p,mode){
 await p.goto(root,{waitUntil:'load'})
 await p.locator('.arrival').waitFor()
 await p.locator('.arrival').waitFor({state:'hidden'})
 const [frames,samples,quality]=await p.evaluate(()=>[window.framesSeen,window.samples,window.frameInfo])
 console.log(mode,'decoded',quality);assert.ok(quality[0]>3.5)
 console.log(mode,Math.round(frames.at(-1))+'ms',frames.length+' frames',samples.map(s=>s[0]))
 for(const [t,data] of samples)fs.writeFileSync(folder+'/'+mode+'-'+t+'.png',Buffer.from(data.split(',')[1],'base64'))
 await p.waitForTimeout(350)
 await shot(p,mode+'-home')
}
async function journey(p,mode){
 const progress=async n=>{
  await p.locator('.timeline ol').evaluate((el,n)=>scrollTo({top:scrollY+el.getBoundingClientRect().top+n*(el.offsetHeight+innerHeight*.56)-innerHeight*.83,behavior:'instant'}),n)
  await p.waitForTimeout(775)
  console.log(mode,n,await p.evaluate(()=>[document.querySelector('.timeline canvas').getBoundingClientRect().top,document.querySelector('.timeline [aria-current] h3')?.textContent]))
 }
 for(const n of [.18,.45,.86]){
  await progress(n)
  await shot(p,mode+'-process-'+Math.round(n*100))
 }
}
try{
 const p=await open()
 await intro(p,'desk')
 await aim(p,'.actions .primary',.58,22)
 await shot(p,'above')
 assert.equal(await p.locator('.actions .primary').evaluate(el=>getComputedStyle(el,'::after').animationPlayState),'running')
 assert.equal(await p.locator('.sphere').count(),1)
 await aim(p,'.actions .glass',.62,22)
 await shot(p,'below')
 await p.locator('.illumination').click()
 await p.waitForTimeout(290)
 await shot(p,'eclipse')
 await p.waitForTimeout(670)
 await p.locator('.audio').click()
 await p.waitForTimeout(780)
 await shot(p,'switches')
 assert.equal(await p.locator('.audio').getAttribute('aria-pressed'),'true')
 await aim(p,'.actions .primary',.48,22)
 await shot(p,'above-light')
 await p.locator('.illumination').click()
 await p.waitForTimeout(970)
 await p.locator('.actions .glass').click()
 await p.waitForTimeout(1300)
 await shot(p,'work')
 await journey(p,'desk')
 await p.goto(root+'work/iris')
 await p.waitForTimeout(220)
 await shot(p,'iris-reveal')
 await p.waitForTimeout(950)
 await shot(p,'iris')
 assert.equal(await p.locator('.frosted-frame').count(),0)
 await p.goto(root)
 await p.waitForTimeout(550)
 assert.equal(await p.locator('.arrival').count(),0)
 console.log('Return visit with saved preferences OK')
 await p.close()
 const m=await open(true)
 await intro(m,'phone')
 await m.locator('.illumination').tap()
 await m.waitForTimeout(930)
 await shot(m,'day-mobile')
 await m.locator('.illumination').tap()
 await m.waitForTimeout(930)
 await journey(m,'phone')
 await m.emulateMedia({reducedMotion:'reduce'})
 await m.goto(root+'?intro=1')
 await m.waitForTimeout(600)
 assert.equal(await m.locator('.arrival').count(),0)
 assert.equal(await m.locator('.pointer-echo').count(),0)
 for(const [width,height] of [[320,568],[360,740],[375,812],[390,844],[430,931],[768,1024],[903,702],[911,744],[940,705],[1024,768],[1100,750],[1165,788],[1280,737],[800,375],[1366,768],[1920,1080]]){
   await m.setViewportSize({width,height})
   const data=await m.evaluate(()=>{
    const rect=s=>document.querySelector(s).getBoundingClientRect()
    return {overflow:document.documentElement.scrollWidth-innerWidth,logo:rect('.mast .monogram').right,nav:rect('.nav').left,overlap:rect('.nav').right-rect('.tools').left,space:rect('.tools').left-rect('.mast .monogram').right}
   })
   if(data.overflow>0||data.overlap>0||data.space<0||data.nav&&data.logo>data.nav)errors.push({width,...data})
 }
 console.log('Errors',errors)
 assert.deepEqual(errors,[])
 await m.close()
}finally{await b.close();server.close();server.closeAllConnections();await app.close()}
