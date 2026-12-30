import {ramp,lerp} from './loom'

type Pen=CanvasRenderingContext2D
const {PI,sin,cos,sqrt,min,max,abs}=Math
const tau=2*PI

// Each silhouette is sampled once in a neutral pose. The front arm rotates
// independently around the shoulder. Both index tips meet at (400,135).
const stance=`M234 122
 C240 114 229 106 230 90 C230 75 242 66 257 68
 Q275 69 277 84 L276 91 L281 101 L277 102 L277 106 L275 108
 Q277 116 272 116 L262 116 L262 124
 C278 130 284 142 284 162 L278 208
 C279 237 283 245 280 263 L277 301
 Q284 333 278 376 L281 385 L296 393 L296 397 L260 397 L257 383
 L256 333 L253 309 L248 267 L233 311 L213 376 L217 386 L228 393
 L226 397 L193 397 L195 380 L205 318 L209 292 L214 233 L220 211
 L218 172 L207 200 L196 238 L196 252 L191 265 L187 266 L188 253
 L183 268 L181 267 L181 247 L186 235 L190 196 L202 144
 Q205 133 219 130 Z`
const gesture=`M259 129 Q269 126 291 136 L323 141 Q333 139 347 138
 L367 134 Q374 129 381 132 L396 133 Q402 133 400 136 L385 137
 L392 142 Q394 145 390 145 L381 142 L387 147 Q387 150 383 149
 L376 146 L380 151 Q378 153 373 149 L366 145 L342 155 L318 161
 Q279 161 258 155 Q244 146 259 129 Z`
export function meeting(){
 const sample=document.createElement('canvas')
 sample.width=404;sample.height=402
 const p=sample.getContext('2d',{willReadFrequently:true})!
 let seed=42
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296
 const bodies:{x:number,y:number,part:number,side:number,phase:number,depth:number,delay:number,size:number,shade:number,spread:number}[]=[]
 for(const [part,path] of [stance,gesture].entries()){
  p.clearRect(0,0,404,402)
  p.fill(new Path2D(path))
  const pixels=p.getImageData(0,0,404,402).data
  for(const side of [-1,1]){
   for(let i=0;i<(part?6800:31000);i++){
    const x=part?246+rand()*156:174+rand()*125
    const y=part?125+rand()*39:63+rand()*337
    const index=(Math.floor(y)*404+Math.floor(x))*4+3
    if(pixels[index]<96)continue
    const edge=pixels[index+12]===0||pixels[index-12]===0||pixels[index-4848]===0
    const depth=rand(),phase=rand()*tau
    const bright=edge||rand()<.22||(part&&x>364)
    const shade=bright?3:rand()<.45?2:1
    const spread=rand()**8*(x<350?10:2)
    bodies.push({x,y,part,side,phase,depth,delay:rand()*.54+.26*(1-y/400),size:.65+rand()**2*1.28,shade,spread})
   }
  }
 }
 const mist=Array.from({length:6100},()=>({u:rand(),v:rand(),j:rand(),depth:rand(),q:rand()}))
 return function draw(g:Pen,w:number,h:number,t:number,day:boolean,reach:number,still:boolean){
  const time=still?0:t
  const join=ramp(0,1,reach),loose=1-join
  const arrive=still?2.6:t
  const fade=ramp(0,1.15,arrive)
  const k=min(w/760,h/438)
  g.translate(w/2-400*k,h/2-228*k);g.scale(k,k)
  const shades=day?['#648754','#52834c','#2c6244','#143725']:['#688660','#74b886','#c6f3a4','#f5ffdd']
  const layers=Array.from({length:4},()=>new Path2D())
  const high=shades[3]
  g.globalCompositeOperation=day?'source-over':'lighter'
  // Thin sheets of light passing in front of and behind the figures.
  g.fillStyle=day?'#376a40':'#ceffae'
  for(const {u,v,j,depth,q} of mist){
   const x=((u+time*(.007+.022*depth))%1)*920-60
   const sea=q<.81
   const y=sea?337+55*sin(.006*x+.42*time+depth*2.6)+44*(depth-.5)+sin(.014*x-time*.35)*13+(j-.5)*(4+v**3*94):j*460
   const r=.42+1.55*v**5
   g.globalAlpha=fade*(sea?.35:.24)*(.34+.66*j)*(.8+.2*cos(q*17+time))
   g.fillRect(x,y,r,r)
  }
  // A pair of narrow crests links the two sides without bridging the hands.
  for(let band=0;band<3;band++){
    const ridge=new Path2D()
    for(let i=band;i<mist.length;i+=3){
      const {u,j,v,q}=mist[i]
      const x=((u+time*.014)%1)*870-35
      const y=314+band*29+sin(x*.006+band*.77-time*.47)*27
        +36*sin(x*.0032+time*.51)+(v-.5)*(4+28*j**3)
      const sz=.58+q*q*1.16
      ridge.rect(x,y,sz,sz)
    }
    g.globalAlpha=fade*(band===0?.48:.29);g.fill(ridge)
  }
  for(const dot of bodies){
   const {part,phase,depth,side,delay,shade,spread}=dot
   const arm=part===1
   const sway=loose*(.43+.043*sin(time*1.12+side))
   let x=dot.x,y=dot.y
   if(arm){
    const angle=sway,dx=x-264,dy=y-143
    x=264+dx*cos(angle)-dy*sin(angle)
    y=143+dx*sin(angle)+dy*cos(angle)
   }
   // Weight transfers first at the chest, then through the shoulder.
   const lean=1-ramp(154,390,y)
   x-=loose*lean*(15+1.8*sin(time+side))
   if(side>0&&!arm)x+=sin(y*.039)*4-1
   const s=ramp(delay*.8,delay*.8+.82,arrive)
   const drift=(1-s)*(1-s)
   const jitter=spread+.42
   const xx=400+side*(400-x)+jitter*sin(phase+time*.56)+drift*(side*(200+depth*310)+105*sin(phase+time*1.43))
   const yy=lerp(340+123*cos(phase+.72*time),y,s)+jitter*cos(phase+time*.77)+s*(1-s)*210*sin(phase+time)
   if(yy>390+15*sin(xx*.044+depth*7))continue
   const l=shade===3||side>0?shade:shade-1
   const size=dot.size*(.83+.19*cos(time*1.8+phase))*(.64+.36*s)
   layers[l].rect(xx,yy,size,size)
  }
  for(let i=0;i<4;i++){
   g.fillStyle=shades[i];g.globalAlpha=fade*[.34,.55,.72,.94][i];g.fill(layers[i])
  }
  const energy=ramp(.84,1,join)*fade
  if(energy>.001){
   const spot=g.createRadialGradient(400,135,0,400,135,54)
   spot.addColorStop(0,high);spot.addColorStop(.11,day?'#508e57ae':'#c6ffacbd');spot.addColorStop(.4,day?'#57995034':'#bfff9240');spot.addColorStop(1,day?'#79a86400':'#71f59400')
   g.globalAlpha=energy*(.75+.11*sin(time*3))
   g.fillStyle=spot;g.fillRect(343,78,114,114)
   g.fillStyle=high;g.fillRect(396,134,8,2.3)
   for(let j=0;j<42;j++){
    const a=j*2.4,r=((time*.56+j*.618)%1)
    g.globalAlpha=energy*(1-r)*.9
    g.fillRect(400+cos(a)*r*58,135+sin(a)*r*54,1.5,1.5)
   }
  }
 }
}
