import films from './projects.json'
import roles from './roles.json'
import {asset,durationLabel,disciplines,type ClientFilm} from './films'
export {roles}
export type Project=typeof films[number]&{clientFilm?:ClientFilm}
export function asProject(f:ClientFilm):Project{
  return {id:f.id,clientFilm:f,title:f.title,kind:f.client,tags:f.tags,time:durationLabel(f.duration),summary:f.summary,credit:f.role,objective:'',process:'',tools:'',output:'',reference:false,alt:'Cover frame from '+f.title}
}
export const projectLink=(p:Project)=>p.clientFilm?'#work/'+p.id:'/work/'+p.id
export const projects:Project[]=films.filter(item=>!item.reference)
export const filters=['All work','Client films','Editing','CGI',...disciplines.filter(tag=>tag!=='Editing'&&tag!=='CGI')]
export const media=(p:Project)=>p.clientFilm?asset(p.clientFilm,'video'):p.id==='dna'?'/creative-dna.mp4':''
export const poster=(p:Project)=>p.clientFilm?asset(p.clientFilm,'poster'):p.id==='dna'?'/focus.webp':'/silver.webp'
export const profileEmail=process.env.NEXT_PUBLIC_CONTACT_EMAIL||''
export const publicReel=process.env.NEXT_PUBLIC_REEL||'/creative-dna.mp4'
export const reel=publicReel
export const reelTitle=publicReel==='/creative-dna.mp4'?'Watch opening film':'Watch showreel'
export const pipeline=[
  ['Brief','I ask who’s watching and what they should remember when the screen goes dark.'],
  ['Storyboard','I sketch the moments that carry the story and mark where movement can link two shots.'],
  ['Shoot','I light for the subject, choose the lens and leave room at either end of the take for the edit.'],
  ['Edit','I try the cut with the sound off. If a gesture reads clearly in silence, I know where the beat belongs.'],
  ['Motion & CGI','I match the camera, light and grain so a digital object feels at home in the shot.'],
  ['Delivery','I check the grade, mix and titles on the screens the film is made for.']
]
export function navigate(hash:string){
  const target=document.getElementById(hash)
  if(target){
    location.hash=hash
    target.tabIndex=-1
    target.focus({preventScroll:true})
    target.scrollIntoView({block:'start'})
  }else location.href='/#'+hash
}
