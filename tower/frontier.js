import {news,projects} from './frontier-data.js'
import {etching} from './etchings.js'
export const edition='2026-12-15'
const byDate=day=>news.filter(n=>n.date<=day)
export const headline=day=>byDate(day)[0]?.short||'前沿日报'
const stamp=date=>date.replaceAll('-','.')
const ids=Object.keys(projects)
const go='<span aria-hidden="true">→</span>'
const option=(k,name,style='',attrs='')=>`<button type="button" data-press="${k}" class="${style}" ${attrs}>${name}</button>`
const artCache=new Map()
function titleLines(title){
 return title.split(/(?<=，)/).map(part=>`<span class="fr-phrase">${part}</span>`).join('')
}
function art(id){
 if(!artCache.has(id))artCache.set(id,etching(id))
 return `<div class="fr-print" aria-hidden="true">${artCache.get(id)}</div>`
}
import {millennium,ten,clayIndex,aliases} from './challenges.js'
const math=ids.filter(k=>projects[k].field==='数学')
const topics=Object.fromEntries([...new Set(math.map(k=>projects[k].branch))].map(field=>[field,math.filter(k=>projects[k].branch===field)]))
const groups={'十大挑战':ten,'千禧年难题':millennium,'全部数学':math,...topics,'物理与具身智能':ids.filter(k=>!math.includes(k)),'全部课题':ids}
const norm=s=>s.normalize('NFKC').toLowerCase().replace(/[\s?？=\-–./]/g,'')
const searchText=Object.fromEntries(ids.map(k=>{
 const p=projects[k]
 return [k,norm([p.title,p.code,p.branch,p.field,p.focus,p.question,aliases[k],millennium.includes(k)?'千禧年难题 克雷':''].join(' '))]
}))
const digits=n=>String(n).padStart(2,'0')
const sources=([title,url])=>`<a href="${url}" rel="noopener noreferrer" target="_blank">${title} ↗</a>`
const groupFor=k=>ten.includes(k)?'十大挑战':projects[k].branch||'物理与具身智能'

export function mountFrontier(root,{day=edition,close,sound,startLab=false}={}){
 const stories=byDate(day),past=new Map()
 const initial=startLab&&Object.hasOwn(projects,location.hash.slice(1))?location.hash.slice(1):ten[0]
 let item=0,topic=initial,lab=startLab||!stories.length,choice=-1,group=groupFor(topic),query=''
 const issue=stamp(day)
 const results=()=>query?ids.filter(k=>searchText[k].includes(norm(query))):groups[group]
 function list(){
  const current=lab?results().indexOf(topic):item
  const list=lab?results().map(k=>[projects[k].code,projects[k].branch||projects[k].field,projects[k].title,k]):
    stories.map(n=>[stamp(n.date).slice(5),n.field,n.short])
  const mobile=`<select aria-label="${lab?'选择课题':'新闻目录'}" data-index>${list.map(([num,category,title],i)=>`<option ${current===i?'selected':''} value="${i}">${lab?'':num+'　'}${title}</option>`).join('')}</select>`
  const body=list.map(([num,category,title,key],i)=>{
   const selected=`aria-current="${current===i}"`
   if(!lab)return option('item-'+i,`<small>${num}　${category}</small><b>${title}</b>`,'',selected)
   const header=group==='十大挑战'&&!query&&(i===0||i===7)?`<div class="fr-sublist">${i===0?'千禧年难题　/　07':'特别挑战　/　03'}</div>`:''
   const done=past.get(key)?.size
   return header+option('item-'+i,`<small>${group==='十大挑战'&&!query?digits(i+1):num}</small><b>${title}</b>${done?`<i aria-label="已体验 ${done} 项">${done}/${projects[key].options.length}</i>`:''}`,'',`${selected} data-topic="${key}"`)
  }).join('')
  const count=lab?results().filter(id=>past.has(id)).length:0
  if(!lab)return `<aside><div class="fr-list-label"><b>新闻目录</b><span>${digits(list.length)}</span></div>
   <nav>${body}</nav><label>新闻目录${mobile}</label>
   <div class="fr-aside-foot">报道采用公开资料，舆情为游戏推演</div></aside>`
  return `<aside class="fr-catalog">
    <div class="fr-filters"><select data-group aria-label="研究方向">${Object.entries(groups).map(([name,keys])=>`<option ${group===name?'selected':''} value="${name}">${name} · ${keys.length}</option>`).join('')}</select>
    <label class="fr-search"><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="10" cy="10" r="7"/><path d="M15 15l6 6"/></svg><input aria-label="搜索全部课题" type="search" placeholder="搜索全部 ${ids.length} 项" autocomplete="off" maxlength="55"></label></div>
    <label class="fr-mobile">${query?'搜索结果':'当前课题'}${list.length?mobile:'没有找到课题'}</label>
    ${query?`<div class="fr-sublist fr-found">全库搜索　/　${digits(list.length)}</div>`:''}
    <nav>${body}</nav><div class="fr-aside-foot"><b>已体验 ${count} / ${list.length}</b><span>本次推演</span></div>
    </aside>`
 }
 function report(){
  const n=stories[item]
  return `<div class="fr-meta"><b>${n.field}　/　${n.kind}</b><span>${n.org}　·　${stamp(n.date)}</span></div>
   <h2>${titleLines(n.title)}</h2>${art(projects[n.topic].art||n.topic)}
   <p>${n.report}</p><div class="fr-links">原文　${n.links.map(sources).join('')}</div>
   <section class="fr-outlook"><h3>舆情推演</h3><p>${n.impact}</p></section>
   ${option('replay',n.prompt+go,'fr-next')}`
 }
 function experiment(){
  if(!results().length)return `<div class="fr-empty"><h2>没找到这个课题</h2><p>可以试试「挂谷」「P=NP」或「数论」。</p>${option('clear','清除搜索','fr-next')}</div>`
  const p=projects[topic],result=p.options[choice]
  const rank=millennium.includes(topic)?'千禧年难题':ten.includes(topic)?'特别挑战':''
  const tag=[p.branch||p.field,rank].filter(Boolean).join('　/　')
  const title=`<div class="fr-meta"><b>${tag}</b><span>${p.stamp}</span></div>`
  if(result)return `${title}<div class="fr-decision">本局推演　·　${p.title}</div><h2>${titleLines(result[2])}</h2>${art(p.art||topic)}
   <div class="fr-fallout">模拟后续　 /　${result[3]}</div>
   <p>你选择了「${result[0]}」。${result[4]}</p>
   <blockquote><small>𝕏　虚构热评</small>${result[5]}</blockquote>
   <div class="fr-actions">${option('retry','↺　换个决定','fr-next')}${results().length>1?option('more','下一项研究 '+go,'fr-other'):option('clear','返回课题列表 '+go,'fr-other')}</div>`
  const note=day>=p.update?.date?p.update:p
  const facts=p.question?`<div class="fr-info"><div>${p.question}</div>
   <details><summary>题目背景与出处</summary><p>${note.note}</p><div class="fr-links">${sources(note.source)}${millennium.includes(topic)?sources(['克雷研究所 · 七题名录',clayIndex]):''}</div></details></div>`:''
  return `${title}<h2>${p.title}<em>${p.focus}</em></h2>
   <div class="fr-briefing">${facts}${art(p.art||topic)}</div><p>${p.brief}</p>
   <section class="fr-choices">${p.options.map(([name,cost],i)=>option('choose-'+i,`<i>${past.get(topic)?.has(i)?'✓':digits(i+1)}</i><div><b>${name}</b>${i===3?'<em>高投入</em>':''}<small>${cost}</small></div>${go}`)).join('')}</section>`
 }
 function render(refocus=false){
  const oldScroll=root.querySelector('.fr-grid nav')?.scrollTop||0
  const cursor=root.querySelector('.fr-search input')?.selectionStart
  root.innerHTML=`<div class="frontier"><div class="fr-sheet">
   <header><div class="fr-mast"><strong>前沿日报</strong><div><b>The Frontier</b><small>SAN FRANCISCO</small></div></div>
    <div class="fr-tabs">${option('read','新闻','',`aria-pressed="${!lab}" ${stories.length?'':'disabled'}`)}${option('lab','研究院','',`aria-pressed="${lab}"`)}</div>
    <time>${issue}<small>${close?'总部内参':'独立样刊'}</small></time>
    ${close?option('close','×','fr-x','aria-label="关闭前沿日报"'):''}</header>
   <div class="fr-grid${lab?' fr-lab':''}">${list()}<article aria-live="polite" tabindex="0">${lab?experiment():report()}</article></div>
  </div></div>`
  const field=root.querySelector('.fr-search input')
  if(field){
   field.value=query
   if(refocus){
    field.focus({preventScroll:true})
    field.setSelectionRange(cursor,cursor)
   }
  }
  const nav=root.querySelector('.fr-grid nav')
  nav.scrollTop=oldScroll
  const active=nav.querySelector('[aria-current=true]')
  if(active){
   if(active.offsetTop<oldScroll)nav.scrollTop=active.offsetTop
   if(active.offsetTop+active.offsetHeight>nav.scrollTop+nav.clientHeight)nav.scrollTop=active.offsetTop+active.offsetHeight-nav.clientHeight
  }
 }
 function respond(key){
  if(!key)return
  sound?.('tick')
  if(key==='close')return close?.()
  if(key==='read')lab=false
  else if(key==='replay'){
   topic=stories[item].topic;lab=true;query='';group=groupFor(topic)
  }else if(key==='lab')lab=true
  else if(key==='clear'){query='';if(!groups[group].includes(topic))group=groupFor(topic)}
  else if(key==='more'){
   const targets=results()
   topic=targets[(targets.indexOf(topic)+1)%targets.length]
  }else if(key.startsWith('item-')){
   const i=Number(key.slice(5))
   if(lab)topic=results()[i]
   else item=i
  }
  choice=key.startsWith('choose-')?Number(key.slice(7)):-1
  if(choice>=0){
   if(!past.has(topic))past.set(topic,new Set())
   past.get(topic).add(choice)
  }
  render()
 }
 const click=e=>respond(e.target.closest('[data-press]')?.dataset.press)
 function change(e){
  if(e.target.matches('[data-index]'))respond('item-'+e.target.value)
  if(e.target.matches('[data-group]')){
   query='';group=e.target.value;topic=groups[group][0];choice=-1;render()
  }
 }
 function input(e){
  if(!e.target.matches('input')||e.isComposing||query===e.target.value)return
  query=e.target.value;topic=results()[0]||groups[group][0];choice=-1;render(true)
 }
 function keydown(e){
  if(e.target.matches('input')&&e.key==='Escape'&&(query||e.isComposing)){
   e.stopPropagation()
   if(!e.isComposing){e.preventDefault();respond('clear')}
  }
 }
 const controller=new AbortController()
 for(const [type,handler] of Object.entries({click,change,input,compositionend:input,keydown}))root.addEventListener(type,handler,{signal:controller.signal})
 render()
 return ()=>controller.abort()
}
