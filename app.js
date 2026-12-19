import {makeDesk} from './desk.js';
import {initial,week,pad,board,rank,ready,due,plans,range,step,publish,post} from './simulation.js';
import {makeAudio} from './audio.js';

const $=id=>document.getElementById(id);
const audio=makeAudio(),reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const narrow=matchMedia('(max-aspect-ratio:94/100),(max-width:680px),(max-height:520px)');
let s=initial(),desk,paused=true,target=15,timer=null,modal='',muted=false,playing=false,report=null,lastFocus=null;
const labels={lab:'调度算力',rank:'全球模型榜',phone:'动态与融资',calendar:'选择日期',release:'发布 CHAIR-2'};
function hover(key,e){
  const h=$('hover');h.hidden=!key;if(!key)return;
  h.textContent=labels[key];h.style.left=Math.min(e.clientX+13,window.innerWidth-h.offsetWidth-8)+'px';h.style.top=e.clientY-39+'px';
}
function el(tag,txt,cls=''){
  const n=document.createElement(tag);n.className=cls;n.textContent=txt;return n;
}
function tap(){audio.unlock();audio.play('tap')}
function button(label,fn,cls='go'){
  const b=el('button',label,cls);b.type='button';b.addEventListener('click',()=>{tap();fn()});$('content').append(b);return b;
}
function entry(name,caption,value,fn,bright=false){
  const b=fn?button('',fn,'option'):el('div','','entry');
  if(!fn)$('content').append(b);
  const title=el('span',name);if(caption)title.append(el('small',caption));
  b.append(title,el('b',value));if(bright)b.classList.add('bright');return b;
}
function p(str){$('content').append(el('p',str))}
function setMsg(a,b){$('channel').textContent=a;$('note').textContent=b}
function renderDates(){
  const start=narrow.matches?Math.min(9,Math.max(1,s.day-2)):1;
  $('dates').replaceChildren();
  for(let i=start;i<start+(narrow.matches?7:15);i++){
    const b=el('button','');b.type='button';
    b.append(el('span',week(i)),document.createTextNode(pad(i)));
    const cur=i===s.day,goal=i===due(s)&&s.progress<100,marked=s.news.some(o=>o.day===i&&o.day!==1);
    const desc='12 月 '+i+' 日'+(cur?'，今天':goal?'，预计训练完成':i===15?'，董事会验收':marked?'，查看动态':i<s.day?'，已过去':'，推进到此日');
    b.setAttribute('aria-label',desc);b.title=desc;
    if(cur){b.classList.add('current');b.setAttribute('aria-current','date')}
    if(goal)b.classList.add('due');
    if(marked||i===15)b.classList.add('mark');
    if(i<s.day)b.classList.add('past');
    if(!paused&&i===target)b.classList.add('target');
    b.onclick=()=>{tap();if(i<=s.day)open(i===s.day?'calendar':'phone');else forward(i)};
    $('dates').append(b);
  }
  $('advance').firstElementChild.textContent=playing?'开榜中':s.over?'查看结局':!paused?'暂停推进':s.day===15?'开发布会':'推进日程';
}
function sync(){
  desk?.refresh(s);renderDates();
  $('myrank').textContent='#'+rank(s);
  $('now').replaceChildren(el('b','12.'+pad(s.day)),document.createTextNode('周'+week(s.day)));
  const standings=board(s),lead=standings[0],mine=standings.find(x=>x.player);
  $('mini').replaceChildren(el('span','#1 '+lead.name+'  '+lead.score.toFixed(1)),document.createTextNode('·'),el('strong','#'+rank(s)+' '+mine.name+'  '+mine.score.toFixed(1)));
  if(lead.player)$('mini').replaceChildren(el('strong','#1 '+mine.name+'  '+mine.score.toFixed(1)),document.createTextNode('·'),el('span','#2 '+standings[1].name+'  '+standings[1].score.toFixed(1)));
  if(!desk){
    $('flat').replaceChildren(el('h2','CHAIR-2　'+s.progress+'%'),el('p',plans[s.plan].name+'　·　剩余 '+s.cash+' 万'));
    for(const [i,m] of standings.entries())$('flat').append(el('p',(i+1)+'　'+m.name+'　'+m.score.toFixed(1),m.player?'mine':''));
  }
  if(report)setMsg('本轮结束',report.title);
  else if(s.event)setMsg(s.event.startsWith('现金')?'资金预警':s.day===11?'GPT-6.3':s.day===14?'DeepSeek':'日程暂停',s.event);
  else if(s.news[0].day===s.day)setMsg(s.news[0].title,s.news[0].news);
  else if(s.day===15)setMsg('董事会','今天验收。请按下红键发布。');
  else if(s.progress>=100)setMsg('实验室','训练完成。可以发布，或用冲刺训练追加调优。');
  else setMsg(paused?'日程暂停':'训练中','距验收还有 '+(15-s.day)+' 天，现金还能撑 '+Math.floor(s.cash/plans[s.plan].cost)+' 天。');
}
function pause(){
  clearTimeout(timer);paused=true;renderDates()
}
function forward(day=15){
  if(playing)return;
  if(s.over){open('end');return}
  if(s.day===15){open('release');return}
  close();clearTimeout(timer);target=day;paused=false;renderDates();
  function next(){
    if(paused)return;
    const prev=s.news.length,prevRank=rank(s);step(s);
    audio.play('tick');
    if(rank(s)>prevRank)audio.play('drop');else if(s.news.length>prev)audio.play('news');
    if(s.event||s.day>=target||s.over){
      paused=true;
      if(s.over){report={title:'模型还在，余额没了。',body:'现金耗尽，董事会把剩下的显卡和你的椅子一起挂上了二手平台。'};audio.play('flop');sync();open('end');return}
      if(prevRank===rank(s))audio.play('pause');
    }
    sync();
    if(!paused)timer=setTimeout(next,s.news.length>prev?725:235);
  }
  timer=setTimeout(next,185);
}
function close(){
  document.querySelectorAll('header,footer,#mini').forEach(n=>n.inert=false);
  $('shade').hidden=true;$('content').replaceChildren();modal='';desk?.focus();desk?.lock(false);
  if(lastFocus?.isConnected)lastFocus.focus({preventScroll:true});lastFocus=null;
}
function ask(type,title){
  $('section').textContent='12 月 '+pad(s.day)+' 日   /   '+type;$('heading').textContent=title;
}
function open(which){
  if(playing)return;
  if(!paused){pause();sync()}
  if(which==='release'&&s.over)which='end';
  if(!modal)lastFocus=document.activeElement;
  modal=which;desk?.lock(true);desk?.focus(labels[which]?which:which==='end'&&report?.bad?'fall':'');
  document.querySelectorAll('header,footer,#mini').forEach(n=>n.inert=true);
  $('shade').hidden=false;$('content').replaceChildren();$('panel').scrollTop=0;
  $('close').focus({preventScroll:true});
  switch(which){
    case 'rank':{
      ask('实时模拟榜','全球模型榜');
      const list=board(s);
      list.forEach((v,i)=>entry('0'+(i+1)+'　'+v.name,v.player?'折叠智能 · 你的模型':null,v.score.toFixed(1),null,v.player));
      p('随局内日期更新。竞品分数参考同版公开测评，名次和上榜日为剧情设定。');
      button('返回工作台',close);break;
    }
    case 'lab':{
      ask('研发中心','分配 1,024 张显卡');
      p('CHAIR-2 进度 '+s.progress+'% · 现金 '+s.cash+' 万 · 用户满意度 '+s.users+'%。剩余显卡全部用于在线服务。');
      if(s.progress===100)p('训练完成后，每冲刺一天可调优 1 分，最多 2 分。已调优 '+s.tuning+' 分。');
      plans.forEach((v,i)=>{
        const forecast=s.day+Math.ceil((100-s.progress)/v.pace);
        const timing=s.progress<100?(forecast>15?'验收后完成':'12 月 '+forecast+' 日完成'):i===2&&s.tuning<2?'每日调优 1 分':'训练完成';
        entry((s.plan===i?'✓ ':'')+v.name+' · '+v.gpu+' 张',timing+'，满意度 '+(v.good>0?'+':'')+v.good+'/天',v.cost+' 万/天',s.over||s.day===15?null:()=>{s.plan=i;audio.play('train');sync();close();setMsg('算力已调整',v.name+' · '+timing+' · 每天支出 '+v.cost+' 万')},i===s.plan)
      });
      p('12 月 15 日必须交付，进度满 80% 即可提前发布。');button('返回工作台',close,'secondary');break;
    }
    case 'phone':{
      ask('社交动态','发布预告');
      if(s.pledge)p('已置顶「这次至少 '+s.pledge+' 分。」投资已到账，截图也已经传开。');
      else if(!s.over){
        p('只能发一次。承诺越高，融资越多。失约会扣 20 信用。');
        [65,68].forEach((n,i)=>entry(i?'不到 68 分，我当场退场。':'这次至少 65 分。','置顶并接受融资','+'+(i?240:80)+' 万',()=>{post(s,n);audio.play('news');sync();open('phone')}));
      }
      for(const row of s.news)entry(row.title,row.news,'12.'+pad(row.day));
      button('返回工作台',close,'secondary');break;
    }
    case 'calendar':{
      ask('日程安排','12 月 '+s.day+' 日，星期'+week(s.day));
      p('每天结算一次训练和支出。遇到掉榜、训练完成、价格压力和资金预警会自动暂停。');
      if(!s.over&&s.day<15){
        if(s.progress<100&&due(s)<=15)entry('训练完成日','按当前算力预估','12.'+pad(due(s)),()=>forward(due(s)));
        entry('董事会验收日','本轮最晚发布日','12.15',()=>forward(15));
        button('推进一天',()=>forward(s.day+1),'secondary');button('快进到下个节点',()=>forward());
      }else button(s.over?'查看结局':'立即发布',()=>open('release'));
      break;
    }
    case 'release':{
      const can=ready(s);
      ask('模型发布会',can?'发布 CHAIR-2？':'训练进度还差 '+(80-s.progress)+'%');
      p(can?'跑分和舆论将同时结算。发布后，本轮经营结束。':'进度满 80% 才能开榜。你也可以先发预告，换取一笔融资。');
      entry('内部估分','当前世界第一 64.8 分',range(s));
      entry('公开承诺',s.pledge?'投资人已经截图':'无预告时按榜首分数评判',s.pledge?s.pledge+' 分':'未发帖');
      if(can)button('按下红键，开榜',launch);
      if(!s.pledge)button('先发预告',()=>open('phone'),'secondary');
      if(s.day<15)button(can?'继续经营':'推进日程',can?close:()=>forward(),'secondary');break;
    }
    case 'end':{
      ask('董事会结算',report.title);p(report.body);
      if(s.published)entry('CHAIR-2 · 第 '+rank(s)+' 名',s.pledge?'你承诺了 '+s.pledge+' 分':'未发预告',s.published.toFixed(1)+' 分');
      entry('剩余现金','信用 '+s.trust+'　·　用户满意度 '+s.users+'%',s.cash+' 万');
      button('重回 12 月 1 日',restart);button('看看最终榜单',()=>open('rank'),'secondary');break;
    }
    case 'help':{
      ask('玩法与设置','折叠智能的 14 天');
      p('在 12 月 15 日或之前发布新模型，保住现金与信用，争取登顶。点击桌上物品或下方快捷键，竖屏可以左右滑动看整张桌子。');
      entry('左屏和主屏','查排名、分配显卡、改变完工日期。','01');
      entry('手机和红键','发帖融资、按下发布键开榜。','02');
      entry('台历或空格键','快进到下个节点，也可以随时暂停。','03');
      p('12 月 14 日前的发布新闻按官方公告日期编排。公司经营、测评榜和舆论为模拟。');
      button('回到工作台',close);button('重新开始本轮',restart,'secondary');break;
    }
  }
}
function restart(){desk?.center();s=initial();report=null;paused=true;close();sync()}
const wait=ms=>new Promise(resolve=>setTimeout(resolve,reduced?Math.min(45,ms):ms));
async function launch(){
  const outcome=publish(s);if(!outcome)return;
  close();playing=true;document.querySelectorAll('header,footer,#mini').forEach(n=>n.inert=true);desk?.lock(true);desk?.focus('lab');audio.play('launch');
  const box=$('show');box.hidden=false;box.classList.remove('boom');$('number').textContent='00';$('hype').textContent='';$('goal').textContent='榜首 64.8 分　·　'+(s.pledge?'公开承诺 '+s.pledge+' 分':'未发预告');
  const record=outcome.rank===1,tie=outcome.score===64.8;
  for(const n of [4,10,19,25,32,38,44,49,54,58,60,61,62,63,64,65,66,67,68]){
    if(n>=s.published)break;
    await wait(n<60?86:n<64?193:n===64?398:590);
    $('number').textContent=String(n).padStart(2,'0');audio.play('count',n);
    if(n>=64){$('hype').textContent=n===64?'震惊':n===65?'瘫坐':'还在涨…';if(!reduced)$('hype').animate([{scale:1.55},{scale:1}],{duration:285})}
  }
  await wait(920);$('number').textContent=s.published.toFixed(1);audio.play('count',s.published);
  if(record){audio.play('boom');box.classList.add('boom')}
  else audio.play(tie?'rank':'flop');
  $('hype').textContent=record?'仿佛 1 万颗原子弹爆炸':tie?'追平了！':'还差 '+(64.8-s.published).toFixed(1)+' 分。';
  $('goal').textContent='全球模拟榜 · 第 '+outcome.rank+' 名';await wait(1610);
  box.hidden=true;playing=false;
  const bad=outcome.loss;
  report={bad,title:record?(bad?'全球第一，低于预期。':'你还坐着，同行已经躺了。'):'这次，瘫坐的是你。',
    body:bad?(s.pledge?'热评　「您先别走，椅子是公司资产。」你比承诺少了 '+Math.abs(outcome.delta).toFixed(1)+' 分，信用下降 20。':'热评　「这模型挺好的。等它练完了再发一次吧。」'):'热评　「昨晚谁说这家公司只会做椅子的？」信用上升 12。'};
  if(tie){report.title=bad?'追平榜首，没兑现承诺。':'追平榜首，差一点登顶。';if(!bad)report.body='同分按上榜先后排列，董事会决定再给你一次机会。'}
  sync();audio.play(bad?'flop':'rank');open('end');
}
function soundIcon(){
  $('sound').setAttribute('aria-label',muted?'开启声音':'静音');
  const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg'),path=document.createElementNS(ns,'path');
  svg.setAttribute('viewBox','0 0 24 24');path.setAttribute('d','M3 9h4l5-4v14l-5-4H3Z '+(muted?'M16 9l6 6M16 15l6-6':'M16 8q4 4 0 8M19 5q7 7 0 14'));svg.append(path);$('sound').replaceChildren(svg)
}
$('sound').onclick=()=>{muted=!muted;audio.mute(muted);tap();soundIcon()};
$('close').onclick=close;
$('shade').onclick=e=>{if(e.target===$('shade'))close()};
$('advance').onclick=()=>{tap();if(paused)forward();else {pause();sync()}};
for(const b of document.querySelectorAll('[data-go]'))b.onclick=()=>{tap();open(b.dataset.go)};
window.addEventListener('keydown',e=>{
  if(playing)return;
  if(e.key==='Escape'){if(modal)close();else if(!paused)pause()}
  if(e.code==='Space'&&!modal&&!e.repeat&&(!e.target.closest('button')||e.target===$('advance'))){e.preventDefault();$('advance').click()}
  if(modal&&e.key==='Tab'){
    const keys=Array.from($('panel').querySelectorAll('button:not(:disabled)'));
    if(e.shiftKey&&document.activeElement===keys[0]){e.preventDefault();keys.at(-1).focus()}
    else if(!e.shiftKey&&document.activeElement===keys.at(-1)){e.preventDefault();keys[0].focus()}
  }
});
narrow.addEventListener('change',renderDates);
document.addEventListener('visibilitychange',()=>{if(document.hidden&&!paused)pause()});
try{
  desk=makeDesk($('desk'),k=>{tap();open(k)},hover);
}catch(err){
  console.warn('3D unavailable',err);
  document.body.classList.add('fallback');$('desk').hidden=true;
  const basic=el('div','','flat');basic.id='flat';document.querySelector('main').append(basic);
}
soundIcon();sync();$('loading').hidden=true;
