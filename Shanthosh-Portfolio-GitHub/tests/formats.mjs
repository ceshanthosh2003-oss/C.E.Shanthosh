// Exercise the real importer in a separate temporary directory. The portfolio's
// library stays untouched. The browser sees these fixtures only in this test.
import {chromium} from 'playwright-core'
import fs from 'node:fs'
import path from 'node:path'
import {createRequire} from 'node:module'
import ts from 'typescript'
import assert from 'node:assert/strict'

const base='http://localhost:3030'
const dest=path.resolve('tmp')
fs.mkdirSync(dest,{recursive:true})
const session=fs.mkdtempSync(path.join(dest,'formats-'))
const compile=file=>new Function('exports','require','process',
  ts.transpile(fs.readFileSync(file,'utf8'),{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS}))
const require=createRequire(import.meta.url)
const api={},films={}
compile('app/films.ts')(films)
compile('app/api/library/route.ts')(api,key=>key==='../../films'?films:require(key),{
  env:{LOCAL_FILM_STUDIO:'1'},cwd:()=>session
})
const uploaded=[]
for(const [name,orientation] of [['wide','landscape'],['tall','portrait']]){
 const body=fs.readFileSync('public/arrival-'+name+'.mp4')
 const info={title:'Check '+orientation,client:'Test',year:'2026',role:'Editor',summary:'',credits:'',tags:['Editing'],visible:true,frame:.8}
 const r=await api.POST(new Request(base+'/api/library',{method:'POST',headers:{host:'localhost:3030',origin:base,'x-studio':'local','x-film':encodeURIComponent(JSON.stringify(info)),'content-type':'video/mp4','content-length':String(body.length)},body}))
 const data=await r.json()
 assert.equal(r.status,201,data.message)
 assert.equal(data.film.orientation,orientation)
 uploaded.push(data.film)
}
const b=await chromium.launch({channel:'chrome'})
try {
 for (const viewport of [{width:390,height:844},{width:1440,height:900}]){
  const p=await b.newPage({viewport,reducedMotion:'reduce'})
  p.setDefaultTimeout(5800)
  await p.route('**/api/library*',async route=>{
    const q=new URL(route.request().url()).searchParams
    if(!q.has('id'))return route.fulfill({json:{films:uploaded}})
    const f=uploaded.find(it=>it.id===q.get('id'))
    const asset=q.get('asset')==='poster'?f.id+'-'+f.posterKey+'.webp':f.id+'.mp4'
    await route.fulfill({path:path.join(session,'.local-films',asset)})
  })
  await p.goto(base+'/#work')
  for(const [type,total,aspect] of [['landscape',4,16/9],['portrait',6,9/16]]){
    const tile=p.locator('.'+type+' .work-tile')
    await tile.waitFor()
    assert.equal(await p.locator('.'+type+' .blank-frame').count(),total-1)
    const box=await tile.locator('.tile-window').boundingBox()
    assert.ok(Math.abs(box.width/box.height-aspect)<.01)
    await tile.click()
    const poster=await p.locator('.case-poster').boundingBox()
    assert.ok(Math.abs(poster.width/poster.height-aspect)<.01,JSON.stringify(poster))
    await p.locator('.case-poster').click()
    await p.waitForFunction(()=>document.querySelector('.case video')?.currentTime>0)
    const video=await p.locator('.case video').boundingBox()
    assert.ok(Math.abs(video.width/video.height-aspect)<.01,JSON.stringify(video))
    await p.keyboard.press('Escape')
    await p.locator('.project-dialog').waitFor({state:'hidden'})
  }
  console.log('Both imports, covers, playback and framing passed',viewport)
  await p.close()
 }
}finally {await b.close()}
