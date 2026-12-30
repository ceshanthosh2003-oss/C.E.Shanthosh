// All coordinates are in CSS pixels. Move the camera through a coherent
// field of particles instead of resampling a noisy texture each frame.
type Pen=CanvasRenderingContext2D
const TAU=Math.PI*2
const {sin,cos,min,max,pow,hypot}=Math
export const clamp=(x:number)=>max(0,min(1,x))
export const ramp=(start:number,end:number,value:number)=>{
  const u=clamp((value-start)/(end-start))
  return u*u*(3-2*u)
}
export const lerp=(a:number,b:number,t:number)=>a+(b-a)*t
function random(index:number){
  let x=(index+4247)|0
  x=Math.imul(x^(x>>>16),0x7feb352d)
  x=Math.imul(x^(x>>>15),0x846ca68b)
  return ((x^(x>>>16))>>>0)/4294967296
}
export function fitCanvas(el:HTMLCanvasElement,limit=1.6){
  const w=el.clientWidth,h=el.clientHeight
  const dpr=min(limit,devicePixelRatio||1,Math.sqrt(2240000/max(1,w*h)))
  el.width=max(1,Math.round(w*dpr));el.height=max(1,Math.round(h*dpr))
  el.getContext('2d')?.setTransform(dpr,0,0,dpr,0,0)
  return {w,h}
}
function glow(g:Pen,x:number,y:number,r:number,rgb:string,strength:number){
  if(r<.2||strength<=.001)return
  const grad=g.createRadialGradient(x,y,0,x,y,r)
  grad.addColorStop(0,'rgba('+rgb+','+min(1,strength)+')')
  grad.addColorStop(.21,'rgba('+rgb+','+min(1,strength*.53)+')')
  grad.addColorStop(.55,'rgba('+rgb+','+min(1,strength*.135)+')')
  grad.addColorStop(1,'rgba('+rgb+',0)')
  g.fillStyle=grad;g.fillRect(x-r,y-r,r*2,r*2)
}
export function specks(g:Pen,w:number,h:number,time:number,drive:number,light=false){
  g.save()
  g.fillStyle=light?'#386331':'#dbffd5'
  const count=min(730,Math.floor(w*h*.00095)+100)
  for(let i=0;i<count;i++){
    const layer=random(i+566)
    const p=1+drive*layer*1.4
    const x=(random(i)-.5)*w*p+sin(time*.34+i)*layer*12
    const y=(random(i+1284)-.5)*h*p+cos(time*.25+i*3)*layer*15
    const size=.42+pow(layer,6)*1.55
    g.globalAlpha=layer*(.39+.27*sin(i+time*1.26))
    g.fillRect(x,y,size,size)
  }
  g.restore()
}

// Two filament bundles are projected from a common axis. The two rows
// exchange foreground and background as the camera turns up the axis.
export function spiral(g:Pen,h:number,radius:number,phase:number,cloud:number,wave:number,axial:number,light:boolean,small:boolean){
  g.save()
  const tilt=axial*Math.PI*.5
  const c=cos(tilt),s=sin(tilt)
  const rows=small?138:184
  const layers=small?10:13
  const spread=radius*(1+.06*sin(phase*.7))
  const main=light?'#173f22':'#edffcb',green=light?'#326b38':'#91ed7e'
  const field=light?'72,124,62':'99,211,70'
  const alpha=g.globalAlpha
  g.globalCompositeOperation=light?'multiply':'lighter'
  const batches:Path2D[]=Array.from({length:8},()=>new Path2D())
  const trails:Path2D[]=[new Path2D(),new Path2D()]
  const end=h*.6
  const shells=light?.67:1
  for(let i=0;i<=rows;i++){
    const u=2*i/rows-1, along=u*end
    const theta=u*6.45+phase
    const rowR=spread*(1+axial*(.2+.18*u))*(1+.06*cos(theta*1.85))
    const envelope=1-ramp(.71,1,Math.abs(u))
    const st=sin(theta),ct=cos(theta)
    let previousX=0,previousY=0
    for(let side=0;side<2;side++){
      const sign=side?1:-1
      const depth=st*sign
      const zoom=h*1.55/(h*1.55-(along*s+depth*rowR*c))
      const x0=ct*sign*rowR*zoom
      const y0=(along*c-depth*rowR*s)*zoom
      const x=lerp(x0,along,wave)
      const y=lerp(y0,(sin(theta*.86)*.42+sign*sin(theta*1.34+.9)*.16)*radius,wave)
      const focused=(depth+1)*.5
      if(i%6===0&&side===1&&cloud<.86&&wave<.85){
        g.globalAlpha=alpha*envelope*(1-cloud)*(1-wave)*(.19+.12*focused)
        g.strokeStyle=green
        g.lineWidth=.85
        g.beginPath();g.moveTo(x,y);g.lineTo(previousX,previousY);g.stroke()
        for(let b=1;b<17;b++){
          const k=b/17
          const px=lerp(x,previousX,k),py=lerp(y,previousY,k)
          const size=b===8||b===9?1.45:.85
          batches[3].moveTo(px+size,py);batches[3].arc(px,py,size,0,TAU)
        }
      }
      previousX=x;previousY=y
      if(i===0)trails[side].moveTo(x,y)
      else trails[side].lineTo(x,y)
      if(i%12===0){
        g.globalAlpha=alpha*shells*envelope*(1-cloud*.83)
        glow(g,x,y,spread*(.36+focused*.33),field,.135+.12*focused)
        if(i%24===0&&focused>.5)glow(g,x,y,spread*.18,light?'90,142,30':'212,255,149',.58)
      }
      for(let j=0;j<layers;j++){
        const n=side*16254+i*41+j
        const a=random(n+26)*TAU+phase*.24
        const disperse=pow(random(n+331),2.5)
        const width=(.018+.2*disperse+cloud*(.3+random(n+714)*2.5))*radius
        const offset=width*(.52+.6*random(n+533))
        const jitter=cos(a*3+theta*2)*.032*radius
        const dx=cos(a)*offset+jitter,dy=sin(a)*offset*.83
        const px=x+dx+wave*sin(a)*spread*.3
        const py=y+dy+sin(theta*2+a)*wave*spread*.18
        const intensity=clamp((.19+focused*.6+random(n+7)*.28)*envelope*(1-.37*disperse))
        if(intensity<.01)continue
        const group=min(7,Math.floor(intensity*8))
        const size=(.34+pow(random(n+773),4)*1.42)*(small?.83:1)*zoom*(1+.5*focused)
        const path=batches[group]
        if(size<1.25)path.rect(px-size*.82,py-size*.82,size*1.64,size*1.64)
        else {path.moveTo(px+size,py);path.arc(px,py,size,0,TAU)}
      }
    }
  }
  for(const path of trails){
    g.globalAlpha=alpha*(1-cloud)*.28
    g.strokeStyle=green;g.lineWidth=1.3;g.stroke(path)
  }
  for(let i=0;i<8;i++){
    g.globalAlpha=alpha*(.065+pow(i/7,1.85)*.85)*(1-.36*cloud)
    g.fillStyle=i>4?main:green
    g.fill(batches[i])
  }
  g.restore()
}

// Radial bundles share an axis at the aperture, then separate into twigs
// in the foreground. A pulse propagates down each curve with a phase lag.
function weave(g:Pen,w:number,h:number,t:number,iris:number,small:boolean){
  const radius=hypot(w,h)*.66
  const converge=ramp(.03,1.55,t)
  const fly=ramp(.5,1.93,t)
  const arms=small?16:24
  const nodes=small?50:72
  const count=small?7:12
  const visibility=1-ramp(1.3,2.12,t)
  const light=(.12+.88*ramp(0,.55,t))*(1-ramp(1.27,2.12,t))
  g.save()
  g.lineCap='round';g.lineJoin='round'
  for(let i=0;i<arms;i++){
    const seed=random(i+26)
    const center=i*TAU/arms+(seed-.5)*.43
    const direction=sin(center)>0?1:-1
    const base=seed*.25+.75
    const front=1.03-t*(.74+seed*.21)+random(i+204)*.23
    const rotation=.03*t+.47*fly
    const energy=clamp(1-Math.abs(front-.37)*1.27)
    const rust=i%6===2
    const spine=(u:number,f:number)=>{
      const z=u*(.6+base*.4)
      const n=seed*83+f
      const twist=(.28*sin(z*5+center*2+.57*t)+.116*cos(z*12.4+seed*21-t*.7))*ramp(.03,.78,t)+.08*sin(z*2+seed*9)
      const fork=ramp(.1+random(i*73+f)*.51,.86,u)
      const cable=(f?sin(n*5+u*11)*.039+sin(u*49+n)*.009:0)
      const spread=f?(random(f*7+i*97)-.5)*fork*.47:0
      const angle=center+twist+rotation+cable+spread+direction*.028*sin(u*29+t*.6+seed*13)
      const r=(u**1.45*radius*(.88+fly*.69)+iris*(.172-converge*.168)*(1-u))*(.91+seed*.16)
      return [cos(angle)*r,sin(angle)*r*.85,u]
    }
    const line=new Path2D()
    for(let j=0;j<=nodes;j++){
      const [x,y]=spine(j/nodes,0)
      if(j===0)line.moveTo(x,y);else line.lineTo(x,y)
    }
    g.globalCompositeOperation='source-over'
    g.globalAlpha=.74*visibility
    g.lineWidth=base*iris*.019
    g.strokeStyle='#010702';g.stroke(line)
    g.globalCompositeOperation='lighter'
    g.globalAlpha=(.054+.085*energy)*light
    g.lineWidth=iris*.18;g.strokeStyle=rust?'#989849':'#53cb53';g.stroke(line)
    g.globalAlpha=.027*light
    g.lineWidth=iris*.37;g.stroke(line)
    for(let f=0;f<count;f++){
      const path=new Path2D()
      const u0=max(0,(1-converge)*.045*random(i*10+f))
      for(let j=0;j<=nodes;j++){
        const u=u0+(1-u0)*j/nodes
        const [x,y]=spine(u,f)
        if(j===0)path.moveTo(x,y);else path.lineTo(x,y)
      }
      const strength=random(i*18+f+512)
      g.globalAlpha=(.09+.46*strength)*(.46+.54*energy)*(.24*visibility+light*.93)
      g.strokeStyle=rust?(f%3?'#aa8230':'#ffed9b'):(f%4?'#4fbd57':'#d4ffa8')
      g.lineWidth=(.35+strength*1.36)*(small?.86:1)
      g.stroke(path)
      if(f%3===0&&front>-.035&&front<1){
        const [sx,sy]=spine(clamp(front-.018*f),f)
        g.globalAlpha=.5*light
        glow(g,sx,sy,iris*.38,rust?'249,207,64':'116,240,66',.54)
        glow(g,sx,sy,iris*.068,'234,255,193',.92)
      }
    }
  }
  // A forward camera pass through layered volumes. Project each moving
  // particle and the point a shutter interval behind it onto the film plane.
  const lift=ramp(0,.37,t)*(1-ramp(1.28,2.05,t))
  g.globalCompositeOperation='lighter'
  const run=t*.19+fly*.86
  for(let i=0;i<(small?740:1540);i++){
    const lane=random(i+368)*TAU
    const z=.082+(3+random(i*13+4)-run)%1
    const bend=.075*sin(8*z+lane*3.7+t*.8)
    const r=iris*(.16+1.64*random(i*7))
    const a=lane+bend+.27*fly
    const sx=cos(a)*r,sy=.8*sin(a)*r
    const x=sx/z,y=sy/z
    if(Math.abs(x)>w*.84||Math.abs(y)>h*.85)continue
    const strength=lift*ramp(.08,.28,z)*(1-ramp(.82,1.06,z))
    if(i%9===0){
      g.globalAlpha=strength
      glow(g,x,y,iris*.66/z,i%4?'28,139,56':'98,181,31',.028)
    }
    g.globalAlpha=(.07+.68*random(i*569)**3)*strength
    g.strokeStyle=i%5?'#bafd93':'#ffeb8f'
    const tail=z+.012+.029*fly
    g.beginPath();g.moveTo(x,y);g.lineTo(sx/tail,sy/tail)
    g.lineWidth=.2+.31/z;g.stroke()
  }
  g.restore()
}

export function drawArrival(g:Pen,w:number,h:number,seconds:number,toX:number,toY:number,rad:number,opaque=false){
  const t=seconds
  const m=min(w,h)
  const small=w<680||h<500
  const pull=ramp(1.7,3.32,t)
  const x=lerp(w*.5,toX,pull),y=lerp(h*.49,toY,pull)
  const flare=pow(max(0,1-Math.abs(t-1.37)/.83),2)
  const open=ramp(3.06,3.84,t)
  const light=ramp(.01,1.4,t)
  g.clearRect(0,0,w,h)
  g.save();g.translate(x,y)
  g.fillStyle='#020605';g.fillRect(-x,-y,w,h)
  const fog=g.createRadialGradient(0,0,0,0,0,m*.92)
  fog.addColorStop(0,'#183324');fog.addColorStop(.44,'#08190f');fog.addColorStop(1,'#010503')
  g.fillStyle=fog;g.fillRect(-x,-y,w,h)
  specks(g,w*1.45,h*1.4,t,t*.19)
  if(t<2.3){
    g.save()
    g.globalAlpha=1-ramp(1.24,2.24,t)
    // Fade the outer tangle as the centre condenses.
    g.scale(1+light*.16,1+light*.16)
    if(t<2.14)weave(g,w,h,t,m*.19,small)
    g.restore()
  }
  g.globalCompositeOperation='lighter'
  glow(g,0,0,m*.77,'50,172,73',.15+flare*.52)
  glow(g,0,0,m*(.12+.29*flare),'166,248,87',.4*(1-ramp(1.48,1.85,t))+.5*flare)
  if(t<1.89)glow(g,0,0,m*(.018+.068*flare),'255,251,187',.91*(1-ramp(1.41,1.89,t)))
  if(t>1.06&&t<3.48){
    g.save()
    const k=ramp(1.12,1.88,t),axial=ramp(2.06,2.99,t)
    g.rotate(.21+.14*axial)
    g.globalAlpha=k*(1-ramp(2.91,3.47,t))
    const height=lerp(m*1.18,rad*4.05,axial)
    spiral(g,height,lerp(m*.146,rad*.74,axial)*(.18+.82*k),t*2.38,1-k,0,axial,false,small)
    g.restore()
  }
  if(t>2.42){
    const k=ramp(2.42,3.12,t)
    g.globalAlpha=k*(1-open)
    const alpha=g.globalAlpha
    for(let i=0;i<(small?235:460);i++){
      const a=TAU*random(i+78)+t*.076
      const r=rad*(.27+.3*random(i))
      const outer=rad*(.78+.34*random(i+876))
      g.globalAlpha=alpha*(.1+random(i+82)*.56)
      g.beginPath();g.moveTo(r*cos(a),r*sin(a))
      g.quadraticCurveTo(rad*.64*cos(a+.12),rad*.64*sin(a+.12),outer*cos(a+.035),outer*sin(a+.035))
      g.lineWidth=.6+random(i+15)*1.3;g.strokeStyle=i%3?'#bdf589':'#f2ffd9';g.stroke()
    }
    g.globalAlpha=1
    g.globalCompositeOperation='source-over'
    g.beginPath();g.arc(0,0,rad*.28*k,0,TAU);g.fillStyle='#020604';g.fill()
  }
  if(!opaque&&open>0){
    const r=rad*ramp(2.82,3.32,t)+hypot(w,h)*ramp(3.21,3.84,t)
    const hole=g.createRadialGradient(0,0,r*.66,0,0,r*1.23+.1)
    hole.addColorStop(0,'black');hole.addColorStop(1,'transparent')
    g.globalCompositeOperation='destination-out'
    g.fillStyle=hole;g.fillRect(-x,-y,w,h)
  }
  g.restore()
}
