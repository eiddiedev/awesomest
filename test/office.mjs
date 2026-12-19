import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const b=await chromium.launch({channel:process.env.CHROME_CHANNEL||'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
const p=await b.newPage({viewport:{width:1440,height:864}})
p.setDefaultTimeout(30000)
const errors=[]
p.on('pageerror',e=>{errors.push(e.message);console.error(e)})
const wait=n=>p.waitForTimeout(n)
const key=k=>p.keyboard.press(k)
async function drag(x,y){
 await p.mouse.move(950,465);await p.mouse.down()
 await p.mouse.move(950+x,465+y,{steps:5});await p.mouse.up();await wait(400)
}
async function shot(name){
 if(!process.argv.includes('--preview'))return
 await key('h');await wait(245)
 await p.screenshot({path:'preview/'+name+'.png'})
 await key('h')
}
async function click(x,y,str){
 await p.mouse.move(x,y)
 console.log(await p.locator('#hover').textContent())
 await p.mouse.click(x,y)
 await p.locator(str).waitFor({state:'attached'})
}
try{
 await p.goto(pathToFileURL(process.cwd()+'/index.html').href)
 await p.locator('#boot').waitFor({state:'hidden'})
 await drag(-446,-16)
 await click(720,432,'body[data-mode=focus]')
 await shot('strategy')
 await key('Escape');await wait(400)
 await drag(-385,12)
 await click(720,470,'body[data-walking=true]')
 await p.locator('body[data-walking=false]').waitFor({state:'attached'})
 await wait(450)
 await shot('coffee')
 await p.reload();await p.locator('#boot').waitFor({state:'hidden'})
 await click(273,369,'body[data-mode=desktop]')
 await key('Escape');await wait(600)
 await shot('ranking')
 await p.reload();await p.locator('#boot').waitFor({state:'hidden'})
 await click(831,470,'body[data-mode=desktop]')
 for(const entry of ['lab','finance','api','board','publish','mail','calendar','x']){
  const dock=p.locator('.os-dock .os-dock-item[data-do="app:'+entry+'"]')
  if(entry!=='lab')await dock.click()
  if(entry==='x')await p.locator('body[data-mode=phone]').waitFor({state:'attached'})
  else await p.locator('.os-dock .os-active[data-do="app:'+entry+'"]').waitFor()
  console.log(entry)
 }
 await key('Escape');await wait(1800)
 await click(1352,590,'body[data-mode=phone]')
 assert.deepEqual(errors,[])
 console.log('passed')
} catch (e){
 console.log(await p.locator('body').evaluate(b=>[b.dataset,b.innerText.slice(0,200)]))
 await p.screenshot({path:'/tmp/office-issue.png'})
 throw e
}finally{await b.close()}
