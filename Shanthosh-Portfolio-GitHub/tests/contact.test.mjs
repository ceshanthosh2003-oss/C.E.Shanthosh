import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import ts from 'typescript'

// Run the actual API with isolated configuration, fresh rate limits and no network.
const compile=file=>new Function('exports','require','process','fetch',
  ts.transpile(readFileSync(file,'utf8'),{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS}))
const check={}
compile('app/enquiry.ts')(check)
const route=compile('app/api/contact/route.ts')
const request={name:'Review',type:'Collaboration',email:'review@example.org',message:'Please send the outline.',token:'test'}
function mock({enabled=true,verified=true,accepted=true}={}){
  const env=enabled?{RESEND_API_KEY:'test',CONTACT_TO:'recipient@example.org',CONTACT_FROM:'portfolio@example.org',TURNSTILE_SITE_KEY:'site',TURNSTILE_SECRET:'secret'}:{}
  const api={},mails=[]
  route(api,()=>check,{env},async (url,init)=>{
    if(url.startsWith('https://challenges.cloudflare.com/'))
      return Response.json({success:verified,action:'contact',hostname:'portfolio.example.org'})
    if(url!=='https://api.resend.com/emails')throw Error('Unexpected endpoint')
    mails.push(JSON.parse(init.body))
    return Response.json(accepted?{id:'mock-id'}:{error:'rejected'},{status:accepted?200:502})
  })
  return {mails,get:api.GET,post:(data=request,headers={})=>api.POST(new Request('https://portfolio.example.org/api/contact',{
    method:'POST',headers:{'content-type':'application/json',...headers},body:JSON.stringify(data)
  }))}
}
test('Delivery disabled without configuration',async()=>{
  const app=mock({enabled:false})
  assert.deepEqual(await (await app.get()).json(),{siteKey:''})
  assert.equal((await app.post()).status,503)
  assert.equal(app.mails.length,0)
})
test('Invalid form, hidden field, request size, origin and challenge block sending',async()=>{
  const app=mock()
  for(const bad of [{type:'Other'},{message:' '},{email:'a@bad'},{website:'robot'},{token:''}]){
    assert.equal((await app.post({...request,...bad})).status,400)
  }
  assert.equal((await app.post(request,{origin:'https://example.net'})).status,403)
  assert.equal((await app.post({...request,message:'x'.repeat(24001)})).status,413)
  assert.equal(app.mails.length,0)
  const refused=mock({verified:false})
  assert.equal((await refused.post()).status,403)
  assert.equal(refused.mails.length,0)
})
test('Only accepted delivery succeeds and the address comes from server configuration',async()=>{
  const app=mock()
  assert.deepEqual(await (await app.get()).json(),{siteKey:'site'})
  const r=await app.post({...request,to:'ignored@example.org'})
  assert.equal(r.status,200)
  assert.equal(app.mails.length,1)
  assert.equal(app.mails[0].reply_to,request.email)
  assert.deepEqual(app.mails[0].to,['recipient@example.org'])
  assert.ok(app.mails[0].text.includes(request.message))
  assert.equal((await mock({accepted:false}).post()).status,502)
})
test('Repeated requests are throttled',async()=>{
  const app=mock()
  for(let i=0;i<6;i++)await app.post()
  assert.equal((await app.post()).status,429)
  assert.equal(app.mails.length,6)
})
