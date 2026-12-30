'use client'

import {useEffect,useRef,useState} from 'react'
import {Stage} from './stage'
import {Icon} from './symbols'
import {motionOff} from './motion'

// The still, moving plate and idle state have the same framing. No video
// source is requested while the reader is in the earlier chapters.
export function Horizon(){
  const stage=useRef<HTMLDivElement>(null)
  const video=useRef<HTMLVideoElement>(null)
  const [visible,setVisible]=useState(false)
  const [load,setLoad]=useState(false)
  const [stopped,setStopped]=useState(false)
  const [ready,setReady]=useState(false)
  const [enabled,setEnabled]=useState(false)
  useEffect(()=>{
    if(!window.IntersectionObserver)return
    const el=stage.current!
    const reduce=matchMedia('(prefers-reduced-motion: reduce), (forced-colors: active)')
    let onScreen=false
    function sync(){
      const allow=!motionOff()
      const showing=onScreen&&!document.hidden&&!document.querySelector('dialog[open]')
      setVisible(showing)
      setEnabled(allow)
      if(showing&&allow)setLoad(true)
    }
    const section=el.closest('#work')!
    let phase=0
    function position(){
      phase=0
      if(!onScreen)return
      const box=section.getBoundingClientRect()
      const p=motionOff()?0:Math.min(1,Math.max(0,-box.top/Math.max(1,box.height-innerHeight)))
      el.style.setProperty('--depth',String(p*(2-p)))
    }
    function update(){if(!phase&&onScreen)phase=requestAnimationFrame(position)}
    window.addEventListener('scroll',update,{passive:true})
    window.addEventListener('resize',update)
    const watch=new IntersectionObserver(([entry])=>{
      onScreen=entry.isIntersecting&&entry.intersectionRatio>=.035
      sync();update()
    },{threshold:.035})
    watch.observe(el)
    const flags=new MutationObserver(()=>{sync();update()})
    flags.observe(document.documentElement,{attributes:true,attributeFilter:['data-paused']})
    flags.observe(document.body,{subtree:true,attributes:true,attributeFilter:['open']})
    document.addEventListener('visibilitychange',sync)
    reduce.addEventListener('change',sync)
    return ()=>{
      window.removeEventListener('scroll',update)
      window.removeEventListener('resize',update)
      cancelAnimationFrame(phase)
      watch.disconnect();flags.disconnect()
      document.removeEventListener('visibilitychange',sync)
      reduce.removeEventListener('change',sync)
    }
  },[])
  useEffect(()=>{
    const plate=video.current
    if(!plate)return
    let active=true
    if(enabled&&visible&&!stopped){
      plate.muted=true
      plate.play().catch(()=>{if(active)setStopped(true)})
    }else plate.pause()
    return ()=>{active=false;plate.pause()}
  },[load,visible,enabled,stopped])
  return <div className="horizon" ref={stage}>
    {/* Grade by luminance. The core and hottest filaments stay white. */}
    <svg className="grade" width="0" height="0" aria-hidden="true">
      <defs><filter id="pearl-disc" colorInterpolationFilters="sRGB" x="0%" y="0%" width="100%" height="100%">
        <feColorMatrix type="saturate" values="0"/>
        <feComponentTransfer>
          <feFuncR type="table" tableValues=".95 .86 .72 .53 .34 .21 .14 .14 .21 .31 .46 .61 .76 .88 .96 1 1"/>
          <feFuncG type="table" tableValues=".986 .95 .9 .81 .73 .64 .54 .5 .56 .65 .78 .86 .93 .97 .99 1 1"/>
          <feFuncB type="table" tableValues=".89 .83 .75 .67 .56 .48 .39 .35 .37 .43 .49 .62 .72 .85 .93 .99 1"/>
        </feComponentTransfer>
      </filter></defs>
    </svg>
    <div className="orbit-light" aria-hidden="true">
      <img width="1600" height="900" loading="lazy" decoding="async" src="/horizon.webp" alt=""/>
      {load&&<video ref={video} className={ready?'flowing':''} loop muted playsInline disablePictureInPicture tabIndex={-1} onPlaying={()=>setReady(true)} onError={()=>setReady(false)}>
        <source media="(max-width: 920px)" src="/horizon-small.mp4" type="video/mp4"/>
        <source src="/horizon.mp4" type="video/mp4"/>
      </video>}
    </div>
    <Stage kind="space" stopped={stopped}/>
    {enabled&&load&&(ready||stopped)&&<button type="button" className="sky-control glass" aria-label={stopped?'Play background animation':'Pause background animation'} onClick={()=>setStopped(!stopped)}>
      <Icon name={stopped?'play':'pause'} size={16}/>
    </button>}
  </div>
}
