import type { Metadata } from 'next'
import localFont from 'next/font/local'
import './globals.css'
import './adapt.css'
import './upgrade.css'
import './studio.css'
import './motion.css'
import './horizon.css'
import {Motion} from './motion'
import './chapters.css'
import './controls.css'
import './exposure.css'

const sora = localFont({src:'../node_modules/@fontsource-variable/sora/files/sora-latin-wght-normal.woff2',weight:'100 800',variable:'--sora'})
const manrope = localFont({src:'../node_modules/@fontsource-variable/manrope/files/manrope-latin-wght-normal.woff2', weight:'200 800', variable:'--manrope'})
const anton = localFont({src:'../node_modules/@fontsource/anton/files/anton-latin-400-normal.woff2',variable:'--anton', preload:false})

export const metadata: Metadata = {
  title: 'C.E. Shanthosh | Creative Producer, Cinematographer & 3D Artist',
  description: 'Through my eyes. Cinematography, editing, motion design and CGI by C.E. Shanthosh.',
  robots: {index:false,follow:false},
  openGraph: {type:'website',title:'C.E. Shanthosh | Through my eyes',description:'Cinematography, editing, motion design and CGI.',images:[{url:'https://ceshanthosh.vercel.app/og.png',width:1200,height:630,alt:'C.E. Shanthosh and a pistachio iris'}]},
}

export default function Layout({children}:{children: React.ReactNode}) {
  return <html lang="en" suppressHydrationWarning className={sora.variable+' '+manrope.variable+' '+anton.variable}>
    <head>
      <script dangerouslySetInnerHTML={{__html:`try {
        if(localStorage.getItem("ces-theme")==="light") document.documentElement.dataset.theme="light";
        if(localStorage.getItem("ces-pause")==="1") document.documentElement.dataset.paused="true";
        if(location.pathname==="/"&&!location.hash&&localStorage.getItem("ces-pause")!=="1"&&
           (localStorage.getItem("ces-entry3")!=="1"||new URLSearchParams(location.search).get("intro")==="1")&&
           !matchMedia("(prefers-reduced-motion:reduce), (forced-colors:active)").matches&&!navigator.connection?.saveData){
          document.documentElement.dataset.arriving="true";
          setTimeout(()=>delete document.documentElement.dataset.arriving,3200)
        }
      }catch{}`}}/>
    </head>
    <body>{children}<Motion/></body>
  </html>
}
