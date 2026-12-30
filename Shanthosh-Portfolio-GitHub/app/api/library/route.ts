import {createReadStream,createWriteStream} from 'node:fs'
import {mkdir,readFile,readdir,writeFile,rename,stat,open,unlink} from 'node:fs/promises'
import {join} from 'node:path'
import {Readable} from 'node:stream'
import {pipeline} from 'node:stream/promises'
import {execFile} from 'node:child_process'
import {promisify} from 'node:util'
import {randomUUID} from 'node:crypto'
import {disciplines,maxUpload,type ClientFilm,type FilmInfo} from '../../films'

export const runtime='nodejs'
export const dynamic='force-dynamic'
const dir=join(process.cwd(),'.local-films')
const run=promisify(execFile)
const headers={'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Cross-Origin-Resource-Policy':'same-origin'}
const json=(v:object,status=200)=>Response.json(v,{status,headers})
const error=(message:string,status=400)=>json({message},status)
class Invalid extends Error{}
const valid=(id:string)=>/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(id)
function allowed(req:Request){
  if(process.env.LOCAL_FILM_STUDIO!=='1'||process.env.VERCEL)return false
  const host=req.headers.get('host')||''
  if(!/^(localhost|127\.0\.0\.1|\[::1\]):[0-9]{1,5}$/.test(host))return false
  if(req.headers.has('sec-fetch-site')&&!['same-origin','none'].includes(req.headers.get('sec-fetch-site')!))return false
  return req.method==='GET'||req.method==='HEAD'||(req.headers.get('origin')==='http://'+host&&req.headers.get('x-studio')==='local')
}
function details(req:Request):FilmInfo{
  let data
  try{data=JSON.parse(decodeURIComponent(req.headers.get('x-film')||''))}catch{throw new Invalid('Please check the film details.')}
  const field=(name:string,max:number,required=true)=>{
    const s=data?.[name]
    if(typeof s!=='string'||s.length>max||(required&&!s.trim()))throw new Invalid('Check the '+name+' field.')
    return s.trim()
  }
  const title=field('title',90),client=field('client',80),role=field('role',100),year=field('year',4),summary=field('summary',360,false),credits=field('credits',180,false)
  const tags=disciplines.filter(d=>Array.isArray(data.tags)&&data.tags.includes(d))
  if(!tags.length||!/^(19|20)\d\d$/.test(year)||typeof data.visible!=='boolean'||!Number.isFinite(data.frame)||data.frame<0)throw new Invalid('Check the year, disciplines and cover frame.')
  return {title,role,client,year,summary,credits,tags,visible:data.visible,frame:data.frame}
}
const manifest=(id:string)=>join(dir,id+'.json')
async function load(id:string):Promise<ClientFilm|null>{
  if(!valid(id))return null
  try{
    const f=JSON.parse(await readFile(manifest(id),'utf8'))
    return f.id===id&&valid(f.posterKey)&&['mp4','webm'].includes(f.format)?f:null
  }catch{return null}
}
async function save(film:ClientFilm){
  const draft=join(dir,randomUUID()+'.tmp')
  await writeFile(draft,JSON.stringify(film,null,2),{flag:'wx'})
  await rename(draft,manifest(film.id))
}
const filename=(film:ClientFilm)=>join(dir,film.id+'.'+film.format)
const cover=(film:ClientFilm)=>join(dir,film.id+'-'+film.posterKey+'.webp')
const demux=(format:string)=>['-nostdin','-loglevel','error','-protocol_whitelist','file','-f',format==='mp4'?'mov':'matroska']
const options={windowsHide:true,timeout:30000,maxBuffer:16000}
async function makeCover(f:ClientFilm){
  f.frame=Math.min(f.frame,Math.max(0,f.duration-.12))
  try{
    await run('ffmpeg',[...demux(f.format),'-threads','2','-ss',String(f.frame),'-i',filename(f),'-map','0:v:0','-frames:v','1','-an','-map_metadata','-1','-vf','scale=1440:1440:force_original_aspect_ratio=decrease','-quality','85',cover(f)],options)
    if(!(await stat(cover(f))).size)throw Error()
  }catch{throw new Invalid('Could not extract that cover. Choose another frame or try an H.264 MP4.')}
}
export async function GET(req:Request){
  if(!allowed(req))return error('Local studio is off.',404)
  const q=new URL(req.url).searchParams
  if(q.has('id')){
    const f=await load(q.get('id')!)
    if(!f||!['poster','video'].includes(q.get('asset')||''))return error('Film unavailable.',404)
    const still=q.get('asset')==='poster'
    const file=still?cover(f):filename(f)
    const info=await stat(file).catch(()=>null)
    if(!info)return error('Film unavailable.',404)
    const size=info.size
    const h=new Headers({...headers,'Content-Type':still?'image/webp':'video/'+f.format,'Accept-Ranges':'bytes'})
    let start=0,end=size-1
    const range=req.headers.get('range')
    if(range){
      const m=/^bytes=(\d*)-(\d*)$/.exec(range)
      if(m){
        start=m[1]?Number(m[1]):Math.max(0,size-Number(m[2]))
        if(m[1]&&m[2])end=Math.min(end,Number(m[2]))
      }
      if(!m||start>end||start>=size)return new Response(null,{status:416,headers:{...headers,'Content-Range':'bytes */'+size}})
      h.set('Content-Range','bytes '+start+'-'+end+'/'+size)
    }
    h.set('Content-Length',String(end-start+1))
    const body=req.method==='HEAD'?null:Readable.toWeb(createReadStream(file,{start,end})) as ReadableStream<Uint8Array>
    return new Response(body,{headers:h,status:range?206:200})
  }
  const entries=await readdir(dir).catch((e:NodeJS.ErrnoException)=>{if(e.code==='ENOENT')return [];throw e})
  const all=await Promise.all(entries.filter(n=>n.endsWith('.json')).map(n=>load(n.slice(0,-5))))
  const films=all.filter((f):f is ClientFilm=>!!f&&(f.visible||q.get('manage')==='1')).sort((a,b)=>b.created-a.created)
  return json({films})
}
export async function POST(req:Request){
  if(!allowed(req))return error('Local requests only.',403)
  const size=Number(req.headers.get('content-length'))
  const mime=req.headers.get('content-type')
  if(!req.body||!Number.isInteger(size)||size<20||size>maxUpload)return error('Choose a video up to 1 GB.',413)
  if(mime!=='video/mp4'&&mime!=='video/webm')return error('Use MP4 or WebM.',415)
  const id=randomUUID()
  const format=mime==='video/mp4'?'mp4':'webm'
  const dest=join(dir,id+'.'+format)
  const posterKey=randomUUID()
  try{
    const info=details(req)
    await mkdir(dir,{recursive:true})
    let bytes=0
    const body=req.body
    async function* chunks(){
      const reader=body.getReader()
      try{
        for(;;){
          const item=await reader.read()
          if(item.done)break
          bytes+=item.value.length
          if(bytes>size)throw new Invalid('Unexpected video length.')
          yield item.value
        }
      }finally{reader.releaseLock()}
    }
    await pipeline(chunks(),createWriteStream(dest,{flags:'wx'}))
    if(bytes!==size)throw new Invalid('Incomplete upload. Try again.')
    const handle=await open(dest,'r')
    const first=Buffer.alloc(12)
    try{await handle.read(first,0,12,0)}finally{await handle.close()}
    if(format==='mp4'?first.toString('ascii',4,8)!=='ftyp':first.readUInt32BE(0)!==0x1a45dfa3)throw new Invalid('The video format does not match the file.')
    const {stdout}=await run('ffprobe',[...demux(format).slice(1),'-select_streams','v:0','-show_entries','stream=codec_name,width,height:stream_side_data=rotation:format=duration','-of','json',dest],options)
    const probe=JSON.parse(stdout)
    const stream=probe.streams?.[0]
    const duration=Number(probe.format?.duration)
    if(!stream||!['h264','vp8','vp9','av1','hevc'].includes(stream.codec_name)||!Number.isFinite(duration)||duration<=0||stream.width*stream.height>36000000)throw new Invalid('Use a playable MP4 or WebM file with a video track.')
    const angle=Number(stream.side_data_list?.find((row:{rotation?:number})=>row.rotation!==undefined)?.rotation||0)
    const tall=Math.abs(angle)%180===90?stream.width>stream.height:stream.height>stream.width
    const film:ClientFilm={...info,id,duration,format,orientation:tall?'portrait':'landscape',created:Date.now(),posterKey}
    await makeCover(film)
    await save(film)
    return json({film},201)
  }catch(e){
    await Promise.all([dest,join(dir,id+'-'+posterKey+'.webp')].map(f=>unlink(f).catch(()=>{})))
    return error(e instanceof Invalid?e.message:'Could not read the film. Check FFmpeg and try another video.')
  }
}
export async function PATCH(req:Request){
  if(!allowed(req))return error('Local requests only.',403)
  const old=await load(new URL(req.url).searchParams.get('id')||'')
  if(!old)return error('Film unavailable.',404)
  try{
    const film={...old,...details(req)}
    if(Math.abs(old.frame-film.frame)>.01){film.posterKey=randomUUID();await makeCover(film)}
    await save(film)
    if(film.posterKey!==old.posterKey)await unlink(cover(old)).catch(()=>{})
    return json({film})
  }catch(e){return error(e instanceof Invalid?e.message:'Changes could not be saved.')}
}
export async function DELETE(req:Request){
  if(!allowed(req))return error('Local requests only.',403)
  const film=await load(new URL(req.url).searchParams.get('id')||'')
  if(!film)return error('Film unavailable.',404)
  // Archive the entry, leaving both the user's original and the local copy intact.
  await rename(manifest(film.id),manifest(film.id)+'.archived')
  return json({archived:true})
}
