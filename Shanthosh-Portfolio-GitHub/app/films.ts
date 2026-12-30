export const disciplines=['Editing','Cinematography','Motion graphics','CGI','Production']
export const maxUpload=1024*1024*1024
export type FilmInfo={
  title:string,client:string,role:string,year:string,tags:string[],summary:string,
  credits:string,visible:boolean,frame:number
}
export type ClientFilm=FilmInfo & {orientation?:'portrait'|'landscape',id:string,created:number,duration:number,format:'mp4'|'webm',posterKey:string}
export const asset=(film:ClientFilm,kind:'poster'|'video')=>'/api/library?id='+film.id+'&asset='+kind+(kind==='poster'?'&v='+film.posterKey:'')
export const durationLabel=(n:number)=>{
  const s=Math.max(1,Math.round(n))
  return [Math.floor(s/60),s%60].map(v=>String(v).padStart(2,'0')).join(':')
}
export const localHost=()=>typeof location!=='undefined'&&['localhost','127.0.0.1','[::1]'].includes(location.hostname)
export async function library(all=false):Promise<ClientFilm[]>{
  const r=await fetch('/api/library'+(all?'?manage=1':''),{cache:'no-store'})
  if(!r.ok)throw Error('Local film library unavailable.')
  return (await r.json()).films
}
