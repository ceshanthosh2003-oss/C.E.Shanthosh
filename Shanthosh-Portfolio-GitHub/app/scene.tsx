'use client'
import {useEffect,useRef} from 'react'
import {mountRig,type Rig} from './eye-rig'
import {dust, ease, opening} from './optics'

type Props={intro:boolean,paused:boolean,paired:boolean,light:boolean,finish:()=>void}

export default function Scene({intro,paused,paired,light,finish}:Props){
  const stage=useRef<HTMLDivElement>(null)
  const target=useRef<{x:number,y:number}|undefined>(undefined)
  useEffect(()=>{
    const host=stage.current!
    const ident=host.querySelector<HTMLCanvasElement>('.ident')!
    const g=ident.getContext('2d')
    if(paused||!g){target.current=undefined;if(intro)finish();return}
    let visible=false,raf=0,last=0,start=0,blinking=0,timer=0,neutral=0
    let pointer=target.current
    let dirty=true,alive=true
    function wake(){if(alive && visible && !document.hidden && !raf)raf=requestAnimationFrame(paint)}
    const eyes=Array.from(host.querySelectorAll<HTMLCanvasElement>('.sphere')).map(canvas=>{
      return {canvas,rig:undefined as Rig|null|undefined,x:0,y:0,cx:0,cy:0,scale:1,flip:canvas.classList.contains('reverse')?-1:1}
    })
    function measure(){
      for(const eye of eyes){
        const box=eye.canvas.getBoundingClientRect()
        eye.cx=box.left+box.width*(eye.flip>0?.496:.504)
        eye.cy=box.top+box.height*.48
        eye.scale=Math.max(90,box.width*.22)
      }
      dirty=false
    }
    function resize(){
      for(const {canvas} of eyes){
        const width=Math.min(1560,Math.round(canvas.clientWidth*Math.min(devicePixelRatio,1.6)))
        canvas.width=width
        canvas.height=Math.round(width/1.5)
      }
      ident.width=ident.height=intro?Math.min(1024,Math.round(ident.clientWidth*1.25)):1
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
      if(!start)start=now
      const dt=last?Math.min(50,now-last):16
      last=now
      const t=(now-start)/1000
      if(intro){
        if(t>=3.5){finish();return}
        const size=ident.width
        g!.setTransform(size/1000,0,0,size/1000,size/2,size/2)
        g!.clearRect(-500,-500,1000,1000)
        const shade=g!.createRadialGradient(0,0,235,0,0,373)
        shade.addColorStop(0,'rgba(3,10,4,'+(1-ease((t-2.48)/.83))+')')
        shade.addColorStop(1,'rgba(3,10,4,0)')
        g!.fillStyle=shade
        g!.fillRect(-390,-390,780,780)
        dust(g!,t,size>780?320:180)
        opening(g!,t,size>780?.46:.29)
        wake()
        return
      }
      if(!pointer&&!blinking&&eyes.every(eye=>eye.rig===undefined))return
      const age=now-blinking
      const lid=blinking?(age<95?ease(age/95):1-ease((age-95)/160)):0
      if(blinking&&age>=255){blinking=0;schedule()}
      let moving=!!blinking
      for(const eye of eyes){
        if(eye.rig===undefined)eye.rig=mountRig(eye.canvas,light,false,wake)
        const dx=pointer?(pointer.x-eye.cx)/eye.scale:0
        const dy=pointer?(pointer.y-eye.cy)/eye.scale:0
        const norm=Math.sqrt(1+dx*dx+dy*dy)
        const yaw=dx/norm*.36*eye.flip, pitch=dy/norm*.248
        const alpha=1-Math.exp(-dt/53)
        eye.x+=alpha*(yaw-eye.x)
        eye.y+=alpha*(pitch-eye.y)
        if(Math.abs(yaw-eye.x)+Math.abs(pitch-eye.y)>.0006)moving=true
        eye.rig?.draw(eye.x,eye.y,lid)
      }
      if(moving)wake()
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
      if(el instanceof Element && el.closest('a,button,dialog,summary')){
        const rect=el.getBoundingClientRect()
        aim(rect.x+rect.width/2,rect.y+rect.height/2,true)
      }
    }
    function scroll(){dirty=true;wake()}
    function visibility(){
      cancelAnimationFrame(raf);raf=0
      if(document.hidden||!visible){rest();blinking=0}
      schedule();wake()
    }
    const observer=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;visibility()})
    const resizer=new ResizeObserver(resize)
    observer.observe(host)
    resizer.observe(host)
    resize()
    const events=new AbortController()
    const opts={passive:true,signal:events.signal}
    window.addEventListener('pointermove',move,opts)
    window.addEventListener('pointerdown',move,opts)
    window.addEventListener('scroll',scroll,opts)
    window.addEventListener('blur',rest,opts)
    document.documentElement.addEventListener('pointerleave',rest,opts)
    document.addEventListener('focusin',focus,opts)
    document.addEventListener('visibilitychange',visibility,opts)
    return ()=>{
      alive=false;events.abort()
      resizer.disconnect();observer.disconnect()
      cancelAnimationFrame(raf);clearTimeout(timer);clearTimeout(neutral)
      eyes.forEach(eye=>eye.rig?.free())
      g.clearRect(-500,-500,1000,1000)
    }
  },[intro,paused,paired,light,finish])
  return <div ref={stage} className={'eye'+(paired?' paired':'')} aria-hidden>
    <div className="socket"><canvas className="sphere"/></div>
    {paired&&<div className="socket"><canvas className="sphere reverse"/></div>}
    <canvas className="ident"/>
  </div>
}
