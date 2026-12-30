import test from 'node:test'
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
import {chromium} from 'playwright-core'
import {createServer} from 'node:http'
import next from 'next'
import fs from 'node:fs'

const offline=pathToFileURL('preview/index.html').href
const shots='tmp/tests'
fs.mkdirSync(shots,{recursive:true})

test('Opening review', {timeout:110000}, async t=>{
  const browser=await chromium.launch({channel:process.env.TEST_BROWSER || 'chrome'})
  t.after(()=>browser.close())
  const app=next({dev:false,hostname:'127.0.0.1'})
  await app.prepare()
  const server=createServer(app.getRequestHandler())
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
  t.after(async ()=>{server.close();server.closeAllConnections();await app.close()})
  const local='http://127.0.0.1:'+server.address().port+'/'
  const errors=[]
  async function open(url,options={}){
    const page=await browser.newPage({viewport:{width:1440,height:900},...options})
    page.setDefaultTimeout(6500)
    page.on('pageerror',e=>errors.push(e.message))
    page.on('request',r=>{
      if(/^https?:/.test(r.url())&&!r.url().startsWith(local))errors.push('External request to '+r.url())
    })
    await page.goto(url,{waitUntil:'load'})
    await page.evaluate(()=>document.fonts.ready)
    return page
  }
  await t.test('No candidate links, private contact data or public indexing',async()=>{
    for (const url of [local,offline]){
      const html=url===local?await (await fetch(local)).text():fs.readFileSync('preview/index.html','utf8')
      assert.match(html,/noindex/)
      assert.doesNotMatch(html,/chatgpt\.com\/|gmail\.com|linkedin\.com|GT500|Master_Plan|Insert Mobile/i)
    }
    const res=await fetch(local+'creative-dna.mp4',{headers:{Range:'bytes=0-511'}})
    assert.equal(res.status,206)
    assert.equal((await res.arrayBuffer()).byteLength,512)
  })
  for(const [mode,url] of [['Next.js',local],['offline',offline]]) {
    await t.test(mode+' intro, playback, Escape, focus, themes and motion settings',async()=>{
      const p=await open(url)
      const button=name=>p.getByRole('button',{name,exact:true})
      await button('Skip intro').waitFor()
      assert.equal(await p.locator('dialog[aria-labelledby=film-title] video').getAttribute('src'),null)
      await button('Skip intro').click()
      await button('Pause motion').click()
      await button('Resume motion').waitFor()
      const link=p.getByRole('link',{name:'Watch opening film'})
      await link.focus()
      await p.keyboard.press('Enter')
      await p.waitForFunction(()=>document.querySelector('dialog[aria-labelledby=film-title] video').currentTime>0)
      assert.equal(await p.locator('dialog[aria-labelledby=film-title]').isVisible(),true)
      await p.keyboard.press('Escape')
      await p.locator('dialog[aria-labelledby=film-title]').waitFor({state:'hidden'})
      assert.ok(await link.evaluate(el=>el===document.activeElement))
      await button('Light theme').click()
      await button('Interface sound').click()
      await p.reload()
      await button('Resume motion').waitFor()
      assert.equal(await button('Light theme').getAttribute('aria-pressed'),'true')
      assert.equal(await button('Interface sound').getAttribute('aria-pressed'),'true')
      await p.evaluate(()=>document.fonts.ready)
      await p.screenshot({path:shots+'/'+mode+'-light.png'})
      await button('Resume motion').click()
      await p.reload()
      await button('Pause motion').waitFor()
      assert.equal(await button('Skip intro').count(),0)
      await p.close()
    })
  }
  await t.test('All anchors, role profiles, disclosure controls and unsent enquiry',async()=>{
    const page=await open(offline+'#work',{reducedMotion:'reduce'})
    await page.addInitScript(()=>Object.defineProperty(navigator,'clipboard',{value:{writeText:async s=>window.copied=s}}))
    await page.reload()
    for(const name of ['Home','Work','Expertise','About','Resume','Contact']) {
      await page.locator('nav').getByText(name,{exact:true}).click()
      assert.equal(new URL(page.url()).hash,'#'+name.toLowerCase())
    }
    assert.equal(await page.locator('.sphere').count(),1)
    for (const [format,total,ratio] of [['landscape',4,16/9],['portrait',6,9/16]]) {
      const empty=page.locator('.'+format+' .blank-frame')
      assert.equal(await empty.count(),total)
      for(const tile of await empty.all()){
        const rect=await tile.boundingBox()
        assert.ok(Math.abs(rect.width/rect.height-ratio)<.01)
        assert.equal(await tile.innerHTML(),'')
      }
    }
    await page.locator('summary').nth(3).click()
    assert.equal(await page.locator('.still-frame').nth(3).evaluate(el=>getComputedStyle(el).opacity),'1')
    assert.equal(await page.locator('#expertise details[open]').count(),1)
    for(const role of await page.locator('.roles button').all()){
      await role.click()
      assert.equal(await page.locator('.profile h3').textContent(),await role.textContent())
    }
    await page.locator('input[name=name]').fill('Review')
    await page.locator('input[name=email]').fill('review@example.org')
    await page.locator('select').selectOption('Collaboration')
    await page.locator('textarea').fill('Private preview')
    await page.getByText('Copy enquiry').click()
    await page.getByText('Draft copied.',{exact:false}).waitFor()
    assert.match(await page.evaluate(()=>window.copied),/Private preview/)
    await page.close()
  })
  await t.test('Mobile, tablet, laptop, landscape, reduced motion, menu and overflow',async()=>{
    const p=await open(offline,{reducedMotion:'reduce'})
    for(const [width,height] of [[320,568],[375,667],[390,844],[430,932],[768,1024],[840,390],[1024,768],[1280,610],[1920,1080]]){
      await p.setViewportSize({width,height})
      const result=await p.evaluate(()=>({
        bottom:document.querySelector('.actions').getBoundingClientRect().bottom,
        overflow:document.documentElement.scrollWidth-innerWidth,
        name:document.querySelector('h1').innerText,
        motion:!!document.querySelector('.motion[aria-label="Pause motion"]')
      }))
      assert.equal(result.name,'C.E. SHANTHOSH')
      assert.ok(result.bottom<=height,'Actions below fold at '+width+'px')
      assert.equal(result.overflow,0,'Overflow at '+width+'px')
      assert.ok(!result.motion)
      await p.screenshot({path:shots+'/'+width+'.png'})
    }
    await p.setViewportSize({width:390,height:844})
    await p.locator('.hamburger').click()
    await p.locator('nav').getByText('Resume').click()
    assert.equal(new URL(p.url()).hash,'#resume')
    assert.equal(await p.locator('nav').isVisible(),false)
    await p.close()
  })
  await t.test('No JavaScript and no canvas',async()=>{
    const page=await open(local,{javaScriptEnabled:false})
    assert.ok(await page.locator('h1').isVisible())
    assert.equal(await page.locator('.primary').first().getAttribute('href'),'/creative-dna.mp4')
    await page.close()
    const p=await browser.newPage()
    await p.addInitScript(()=>{HTMLCanvasElement.prototype.getContext=()=>null})
    await p.goto(local)
    await p.locator('.motion').first().waitFor()
    await p.getByText('Watch opening film').click()
    await p.locator('dialog[open]').waitFor()
    await p.close()
  })
  await t.test('Hosted project links and privacy boundaries',async()=>{
    for(const id of ['iris','dna']){
      const page=await open(local+'work/'+id)
      assert.ok(await page.locator('h1.project-title').isVisible())
      assert.equal(await page.locator('.next-work').getAttribute('href'),'/work/'+(id==='iris'?'dna':'iris'))
      if(id==='dna'){
        await page.locator('.case-poster').click()
        await page.waitForFunction(()=>document.querySelector('video').currentTime>0)
      }
      await page.close()
    }
    assert.equal((await fetch(local+'work/unpublished')).status,404)
    assert.equal((await fetch(local+'films/unpublished.mp4')).status,404)
    assert.equal((await fetch(local+'cvs/Shanthosh-producer.pdf')).status,404)
    assert.deepEqual(await (await fetch(local+'api/contact')).json(),{siteKey:''})
  })
  assert.deepEqual(errors,[])
})
