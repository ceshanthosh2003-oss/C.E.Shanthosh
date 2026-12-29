// Shared camera space for the live ident and offline film. A 1000-unit
// square is centred on the pupil. Positive Z faces the camera.
type Pen = CanvasRenderingContext2D
type Point = { x: number, y: number, z: number, scale: number }
const { sin, cos, PI, max, min, abs } = Math
const turn = PI * 2
export function ease(t: number) {
  const k = max(0, min(1, t))
  return k * k * (3 - 2 * k)
}
function seed(n: number) {
  const k = sin(n * 41.71 + 317.9) * 9234.7
  return k - Math.floor(k)
}
function project(x: number, y: number, z: number) {
  const scale = 1180 / (1180 - z)
  return { x: x * scale, y: y * scale, z, scale }
}
function spot(g: Pen, x: number, y: number, r: number, color: string) {
  g.fillStyle = color
  g.beginPath()
  g.arc(x, y, r, 0, turn)
  g.fill()
}
function flare(g: Pen, x: number, y: number, radius: number, hue='190,255,129') {
  const light = g.createRadialGradient(x,y,0,x,y,radius)
  light.addColorStop(0, 'rgba('+hue+',.84)')
  light.addColorStop(.18,'rgba('+hue+',.2)')
  light.addColorStop(1, 'rgba('+hue+',0)')
  g.fillStyle=light
  g.fillRect(x-radius,y-radius,2*radius,2*radius)
}

export function dust(g: Pen, time: number, count: number, light=false) {
  g.save()
  for(let i=0;i<count;i++){
    const depth=seed(i+22)
    const x=seed(3*i)*2200-1100 + sin(i+time*.32)*19
    const y=seed(8*i+4)*1200-600 + cos(i*.7+time*.26)*22
    g.globalAlpha=(.52+.34*sin(i+time*.74))*depth
    spot(g,x,y,.45+1.4*depth,light?'#234e24':'#d1f5ba')
  }
  g.restore()
}

// Two ribbons orbit the same axis. Rotate that axis toward the camera,
// maintaining perspective throughout. Each particle has its own depth.
export function helix(g: Pen, time:number, growth:number, axial:number, detail=1) {
  g.save()
  g.rotate(.48 + axial*.35)
  const tilt=axial*PI*.5
  const lightPos = sin(time*1.8 - 1)*.8
  const beads: (Point & { lum:number, radius:number, cross:boolean })[]=[]
  function strand(u:number, side:number, phase=0, offset=0, span=1) {
    const angle = 6.9*u + time*1.5 + side*PI + phase
    const radius = (144+axial*89+offset)*growth*span
    const x=cos(angle)*radius
    const y=u*405*growth
    const z=sin(angle)*radius
    return project(x,y*cos(tilt)-z*sin(tilt),y*sin(tilt)+z*cos(tilt))
  }
  g.globalCompositeOperation='lighter'
  const steps=Math.round(210*detail)
  for(let side=0;side<2;side++){
    for(let f=0;f<Math.ceil(21*detail);f++) {
      const phase=(seed(f+1)-.5)*.31
      g.beginPath()
      for(let j=0;j<=steps;j++){
        const u=2*j/steps-1
        const p=strand(u,side,phase+.05*sin(u*13+f+time),sin(f+u*10+time)*10)
        g.lineTo(p.x,p.y)
        const k=j+f*347+side*6197
        if(seed(k)<.38){
          const extra=seed(k+202)**6*46
          beads.push({...p,x:p.x+(seed(k+6)-.5)*extra,y:p.y+(seed(k+4)-.5)*extra,
            lum:(.16+seed(k+21)*.83)*(1-.8*abs(u)**6),radius:.35+seed(k+3)**4*2.9,cross:false})
        }
      }
      g.strokeStyle=f%4?'#aff58028':'#edffda66'
      g.lineWidth=f%5===0?1.45:.65
      g.stroke()
    }
  }
  for(let i=-22;i<=22;i++){
    const u=i/22
    const a=strand(u,0), b=strand(u,1)
    const link=g.createLinearGradient(a.x,a.y,b.x,b.y)
    link.addColorStop(0,'#e2ffd599')
    link.addColorStop(.52,'#b8fa8a27')
    link.addColorStop(1,'#dcffb8a3')
    g.strokeStyle=link
    g.lineWidth=1.2
    g.beginPath()
    g.moveTo(a.x,a.y)
    g.lineTo(b.x,b.y)
    g.stroke()
    for(let j=0;j<=20;j++) {
      const p=strand(u,0,0,0,1-j/10)
      beads.push({...p,lum:.85,radius:j%20?1.5:4,cross:j===10&&i%3===0})
    }
    if(abs(u-lightPos)<.14)flare(g,a.x,a.y,104*(1-abs(u-lightPos)/.15))
  }
  beads.sort((a,b)=>a.z-b.z)
  const alpha=g.globalAlpha
  for(const p of beads) {
    const blur=max(0,abs(p.z-43)-130)/110
    g.globalAlpha=alpha*min(1,p.lum*p.scale**3/(1+blur))
    if(p.cross){
      g.save()
      g.translate(p.x,p.y)
      g.rotate(PI/4)
      g.strokeStyle='#e5ffd0'
      g.strokeRect(-4,-4,8,8)
      g.restore()
    } else spot(g,p.x,p.y,p.scale*p.radius+blur,p.z>0?'#cdffaa':'#7cc964')
  }
  g.restore()
}

// A ring of fine, irregular filaments at several focal depths.
export function fibres(g: Pen, t:number, detail=1) {
  g.save()
  g.globalCompositeOperation='lighter'
  for(let i=0;i<1550*detail;i++){
    const a=turn*seed(i)
    const r=45+seed(i+7)*68
    const outer=225+seed(i+20)*105
    const k=sin(a*37+t*.8)
    const bend=sin(a*59+t*.4)*9+k*11
    g.save()
    g.rotate(a+t*.035)
    g.lineWidth=.5+seed(i+53)*1.6
    g.strokeStyle=i%7?'#a1ec712c':'#e3ffc68a'
    g.beginPath()
    g.moveTo(r,0)
    g.bezierCurveTo(156,15+bend,170,12-bend*1.8,214,bend)
    g.quadraticCurveTo(229,bend+11,outer,bend*.6)
    g.stroke()
    spot(g,outer,bend*.6,seed(i+9)*2,'#deffab88')
    g.restore()
  }
  g.restore()
}

// The inside edge of each leaf is tangent to the moving opening. Clip
// the outer edges to the housing so neighbouring leaves always overlap.
export function shutter(g:Pen, radius:number, opening:number, rotation:number, x=0,y=0) {
  const blades=9
  const step=turn/blades
  const hole=radius*(.01+.79*opening)
  g.save()
  g.translate(x,y)
  g.rotate(rotation)
  spot(g,0,0,radius,'#030503')
  g.clip()
  for(let i=0;i<blades;i++){
    g.rotate(step)
    const edge = hole*Math.tan(step*.5)
    const shade=g.createLinearGradient(hole,-edge,radius*.85,radius*.36)
    const glint=.54+.46*cos(i*step+rotation+1.8)
    shade.addColorStop(0,'#060806')
    shade.addColorStop(.19,'#161913')
    shade.addColorStop(.32,'rgba(64,65,56,'+(.26+.58*glint)+')')
    shade.addColorStop(.6,'#0f110e')
    shade.addColorStop(1,'#050605')
    g.fillStyle=shade
    g.strokeStyle='rgba(204,218,178,'+(.1+.52*glint)+')'
    g.lineWidth=radius*.008
    g.beginPath()
    g.moveTo(hole,-edge)
    g.lineTo(hole,edge)
    g.quadraticCurveTo(hole*.7,radius*.85,-radius*.45,radius*1.32)
    g.lineTo(radius*.84,radius*1.34)
    g.quadraticCurveTo(hole+.6*radius,.48*radius,hole,-edge)
    g.fill()
    g.stroke()
  }
  g.restore()
}

export function opening(g:Pen, seconds:number, detail:number) {
  const growth=ease((seconds-.26)/1.06)
  const axial=ease((seconds-1.8)/.82)
  const pupil=ease((seconds-2.64)/.72)
  g.save()
  g.globalAlpha=1-ease((seconds-.28)/.54)
  flare(g,0,0,75+growth*156)
  spot(g,0,0,4+growth*4,'#f4ffe6')
  g.globalAlpha=ease((seconds-.3)/.45)*(1-ease((seconds-2.34)/.36))
  if(g.globalAlpha>.001)helix(g,seconds,growth,axial,detail)
  g.globalAlpha=ease((seconds-2.18)/.53)*(1-ease((seconds-2.86)/.6))
  if(g.globalAlpha>.001)fibres(g,seconds,detail)
  g.globalAlpha=ease((seconds-2.45)/.26)
  if(g.globalAlpha>.001)shutter(g,88+110*(1-pupil),pupil*.63,pupil*.7)
  g.restore()
}
