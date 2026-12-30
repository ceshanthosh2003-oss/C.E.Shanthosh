import {ramp,spiral,specks} from './loom'
type Pen=CanvasRenderingContext2D
const {cos,sin,pow,min,max,abs,sqrt,PI}=Math
const tau=2*PI
function noise(key:number){const f=sin(key*231.373+12.619)*27131.61;return f-Math.floor(f)}
const mod=(x:number,r:number)=>((x%r)+r)%r
function dust(g:Pen,w:number,h:number,t:number,seed:number,power:number){
  g.fillStyle='#fcffe2'
  for(let i=0;i<170;i++){
    const j=seed+13*i,z=noise(j+1)
    const f=mod(noise(j)+t*(.019+.016*z),1)
    const x=w*(noise(j+2)+.027*sin(z*9+t*.29)),y=h*(1-f)
    g.globalAlpha=power*z*sin(f*PI)*(.61+.34*sin(i+1.6*t))
    g.beginPath();g.arc(x,y,.24+z*z*1.07,0,tau);g.fill()
  }
}
function shafts(g:Pen,w:number,h:number,t:number,sy:number,cx:number,strength:number){
  g.globalCompositeOperation='lighter'
  for(let i=0;i<15;i++){
    const d=noise(i+120)-.5
    const x=w*(cx+.57*d+.009*sin(.62*t+i)),end=x+w*(d*.64+.065*sin(.26*t+i*41))
    const beam=g.createLinearGradient(x,h*sy,end,h*.9)
    beam.addColorStop(0,'#fcffcb')
    beam.addColorStop(.59,'#96efbe')
    beam.addColorStop(1,'#2b7c5d00')
    g.globalAlpha=strength*(.35+.5*noise(i))*(.6+.38*sin(t*.72+i*2))
    g.fillStyle=beam
    g.beginPath()
    g.moveTo(x,h*sy);g.lineTo(x+w*(.008+.038*noise(i+90)),h*sy)
    g.lineTo(end+w*.11,h*.9);g.lineTo(end-w*.042,h*.9);g.fill()
  }
}
export function tidePool(g:Pen,w:number,h:number,t:number,day:boolean){
  shafts(g,w,h,t,.076,.416,day?.053:.078)
  dust(g,w,h,t,316,.49)
  // Refract a grid of rays with three travelling waves. Their convergence
  // creates moving high points on the sand in perspective.
  g.globalCompositeOperation='lighter'
  const step=4
  g.strokeStyle=day?'#f0f7bc':'#ccf7a6'
  for(let b=0;b<48;b++){
    const depth=b/48,base=h*(.624+.41*depth*depth)
    const size=depth*.82+.21
    g.globalAlpha=.026+.097*depth
    g.lineWidth=.46+size*.87
    g.beginPath()
    for(let a=-32;a<w+32;a+=step){
      const q=a/(44*size),r=b*.39
      const dx=cos(2.84*q+r+.73*t)+.64*sin(r*1.51-q-t*.69)+.24*sin(4.2*q+.67*t)
      const dy=sin(1.72*r-q+.77*t)+.8*cos(2.31*q-r+.57*t)+.28*sin(3.84*r-.56*t)
      g.lineTo(a+size*dx*18,base+size*dy*10)
    }
    g.stroke()
  }
}
// The current continues behind both rows of the gallery.
export function starlight(g:Pen,w:number,h:number,t:number,day:boolean){
  const n=min(910,Math.round(w*h*.00078)+180)
  for(let i=0;i<n;i++){
    const depth=noise(i*5+13)
    const x=mod(noise(i+422)*w-t*(2+15*depth)+w*.016*cos(.28*t+i),w)
    const y=mod(noise(i*3)*h+t*(1+3*depth)+8*sin(.44*t+i+4*x/w),h)
    const d=sqrt(((x-w*.62)/w)**2+((y-h*.34)/h)**2)
    const size=.48+depth**4*1.46
    const edge=min(1,x/24,(w-x)/24,y/24,(h-y)/24)
    g.globalAlpha=(.12+.58*depth)*(.61+.39*sin(i+t*(.49+depth)))*edge*(.32+.68*ramp(.1,.23,d))
    g.fillStyle=day?i%8?'#236546':'#a48231':i%8?'#d9ffcd':'#ffe1a0'
    g.fillRect(x,y,size,size)
    if(depth>.975){g.globalAlpha*=.24;g.fillRect(x-2,y+.55,6,.8);g.fillRect(x+.6,y-2,.8,6)}
  }
}

export function helix(g:Pen,w:number,h:number,t:number,day:boolean){
  const compact=w<830,entry=ramp(.08,2.4,t),light=sin(Math.PI*entry)
  const narrow=h<280
  g.translate(narrow?w*.5:compact?w*.48:w*.26,narrow?h*.5:compact?h*.89:h*.758)
  specks(g,w*1.3,h,t,.2*light,day)
  if(light>.005){
    g.lineCap='round'
    for(let i=0;i<58;i++){
      const a=i*2.4+sin(i*t*.004)*.12
      const d=.7*max(w,h)*(1-.77*entry)
      const x=d*cos(a),y=d*sin(a)
      g.strokeStyle=day?'#499354':i%6?'#9de86a':'#fff1ad'
      g.globalAlpha=light*(.09+.29*noise(i))
      g.lineWidth=.55+noise(i)*1.8
      g.beginPath();g.moveTo(x,y)
      g.bezierCurveTo(x*.75-y*.11,y*.75+x*.14,x*.42+y*.16,y*.36-x*.16,x*.04,y*.12)
      g.stroke()
    }
  }
  g.globalAlpha=.83
  g.rotate(narrow?1.425:compact?1.55:1.33)
  const r=narrow?min(h*.22,w*.104):compact?min(w*.095,79):min(w*.065,h*.104)
  spiral(g,w*(narrow?1.04:compact?1.18:.79),r,t*.43+entry*3.75,1-entry,0,.37*(1-entry),day,compact)
}
const tracks=['#91bfc0','#de94d0','#ebb068','#6b9bcc','#86db98','#a3d167','#7299c4','#67c597','#bb93dc']
const speed=[.82,.9,.96,1.02,.99,.98,1.01,1.04,1.09]
// Clip boundaries, slip and cue time share one continuous clock. The
// material stretches through the playhead as the virtual shuttle speeds up.
export function editDesk(g:Pen,w:number,h:number,t:number,day:boolean){
  const lens=w*.61,frame=min(max(w/905,h/580),h/405)
  const pull=(.5-.5*cos(t*.91))**3
  const shift=t*38+58*(t-sin(t*.91)/.91)
  const stretch=1+pull*.82
  const u=frame*stretch,band=frame*32
  g.translate(lens,h*.49);g.rotate(-.066)
  const m=w/2
  g.fillStyle=day?'#184633':'#cdeec7'
  for(let i=-60;i<=60;i++){
    const q=i*13*u-mod(shift*u,130*u)
    g.globalAlpha=i%5?.33:.7
    g.fillRect(q,-5.53*band,1,i%5?4:10)
  }
  g.globalAlpha=.78;g.fillStyle=day?'#975622':'#ffc770';g.fillRect(-w,-5.15*band,2*w,1.55)
  for(let i=0;i<9;i++){
    const pitch=(4-i)*.013
    const y=(i-4.4)*band
    g.save();g.transform(1,pitch,0,1,0,y)
    const span=1220
    let left=-mod(shift*speed[i]+noise(i*47)*430,span)-span
    for(let j=0;j<42;j++){
      const id=i*28+j%10
      // Close the tenth clip exactly at the period boundary to avoid a jump on repeat.
      const len=122+62*(noise(i*28+(j+1)%10)-noise(id))
      const x=left*u,width=(len-2)*u
      left+=len
      if(x+width<-w*.7||x>w*.65||noise(id+57)<(i===0||i===8?.4:.16))continue
      const color=tracks[(i+Math.floor(noise(id+41)*3))%tracks.length]
      const blur=pull*(.31+noise(i+42)*.68)
      const fade=max(.2,1-abs(x+width/2)/w*.66)
      const height=band-2
      g.globalAlpha=fade*(.85-.43*blur)
      g.fillStyle=color
      g.fillRect(x,0,width,height)
      g.fillStyle='#ffffff94';g.fillRect(x,0,width,1.1)
      g.fillStyle='#0a18145c'
      if(i<5){
        g.fillRect(x+4,4,band*.26,band*.24)
        g.fillRect(x+band*.46,6,width*.35,2)
        g.fillRect(x+band*.46,10,width*.21,1.5)
        g.fillStyle='#e9fff1bc';g.fillRect(x+width-6,2,4,5)
      }else{
        g.fillRect(x,band*.51,width,.8)
        g.beginPath()
        for(let p=0;p<width;p+=1.9){
          const q=p/u,ht=band*(.045+.31*abs(sin(q*.19+id)*cos(q*.063))*(.27+.73*noise(id+Math.floor(q*2))))
          g.rect(x+p,height*.5-ht,1.4,2*ht)
        }
        g.fill()
      }
      const head=x+width
      if(blur>.003){
        const tail=head-40-w*blur*.53
        const grad=g.createLinearGradient(tail,0,head+17,0)
        grad.addColorStop(0,color+'00');grad.addColorStop(.74,color);grad.addColorStop(.96,'#ffedbc');grad.addColorStop(1,color+'00')
        g.globalAlpha=blur*.8;g.fillStyle=grad
        g.fillRect(tail,-1,head+17-tail,height)
        g.fillRect(tail,band*.5,head+17-tail,1.9)
      }
    }
    g.restore()
  }
  g.globalCompositeOperation=day?'source-over':'lighter'
  g.globalAlpha=.91;g.strokeStyle=day?'#174e60':'#9dffdd';g.lineWidth=1.6
  g.beginPath();g.moveTo(0,-band*5.75);g.lineTo(0,band*5.06);g.stroke()
  g.fillStyle=g.strokeStyle;g.beginPath();g.moveTo(-6,-band*5.77);g.lineTo(6,-band*5.77);g.lineTo(5,-band*5.47);g.lineTo(0,-band*5.23);g.lineTo(-5,-band*5.47);g.fill()
  if(pull>.002){
    for(let j=0;j<16;j++){
      const y=(noise(j*3)-.5)*band*8
      const head=mod(shift*(1.1+noise(j*51))+noise(j*11)*w,w*1.7)-m*1.4
      const grad=g.createLinearGradient(head-w*.56,0,head+w*.14,0)
      grad.addColorStop(0,'#ff9c1700');grad.addColorStop(.77,'#ffbf6e');grad.addColorStop(.84,'#fff2ce');grad.addColorStop(1,'#ffc87a00')
      g.fillStyle=grad;g.globalAlpha=pull*.4;g.fillRect(head-w*.56,y-2,w*.7,1+noise(j)*9)
    }
  }
}
