// Two rack-mounted instruments. Dimensions and pointer coordinates are in metres.
// +Z in each instrument faces the centre aisle. Only the LCD and legends use ink.
import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {halo} from './datacenter-mats.js'

const amber=0xffaf43, mint=0x49ffc4, blue=0x72caff, fault=0xff513a
const gold='#ffc676', green='#89ffda', white='#f4fbff', red='#ff8262'
const clamp=T.MathUtils.clamp
const vector=(x,y,z)=>new T.Vector3(x,y,z)
const led=c=>new T.MeshBasicMaterial({color:c})
const light=(m,color,gain=1)=>m.color.setHex(color).multiplyScalar(gain)
const plain=(color,metalness=.35,roughness=.37)=>new T.MeshStandardMaterial({color,metalness,roughness})
const font='"PingFang SC","Microsoft YaHei",Arial,sans-serif'

function instrument(space,side,z){
 const root=new T.Group()
 root.name=side<0?'A1 / GPU link':'B1 / load balancer'
 root.position.set(side*2.174,2.216,z)
 root.rotation.y=-side*Math.PI/2
 space.scene.add(root)
 const body=plain(0x455566,.39,.43),black=plain(0x0a121a,.14,.5),alloy=plain(0xaabcc8,.71,.27)
 const rubber=plain(0x1d2935,.13,.46),orange=plain(0xe7882e,.28,.32),brass=plain(0xcf8746,.68,.32)
 const frost=led(0xb6deef),status=led(amber)
 const dims=new T.Matrix4(),sections=new Map()
 function group(x,y,z){
  const g=new T.Group()
  root.add(g);g.position.set(x,y,z)
  return g
 }
 // Merge hardware that shares a finish and moves together, including the bolts.
 function add(g,m,x,y,z,parent=root,rx=0,ry=0,rz=0){
  dims.makeRotationFromEuler(new T.Euler(rx,ry,rz))
  dims.setPosition(x,y,z)
  g.applyMatrix4(dims)
  const key=parent.id+':'+m.id
  if(!sections.has(key))sections.set(key,{parent,m,parts:[]})
  sections.get(key).parts.push(g)
 }
 function box(x,y,z,w,h,d,m,r=0,parent=root,rz=0){
  add(r?new RoundedBoxGeometry(w,h,d,1,r):new T.BoxGeometry(w,h,d),m,x,y,z,parent,0,0,rz)
 }
 function disk(x,y,z,r,h,m,parent=root,n=36){
  add(new T.CylinderGeometry(r,r,h,n),m,x,y,z,parent,Math.PI/2)
 }
 function ring(x,y,z,r,t,m,parent=root){
  add(new T.TorusGeometry(r,t,8,54),m,x,y,z,parent)
 }
 function bolt(x,y,z){
  disk(x,y,z,.013,.008,black,root,12)
  disk(x,y,z+.005,.009,.007,alloy,root,6)
  box(x,y,z+.009,.011,.002,.001,black,0,root,.7)
 }
 function panel(x,y,z,w,h,W,H,parent=root){
  const canvas=document.createElement('canvas')
  canvas.width=W;canvas.height=H
  const p=canvas.getContext('2d')
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
  const mat=new T.MeshBasicMaterial({map,transparent:true,depthWrite:false})
  add(new T.PlaneGeometry(w,h),mat,x,y,z,parent)
  function txt(str,x,y,size,color=white,align='center',weight=660){
   p.fillStyle=color;p.font=weight+' '+size+'px '+font
   p.textAlign=align;p.textBaseline='middle';p.fillText(str,x,y)
  }
  return {p,txt,mat,update(){map.needsUpdate=true}}
 }
 function glow(x,y,z,w,h,color){
  const m=halo()
  m.color.setHex(color)
  add(new T.PlaneGeometry(w,h),m,x,y,z)
  return m
 }
 function finish(){
  for(const {parent,m,parts} of sections.values()){
   const g=parts.length===1?parts[0]:mergeGeometries(parts.map(p=>p.index?p.toNonIndexed():p))
   const mesh=new T.Mesh(g,m)
   mesh.name=parent.name||root.name
   parent.add(mesh)
  }
  sections.clear()
  root.updateMatrixWorld(true)
 }
 function destroy(){
  root.removeFromParent()
  const materials=new Set()
  root.traverse(o=>{if(o.isMesh){o.geometry.dispose();materials.add(o.material)}})
  for(const m of materials){m.map?.dispose();m.dispose()}
 }
 const point=root.position.toArray(),approach=[side*.94,z]
 const world=(x,y,z)=>root.localToWorld(vector(x,y,z)).toArray()
 function view(aspect){
  // Keep the switch faces clear of the raised handrail, even in portrait.
  const h=Math.max(1.145,1.68/aspect,Math.min(1.51,aspect-.815))
  const d=Math.max(1.218,h*.699),e=.27+Math.min(.23,(d-1.218)*.21)
  const eye=world(-.055,e,d),look=world(0,-.032,.05)
  return {eye,look,fov:T.MathUtils.radToDeg(2*Math.atan(h/2/Math.hypot(d-.075,e)))}
 }
 const input=new T.Ray(),hit=new T.Vector3(),plane=new T.Plane(vector(0,0,1))
 const inverse=new T.Matrix4()
 function locate(ray,depth){
  if(!ray)return null
  root.updateWorldMatrix(true,false)
  plane.constant=-depth
  input.copy(ray).applyMatrix4(inverse.copy(root.matrixWorld).invert())
  return input.intersectPlane(plane,hit)
 }

 // Stacked gasket, folded metal case and inset cast face.
 box(0,0,-.099,1.461,.732,.181,black,.036)
 box(0,0,-.048,1.439,.704,.183,body,.029)
 box(0,0,.035,1.387,.663,.031,black,.013)
 box(0,0,.046,1.366,.645,.022,rubber,.009)
 for(const a of [-1,1]){
  box(a*.693,0,.045,.037,.616,.032,alloy,.008)
  for(const b of [-1,1]){
   bolt(a*.693,b*.276,.063)
   box(a*.705,b*.315,-.038,.048,.081,.21,orange,.009)
  }
  for(let i=0;i<10;i++)box(a*.646,.09+i*.022,.058,.034,.009,.005,black,.002)
  // Looped, armoured power feeds disappear into the underlying rack rails.
  for(let i=0;i<3;i++){
   const x=a*(.43+.069*i)
   add(new T.CylinderGeometry(.029,.029,.066,12),alloy,x,-.369,-.047)
   for(let k=0;k<3;k++)add(new T.CylinderGeometry(.03,.03,.009,12),black,x,-.359-k*.017,-.047)
   const spline=new T.CatmullRomCurve3([vector(x,-.395,-.047),vector(x,-.534,-.047),
    vector(x+a*.063,-.69-i*.035,-.071),vector(x+a*.067,-.856-i*.061,-.2)])
   add(new T.TubeGeometry(spline,16,.02,9),[black,brass,black][i],0,0,0)
  }
 }
 box(0,.192,.06,1.208,.232,.038,body,.014)
 box(0,.192,.077,1.183,.212,.02,black,.009)
 const screen=panel(0,.192,.088,1.153,.187,1400,228)
 const {p,txt}=screen
 function display(draw){
  p.fillStyle='#06151f';p.fillRect(0,0,1400,228)
  const gradient=p.createLinearGradient(0,0,0,228)
  gradient.addColorStop(0,'#58859448');gradient.addColorStop(.44,'#0b41621f');gradient.addColorStop(1,'#19517540')
  p.fillStyle=gradient;p.fillRect(0,0,1400,228)
  draw(p,txt)
  p.fillStyle='#0c162919'
  for(let y=3;y<228;y+=5)p.fillRect(0,y,1400,1)
  screen.update()
 }
 box(0,.35,-.018,1.184,.042,.16,black,.01)
 box(0,.358,.064,1.122,.016,.009,status,.003)
 const rim=glow(0,.353,.08,1.67,.165,amber)
 const spill=new T.PointLight(0xc7e4ff,1.17,2.2,2)
 spill.position.set(-.22,.45,.72)
 const flash=new T.PointLight(amber,.11,1.56,2)
 flash.position.set(0,.18,.38)
 root.add(spill,flash)
 function signal(color,intensity,x=0){
  light(status,color,2.2)
  rim.color.setHex(color)
  flash.color.setHex(color)
  flash.position.x=x
  flash.intensity=intensity
 }
 return {point,approach,view,locate,destroy,finish,group,add,box,bolt,disk,ring,glow,panel,display,signal,
   black,body,alloy,rubber,orange,brass,frost}
}

const groups=['A','B','C']
const pitch=.414
const gpuOrder=[[1,0,2],[2,1,0],[0,2,1]]

export function createGPU({space,state={},sound=()=>{},done}){
 const unit=instrument(space,-1,-5.98)
 const {box,group,panel,disk,bolt,glow,black,body,alloy,rubber}=unit
 const slots=groups.map((name,i)=>{
  const x=(i-1)*pitch
  const lamp=led(0x18313d),plastic=plain(0x394958,.12,.3),focus=led(0x193040)
  const axis=group(x,-.127,.097),grip=group(x,-.195,.2)
  const bloom=glow(x,.026,.104,.384,.11,amber)
  box(x,-.12,.06,.383,.36,.033,body,.012)
  box(x,-.12,.076,.354,.343,.021,black,.008)
  box(x,-.125,.087,.275,.289,.009,rubber,.004)
  for(const side of [-1,1]){
   const u=x+side*.155
   box(u,-.12,.112,.036,.257,.079,alloy,.013)
   box(u,-.12,.15,.032,.222,.021,body,.007)
   bolt(u,.029,.094)
   bolt(u,-.269,.094)
   box(x+side*.081,-.127,.095,.049,.215,.023,black,.009)
   disk(x+side*.081,-.127,.116,.034,.032,alloy)
   box(side*.081,0,.062,.032,.036,.128,alloy,.009,axis)
   for(let j=0;j<3;j++)box(side*(.092-.01*j),0,.037,.004,.056,.006,black,.001,grip)
  }
  box(x,.029,.096,.218,.022,.011,lamp,.004)
  box(x,-.272,.094,.114,.009,.006,focus)
  box(0,0,0,.249,.103,.076,black,.016,grip)
  box(0,0,.018,.232,.093,.054,plastic,.012,grip)
  for(const a of [-1,1])for(let k=0;k<3;k++)box(a*(.068+.011*k),0,.046,.003,.049,.004,black,0,grip)
  const face=panel(0,0,.047,.125,.08,240,154,grip)
  face.txt(name,120,82,126,'white','center',760)
  face.update()
  return {x,lamp,plastic,focus,bloom,axis,grip,face:face.mat,angle:.623,state:'open'}
 })
 unit.finish()
 const order=gpuOrder[state.rival]||gpuOrder[0]
 const limits=[5,4.4,3.8].map(t=>state.coffee?t*1.5:t)
 let round=0,hits=0,selected=-1,clock=0,delay=0,outcome='',ended=false,lastTime=-1
 const target=()=>order[round]
 function sync(){
  const current=target()
  for(const [i,s] of slots.entries()){
   const active=i===current&&!outcome
   const color=active?amber:s.state==='on'?mint:s.state==='lost'?fault:0x344556
   const on=active||s.state!=='open'
   light(s.lamp,color,on?2.4:.39)
   light(s.focus,i===selected?0xf5ffff:0x314456,i===selected?1.7:.8)
   s.plastic.color.setHex(color)
   s.plastic.emissive.setHex(color).multiplyScalar(active?.86:s.state==='on'?.27:.065)
   s.face.color.setHex(on?0x0d1d24:0xa7c2d6)
   s.bloom.color.setHex(color)
   s.bloom.opacity=on?.48:0
  }
  unit.signal(outcome?(outcome==='hit'?mint:fault):amber,.19,slots[current].x)
  lastTime=-1
 }
 function paint(){
  const remaining=Math.ceil(Math.max(0,limits[round]-clock)*10)
  if(remaining===lastTime)return
  lastTime=remaining
  const win=outcome==='hit'
  const name=groups[target()],color=!outcome?gold:win?green:red
  const text=!outcome?'接通 '+name+' 组':win?'已接通   智能 +2':outcome==='timeout'?'超时   '+name+' 组离线':'接错   '+name+' 组离线'
  unit.display((p,txt)=>{
   txt('GPU  /  '+(round+1)+' OF 3',50,56,39,'#9db6c7','left')
   txt('已接入 '+hits+' 组',50,137,48,white,'left')
   p.fillStyle='#3e5869';p.fillRect(367,37,2,124)
   txt(text,749,99,outcome?75:89,color)
   txt(outcome?(round===2?'完成':'下一组'):(remaining/10).toFixed(1)+'s',1346,102,60,white,'right')
   const lit=outcome?(win?48:0):Math.ceil(remaining/(10*limits[round])*48)
   for(let n=0;n<48;n++){
    p.fillStyle=n<lit?color:'#284454'
    p.fillRect(49+n*27.2,192,22,11)
   }
  })
 }
 function press(index){
  if(ended||outcome)return
  if(index!==-1&&slots[index].state!=='open'){sound('tap');return}
  const right=index===target()
  outcome=right?'hit':index===-1?'timeout':'wrong'
  if(right)hits++
  slots[target()].state=right?'on':'lost'
  selected=index
  delay=0
  sync();paint()
  sound(right?'rank':'drop')
 }
 function pointer(type,ray){
  if(type!=='down'||ended||outcome)return
  const p=unit.locate(ray,.207)
  if(!p||Math.abs(p.x)>.63||p.y>.075||p.y<-.325)return
  press(Math.round(p.x/pitch)+1)
 }
 function key(key){
  if(ended||outcome)return
  if(['1','2','3','a','b','c'].includes(key)){
   press('123abc'.indexOf(key)%3)
  }else if(key==='arrowright'||key==='arrowleft'){
   const right=key==='arrowright'
   selected=selected===-1?(right?0:2):(selected+(right?1:2))%3
   sync();sound('tap')
  }else if((key==='e'||key==='enter'||key===' ')&&selected>=0)press(selected)
 }
 function tick(t,dt){
  if(ended)return
  if(!outcome){
   clock+=dt
   if(clock>=limits[round])press(-1)
   else{
    const g=slots[target()]
    const pulse=.5+.5*Math.cos(9.4*clock)
    g.bloom.opacity=.37+.57*pulse
    g.plastic.emissiveIntensity=.72+.64*pulse
    unit.signal(amber,.09+.13*pulse,g.x)
    paint()
   }
  }else{
   delay+=dt
   const pulse=Math.exp(-delay*4.8)
   unit.signal(outcome==='hit'?mint:fault,.08+.92*pulse,slots[target()].x)
   if(delay>=(round===2?1.08:.79)){
    if(round===2){ended=true;done(hits);return}
    round++;clock=0;outcome='';selected=-1
    sync();paint();sound('tick')
   }
  }
  for(const [i,s] of slots.entries()){
   const attempted=outcome==='wrong'&&i===selected&&delay<.16
   const goal=s.state==='on'?-.623:attempted?.04:.623
   s.angle=T.MathUtils.damp(s.angle,goal,19,dt)
   s.axis.rotation.x=s.angle
   s.grip.position.y=-.127-.125*Math.sin(s.angle)
   s.grip.position.z=.097+.125*Math.cos(s.angle)
  }
 }
 function hint(){
  if(outcome==='hit')return '接通成功 · 智能 +2'
  if(outcome)return (outcome==='timeout'?'超时':'开关不匹配')+' · '+groups[target()]+' 组未接通'
  return '按下亮橙灯的开关 · 每组智能 +2'
 }
 sync();paint()
 return {point:unit.point,approach:unit.approach,view:unit.view,pointer,key,tick,hint,
  destroy(){ended=true;unit.destroy()}}
}

const plans=[
 {label:'全力训练',count:1024,boost:7,users:'−18',cost:'4.2 亿'},
 {label:'均衡调度',count:512,boost:4,users:'不变',cost:'2.2 亿'},
 {label:'优先服务',count:128,boost:1,users:'+14',cost:'0'}
]

export function createTrain({space,state={},sound=()=>{},done}){
 const unit=instrument(space,1,-9.38)
 const {box,group,panel,disk,bolt,ring,glow,black,body,alloy,orange,brass,rubber,frost}=unit
 const centre=-.158,step=.338,control=.484
 const train=group(0,-.26,.104),service=group(0,-.26,.104)
 const handle=group(centre,-.133,.113),button=group(control,-.126,.125)
 const trainLed=led(amber),serviceLed=led(mint),runLed=led(mint)
 const lamps=[],labels=[]
 box(centre,-.12,.06,.997,.36,.034,body,.012)
 box(centre,-.12,.078,.975,.336,.019,rubber,.008)
 box(centre,-.129,.09,.89,.091,.018,black,.007)
 box(centre,-.129,.104,.812,.028,.018,alloy,.005)
 box(centre,-.132,.111,.804,.016,.012,black,.003)
 box(centre,-.121,.115,.793,.005,.007,brass)
 for(const a of [-1,1]){
  for(const b of [-1,1])bolt(centre+a*.464,-.12+b*.143,.092)
  box(centre+a*.428,-.13,.105,.02,.079,.039,alloy,.006)
 }
 for(let i=0;i<33;i++){
  const h=i%8===0?.034:i%4===0?.022:.012
  box(centre+step*(i/16-1),-.059,.092,.0035,h,.004,i%8?body:alloy)
 }
 for(const [i,plan] of plans.entries()){
  const x=centre+step*(i-1),lamp=led(0x364a55)
  const label=panel(x,.013,.09,.248,.055,496,110)
  label.txt(plan.label,248,58,77);label.update()
  labels.push(label.mat);lamps.push(lamp)
  box(x,-.044,.097,.084,.009,.009,lamp,.002)
  box(x,-.199,.096,.012,.03,.018,black,.003)
 }
 // Raised rubber ribs and an enamelled indicator line move with the carriage.
 box(0,0,0,.151,.121,.037,black,.009,handle)
 box(0,0,.035,.137,.123,.071,alloy,.009,handle)
 box(0,0,.072,.121,.106,.057,orange,.011,handle)
 for(const a of [-1,1])for(let k=0;k<3;k++)box(a*(.024+k*.012),0,.099,.005,.077,.008,black,.002,handle)
 box(0,0,.101,.013,.105,.005,black,.002,handle)
 box(0,0,.104,.004,.101,.004,frost,0,handle)
 box(centre,-.26,.093,.88,.042,.017,black,.005)
 box(0,0,0,1,.019,.006,trainLed,0,train)
 box(0,0,0,1,.019,.006,serviceLed,0,service)
 for(let i=1;i<32;i++)box(centre+.856*(i/32-.5),-.26,.108,.004,.022,.004,black)
 // Separate positive-action switch with a fixed chrome bezel.
 disk(control,-.126,.077,.174,.045,black)
 disk(control,-.126,.098,.159,.057,alloy)
 ring(control,-.126,.122,.145,.009,brass)
 disk(control,-.126,.127,.132,.022,black)
 ring(control,-.126,.14,.119,.007,runLed)
 disk(0,0,.02,.108,.059,rubber,button)
 disk(0,0,.048,.1,.033,runLed,button)
 ring(0,0,.059,.096,.005,runLed,button)
 const face=panel(0,0,.065,.161,.079,322,158,button)
 face.txt('执行',161,81,126,'#072e26');face.update()
 const bloom=glow(control,-.126,.152,.55,.53,mint)
 bloom.opacity=.36
 unit.finish()

 let selected=1,position=1,destination=1,drag=false,shift=0,applied=false,ended=false,elapsed=0
 const snap=value=>clamp(Math.round(value),0,2)
 function paint(){
  const plan=plans[selected]
  for(let i=0;i<3;i++){
   light(lamps[i],i===selected?amber:0x384853,i===selected?2.6:.56)
   light(labels[i],i===selected?amber:0xb4ccd4,i===selected?1.65:1)
  }
  unit.display((p,txt)=>{
   const running=applied?'已执行':'调度预览'
   txt(running,47,55,43,applied?green:'#bfd5e2','left')
   txt('训练  '+plan.count+'  张',626,60,61,gold)
   txt('服务  '+(1024-plan.count)+'  张',1131,60,61,green)
   p.fillStyle='#356170';p.fillRect(46,117,1308,2)
   txt('智能 +'+plan.boost,48,174,50,white,'left')
   txt('满意度 '+plan.users,574,174,50,selected===0?red:green)
   txt('支出 '+plan.cost+' 美元',1352,174,50,white,'right')
  })
 }
 function layout(){
  handle.position.x=centre+(position-1)*step
  const share=position<=1?1-position*.5:.5-(position-1)*.375
  train.scale.x=Math.max(.001,.856*share)
  service.scale.x=Math.max(.001,.856*(1-share))
  train.position.x=centre-.428+train.scale.x/2
  service.position.x=centre+.428-service.scale.x/2
  service.visible=share<.999
 }
 function select(value){
  destination=clamp(value,0,2)
  if(drag){position=destination;layout()}
  const id=snap(destination)
  if(id===selected)return
  selected=id;paint();sound('tick')
 }
 function execute(){
  if(applied||ended)return
  applied=true;drag=false;destination=selected
  paint();sound('train')
 }
 function pointer(type,ray){
  if(applied||ended)return
  if(type==='up'||type==='cancel'){
   if(drag){
    drag=false
    destination=selected
    sound('tap')
   }
   return
  }
  const p=unit.locate(ray,.19)
  if(!p)return
  if(type==='down'){
   if(Math.hypot(p.x-control,p.y+.126)<=.174){execute();return}
   if(Math.abs(p.x-centre)>.499||p.y>.079||p.y<-.31)return
   drag=true
   const grip=Math.abs(p.x-handle.position.x)<.086&&Math.abs(p.y+.13)<.094
   shift=grip?p.x-handle.position.x:0
   sound('tap')
  }
  if(drag)select(1+(p.x-shift-centre)/step)
 }
 function key(key){
  if(applied||ended)return
  if(key==='arrowleft'||key==='a')select(selected-1)
  if(key==='arrowright'||key==='d')select(selected+1)
  if(['1','2','3'].includes(key))select(+key-1)
  if(['e','enter',' '].includes(key))execute()
 }
 function tick(t,dt){
  if(ended)return
  if(!drag){
   position=T.MathUtils.damp(position,destination,19,dt)
   layout()
  }
  if(applied){
   elapsed+=dt
   button.position.z=.125-.037*Math.sin(Math.min(1,elapsed/.35)*Math.PI)
   unit.signal(mint,.12+Math.exp(-elapsed*4.9)*.98)
   bloom.opacity=.4+Math.exp(-elapsed*4)*.6
   if(elapsed>=.83){ended=true;done(selected)}
  }else{
   unit.signal(selected===0?amber:selected===1?blue:mint,.13,handle.position.x)
   light(runLed,mint,1.03+.17*Math.cos(t*5))
  }
 }
 function hint(){
  if(applied)return '已执行 · '+plans[selected].label
  return '拖动推杆分配 1,024 张机动卡，再按「执行」'
 }
 layout();paint()
 unit.signal(blue,.14)
 return {point:unit.point,approach:unit.approach,view:unit.view,pointer,key,tick,hint,
  destroy(){ended=true;unit.destroy()}}
}
