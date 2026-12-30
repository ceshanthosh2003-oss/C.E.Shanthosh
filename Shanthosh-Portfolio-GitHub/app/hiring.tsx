'use client'
import {useEffect,useRef,useState} from 'react'
import {Stage} from './stage'
import {Icon} from './symbols'
import {roles,navigate,profileEmail} from './catalogue'
import {enquiryTypes} from './enquiry'

export function Profiles({index,setIndex,select}:{index:number,setIndex:(i:number)=>void,select:(f:string)=>void}){
  const role=roles[index]
  return <section className="chapter columns resume" id="resume" aria-labelledby="resume-heading">
    <Stage kind="water"/>
    <div>
      <h2 id="resume-heading">Experience<em>.</em></h2>
      <div className="roles" role="group" aria-label="Choose a role">
        {roles.map((r,i)=><button key={r.id} aria-pressed={index===i} onClick={()=>setIndex(i)}>{r.title}<Icon name="arrow" size={18}/></button>)}
      </div>
    </div>
    <article className="profile" aria-live="polite" aria-atomic="true">
      <p className="caption byline">C.E. Shanthosh <span>Role profile</span></p>
      <h3>{role.title}</h3>
      <p>{role.bio}</p>
      <h4>{index<2?'Focus':'Tools'}</h4><p>{role.focus}</p>
      <h4>Education</h4><p>Bachelor of Commerce, Manonmaniam Sundaranar University. Creative training at IMAGE Creative Education, Chennai.</p>
      <div className="profile-actions">
        <button className="text-action" onClick={()=>window.print()}>Print role profile <Icon name="print" size={17}/></button>
      </div>
      <div className="profile-actions">
        <button className="text-action" onClick={()=>{select(role.filter);navigate('work')}}>Related work<Icon name="arrow" size={16}/></button>
        <a className="text-action" href="#contact">Contact<Icon name="angle" size={16}/></a>
      </div>
    </article>
  </section>
}

type Challenge={render:(node:HTMLElement,opts:object)=>string,reset:(id:string)=>void,remove:(id:string)=>void}
declare global {interface Window{turnstile?:Challenge}}

export function Contact({message,setMessage}:{message:string,setMessage:(s:string)=>void}){
  const [status,setStatus]=useState('')
  const [manual,setManual]=useState('')
  const [token,verify]=useState('')
  const [live,enable]=useState(false)
  const [busy,sending]=useState(false)
  const [intent,start]=useState(false)
  const widget=useRef<HTMLDivElement>(null)
  const challenge=useRef('')
  const lock=useRef(false)
  const form=useRef<HTMLFormElement>(null)
  useEffect(()=>{
    if(!intent||location.protocol==='file:')return
    let alive=true
    const script=document.createElement('script')
    fetch('/api/contact').then(r=>r.json()).then(({siteKey})=>{
      if(!alive||!siteKey)return
      enable(true)
      script.src='https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'
      const fail=()=>{verify('');setStatus('Verification unavailable. You can still copy your enquiry.')}
      script.onerror=fail
      script.onload=()=>{
        if(!alive||!widget.current||!window.turnstile)return
        challenge.current=window.turnstile.render(widget.current,{sitekey:siteKey,action:'contact',size:'flexible',callback:verify,'expired-callback':()=>verify(''),'error-callback':fail})
      }
      document.head.appendChild(script)
    }).catch(()=>{})
    return ()=>{alive=false;script.remove();if(challenge.current)window.turnstile?.remove(challenge.current)}
  },[intent])
  useEffect(()=>{
    if(message&&form.current&&document.activeElement?.tagName!=='TEXTAREA'){
      const field=form.current.elements.namedItem('type') as HTMLSelectElement
      if(field&&!field.value)field.value='Freelance project'
      setStatus('');setManual('')
    }
  },[message])
  function content(){
    const data=new FormData(form.current!)
    const body=/^Hi Shanthosh,/i.test(message.trim())?message:'Hi Shanthosh,\n\n'+message
    return [data.get('type'),'',body,'',data.get('name'),data.get('company'),data.get('email')].filter((s,i)=>i!==5||s).join('\n')
  }
  async function copy(){
    if(!form.current?.reportValidity())return
    if(!message.trim()){setStatus('Enter your message.');return}
    const text=content()
    try{await navigator.clipboard.writeText(text);setStatus('Draft copied. No message was sent.')}
    catch{setManual(text);setStatus('Select and copy the draft below.')}
  }
  async function submit(e:React.FormEvent<HTMLFormElement>){
    e.preventDefault()
    if(lock.current)return
    if(!message.trim()){setStatus('Enter your message.');return}
    if(!live){
      if(profileEmail)location.href='mailto:'+profileEmail+'?subject=Portfolio%20enquiry&body='+encodeURIComponent(content())
      else await copy()
      return
    }
    if(!token){setStatus('Complete verification before sending.');return}
    const values=Object.fromEntries(new FormData(e.currentTarget))
    lock.current=true;sending(true);setStatus('Sending…')
    try{
      const res=await fetch('/api/contact',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...values,token}),signal:AbortSignal.timeout(18000)})
      const result=await res.json()
      if(res.ok){form.current?.reset();setMessage('');setManual('')}
      setStatus(result.message)
    }catch{setStatus('Delivery could not be confirmed. Your message is still here.')}
    finally{lock.current=false;sending(false);verify('');if(challenge.current)window.turnstile?.reset(challenge.current)}
  }
  return <section id="contact" className="chapter columns contact" aria-labelledby="contact-heading">
    <div className="contact-intro">
      <Stage kind="light"/>
      <h2 id="contact-heading">Let’s make a film<em>.</em></h2>
      <p>What’s the first thing you want people to feel? Tell me about the film, where it will play and when you need it.</p>
      {profileEmail&&<a className="text-action" href={'mailto:'+profileEmail}>{profileEmail} <Icon name="angle" size={18}/></a>}
      <p className="draft">{live?'Spam verification runs through Cloudflare. Sending shares your enquiry with the email service.':profileEmail?'Open a draft in your email app to review and send it.':'Copy your draft to keep it on your device. This form does not send email.'}</p>
    </div>
    <form ref={form} onFocus={()=>start(true)} onInput={()=>{setStatus('');setManual('')}} onSubmit={submit}>
      <label>Name<input required name="name" autoComplete="name" maxLength={100} pattern=".*\S.*" readOnly={busy}/></label>
      <label>Email<input required type="email" name="email" autoComplete="email" maxLength={254} readOnly={busy}/></label>
      <label>Company (optional)<input name="company" autoComplete="organization" maxLength={120} readOnly={busy}/></label>
      <label>Enquiry type<select name="type" required defaultValue="" disabled={busy}>
        <option value="" disabled>Choose a type</option>
        {enquiryTypes.map(x=><option key={x}>{x}</option>)}
      </select></label>
      <input className="sr" tabIndex={-1} name="website" autoComplete="off" aria-hidden/>
      <label className="wide">Message<textarea name="message" value={message} onChange={e=>setMessage(e.target.value)} readOnly={busy} required rows={5} maxLength={4000}/></label>
      <div className="wide">
        <div ref={widget}/>
        <button className="cta primary" disabled={busy} type="submit"><Icon name={live||profileEmail?'arrow':'copy'} size={18}/>{live?(busy?'Sending…':'Send enquiry'):profileEmail?'Open email draft':'Copy enquiry'}</button>
        {(live||profileEmail)&&<button type="button" className="text-action" onClick={copy}>Copy enquiry</button>}
        <p role="status">{status}</p>
      </div>
      {manual&&<label className="wide">Enquiry draft<textarea readOnly value={manual} rows={7} onFocus={e=>e.target.select()}/></label>}
    </form>
  </section>
}
