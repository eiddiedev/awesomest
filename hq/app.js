import {makeAudio} from '../audio.js'
import {initial,info,act,day,publish,after,companyPost} from './model.js'
import {mountPhone} from './phone.js'
import {mountDesktop} from './desktop.js'
import {mountOrigin} from './origin.js'
import {world} from './world.js'
import {hud,modal,floors,esc} from './interface.js'
import {ceremony} from './show.js'

const $=id=>document.getElementById(id)
const canvas=$('world'),overlay=$('surface'),bar=$('hud'),hover=$('hover'),message=$('notice'),fade=$('fade')
const audio=makeAudio(),wait=n=>new Promise(r=>setTimeout(r,n))
const storage='fold.hq.v2'
let s=initial(),mute=false,saving=true,existing=false
try{
 const data=JSON.parse(localStorage.getItem(storage))
 if(data?.state?.version===2){s=data.state;existing=true}
 mute=!!data?.mute
}catch{saving=false}
audio.mute(mute)
let floor='36F',lift=false,active='',busy=false,game,cleanup,ticker,notifyTimer,dirty=false,clean=false,showing=false
function save(){
 try{localStorage.setItem(storage,JSON.stringify({state:s,mute}));saving=true}
 catch{saving=false}
}
function notify(text){
 message.textContent=text
 clearTimeout(notifyTimer)
 notifyTimer=setTimeout(()=>message.textContent='',2650)
}
const labels={...floors,desktop:'打开电脑',rank:'全球模型榜',phone:'查看 X',lamp:'开关台灯',calendar:'翻开日程',deal:'审阅投资协议',release:'安排发布',computePanel:'查看集群',
 'dock-lab':'训练中心','dock-finance':'财务与融资','dock-price':'API 定价','dock-rank':'模型排行榜','dock-release':'官网与发布','dock-news':'邮件与新闻','dock-calendar':'日历','dock-x':'X 动态'}
function tip(id,x,y){
 hover.textContent=showing||busy||active||clean?'':labels[id]||''
 hover.style.left=Math.max(10,Math.min(x+12,innerWidth-137))+'px'
 hover.style.top=Math.min(y+13,innerHeight-56)+'px'
}
function draw(){
 document.body.classList.toggle('conceal',!!(showing||busy||active||clean))
 if(busy||showing||active||clean){hover.textContent='';return}
 bar.innerHTML=hud(s,{floor,lift,muted:mute,running:!!ticker,has3D:!!game})
}
function loadRoom(){
 if(game){
   game.frozen=false
   game.show(lift?'lift':floor,s,floor)
 }
 dirty=false;draw()
}
function update(){
 if(!game||lift)return
 if(floor==='36F')game.room.refresh()
 else if(floor==='8F')game.room.setShow()
 else if(dirty&&floor==='32F')game.room.update(performance.now()*.001+.5)
 dirty=false
}
function mutate(key,v){
 const r=act(s,key,v)
 if(r.ok){
   if(active==='desktop'&&key==='pledge')companyPost(s,s.model+' 预告。我们的目标是智能指数至少 '+s.pledge+' 分。 #模型榜',Math.round(s.followers*.7),{pledge:s.pledge})
   dirty=true;save()
 }
 return r
}
const api={get s(){return s},info:()=>info(s),act:mutate,open,close,save,sound:key=>audio.play(key)}
function close(redraw=true){
 cleanup?.();cleanup=null
 overlay.hidden=true;overlay.replaceChildren();active=''
 if(game)game.frozen=false
 if(redraw){update();draw()}
}
function surface(key,mode){
 close(false)
 active=key;overlay.hidden=false;overlay.className=key
 if(game)game.frozen=true
 if(key==='phone')cleanup=mountPhone(overlay,api,mode)
 else if(key==='desktop')cleanup=mountDesktop(overlay,api,mode||'lab')
 else if(key==='start')cleanup=mountOrigin(overlay,{sound:api.sound,onCancel:close,onStart(name,boost){
  close(false);s=initial(name,boost);s.started=true;existing=true;save();floor='36F';lift=false;loadRoom();notify(s.company+' 成立 · '+s.news[0].news)
 }})
 else overlay.innerHTML=modal(key,s,mode,saving)
 draw()
}
function pause(redraw=true){
 clearInterval(ticker);ticker=null
 if(redraw)draw()
}
function advance(target){
 if(s.over){surface('over');return}
 if(lift){lift=false;loadRoom()}
 if(ticker){pause();return}
 let until=target||after(s.date,30)
 if(until<=s.date)return
 s.event=''
 ticker=setInterval(()=>{
   if(document.hidden)return
   day(s);dirty=true;save()
   if(floor==='36F')game?.room.refresh()
   if(s.event||s.date>=until){
     pause(false);update();audio.play(s.over?'flop':'pause')
     if(s.over)surface('over')
   }else audio.play('tick')
   draw()
 },234)
 draw()
}
async function transit(to,cabin=false,force=false){
 const next=to||floor
 if((lift===cabin&&next===floor&&!force)||!game){
   floor=next;lift=cabin;draw();return
 }
 busy=true;draw();message.textContent=''
 const leaving=lift&&!cabin
 if(leaving){
   game.room.setFloor(next)
   audio.play('news')
   await wait(245)
   game.room.setDoor(true)
   await wait(635)
 }
 fade.classList.add('black')
 await wait(205)
 floor=next;lift=cabin
 loadRoom()
 if(cabin)audio.play('pause')
 await wait(50)
 fade.classList.remove('black');busy=false;draw()
}
async function launch(id,replay){
 const r=replay===undefined?publish(s,id):s.results[replay]
 if(!r){notify('请确认训练进度与可用现金');return}
 if(replay===undefined)save()
 showing=true;draw()
 if(r.id==='hall')await transit('8F')
 else await transit('36F')
 game?.center()
 await ceremony($('theater'),r,game,audio,s.company)
 showing=false
 update();surface('result',replay||0)
}
function unhide(){clean=false;document.body.classList.remove('clean');draw()}
function open(key,mode){
 if(busy||showing||!key)return
 if(clean){unhide();return}
 if(key.includes(':'))[key,mode]=key.split(':')
 if(key!=='advance')pause(false)
 if(key.startsWith('dock-'))return key==='dock-x'?open('phone'):open('desktop',key.slice(5))
 if(key==='close'){close();return}
 if(key==='clear'){s.event='';save();draw();return}
 if(key==='mute'){mute=!mute;audio.mute(mute);save();draw();return}
 if(key==='lamp'){game?.room.toggle?.();return}
 if(key==='sign'||key==='upgrade'){
   const r=mutate(key==='sign'?'deal':'upgrade',mode)
   audio.play(r.ok?'train':'flop')
   if(key==='sign')close()
   else surface('computePanel')
   notify(r.message);return
 }
 if(['finance','news','rank'].includes(key))return surface('desktop',key)
 if(key==='origin')return surface((existing||s.day>1||s.funded||s.pledge||s.ledger.length>1)&&!s.over?'replace':'start')
 if(['menu','desktop','phone','release','confirm','deal','computePanel','calendar','help','history','start'].includes(key)){
   surface(key,mode);return
 }
 close(false)
 if(key==='advance'){advance(mode);return}
 if(key==='center'){game?.center();draw();return}
 if(key==='clean'){clean=true;document.body.classList.add('clean');draw();return}
 if(key==='lift')return transit(floor,true)
 if(key==='leave')return transit(floor)
 if(key==='board')key='32F'
 if(key==='compute')key='B3'
 if(Object.hasOwn(floors,key))return transit(key)
 if(key==='launch')return launch(mode)
 if(key==='replay')return launch(null,Number(mode))
 draw()
}
function select(key){
 if(busy||showing)return
 if(key)audio.play('tap')
 open(key)
}
document.addEventListener('pointerdown',()=>audio.unlock(),true)
document.addEventListener('click',e=>{
 const btn=e.target.closest('[data-do]')
 if(btn&&(bar.contains(btn)||btn.closest('.sheet'))){select(btn.dataset.do);return}
 if(e.target===overlay&&active!=='start')close()
 if(clean&&e.clientX>innerWidth-76&&e.clientY<70)unhide()
})
window.addEventListener('keydown',e=>{
 if(e.defaultPrevented||e.repeat||e.isComposing||busy||showing||e.metaKey||e.ctrlKey||e.altKey)return
 audio.unlock()
 if(e.key==='Escape'){if(clean)unhide();else if(active)close();else if(lift)open('leave');else if(ticker)pause();else open('menu');return}
 if(active)return
 const cmd=({' ':'advance',e:lift?'leave':'lift',x:'phone',c:'desktop',h:'clean',r:'release',m:'mute',d:'calendar',0:'center'})[e.key.toLowerCase()]
 if(cmd){e.preventDefault();if(clean)unhide();else select(cmd)}
})
document.addEventListener('visibilitychange',()=>{if(document.hidden&&ticker)pause()})
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();pause();notify('图形环境暂停，进度已保存')})
canvas.addEventListener('webglcontextrestored',()=>loadRoom())
try{
 game=world(canvas,select,tip)
 loadRoom()
}catch(e){
 console.error(e);game=null;canvas.hidden=true;draw()
}
requestAnimationFrame(()=>fade.classList.add('ready'))
if(s.over)surface('over')
