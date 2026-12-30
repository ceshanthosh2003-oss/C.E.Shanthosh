'use client'
import {useEffect,useRef,useState} from 'react'
import {ramp,lerp} from './loom'
import {Icon} from './symbols'

// The branches and aperture are original renders of the curves in loom.ts.
// Keep an actual video surface for hardware decoding, and align its last
// few frames to the live eye even when the viewport is between aspect ratios.
export function Arrival({finish}:{finish:()=>void}){
  const stage=useRef<HTMLVideoElement>(null)
  const [tall]=useState(()=>innerWidth<=710||innerHeight>=innerWidth)
  const poster=tall?'/arrival-tall.webp':'/arrival-wide.webp'
  const movie=tall?'/arrival-tall.mp4':'/arrival-wide.mp4'
  useEffect(()=>{
    const video=stage.current!
    const eye=document.querySelector<HTMLCanvasElement>('.eye .sphere')
    if(!eye){finish();return}
    let id=0,frame=0,w=0,h=0,x=0,y=0,r=0,sw=0,sh=0
    const fx=tall?.5:.79,fy=tall?.28:.504
    function resize(){
      const box=eye!.getBoundingClientRect()
      w=video.parentElement!.clientWidth;h=video.parentElement!.clientHeight
      x=box.left+box.width*.496;y=box.top+box.height*.48
      r=box.height*.3
      const aspect=tall?.5:1.6
      sw=Math.max(w,h*aspect);sh=sw/aspect
      video.style.width=sw+'px';video.style.height=sh+'px'
    }
    function align(s:number){
      const pull=ramp(1.7,3.32,s)
      const dx=lerp((w-sw)*.5,Math.min(0,Math.max(w-sw,x-fx*sw)),pull)
      const dy=lerp((h-sh)*.49,Math.min(0,Math.max(h-sh,y-fy*sh)),pull)
      video.style.transform='translate3d('+dx+'px,'+dy+'px,0)'
      const layer=video.parentElement!
      layer.parentElement!.style.setProperty('--progress',String(s/3.83))
      if(s>2.78){
        const a=r*ramp(2.78,3.26,s)+Math.hypot(w,h)*ramp(3.17,3.82,s)
        const mask='radial-gradient(circle at '+x+'px '+y+'px,transparent '+a*.58+'px,black '+(a*1.23+1)+'px)'
        layer.style.maskImage=mask
        layer.style.opacity=String(1-ramp(3.51,3.81,s))
      }
    }
    function tick(){
      align(video.currentTime)
      if(!video.ended)frame=requestAnimationFrame(tick)
    }
    function next(_:number,meta:VideoFrameCallbackMetadata){
      align(meta.mediaTime)
      if(!video.ended)id=video.requestVideoFrameCallback(next)
    }
    resize();align(0)
    const screen=new ResizeObserver(resize)
    screen.observe(video.parentElement!);screen.observe(eye)
    const timeout=setTimeout(finish,5300)
    const leave=(e:KeyboardEvent)=>{if(e.key==='Tab'||e.key==='Escape')finish()}
    document.addEventListener('keydown',leave)
    document.addEventListener('visibilitychange',finish)
    video.muted=true
    let started=false
    function start(){
      if(started)return
      started=true
      video.play().catch(()=>{if(video.isConnected&&video.paused)finish()})
    }
    // Let decoding and the first layout settle together on cold visits.
    // Bound the wait on browsers that cannot estimate buffered playback.
    const delay=setTimeout(start,340)
    if(video.readyState>=4)start()
    else video.addEventListener('canplaythrough',start,{once:true})
    if(typeof video.requestVideoFrameCallback==='function')id=video.requestVideoFrameCallback(next)
    else frame=requestAnimationFrame(tick)
    return ()=>{
      clearTimeout(timeout);clearTimeout(delay);cancelAnimationFrame(frame)
      video.removeEventListener('canplaythrough',start)
      if(id)video.cancelVideoFrameCallback(id)
      screen.disconnect()
      document.removeEventListener('keydown',leave)
      document.removeEventListener('visibilitychange',finish)
    }
  },[finish,tall])
  return <div className="arrival" onClick={finish}>
    <div className="arrival-picture">
      <video ref={stage} poster={poster} src={movie} muted playsInline preload="auto" disablePictureInPicture aria-hidden="true" tabIndex={-1} onEnded={finish} onError={finish}/>
    </div>
    <div className="arrival-sign" aria-hidden="true"/>
    <button className="intro-skip cta" type="button">Skip intro <Icon name="arrow" size={16}/></button>
    <div aria-hidden="true" className="exposure"/>
  </div>
}
