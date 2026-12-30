import {notFound} from 'next/navigation'
import Library from './library'
export const dynamic='force-dynamic'
export const metadata={title:'Client films | C.E. Shanthosh'}
export default function Studio(){
  if(process.env.LOCAL_FILM_STUDIO!=='1'||process.env.VERCEL)notFound()
  return <Library/>
}
