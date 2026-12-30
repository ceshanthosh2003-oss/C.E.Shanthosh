// Inverse ray/sphere intersection in camera space. Project the fibre texture
// onto the rotating sphere, leaving the housing and studio lights in world space.
const fragment = `
precision highp float;
varying vec2 uv;
uniform sampler2D plate;
uniform vec2 turn;
uniform float blink, day, studio, pass, split;
mat2 spin(float a) {return mat2(cos(a),sin(a),-sin(a),cos(a));}
void main(){
  vec2 p=(uv-vec2(.496,.48))*vec2(1.5,1.);
  if(studio>.5) p=(uv-.5)*vec2(1.5,1.)*1.46;
  float R=.56;
  float d=length(p);
  float x=p.x;
  float top=-.281+.85*x*x-.075*x;
  float low=.304-.75*x*x-.04*x-.43*x*x*x;
  float mid=.5*(top+low);
  float lid=min(p.y-top,low-p.y);
  if(studio<.5 && (lid<0. || d>=R)) discard;
  if(studio>.5 && d>=R)discard;
  vec3 n=vec3(p,sqrt(max(0.,R*R-d*d)))/R;
  vec3 obj=n;
  obj.xz=spin(turn.x)*obj.xz;
  obj.yz=spin(turn.y)*obj.yz;
  vec2 q=obj.xy*R;
  float r=length(q);
  float edge=1.-smoothstep(.283,.313,r);
  if(obj.z<0.)edge=0.;
  vec2 coord=vec2(.496,.48)+q/vec2(1.5,1.);
  vec3 iris=texture2D(plate,coord).rgb;
  // The studio softbox is painted into the plate. Replace its rotated
  // duplicate with nearby fibres at the same radius, then restore it in
  // screen coordinates below so the reflection stays on the cornea.
  if(studio<.5 && r>.208 && r<.315 && q.x<0. && q.y<0.){
    float wedge=smoothstep(.016,.094,min(-q.x,-q.y));
    vec2 adjacent=vec2(.496,.48)+vec2(q.y,-q.x)/vec2(1.5,1.);
    iris=mix(iris,texture2D(plate,adjacent).rgb,wedge*smoothstep(.208,.242,r));
  }
  float spec=pow(max(dot(n,normalize(vec3(-.38,-.53,.79))),0.),64.);
  float rim=pow(1.-n.z,3.);
  vec3 surface=mix(vec3(.012,.016,.012),vec3(.49,.505,.48),day)*(.63+.36*n.z);
  surface+=vec3(.18,.21,.18)*rim;
  vec3 color=mix(surface,iris,edge);
  color+=vec3(.4,.46,.35)*spec*(1.-edge*.74);
  if(studio>.5) {
    vec3 light=normalize(vec3(-.6,-.7,.56));
    float diffuse=.18+.82*max(0.,dot(light,n));
    float rings=sin(128.*r)*.035;
    float layer=uv.x<split?pass:3.;
    if(layer<.5) {
      vec2 grid=vec2(atan(obj.x,obj.z),asin(obj.y))*10.;
      vec2 line=abs(fract(grid)-.5);
      color=mix(vec3(.035,.08,.055),vec3(.63,.86,.62),1.-smoothstep(.008,.045,min(line.x,line.y)));
    } else if(layer<1.5) color=vec3(.91,.91,.86)*diffuse*(1.+rings);
    else if(layer<2.5) color=vec3(.46,.54,.4)*diffuse+vec3(.88,.95,.84)*spec+rim*.5;
    else color=color*(.68+.45*diffuse)+rim*.3;
    gl_FragColor=vec4(color,1.);
    return;
  }
  vec3 base=texture2D(plate,uv).rgb;
  // One iris at every angle. Crossfading two pupils causes a double image near neutral.
  float amount=smoothstep(0.,.27,length(turn));
  float edgeMix=smoothstep(.0,.007,lid)*(1.-smoothstep(.41,.55,d));
  float original=1.-smoothstep(.313,.36,d);
  float rimLight=smoothstep(.218,.25,d)*(1.-smoothstep(.36,.455,d));
  float lowRGB=min(base.r,min(base.g,base.b));
  float neutral=1.-smoothstep(.09,.24,max(base.r,max(base.g,base.b))-lowRGB);
  float glint=smoothstep(.48,.78,lowRGB)*neutral*rimLight*smoothstep(.025,.09,min(-p.x,-p.y));
  color=mix(base,color,edgeMix*max(edge,original));
  color=mix(color,base,glint*.97);
  color+=vec3(.075,.09,.07)*amount*pow(max(dot(n,normalize(vec3(-.47,-.40,.78))),0.),50.);
  float h=mix(top,mid+.075,blink);
  float b=mix(low,mid+.067,blink);
  float contact=min(p.y-h,b-p.y);
  float cover=1.-smoothstep(-.006,.004,contact);
  vec3 graphite=mix(vec3(.05,.061,.056),vec3(.87,.88,.84),day);
  vec3 blade=graphite*(.66+.17*cos(142.*contact)+.06*sin(411.*contact));
  blade+=vec3(.5,.66,.4)*exp(-abs(contact)*188.);
  color*=1.-.5*exp(-abs(contact)*23.);
  color=mix(color,blade,cover*smoothstep(0.,.08,blink));
  gl_FragColor=vec4(color,smoothstep(.0,.004,lid)*(1.-smoothstep(.525,.56,d)));
}`

export type Rig = { relight:(day:boolean)=>void, draw:(x:number,y:number,blink:number,pass?:number,split?:number)=>void, free:()=>void }
export function mountRig(canvas:HTMLCanvasElement,light:boolean,studio:boolean,ready:()=>void):Rig|null {
  const gl=canvas.getContext('webgl',{alpha:true,antialias:false,premultipliedAlpha:false})
  if(!gl)return null
  const program=gl.createProgram()!
  function shader(type:number,source:string){
    const part=gl!.createShader(type)!
    gl!.shaderSource(part,source)
    gl!.compileShader(part)
    gl!.attachShader(program,part)
    gl!.deleteShader(part)
  }
  shader(gl.VERTEX_SHADER,'attribute vec2 point;varying vec2 uv;void main(){gl_Position=vec4(point,0.,1.);uv=point*vec2(.5,-.5)+.5;}')
  shader(gl.FRAGMENT_SHADER,fragment)
  gl.linkProgram(program)
  if(!gl.getProgramParameter(program,gl.LINK_STATUS)){gl.deleteProgram(program);return null}
  gl.useProgram(program)
  const buf=gl.createBuffer()
  gl.bindBuffer(gl.ARRAY_BUFFER,buf)
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW)
  const point=gl.getAttribLocation(program,'point')
  gl.enableVertexAttribArray(point)
  gl.vertexAttribPointer(point,2,gl.FLOAT,false,0,0)
  const texture=gl.createTexture()
  gl.bindTexture(gl.TEXTURE_2D,texture)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR)
  for(const direction of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,direction,gl.CLAMP_TO_EDGE)
  const loc=(s:string)=>gl.getUniformLocation(program,s)
  const turn=loc('turn'), blink=loc('blink'), pass=loc('pass'),split=loc('split')
  const day=loc('day')
  let sunlight=light
  gl.uniform1f(loc('studio'),studio?1:0)
  const image=new Image()
  let loaded=false
  image.onload=()=>{
    if(gl.isContextLost())return
    try{gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image)}
    catch{return}
    gl.uniform1f(day,sunlight?1:0)
    loaded=true
    ready()
  }
  // The offline export embeds both source textures in CSS for file:// use.
  // Keep the previous texture live until its replacement finishes decoding.
  // Reusing the context preserves the pupil position across palette changes.
  function relight(next:boolean){
    sunlight=next
    image.src=getComputedStyle(document.documentElement).getPropertyValue('--poster').trim().replace(/^url\(["']?|["']?\)$/g,'')
  }
  relight(light)
  return {
    relight,
    draw(x,y,lid,layer=3,amount=1){
      if(!loaded||gl.isContextLost())return
      gl.viewport(0,0,canvas.width,canvas.height)
      gl.clear(gl.COLOR_BUFFER_BIT)
      gl.uniform2f(turn,x,y)
      gl.uniform1f(blink,lid)
      gl.uniform1f(pass,layer)
      gl.uniform1f(split,amount)
      gl.drawArrays(gl.TRIANGLES,0,3)
    },
    free(){
      image.onload=null
      gl.clear(gl.COLOR_BUFFER_BIT)
      gl.deleteTexture(texture)
      gl.deleteBuffer(buf)
      gl.deleteProgram(program)
    }
  }
}
