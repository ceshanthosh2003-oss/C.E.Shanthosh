'use client'
import {useCallback,useEffect,useRef,useState} from 'react'
import { Icon, Strand } from './symbols'
import Scene from './scene'

const destinations=['Home','Work','Expertise','About','Resume','Contact']
const video='/creative-dna.mp4'
const get=(key:string)=>{try{return localStorage.getItem('ces-'+key)}catch{return null}}
const put=(key:string,value:string)=>{try{localStorage.setItem('ces-'+key,value)}catch{}}

export default function Portfolio({children}:{children:React.ReactNode}) {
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
  const finish=useCallback(()=>{setIntro(false)},[])

  useEffect(()=>{
    const motion=matchMedia('(prefers-reduced-motion: reduce)')
    const data=(navigator as Navigator & {connection?:{saveData?:boolean}}).connection?.saveData
    const blocked=()=>motion.matches || !!data || !window.ResizeObserver || !window.IntersectionObserver
    const sync=()=>{setReduced(blocked()); if(blocked())finish()}
    sync()
    setLight(get('theme')==='light')
    setSound(get('sound')==='1')
    setPaused(get('pause')==='1')
    if(!location.hash && scrollY<2 && !blocked() && get('pause')!=='1' && get('visited')!=='1'){
      setIntro(true)
      put('visited','1')
    }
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
    volume.gain.exponentialRampToValueAtTime(.034,t+.005)
    volume.gain.exponentialRampToValueAtTime(.0001,t+.125)
    osc.connect(volume).connect(ctx.destination)
    osc.start()
    osc.stop(t+.13)
  }
  function changeTheme(){
    const next=light?'dark':'light'
    document.documentElement.dataset.theme=next
    put('theme',next)
    setLight(!light)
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
  const motionLabel=intro?'Skip intro':paused?'Resume motion':'Pause motion'
  return <div className="portfolio" onClickCapture={e=>{
    if(sound && (e.target as Element).closest('a,button,summary') && !(e.target as Element).closest('.audio'))clickSound()
  }}>
    <a className="skip" href="#main">Skip to content</a>
    <header className={compact?'mast compact':'mast'}>
      <a href="#home" aria-label="C.E. Shanthosh home" className="monogram" onClick={finish}/>
      <div className="tools">
        <div className="switches glass">
          <button type="button" onClick={changeTheme} aria-label="Light theme" aria-pressed={light} title={light?'Use dark theme':'Use light theme'}>
            <Icon name={light?'moon':'sun'} size={21}/>
          </button>
          <span className="divider"/>
          <button className="audio" type="button" aria-label="Interface sound" aria-pressed={sound} title={sound?'Mute interface sounds':'Enable interface sounds'}
            onClick={()=>{put('sound',sound?'0':'1');setSound(!sound);if(!sound)clickSound()}}>
            <span aria-hidden className="wave"><i/><i/><i/><i/><i/><i/><i/></span>
          </button>
        </div>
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
      <section id="home" className="hero" aria-labelledby="title">
        <Scene intro={intro} paused={paused||reduced||playing} finish={finish}/>
        <div className="pitch">
          <p className="signature"><Strand/>Through my eyes</p>
          <h1 id="title"><span className="sr">C.E. SHANTHOSH</span></h1>
          <p className="role">Creative Producer &amp; Multidisciplinary Visual Artist</p>
          <ul className="skills">{['Cinematography','Editing','Motion Design','CGI'].map(s=><li key={s}>{s}</li>)}</ul>
          <div className="actions">
            <a href={video} className="cta primary" aria-haspopup="dialog" title="Play the 12-second Creative DNA motion study" onClick={play}><Icon name="play" size={19}/>Showreel Preview</a>
            <a href="#work" className="cta glass" onClick={finish}>Explore Work<Icon name="angle" size={17}/></a>
          </div>
        </div>
        <div className="hero-base">
          <span className="place"><Icon name="globe" size={18}/>Chennai, India</span>
          <a className="scroll" href="#work"><Icon name="down" size={17}/>Scroll to explore</a>
          {!reduced && <button className="motion" onClick={intro?finish:changeMotion}><span className="glass"><Icon name={intro?'arrow':paused?'play':'pause'} size={16}/></span>{motionLabel}</button>}
        </div>
      </section>

      <section id="work" className="chapter work" aria-labelledby="work-heading">
        <h2 id="work-heading">Selected work</h2>
        <div className="feature">
          <a className="still" href={video} onClick={play} aria-label="Play Creative DNA study" aria-haspopup="dialog">
            <img src="/helix.webp" alt="Two strands of light form a double helix." width="1280" height="720" loading="lazy"/>
            <span className="glass"><Icon name="play" size={30}/></span>
          </a>
          <div>
            <p className="caption">Portfolio identity study　/　00:12</p>
            <h3>Creative DNA</h3>
            <p>Two strands of light twist into an iris. At its centre, a camera aperture opens. This motion study connects the way I see a shot to the tools I use to make it.</p>
            <a className="text-action" href={video} onClick={play} aria-haspopup="dialog">Play study <Icon name="play" size={16}/></a>
            {!reduced && <a href="#home" className="text-action replay" onClick={()=>{
              if(paused)changeMotion()
              window.scrollTo({top:0,behavior:'instant'})
              setIntro(true)
            }}>Replay intro <Icon name="replay" size={17}/></a>}
          </div>
        </div>
      </section>
      {children}
    </main>
    <footer><a className="monogram" aria-label="C.E. Shanthosh home" href="#home"/><a className="text-action" href="#home">Back to top <Icon name="arrow" size={18}/></a></footer>

    <dialog ref={panel} onClose={close} aria-labelledby="film-title">
      <div className="film-bar"><h2 id="film-title">Creative DNA <span>Showreel player preview</span></h2>
        <button autoFocus type="button" className="glass" aria-label="Close player" onClick={()=>panel.current?.close()}><Icon name="close"/></button>
      </div>
      <video ref={player} preload="none" poster="/helix.webp" controls playsInline aria-label="Creative DNA, a silent identity study" aria-describedby="film-summary" onError={()=>{if(player.current?.hasAttribute('src'))setFailed(true)}}/>
      <div className="film-note"><p id="film-summary">{failed?'Playback failed. Try opening the MP4 directly.':'Silent concept film for the portfolio opening. A helix becomes an iris and reveals the artist’s name.'}</p><a href={video}>Open MP4</a></div>
    </dialog>
  </div>
}
