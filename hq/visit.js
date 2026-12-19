import {world} from './world.js'
import {mountDesktop} from './desktop.js'
import {mountPhone} from './phone.js'
import {initial,info} from './model.js'
import {icon,floors} from './interface.js'
import {makeAudio} from '../audio.js'

// Static device fixtures only. The room viewer has no clock, save slot or simulation events.
const state=initial()
const q=info(state)
const audio=makeAudio()
const $=id=>document.getElementById(id)
const canvas=$('world'),pane=$('surface'),nav=$('hud'),fade=$('fade'),bubble=$('hover'),notice=$('notice')
const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms))
let world3d,level='36F',cabin=false,travel=false,app='',cleanup,timer,hidden=false
const labels={...floors,desktop:'打开电脑',rank:'查看模型榜',phone:'查看 X',calendar:'查看日历',lamp:'开关台灯',
 deal:'查看文件',release:'靠近舞台',computePanel:'查看机柜',
 'dock-lab':'训练中心','dock-finance':'财务与融资','dock-price':'API 定价','dock-rank':'模型榜','dock-release':'官网与发布','dock-news':'邮件与新闻','dock-calendar':'日历','dock-x':'打开 X'}
const preview='场景预览中，经营数据保持不变'
function hint(text,ms=2400){
 clearTimeout(timer);notice.textContent=text
 timer=setTimeout(()=>notice.textContent='',ms)
}
function tooltip(key,x,y){
 bubble.textContent=app||travel||hidden?'':labels[key]||''
 bubble.style.left=Math.min(x+14,innerWidth-117)+'px'
 bubble.style.top=Math.min(y+14,innerHeight-54)+'px'
}
const toggleIcon='<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round"><path d="M4 5l16 14M9 4.7Q16 3 22 12l-3.6 4M6.2 6.3Q3 8.3 2 12q7 10.5 15 5.2"/><path d="M9.3 10a3.4 3.4 0 0 0 4.5 4.9"/></svg>'
function navigation(){
 bubble.textContent=''
 const hide=!!app||travel||hidden
 nav.hidden=hide
 if(hide)return
 nav.innerHTML=`<header>
 <button class="place" data-route="${cabin?'back':'lift'}" title="${cabin?'离开电梯':'乘坐电梯'} · E">${icon('lift')}<strong>${level}</strong><span>${cabin?'返回楼层':floors[level]}</span>${cabin?'':'<small>电梯</small>'}</button>
 <div class="right">
 <button class="circle" data-route="reset" aria-label="复位" title="复位 · 0">${icon('expand')}</button>
 <button class="circle" data-route="hide" aria-label="隐藏界面" title="隐藏界面 · H">${toggleIcon}</button></div></header>
 ${cabin?`<nav class="foot floor-nav">${Object.entries(floors).map(([id,label])=>`<button data-route="${id}" class="${id===level?'here':''}"><b>${id}</b>${label}</button>`).join('')}</nav>`:''}`
}
function close(){
 cleanup?.();cleanup=null;app='';pane.hidden=true;pane.replaceChildren()
 world3d.frozen=false;navigation()
}
const api={s:state,info:()=>q,open:select,close,save(){},act:()=>({ok:false,message:preview}),sound:id=>audio.play(id)}
function device(key,mode){
 if(app)close()
 app=key;world3d.frozen=true;navigation()
 pane.hidden=false;pane.className=key
 cleanup=key==='phone'?mountPhone(pane,api,mode):mountDesktop(pane,api,mode)
}
function focus(value){
 world3d.inspect(value)
}
async function move(target){
 if(travel)return
 if(app)close()
 travel=true;navigation()
 if(cabin){
   if(target!==level){
     world3d.room.setFloor(target)
     await delay(205)
   }
   audio.play('news');world3d.room.setDoor(true)
   await delay(700)
 }
 fade.classList.add('black')
 await delay(205)
 if(target==='lift')cabin=true
 else{level=target;cabin=false}
 world3d.show(target,state,level)
 if(cabin)audio.play('pause')
 await delay(64)
 fade.classList.remove('black')
 travel=false;navigation()
}
function select(key,mode){
 if(travel||!key)return
 hint('')
 if(hidden){hidden=false;navigation();return}
 audio.play('tap')
 if(key==='back')return move(level)
 if(key==='lift'||Object.hasOwn(floors,key))return move(key)
 if(key==='board'||key==='compute')return move(key==='board'?'32F':'B3')
 if(key==='hide'){hidden=true;navigation();return}
 if(key==='reset'){world3d.center();return}
 if(key==='lamp'){world3d.room.toggle?.();return}
 if(['deal','release','computePanel'].includes(key)){focus(key);return}
 if(key==='phone'||key==='dock-x')return device('phone',mode)
 if(key==='desktop'||key==='calendar'||key==='rank'||key.startsWith('dock-')){
   return device('desktop',key==='desktop'?mode||'lab':key.replace('dock-',''))
 }
}
nav.addEventListener('click',e=>select(e.target.closest('[data-route]')?.dataset.route))
document.addEventListener('pointerdown',()=>audio.unlock(),true)
pane.addEventListener('click',e=>{if(e.target===pane)close()})
pane.addEventListener('click',e=>{
 const b=e.target.closest('[data-do],[data-xp]')
 if(!b)return
 if(/^(ask:|confirm:|plan:|adjust:|open:advance|price$)/.test(b.dataset.do||'')||['publish','send'].includes(b.dataset.xp)){
  e.stopPropagation();hint(preview)
 }
},true)
canvas.addEventListener('click',()=>{if(hidden){hidden=false;navigation()}})
window.addEventListener('keydown',e=>{
 if(e.defaultPrevented||e.repeat||travel||e.isComposing||e.ctrlKey||e.altKey||e.metaKey)return
 audio.unlock()
 if(e.key==='Escape'){
  if(app)close()
  else if(hidden){hidden=false;navigation()}
  else if(cabin)select('back')
  else world3d.center()
  return
 }
 if(app)return
 const k=e.key.toLowerCase()
 if(k==='h'){hint('');hidden=!hidden;navigation();return}
 const cmd={e:cabin?'back':'lift',x:'phone',c:'desktop','0':'reset'}[k]
 if(cmd){e.preventDefault();select(cmd)}
})
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();hint('图形环境暂时中断，正在恢复。')})
canvas.addEventListener('webglcontextrestored',()=>{world3d.show(cabin?'lift':level,state,level);hint('')})
try{
 world3d=world(canvas,select,tooltip)
 world3d.show(level,state,level)
 navigation()
 hint(innerWidth>760?'拖动环顾　·　滚轮变焦　·　点击设备　·　H 隐藏界面':'拖动环顾　·　点击设备　·　双击复位',4100)
}catch(error){
 console.error(error)
 notice.textContent='无法开启 3D 场景。请在支持 WebGL 2 的浏览器里打开并启用硬件加速。'
}
requestAnimationFrame(()=>fade.classList.add('ready'))
