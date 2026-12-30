import type { Metadata } from 'next'
import localFont from 'next/font/local'
import './globals.css'
import './adapt.css'
import './upgrade.css'

const manrope = localFont({src:'../node_modules/@fontsource-variable/manrope/files/manrope-latin-wght-normal.woff2', weight:'200 800', variable:'--manrope'})
const anton = localFont({src:'../node_modules/@fontsource/anton/files/anton-latin-400-normal.woff2',variable:'--anton', preload:false})
const mono = localFont({src:'../node_modules/@fontsource/ibm-plex-mono/files/ibm-plex-mono-latin-400-normal.woff2', variable:'--mono'})

export const metadata: Metadata = {
  title: 'C.E. Shanthosh | Creative Producer, Cinematographer & 3D Artist',
  description: 'Through my eyes. Cinematography, editing, motion design and CGI by C.E. Shanthosh.',
  robots: {index:false,follow:false},
  openGraph: {type:'website',title:'C.E. Shanthosh | Through my eyes',description:'Cinematography, editing, motion design and CGI.',images:[{url:'https://ceshanthosh.vercel.app/og.png',width:1200,height:630,alt:'C.E. Shanthosh and a pistachio iris'}]},
}

export default function Layout({children}:{children: React.ReactNode}) {
  return <html lang="en" suppressHydrationWarning className={manrope.variable+' '+anton.variable+' '+mono.variable}>
    <head>
      <script dangerouslySetInnerHTML={{__html:`try {
        if(localStorage.getItem("ces-theme")==="light") document.documentElement.dataset.theme="light";
        if(localStorage.getItem("ces-pause")==="1") document.documentElement.dataset.paused="true"
      }catch{}`}}/>
    </head>
    <body>{children}</body>
  </html>
}
