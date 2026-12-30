// A periodic wave surface above a static sea floor. Follow the changing
// refraction and redistribute beams of light as each crest passes the sun.
import sharp from 'sharp'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
const w=1280,h=720,step=5,N=192
const {sin,cos,PI,max,min,exp,floor}=Math
const src=await sharp('public/tide.webp').resize(w,h).removeAlpha().raw().toBuffer()
const out=Buffer.alloc(w*h*3)
const encode=spawn('ffmpeg',['-loglevel','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s',w+'x'+h,'-r','24','-i','-','-vf','scale=out_color_matrix=bt709,format=yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-an','-c:v','libx264','-threads','4','-crf','22','-preset','fast','-movflags','+faststart','public/tide.mp4'],{stdio:['pipe','inherit','inherit']})
const bell=x=>exp(-x*x)
const waves=[[18,9,1],[9,31,-2],[46,-26,3],[67,81,-4],[53,-142,3],[131,29,5],[291,173,-6]]
const cols=w/step+1,rows=h/step+1,grid=new Float32Array(cols*rows*3)
for(let f=0;f<N;f++){
 const t=f*2*PI/N
 for(let j=0,k=0;j<rows;j++)for(let i=0;i<cols;i++,k+=3){
  const u=i*step/w-.41,v=j*step/h
  const top=bell(v/.27),bottom=bell((1-v)/.32),z=1/(.45+Math.abs(v-.51))
  let slopeX=0,slopeY=0,power=0
  for(const [a,b,n] of waves){
   const angle=a*u*z+b*z+n*t
   const d=cos(angle)/(Math.abs(n)+.1)
   slopeX+=d*a/32;slopeY+=d*b/42;power+=sin(angle)*.085
  }
  const cone=u/(v+.26)
  const sun=(1+.25*sin(t))*bell((u-.04*sin(t))/.28)*bell(v/.33)
  const rays=sin(31*cone+t+sin(t*2+cone*7))*cos(19*cone-2*t)+.42*cos(77*cone+2*t)
  const caustic=cos(95*u*z+sin(v*33+t)*2+2*t)+cos(47*v*z+sin(u*75-t)*2-3*t)
  grid[k]=(4.6*top+1.75*bottom+.6)*slopeX+5*sin(7*v+t)
  grid[k+1]=(.46+3.4*top+1.45*bottom)*slopeY+1.6*cos(26*u-2*t)
  grid[k+2]=.98+power*top*1.4+.32*sun*(rays+.25)+.31*bell(cone/.81)*rays+.73*bottom*bell((caustic-1.72)/.33)+.11*sin(t+u*9+v*4)
 }
 for(let y=0,p=0;y<h;y++){
  const v=(y%step)/step,base=floor(y/step)*cols
  for(let x=0;x<w;x++){
   const i=(base+floor(x/step))*3,j=i+cols*3,u=(x%step)/step
   const a=(1-v)*(1-u),b=(1-v)*u,c=v*(1-u),d=v*u
   const X=max(0,min(w-1.01,15+x*.975+grid[i]*a+grid[i+3]*b+grid[j]*c+grid[j+3]*d))
   const Y=max(0,min(h-1.01,13+y*.962+grid[i+1]*a+grid[i+4]*b+grid[j+1]*c+grid[j+4]*d))
   const light=grid[i+2]*a+grid[i+5]*b+grid[j+2]*c+grid[j+5]*d
   const m=(floor(Y)*w+floor(X))*3,s=X%1,r=Y%1
   for(let l=m;l<m+3;l++)out[p++]=min(255,max(0,light*((1-r)*((1-s)*src[l]+s*src[l+3])+r*((1-s)*src[l+3*w]+s*src[l+3*w+3]))))
  }
 }
 await new Promise((ok,fail)=>encode.stdin.write(out,e=>e?fail(e):ok()))
}
encode.stdin.end()
if((await once(encode,'exit'))[0])throw Error('Could not encode the water loop')
