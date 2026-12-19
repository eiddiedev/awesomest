import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {newRush,advanceRush,finishRush,settleCooling} from '../tower/rush-model.js'

const cool=process.argv.includes('--cooling')
let cooled
const phone=process.argv.includes('--phone'),save=process.argv.includes('--preview')
const browser=await chromium.launch({channel:process.env.CHROME_CHANNEL||'chrome',args:['--enable-unsafe-swiftshader'],headless:true})
const page=await browser.newPage({viewport:phone?{width:390,height:844}:{width:1280,height:720},isMobile:phone,hasTouch:phone})
page.setDefaultTimeout(30000)
const errors=[]
const $=selector=>page.locator(selector)
const btn=name=>$('[data-r="'+name+'"]')
const key=k=>page.keyboard.press(k)
const wait=ms=>page.waitForTimeout(ms)
const phase=async (mode,beat='')=>$('.rs[data-phase="'+mode+'"]'+(beat?`[data-beat="${beat}"]`:'')).waitFor()
const fit=async()=>assert.ok(await $('.rs').evaluate(v=>v.scrollWidth<=v.clientWidth+1))
async function snap(label){
 if(!save||cool&&label!=='cooling')return
 await wait(180)
 await page.screenshot({path:'preview/rush-'+(phone?'mobile-':'')+label+'.png'})
}
page.on('pageerror',e=>{console.error(e);errors.push(e.message)})
page.on('request',r=>{if(r.url().startsWith('http'))errors.push(r.url())})
try{
 await page.addInitScript(()=>{
  const raf=window.requestAnimationFrame.bind(window)
  window.requestAnimationFrame=fn=>raf(t=>fn(t+(window.rushTestTime||0)))
 })
 await page.goto(pathToFileURL(process.cwd()+(phone?'/preview/极速模式.html':'/index.html')).href)
 await $('#boot').waitFor({state:'hidden',timeout:60000})
 if(!phone)await $('[data-id=rush]').click()
 await phase('home');await fit();await snap('title')
 const name='倒反天罡'
 await $('.rs-name input').fill(name)
const start=Date.now()
 const {width:w,height:h}=page.viewportSize()
 const cdp=phone?await page.context().newCDPSession(page):null
 const tap=(x,y)=>phone?page.touchscreen.tap(x*w,y*h):page.mouse.click(x*w,y*h)
 const at=async(name)=>{console.log(name,Math.floor((Date.now()-start)/1000));if(phone)await btn(name).tap();else await btn(name).click()}
 const drag=async(x,y,X,Y,hold=0)=>{
   if(phone){
    const touch=(type,x,y)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x:x*w,y:y*h}]})
    await touch('touchStart',x,y)
    if(x!==X)for(let j=1;j<=6;j++)await touch('touchMove',x+(X-x)*j/6,y+(Y-y)*j/6)
    if(hold)await wait(hold)
    await touch('touchEnd')
   }else{
    await page.mouse.move(x*w,y*h);await page.mouse.down()
    if(x!==X)await page.mouse.move(X*w,Y*h,{steps:7})
    if(hold)await wait(hold)
    await page.mouse.up()
   }
 }
 const ready=async beat=>{
  await $(`.rs[data-phase=focus][data-beat=${beat}][data-ready=true]`).waitFor()
  console.log('focus',beat,Math.floor((Date.now()-start)/1000))
 }
 async function use(beat){
  await phase('walk',beat);await at('target');await ready(beat);await fit()
 }
 async function travel(id,beat){
  await phase('walk',beat)
  console.log('to',id)
  await at('target')
  await $('.rs[data-phase=walk][data-cabin=true][data-walking=false]').waitFor()
  if(id==='B3')await snap('lift')
  if(!phone&&id==='B3')await tap(.724,.716)
  else await at('target')
  await phase('ride')
  await $(`.rs[data-phase=walk][data-floor="${id}"][data-cabin=false][data-walking=false]`).waitFor()
  await snap(id+'-entrance')
 }
 await at('start');await phase('walk','pledge');await fit();await snap('office')
 assert.equal(await $('.rs-bank').innerText(),'10.8 亿美元')
 await key('Escape');await $('.rs-pause').waitFor()
 const stamp=await $('.rs-watch b').innerText()
 await wait(1050)
 assert.equal(await $('.rs-watch b').innerText(),stamp)
 await at('resume')
 if(!phone){
  await page.keyboard.down('w');await wait(210);await page.keyboard.up('w')
  await at('coffee')
  await $('.rs-signal').filter({hasText:'延长'}).waitFor()
  await snap('coffee')
 }
 await use('pledge');await snap('offer')
 if(!phone){
  await key('Escape');await phase('walk','pledge');await key('e');await ready('pledge')
 }
 await tap(phone?.75:.56,.19)
 await phase('walk','gpu')
 assert.equal(await $('.rs-bank').innerText(),'15.3 亿美元')
 await travel('B3','gpu')
 await use('gpu');await snap('gpu')
 await at('pause');await at('resume')
 for(const x of [.5,phone?.25:.28,phone?.75:.72]){
  await tap(x,phone?.56:.68)
  await $('.rs-guide').filter({hasText:'接通成功'}).waitFor()
  if(x<.7)await $('.rs-guide').filter({hasText:'橙灯'}).waitFor()
 }
 await use('train');await snap('train')
 await tap(phone?.80:.75,phone?.53:.60)
 await phase('walk','board');await snap('ambush')
 assert.match(await $('.rs-objective').innerText(),/智能 70/)
 if(cool){
  await at('cold');await ready('cooling');await snap('cooling')
  await key('Escape');await phase('walk','board');await at('cold');await ready('cooling')
  const clock=Date.now()
  await key('e')
  for(const offset of [1460,4710,7800]){
   await wait(Math.max(0,clock+offset-Date.now()))
   await key('Space')
  }
  await phase('walk','board')
  const msg=await $('.rs-signal').textContent()
  console.log(msg)
  cooled=Number(msg.match(/命中 (\d)/)[1])
  assert.ok(cooled>=2)
  assert.equal(await $('.rs-bank').innerText(),'10.7 亿美元')
  assert.equal(await btn('cold').isVisible(),false)
 }
 await travel('32F','board');await use('board');await snap('board')
 if(phone)await tap(.5,.57)
 else await tap(.64,.4)
 await wait(500);await snap('signature')
 if(phone)await drag(.3,.66,.7,.66)
 else await drag(.4,.62,.59,.62)
 await phase('walk','price')
 assert.equal(await $('.rs-bank').innerText(),cool?'15.2 亿美元':'17.6 亿美元')
 await travel('8F','price');await use('price')
 await snap('price')
 const takeX=phone?.713:.627,takeY=phone?.613:.757
 await drag(phone?.48:.4875,phone?.435:.35,phone?.341:.405,phone?.435:.35)
 await tap(phone?.76:.656,phone?.552:.62)
 await snap('channel')
 await tap(takeX,takeY)
 await ready('price')
 await drag(takeX,takeY,takeX,takeY,1230)
 await phase('film')
 console.log('on air',Math.floor((Date.now()-start)/1000))
 const base=[1,3,1].reduce(advanceRush,newRush(name))
 const report=finishRush([1,5,2].reduce(advanceRush,cool?settleCooling(base,cooled):base))
 if(phone)await at('skip')
 else{
  await $('.rs-caption').filter({hasText:'瘫坐指数 '+report.summary.index.toFixed(1)}).waitFor()
  await snap('stage')
 }
 await phase('end');await fit();await snap('report')
 assert.equal(await $('.rs-report h2').textContent(),report.title)
 assert.equal(await $('.rs-line b').first().textContent(),report.summary.index.toFixed(1))
 assert.equal(await $('.rs-line b').last().textContent(),report.cash/10+' 亿美元')
 await at('zoom');await $('.rs-paper.expanded').waitFor()
 await at('zoom')
 const [file]=await Promise.all([page.waitForEvent('download'),btn('save').click()])
 const data=readFileSync(await file.path())
 assert.equal(data.readUInt32BE(16),1080);assert.equal(data.readUInt32BE(20),1440)
 if(save&&!phone)await file.saveAs('preview/rush-frontpage.png')
 await at('rewind');await ready('price')
 for(let i=0;i<4;i++)await key('ArrowLeft')
 await key('3');await key('e');await key('e')
 await phase('film');await at('skip')
 await phase('end');await fit()
 assert.equal(await $('.rs-report h2').textContent(),'登顶即破产')
 assert.equal(await $('.rs-line b').last().textContent(),cool?'-2 亿美元':'-3.2 亿美元')
 assert.equal(await btn('rewind').count(),0)
 await snap('bankrupt')
 await at('retry');await phase('walk','pledge')
 assert.equal(await $('.rs-bank').innerText(),'10.8 亿美元')
 await page.evaluate(()=>{window.rushTestTime=301000})
 await phase('miss')
 assert.match(await $('.rs-open').innerText(),/0.8 亿美元/)
 await page.evaluate(()=>{window.rushTestTime=0})
 await at('retry');await phase('walk','pledge')
 await key('Escape');await at('quit')
 await phase('home');await at('exit')
 await $('body[data-mode=walk][data-floor="36F"]').waitFor({state:'attached'})
 await key('i');await $('.ix').waitFor()
 assert.equal(await $('[data-total]').textContent(),'68.0')
 await key('Escape');await key('q');await phase('home')
 await key('Escape');await $('body[data-mode=walk]').waitFor({state:'attached'})
 assert.deepEqual(errors,[])
 console.log('passed',report.title,report.summary.index,report.cash)
} catch(e){
 console.log(await page.evaluate(()=>[{...document.querySelector('.rs')?.dataset},document.body.innerText.slice(0,500)]))
 await page.screenshot({path:'/tmp/rush-issue-'+(phone?'phone':'desk')+'.png'})
 throw e
} finally{await browser.close()}
