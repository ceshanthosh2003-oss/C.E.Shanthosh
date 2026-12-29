'use client'
import { useState } from 'react'
import { Icon } from './symbols'

const roles = [
  ['Creative Producer', 'I take commercial films from the client brief to the final master. I develop the concept, plan the budget and storyboard, coordinate the crew and direct the shoot through post-production.', 'Concept development, art direction, budgeting, crew coordination and delivery'],
  ['Cinematographer', 'I plan how light, composition and camera movement will tell the story. My work ranges from framing architectural spaces on location to controlling reflections on products in the studio.', 'Shot planning, lens selection, studio lighting, location lighting and camera operation'],
  ['Video Editor', 'I edit brand films, explainers and short commercials. I shape the pace around the story, then work through sound, colour and the different cuts required for each screen.', 'Premiere Pro, Final Cut Pro and DaVinci Resolve'],
  ['Motion Graphics Designer', 'I design animated titles, logo reveals and graphics for brand films. I use timing and typography to guide the viewer through each idea, then composite the graphics into the edit.', 'After Effects, Illustrator and Photoshop'],
  ['3D Artist', 'I build product and architectural scenes from models and surface textures. I shape the lighting and camera move, then render and composite the shot for the edit.', 'Blender, Autodesk Maya and Substance 3D Painter'],
]
export function Profiles(){
  const [index,setIndex]=useState(0)
  const [role,summary,tools]=roles[index]
  return <section className="chapter columns resume" id="resume" aria-labelledby="resume-heading">
    <div>
      <h2 id="resume-heading">Resume</h2>
      <div className="roles" role="group" aria-label="Choose a role">
        {roles.map(([title],i)=><button key={title} aria-pressed={index===i} onClick={()=>setIndex(i)}>{title}<Icon name="arrow" size={18}/></button>)}
      </div>
    </div>
    <article className="profile" aria-live="polite" aria-atomic="true">
      <p className="caption">C.E. Shanthosh　/　Role profile</p>
      <h3>{role}</h3>
      <p>{summary}</p>
      <h4>{index<2?'Focus':'Tools'}</h4><p>{tools}</p>
      <h4>Education</h4>
      <p>Bachelor of Commerce, Manonmaniam Sundaranar University. Creative training at IMAGE Creative Education, Chennai.</p>
      <button className="text-action" onClick={()=>window.print()}>Print role profile <Icon name="print" size={18}/></button>
    </article>
  </section>
}

export function Contact(){
  const [status,setStatus]=useState('')
  const [manual,setManual]=useState('')
  return <section id="contact" className="chapter columns contact" aria-labelledby="contact-heading">
    <div>
      <h2 id="contact-heading">Let’s work<br/> together.</h2>
      <p>Tell me what you’re making, where it will be seen and when you need the final cut.</p>
      <p className="draft">Local preview. You can copy your enquiry here. Nothing is sent or saved.</p>
    </div>
    <form onInput={()=>{setStatus('');setManual('')}} onSubmit={async e=>{
      e.preventDefault()
      const fields=new FormData(e.currentTarget)
      const company=String(fields.get('company')||'').trim()
      const draft=[fields.get('type'),'','Hi Shanthosh,',fields.get('message'),'',fields.get('name'),...(company?[company]:[]),fields.get('email')].join('\n')
      try{await navigator.clipboard.writeText(draft);setStatus('Draft copied. No message was sent.')}
      catch{setManual(draft);setStatus('Select and copy the draft below.')}
    }}>
      <label>Name<input required name="name" autoComplete="name" maxLength={100} pattern=".*\S.*"/></label>
      <label>Email<input required type="email" name="email" autoComplete="email" maxLength={254}/></label>
      <label>Company (optional)<input name="company" autoComplete="organization" maxLength={120}/></label>
      <label>Enquiry type<select name="type" required defaultValue="">
        <option value="" disabled>Choose a type</option>
        {['Employment','Freelance project','Collaboration','General enquiry'].map(x=><option key={x}>{x}</option>)}
      </select></label>
      <label className="wide">Message<textarea name="message" required rows={4} maxLength={4000}/></label>
      <div className="wide"><button className="cta primary" type="submit"><Icon name="copy" size={18}/>Copy enquiry</button><p role="status">{status}</p></div>
      {manual && <label className="wide">Enquiry draft<textarea readOnly value={manual} rows={7} onFocus={e=>e.target.select()}/></label>}
    </form>
  </section>
}
