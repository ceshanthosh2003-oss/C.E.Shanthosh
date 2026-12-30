'use client'
import {useEffect,useRef} from 'react'
import {mountRig,type Rig} from './eye-rig'
import {ease} from './optics'

type Props={intro:boolean,paused:boolean,light:boolean,finish:()=>void}

export default function Scene({intro,paused,light,finish}:Props){
  const stage=useRef<HTMLDivElement>(null)
  const lighting=useRef<((day:boolean)=>void)|null>(null)
  useEffect(()=>{lighting.current?.(light)},[light])
  const target=useRef<{x:number,y:number}|undefined>(undefined)
  useEffect(()=>{
    const host=stage.current!
    if(paused||intro){target.current=undefined;if(paused&&intro)finish();return}
    let visible=false,raf=0,last=0,blinking=0,timer=0,neutral=0
    let pointer=target.current
    let day=document.documentElement.dataset.theme==='light'
    let holdUntil=0
    let dirty=true,alive=true
    function wake(){if(alive && visible && !document.hidden && !raf)raf=requestAnimationFrame(paint)}
    const eyes=Array.from(host.querySelectorAll<HTMLCanvasElement>('.sphere')).map(canvas=>{
      return {canvas,loaded:false,rig:undefined as Rig|null|undefined,x:0,y:0,cx:0,cy:0,scale:1}
    })
    lighting.current=next=>{
      if(day===next)return
      day=next
      for(const eye of eyes)eye.rig?.relight(day)
      wake()
    }
    // Hold the last drawn gaze from before the old snapshot until the
    // crossfade is almost complete. Keep collecting pointer coordinates.
    function alignIris(){holdUntil=performance.now()+585}
    function measure(){
      for(const eye of eyes){
        const box=eye.canvas.getBoundingClientRect()
        eye.cx=box.left+box.width*.496
        eye.cy=box.top+box.height*.48
        eye.scale=Math.max(90,box.width*.22)
      }
      dirty=false
    }
    function resize(){
      for(const {canvas} of eyes){
        const width=Math.min(1440,Math.round(canvas.clientWidth*Math.min(devicePixelRatio,1.6)))
        if(canvas.width!==width){canvas.width=width;canvas.height=Math.round(width/1.5)}
      }
      dirty=true
      wake()
    }
    function schedule(){
      clearTimeout(timer)
      if(!visible||document.hidden||intro)return
      timer=window.setTimeout(()=>{blinking=performance.now();wake()},4200+Math.random()*3900)
    }
    function paint(now:number){
      raf=0
      if(!alive||document.hidden||!visible)return
      if(dirty)measure()
      const dt=last&&now-last<100?Math.max(1,Math.min(34,now-last)):13
      last=now
      if(!pointer&&!blinking&&eyes.every(eye=>eye.rig===undefined))return
      const age=now-blinking
      const lid=blinking?(age<95?ease(age/95):1-ease((age-95)/160)):0
      if(blinking&&age>=255){blinking=0;schedule()}
      let moving=!!blinking
      for(const eye of eyes){
        if(eye.rig===undefined){
          eye.rig=mountRig(eye.canvas,day,false,()=>{eye.loaded=true;last=0;wake()})
        }
        if(!eye.loaded)continue
        const dx=pointer?(pointer.x-eye.cx)/eye.scale:0
        const dy=pointer?(pointer.y-eye.cy)/eye.scale:0
        const norm=Math.sqrt(1+dx*dx+dy*dy)
        const yaw=dx/norm*.242, pitch=dy/norm*.179
        const alpha=now<holdUntil?0:1-Math.exp(-dt/66)
        eye.x+=alpha*(yaw-eye.x)
        eye.y+=alpha*(pitch-eye.y)
        if(Math.abs(yaw-eye.x)+Math.abs(pitch-eye.y)>.0006)moving=true
        eye.rig?.draw(eye.x,eye.y,lid)
      }
      if(moving)wake();else last=0
    }
    function rest(){
      clearTimeout(neutral)
      target.current=pointer=undefined
      wake()
    }
    function aim(x:number,y:number,short=false){
      clearTimeout(neutral)
      pointer={x,y}
      target.current=short?undefined:pointer
      if(short)neutral=window.setTimeout(rest,820)
      wake()
    }
    function move(e:PointerEvent){
      if(e.pointerType==='touch'&&e.type==='pointermove')return
      aim(e.clientX,e.clientY,e.pointerType==='touch')
    }
    function focus(e:Event){
      const el=e.target
      if(el instanceof Element && el.matches(":focus-visible") && el.closest('a,button,dialog,summary')){
        const rect=el.getBoundingClientRect()
        aim(rect.x+rect.width/2,rect.y+rect.height/2,true)
      }
    }
    function scroll(){dirty=true;wake()}
    function visibility(){
      cancelAnimationFrame(raf);raf=0
      if(document.hidden||!visible){rest();blinking=0}
      if(visible&&!document.hidden&&!intro){
        for(const eye of eyes)if(eye.rig===undefined)eye.rig=mountRig(eye.canvas,day,false,()=>{eye.loaded=true;last=0;wake()})
      }
      schedule();wake()
    }
    const observer=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;visibility()})
    const resizer=new ResizeObserver(resize)
    observer.observe(host)
    resizer.observe(host)
    resize()
    const events=new AbortController()
    const opts={passive:true,signal:events.signal}
    window.addEventListener('palette-dissolve',alignIris,opts)
    window.addEventListener('pointermove',move,opts)
    window.addEventListener('pointerdown',move,opts)
    window.addEventListener('scroll',scroll,opts)
    window.addEventListener('blur',rest,opts)
    document.documentElement.addEventListener('pointerleave',rest,opts)
    document.addEventListener('focusin',focus,opts)
    document.addEventListener('visibilitychange',visibility,opts)
    return ()=>{
      lighting.current=null
      alive=false;events.abort()
      resizer.disconnect();observer.disconnect()
      cancelAnimationFrame(raf);clearTimeout(timer);clearTimeout(neutral)
      eyes.forEach(eye=>eye.rig?.free())
    }
  },[intro,paused,finish])
  return <div ref={stage} className="eye" aria-hidden>
    <div className="socket"><canvas className="sphere"/></div>
  </div>
}
