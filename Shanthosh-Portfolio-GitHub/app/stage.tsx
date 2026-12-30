'use client'

import {useEffect,useRef} from 'react'
import {motionOff} from './motion'
import {editDesk,tidePool,starlight,helix} from './studio-light'
import {meeting} from './meeting'

const scenes={water:tidePool,edit:editDesk,space:starlight,dna:helix,light:null}
export function Stage({kind,stopped=false}:{kind:keyof typeof scenes,stopped?:boolean}){
  const field=useRef<HTMLCanvasElement>(null)
  const clock=useRef(0)
  useEffect(()=>{
    const canvas=field.current!
    const g=canvas.getContext('2d')
    if(!g||!window.IntersectionObserver||!window.ResizeObserver)return
    let alive=false,id=0,w=0,h=0,last=0,reach=0
    const root=document.documentElement
    const reduce=matchMedia('(prefers-reduced-motion: reduce), (forced-colors: active)')
    const film=canvas.parentElement!.querySelector('video')
    const name=kind==='light'?canvas.closest('#contact')?.querySelector<HTMLInputElement>('input[name=name]'):null
    const events=new AbortController()
    let hover=false,focus=!!name&&document.activeElement===name
    let join:ReturnType<typeof meeting>|undefined
    function tick(ms:number){
      id=0
      if(!alive||!w||!h||document.hidden||document.querySelector('dialog[open]')){last=0;return}
      const frozen=motionOff()||stopped
      if(!frozen)id=requestAnimationFrame(tick)
      if(last&&ms-last<31&&!frozen)return
      const dt=last?Math.min(100,ms-last)/1000:.033
      if(!frozen)clock.current+=dt
      last=ms
      const day=root.dataset.theme==='light'
      g!.clearRect(0,0,w,h)
      g!.save()
      const draw=scenes[kind]
      if(draw)draw(g!,w,h,frozen&&kind==='dna'?3:clock.current,day)
      else {
        const target=focus||hover
        reach=frozen?Number(target):Math.min(1,Math.max(0,reach+(target?1:-1)*dt*1.38))
        join??=meeting()
        join(g!,w,h,clock.current,day,reach,frozen)
      }
      g!.restore()
    }
    function refresh(){
      if(film){
        const play=alive&&!document.hidden&&!motionOff()&&!document.querySelector('dialog[open]')
        if(play){
          if(!film.getAttribute('src'))film.src='/tide.mp4'
          if(film.paused)film.play().catch(()=>{})
        }else film.pause()
      }
      if(!id&&alive){last=0;id=requestAnimationFrame(tick)}
    }
    function fit(){
      if(!alive)return
      w=canvas.clientWidth;h=canvas.clientHeight
      if(!w||!h)return
      const scale=Math.min(devicePixelRatio,kind==='light'?2:1.55,1750/w,1280/h)
      canvas.width=Math.round(w*scale);canvas.height=Math.round(h*scale)
      g!.setTransform(scale,0,0,scale,0,0)
      refresh()
    }
    const resize=new ResizeObserver(fit)
    const threshold=kind==='light'?.18:kind==='dna'?.10:.018
    const inView=new IntersectionObserver(([entry])=>{
      alive=entry.isIntersecting&&entry.intersectionRatio>=threshold
      if(alive)fit()
      else {
        if(!entry.isIntersecting&&kind==='light'){clock.current=0;reach=0}
        cancelAnimationFrame(id);id=0;film?.pause()
      }
    },{threshold:[0,threshold]})
    if(name){
      const opts={signal:events.signal}
      name.addEventListener('focus',()=>{focus=true;refresh()},opts)
      name.addEventListener('blur',()=>{focus=false;refresh()},opts)
      name.addEventListener('pointerenter',e=>{hover=e.pointerType!=='touch';refresh()},opts)
      name.addEventListener('pointerleave',()=>{hover=false;refresh()},opts)
    }
    const flags=new MutationObserver(refresh)
    flags.observe(root,{attributes:true,attributeFilter:['data-theme','data-paused']})
    flags.observe(document.body,{attributes:true,subtree:true,attributeFilter:['open']})
    inView.observe(canvas);resize.observe(canvas)
    reduce.addEventListener('change',refresh)
    document.addEventListener('visibilitychange',refresh)
    return ()=>{
      events.abort();film?.pause()
      cancelAnimationFrame(id);inView.disconnect();resize.disconnect();flags.disconnect()
      reduce.removeEventListener('change',refresh)
      document.removeEventListener('visibilitychange',refresh)
    }
  },[kind,stopped])
  return <div className={'scene scene-'+kind} aria-hidden="true">
    {kind==='water'&&<video poster="/tide.webp" preload="none" muted loop playsInline disablePictureInPicture tabIndex={-1}/>}
    {kind==='light'&&<strong>C.E. Shanthosh</strong>}
    <canvas ref={field}/>
  </div>
}
