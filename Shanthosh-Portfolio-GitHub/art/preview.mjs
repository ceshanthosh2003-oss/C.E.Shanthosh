// Build an offline review copy from the same React source and pre-rendered HTML.
// No server, remote fonts or third-party scripts required to open the review.
import fs from 'node:fs'
import ts from 'typescript'
import path from 'node:path'
const read=f=>fs.readFileSync(f,'utf8')
const src=(mime,file)=>'data:'+mime+';base64,'+fs.readFileSync(file).toString('base64')
const target='preview'
const env={NEXT_PUBLIC_CONTACT_EMAIL:process.env.NEXT_PUBLIC_CONTACT_EMAIL||'',NEXT_PUBLIC_REEL:process.env.NEXT_PUBLIC_REEL||''}
const json=f=>JSON.parse(read(f).trim())
fs.mkdirSync(target,{recursive:true})
const modules={
  react:'react/cjs/react.production.js',
  'react/jsx-runtime':'react/cjs/react-jsx-runtime.production.js',
  scheduler:'scheduler/cjs/scheduler.production.js',
  'react-dom':'react-dom/cjs/react-dom.production.js',
  'react-dom/client':'react-dom/cjs/react-dom-client.production.js'
}
let code='const factories={}, cache={};function require(name){if(!cache[name]){const mod=cache[name]={exports:{}};factories[name](mod,mod.exports,require)}return cache[name].exports}\n'
for(const [name,file] of Object.entries(modules)){
  code+='factories["'+name+'"]=function(module,exports,require){\n'+read('node_modules/'+file)+'\n};\n'
}
code+='const process={env:'+JSON.stringify(env)+'};'
const works=json('app/projects.json')
for(const [file,data] of Object.entries({projects:works,roles:json('app/roles.json')})){
  code+='factories["./'+file+'.json"]=function(module){module.exports={default:'+JSON.stringify(data)+'}};\n'
}
for(const file of fs.readdirSync('app').filter(f=>/\.tsx?$/.test(f)&&f!=='layout.tsx')){
  const script=ts.transpile(read('app/'+file),{target:ts.ScriptTarget.ES2020,module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX})
  code+='factories["./'+path.parse(file).name+'"]=function(module,exports,require){\n'+script+'\n};\n'
}
code+='require("react-dom/client").createRoot(document.querySelector("#preview")).render(require("react").createElement(require("react").Fragment,null,require("react").createElement(require("./page").default),require("react").createElement(require("./motion").Motion)));'
let html=read('.next/server/app/index.html')
let css=Array.from(html.matchAll(/<link rel="stylesheet" href="\/_next\/(.*?)"/g),m=>read('.next/'+m[1])).join('\n')
css=css.replace(/url\(["']?\/_next\/(.*?woff2)["']?\)/g,(_,f)=>'url("'+src('font/woff2','.next/'+f)+'")')
css=css.replace(/url\(["']?\/([\w-]+\.(webp|svg))["']?\)/g,(_,f,ext)=>'url("'+src(ext==='webp'?'image/webp':'image/svg+xml','public/'+f)+'")')
const head=html.split('</head>')[0].replace(/<script src=.*?<\/script>|<link [^>]*>/g,'')
const body=html.slice(html.indexOf('<div class="portfolio"'),html.lastIndexOf('</dialog>')+'</dialog></div>'.length)
if(!body.endsWith('</dialog></div>') || !css.length)throw Error('Unexpected build HTML')
html=head+'<link rel="icon" href="'+src('image/svg+xml','app/icon.svg')+'"><style>'+css+'</style></head><body><div id="preview">'+body+'</div><script>(()=>{'+code.replace(/<\/script/gi,'<\\/script')+'})();</script></body></html>'
html=html.replace(/(["'])\/work\//g,'$1#work/').replace(/(["'])\/((?:tide|craft|arrival-(?:tall|wide)|horizon(?:-small)?)\.(?:webp|mp4)|creative-dna\.mp4|focus\.webp|helix\.webp|graphite\.webp|silver\.webp)/g,'$1./$2')
fs.writeFileSync(target+'/index.html',html)
for(const file of ['craft.webp','tide.webp','tide.mp4','horizon.webp','horizon.mp4','horizon-small.mp4','arrival-wide.webp','arrival-tall.webp','arrival-wide.mp4','arrival-tall.mp4','focus.webp','helix.webp','creative-dna.mp4','graphite.webp','silver.webp'])fs.copyFileSync('public/'+file,target+'/'+file)
fs.writeFileSync(target+'/licenses.txt',['react','react-dom','scheduler','@fontsource-variable/sora','@fontsource-variable/manrope','@fontsource/anton'].map(pkg=>pkg+'\n'+read('node_modules/'+pkg+'/LICENSE')).join('\n\n'))
