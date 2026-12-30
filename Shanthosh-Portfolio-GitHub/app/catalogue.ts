import films from './projects.json'
import roles from './roles.json'
export {roles}
export type Project=typeof films[number]
export const projects=films.filter(item=>!item.reference)
export const filters=['All work','Editing','Cinematography','Motion','CGI','Production']
export const media=(p:Project)=>p.id==='dna'?'/creative-dna.mp4':''
export const poster=(p:Project)=>p.id==='dna'?'/helix.webp':'/graphite.webp'
export const profileEmail=process.env.NEXT_PUBLIC_CONTACT_EMAIL||''
export const publicReel=process.env.NEXT_PUBLIC_REEL||'/creative-dna.mp4'
export const reel=publicReel
export const reelTitle=publicReel==='/creative-dna.mp4'?'Showreel Preview':'Watch Showreel'
export const pipeline=[
  ['Brief','Decide who the film is for and where they will see it. Agree on a single message and the final formats.'],
  ['Storyboard','Lay out the opening image, the movement between shots and the final frame before the shoot.'],
  ['Shoot','Choose a lens and lighting setup for each shot. Check exposure, reflections and movement at the intended pace.'],
  ['Edit','Build the story around the strongest takes. Refine timing against the sound and check the cut without it.'],
  ['Motion & CGI','Track the graphics to the shot. Match perspective, material response and the direction of light before compositing.'],
  ['Delivery','Finish colour and sound, check text at phone size and review each export in its final aspect ratio.']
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
