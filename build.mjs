import {build} from 'esbuild'
import {readFileSync as read,writeFileSync as write,readdirSync,mkdirSync} from 'node:fs'
const {outputFiles}=await build({entryPoints:['tower/main.js'],bundle:true,format:'iife',target:'es2020',minify:true,write:false,legalComments:'inline'})
const js=outputFiles[0].text.replaceAll('</script','<\\/script')
const licenses=['three','esbuild'].map(name=>read('node_modules/'+name+'/LICENSE'+(name==='esbuild'?'.md':''),'utf8')).join('\n\n')
const styles=['hq/desktop','hq/phone','tower/view','tower/frontier','tower/impact','tower/rush'].map(name=>read(name+'.css','utf8')).join('\n')
const assets={}
for(const f of readdirSync('tower/assets',{recursive:true})){
 const suffix=f.split('.').pop(),p='tower/assets/'+f
 if(suffix==='gltf')assets[f]=JSON.parse(read(p))
 else if(['jpg','png','bin','hdr'].includes(suffix))assets[f]='data:'+({jpg:'image/jpeg',png:'image/png'}[suffix]||'application/octet-stream')+';base64,'+read(p).toString('base64')
}
const credits=Object.values(JSON.parse(read('tower/assets/credits.json'))).map(s=>'https://polyhaven.com/a/'+s).join('\n')
const html=read('tower/index.html','utf8').replace('<!--style-->',()=>'<style>'+styles+'</style>').replace('<!--resources-->',()=>'<script type="application/json" id="resources">'+JSON.stringify(assets)+'</script>').replace('<!--game-->',()=>'<script>'+js+'</script>\n<!--\n'+licenses+'\nPoly Haven assets (CC0)\n'+credits+'\n-->')
if(Buffer.byteLength(html)>100000000)throw Error('Exceeds contest limit')
write('index.html',html)
console.log('Offline HTML   '+(Buffer.byteLength(html)/1000000).toFixed(2)+' MB')

// A separate, date-unlocked reading copy for reviewing all articles and the fictional branches.
const paper=await build({stdin:{contents:"import {mountFrontier} from './tower/frontier.js';mountFrontier(document.getElementById('paper'),{startLab:document.title.startsWith('研究院')})",resolveDir:process.cwd()},bundle:true,write:false,minify:true,target:'es2020'})
mkdirSync('preview',{recursive:true})
write('preview/极速模式.html',html.replace('<body>','<body data-start="rush">').replace('FOLD / 旧金山总部','极速模式 / 最后 5 分钟'))
for(const name of ['前沿日报','研究院'])write('preview/'+name+'.html',`<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>${name} · 震惊瘫坐模拟器</title><style>body{margin:0;background:#191e1c}${read('tower/frontier.css','utf8')}</style></head><body><main id="paper"></main><script>${paper.outputFiles[0].text.replaceAll('</script','<\\/script')}</script></body></html>`)
const trial=await build({stdin:{contents:`import {mountImpact} from './tower/impact-view.js'
import {makeAudio} from './audio.js'
const audio=makeAudio()
document.addEventListener('click',()=>audio.unlock(),true)
mountImpact(document.getElementById('trial'),{sound:(id,n)=>audio.play(id,n)})`,resolveDir:process.cwd()},bundle:true,write:false,minify:true,target:'es2020'})
write('preview/瘫坐指数.html',`<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>瘫坐指数 · 发布推演</title><style>body{margin:0;background:#080e16}${read('tower/impact.css','utf8')}</style></head><body><main id="trial"></main><script>${trial.outputFiles[0].text.replaceAll('</script','<\\/script')}</script></body></html>`)
