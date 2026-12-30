import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import sharp from 'sharp'
import {mkdirSync} from 'node:fs'
const root=process.env.REVIEW_URL||'http://localhost:3030/'
const dir='tmp/motion/'
mkdirSync(dir,{recursive:true})
const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
const errors=[]
const shot=async(p,name)=>{
 const frame=await p.screenshot({path:dir+name+'-full.png'})
 await sharp(frame).resize({width:900,withoutEnlargement:true}).png().toFile(dir+name+'.png')
}
async function jump(p,section){
 await p.locator('#'+section).evaluate(el=>window.scrollTo({top:el.getBoundingClientRect().top+scrollY,behavior:'instant'}))
 await p.waitForTimeout(770)
}
const open=async(mobile=false,reduce=false)=>{
 const p=await b.newPage({viewport:mobile?{width:390,height:844}:{width:1440,height:900},hasTouch:mobile,isMobile:mobile,reducedMotion:reduce?'reduce':'no-preference'})
 p.on('pageerror',e=>errors.push(e.message))
 await p.goto(root+'#home')
 await p.waitForSelector('.switches[data-alive]',{state:'attached',timeout:7000})
 return p
}
try{
 const p=await open()
 const disk=p.locator('.horizon video')
 assert.equal(await disk.count(),0)
 const ghost=p.locator('.pointer-echo')
 await p.evaluate(()=>{
  // Sample on the draw frame. Reading after mouse.move returns can miss
  // the entire trail on a slower browser driver.
  window.trace=[]
  function sample(){
   const c=document.querySelector('.pointer-echo')
   if(c&&c.getContext('2d').getImageData(0,0,c.width,c.height).data.some((v,i)=>i%4===3&&v)){
    window.trace=[getComputedStyle(c).pointerEvents,c.width];return
   }
   requestAnimationFrame(sample)
  }
  requestAnimationFrame(sample)
 })
 await p.mouse.move(400,158)
 await p.mouse.move(511,151,{steps:10})
 await p.waitForFunction(()=>window.trace.length>0,null,{timeout:2200})
 const trace=await p.evaluate(()=>window.trace)
 console.log('Pointer trace',trace)
 assert.equal(trace[0],'none')
 await p.waitForTimeout(260)
 assert.equal(await ghost.count(),0)
 await jump(p,'work')
 await p.waitForFunction(()=>document.querySelector('.horizon video')?.currentTime>.3,null,{timeout:6000})
 assert.ok(await disk.evaluate(v=>v.currentSrc.endsWith('/horizon.mp4')))
 await shot(p,'work')
 await p.getByLabel('Pause background animation').click({timeout:3000})
 await p.waitForFunction(()=>document.querySelector('.horizon video').paused)
 await p.getByLabel('Play background animation').click({timeout:3000})
 await p.waitForFunction(()=>!document.querySelector('.horizon video').paused)
 await p.locator('.illumination').click()
 await p.waitForTimeout(1140)
 await shot(p,'work-light')
 await jump(p,'expertise')
 assert.ok(await disk.evaluate(v=>v.paused))
 await p.locator('.illumination').click()
 await p.waitForTimeout(1120)
 await jump(p,'expertise')
 const topic=p.locator('.expertise summary').nth(1)
 await topic.hover()
 await topic.hover({position:{x:45,y:20}})
 await p.waitForSelector('.expertise details[data-lit]',{timeout:2700})
 await p.waitForTimeout(410)
 await shot(p,'expertise')
 assert.equal(await p.locator('.expertise details[data-lit]').count(),1)
 await p.locator('.expertise summary').nth(1).click()
 await p.waitForTimeout(640)
 assert.equal(await p.locator('.still-frame').nth(1).evaluate(el=>getComputedStyle(el).opacity),'1')
 for(const section of ['about','resume','contact']){
   await jump(p,section)
   if(section==='resume')await p.waitForFunction(()=>document.querySelector('.scene-water video')?.currentTime>.1,null,{timeout:6500})
   const canvas=p.locator('#'+section+' .scene canvas')
   const a=await canvas.evaluate(c=>c.toDataURL())
   await p.waitForTimeout(250)
   assert.ok(await canvas.evaluate((c,a)=>c.toDataURL()!==a,a))
   await shot(p,section)
 }
 await jump(p,'home')
 await p.getByLabel('Pause motion',{exact:true}).click()
 await jump(p,'about')
 assert.ok(await disk.evaluate(v=>v.paused))
 await p.mouse.move(548,400,{steps:8})
 assert.equal(await ghost.count(),0)
 await p.close()
 for(const mobile of [true,false]){
  const m=await open(mobile,!mobile)
  await jump(m,'work')
  if(mobile){
    await m.waitForFunction(()=>document.querySelector('.horizon video')?.currentTime>.3,null,{timeout:8000})
    assert.ok(await m.locator('.horizon video').evaluate(v=>v.currentSrc.endsWith('/horizon-small.mp4')))
    await shot(m,'work-phone')
    await m.locator('.sky-control').tap({timeout:3000})
    assert.ok(await m.locator('.horizon video').evaluate(v=>v.paused))
    assert.equal(await m.locator('.pointer-echo').count(),0)
    await m.locator('.illumination').tap()
    await m.waitForTimeout(1120)
    await shot(m,'work-phone-light')
    await jump(m,'expertise')
    await shot(m,'expertise-phone')
  }else{
    assert.equal(await m.locator('.horizon video').count(),0)
    await m.mouse.move(600,400,{steps:8})
    assert.equal(await m.locator('.pointer-echo').count(),0)
    await jump(m,'contact')
    const gesture=m.locator('.scene-light canvas')
    const still=await gesture.evaluate(c=>c.toDataURL())
    await m.locator('input[name=name]').focus()
    await m.waitForFunction(source=>document.querySelector('.scene-light canvas').toDataURL()!==source,still,{timeout:2000})
    await m.locator('input[name=email]').focus()
    await m.waitForFunction(source=>document.querySelector('.scene-light canvas').toDataURL()===source,still,{timeout:2000})
  }
  for(const [width,height] of [[320,568],[375,812],[430,932],[740,412],[768,1024],[820,1180],[1024,768],[1440,900],[1920,1080]]){
    await m.setViewportSize({width,height})
    const layout=await m.evaluate(()=>[document.documentElement.scrollWidth-innerWidth,document.querySelector('.story').getBoundingClientRect().bottom-document.querySelector('#about').getBoundingClientRect().bottom])
    if(!mobile&&width===768){await jump(m,'about');await shot(m,'about-tablet')}
    if(layout.some(x=>x>0))errors.push([width,layout])
  }
  await m.close()
 }
 assert.deepEqual(errors,[])
 const direct=await b.newPage({viewport:{width:525,height:526}})
 await direct.goto(root+'#work')
 await direct.locator('.switches[data-alive]').waitFor({timeout:6000})
 await direct.waitForFunction(()=>document.querySelector('.horizon video')?.currentTime>.4,null,{timeout:7000})
 const y=await direct.locator('#work').evaluate(el=>el.getBoundingClientRect().top)
 console.log('Work direct link position',y)
 assert.ok(Math.abs(y)<3)
 await direct.close()
 console.log('Work loop, visibility, ghost, pause, reduced motion, hover, touch and reflow OK')
}finally{await b.close()}
