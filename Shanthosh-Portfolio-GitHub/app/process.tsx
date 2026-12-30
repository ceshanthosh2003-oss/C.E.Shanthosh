'use client'
import {useEffect,useRef,useState} from 'react'
import {pipeline} from './catalogue'

export function Process(){
  const [follow,toggle]=useState(false)
  const [current,set]=useState(0)
  const list=useRef<HTMLOListElement>(null)
  useEffect(()=>{
    if(!follow)return
    const steps=Array.from(list.current!.children)
    function check(){
      const index=steps.reduce((i,step,j)=>step.getBoundingClientRect().top<innerHeight*.48?j:i,0)
      set(index)
    }
    check()
    window.addEventListener('scroll',check,{passive:true})
    return ()=>window.removeEventListener('scroll',check)
  },[follow])
  return <section className="chapter columns process" aria-label="Production process">
    <div><h2>From brief<br/> to delivery</h2>
      <button className="text-action" aria-expanded={follow} onClick={()=>toggle(!follow)}>{follow?'Hide the process':'Follow the process'} <span>{follow?'−':'+'}</span></button>
    </div>
    {follow?<ol ref={list}>{pipeline.map(([title,text],i)=><li key={title} aria-current={i===current?'step':undefined}><h3>{title}</h3><p>{text}</p></li>)}</ol>:
      <p>What happens between the brief and the final export? Follow a commercial through planning, the shoot and post-production.</p>}
  </section>
}
