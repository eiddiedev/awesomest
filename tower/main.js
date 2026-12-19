import {mountRush} from './rush.js'
import * as T from 'three'
import {mountFrontier,headline} from './frontier.js'
import {office} from './office.js'
import {board} from './board.js'
import {theatre} from './theatre.js'
import {cue,scoreSound} from './cues.js'
import {mountImpact} from './impact-view.js'
import {datacenter} from './datacenter.js'
import {library} from './materials.js'
import {lens} from './lens.js'
import {player} from './walk.js'
import {elevator,floors,elevatorTrip} from './lift.js'
import {mountDesktop} from '../hq/desktop.js'
import {mountPhone} from '../hq/phone.js'
import {initial,info} from '../hq/model.js'
import {icon} from '../hq/interface.js'
import {makeAudio} from '../audio.js'

const $=id=>document.getElementById(id)
const canvas=$('world'),nav=$('hud'),pane=$('surface'),film=$('film'),bubble=$('hover')
const progress=document.querySelector('progress')
const state=initial(),audio=makeAudio()
const camera=new T.PerspectiveCamera(61,1,.034,850),me=player(camera)
const factories={'36F':office,'32F':board,'8F':theatre,B3:datacenter}
const rooms=new Map()
const chair=[-.18,-7.81]
const destinations={'36F':chair,'32F':[0,-5.44],'8F':[.247,-4.625],B3:[0,-9.66]}
const look={'36F':[-1.05,1.22,-9.56],'32F':[0,1.21,-9.51],'8F':[0,2.3,-19],B3:[0,2.15,-19]}
const guides={'36F':'坐到工位','32F':'走到会议桌','8F':'走到导播台',B3:'走进机房'}
const devices=['lab','finance','price','rank','release','news','calendar','x']
const names={desktop:'打开电脑',phone:'查看 X',calendar:'查看日历',lamp:'开关台灯',lift:'去电梯',sit:'坐到工位',strategy:'查看战略白板',rank:'查看模型榜',espresso:'冲一杯咖啡'}
const preview='场景预览中，经营数据保持不变'
const ease=t=>T.MathUtils.smoothstep(t,0,1)
const clamp=T.MathUtils.clamp
let lib,lift,room,level='36F',mode='walk',door=0,hidden=false,muted=false
let travel,seat,show,focus,app,cleanup,timer,clock=0,lastDraw=-1,lastUI='',approaching=false
const inside=()=>me.z>.66
const distance=p=>Math.hypot(me.x-p[0],me.z-p[2])
const near=()=>room.signs.filter(a=>distance(a.point)<a.range).sort((a,b)=>distance(a.point)-distance(b.point))[0]
function hint(text,ms=2050){
 clearTimeout(timer);$('notice').textContent=text;timer=setTimeout(()=>$('notice').textContent='',ms)
}
let rush
function roomFor(id){
 if(!rooms.has(id)){
  const space=factories[id]({...lib,state})
  space.signs=space.actions||(space.action?[{...space.action,id:'play'}]:[])
  space.scene.environment=lib.environment
  rooms.set(id,space)
 }
 return rooms.get(id)
}
function dock(id){
 room=roomFor(id);level=id;room.scene.add(lift.root);lift.set(id)
 const targets=[]
 room.scene.traverse(o=>{
  if(!o.isMesh)return
  let a=o
  while(a&&!a.userData.action)a=a.parent
  if(a){o.userData.pick=a.userData.action;targets.push(o)}
 })
 room.targets=targets
 document.body.dataset.floor=id
}
const eye=`<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M4 4l16 16M9 5Q16 3 22 12l-3.6 4M6 6Q4 8 2 12q7 10 15 6"/><path d="M9.3 10a3.4 3.4 0 0 0 4.5 4.5"/></svg>`
const button=(id,text,title='',style='')=>`<button data-id="${id}" class="${style}" ${title?`aria-label="${title}" title="${title}"`:''}>${text}</button>`
let paperRead=false
function hud(){
 const inLift=inside(),action=near()
 const id=[level,mode,inLift,action?.id,app,hidden,muted,!!me.path.length,me.z<-8,me.z<-20].join('.')
 if(lastUI===id)return
 lastUI=id
 document.body.dataset.mode=app||mode
 document.body.dataset.cabin=String(inLift)
 document.body.dataset.walking=String(!!me.path.length)
 bubble.textContent=''
 nav.hidden=!!app||hidden||mode==='ride'||mode==='film'
 if(nav.hidden)return
 const sitting=mode==='seat',reading=mode==='focus'
 const place=inLift?button('exit',`${icon('lift')}<strong>${level}</strong>　走出电梯`,'','place'):
 button('lift',`${icon('lift')}<strong>${level}</strong><span>${floors[level]}</span><b>去电梯</b>`,'','place')
 let actions=''
 if(inLift)actions=Object.entries(floors).map(([id,name])=>button(id,`<b>${id}</b>${name}`,'',id===level?'selected':'')).join('')
 else if(sitting)actions=button('phone',icon('x')+' 手机')+button('desktop',icon('desktop')+' 电脑')+button('stand','起身','','active')
 else if(reading)actions=button('stand','返回','','active')
 else if(me.path.length)actions=button('stop','停止行走')
 else if(action)actions=(level==='8F'&&action.id==='play'?button('impact','<kbd>I</kbd>试算瘫坐指数'):'')+button(action.id,`<kbd>E</kbd>${action.name}`,'','active')
 else if(level==='B3'&&me.z<-8)actions=button(me.z<-20?'return':'far',me.z<-20?'回到楼梯':'前往冷却区')
 else actions=button('guide',guides[level]+icon('arrow'))
 const bulletin=!inLift&&level==='36F'&&!reading?button('press',`<b>前沿日报</b>${paperRead?'':'<span>'+headline(state.date)+'</span>'}<kbd>N</kbd>`,'查看新闻与研究院','paper-entry'):''
 const fast=bulletin?button('rush','<span>极速模式</span><kbd>Q</kbd>','进入极速模式','rush-entry'):''
 nav.innerHTML=`<header>${place}${fast}${bulletin}<div>${button('mute',icon(muted?'silent':'volume'),muted?'打开声音':'静音')}${button('hide',eye,'隐藏界面 · H')}</div></header>
 <footer class="${inLift?'floors':''}">${!inLift?`<aside><span class="pc">${sitting||reading?'拖动环视　·　滚轮缩放　·　Esc 返回':'WASD 移动　·　拖动环视　·　点击地面行走'}</span><span class="touch">${sitting||reading?'拖动环视':'左侧移动　·　右侧环视'}</span></aside>`:''}<div>${actions}</div></footer>`
}
function close(){
 cleanup?.();cleanup=null;app=null;pane.hidden=true;pane.replaceChildren();hud()
}
const api={hasPress:true,hasImpact:true,s:state,info:()=>info(state),open:select,close,save(){},act:()=>({ok:false,message:preview}),sound:(id,n)=>audio.play(id,n)}
function device(id,view){
 if(app)close()
 me.stop();app=id;hud()
 pane.hidden=false;pane.className=id
 if(id==='rush'){
  me.keys.clear();me.strafe=me.forward=0;audio.ventilation(0)
  const chairVisible=room.chair?.visible
  if(room.chair)room.chair.visible=true
  rush=mountRush(pane,{close,camera,lift,fan:v=>audio.ventilation(v),sound:api.sound,room:roomFor,isMuted:()=>muted,mute:v=>{muted=v;audio.mute(v)}})
  cleanup=()=>{
   rush.destroy();rush=null;camera.near=.034
   if(room.chair)room.chair.visible=chairVisible
   room.scene.add(lift.root);lift.set(level);lift.open(door);lastUI=''
  }
  return
 }
 if(id==='impact'){
  const stage=level==='8F'&&near()?.id==='play'
  cleanup=mountImpact(pane,{state,stage,close,sound:api.sound,apply:()=>{
   close()
   if(stage)play()
   else hint(level==='8F'?'方案已就绪，走到导播台开场':'方案已就绪，乘电梯去 8F 导播台彩排',3400)
  }})
  return
 }
 if(id==='press'){
  paperRead=true
  cleanup=mountFrontier(pane,{day:state.date,close,sound:api.sound})
  return
 }
 cleanup=id==='phone'?mountPhone(pane,api,view):mountDesktop(pane,api,view||'lab')
}
function stand(){
 me.stop()
 if(mode==='seat'){
  slide()
  Object.assign(me,seat);seat=null
 }else if(mode==='focus'){Object.assign(me,focus);focus=null}
 mode='walk';me.zoom=1
}
let chairMove
function slide(){chairMove={start:clock,point:camera.position.clone(),q:camera.quaternion.clone(),angle:camera.fov}}
const pose=()=>({x:me.x,z:me.z,y:me.y,yaw:me.yaw,pitch:me.pitch,zoom:me.zoom})
function sit(){
 me.stop()
 slide();seat=pose()
 mode='seat'
 room.chair.visible=false
 Object.assign(me,{x:-1.05,y:1.365,z:-8.023,yaw:.066,pitch:-.211,zoom:1})
 audio.play('step')
}
function atDesk(id,view){
 if(id==='sit')return
 if(id==='lamp')room.toggle()
 else if(id==='phone'||id==='x')device('phone',view)
 else device('desktop',id==='desktop'?view:id)
}
function walk(point,target,then){
 if(mode!=='walk')stand()
 me.stop();me.zoom=1
 me.go(room,point,target,then)
}
function goLift(){
 if(inside())return
 walk([0,1.96],[0,1.51,-.42],()=>{me.look([0,1.51,-.42])})
}
function leave(){walk([0,-1.79],look[level])}
function ride(dest){
 if(!inside())return
 if(dest===level)return leave()
 mode='ride'
 travel=elevatorTrip(me,level,dest,lift,dock,api.sound)
}
function transit(dt){
 const step=travel(dt)
 door=step.door
 if(step.arrived){mode='walk';travel=null;leave()}
}
function play(){
 if(!room.cinematic||near()?.id!=='play')return
 me.stop();show={elapsed:0,phase:'',cue:-1,first:true}
 mode='film';film.hidden=false
 film.innerHTML=`<span></span>${button('skip','跳过 '+icon('advance'))}`
 audio.play(level==='8F'?'launch':'paper')
}
function endFilm(){
 room.cinematic(-1);film.hidden=true;mode='walk';show=null
 camera.near=.034;me.zoom=1
}
function filmFrame(dt){
 const s=show
 if(!s.first)s.elapsed+=dt
 s.first=false
 const t=s.elapsed,shot=room.cinematic(t)
 if(!shot){endFilm();return}
 camera.near=.011;camera.position.set(...shot.eye);camera.lookAt(...shot.look);camera.fov=shot.fov
 camera.updateProjectionMatrix()
 const label=film.firstElementChild
 film.dataset.second=Math.floor(t)
 if(label.textContent!==shot.caption)label.textContent=shot.caption
 if(level==='8F'){
  const [phase,n]=cue(t,shot.summary)
  if(phase!==s.phase||n!==s.cue){
   if(phase==='count')audio.play('tick')
   if(phase==='score')audio.play(...scoreSound(n,shot.summary,s.cue))
   if(phase==='result')audio.play(shot.summary.index<shot.summary.leader?'flop':'rank')
   if(phase==='burst'){audio.play('boom');audio.play('applause')}
   s.phase=phase;s.cue=n
  }
 }else{
  const cues=[2.28,5.13,7.91,9.37,10.76,11.37,12.26,13.71]
  const next=cues.filter(v=>v<=t).length-1
  if(next>s.cue){s.cue=next;audio.play(['paper','tap','paper','tap','paper','paper','paper','rank'][next])}
 }
}
function select(key,view){
 if(!key||!room||mode==='ride')return
 if(mode==='film'){if(key==='skip')endFilm();return}
 if(key==='hide'){hidden=!hidden;hud();return}
 if(key==='mute'){muted=!muted;audio.mute(muted);hud();return}
 if(app)close()
 audio.play('tap')
 if(key==='rush')return device('rush')
 if(key==='impact')return device('impact')
 if(key==='press')return device('press')
 if(key==='stop')return me.stop()
 if(key==='lift'||key==='board'||key==='compute')return goLift()
 if(key==='exit')return leave()
 if(key==='stand')return stand()
 if(Object.hasOwn(floors,key))return ride(key)
 if(key==='play')return play()
 if(key==='guide'){
  if(level==='36F')key='sit'
  else return walk(destinations[level],look[level])
 }
 if(key==='far')return walk([0,-29.69],[0,2.6,-34])
 if(key==='return')return walk([0,-8.14],[0,1.64,0])
 if(level!=='36F')return
 if(mode==='focus')stand()
 if(key==='rank'&&mode==='seat')return device('desktop','rank')
 if(key==='espresso'||key==='strategy'||key==='rank'){
  const a=room.signs.find(x=>x.id===key)
  return walk(a.approach,a.point,()=>{
    me.look(a.point)
    if(key==='espresso'){me.pitch=-.22;room.coffee(clock);audio.play('steam')}
    else if(key==='rank')device('desktop','rank')
    else {focus=pose();mode='focus';me.zoom=1}
  })
 }
 if(mode==='seat')return atDesk(key,view)
 if(key==='lamp'&&distance([-1.88,1,-9.42])<2.4)return room.toggle()
 walk(chair,look[level],()=>{sit();atDesk(key,view)})
}
const ray=new T.Raycaster(),ground=new T.Plane(new T.Vector3(0,1,0),0),point=new T.Vector3()
function pick(x,y){
 ray.setFromCamera(new T.Vector2(x*2/innerWidth-1,1-y*2/innerHeight),camera)
 const hits=ray.intersectObjects(room.targets,false)
 for(const {object,uv} of hits){
  const id=object.userData.pick
  if(id.startsWith('floor-')){if(inside())return id.slice(6);continue}
  if(id==='lift'&&inside())continue
  if(object.userData.wide&&uv.y>=.062&&uv.y<=.193){
    const key=devices[Math.floor((uv.x*2432-713)/125)]
    if(key)return key
  }
  if(names[id])return id
 }
 if(mode!=='walk')return
 const a=near()
 if(a?.id==='play'){
  const d=ray.ray.distanceToPoint(point.set(...a.point))
  if((level==='32F'&&ray.ray.direction.z<-.37&&ray.ray.direction.y<.32)||d<.94)return 'play'
 }
 if(!inside()&&ray.ray.direction.z>0){
  const t=-me.z/ray.ray.direction.z
  if(Math.abs(me.x+t*ray.ray.direction.x)<1.02&&Math.abs(me.y+t*ray.ray.direction.y-1.29)<1.29)return 'lift'
 }
}
function clickWorld(x,y){
 if(hidden){hidden=false;hud();return}
 const action=pick(x,y)
 if(action)return select(action)
 if(mode==='focus')return stand()
 if(mode!=='walk')return
 ground.constant=1.64-me.y
 if(ray.ray.intersectPlane(ground,point)){
  const [a,b,c]=room.bounds
  let X=clamp(point.x,a,b),Z=clamp(point.z,c,-.36)
  if(point.z>0&&Math.abs(point.x)<1.45&&!inside())return goLift()
  if(Math.hypot(X-me.x,Z-me.z)>.08)walk([X,Z])
 }
}
function interact(){
 if(!room||app)return
 if(mode==='seat'||mode==='focus')return select('stand')
 if(mode!=='walk')return
 if(me.path.length)return me.stop()
 select(inside()?'exit':near()?.id||(me.z>-2.5?'lift':'guide'))
}
const stick=document.createElement('div')
stick.id='stick';stick.innerHTML='<i></i>';stick.hidden=true;document.body.append(stick)
let touch,drag,tipTime=0
const block=()=>!room||!!app||mode==='film'||mode==='ride'
canvas.addEventListener('pointerdown',e=>{
 if(block())return
 const p={x:e.clientX,y:e.clientY,a:e.clientX,b:e.clientY,id:e.pointerId,moved:false}
 canvas.setPointerCapture(e.pointerId)
 bubble.textContent=''
 if(e.pointerType==='touch'&&p.x<innerWidth*.39&&mode==='walk'&&!touch){
  touch=p;stick.style.left=p.x+'px';stick.style.top=p.y+'px'
 }else if(!drag)drag=p
})
canvas.addEventListener('pointermove',e=>{
 if(block())return
 const x=e.clientX,y=e.clientY
 if(touch?.id===e.pointerId){
  const a=x-touch.x,b=y-touch.y,d=Math.max(38,Math.hypot(a,b))
  if(!touch.moved&&Math.hypot(a,b)<6)return
  touch.moved=true;me.strafe=a/d;me.forward=-b/d
  stick.hidden=false;stick.firstChild.style.transform=`translate(${38*a/d}px,${38*b/d}px)`
 }else if(drag?.id===e.pointerId){
  if(!drag.moved&&Math.hypot(drag.a-x,drag.b-y)<4)return
  if(me.path.length)me.stop()
  drag.moved=true
  const f=(e.pointerType==='touch'?2.42:2.59)*me.zoom/Math.min(1040,innerHeight)
  me.turn((x-drag.x)*f,(y-drag.y)*f)
  if(mode==='seat')me.yaw=clamp(me.yaw,-1.53,1.53)
  drag.x=x;drag.y=y
 }else if(!drag&&!hidden&&e.pointerType==='mouse'&&performance.now()-tipTime>45){
  tipTime=performance.now()
  const id=pick(x,y)
  bubble.textContent=names[id]||floors[id]||({play:room.action?.name,lab:'训练中心',news:'邮件',price:'定价',finance:'财务',release:'发布',x:'查看 X'})[id]||''
  bubble.style.left=Math.min(x+15,innerWidth-115)+'px'
  bubble.style.top=Math.min(y+15,innerHeight-53)+'px'
  canvas.style.cursor=id?'pointer':'grab'
 }
})
canvas.addEventListener('pointerleave',()=>bubble.textContent='')
function release(e){
 const p=e.pointerId===touch?.id?touch:e.pointerId===drag?.id?drag:null
 if(!p)return
 if(p===touch){touch=null;me.forward=me.strafe=0;stick.hidden=true}else drag=null
 if(e.type==='pointerup'&&!block()&&!p.moved)clickWorld(e.clientX,e.clientY)
}
for(const event of ['pointercancel','pointerup','lostpointercapture'])canvas.addEventListener(event,release)
canvas.addEventListener('wheel',e=>{
 if(!block()){e.preventDefault();me.zoom=clamp(me.zoom+e.deltaY*.00072,.437,1.28)}
},{passive:false})
function onButton(e){select(e.target.closest('[data-id]')?.dataset.id)}
nav.addEventListener('click',onButton)
film.addEventListener('click',onButton)
pane.addEventListener('click',e=>{if(e.target===pane)close()})
pane.addEventListener('click',e=>{
 const b=e.target.closest('[data-do],[data-xp]')
 if(!b)return
 if(/^(ask:|confirm:|plan:|adjust:|open:advance|price$)/.test(b.dataset.do||'')||['publish','send'].includes(b.dataset.xp)){
  e.stopPropagation();hint(preview)
 }
},true)
document.addEventListener('visibilitychange',()=>{if(document.hidden)audio.ventilation(0)})
document.addEventListener('pointerdown',()=>audio.unlock(),true)
window.addEventListener('keydown',e=>{
 if(!room||e.defaultPrevented||e.metaKey||e.ctrlKey||e.altKey)return
 audio.unlock()
 if(rush)return
 const key=e.key.toLowerCase()
 if(key==='escape'){
  if(app)close()
  else if(mode==='film')endFilm()
  else if(hidden)select('hide')
  else if(mode==='seat'||mode==='focus')stand()
  else if(mode==='walk')me.stop()
  return
 }
 if(block())return
 if(!e.repeat){
  if(key==='q'&&level==='36F'&&!inside())return select('rush')
  if(key==='i'&&(level==='36F'||level==='8F')&&!inside())return select('impact')
  if(key==='n'&&level==='36F'&&!inside())return select('press')
  if(key==='h')return select('hide')
  if(key==='e')return interact()
  if(key==='0'){me.zoom=1;return}
  if(level==='36F'&&!inside()&&(key==='c'||key==='x'))return select(key==='c'?'desktop':'phone')
  if(inside()&&/^[1-4]$/.test(key))return select(Object.keys(floors)[Number(key)-1])
 }
 if(['w','a','s','d','shift','arrowup','arrowdown','arrowleft','arrowright'].includes(key)){
  e.preventDefault()
  if(mode==='seat'||mode==='focus')stand()
  me.keys.add(key)
 }
})
window.addEventListener('keyup',e=>me.keys.delete(e.key.toLowerCase()))
window.addEventListener('blur',()=>{me.keys.clear();me.strafe=me.forward=0;drag=touch=null;stick.hidden=true})
async function start(){
 const renderer=new T.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance'})
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap
 const fx=lens(renderer)
 function resize(){
  const mobile=matchMedia('(pointer:coarse)').matches
  const scale=Math.min(Math.max(devicePixelRatio,1.12),mobile?1.5:1.46,Math.sqrt((mobile?1450000:3072000)/(innerWidth*innerHeight)))
  const w=Math.round(innerWidth*scale),h=Math.round(innerHeight*scale)
  renderer.setSize(w,h,false);fx.resize(w,h)
  camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()
 }
 resize()
 window.addEventListener('resize',resize)
 lib=await library(renderer,k=>{progress.value=k*.9;$('loading').textContent='载入总部　'+Math.floor(k*90)+'%'})
 lift=elevator(lib.materials)
 dock('36F')
 Object.assign(me,{x:-2.842,y:1.64,z:-5.195})
 me.look([innerWidth/innerHeight<1.1?-1.384:-1.749,1.345,-9.77])
 $('loading').textContent='正在布置行政层';progress.value=.96
 if(document.body.dataset.start==='rush'||location.hash==='#rush')device('rush')
 const foot=()=>audio.play('step',level==='B3'||inside())
 function frame(now){
  const elapsed=lastDraw<0?0:Math.min((now-lastDraw)*.001,.225)
  lastDraw=now
  if(rush&&!document.hidden){
   camera.near=.011
   const {shot,space,floor}=rush.frame(now)
   if(shot){
    camera.position.set(...shot.eye);camera.lookAt(...shot.look)
    camera.fov=shot.fov;camera.updateProjectionMatrix()
   }
   fx.render(space.scene,camera,floor)
  }else if(!app&&!document.hidden){
   clock+=elapsed
   const dt=Math.min(.138,elapsed)
   if(mode==='walk'){
    const nearDoor=me.z>-.86||me.z>-2.87&&Math.abs(me.x)<1.73
    if(nearDoor!==approaching){
     approaching=nearDoor
     if(door===0||door===1)audio.play('slide')
    }
    door=clamp(door+(nearDoor?1:-1)*dt*1.24,0,1)
    me.tick(room,dt,door,foot)
   }else if(mode==='ride')transit(dt)
   const volume=level==='B3'?(me.z>-.8?door*.19:.266+Math.min(.734,-me.z*.021)):0
   audio.ventilation(volume)
   lift.open(door)
   room.update(clock,dt)
   if(mode==='film')filmFrame(elapsed)
   if(mode!=='film'){
    const portrait=clamp(1.33-camera.aspect,0,1)
    const fov=mode==='seat'?54+43*portrait:mode==='focus'?49+42*portrait:61+26*portrait
    me.positionCamera(fov,mode!=='walk')
    if(chairMove){
     const alpha=1-ease((clock-chairMove.start)/.548)
     camera.position.lerp(chairMove.point,alpha)
     camera.quaternion.slerp(chairMove.q,alpha)
     camera.fov=T.MathUtils.lerp(camera.fov,chairMove.angle,alpha)
     camera.updateProjectionMatrix()
     if(alpha<.002){room.chair.visible=mode!=='seat';chairMove=null}
    }
   }
   hud()
   fx.render(room.scene,camera,level)
  }
  requestAnimationFrame(frame)
 }
 frame(performance.now())
 requestAnimationFrame(()=>{$('boot').hidden=true})
}
start().catch(error=>{console.error(error);$('loading').textContent='加载失败，请用支持 WebGL 2 的浏览器重新打开。'})
