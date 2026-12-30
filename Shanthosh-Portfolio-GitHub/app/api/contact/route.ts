import {validateEnquiry} from '../../enquiry'

const buckets=new Map<string,{end:number,n:number}>()
function reply(message:string,status:number){
  return Response.json({message},{status,headers:{'Cache-Control':'no-store'}})
}
function configured(){
  return Boolean(process.env.RESEND_API_KEY && process.env.CONTACT_TO && process.env.CONTACT_FROM &&
    process.env.TURNSTILE_SITE_KEY && process.env.TURNSTILE_SECRET)
}

export async function GET(){
  return Response.json({siteKey:configured()?process.env.TURNSTILE_SITE_KEY:''},{headers:{'Cache-Control':'no-store'}})
}
export async function POST(req:Request){
  const url=new URL(req.url)
  const origin=req.headers.get('origin')
  if(origin && origin!==url.origin)return reply('Invalid request origin.',403)
  if(req.headers.get('content-type')?.split(';')[0]!=='application/json')return reply('Expected JSON.',415)
  if(Number(req.headers.get('content-length'))>24000)return reply('Enquiry too long.',413)
  const now=Date.now()
  for(const [id,b] of buckets)if(b.end<=now)buckets.delete(id)
  const key=(process.env.VERCEL?req.headers.get('x-vercel-forwarded-for'):null)?.slice(0,64)||'local'
  const bucket=buckets.get(key)||{end:now+60000,n:0}
  if(++bucket.n>6||buckets.size>5000)return reply('Please wait a minute before trying again.',429)
  buckets.set(key,bucket)
  const reader=req.body?.getReader()
  const decoder=new TextDecoder()
  let raw='',bytes=0
  if(!reader)return reply('Missing enquiry.',400)
  try {
    while(true){
      const {done,value}=await reader.read()
      if(done)break
      bytes+=value.byteLength
      if(bytes>24000){await reader.cancel();return reply('Enquiry too long.',413)}
      raw+=decoder.decode(value,{stream:true})
    }
    raw+=decoder.decode()
  }catch{return reply('Unable to read the enquiry.',400)}
  const data=validateEnquiry(raw)
  if(!data)return reply('Check your name, email, enquiry type and message.',400)
  if(!configured())return reply('Email delivery is not configured. Your draft is still here.',503)
  if(!data.token)return reply('Complete the verification and try again.',400)
  try{
    const check=await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify',{
      method:'POST',body:new URLSearchParams({secret:process.env.TURNSTILE_SECRET!,response:data.token}),signal:AbortSignal.timeout(6500)
    })
    const proof=await check.json()
    if(!check.ok||proof.success!==true||proof.hostname!==url.hostname||proof.action!=='contact')
      return reply('Verification failed. Please try again.',403)
    const sent=await fetch('https://api.resend.com/emails',{
      method:'POST',headers:{Authorization:'Bearer '+process.env.RESEND_API_KEY,'Content-Type':'application/json'},
      body:JSON.stringify({from:process.env.CONTACT_FROM,to:[process.env.CONTACT_TO],reply_to:data.email,
        subject:'Portfolio enquiry · '+data.type,
        text:[data.name,data.company,data.email,'',data.message].join('\n')}),
      signal:AbortSignal.timeout(8500)
    })
    if(sent.ok && (await sent.json()).id)return reply('Your enquiry was accepted for delivery.',200)
  }catch{}
  return reply('Delivery could not be confirmed. Keep your draft or use direct email.',502)
}
