// Dates match the paper / announcement dates cited in origin.md.
// The company, decisions and resulting advantages are fictional.
const entries = [
  ['2017.06.12','Attention Is All You Need',
   '机器翻译还在逐词计算。今天，八位研究者上传了一篇论文。借助注意力机制，模型训练可以大规模并行。',
   '在旧金山的一间出租屋里，你合上电脑，给老板发了封辞职信。',
   ['复现论文里的架构','买下实验室的旧显卡','接一单翻译外包']],
  ['2020.05.28','一千七百五十亿个参数',
   'GPT-3 论文公布。给出几个例子，同一个语言模型就能做翻译、答题，甚至临时学会一项新任务。',
   '你把参数规模写在白板上。合伙人盯了半天，默默擦掉了预算后面那个问号。',
   ['研究少样本学习','预订一整排机架','先卖企业搜索服务']],
  ['2022.11.30','突然，人人都会用了。',
   'ChatGPT 开放研究预览。一个输入框，让普通人也能直接跟模型对话。',
   '凌晨两点，投资人打来第七个电话。你还没来得及说话，他已经决定明天来公司。',
   ['组建对话训练团队','给体验版扩容','准备明早的融资演示']],
  ['2023.03.14','会做题，还会看图。',
   'OpenAI 公布 GPT-4，展示了从图像和文字中理解问题的能力。图像输入暂未向所有用户开放。',
   '你的工程师给原型发了一张显卡发票。它把总价认成了电话号码。',
   ['招聘视觉研究员','为图像训练添卡','签下票据识别客户']],
  ['2024.05.13','它听见了你的叹气声。',
   'GPT-4o 亮相。演示中的模型能听懂语气，几乎立刻开口回应。实时语音能力还在逐步推出。',
   '你的语音助手也会安慰人。通常要等到当事人已经想开以后。',
   ['压缩语音模型','部署低延迟推理集群','出售语音服务授权']],
  ['2025.01.20','DeepSeek-R1 上线',
   'DeepSeek 发布推理模型 R1，开发者可以通过 API 调用。团队在办公室的大屏上围观它解题。',
   '群里第一个发出「震惊」的是算法主管。第一个瘫坐的是刚签完采购合同的你。',
   ['复盘推理训练方法','扩建推理节点','重谈采购折扣']],
  ['2026.09.10','又快了一步。',
   'DeepSeek V4.1 Flash 发布，原生支持多模态。客户开始拿着新的响应时间来跟你谈续约。',
   '你手里只剩最后一笔机动预算。三个月后，新模型就要交卷了。',
   ['重写训练架构','买入最后一批显卡','留出一笔过冬的钱']]
]
const routes=[
 ['research','研发','自研架构','模型架构升至 2 级','你们攒下的实验记录，终于变成了一套可用的新架构。'],
 ['compute','算力','算力储备','额外获得 256 张 GPU','几年前预订的最后一批显卡，赶在发布前全部到货。'],
 ['cash','资金','现金储备','额外获得 13.5 亿美元','你签下的那些小合同，让公司有了多试几次的底气。']
]
const glyph = path=>`<svg aria-hidden="true" viewBox="0 0 24 24"><path d="${path}"/></svg>`
const arrow=glyph('M4 12h16m-6-6 6 6-6 6')
const left=glyph('M20 12H4m6-6-6 6 6 6')
const fast=glyph('M4 6l7 6-7 6M12 6l7 6-7 6')
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const pad=n=>String(n).padStart(2,'0')

// An abstract attention matrix, drawn entirely from paths inside the archive.
function trace(){
 const wires=Array.from({length:58},(_,i)=>{
   const a=10+i*15, b=377+i*2.1, c=50+i*13
   return `<path d="M-50 ${a}H6C141 ${a} 100 ${b} 200 ${b}S284 ${c} 447 ${c}" opacity="${.18+Math.sin(i*3.1)**2*.55}"/>`
 }).join('')
 const dots=Array.from({length:42},(_,i)=>{
   const x=6+(i*179)%263,y=33+(i*137)%751
   return `<circle cx="${x}" cy="${y}" r="${i%4===0?1.45:.8}" opacity="${i%3===0?.84:.31}"/>`
 }).join('')
 return `<svg class="org-trace" aria-hidden="true" viewBox="0 0 445 845" preserveAspectRatio="none"><g stroke="currentColor" stroke-width=".6" fill="none">${wires}</g><g fill="currentColor">${dots}</g></svg>`
}

export function mountOrigin(root,{onStart,onCancel,sound}){
 const host=document.createElement('div')
 host.className='org-root'
 host.setAttribute('role','dialog')
 host.setAttribute('aria-label','创始人档案')
 host.setAttribute('aria-modal','true')
 host.tabIndex=-1
 root.append(host)
 let company='折叠智能',step=0,choices=[],shortcut=false,prior=0,boost=0,done=false
 const count=i=>choices.filter(x=>x===i).length
 function leader(){
  const top=Math.max(...routes.map((_,i)=>count(i)))
  return choices.slice().reverse().find(i=>count(i)===top)??0
 }
 const action=(id,text,css='')=>`<button type="button" data-org="${id}" class="org-${css}">${text}</button>`
 function naming(){
   return `<label class="org-name"><span>公司名称</span><input name="company" autocomplete="off" maxlength="16" spellcheck="false" value="${esc(company)}" placeholder="为公司命名" aria-label="公司名称" /><span class="org-len">${company.length}/16</span></label>`
 }
 function option(i,label,sub,selected=false){
  return action(String(i),`<span class="org-key">${i+1}</span><strong>${label}</strong><span class="org-hint">${sub}</span>${arrow}`,'option'+(selected?' org-selected':''))
 }
 function finalPage(){
   const result=routes[boost]
   const header=`<div class="org-date">2026.12.01</div><h1>${shortcut?'带什么进入十二月？':esc(company)}</h1>`
   if(shortcut)return header+naming()+`<div class="org-options">${routes.map((r,i)=>option(i,r[2],r[3],i===boost)).join('')}</div>`
   return header+`<p class="org-story">${result[4]}</p><p class="org-copy">今天，董事会递来一张便签。<br>「12 月 15 日前发布 CHAIR-2，别把公司烧没了。」</p>
    <div class="org-gain"><span>${result[2]}</span><strong>${result[3]}</strong></div>`
 }
 function render(){
  const end=step===entries.length,entry=entries[step]
  const dots=entries.map((_,i)=>`<i class="${i<step?'org-lit':i===step?'org-live':''}"></i>`).join('')
  host.innerHTML=`${trace()}<div class="org-grid"></div>
   <div class="org-head">${action('cancel',left+' 返回','quiet')}<span>创始人档案</span>${end?'<span>2026</span>':action('skip','快进 '+fast,'quiet')}</div>
   <div class="org-stage"><div class="org-page" aria-live="polite">
   <div class="org-tag">SAN FRANCISCO<span></span>CA</div>
   ${end?finalPage():`<div class="org-date">${entry[0]}</div><h1>${entry[1]}</h1>
    <p class="org-copy">${entry[2]}</p><p class="org-story">${entry[3]}</p>
    ${step===0?naming():''}
    <div class="org-options">${entry[4].map((label,i)=>option(i,label,routes[i][1]+' +1')).join('')}</div>`}
   <div class="org-actions">
    ${step>0?action('prev',left+' 上一步','quiet'):'<span></span>'}
    ${end?action('start','进入工作室 '+arrow,'start'):`<span class="org-score">${routes.map((r,i)=>r[1]+' <b>'+count(i)+'</b>').join('　')}</span>`}
   </div></div></div>
   <div class="org-foot"><span>${end?'就绪':pad(step+1)+' / '+pad(entries.length)}</span><div class="org-strip">${dots}</div>
   <span class="org-keytips">${end?'回车进入':'数字键选择　空格快进'}</span></div>`
  host.scrollTop=0
  host.focus({preventScroll:true})
  const input=host.querySelector('input')
  if(input){
   input.addEventListener('focus',()=>input.select(),{once:true})
   input.addEventListener('input',()=>{
     company=input.value
     host.querySelector('.org-len').textContent=company.length+'/16'
     input.removeAttribute('aria-invalid')
   })
  }
 }
 function validate(){
  company=company.trim()
  if(company)return true
  const input=host.querySelector('input')
  if(input){
    input.setAttribute('aria-invalid','true')
    input.focus()
  }
  return false
 }
 function advance(id){
  if(done)return
  if(id==='cancel'){done=true;onCancel();return}
  if(id==='prev'&&step>0){
    if(shortcut){step=prior;shortcut=false}
    else{step--;choices.pop()}
    sound?.('tap');render();return
  }
  if(id==='skip'&&step<entries.length){
   prior=step;step=entries.length;shortcut=true;boost=leader()
   sound?.('tick');render();return
  }
  if(!validate())return
  if(id==='start'&&step===entries.length){
   done=true;sound?.('train');onStart(company,routes[boost][0]);return
  }
  if(!['0','1','2'].includes(id))return
  if(shortcut){
    boost=Number(id)
    host.querySelectorAll('.org-option').forEach((el,i)=>el.classList.toggle('org-selected',i===boost))
    sound?.('tap');return
  }
  if(step===entries.length)return
  choices.push(Number(id))
  step++
  if(step===entries.length)boost=leader()
  sound?.(step===entries.length?'news':'tick');render()
 }
 function keys(e){
  if(!host.isConnected||done||e.ctrlKey||e.metaKey||e.altKey)return
  e.stopPropagation()
  if(e.isComposing||e.repeat)return
  if(e.key==='Escape'){advance('cancel');return}
  if(e.target.tagName==='INPUT'&&e.key!=='Enter')return
  if(e.target.tagName==='BUTTON'&&(e.key==='Enter'||e.key===' '))return
  if(['1','2','3'].includes(e.key)){e.preventDefault();advance(String(Number(e.key)-1))}
  else if(e.key===' '||e.key==='Enter'){
   e.preventDefault()
   if(e.target.tagName==='INPUT'&&step===0){if(validate())host.querySelector('.org-option')?.focus();return}
   advance(step===entries.length?'start':'skip')
  }else if(e.key==='ArrowLeft'){e.preventDefault();advance('prev')}
 }
 host.addEventListener('click',e=>{
   const b=e.target.closest('[data-org]')
   if(b)advance(b.dataset.org)
 })
 host.addEventListener('keydown',keys)
 render()
 return ()=>{done=true;host.remove()}
}

