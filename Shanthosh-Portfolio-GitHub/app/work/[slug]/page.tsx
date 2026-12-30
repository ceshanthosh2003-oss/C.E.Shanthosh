import {notFound} from 'next/navigation'
import {projects} from '../../catalogue'
import {CaseStudy} from '../../work'
type Params={params:Promise<{slug:string}>}
export const dynamicParams=false
export function generateStaticParams(){return projects.map(p=>({slug:p.id}))}
export async function generateMetadata({params}:Params){
  const {slug}=await params
  const film=projects.find(p=>p.id===slug)
  if(!film)return {}
  return {title:film.title+' | C.E. Shanthosh',description:film.summary}
}
export default async function ProjectPage({params}:Params){
  const {slug}=await params
  const film=projects.find(p=>p.id===slug)
  if(!film)notFound()
  return <main><CaseStudy film={film}/></main>
}
