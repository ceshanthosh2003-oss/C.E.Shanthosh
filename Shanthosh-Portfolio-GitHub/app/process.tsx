'use client'
import {useEffect,useRef} from 'react'
import {pipeline} from './catalogue'
import {fitCanvas,lerp,clamp,ramp,specks,spiral} from './loom'
import {Icon} from './symbols'

export function Process(){
  const field=useRef<HTMLCanvasElement>(null)
  const list=useRef<HTMLOListElement>(null)
  useEffect(()=>{
    const plate=field.current!,steps=list.current!
    const g=plate.getContext('2d')
    if(!g||!window.ResizeObserver||!window.IntersectionObserver)return
    const root=document.documentElement
    const reduce=matchMedia('(prefers-reduced-motion: reduce), (forced-colors: active)')
    let frame=0,last=0,clock=0,w=0,h=0,visible=false,current=-1
    let pos=0,dest=0,fresh=true
    function stopped(){
      return reduce.matches||root.dataset.paused==='true'||!!(navigator as Navigator&{connection?:{saveData:boolean}}).connection?.saveData
    }
    function wake(){
      if(!frame&&visible&&!document.hidden)frame=requestAnimationFrame(draw)
    }
    function resize(){
      ;({w,h}=fitCanvas(plate,innerWidth<720?1.5:1))
      measure()
    }
    function measure(){
      if(!visible)return
      const box=steps.getBoundingClientRect()
      dest=clamp((innerHeight*.83-box.top)/(box.height+innerHeight*.56))
      if(fresh){pos=dest;fresh=false}
      const idx=Math.max(0,Math.min(steps.children.length-1,
        Math.floor((innerHeight*.52-box.top)/box.height*steps.children.length)))
      if(current!==idx){
        steps.children[current]?.removeAttribute('aria-current')
        steps.children[idx]?.setAttribute('aria-current','step')
        current=idx
      }
      wake()
    }
    function draw(now:number){
      frame=0
      if(!visible||document.hidden||!w||!h)return
      const fixed=stopped()
      if(now-last<31&&!fixed){wake();return}
      const dt=last?Math.min(.075,(now-last)/1000):.03
      last=now
      if(!fixed)clock+=dt
      pos=fixed?.43:lerp(pos,dest,1-Math.exp(-dt*11))
      const light=root.dataset.theme==='light'
      const compact=w<720
      const cloud=1-ramp(.01,.19,pos)
      const wave=ramp(.716,.88,pos)
      const radius=compact?Math.min(w*.113,h*.112):Math.min(w*.099,h*.165)
      g!.clearRect(0,0,w,h)
      g!.save()
      g!.translate(lerp(compact?w*.18:w*.5,w*.5,wave),lerp(h*.5,h*.48,wave))
      specks(g!,w*1.3,h,clock,.035*Math.sin(clock),light)
      g!.rotate(-.11*wave)
      spiral(g!,lerp(h,w*1.13,wave),radius,clock*.56+pos*10,cloud,wave,0,light,compact)
      g!.restore()
      if(!fixed)wake()
    }
    const changes=new MutationObserver(()=>{last=0;wake()})
    changes.observe(root,{attributes:true,attributeFilter:['data-theme','data-paused']})
    const watch=new IntersectionObserver(([entry])=>{
      visible=entry.isIntersecting
      if(visible){fresh=true;last=0;measure()}
    })
    watch.observe(plate)
    const size=new ResizeObserver(resize)
    size.observe(plate)
    resize()
    reduce.addEventListener('change',wake)
    document.addEventListener('visibilitychange',wake)
    window.addEventListener('scroll',measure,{passive:true})
    return ()=>{
      cancelAnimationFrame(frame);size.disconnect();watch.disconnect();changes.disconnect()
      reduce.removeEventListener('change',wake)
      document.removeEventListener('visibilitychange',wake)
      window.removeEventListener('scroll',measure)
    }
  },[])
  return <section id="process" className="chapter timeline" aria-labelledby="process-heading">
    <div className="timeline-top"><h2 id="process-heading">From brief<br/> to final cut<em>.</em></h2>
      <p>I follow one idea through six stages, from the first conversation to the last frame.</p>
    </div>
    <div className="timeline-journey">
      <div className="timeline-stage" aria-hidden="true"><canvas ref={field}/></div>
      <ol ref={list}>{pipeline.map(([title,text],i)=><li key={title}>
        <div className="phase"><span className="phase-number">0{i+1}</span><h3>{title}</h3><p>{text}</p></div>
      </li>)}</ol>
    </div>
    <a className="text-action" href="#about">My story <Icon name="angle" size={17}/></a>
  </section>
}
