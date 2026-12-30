import Portfolio from './portfolio'
import {Icon} from './symbols'
import {Process} from './process'
import {Stage} from './stage'

const disciplines = [
  ['Creative production','I turn a conversation into a treatment, a storyboard and a plan the crew can shoot. I start with the shots we can’t afford to lose, then build the schedule and budget around them.'],
  ['Cinematography','A wide lens can show the scale of a room. A tight reflection can tell you what a product feels like. I choose the light, lens and camera movement to draw your eye to that detail.'],
  ['Video editing','I build a first cut around performance and movement. Then I work frame by frame on the pauses, the sound bridges and the moments where a shot needs a little more time.'],
  ['Motion graphics','I use type and movement to give a brand a rhythm. I sketch the key poses of a title or logo, animate the transitions and test how quickly the words read on a phone.'],
  ['3D & CGI','I model in Maya and Blender, build materials in Substance 3D Painter and light for the final shot. I check each reflection against the camera move before I composite.'],
  ['AI & creative technology','I use AI to explore compositions and lighting options early. Once a direction is clear, I build the shot, combine the layers in After Effects and check the result frame by frame.']
]
export default function Page(){
  return <Portfolio>
    <link rel="preload" href="/graphite.webp" as="image" fetchPriority="high"/>
    <section id="expertise" className="chapter columns expertise" aria-labelledby="expertise-heading">
      <Stage kind="dna"/>
      <div className="craft-intro">
        <h2 id="expertise-heading">What I do<em>.</em></h2>
        <div className="craft-stills" aria-hidden="true">
          {disciplines.map(([name])=><div className="still-frame" key={name}/>)}
        </div>
      </div>
      <div className="craft-rows">{disciplines.map(([name,body],i)=>
        <details key={name} name="discipline" open={i===0}>
          <summary><span className="caption">0{i+1}</span>{name}<Icon name="plus"/></summary>
          <p>{body}</p>
        </details>
      )}</div>
    </section>
    <Process/>
    <section id="about" className="chapter about" aria-label="About C.E. Shanthosh">
      <Stage kind="edit"/>
      <div className="story">
        <p className="caption">About C.E. Shanthosh</p>
        <h2>The edit starts on set<em>.</em></h2>
        <p>When I look through the viewfinder, I’m already thinking about the next shot. Could the turn of a wrist lead into a spinning wheel? Would a beat of silence make the cut land?</p>
        <p>I found that rhythm cutting footage from college events. After training in Chennai, I took it into agency and independent productions. Today it shapes how I direct a shoot, move a camera and bring a 3D scene to life.</p>
      </div>
    </section>
  </Portfolio>
}
