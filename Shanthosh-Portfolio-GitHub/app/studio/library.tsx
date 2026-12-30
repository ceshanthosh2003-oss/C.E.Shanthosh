'use client'
import {useState,useEffect,useRef} from 'react'
import {asset,disciplines,durationLabel,library,localHost,maxUpload,type ClientFilm,type FilmInfo} from '../films'
import {Icon} from '../symbols'

function blank():FilmInfo{
  return {title:'',client:'',role:'',year:String(new Date().getFullYear()),summary:'',credits:'',visible:true,tags:[],frame:0}
}
const full=(n:number)=>Math.floor(n/60)+':'+String(Math.floor(n%60)).padStart(2,'0')+'.'+Math.floor(n*10)%10
export default function Library(){
  const [items,setItems]=useState<ClientFilm[]>([])
  const [editing,edit]=useState<ClientFilm|null>(null)
  const [adding,add]=useState(false)
  const [file,fileSet]=useState<File>()
  const [url,src]=useState('')
  const [duration,setDuration]=useState(0)
  const [form,update]=useState<FilmInfo>(blank)
  const [notice,tell]=useState('')
  const [error,warn]=useState('')
  const [busy,wait]=useState(false)
  const [drag,hover]=useState(false)
  const [percent,progress]=useState(0)
  const [loaded,ready]=useState(false)
  const input=useRef<HTMLInputElement>(null)
  const player=useRef<HTMLVideoElement>(null)
  const [removing,remove]=useState<ClientFilm>()
  const prompt=useRef<HTMLDialogElement>(null)
  const sending=useRef<XMLHttpRequest|null>(null)
  const open=editing!==null||adding
  useEffect(()=>{
    if(!localHost()){warn('Open the studio on localhost.');return}
    library(true).then(list=>{setItems(list);ready(true);add(list.length===0||location.hash==='#add')}).catch(e=>warn(e.message))
    return ()=>sending.current?.abort()
  },[])
  useEffect(()=>{
    if(!file)return
    const link=URL.createObjectURL(file)
    src(link)
    return ()=>URL.revokeObjectURL(link)
  },[file])
  function reset(item?:ClientFilm,show=false){
    if(input.current)input.current.value=''
    if(location.hash)history.replaceState(null,'',location.pathname)
    tell('');warn('');edit(item||null);add(show);fileSet(undefined);setDuration(0)
    src(item?asset(item,'video'):'')
    update(item?{...item}:blank())
    window.scrollTo({top:0,behavior:'instant'})
  }
  function choose(f?:File){
    if(!f||busy)return
    if(!['video/mp4','video/webm'].includes(f.type)||f.size<20||f.size>maxUpload){warn('Choose an MP4 or WebM video up to 1 GB.');return}
    fileSet(f);warn('');setDuration(0)
    update(old=>({...old,title:old.title||f.name.replace(/\.\w+$/,'').replace(/[_-]+/g,' ').slice(0,90),frame:0}))
  }
  function field(key:'title'|'client'|'year'|'role'|'summary'|'credits',maxLength:number){
    return {maxLength,value:form[key],onChange:(e:React.ChangeEvent<HTMLInputElement|HTMLTextAreaElement>)=>update({...form,[key]:e.target.value})}
  }
  function scrub(value:number){
    if(player.current){player.current.pause();player.current.currentTime=value}
    update(prev=>({...prev,frame:value}))
  }
  function save(e:React.FormEvent<HTMLFormElement>){
    e.preventDefault()
    if(busy)return
    if(!duration||(!editing&&!file)){warn('Choose a playable video first.');return}
    if(!form.tags.length){warn('Choose one or more disciplines.');return}
    const header=encodeURIComponent(JSON.stringify(form))
    if(header.length>12000){warn('Shorten the project notes before saving.');return}
    const req=sending.current=new XMLHttpRequest()
    req.open(editing?'PATCH':'POST','/api/library'+(editing?'?id='+editing.id:''))
    req.setRequestHeader('X-Studio','local')
    req.setRequestHeader('X-Film',header)
    if(file)req.setRequestHeader('Content-Type',file.type)
    wait(true);progress(0);warn('')
    req.upload.onprogress=e=>{if(e.lengthComputable)progress(Math.round(e.loaded/e.total*100))}
    req.onloadend=()=>{wait(false);sending.current=null}
    req.onerror=()=>warn('Connection lost. Your details are still here.')
    req.onabort=()=>warn('Upload cancelled.')
    req.onload=()=>{
      let body
      try{body=JSON.parse(req.responseText)}catch{warn('The server could not save this video. Try again.');return}
      if(!body.film){warn(body.message||'Unable to save.');return}
      const f:ClientFilm=body.film
      setItems(prev=>editing?prev.map(x=>x.id===f.id?f:x):[f,...prev])
      reset()
      try{sessionStorage.setItem('ces-filter','All work')}catch{}
      tell(f.title+(f.visible?' is now in your local portfolio.':' was saved as a draft.'))
    }
    req.send(file||null)
  }
  async function archive(){
    if(!removing||busy)return
    wait(true)
    try{
      const r=await fetch('/api/library?id='+removing.id,{method:'DELETE',headers:{'X-Studio':'local'}})
      if(!r.ok)throw Error()
      setItems(prev=>prev.filter(f=>f.id!==removing.id))
      tell('Film archived. The video file is still on this computer.')
    }catch{warn('Could not archive the film. Please retry.')}
    finally{wait(false);prompt.current?.close();remove(undefined)}
  }
  return <main className="studio">
    <header className="studio-nav"><a href="/#work" className="monogram" aria-label="C.E. Shanthosh home"/>
      <span className="local-flag">Local studio</span>
      <a className="cta glass" href="/#work"><Icon name="back" size={17}/>Back to work</a></header>
    <div className="studio-heading">
      <div><h1>{editing?'Edit film':adding&&items.length?'Add a film':'Client films'}<em>.</em></h1>
        <p>Files stay on this computer. Choose which films appear in your local portfolio.</p></div>
      {loaded&&!open&&<button className="cta primary" onClick={()=>reset(undefined,true)}><Icon name="plus"/>Add film</button>}
    </div>
    {notice&&<p className="notice" role="status">{notice} <a href="/#work">View work ↗</a></p>}
    {!loaded&&!error&&<p role="status">Opening your library…</p>}
    {open&&<form className="upload-grid" onSubmit={save}>
      <div className="media-pane">
        {!editing&&<input type="file" ref={input} accept="video/mp4,video/webm" hidden aria-label="Choose film file" onChange={e=>choose(e.target.files?.[0])}/>}
        {url?<div>
          <video key={url} ref={player} src={url} controls playsInline preload="metadata" aria-label="Client film preview"
            onLoadedMetadata={e=>{
              const n=e.currentTarget.duration
              if(!Number.isFinite(n)||n<=0){warn('No video duration found. Try an H.264 MP4.');return}
              setDuration(n);scrub(editing?editing.frame:Math.min(1,n*.25))
            }}
            onError={()=>{warn('This video cannot play here. Choose a browser-compatible MP4 or WebM.');setDuration(0)}}/>
          <div className="cover-choice">
            <label>Cover frame <strong>{full(form.frame)}</strong>
              <input type="range" min={0} max={Math.max(0,duration-.12)} step=".01" value={form.frame} disabled={busy||!duration} onChange={e=>scrub(+e.target.value)}/></label>
            <button type="button" className="text-action" disabled={busy||!duration} onClick={()=>scrub(Math.min(Math.max(0,duration-.12),player.current?.currentTime||0))}>Use current frame</button>
            {!editing&&<button type="button" className="text-action" disabled={busy} onClick={()=>{if(input.current){input.current.value='';input.current.click()}}}>Change video</button>}
          </div>
        </div>:<button type="button" className={'drop-film'+(drag?' drag':'')} onClick={()=>input.current?.click()}
          onDragOver={e=>{e.preventDefault();hover(true)}} onDragLeave={()=>hover(false)}
          onDrop={e=>{e.preventDefault();hover(false);choose(e.dataTransfer.files[0])}}>
          <Icon name="upload" size={38}/><strong>Drop a film here</strong>
          <span>MP4 or WebM · Up to 1 GB</span><span className="cta glass">Choose video</span>
        </button>}
        <p className="storage-note"><Icon name="eye" size={17}/>Videos are copied to the local film folder.</p>
      </div>
      <fieldset disabled={busy} className="metadata">
        <label className="wide">Film title<input {...field('title',90)} required placeholder="Project title"/></label>
        <label>Client<input {...field('client',80)} required placeholder="Brand or studio"/></label>
        <label>Year<input {...field('year',4)} required inputMode="numeric" pattern="(19|20)[0-9]{2}"/></label>
        <label className="wide">Your role<input {...field('role',100)} required placeholder="Director of photography, editor…"/></label>
        <fieldset className="wide tag-select"><legend>Disciplines</legend>
          <div className="chips">{disciplines.map(d=><button type="button" key={d} aria-pressed={form.tags.includes(d)} onClick={()=>{
            update({...form,tags:form.tags.includes(d)?form.tags.filter(t=>t!==d):[...form.tags,d]})
          }}>{d}</button>)}</div></fieldset>
        <label className="wide">Project notes (optional)<textarea {...field('summary',360)} rows={3} placeholder="What did you make and how did you approach it?"/></label>
        <label className="wide">Additional credits (optional)<input {...field('credits',180)} placeholder="Collaborators and their roles"/></label>
        <label className="wide choice"><input type="checkbox" checked={form.visible} onChange={e=>update({...form,visible:e.target.checked})}/>Show in local portfolio</label>
      </fieldset>
      <div className="wide actions-studio">
        {error&&<p role="alert">{error}</p>}
        {busy?<><progress max={100} value={percent}/><span role="status">{percent===100||editing?'Preparing cover…':'Copying video · '+percent+'%'}</span>
          {percent<100&&!editing&&<button type="button" className="text-action" onClick={()=>sending.current?.abort()}>Cancel upload</button>}</>:<>
          <button type="submit" className="cta primary">{editing?'Save changes':form.visible?'Add to portfolio':'Save draft'}<Icon name="arrow"/></button>
          <button type="button" className="text-action" onClick={()=>reset()}>Cancel</button>
        </>}
      </div>
    </form>}
    {!open&&error&&<p role="alert">{error}</p>}
    {!open&&loaded&&items.length===0&&<p>No client films yet. Add a video to start your library.</p>}
    {!open&&items.map(f=><article className="film-row" key={f.id}>
      <img src={asset(f,'poster')} alt=""/>
      <div><h2>{f.title}</h2><p>{f.client} · {f.year} · {durationLabel(f.duration)}</p><p>{f.role}</p></div>
      <span>{f.visible?'In portfolio':'Draft'}</span>
      <div className="row-actions">{f.visible&&<a href={'/#work/'+f.id} className="text-action">View film <Icon name="play" size={15}/></a>}
        <button className="cta glass" onClick={()=>reset(f)}>Edit</button>
        <button className="text-action" onClick={()=>{remove(f);prompt.current?.showModal()}}>Archive</button></div>
    </article>)}
    <dialog ref={prompt} className="archive" aria-label="Archive film">
      <h2>Archive this film?</h2><p>“{removing?.title}” will leave the library and portfolio. Your files stay on this computer.</p>
      <button className="cta glass" onClick={()=>prompt.current?.close()}>Cancel</button>
      <button className="cta primary" disabled={busy} onClick={archive}>Archive film</button>
    </dialog>
  </main>
}
