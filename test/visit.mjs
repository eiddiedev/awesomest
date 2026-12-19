import {chromium} from 'playwright'
import {mkdirSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const errors=[],browser=await chromium.launch({headless:true,channel:process.env.CHROME_CHANNEL||'chrome',args:['--enable-unsafe-swiftshader']})
const save=process.argv.includes('--preview'),phone=process.argv.includes('--phone')
const page=await browser.newPage({viewport:phone?{width:390,height:844}:save?{width:1440,height:864}:{width:836,height:496},deviceScaleFactor:1,hasTouch:phone,isMobile:phone})
page.setDefaultTimeout(45000)
page.on('pageerror',e=>{errors.push(e.message);console.error(e)})
page.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.error(m.text())}})
page.on('request',r=>{if(r.url().startsWith('http'))errors.push(r.url())})
if(save)mkdirSync('preview',{recursive:true})
const button=id=>page.locator(`button[data-id="${id}"]:visible`)
async function click(id){
 console.log(id)
 if(phone)await button(id).tap()
 else await button(id).click()
}
const key=k=>page.keyboard.press(k)
const wait=ms=>page.waitForTimeout(ms)
async function snap(name,plain=false){
 if(!save)return
 if(plain)await key('h')
 await wait(240)
 await page.screenshot({path:'preview/'+name+'.png'})
 if(plain)await key('h')
}
const mode=id=>page.locator(`body[data-mode="${id}"]`).waitFor({state:'attached'})
const stopped=()=>page.locator('body[data-walking=false][data-mode=walk]').waitFor({state:'attached'})
async function enter(id){
 await click('lift')
 await page.locator('body[data-cabin=true][data-walking=false]').waitFor({state:'attached'})
 if(id==='32F'&&!phone)await snap('lift')
 await click(id)
 await mode('ride')
 await page.locator(`body[data-floor="${id}"][data-cabin=false][data-walking=false][data-mode=walk]`).waitFor({state:'attached'})
 console.log('entered',id)
}
async function walkTo(id){
 await click(id)
 await page.locator('body[data-walking=true]').waitFor({state:'attached'})
 await stopped()
}
try{
 await page.goto(pathToFileURL(process.cwd()+'/index.html').href)
 await page.locator('#boot').waitFor({state:'hidden'})
 console.log('loaded')
 await snap(phone?'portrait':'office')
 if(phone){
  await click('guide');await mode('seat');await click('phone');await mode('phone');await snap('mobile-x')
  await key('Escape');await mode('seat')
  await click('stand');await enter('32F')
  await click('guide');await click('play');await mode('film')
  await click('skip');await mode('walk')
 }else{
  await key('h');await page.keyboard.down('a');await wait(350);await page.keyboard.up('a');await key('h')
  await click('guide');await mode('seat');await wait(1500);await snap('desk',true)
  await click('desktop');await mode('desktop');await snap('desktop')
  await key('Escape');await mode('seat')
  await click('phone');await mode('phone');await snap('phone')
  await key('Escape');await mode('seat');await click('stand')
  for (const id of ['32F','8F']){
   await enter(id)
   await snap(id==='32F'?'meeting-entry':'theatre-entry',true)
   await click('guide')
   await button('play').waitFor()
   await stopped()
   await snap(id==='32F'?'meeting':'auditorium')
   await click('play');await mode('film')
   if(id==='32F'){
    await page.getByText('我们出',{exact:false}).waitFor()
    await snap('offer')
    if(save){await page.getByText('签吧',{exact:false}).waitFor();await page.locator('#film span:empty').waitFor({state:'attached'});await page.locator('#film[data-second="11"]').waitFor({state:'attached'});await snap('sign')}
   }else if(save){
    await snap('live')
    await page.locator('#film span').filter({hasText:'瘫坐指数'}).waitFor()
    await page.locator('#film[data-second="11"]').waitFor({state:'attached'});await snap('peak')
   }else await click('skip')
   await mode('walk')
  }
  await enter('B3')
  await snap('stairs',true);await walkTo('guide');await snap('compute',true)
  await walkTo('far');await snap('cooling',true)
  await enter('36F');await snap('office-entry',true)
 }
 assert.deepEqual(errors,[])
 console.log('passed')
} catch(e){
 console.log(await page.locator('body').evaluate(b=>[b.dataset,b.innerText.slice(0,390)]))
 await page.screenshot({path:'/tmp/tower-issue.png'})
 throw e
} finally {await browser.close()}
