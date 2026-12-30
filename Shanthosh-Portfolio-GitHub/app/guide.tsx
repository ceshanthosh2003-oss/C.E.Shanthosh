'use client'
import {useState,useRef,useEffect} from 'react'
import {roles,projects,projectLink,type Project,navigate,pipeline,poster} from './catalogue'
import {Icon} from './symbols'

const intents=[
  /producer|production|director(?! of photography)|budget|storyboard|crew/,
  /cinema|camera|shoot|lens|director of photography|lighting|\bdop\b/,
  /edit|premiere|resolve|final cut|grading|video/,
  /motion|after effects|animat|title|logo|graphics/,
  /3d|cgi|blender|maya|render|model|texture|vfx/
]
const prompts=['Show me motion graphics work','What is your production experience?','Which resume fits my vacancy?']
const workflows=[
  ['Product','Set the hero angle, sketch the opening silhouette and plan a slow rotation. Start with a broad soft light and add a narrow edge light to separate materials. Check topology under a clay shader, then composite reflections, label detail and a final product hold.'],
  ['Night exterior','Block the path and lamp positions on a storyboard. Shoot or render a neutral lighting pass, then add a warm practical light and cool ambient fill. Match the reflections to the camera motion before adding mist and grading the final shot.'],
  ['Brand motion','Sketch the transition from a shape to the finished mark. Block the timing in grayscale, then add material highlights and camera movement. Composite the type and check the final hold in wide and vertical formats.']
]

export function Guide({clients,compact,onOpen,role,brief,select}:{
  clients:Project[],compact:boolean,onOpen:()=>void,role:(i:number)=>void,brief:(s:string)=>void,select:(s:string)=>void
}){
  const dialog=useRef<HTMLDialogElement>(null)
  const [mode,setMode]=useState('Explore')
  const [query,setQuery]=useState('')
  const [q,ask]=useState('')
  const [picked,pick]=useState(0)
  const [mood,setMood]=useState(0)
  const [draft,setDraft]=useState('')
  const [fields,update]=useState(['','','',''])
  const [expanded,expand]=useState(false)
  const close=()=>dialog.current?.close()
  const show=()=>{onOpen();dialog.current?.showModal();dialog.current?.scrollTo(0,0);setMode('Explore')}
  const choose=(i:number)=>{pick(i);setMode('Hiring')}
  const answer=(s:string)=>{
    setQuery(s);ask(s.toLowerCase().trim())
    if(/vacancy|which resume|recruit|hiring|\bcv\b|resume|résumé/.test(s.toLowerCase()))choose(Math.max(0,intents.findIndex(exp=>exp.test(s.toLowerCase()))))
    else if(/brief|project request|quote|freelance/.test(s.toLowerCase()))setMode('Brief')
    else if(/workflow|creative lab/.test(s.toLowerCase()))setMode('Lab')
  }
  const idx=intents.findIndex(exp=>exp.test(q))
  const matches=[...clients,...projects].filter(p=>{
    const words=[p.title,p.clientFilm?.client,p.clientFilm?.role].filter(Boolean).map(t=>t!.toLowerCase())
    if(q.length>1&&words.some(t=>q.includes(t)||t.includes(q)))return true
    if(/client|commission/.test(q)&&!p.clientFilm)return false
    return idx>=0?p.tags.includes(roles[idx].filter):/reel|work|film|project|client|commission/.test(q)
  })
  const about=/background|experience|bio|based|location|who is|where/.test(q)
  const unknown=/rate|price|cost|available|availability|salary|notice period|phone|revenue|years|when /.test(q)
  const profile=roles[picked]
  const [title,platform,due,budget]=fields
  function view(i:number){close();role(i);navigate('resume')}
  function work(i:number){close();select(roles[i].filter);navigate('work')}
  useEffect(()=>{
    function launch(){show();choose(0)}
    window.addEventListener('recruiter',launch)
    return ()=>window.removeEventListener('recruiter',launch)
  })
  return <>
    <button className={'guide-launch'+(compact?' floating':'')} aria-haspopup="dialog" onClick={show} aria-label="Ask Shanthosh"><Icon name="chat" size={20}/><span>Ask Shanthosh</span></button>
    <dialog ref={dialog} className="guide" aria-labelledby="guide-heading">
      <header><div><p className="caption">Portfolio guide</p><h2 id="guide-heading">Ask Shanthosh</h2></div>
        <button className="circle" autoFocus onClick={close} aria-label="Close guide"><Icon name="close"/></button></header>
      <p className="disclosure">Find a film, explore my experience or put a brief together. Your questions stay on this device.</p>
      <div className="chips modes" role="group" aria-label="Guide mode">{['Explore','Hiring','Brief','Lab'].map(m=><button key={m} aria-pressed={m===mode} onClick={()=>setMode(m)}>{m}</button>)}</div>
      {mode==='Explore'&&<>
        <form className="ask" onSubmit={e=>{e.preventDefault();answer(query)}}>
          <input type="search" maxLength={200} aria-label="Search the portfolio" placeholder="Ask about a role or project" value={query} onChange={e=>setQuery(e.target.value)} required/>
          <button className="circle" aria-label="Ask"><Icon name="arrow"/></button>
        </form>
        <div aria-live="polite" className="answer">
          {q&&(unknown?<p>I don’t have confirmed information on that. You can prepare a question in the enquiry form.</p>:<>
            {idx>=0?<><h3>{roles[idx].title}</h3><p>{roles[idx].bio}</p><p>{roles[idx].focus}</p>
              <button className="text-action" onClick={()=>view(idx)}>View role <Icon name="arrow" size={16}/></button>
              </>:about?<p>Shanthosh is a creative producer based in Chennai, India. His background spans agency and independent production, from planning shoots through editing and 3D.</p>:null}
            {matches.map(p=><a className="suggestion" key={p.id} href={projectLink(p)} onClick={close}><img src={poster(p)} width="86" height="52" alt=""/>{p.title}{p.clientFilm?' · '+p.clientFilm.client:''}<Icon name="arrow" size={16}/></a>)}
            {!matches.length&&idx>=0&&<p>No credited film for this role is available here yet.</p>}
            {idx<0&&!matches.length&&!about&&<p>I couldn’t match this to confirmed portfolio information. Try a discipline or prepare an enquiry.</p>}
          </>)}
        </div>
        {prompts.map(text=><button className="prompt" onClick={()=>answer(text)} key={text}>{text}<Icon name="arrow" size={18}/></button>)}
      </>}
      {mode==='Hiring'&&<>
        <label>Which role are you hiring for?<select value={picked} onChange={e=>pick(+e.target.value)}>{roles.map((r,i)=><option key={r.id} value={i}>{r.title}</option>)}</select></label>
        <div className="answer"><h3>{profile.title}</h3><p>{profile.focus}</p><p>{profile.bio}</p></div>
        <button className="prompt" onClick={()=>work(picked)}>Browse {profile.filter.toLowerCase()} work <Icon name="arrow" size={18}/></button>
        <button className="prompt" onClick={()=>view(picked)}>View printable profile <Icon name="arrow" size={18}/></button>
      </>}
      {mode==='Brief'&&<form className="brief" onSubmit={e=>{
        e.preventDefault()
        setDraft('Hi Shanthosh,\n\nI’m planning '+title.trim()+' for '+platform.trim()+'. The deadline is '+due.trim()+'.'+(budget.trim()?' My budget range is '+budget.trim()+'.':'')+'\n\nCould we discuss the scope and next steps?')
      }}>
        {['Project type','Platform','Deadline','Budget range (optional)'].map((field,i)=><label key={field}>{field}<input required={i!==3} maxLength={120} value={fields[i]} onChange={e=>{update(fields.map((v,j)=>j===i?e.target.value:v));setDraft('')}}/></label>)}
        <button className="cta primary">Draft brief <Icon name="arrow" size={17}/></button>
        {draft&&<><label>Edit your brief<textarea rows={5} value={draft} onChange={e=>setDraft(e.target.value)}/></label>
          <p>Move this text to the contact form? Review the draft there before using it.</p>
          <button type="button" className="cta primary" onClick={()=>{close();brief(draft);navigate('contact')}}>Use in contact form</button></>}
      </form>}
      {mode==='Lab'&&<>
        <h3>Creative lab</h3><p>Choose a visual direction to see a suggested workflow.</p>
        <div className="chips">{workflows.map(([name],i)=><button key={name} aria-pressed={mood===i} onClick={()=>setMood(i)}>{name}</button>)}</div>
        <div className="answer"><p>{workflows[mood][1]}</p></div>
        <button className="prompt" onClick={()=>expand(!expanded)} aria-expanded={expanded}>Full production process <Icon name="plus" size={18}/></button>
        {expanded&&pipeline.map(([name,info])=><p key={name}><strong>{name}</strong> {info}</p>)}
      </>}
      <button className="text-action" onClick={()=>{close();navigate('contact')}}>Contact Shanthosh <Icon name="angle" size={16}/></button>
    </dialog>
  </>
}
