'use client'
import {useEffect, useRef} from 'react'
import {ease, opening, shutter, dust} from './optics'

type Props = {intro:boolean, paused:boolean, finish:()=>void}

export default function Scene({intro,paused,finish}:Props) {
  const canvas = useRef<HTMLCanvasElement>(null)
  useEffect(()=>{
    const screen=canvas.current!
    const ctx=screen.getContext('2d')
    if(!ctx || paused) {
      if(intro)finish()
      return
    }
    const stage=screen.parentElement!
    let visible=true, frame=0, start=0, last=0, x=0, y=0, tx=0, ty=0
    let size=0, detail=.55
    function resize() {
      size=Math.min(1280,Math.round(screen.clientWidth*Math.min(1.6,window.devicePixelRatio)))
      screen.width=screen.height=size
      detail=size>890?.65:.42
    }
    function move(e: PointerEvent) {
      tx=(e.clientX/innerWidth-.75)*10
      ty=(e.clientY/innerHeight-.5)*12
    }
    function rest(){tx=0;ty=0}
    function paint(now:number) {
      if(!visible || document.hidden)return
      frame=requestAnimationFrame(paint)
      const delta=now-last
      if(delta<(intro?15:31))return
      if(!start)start=now
      if(intro && last>0 && delta>58)detail=.34
      last=now
      const t=(now-start)/1000
      const g=ctx!
      g.setTransform(size/1000,0,0,size/1000,size/2,size/2)
      g.clearRect(-500,-500,1000,1000)
      const light=document.documentElement.dataset.theme==='light'
      if(intro) {
        if(t>=3.5){finish();return}
        const opacity=1-ease((t-2.48)/.83)
        const shade=g.createRadialGradient(0,0,235,0,0,373)
        shade.addColorStop(0,'rgba(3,10,4,'+opacity+')')
        shade.addColorStop(1,'rgba(3,10,4,0)')
        g.fillStyle=shade
        g.fillRect(-390,-390,780,780)
        dust(g,t,500)
        opening(g,t,detail)
      }else{
        x+=(tx-x)*.14
        y+=(ty-y)*.14
        const gazeX=x+Math.sin(t*.7)*1.6, gazeY=y+Math.cos(t*.5)*1.3
        const breath=Math.sin(t*1.17)
        shutter(g,88,.63+.055*breath+x*.009,.7+.07*breath+x*.014,gazeX,gazeY)
        const shine=g.createRadialGradient(-130-x*5,-126-y*6,0,-130-x*5,-126-y*6,120)
        shine.addColorStop(0,'rgba(255,255,217,.11)')
        shine.addColorStop(1,'rgba(255,255,237,0)')
        g.fillStyle=shine
        g.fillRect(-340,-340,480,480)
        dust(g,t,290,light)
      }
    }
    function wake(){
      cancelAnimationFrame(frame)
      if(visible && !document.hidden)frame=requestAnimationFrame(paint)
    }
    const observer=new IntersectionObserver(([entry])=>{
      visible=entry.isIntersecting
      if(!visible && intro)finish()
      wake()
    })
    const resizer=new ResizeObserver(resize)
    resize()
    resizer.observe(screen)
    observer.observe(stage)
    document.addEventListener('visibilitychange',wake)
    window.addEventListener('pointermove',move,{passive:true})
    document.documentElement.addEventListener('pointerleave',rest)
    return ()=>{
      cancelAnimationFrame(frame)
      observer.disconnect()
      resizer.disconnect()
      document.removeEventListener('visibilitychange',wake)
      window.removeEventListener('pointermove',move)
      document.documentElement.removeEventListener('pointerleave',rest)
      ctx.clearRect(-500,-500,1000,1000)
    }
  },[intro,paused,finish])
  return <div aria-hidden="true" className="eye"><canvas ref={canvas}/></div>
}
