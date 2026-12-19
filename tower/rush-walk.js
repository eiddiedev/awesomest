import * as T from 'three'
import {player} from './walk.js'
import {floors,elevatorTrip} from './lift.js'
import {createPhone} from './rush-phone.js'
import {createGPU,createTrain} from './rush-cluster.js'
import {createCooling} from './rush-cooling.js'
import {createBoard} from './rush-board.js'
import {createConsole} from './rush-console.js'
import {beats,rushBoard,advanceRush,launchTarget,opponent,money,settleCooling,coolingFee} from './rush-model.js'
import {icon} from '../hq/interface.js'

const devices={pledge:createPhone,gpu:createGPU,train:createTrain,board:createBoard,price:createConsole}
const names={cooling:'冷却区 · 压力表',pledge:'办公桌 · 手机',gpu:'A1 · GPU 开关',train:'B1 · 调度杆',board:'会议桌 · 合同',price:'导播台 · 发布'}
const keys={cooling:'空格 / E 锁定压力',pledge:'← → 调整　E 发帖',gpu:'1 / 2 / 3 切换',train:'← → 调度　E 执行',board:'← → 选择　E 确认',price:'← → 调价　1 / 2 / 3 选台　E 确认'}
const path=['36F','B3','32F','8F']
const pad=v=>String(v).padStart(2,'0')
const {clamp,smoothstep,lerp}=T.MathUtils
const floorPoint=[0,1.42,0],exitPoint=[0,1.51,-.42]
const vec=new T.Vector3(),plane=new T.Plane(new T.Vector3(0,1,0),0)
const set=(el,text)=>{if(el.textContent!==text)el.textContent=text}
const loc=(v,x,z)=>Math.hypot(v[0]-x,v[1]-z)

export function playTower(host,{room,camera,lift,sound,fan,isMuted,quiet,state,prior,finish,miss}){
 const me=player(camera),ray=new T.Raycaster(),office=room('36F')
 const ctrl=new AbortController()
 const on=(node,type,fn)=>node.addEventListener(type,fn,{signal:ctrl.signal})
 const $=q=>host.querySelector(q)
 const newStart=!prior
 let floor,space,step,goal,station,leader,s=state,phase,trip,door=0,atDoor=false
 let t=0,time=prior?60:300,paused=false,closed=false,blend,toastEnd=0,lastSec=0
 let drag,stick,press,coffeeTime=0
 const inCab=()=>me.z>.66
 const ready=()=>phase==='focus'&&!blend
 const canCoffee=()=>floor==='36F'&&!s.coffee&&!inCab()&&!coffeeTime
 const canCool=()=>floor==='B3'&&s.step===3&&!s.cooling&&!inCab()&&!station
 const hardware=new Map()
 const point=()=>station?station.point:floorPoint
 const coffee=office.actions.find(o=>o.id==='espresso')
 const plate=Object.fromEntries(lift.root.children.filter(o=>o.userData.action?.startsWith('floor-')).map(o=>[o.userData.action.slice(6),o.position.toArray()]))
 host.innerHTML=`<div class="rs-field">
   <div class="rs-top">
    <div class="rs-watch"><b></b><span></span></div>
    <div class="rs-track">${path.map(id=>`<span>${id}</span>`).join('')}</div>
    <div class="rs-bank"></div>
    <button data-r="mute" aria-label="${isMuted()?'打开声音':'静音'}">${icon(isMuted()?'silent':'volume')}</button>
    <button data-r="pause" aria-label="暂停">${icon('pause')}</button>
   </div>
   <div class="rs-signal" role="status" hidden></div>
   <div class="rs-objective"><b></b><span></span></div>
   <button data-r="target" class="rs-pin"><span></span><i></i></button>
   <button data-r="coffee" class="rs-coffee" hidden>☕　咖啡机　<span>抢卡时间 +50%</span></button>
   <button data-r="cold" class="rs-coffee" hidden>❄　去液冷区　<span>推理成本 $5 → $3</span></button>
   <div class="rs-bottom">
     <small class="rs-keys"></small>
     <div class="rs-guide"></div>
     <button data-r="act" class="rs-act"></button>
   </div>
   <div class="rs-stick" hidden><i></i></div>
 </div>`
 const field=$('.rs-field'),pin=$('.rs-pin'),guide=$('.rs-guide'),action=$('.rs-act')
 const watch=$('.rs-watch b'),location=$('.rs-watch span'),task=$('.rs-objective b')
 const metrics=$('.rs-objective span'),signal=$('.rs-signal'),tip=$('.rs-keys')
 const drink=$('[data-r=coffee]'),cold=$('[data-r=cold]'),joystick=$('.rs-stick')
 const track=Array.from(host.querySelectorAll('.rs-track span'))
 function tell(text,duration=4){
  set(signal,text);signal.hidden=false;toastEnd=t+duration
 }
 function mode(name){
  phase=name;host.dataset.phase=name;host.dataset.ready='false'
 }
 function mount(){
  if(floor!==goal)return
  // Finished equipment stays in the room in its last physical state.
  // The next rack is visible from the stairs before the first switch is thrown.
  if(floor==='B3'&&!hardware.has('cooling')){
   hardware.set('cooling',createCooling({space,state:s,sound,done:accept}))
   hardware.set('train',createTrain({space,state:s,sound,done:accept}))
  }
  if(!hardware.has(step))hardware.set(step,devices[step]({space,state:s,sound,done:accept}))
  station=hardware.get(step)
 }
 function cleanupFloor(){
  for(const device of hardware.values())device.destroy()
  hardware.clear();station=null
 }
 function dock(id){
  cleanupFloor()
  floor=id;space=room(id)
  space.scene.add(lift.root);lift.set(id);host.dataset.floor=id
  mount()
 }
 function mission(){
  const beat=beats[s.step];step=beat[0];goal=beat[1]
  host.dataset.beat=step
  leader=launchTarget(s)
  office.scene.userData.rushBoard=rushBoard(s)
  set($('.rs-bank'),money(s.cash))
  track.forEach((el,i)=>{
   el.className=i===path.indexOf(goal)?'active':i<path.indexOf(goal)?'complete':''
  })
  set(metrics,`智能 ${s.intelligence}${s.pledge?' / 承诺 '+s.pledge:''}　好评 ${s.sentiment}%　榜首 ${leader.index.toFixed(1)}`)
  mount()
 }
 function transition(){
  if(quiet)return
  blend={start:t,eye:camera.position.clone(),orientation:camera.quaternion.clone(),fov:camera.fov}
 }
 function resetInput(){
  if(press!=null)station?.pointer('cancel',ray.ray)
  press=drag=stick=null;joystick.hidden=true
  me.strafe=me.forward=0;me.keys.clear()
 }
 function focus(){
  if(!station||phase!=='walk'||loc(station.approach,me.x,me.z)>1.14)return
  resetInput();me.stop();me.zoom=1;me.look(station.point)
  transition();mode('focus');sound('tap')
 }
 function leave(){
  resetInput();me.pitch=Math.max(-.29,me.pitch);transition();mode('walk')
  if(step==='cooling'){station=null;mission()}
 }
 function accept(value){
  if(closed||phase!=='focus'||paused)return
  const id=step
  if(id==='price'){
   const locked=advanceRush(advanceRush(s,value.price),value.channel)
   finish(locked,s)
   return
  }
  if(id==='cooling'){
   s=settleCooling(s,value)
   leave()
   tell('液冷合约 −2.4 亿美元　·　命中 '+value+'/3　·　'+(value>=2?'推理成本降至 $3':'成本仍为 $5'),5)
   sound(value>=2?'rank':'drop')
   return
  }
  const old=s
  s=advanceRush(s,value)
  leave()
  station=null
  mission()
  if(id==='pledge'){
    tell(s.pledge?`投资人已截图　·　授信到账 ${money(s.cash-old.cash)}　·　目标 ${s.pledge}`:'实测已发出　·　公信力 +8　好评 +4')
  }else if(id==='gpu'){
    tell(`接通 ${s.hits} / 3 组 GPU　·　智能 ${s.intelligence}${s.pledge>s.intelligence?'　离承诺还差 '+(s.pledge-s.intelligence)+' 分':''}`,3.5)
  }else if(id==='train'){
    const rival=opponent(s)
    const msg=s.pledge?(s.pledge<=s.intelligence?'兑现预告，好评 +8':'失约，将扣 '+Math.min(12,2*(s.pledge-s.intelligence))+' 分'):'智能 '+s.intelligence
    tell(`${msg}　·　${rival.name} ${rival.tag}，榜首升至 ${leader.index.toFixed(1)}`,6)
  }else if(id==='board'){
    tell(['到账 10 亿美元　·　未登顶退还 16 亿','到账 4.5 亿美元　·　单价超过 $8 退还 7 亿','保留控制权　·　公信力 +9　满意度 +5'][value])
  }
  sound(id==='train'?'drop':'rank')
 }
 function walkTo(dest,look,done){
  me.stop();me.zoom=1
  me.go(space,dest,look,done)
 }
 function useLift(){
  walkTo([0,1.96],exitPoint,()=>me.look(camera.aspect<1?[.87,1.48,-.18]:[.39,1.48,-.18]))
 }
 function ride(id){
  if(!inCab()||phase!=='walk'||!floors[id])return
  if(id===floor){walkTo([0,-1.79],point());return}
  resetInput()
  trip=elevatorTrip(me,floor,id,lift,dock,sound)
  mode('ride')
 }
 function next(){
  if(phase!=='walk'||coffeeTime)return
  if(!station){
   if(inCab())ride(goal)
   else useLift()
  }else if(loc(station.approach,me.x,me.z)<.92)focus()
  else walkTo(station.approach,station.point,focus)
 }
 function brew(){
  if(phase!=='walk'||!canCoffee())return
  walkTo(coffee.approach,coffee.point,()=>{
   me.look(coffee.point);me.pitch=-.22;me.stop()
   office.coffee(t);coffeeTime=t+2.85;sound('steam')
  })
 }
 function goCool(){
  if(!canCool()||phase!=='walk')return
  const unit=hardware.get('cooling')
  walkTo(unit.approach,unit.point,()=>{
   step='cooling';host.dataset.beat=step
   station=unit;focus()
  })
 }
 function command(id){
  if(paused||closed)return
  if(id==='target')next()
  if(id==='coffee')brew()
  if(id==='cold')goCool()
  if(id==='act'){
   if(ready()&&!station.running)leave()
   else if(phase==='walk'&&me.path.length)me.stop()
   else next()
  }
 }
 const getRay=e=>{
  ray.setFromCamera({x:e.clientX*2/innerWidth-1,y:1-e.clientY*2/innerHeight},camera)
  return ray.ray
 }
 function click(e){
  const line=getRay(e)
  if(inCab()){
   for(const hit of ray.intersectObject(lift.root,true)){
    const id=hit.object.parent.userData.action
    if(id?.startsWith('floor-')){
     const target=id.slice(6)
     if(target===goal)ride(target)
     else tell('发布专梯　·　下一站 '+goal+' '+floors[goal],2.2)
     return
    }
   }
  }
  if(canCool()&&line.distanceToPoint(vec.set(...hardware.get('cooling').point))<.72)return goCool()
  if(canCoffee()&&line.distanceToPoint(vec.set(...coffee.point))<.55)return brew()
  if(line.distanceToPoint(vec.set(...point()))<(station?.approach?(step==='pledge'?.52:.82):1.17))return next()
  plane.constant=1.64-me.y
  if(line.intersectPlane(plane,vec)){
   if(!station&&vec.z>0&&Math.abs(vec.x)<1.4&&!inCab())return useLift()
   const [left,right,back]=space.bounds
   walkTo([clamp(vec.x,left,right),clamp(vec.z,back,-.36)])
  }
 }
 function key(k){
  if(phase==='focus'){
   if(ready())station.key(k)
   return
  }
  if(phase!=='walk'||coffeeTime)return
  if(k==='e'||k==='enter'||k===' ')command('act')
  if(k==='c')canCool()?goCool():brew()
  if(k==='0')me.zoom=1
  if(inCab()&&/^[1-4]$/.test(k)&&Object.keys(floors)[Number(k)-1]===goal)ride(goal)
  if(['w','a','s','d','shift','arrowup','arrowdown','arrowleft','arrowright'].includes(k))me.keys.add(k)
 }
 on(window,'keyup',e=>me.keys.delete(e.key.toLowerCase()))
 on(window,'blur',resetInput)
 on(field,'wheel',e=>{
  if(phase==='walk'&&!paused)me.zoom=clamp(me.zoom+e.deltaY*.0007,.53,1.21)
 })
 on(field,'pointerdown',e=>{
  if(paused||coffeeTime||e.target.closest('button')||e.button!==0)return
  if(phase==='focus'&&(!ready()||press!=null)||phase==='ride')return
  field.setPointerCapture(e.pointerId)
  if(ready()){
   press=e.pointerId
   station.pointer('down',getRay(e))
   return
  }
  const p={id:e.pointerId,x:e.clientX,y:e.clientY}
  if(e.pointerType==='touch'&&p.x<innerWidth*.39&&!stick){
   stick=p;joystick.style.left=p.x+'px';joystick.style.top=p.y+'px'
  }else if(!drag)drag=p
 })
 on(field,'pointermove',e=>{
  if(paused||coffeeTime)return
  if(ready()&&(press===e.pointerId||press==null&&e.pointerType==='mouse')){
   station.pointer('move',getRay(e));return
  }
  const p=stick?.id===e.pointerId?stick:drag?.id===e.pointerId?drag:null
  if(!p||phase!=='walk')return
  const x=e.clientX-p.x,y=e.clientY-p.y,d=Math.hypot(x,y)
  if(!p.moved&&d<5)return
  p.moved=true
  if(me.path.length)me.stop()
  if(stick===p){
   me.strafe=x/Math.max(38,d);me.forward=-y/Math.max(38,d)
   joystick.hidden=false;joystick.firstChild.style.transform=`translate(${me.strafe*38}px,${-me.forward*38}px)`
  }else{
   const f=2.58*me.zoom/Math.min(1040,innerHeight)
   me.turn(x*f,y*f);p.x=e.clientX;p.y=e.clientY
  }
 })
 function up(e){
  const ok=e.type==='pointerup'&&!paused
  if(press===e.pointerId){
   press=null
   if(ready())station.pointer(ok?'up':'cancel',getRay(e))
   return
  }
  const p=e.pointerId===stick?.id?stick:e.pointerId===drag?.id?drag:null
  if(!p)return
  if(p===stick){stick=null;me.strafe=me.forward=0;joystick.hidden=true}
  else drag=null
  if(ok&&!p.moved&&phase==='walk'&&!coffeeTime)click(e)
 }
 for(const event of ['pointerup','pointercancel','lostpointercapture'])on(field,event,up)
function waypoint(){
  const cabin=!station&&inCab(),p=cabin?plate[goal]:point()
  const d=Math.hypot(me.x-p[0],me.z-p[2])
  vec.set(...p).applyMatrix4(camera.matrixWorldInverse)
  const behind=vec.z>=-.12,left=vec.x<0
  vec.applyMatrix4(camera.projectionMatrix)
  const gutter=Math.min(105,innerWidth*.28)
  const x=behind?(left?0:innerWidth):(1+vec.x)*innerWidth*.5
  const y=behind?innerHeight*.54:(1-vec.y)*innerHeight*.5
  const label=station?names[step]:cabin?'按 '+goal:'电梯 · '+goal
  const edge=x<gutter?-1:x>innerWidth-gutter?1:0
  pin.style.left=clamp(x,gutter,innerWidth-gutter)+'px'
  pin.style.top=clamp(y,Math.min(193,innerHeight*.46),innerHeight-101)+'px'
  set(pin.firstChild,(edge<0?'‹　':'')+label+(cabin?'':'　'+d.toFixed(1)+' m')+(edge>0?'　›':''))
 }
 function hud(){
  const seconds=Math.max(0,Math.ceil(time)),walk=phase==='walk',cabin=inCab(),moving=me.path.length>0
  if(seconds!==lastSec){
   lastSec=seconds
   set(watch,pad(Math.floor(seconds/60))+':'+pad(seconds%60))
   watch.classList.toggle('low',seconds<=30)
   if(seconds<=10&&!paused)sound('tick')
  }
  host.dataset.walking=String(moving);host.dataset.cabin=String(cabin)
  host.dataset.ready=String(ready())
  set(location,phase==='ride'?'专梯':floor+'　'+floors[floor])
  signal.hidden=t>=toastEnd||phase==='focus'
  pin.hidden=!walk||!!coffeeTime||moving
  cold.hidden=!walk||!canCool()||moving
  drink.hidden=!walk||!canCoffee()||moving
  if(!pin.hidden)waypoint()
  const title=station?names[step]:'前往 '+goal+'　'+names[step]
  set(task,title)
  const movingCab=phase==='ride'
  set(tip,phase==='focus'?keys[step]:movingCab?'':'WASD 移动　拖动环视　点击地面行走')
  const help=phase==='focus'?station.hint():movingCab?goal+'　'+floors[goal]+'　·　'+beats[s.step][2]
    :coffeeTime?'正在萃取双份浓缩…':moving?'行走中　·　拖动视角可接管'
    :cabin&&!station?'按下轿厢内的 '+goal+' 键':station?'点击金色标记走近设备':'乘电梯去 '+goal+' '+floors[goal]
  set(guide,help)
  action.hidden=movingCab||!!coffeeTime||!!station?.running
  const act=phase==='focus'?'退后':moving?'停止':station?(loc(station.approach,me.x,me.z)<.92?'操作':'走近'):cabin?'按 '+goal:'去电梯'
  if(action.dataset.act!==act){
   action.dataset.act=act
   action.innerHTML=`<kbd>${phase==='focus'?'Esc':'E'}</kbd>${act}`
  }
 }
 function update(dt){
  t+=dt
  if(phase==='ride'){
   const progress=trip(dt);door=progress.door
   if(progress.arrived){
    mode('walk');trip=null
    walkTo([0,-1.79],point())
   }
  }else if(phase==='walk'){
   const near=me.z>-.86||me.z>-2.87&&Math.abs(me.x)<1.73
   if(near!==atDoor){atDoor=near;if(door===0||door===1)sound('slide')}
   door=clamp(door+(near?1:-1)*dt*1.24,0,1)
   me.tick(space,dt,door,()=>sound('step',floor==='B3'||inCab()))
   if(coffeeTime&&t>=coffeeTime){
    coffeeTime=0;s={...s,coffee:true}
    tell('双份浓缩　·　B3 每组 GPU 的抢卡时间延长 50%')
    sound('rank')
   }
  }else if(ready())station.tick(t,dt)
  if(closed)return
  lift.open(door)
  fan(floor==='B3'?(me.z>-.8?door*.19:.28+Math.min(.72,-me.z*.021)):0)
  space.update(t,dt,s.company)
 }
 function frame(seconds){
  if(!paused){
   time-=seconds
   if(time<=0){miss(station?.running?{...s,cash:s.cash-coolingFee}:s);return}
   // Keep walking speed stable on slower devices while avoiding tunnelling.
   let left=Math.min(.45,seconds)
   while(left>0&&!closed){
    const dt=Math.min(left,.085)
    update(dt);left-=dt
   }
  }
  if(closed)return
  if(phase==='focus'){
   const shot=station.view(camera.aspect)
   camera.position.set(...shot.eye);camera.lookAt(...shot.look);camera.fov=shot.fov
  }else me.positionCamera(61+26*clamp(1.33-camera.aspect,0,1),phase!=='walk')
  if(blend){
   const a=1-smoothstep(t-blend.start,0,.49)
   camera.position.lerp(blend.eye,a);camera.quaternion.slerp(blend.orientation,a)
   camera.fov=lerp(camera.fov,blend.fov,a)
   if(a===0)blend=null
  }
  camera.updateProjectionMatrix();camera.updateMatrixWorld()
  hud()
  return {space,floor}
 }
 function destroy(){
  closed=true;ctrl.abort();resetInput();me.stop()
  cleanupFloor();fan(0);delete office.scene.userData.rushBoard
 }
 mode('walk');mission()
 if(newStart){
  dock('36F')
  Object.assign(me,{x:-2.842,y:1.64,z:-5.195})
  me.look([-1.47,1.3,-9.6])
 }else{
  dock('8F')
  const [x,z]=station.approach
  Object.assign(me,{x,z,y:1.64+space.height(x,z)})
  me.look(station.point);focus();blend=null
 }
 return {command,frame,destroy,key,back(){if(phase!=='focus'||station.running)return false;leave();return true},
   pause(flag){paused=flag;resetInput();if(flag)fan(0)}}
}
