'use client'
import {useEffect,useRef} from 'react'
import {ghost} from './ghost'
import {ramp} from './loom'

const preference='(prefers-reduced-motion: reduce), (forced-colors: active)'
export const motionOff=()=>document.documentElement.dataset.paused==='true'||matchMedia(preference).matches||
  !!(navigator as Navigator&{connection?:{saveData?:boolean}}).connection?.saveData

// Keep the glass controls live while the page crossfades behind them.
export function changePalette(commit:()=>void){
  if(motionOff()||!document.startViewTransition){commit();return}
  window.dispatchEvent(new Event('palette-dissolve'))
  const swap=document.startViewTransition(commit)
  swap.ready.catch(()=>{})
}

export function Switches({light,sound,theme,audio}:{
  light:boolean,sound:boolean,theme:(el:HTMLButtonElement)=>void,audio:()=>void
}){
  const controls=useRef<HTMLDivElement>(null)
  useEffect(()=>{
    const el=controls.current!
    const id=requestAnimationFrame(()=>{el.dataset.alive='true'})
    return ()=>cancelAnimationFrame(id)
  },[])
  return <div ref={controls} className="switches">
    <button className="glass-switch illumination" aria-label="Light theme" aria-pressed={light} title={light?'Use dark theme':'Use light theme'}
      type="button" onClick={e=>theme(e.currentTarget)}>
      <span className="switch-word" aria-hidden="true"><b>Dark</b><b>Light</b></span>
      <span className="glass-lens" aria-hidden="true">
        <svg width="29" height="29" viewBox="0 0 32 32" className="eclipse">
          <defs><mask id="occultation"><rect width="32" height="32" fill="white"/><circle className="lunar-mask" r="8.2" cx="16" cy="16" fill="black"/></mask></defs>
          <circle className="corona" cx="16" cy="16" r="8.8" stroke="currentColor" strokeWidth="1" fill="none"/>
          <g className="rays">{Array.from({length:10},(_,i)=><path key={i} transform={'rotate('+36*i+' 16 16)'} d="M16 3v2" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"/>)}</g>
          <circle cx="16" cy="16" r="8.5" fill="currentColor" mask="url(#occultation)"/>
        </svg>
      </span>
    </button>
    <button className="glass-switch audio" type="button" aria-label="Interface sound" aria-pressed={sound} title={sound?'Mute interface sounds':'Enable interface sounds'} onClick={audio}>
      <span className="switch-word" aria-hidden="true"><b>Off</b><b>On</b></span>
      <span className="glass-lens" aria-hidden="true"><span className="wave"><i/><i/><i/><i/><i/><i/><i/></span></span>
    </button>
  </div>
}

// A lobe of clear liquid, a smaller satellite and a trailing drop. Each
// contour has an independent phase so its edge rolls as it passes a frame.
function inkPath(w:number,h:number,t:number,mirror:boolean){
  let path=''
  const tau=2*Math.PI
  for(let j=0;j<3;j++){
    const u=ramp(j*.095,.99,t)
    const x0=[.15,.75,.48][j],y0=[.32,.72,.06][j]
    const cx=w*(mirror?1-x0:x0),cy=h*y0
    const r=Math.hypot(w,h)*[1.34,.88,.61][j]*u**1.16
    const points=[]
    for(let i=0;i<44;i++){
      const a=tau*i/44
      const f=1+(1-u)*(.29*Math.sin(3*a+u*5+j)+.17*Math.sin(5*a-u*4+j*2)+.085*Math.sin(8*a+u*6))
      points.push([cx+Math.cos(a)*r*f,cy+Math.sin(a)*r*f*.76])
    }
    const first=points[0],tail=points[points.length-1]
    path+='M'+(tail[0]+first[0])*.5+' '+(tail[1]+first[1])*.5
    for(let i=0;i<points.length;i++){
      const [a,b]=points[i],n=points[(i+1)%points.length]
      path+='Q'+a+' '+b+' '+(a+n[0])*.5+' '+(b+n[1])*.5
    }
    path+='Z'
  }
  return 'path("'+path.replace(/\.([0-9])\d+/g,'.$1')+'")'
}

export function Motion(){
  useEffect(ghost,[])
  useEffect(()=>{
    const reduce=matchMedia(preference)
    if(!window.IntersectionObserver||!Element.prototype.animate)return
    const shots='.tile-window,.case-poster,.open-orbit,.drop-film'
    const titles='.chapter>h2,.work-top h2,.columns>div>h2,.timeline-top h2,.studio-heading h1,.project-title'
    const lines='.expertise details,.story p,.phase,.case-facts>div,.profile>h3,.film-row'
    const all=[shots,titles,lines].join(',')
    const watched=new WeakSet<Element>()
    const running=new Map<Element,Animation[]>()
    function end(el:Element){
      const effects=running.get(el)
      running.delete(el)
      effects?.forEach(anim=>anim.cancel())
      el.querySelector(':scope>.frosted-frame')?.remove()
    }
    function reveal(el:HTMLElement){
      if(motionOff()||el.closest('dialog:not([open])')||!el.isConnected)return
      const rect=el.getBoundingClientRect()
      if(!rect.width||rect.bottom<0||rect.top>=innerHeight)return
      const effects:Animation[]=[]
      if(el.matches(shots)){
        const img=el.querySelector<HTMLImageElement>('img')
        const surface=img||el
        if(img){
          const under=img.cloneNode(false) as HTMLImageElement
          under.alt='';under.className='frosted-frame';under.setAttribute('aria-hidden','true')
          under.loading='eager';el.insertBefore(under,img)
        }
        const duration=innerWidth<700?740:930
        if(CSS.supports('clip-path','path("M0 0L10 0Z")')){
          const mirror=rect.x>innerWidth*.4
          const keys=Array.from({length:18},(_,i)=>({clipPath:inkPath(rect.width,rect.height,i/17,mirror)}))
          effects.push(surface.animate(keys,{duration,easing:'cubic-bezier(.28,.57,.28,1)'}))
        }
        effects.push(surface.animate([{opacity:.12,filter:'blur(7px)'},{opacity:1,filter:'blur(0px)',offset:.72},{opacity:1,filter:'none'}],{duration}))
      }else{
        const title=el.matches(titles)
        const delay=el.matches('.expertise details,.case-facts>div')?40*Array.prototype.indexOf.call(el.parentElement?.children,el):0
        effects.push(el.animate([
          {opacity:title?.52:.42,transform:'translateY('+(title?23:13)+'px)',filter:title?'blur(2px)':'none'},
          {opacity:1,transform:'translateY(0)',filter:'none'}
        ],{duration:title?640:440,delay,fill:'backwards',easing:'cubic-bezier(.17,.83,.24,1)'}))
      }
      running.set(el,effects)
      Promise.all(effects.map(a=>a.finished)).then(()=>{if(running.get(el)===effects)end(el)}).catch(()=>{})
    }
    const observer=new IntersectionObserver(entries=>{
      for(const entry of entries){
        if(!entry.isIntersecting||entry.intersectionRect.height<1)continue
        observer.unobserve(entry.target)
        reveal(entry.target as HTMLElement)
      }
    },{threshold:[0,.025,.09],rootMargin:'0px 0px -2% 0px'})
    function add(el:Element){
      if(!watched.has(el)){watched.add(el);observer.observe(el)}
    }
    function watch(tree:Element){
      if(tree.matches(all))add(tree)
      tree.querySelectorAll(all).forEach(add)
    }
    watch(document.body)
    function cancel(){for(const el of running.keys())end(el)}
    const mutations=new MutationObserver(records=>{
      for(const rec of records){
        if(rec.type==='attributes'){if(motionOff())cancel();continue}
        rec.addedNodes.forEach(n=>{if(n instanceof Element&&!n.matches('.frosted-frame,.pointer-echo'))watch(n)})
        rec.removedNodes.forEach(n=>{
          if(!(n instanceof Element)||n.matches('.frosted-frame,.pointer-echo'))return
          if(watched.has(n))observer.unobserve(n)
          n.querySelectorAll(all).forEach(el=>observer.unobserve(el))
        })
      }
    })
    mutations.observe(document.body,{childList:true,subtree:true})
    mutations.observe(document.documentElement,{attributes:true,attributeFilter:['data-paused']})
    const focus=(event:FocusEvent)=>{
      const el=event.target
      if(el instanceof Element)for(const node of running.keys())if(node.contains(el)||el.contains(node))end(node)
    }
    document.addEventListener('focusin',focus)
    reduce.addEventListener('change',cancel)
    return ()=>{observer.disconnect();mutations.disconnect();cancel();reduce.removeEventListener('change',cancel);document.removeEventListener('focusin',focus)}
  },[])
  return null
}
