'use client'
import {useCallback,useEffect,useRef,useState} from 'react'
import { Icon, Strand } from './symbols'
import Scene from './scene'
import {Arrival} from './arrival'
import {Switches,changePalette} from './motion'

const destinations=['Home','Work','Expertise','About','Resume','Contact']
import {Gallery} from './work'
import {library,localHost} from './films'
import {asProject,type Project} from './catalogue'
import {Guide} from './guide'
import {Profiles,Contact} from './hiring'
import {filters,roles,reel as video,reelTitle} from './catalogue'
const get=(key:string)=>{try{return localStorage.getItem('ces-'+key)}catch{return null}}
const put=(key:string,value:string)=>{try{localStorage.setItem('ces-'+key,value)}catch{}}

export default function Portfolio({children}:{children:React.ReactNode}) {
  const [clients,setClients]=useState<Project[]>([])
  const [studio,enableStudio]=useState(false)
  // The private library adds controls above the later chapters after hydration.
  // Re-align a direct visit once after those rows mount. Yield immediately to
  // a reader who has already started navigating or scrolling.
  const landing=useRef('')
  useEffect(()=>{
    if(!/^#(expertise|process|about|resume|contact)$/.test(location.hash))return
    landing.current=location.hash
    const input=new AbortController()
    function dismiss(){landing.current='';input.abort()}
    for(const name of ['wheel','touchstart','pointerdown','keydown','hashchange']){
      window.addEventListener(name,dismiss,{signal:input.signal,passive:true})
    }
    const timer=setTimeout(dismiss,3500)
    return ()=>{clearTimeout(timer);dismiss()}
  },[])
  useEffect(()=>{
    if(!studio||!landing.current)return
    let frame=0,alive=true
    void document.fonts.ready.then(()=>{
      if(alive)frame=requestAnimationFrame(()=>{
        if(landing.current&&landing.current===location.hash){
          document.getElementById(landing.current.slice(1))?.scrollIntoView({block:'start',behavior:'instant'})
          landing.current=''
        }
      })
    })
    return ()=>{alive=false;cancelAnimationFrame(frame)}
  },[studio])
  useEffect(()=>{
    if(!localHost())return
    let alive=true,revision=0
    function refresh(){
      const n=++revision
      library().then(items=>{if(alive&&revision===n){enableStudio(true);setClients(items.map(asProject))}}).catch(()=>{})
    }
    refresh()
    window.addEventListener('pageshow',refresh)
    window.addEventListener('focus',refresh)
    return ()=>{alive=false;window.removeEventListener('pageshow',refresh);window.removeEventListener('focus',refresh)}
  },[])
  const [filter,setFilter]=useState('All work')
  const [role,choose]=useState(0)
  const [message,setMessage]=useState('')
  function select(f:string){setFilter(f);try{sessionStorage.setItem('ces-filter',f)}catch{}}
  function setRole(i:number){choose(i);try{sessionStorage.setItem('ces-role',String(i))}catch{}}
  const [active,setActive]=useState('Home')
  const [light,setLight]=useState(false)
  const [sound,setSound]=useState(false)
  const [menu,setMenu]=useState(false)
  const [paused,setPaused]=useState(false)
  const [reduced,setReduced]=useState(true)
  const [intro,setIntro]=useState(false)
  const [playing,setPlaying]=useState(false)
  const [failed,setFailed]=useState(false)
  const [compact,setCompact]=useState(false)
  const menuButton=useRef<HTMLButtonElement>(null)
  const nav=useRef<HTMLElement>(null)
  const panel=useRef<HTMLDialogElement>(null)
  const player=useRef<HTMLVideoElement>(null)
  const audio=useRef<AudioContext|null>(null)
  const finish=useCallback(()=>{setIntro(false);delete document.documentElement.dataset.arriving},[])

  useEffect(()=>{
    // Opt-in local review counters only. No user text, identifiers or storage.
    const metrics=new URLSearchParams(location.search).get('metrics')==='1'
    function count(e:Event){
      if(!(e.target instanceof Element))return
      for(const [selector,name] of Object.entries({'.guide-launch':'guide','.hiring-link':'recruiter','.actions .primary':'reel','.work-tile':'project','.filters button':'filter','.brief button':'brief','.contact button':'contact-action'})){
        if(e.target.closest(selector)){performance.mark('portfolio-'+name);break}
      }
    }
    if(metrics)document.addEventListener('click',count)
    const motion=matchMedia('(prefers-reduced-motion: reduce), (forced-colors: active)')
    const data=(navigator as Navigator & {connection?:{saveData?:boolean}}).connection?.saveData
    const blocked=()=>motion.matches || !!data || !window.ResizeObserver || !window.IntersectionObserver
    const sync=()=>{setReduced(blocked()); if(blocked())finish()}
    sync()
    try{
      const tag=sessionStorage.getItem('ces-filter')||''
      const i=Number(sessionStorage.getItem('ces-role'))
      if(filters.includes(tag))setFilter(tag)
      if(roles[i])choose(i)
    }catch{}
    setLight(get('theme')==='light')
    setSound(get('sound')==='1')
    setPaused(get('pause')==='1')
    const forceIntro=new URLSearchParams(location.search).get('intro')==='1'
    if(!location.hash && scrollY<2 && !blocked() && get('pause')!=='1' && (forceIntro||get('entry3')!=='1')){
      setIntro(true)
      put('entry3','1')
    }
    delete document.documentElement.dataset.arriving
    const sections=destinations.map(name=>document.getElementById(name.toLowerCase())!)
    function scrolled(){
      setCompact(window.scrollY>48)
      const last=scrollY+innerHeight>=document.documentElement.scrollHeight-4
      const index=sections.reduce((i,node,j)=>node.getBoundingClientRect().top<innerHeight*.36?j:i,0)
      setActive(last?'Contact':destinations[index])
      if(scrollY>70)finish()
    }
    function escape(e:KeyboardEvent){
      if(e.key==='Escape'){
        if(menuButton.current?.getAttribute('aria-expanded')==='true')menuButton.current.focus()
        setMenu(false)
        finish()
      }
    }
    function dismiss(e:Event){
      if(!nav.current?.contains(e.target as Node) && !menuButton.current?.contains(e.target as Node))setMenu(false)
    }
    function background(){
      if(document.hidden){
        player.current?.pause()
        void audio.current?.suspend()
      }
    }
    scrolled()
    motion.addEventListener('change',sync)
    window.addEventListener('scroll',scrolled,{passive:true})
    window.addEventListener('resize',scrolled)
    document.addEventListener('visibilitychange',background)
    document.addEventListener('pointerdown',dismiss)
    document.addEventListener('focusin',dismiss)
    document.addEventListener('keydown',escape)
    return ()=>{
      if(metrics)document.removeEventListener('click',count)
      motion.removeEventListener('change',sync)
      window.removeEventListener('scroll',scrolled)
      window.removeEventListener('resize',scrolled)
      document.removeEventListener('visibilitychange',background)
      document.removeEventListener('pointerdown',dismiss)
      document.removeEventListener('focusin',dismiss)
      document.removeEventListener('keydown',escape)
      void audio.current?.close()
      audio.current=null
    }
  },[finish])

  // One short glass contact sound per press. No autoplay or looping audio.
  function clickSound(){
    if(playing || document.hidden || !window.AudioContext)return
    const ctx=audio.current??=new AudioContext()
    if(ctx.state==='suspended')void ctx.resume().catch(()=>{})
    const osc=ctx.createOscillator(), volume=ctx.createGain(), t=ctx.currentTime
    osc.frequency.setValueAtTime(1090,t)
    osc.frequency.exponentialRampToValueAtTime(525,t+.052)
    volume.gain.setValueAtTime(.0001,t)
    volume.gain.exponentialRampToValueAtTime(.024,t+.013)
    volume.gain.exponentialRampToValueAtTime(.0001,t+.19)
    osc.connect(volume).connect(ctx.destination)
    osc.start()
    osc.stop(t+.2)
  }
  function changeTheme(){
    const next=light?'dark':'light'
    changePalette(()=>{
      document.documentElement.dataset.theme=next
      put('theme',next)
      setLight(next==='light')
    })
  }
  function changeMotion(){
    finish()
    setPaused(!paused)
    put('pause',paused?'0':'1')
    document.documentElement.dataset.paused=String(!paused)
  }
  function play(e:React.MouseEvent<HTMLAnchorElement>){
    if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||!panel.current?.showModal)return
    e.preventDefault()
    finish()
    setMenu(false)
    setFailed(false)
    setPlaying(true)
    panel.current.showModal()
    const film=player.current!
    film.src=video
    void film.play().catch(()=>{if(film.error)setFailed(true)})
  }
  function close(){
    const film=player.current!
    film.pause()
    film.removeAttribute('src')
    film.load()
    setPlaying(false)
  }
  function replay(){
    if(paused)changeMotion()
    window.scrollTo({top:0,behavior:'instant'})
    history.replaceState(null,'','#home')
    setIntro(true)
  }
  const motionLabel=paused?'Resume motion':'Pause motion'
  return <div className="portfolio" onClickCapture={e=>{
    if(sound && (e.target as Element).closest('a,button,summary') && !(e.target as Element).closest('.audio'))clickSound()
  }}>
    {intro&&<Arrival finish={finish}/>}
    <a className="skip" href="#main">Skip to content</a>
    <header className={compact?'mast compact':'mast'}>
      <a href="#home" aria-label="C.E. Shanthosh home" className="monogram" onClick={finish}/>
      <div className="tools">
        <Switches light={light} sound={sound} theme={changeTheme}
          audio={()=>{put('sound',sound?'0':'1');setSound(!sound);if(!sound)clickSound()}}/>
        <button className="hamburger glass" type="button" aria-expanded={menu} aria-controls="navigation" aria-label={menu?'Close menu':'Open menu'} ref={menuButton} onClick={()=>{setMenu(!menu);finish()}}>
          <Icon name={menu?'close':'menu'}/>
        </button>
      </div>
      <nav ref={nav} id="navigation" aria-label="Main" className={'glass nav'+(menu?' open':'')}
        onPointerMove={e=>{
          if(reduced||paused||e.pointerType!=='mouse')return
          const box=e.currentTarget.getBoundingClientRect()
          e.currentTarget.style.setProperty('--mx',(e.clientX-box.left)+'px')
          e.currentTarget.style.setProperty('--my',(e.clientY-box.top)+'px')
        }}>
        {destinations.map(name=><a key={name} href={'#'+name.toLowerCase()} aria-current={active===name?'location':undefined} onClick={()=>{setMenu(false);finish()}}>{name}</a>)}
      </nav>
    </header>

    <main id="main">
      <div className="opening">
        <section id="home" className="hero" aria-labelledby="title">
          <Scene light={light} intro={intro} paused={paused||reduced||playing} finish={finish}/>
          <div className="pitch">
            <p className="signature"><Strand/>Through my eyes</p>
            <h1 id="title"><span className="sr">C.E. SHANTHOSH</span></h1>
            <p className="role">Creative Producer &amp; Visual Artist</p>
            <ul className="skills">{['Cinematography','Editing','Motion Graphics','CGI'].map(s=><li key={s}>{s}</li>)}</ul>
            <div className="actions">
              <a href={video} className="cta primary" aria-haspopup="dialog" title="Play the opening film" onClick={play}><Icon name="play" size={19}/>{reelTitle}</a>
              <a href="#work" className="cta glass" onClick={finish}>Explore work<Icon name="angle" size={17}/></a>
            </div>
            <p className="home-intro">I’m Shanthosh, a filmmaker based in Chennai. I bring live action and 3D together, from the first storyboard to the final cut.</p>
            <button className="hiring-link" onClick={()=>window.dispatchEvent(new Event('recruiter'))}>Hiring for a role? <span>Explore my experience</span> <Icon name="arrow" size={15}/></button>
          </div>
          <div className="hero-base">
            <span className="place"><Icon name="globe" size={18}/>Chennai, India</span>
            <div className="motion-tools">
              {!reduced&&!intro && <button className="motion" aria-label={motionLabel} onClick={changeMotion}><span className="glass"><Icon name={paused?'play':'pause'} size={16}/></span><b>{motionLabel}</b></button>}
            </div>
          </div>
        </section>

        <Guide clients={clients} compact={compact} onOpen={()=>{finish();setMenu(false)}} role={setRole} select={select} brief={draft=>setMessage(prev=>prev.trim()?prev+'\n\n'+draft:draft)}/>
      </div>
      <Gallery clients={clients} studio={studio} filter={filter} select={select} reduced={reduced||paused} replay={reduced?undefined:replay}/>
      {children}
      <Profiles index={role} setIndex={setRole} select={select}/>
      <Contact message={message} setMessage={setMessage}/>
    </main>
    <footer><a className="monogram" aria-label="C.E. Shanthosh home" href="#home"/><a className="text-action" href="#home">Back to top <Icon name="arrow" size={18}/></a></footer>

    <dialog ref={panel} onClose={close} aria-labelledby="film-title">
      <div className="film-bar"><h2 id="film-title">{video==='/creative-dna.mp4'?'Into Focus':'Showreel'} <span>C.E. Shanthosh</span></h2>
        <button autoFocus type="button" className="glass" aria-label="Close player" onClick={()=>panel.current?.close()}><Icon name="close"/></button>
      </div>
      <video ref={player} preload="none" poster="/helix.webp" controls playsInline aria-label={reelTitle} aria-describedby="film-summary" onError={()=>{if(player.current?.hasAttribute('src'))setFailed(true)}}/>
      <div className="film-note"><p id="film-summary">{failed?'Playback failed. Try opening the MP4 directly.':video!=='/creative-dna.mp4'?'Showreel by C.E. Shanthosh.':'An opening sequence in a single shot. Two strands of light turn into an iris.'}</p><a href={video}>Open MP4</a></div>
    </dialog>
  </div>
}
