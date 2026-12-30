import {motionOff} from './motion'

// Leave a short double exposure just behind the OS pointer. A small, moving
// surface keeps clearRect local even on a 4K monitor. No pointer replacement.
export function ghost(){
  const root=document.documentElement
  const reduce=matchMedia('(prefers-reduced-motion: reduce), (forced-colors: active)')
  const surface=document.createElement('canvas')
  const pen=surface.getContext('2d')
  if(!pen)return ()=>{}
  const dpr=Math.min(devicePixelRatio,2)
  surface.width=surface.height=Math.round(132*dpr)
  surface.className='pointer-echo'
  surface.setAttribute('aria-hidden','true')
  const tail=[{x:0,y:0,lag:13},{x:0,y:0,lag:27},{x:0,y:0,lag:48}]
  let x=0,y=0,last=0,time=0,id=0,show=false
  let lit:HTMLElement|null=null
  function reset(){
    cancelAnimationFrame(id)
    id=0;time=0;last=0;show=false
    lit?.removeAttribute('data-lit')
    lit=null
    surface.remove()
  }
  function paint(now:number){
    id=0
    if(motionOff()||document.hidden){reset();return}
    const dt=Math.min(36,Math.max(1,now-last||16))
    last=now
    const age=Math.max(0,now-time)
    const light=root.dataset.theme==='light'
    const tint=light?'#244c2a':'#ccfbaf'
    const sign=pen!
    sign.setTransform(1,0,0,1,0,0)
    sign.clearRect(0,0,surface.width,surface.height)
    const distance=Math.hypot(tail[2].x-x,tail[2].y-y)
    const fade=Math.min(1,distance/16)*Math.max(0,1-age/102)
    if(distance<.7||fade<.02){
      surface.remove()
      last=0
      return
    }
    surface.style.transform='translate3d('+Math.round(x-66)+'px,'+Math.round(y-66)+'px,0)'
    const scale=Math.min(1,42/distance)
    const points=tail.map(p=>[(p.x-x)*scale,(p.y-y)*scale])
    sign.setTransform(dpr,0,0,dpr,66*dpr,66*dpr)
    const [a,b,c]=points
    const grad=sign.createLinearGradient(0,0,c[0],c[1])
    grad.addColorStop(0,tint+'aa');grad.addColorStop(.42,tint+'4a');grad.addColorStop(1,tint+'00')
    sign.strokeStyle=grad
    sign.lineCap='round'
    sign.beginPath()
    sign.moveTo(0,0)
    sign.bezierCurveTo(a[0],a[1],b[0],b[1],c[0],c[1])
    sign.globalAlpha=.14*fade
    sign.lineWidth=8
    sign.stroke()
    sign.globalAlpha=.33*fade
    sign.lineWidth=1.7
    sign.stroke()
    for(let i=1;i>=0;i--){
      sign.save()
      sign.translate(points[i][0],points[i][1])
      sign.globalAlpha=(i?.076:.2)*fade
      sign.scale(i?.76:.91,i?.76:.91)
      sign.fillStyle=tint
      sign.beginPath()
      sign.moveTo(0,0);sign.lineTo(1.9,14);sign.lineTo(5.6,9.6)
      sign.lineTo(11.6,8.5);sign.closePath();sign.fill()
      sign.restore()
    }
    for(const p of tail){
      const blend=1-Math.exp(-dt/p.lag)
      p.x+=(x-p.x)*blend;p.y+=(y-p.y)*blend
    }
    id=requestAnimationFrame(paint)
  }
  function track(e:PointerEvent){
    const el=e.target instanceof Element?e.target:null
    if(e.pointerType!=='mouse'||e.buttons||!el||motionOff()||el.closest('input,textarea,select,[contenteditable],video,.arrival,.orbit-stage')){
      if(show||lit)reset()
      return
    }
    const tile=el.closest<HTMLElement>('.tile-window,.expertise details')
    if(tile!==lit){lit?.removeAttribute('data-lit');lit=tile}
    if(tile){
      const r=tile.getBoundingClientRect()
      tile.style.setProperty('--shine-x',Math.round(e.clientX-r.left)+'px')
      tile.style.setProperty('--shine-y',Math.round(e.clientY-r.top)+'px')
      tile.setAttribute('data-lit','')
    }
    const now=performance.now()
    const jump=!show||now-time>145||Math.hypot(e.clientX-x,e.clientY-y)>260
    time=now;x=e.clientX;y=e.clientY;show=true
    if(jump){for(const p of tail){p.x=x;p.y=y};surface.remove();return}
    const holder=el.closest('dialog[open]')||document.body
    if(surface.parentElement!==holder)holder.appendChild(surface)
    if(!id)id=requestAnimationFrame(paint)
  }
  const c=new AbortController()
  const options={passive:true,signal:c.signal}
  window.addEventListener('pointermove',track,options)
  for(const name of ['blur','pointerdown','pointercancel','keydown','resize']){
    window.addEventListener(name,reset,options)
  }
  window.addEventListener('scroll',reset,{...options,capture:true})
  root.addEventListener('pointerleave',reset,options)
  document.addEventListener('visibilitychange',reset,options)
  reduce.addEventListener('change',reset,options)
  return ()=>{reset();c.abort()}
}
