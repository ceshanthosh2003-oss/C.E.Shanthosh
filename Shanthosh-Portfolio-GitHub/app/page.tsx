import Portfolio from './portfolio'
import {Icon} from './symbols'
import {Process} from './process'

const disciplines = [
  ['Creative production','I turn a brief into a treatment, storyboard and shooting plan. I organise the budget and crew around the shots that matter most.'],
  ['Cinematography','I plan lenses, camera movement and lighting around the subject, from a wide architectural view to a close-up of a product.'],
  ['Video editing','I find the rhythm of a film in the edit, then finish the colour and sound for social and theatre screens. I work in Premiere Pro, Final Cut Pro and DaVinci Resolve.'],
  ['Motion graphics','I animate type, build logo reveals and composite graphics into live action with Illustrator, Photoshop and After Effects.'],
  ['3D & CGI','I model objects and spaces in Maya and Blender, texture surfaces in Substance 3D Painter and light the scene for the final render.'],
  ['AI & creative technology','I use AI for visual development and combine selected elements with live action in After Effects. I also automate repeated steps in pre-production.'],
]

export default function Page(){
  return <Portfolio>
    <link rel="preload" href="/graphite.webp" as="image" fetchPriority="high"/>
    <section id="expertise" className="chapter columns expertise" aria-labelledby="expertise-heading">
      <h2 id="expertise-heading">My creative<br/> DNA</h2>
      <div>{disciplines.map(([name,body],i)=>
        <details key={name} name="discipline" open={i===0}>
          <summary><span className="caption">0{i+1}</span>{name}<Icon name="plus"/></summary>
          <p>{body}</p>
        </details>
      )}</div>
    </section>
    <Process/>
    <section id="about" className="chapter about" aria-label="About C.E. Shanthosh">
      <p className="caption">About C.E. Shanthosh</p>
      <h2>I started with a phone.</h2>
      <div className="story">
        <p>I taught myself to edit on my phone, cutting together moments from college events in Alight Motion. I wanted to understand why one cut felt right and another didn’t.</p>
        <p>That curiosity took me to creative training in Chennai, then into agency production and independent commercial work. Today I work on both sides of the edit, from directing the shoot to delivering the final master.</p>
      </div>
    </section>

  </Portfolio>
}
