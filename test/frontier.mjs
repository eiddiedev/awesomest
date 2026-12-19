import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
import {ten,millennium} from '../tower/challenges.js'
import {news,projects} from '../tower/frontier-data.js'
const b=await chromium.launch({channel:process.env.CHROME_CHANNEL||'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
const p=await b.newPage({viewport:{width:1360,height:864}})
const load=path=>p.goto(pathToFileURL(process.cwd()+'/'+path).href)
const snap=async name=>{if(process.argv.includes('--preview'))await p.screenshot({path:'preview/'+name+'.png'})}
const click=key=>p.locator(`[data-press="${key}"]`).click()
p.setDefaultTimeout(11000)
const errors=[]
p.on('pageerror',e=>{console.log(e);errors.push(e.message)})
p.on('request',r=>{if(r.url().startsWith('http'))errors.push(r.url())})
const check=async()=>assert.equal(await p.locator('.frontier article').evaluate(n=>n.scrollWidth<=n.clientWidth+2),true)
try{
 await load('preview/前沿日报.html')
 await snap('headlines')
 for(const [i,n] of news.entries()){
  await click('item-'+i)
  assert.equal(await p.locator('h2').textContent(),n.title)
  assert.deepEqual(await p.locator('.fr-links a').evaluateAll(a=>a.map(x=>x.href)),n.links.map(x=>x[1]))
  await check()
  await click('replay')
  assert.ok((await p.locator('h2').textContent()).includes(projects[n.topic].title))
  await click('read')
 }
 await load('preview/研究院.html')
 const group=p.locator('[data-group]'),search=p.locator('.fr-search input')
 const visible=()=>p.locator('nav button[data-topic]').evaluateAll(items=>items.map(el=>el.dataset.topic))
 assert.deepEqual(await visible(),ten)
 await snap('research')
 await group.selectOption('千禧年难题')
 assert.deepEqual(await visible(),millennium)
 await group.selectOption('全部数学')
 assert.equal((await visible()).length,30)
 for(const [q,key] of [['ABC','abc'],['P=NP','pnp'],['挂谷','kakeya'],['费马','fermatLast'],['BSD','birchSwinnertonDyer']]){
  await search.fill(q);assert.ok((await visible()).includes(key))
  await p.locator('[data-topic="'+key+'"]').click()
  await check()
 }
 await search.fill('NONEXISTENT')
 assert.equal((await visible()).length,0)
 await click('clear')
 await group.selectOption('全部课题')
 let endings=0
 for(const [i,k] of Object.keys(projects).entries()){
  await click('item-'+i)
  if(projects[k].field==='数学'){
   const detail=p.locator('article details')
   await detail.locator('summary').click()
   assert.ok((await detail.textContent()).includes(projects[k].update?.note||projects[k].note))
   await check()
   await detail.locator('summary').click()
  }
  for(let j=0;j<projects[k].options.length;j++){
   endings++
   await click('choose-'+j)
   assert.equal(await p.locator('h2').textContent(),projects[k].options[j][2])
   await check()
   if(i===0&&j===1)await snap('breakthrough')
   await click('retry')
  }
 }
 assert.equal(endings,106)
 await group.selectOption('十大挑战')
 await p.locator('[data-topic="kakeya"]').click()
 await snap('research-kakeya')
 await p.setViewportSize({width:390,height:844})
 await group.selectOption('全部数学')
 await check()
 await p.locator('[data-index]').selectOption('11')
 await snap('research-mobile-menu')
 await p.locator('[data-index]').selectOption('1')
 await click('choose-0');await check();await snap('research-phone')
 await click('read');await p.locator('[data-index]').selectOption(String(news.findIndex(n=>n.topic==='robot')));await check();await snap('paper-phone')
 console.log('Checked articles, links, projects, 106 endings and mobile layout.')
 await p.setViewportSize({width:1200,height:760})
 await load('index.html')
 await p.locator('#boot').waitFor({state:'hidden',timeout:45000})
 await snap('press-entry')
 await p.keyboard.press('n')
 await p.locator('.frontier').waitFor()
 assert.equal(await p.locator('.fr-grid nav button').count(),news.filter(n=>n.date<='2026-12-01').length)
 assert.equal(await p.locator('.frontier h2').textContent(),news.find(n=>n.date<='2026-12-01').title)
 await snap('paper-in-game')
 await click('replay');await click('choose-1')
 await search.fill('P=NP');await p.locator('[data-topic="pnp"]').click()
 await click('choose-3');await p.locator('blockquote').waitFor()
 await p.keyboard.press('Escape')
 await p.locator('body[data-mode=walk]').waitFor({state:'attached'})
 await p.locator('[data-id=press]').click()
 await click('close')
 await p.keyboard.press('c')
 await p.locator('.os-press').click()
 await p.locator('.frontier').waitFor()
 await click('close')
 await p.locator('body[data-mode=seat]').waitFor({state:'attached'})
 assert.deepEqual(errors,[])
 console.log('Passed offline in-game date gating, HUD, keyboard, desktop and exit checks.')
 }catch(e){
 console.log(await p.locator('body').evaluate(node=>[node.dataset,node.innerText.slice(0,180)]))
 await p.screenshot({path:'/tmp/paper-error.png'});throw e
}finally{await b.close()}
