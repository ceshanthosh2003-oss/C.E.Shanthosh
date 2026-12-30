'use client'
import {useEffect,useRef,useState} from 'react'
import {Horizon} from './horizon'
import {Icon} from './symbols'
import {projects,filters,media,poster,projectLink,type Project} from './catalogue'
import {mountRig,type Rig} from './eye-rig'

export function Orbit({light}:{light:boolean}){
  const ref=useRef<HTMLCanvasElement>(null)
  const rig=useRef<Rig|null>(null)
  const [status,setStatus]=useState('loading')
  const layers=['Wireframe','Clay','Lighting','Final']
  const [pass,setPass]=useState(3)
  const [split,setSplit]=useState(50)
  const offset=useRef([0,0])
  const previous=useRef<number[]|null>(null)
  function draw(layer=pass,percent=split){rig.current?.draw(offset.current[0],offset.current[1],0,layer,percent/100)}
  function compareTo(percent:number){
    const layer=pass===3?0:pass
    setPass(layer);setSplit(percent);draw(layer,percent)
  }
  function rotate(x:number,y:number){
    offset.current=[offset.current[0]+x,Math.max(-1.4,Math.min(1.4,offset.current[1]+y))]
    draw()
  }
  useEffect(()=>{
    const canvas=ref.current!
    const fallback=()=>setStatus('fallback')
    canvas.addEventListener('webglcontextlost',fallback)
    rig.current=mountRig(canvas,light,true,()=>{setStatus('ready');draw()})
    if(!rig.current)fallback()
    const timeout=setTimeout(()=>setStatus(s=>s==='loading'?'fallback':s),4500)
    return ()=>{clearTimeout(timeout);rig.current?.free();canvas.removeEventListener('webglcontextlost',fallback)}
  },[light])
  return <div className="orbit">
    <div className="orbit-stage">
      {status!=='ready'&&<img src={light?'/silver.webp':'/graphite.webp'} alt="Pistachio iris and mechanical pupil" width="1536" height="1024"/>}
      <canvas ref={ref} width="1020" height="680" hidden={status!=='ready'} tabIndex={0} aria-label="Iris model. Drag or use arrow keys to rotate. Home resets the view."
        onPointerDown={e=>{previous.current=[e.clientX,e.clientY];e.currentTarget.setPointerCapture(e.pointerId)}}
        onPointerMove={e=>{if(!previous.current)return;const [x,y]=previous.current;rotate((e.clientX-x)*.009,(e.clientY-y)*.009);previous.current=[e.clientX,e.clientY]}}
        onLostPointerCapture={()=>{previous.current=null}}
        onKeyDown={e=>{
          if(e.key==='Home'){offset.current=[0,0];draw()}
          else if(e.key.startsWith('Arrow'))rotate(e.key==='ArrowLeft'?-.14:e.key==='ArrowRight'?.14:0,e.key==='ArrowUp'?-.14:e.key==='ArrowDown'?.14:0)
          else return
          e.preventDefault()
        }}/>
      {status==='ready'&&pass!==3&&<>
        {split>0&&split<100&&<span className="cut-line" style={{left:split+'%'}}/>}
        {split>25&&<span className="pass-name">{layers[pass]}</span>}
        {split<75&&<span className="pass-name final-label">Final</span>}
      </>}
    </div>
    {status==='ready'?<>
      <div className="orbit-row"><span>Drag or use arrow keys to rotate</span><button className="text-action" onClick={()=>{offset.current=[0,0];draw()}}>Reset view <Icon name="rotate" size={16}/></button></div>
      <div className="chips" aria-label="Render pass" role="group">{layers.map((name,i)=><button key={name} aria-pressed={i===pass} onClick={()=>{setPass(i);setSplit(50);draw(i,50)}}>{name}</button>)}</div>
      {pass===3?<p className="orbit-hint">Select a render pass to compare it with the finished iris.</p>:<div className="comparison">
        <label>Compare with final image<input type="range" min="0" max="100" value={split} aria-valuetext={split+'% '+layers[pass]} onChange={e=>compareTo(+e.target.value)}/></label>
        <div className="chips presets" role="group" aria-label="Comparison settings">{['Before','Split','After'].map((label,i)=><button key={label} onClick={()=>compareTo(100-i*50)}>{label}</button>)}</div>
      </div>}
    </>:<p role="status">{status==='loading'?'Opening the iris model…':'Showing the still image because 3D rendering is unavailable.'}</p>}
  </div>
}

export function CaseStudy({film,close}:{film:Project,close?:()=>void}){
  const [light,setLight]=useState(false)
  const [loaded,setLoaded]=useState(false)
  useEffect(()=>{setLight(document.documentElement.dataset.theme==='light')},[])
  const Title=close?'h2':'h1'
  const Heading=close?'h3':'h2'
  const client=film.clientFilm
  const next=projects[(projects.findIndex(item=>item.id===film.id)+1)%projects.length]
  return <article className="case">
    <div className="case-nav">
      {close?<button onClick={close} className="text-action"><Icon name="close"/>Back to work</button>:<a className="text-action" href="/#work">← Selected work</a>}
      <a className="text-action" href="/#contact" onClick={close?e=>{e.preventDefault();close();location.hash='contact'}:undefined}>Contact <Icon name="angle" size={17}/></a>
    </div>
    <div className="case-stage">
      <div><p className="genre">{film.kind}{client?' · '+client.year:''}</p><Title className="project-title">{film.title}</Title>{film.summary&&<p>{film.summary}</p>}{!client&&<p className="credit">{film.credit}</p>}</div>
      {film.id==='iris'?(loaded?<Orbit light={light}/>:<button className="open-orbit" onClick={()=>setLoaded(true)}><img alt="" width="1536" height="1024" src={poster(film)}/><span className="cta primary"><Icon name="rotate"/>Explore in 3D</span></button>):
        <div className={client?.orientation==='portrait'?'screen upright':'screen'}>{loaded?<video autoPlay controls playsInline preload="metadata" poster={poster(film)} src={media(film)} aria-label={film.title}/>:<button className="case-poster" aria-label={'Play '+film.title} onClick={()=>setLoaded(true)}><img src={poster(film)} alt={film.alt}/><span className="primary"><Icon name="play" size={25}/></span></button>}<a href={media(film)}>Open video</a></div>}
    </div>
    <div className="case-facts">{(client?[['Client',client.client],['My role',client.role],['Disciplines',client.tags.join(' · ')],[client.credits?'Additional credits':'Year',client.credits||client.year]]:[['Concept',film.objective],['Process',film.process],['Tools',film.tools],['Format',film.output]]).map(([h,p])=><div key={h}><Heading>{h}</Heading><p>{p}</p></div>)}</div>
    {client?<button className="next-work text-action" onClick={close}>All projects <Icon name="arrow"/></button>:<a className="next-work text-action" href={'/work/'+next.id}>Next project　{next.title} <Icon name="arrow"/></a>}
  </article>
}

function Tile({film,reduced}:{film:Project,reduced:boolean}){
  const [show,setShow]=useState(false)
  const [broken,setBroken]=useState(false)
  const video=useRef<HTMLVideoElement>(null)
  const canPlay=!reduced&&film.id!=='iris'&&!broken
  useEffect(()=>{
    if(!show)return
    const stop=()=>{if(document.hidden)setShow(false)}
    document.addEventListener('visibilitychange',stop)
    const observer=window.IntersectionObserver?new IntersectionObserver(([e])=>{if(!e.isIntersecting)setShow(false)}):null
    if(video.current)observer?.observe(video.current)
    return ()=>{document.removeEventListener('visibilitychange',stop);observer?.disconnect()}
  },[show])
  return <a href={projectLink(film)} className={'work-tile '+film.id}
    onPointerEnter={e=>{if(e.pointerType==='mouse')setShow(true)}} onPointerLeave={()=>setShow(false)}
    onFocus={e=>{if(e.currentTarget.matches(":focus-visible"))setShow(true)}} onBlur={()=>setShow(false)}>
    <div className="tile-window">
      <img width="1200" height="675" src={poster(film)} loading="lazy" alt={film.alt}/>
      {canPlay&&show&&<video ref={video} poster={poster(film)} autoPlay muted loop playsInline src={media(film)} onTimeUpdate={e=>{if(film.clientFilm&&e.currentTarget.currentTime>5)e.currentTarget.currentTime=0}} onError={()=>setBroken(true)} aria-hidden/>}
      <span className="film-mark"><Icon name={film.id==='iris'?'rotate':'play'} size={19}/></span><span className="timer">{film.time}</span>
    </div>
    <div className="tile-label"><div><h3>{film.title}</h3><p>{film.kind}<span> · </span>{film.clientFilm?.role||film.tags[0]}</p></div><Icon name="upRight" size={26}/></div>
  </a>
}

export function Gallery({clients,studio,filter,select,reduced,replay}:{clients:Project[],studio:boolean,filter:string,select:(f:string)=>void,reduced:boolean,replay?:()=>void}){
  const modal=useRef<HTMLDialogElement>(null)
  const [chosen,setChosen]=useState<Project>()
  const items=clients.filter(p=>filter===filters[0]||(filter==='Client films'&&p.clientFilm)||p.tags.includes(filter))
  useEffect(()=>{
    const open=()=>{
      const film=[...clients,...projects].find(p=>location.hash==='#work/'+p.id)
      setChosen(film)
      if(film){
        if(!modal.current?.open){modal.current?.showModal();modal.current?.scrollTo(0,0)}
      }else modal.current?.close()
    }
    open()
    window.addEventListener('hashchange',open)
    return ()=>window.removeEventListener('hashchange',open)
  },[clients])
  function close(){
    modal.current?.close()
    history.replaceState(null,'','#work')
    setChosen(undefined)
    const work=document.getElementById('work')!
    const rect=work.getBoundingClientRect()
    if(rect.top>innerHeight*.55 || rect.bottom<120){
      work.tabIndex=-1
      work.focus({preventScroll:true})
      work.scrollIntoView({block:'start',behavior:'instant'})
    }
  }
  function collection(type:'landscape'|'portrait',count:number){
    const options=items.filter(item=>(item.clientFilm?.orientation||'landscape')===type)
    return <div className={'collection '+type}>
      <h3>{type==='landscape'?'Landscape':'Portrait'}</h3>
      <div className="film-grid">
        {Array.from({length:count},(_,i)=>options[i]?
          <Tile key={options[i].id} film={options[i]} reduced={reduced}/>:
          <div className="blank-frame" key={i} aria-hidden="true"/>)}
      </div>
    </div>
  }
  return <section className="work chapter" id="work" aria-labelledby="work-heading">
    <div className="work-backdrop"><Horizon/></div>
    <div className="work-lead">
      <div className="work-top">
        <h2 id="work-heading">Selected work<em>.</em></h2>
        <p>I can show someone lost in a crowd with a wide shot. In a vertical frame, a glance over their shoulder can tell the same story.</p>
        {replay&&<button className="text-action replay" onClick={replay}>Replay intro <Icon name="replay" size={17}/></button>}
      </div>
    </div>
    {clients.length>0&&<div className="chips filters" role="group" aria-label="Filter work">{filters.map(tag=>
      <button key={tag} aria-pressed={tag===filter} onClick={()=>select(tag)}>{tag}</button>)}</div>}
    {collection('landscape',4)}
    {collection('portrait',6)}
    {studio&&<div className="work-tools"><a className="cta glass manage" href="/studio"><Icon name="upload" size={17}/>Film library</a></div>}
    <dialog ref={modal} className="project-dialog" aria-label={chosen?.title||'Project details'} onCancel={e=>{e.preventDefault();close()}}>
      {chosen&&<CaseStudy key={chosen.id} film={chosen} close={close}/>}
    </dialog>
  </section>
}
