// Run "node art/horizon.mjs" to make a proof or add --movie to export the loop.
// Optical study for the Work chapter. A thin disc seen almost edge-on,
// with a weak-field bending approximation and an art-directed secondary arc.
import sharp from 'sharp'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {mkdirSync} from 'node:fs'
const film=process.argv.includes('--movie')
const W=1600,H=900,N=W*H,T=240,TAU=Math.PI*2
let seed=84031
const rand=()=>((seed=Math.imul(1664525,seed)+1013904223|0)>>>0)/4294967296
const {abs,sin,cos,exp,sqrt,pow,max,min,atan2}=Math
const clamp=x=>min(1,max(0,x))
const bell=x=>exp(-x*x)
const smooth=x=>clamp(x)**2*(3-2*clamp(x))
const noise=new Float32Array(512*512).map(()=>rand()-.5)
function n(x,y,cycle=512){
 const i=Math.floor(x),j=Math.floor(y)
 let u=x-i,v=y-j
 u*=u*(3-2*u);v*=v*(3-2*v)
 const m=cycle-1,a=(j&511)*512,b=((j+1)&511)*512
 return (1-v)*((1-u)*noise[a+(i&m)]+u*noise[a+((i+1)&m)])+v*((1-u)*noise[b+(i&m)]+u*noise[b+((i+1)&m)])
}
// Radial filaments, orbital knots and hotter fragments. Texture wraps in azimuth.
function filaments(size){
 const tex=new Float32Array(size*size)
 for(let j=0;j<size;j++)for(let i=0;i<size;i++){
  const u=i/size,r=j/size
  const warp=r+.009*n(u*4+7,r*27,4)+.002*n(u*8+9,r*80,8)+.00054*n(u*16,r*170,16)
  const a=.43*n(64*u,warp*1846,64)+.33*n(128*u,warp*2183,128)+1.3*n(4*u,warp*34,4)+1.4*n(4*u+68,warp*116,4)+1.6*n(8*u,warp*238,8)+1.2*n(16*u,warp*440,16)+.83*n(32*u,warp*822,32)+.55*n(32*u+6,warp*1568,32)
  const p=clamp((a-.32)*1.5)
  tex[j*size+i]=.06+pow(clamp(.43+a*.35),3)*2.95+p*p*1.68
 }
 return tex
}
const SW=2048,plasma=filaments(SW)
const layer=()=>new Float32Array(N)
const u=layer(),v=layer(),energy=layer(),sky=layer(),density=layer(),speed=layer(),dust=layer()
const ca=cos(.165),sa=sin(.165),tilt=.095,sr=.346
const rad=W/6.48
const ring=layer(),phase=layer(),strand=layer()
// A pixel's distance from the image centre is its impact parameter.
// Solve b² = R² sin²(psi) + Rs R (1-cos(psi))² along the orbital plane.
for(let j=0,k=0;j<H;j++)for(let i=0;i<W;i++,k++){
 const xx=(i-W*.51)/rad, yy=(j-H*.53)/rad
 const x=xx*ca-yy*sa, y=xx*sa+yy*ca
 const b2=x*x+y*y+.0000001,b=sqrt(b2)
 const theta=atan2(y/tilt,x)
 const front=sin(theta)*sqrt(1-tilt*tilt)
 const K=sr*(1-front)**2
 const R=2*b2/(K+sqrt(K*K+4*b2*(1-front*front)))
 const drift=.013*n(3*x,6*y)+.004*n(19*x,y*9)+.0025*n(23*x,y*32)
 const r=max(.01,R+drift)
 const approaching=clamp(.5+.49*cos(theta))
 const beam=.128+1.95*approaching**2+.17*front*front+1.74*max(front,0)**2
 const lane=bell((r-1.175)/.145)*.59+bell((r-1.05)/.048)*.77+bell((r-1.53)/.28)*.21+bell((r-1.86)/.44)*.109+bell((r-2.54)/.74)*.059+.022*bell((r-3.3)/1.2)
 const rim=bell((r-.963)/.013)*.55+bell((r-.935)/.004)*.56
 const heat=smooth((r-.953)*18)
 const fall=beam*(.83+.91*n(x*1.6,y*1.4)+.29*n(x*4.5,y*7))
 const angle=theta/TAU
 u[k]=(5+angle*2+.24*r+.008*n(x*3,y*3))*SW
 v[k]=(.036+.38*Math.log(1+r)+.004*n(6*x,4*y)+.00073*n(x*25,y*58))*SW
 speed[k]=clamp(2.4-r*1.17)
 energy[k]=fall*(rim*.72+lane*heat*1.18)
 // A second lensed image of the back face, visible under the near band.
 const bottom=smooth((y-.07)*3)
 const cut=1-smooth((r-.935)*24)
 const edge=b-sr*2.598
 const rp=edge-.023*n(1.8*x,2.1*y)*bottom
 const mag=.32+.95*clamp(.5-.5*x)
 ring[k]=bottom*mag*(bell((rp-.132)/.11)*.27+bell((rp-.076)/.028)*.23+bell((rp-.041)/.008)*.37+bell((rp-.27)/.15)*.057)*smooth(edge*57)
 phase[k]=SW*(2+atan2(y,x)/TAU+.17*rp)
 strand[k]=SW*(.26+.61*rp+.002*n(11*x,y*18))
 const secondary=(.012*bell(edge/.027)+.115*bell(edge/.003))*(.38+.87*approaching)*(cut+.64*bottom)
 const haze=bell((b-1.18)/.46)*.035*(.65+.42*n(2*x,y*2))+.049*bell(y/.32)*bell(x/2.4)
 const gap=bell((y-.105)/.051)*bell(x/1.36)
 const flare=bell((x-1.08)/.31)*bell((y-.03)/.13)
 const veil=(.5+n(1.9*x,6*y))*(.64+n(2*x,30*y))
 const clouds=bell(y/.41)*bell((b-2.2)/1.25)*max(0,veil)*(.046+.06*n(.7*x,y*90))
 const shadow=1-clamp(cut*1.2)*smooth((1.11-b)*8)
 const interstellar=(.016+.015*n(.7*x,1.7*y)+.006*n(12*x,7*y))*bell((y+.12*x+.64)/.38)*bell((b-2.5)/.88)
 sky[k]=(.0008+clouds+haze+flare*.21+lane*.14*heat+rim*.27+interstellar)*shadow+gap*.81+secondary+.003*rand()*shadow+ring[k]*.26
 density[k]=shadow*(1-cut*smooth((1.25-b)*4))*(.055+.13*bell((r-2.98)/.49)+.16*bell((abs(y)-.39)/.28)*bell((b-2.36)/.9))*(.65+.98*n(1.1*x,4*y))
}
// A dusty band in front of a sparse stellar field.
for(let k=0;k<25600;k++){
 const x=rand()*W|0,y=rand()*H|0,br=density[y*W+x]*pow(rand(),8)*8
 const size=.34+pow(rand(),19)*1.38
 if(br<.008)continue
 const limit=Math.ceil(size*2.4)
 for(let h=-limit;h<=limit;h++)for(let f=-limit;f<=limit;f++){
  const q=f*f+h*h
  dust[(y+h)*W+x+f]+=br*(exp(-q/(size*size))+.08*exp(-q/(6*size*size)))
 }
}
// The brightest grains travel in the plane of the foreground current.
// Give each grain a shutter interval proportional to its projected speed.
const grains=Array.from({length:260},()=>({
 phase:rand(),plane:.13+rand()**1.8*.36,motion:rand()<.17?2:1,
 size:.41+rand()**5,hot:.04+rand()**6*.47
}))
const wake=layer()
function trails(t){
 wake.fill(0)
 for(const {phase,plane,motion,size,hot} of grains){
  const x=((phase+t*motion)%1-.5)*8
  const y=plane-.010*x*x+.011*sin(x*1.95+plane*12)
  const cx=W*.51+rad*(ca*x+sa*y),cy=H*.53+rad*(ca*y-sa*x)
  if(cx<19||cx>W-20||cy<19||cy>H-20)continue
  for(let i=-14;i<=4;i++){
   const px=Math.round(cx+i)
   const offset=cy-i*(sa+.048*x)/ca
   const value=hot*exp(-(i*i)/(i<0?13*motion*motion:1.7))
   for(let n=-3;n<=3;n++){
    const py=Math.round(offset)+n
    wake[py*W+px]+=value*bell((py-offset)/size)
   }
  }
 }
}
const lut=Buffer.alloc(65536*3)
for(let i=0;i<65536;i++){
 const l=i/5100
 lut[i*3]=min(255,2+253*(1-exp(-1.03*pow(l,1.12))))
 lut[i*3+1]=min(255,4+251*(1-exp(-1.51*pow(l,.86))))
 lut[i*3+2]=min(255,4+249*(1-exp(-.73*pow(l,.91))))
}
const base=layer()
for(let i=0;i<N;i++)base[i]=sky[i]+energy[i]*.93+ring[i]*.83+dust[i]*.75
// Optical diffusion plate. Smoothly varying light is separate from sharp flowing fibres.
const blur=async sigma=>{
 const b=Buffer.alloc(N)
 for(let i=0;i<N;i++)b[i]=min(255,base[i]*150)
 const data=await sharp(b,{raw:{width:W,height:H,channels:1}}).greyscale().resize(W/4,H/4).blur(sigma/4).raw().toBuffer()
 return sharp(data,{raw:{width:W/4,height:H/4,channels:1}}).greyscale().resize(W,H).raw().toBuffer()
}
const [near,mid,far]=await Promise.all([blur(9),blur(41),blur(122)])
for(let k=0;k<N;k++)sky[k]+=(.42*near[k]+.24*mid[k]+.15*far[k])/150
function sample(x,y){
 const a=x|0,b=y|0,d=x-a,e=y-b,j=(b&2047)*SW,l=((b+1)&2047)*SW,i=a&2047,r=(a+1)&2047
 return (1-e)*(plasma[j+i]*(1-d)+plasma[j+r]*d)+e*(plasma[l+i]*(1-d)+plasma[l+r]*d)
}
function frame(t){
 const rgb=Buffer.allocUnsafe(3*N)
 trails(t)
 const offset=t*SW,pulse=TAU*t
 for(let k=0;k<N;k++){
  let flux=sky[k]+wake[k]
  if(energy[k]>.0009){
   const a=u[k]+offset,b=v[k]
   let slow=sample(a,b),fast=sample(a+offset+131,b+42)
   // Integrate the pixel footprint for the foreshortened front band.
   const extent=Math.min(2.2,abs(v[k+W]-b)*.33)
   if(extent>.5){
    slow=(slow+sample(a,b-extent)+sample(a,b+extent))/3
    fast=(fast+sample(a+offset+131,b+42-extent)+sample(a+offset+131,b+42+extent))/3
   }
   const mix=.1+.54*speed[k]
   flux+=energy[k]*(slow*(1-mix)+fast*mix)
  }
  if(ring[k]>.0003)flux+=ring[k]*(.6*sample(phase[k]-offset+SW,strand[k])+.4*sample(phase[k]+offset,strand[k]+12))
  if(dust[k]>.0001)flux+=dust[k]*(.68+.32*sin(.032*u[k]+.51*v[k]+pulse*2))
  const j=min(65535,flux*(4930+156*noise[k%262144])|0)*3
  rgb[k*3]=lut[j];rgb[k*3+1]=lut[j+1];rgb[k*3+2]=lut[j+2]
 }
 return rgb
}
mkdirSync('tmp/motion',{recursive:true})
const image=sharp(frame(0),{raw:{width:W,height:H,channels:3}})
await image.clone().resize(900).png().toFile('tmp/motion/horizon.png')
if(film){
 await image.webp({quality:92}).toFile('public/horizon.webp')
 const proc=spawn('ffmpeg',['-loglevel','error','-f','rawvideo','-pixel_format','rgb24','-video_size',W+'x'+H,'-framerate','30','-i','pipe:0','-an','-vf','scale=out_color_matrix=bt709,format=yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-c:v','libx264','-threads','3','-preset','fast','-crf','20','-movflags','+faststart','-y','public/horizon.mp4'],{stdio:['pipe','inherit','inherit']})
 const done=once(proc,'exit')
 for(let i=0;i<T;i++){
  if(!proc.stdin.write(frame(i/T)))await once(proc.stdin,'drain')
 }
 proc.stdin.end()
 if((await done)[0])throw Error('Encoding failed')
 const small=spawn('ffmpeg',['-loglevel','error','-i','public/horizon.mp4','-an','-vf','scale=896:504:flags=lanczos','-c:v','libx264','-threads','3','-crf','20','-preset','fast','-pix_fmt','yuv420p','-movflags','+faststart','-y','public/horizon-small.mp4'],{stdio:'inherit'})
 if((await once(small,'exit'))[0])throw Error('Mobile encoding failed')
}
