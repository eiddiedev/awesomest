// B3, below the extract fan. The gauge, needle and illuminated pushbutton
// share one local coordinate system. Only the printed scales use textures.
import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {halo,patina} from './datacenter-mats.js'

const amber=0xffac38, mint=0x52ffc3, red=0xff4932, frost=0x71eaff
const cx=-.357, cy=0, bx=.356, by=-.165, buttonZ=.202
const waves=[
 {start:.51,end:.78,sweep:1.87},
 {start:.22,end:.47,sweep:1.69,reverse:true},
 {start:.43,end:.66,sweep:1.52}
]
const timeout=3.55,lead=.23
const toAngle=value=>(value-.5)*Math.PI*1.21
const v=(x,y,z)=>new T.Vector3(x,y,z)
const metal=(color,metalness=.47,roughness=.34)=>new T.MeshStandardMaterial({color,metalness,roughness})
const led=color=>new T.MeshBasicMaterial({color})
const tint=(m,color,power=1)=>m.color.setHex(color).multiplyScalar(power)
const font='"PingFang SC","Microsoft YaHei",Arial,sans-serif'

function print(w,h,alpha=false){
 const canvas=document.createElement('canvas')
 canvas.width=w;canvas.height=h
 const p=canvas.getContext('2d')
 const map=new T.CanvasTexture(canvas)
 map.colorSpace=T.SRGBColorSpace
 map.anisotropy=4
 const mat=new T.MeshBasicMaterial({map,transparent:alpha,depthWrite:!alpha})
 const txt=(value,x,y,size,color='#f3faff',weight=650)=>{
  p.font=weight+' '+size+'px '+font
  p.textBaseline='middle';p.textAlign='center';p.fillStyle=color
  p.fillText(value,x,y)
 }
 return {p,txt,mat,refresh(){map.needsUpdate=true}}
}

// The printed dial is static. Only redraw it when the target sector changes.
function scale(surface,round){
 const {p,txt,refresh}=surface
 const {start,end}=waves[round]
 const arc=(a,b,r,w,color)=>{
  p.beginPath()
  p.arc(500,500,r,toAngle(a)-Math.PI/2,toAngle(b)-Math.PI/2)
  p.lineWidth=w;p.strokeStyle=color;p.stroke()
 }
 const gradient=p.createRadialGradient(563,725,150,500,500,506)
 gradient.addColorStop(0,'#192736');gradient.addColorStop(.7,'#0e1f2e');gradient.addColorStop(1,'#05121c')
 p.fillStyle=gradient;p.fillRect(0,0,1000,1000)
 arc(0,1,395,98,'#334455')
 arc(.91,1,395,98,'#a23e31')
 arc(start,end,394,144,'#5bffb9')
 arc(start,end,475,9,'#86ffdd')
 for(let i=0;i<=50;i++){
  const value=i/50,angle=toAngle(value),a=Math.sin(angle),b=-Math.cos(angle)
  const long=i%5===0,r=long?350:395
  p.strokeStyle=value>=start&&value<=end?'#063b30':'#e0e8e6'
  p.beginPath();p.moveTo(500+a*r,500+b*r)
  p.lineTo(500+a*444,500+b*444)
  p.lineWidth=long?9:4;p.stroke()
  if(long)txt(String(i/5),500+a*294,500+b*294,54,'#e5eeec',550)
 }
 for(const value of [start,end]){
  p.save();p.translate(500,500);p.rotate(toAngle(value))
  p.fillStyle='#ccffe9';p.fillRect(-5,-478,10,149)
  p.restore()
 }
 txt('BAR',500,326,37,'#a4bdce')
 refresh()
}

export function createCooling({space,sound=()=>{},done}){
 const point=[0,1.34,-33.04],approach=[0,-31.5]
 const root=new T.Group()
 root.name='B3 · Liquid cooling'
 root.position.set(...point)
 space.scene.add(root)

 const casing=patina(true),bronze=metal(0xce7a36,.59,.32),steel=metal(0x8299a8,.61,.29)
 casing.color.setHex(0x31606a)
 const rubber=metal(0x09141f,.08,.51),edge=metal(0x3b4a56),nickel=metal(0xdceae7,.68,.22)
 const signal=led(amber),buttonLight=led(amber),fluid=led(frost),orange=led(0xff8133)
 const needle=new T.Group(),button=new T.Group(),beads=new T.Group()
 root.add(needle,button,beads)
 needle.position.set(cx,cy,.145)
 button.position.set(bx,by,.15)

 const batches=new Map()
 function part(g,m,x,y,z,parent=root,rx=0,rz=0){
  const key=parent.id+'-'+m.id
  if(!batches.has(key))batches.set(key,{parent,m,parts:[]})
  if(rx)g.rotateX(rx)
  if(rz)g.rotateZ(rz)
  g.translate(x,y,z)
  batches.get(key).parts.push(g)
 }
 function box(x,y,z,w,h,d,m,r=0,parent=root){
  part(r?new RoundedBoxGeometry(w,h,d,1,r):new T.BoxGeometry(w,h,d),m,x,y,z,parent)
 }
 function drum(x,y,z,r,d,m,parent=root,n=64){
  part(new T.CylinderGeometry(r,r,d,n),m,x,y,z,parent,Math.PI/2)
 }
 const ring=(x,y,z,r,t,m)=>part(new T.TorusGeometry(r,t,8,76),m,x,y,z)
 function tube(x,y,z,r,h,m,parent=root){
  part(new T.CylinderGeometry(r,r,h,16),m,x,y,z,parent)
 }
 function plane(x,y,z,w,h,m,parent=root){
  part(new T.PlaneGeometry(w,h),m,x,y,z,parent)
 }
 function flare(x,y,z,w,h,color){
  const m=halo()
  tint(m,color)
  plane(x,y,z,w,h,m)
  return m
 }
 function bolt(x,y,z){
  drum(x,y,z,.016,.008,rubber,root,14)
  drum(x,y,z+.006,.011,.012,nickel,root,6)
  box(x,y,z+.013,.013,.002,.001,edge)
 }

 // Skid and two supply risers with transparent sight tubes and brass collars.
 box(0,-1.266,-.106,1.56,.144,.401,rubber,.022)
 box(0,-.806,-.102,1.11,.853,.318,edge,.024)
 box(0,-.819,.06,1.026,.754,.058,casing,.018)
 for(let i=0;i<11;i++){
  box(0,-.62-i*.044,.091,.827,.024,.013,rubber,.003)
  box(0,-.611-i*.044,.099,.827,.003,.009,steel)
 }
 for(const side of [-1,1]){
  const X=side*.858
  tube(X,-.956,-.051,.079,.695,bronze)
  const elbow=new T.CatmullRomCurve3([
   v(X,-.68,-.051),v(X,-.384,-.051),v(X,-.268,-.051),v(X-side*.057,-.231,-.051),v(side*.691,-.231,-.051)
  ])
  part(new T.TubeGeometry(elbow,14,.067,16),bronze,0,0,0)
  tube(X,.039,-.049,.053,.482,edge)
  tube(X,.039,-.019,.044,.473,fluid)
  for(let i=0;i<6;i++){
   const r=.005+.002*(i%3)
   part(new T.SphereGeometry(r,10,6),nickel,X+.008*side*Math.cos(i*3),.019+.066*(i-2.5),.023,beads)
  }
  for(const y of [-1.099,-.789,-.378,-.198,.281]){
   tube(X,y,-.05,.093,.098,steel)
   for(const a of [-1,1])tube(X,y+a*.036,-.05,.095,.012,rubber)
  }
  const bend=new T.CatmullRomCurve3([
   v(X,.277,-.051),v(X,.42,-.051),v(side*.789,.488,-.051),v(side*.572,.488,-.051),v(side*.565,.354,-.051)
  ])
  part(new T.TubeGeometry(bend,27,.055,14),bronze,0,0,0)
  tube(side*.564,.413,-.051,.073,.053,edge)
  box(side*.48,-.804,.095,.035,.698,.028,bronze,.005)
  for(let j=0;j<3;j++)bolt(side*.48,-.536-j*.277,.109)
  flare(X,.037,.045,.243,.668,frost).opacity=.49
 }
 box(0,0,-.097,1.531,.837,.286,rubber,.049)
 box(0,0,-.046,1.509,.806,.226,casing,.037)
 box(0,0,.055,1.447,.756,.046,edge,.018)
 box(0,0,.075,1.426,.734,.024,rubber,.011)
 for(const i of [-1,1])for(const j of [-1,1])bolt(i*.722,j*.355,.07)
 box(0,.404,-.036,.88,.057,.147,rubber,.013)
 box(0,.419,.038,.817,.022,.014,signal,.004)
 const beacon=flare(0,.43,.087,1.28,.206,amber)
 const spill=new T.PointLight(0xd7eeff,1.45,2.42,2)
 spill.position.set(-.147,.679,.823)
 const flash=new T.PointLight(amber,.15,1.74,2)
 flash.position.set(.424,-.012,.521)
 root.add(spill,flash)

 // Deep, bolted bezel with a distinct mechanical pivot and counterweight.
 const dial=print(1000,1000)
 drum(cx,cy,.092,.363,.047,steel)
 ring(cx,cy,.124,.339,.022,bronze)
 ring(cx,cy,.13,.323,.009,nickel)
 ring(cx,cy,.122,.312,.012,rubber)
 part(new T.CircleGeometry(.309,96),dial.mat,cx,cy,.127)
 for(let i=0;i<8;i++){
  const a=Math.PI*.25*(i+.5)
  bolt(cx+.342*Math.sin(a),cy+.342*Math.cos(a),.139)
 }
 box(0,.113,-.008,.033,.329,.008,rubber,.004,needle)
 const hand=new T.Shape()
 hand.moveTo(-.016,-.04);hand.lineTo(.016,-.04);hand.lineTo(.005,.273);hand.lineTo(0,.296)
 hand.lineTo(-.005,.273);hand.closePath()
 part(new T.ExtrudeGeometry(hand,{depth:.006,bevelEnabled:false}),orange,0,0,0,needle)
 box(0,.121,.007,.004,.232,.003,led(0xffe1ac),0,needle)
 drum(0,-.061,0,.023,.017,steel,needle)
 drum(cx,cy,.151,.046,.031,bronze)
 drum(cx,cy,.175,.034,.021,rubber)
 drum(cx,cy,.189,.019,.011,nickel)

 // Digital readback and three illuminated latch indicators, one per sweep.
 const read=print(704,176)
 box(cx,-.15,.135,.361,.096,.014,steel,.006)
 plane(cx,-.15,.143,.35,.087,read.mat)
 const lamps=[]
 for(let i=0;i<3;i++){
  const x=cx+.082*(i-1),m=led(0x324557)
  drum(x,-.235,.137,.026,.017,edge)
  drum(x,-.235,.148,.019,.01,m)
  lamps.push(m)
 }

 const plate=print(1152,380)
 const {p,txt}=plate
 p.fillStyle='#0b2030';p.fillRect(0,0,1152,380)
 p.fillStyle='#32546a';p.fillRect(35,187,1082,3)
 txt('启用液冷合约 2.4 亿美元',576,103,96,'#ffcf81')
 txt('命中 2 次推理成本 $5 → $3',576,278,87,'#baf6e8')
 box(bx,.198,.091,.687,.267,.037,casing,.014)
 box(bx,.198,.109,.664,.239,.024,rubber,.007)
 plane(bx,.198,.124,.644,.214,plate.mat)
 for(const side of [-1,1]){
  for(let i=0;i<8;i++){
   const x=bx+side*.248
   box(x,-.061-i*.029,.089,.089,.013,.009,edge,.004)
  }
  bolt(bx+side*.301,-.316,.093)
  bolt(bx+side*.301,.021,.093)
 }
 drum(bx,by,.109,.182,.042,steel)
 ring(bx,by,.127,.167,.012,nickel)
 ring(bx,by,.139,.153,.009,bronze)
 drum(bx,by,.14,.144,.024,rubber)
 ring(bx,by,.155,.134,.007,signal)
 drum(0,0,.013,.12,.057,edge,button)
 drum(0,0,.042,.116,.032,buttonLight,button)
 const label=print(416,190,true)
 plane(0,0,.059,.186,.085,label.mat,button)
 const bloom=flare(bx,by,.161,.57,.58,amber)
 for(const {parent,m,parts} of batches.values()){
  const g=parts.length===1?parts[0]:mergeGeometries(parts.map(p=>p.index?p.toNonIndexed():p))
  parent.add(new T.Mesh(g,m))
 }
 batches.clear()
 root.updateMatrixWorld(true)

 let round=0,hits=0,age=0,active=false,ended=false,disposed=false
 let outcome='',lockedAt=0,cycle=0,pressTime=1,green=false,lastRead='',beat=0
 function buttonText(text){
  label.p.clearRect(0,0,416,190)
  label.txt(text,208,101,149,'#071923',750)
  label.refresh()
 }
 function readout(){
  const color=!outcome?'#e7f6ff':outcome==='hit'?'#8dffda':'#ff9179'
  const text=!active?'等待启用':outcome?
   (outcome==='hit'?'命中 ':outcome==='miss'?'错过 ':'超时 ')+hits+' / 3':
   (round+1)+' / 3   '+(Math.ceil((timeout-age)*10)/10).toFixed(1)+'s'
  if(lastRead===text)return
  lastRead=text
  read.p.fillStyle='#040d17';read.p.fillRect(0,0,704,176)
  read.txt(text,352,95,105,color)
  read.refresh()
 }
 function signalColor(color){
  tint(signal,color,2.19)
  tint(buttonLight,color,1.19)
  tint(bloom,color)
  tint(beacon,color)
  flash.color.setHex(color)
 }
 function sweep(){
  const wave=waves[round]
  const progress=Math.max(0,age-lead)/wave.sweep
  const phase=Math.abs(1-progress%2)
  const value=wave.reverse?phase:1-phase
  needle.rotation.z=-toAngle(value)
  const inside=value>=wave.start&&value<=wave.end
  if(inside&&!green)sound('tick')
  green=inside
  signalColor(green?mint:amber)
  tint(lamps[round],green?mint:amber,green?2:1)
  if(Math.floor(age/.48)>beat){
   beat=Math.floor(age/.48)
   if(!inside)sound('tap')
  }
  readout()
 }
 function startRound(){
  outcome='';beat=0;green=false
  scale(dial,round)
  buttonText('锁定')
  sweep()
 }
 function lock(expired){
  const hit=!expired&&green
  if(hit)hits++
  outcome=hit?'hit':expired?'timeout':'miss'
  lockedAt=age
  cycle=Math.max(3.36,lockedAt+1.02)
  const color=hit?mint:red
  tint(lamps[round],color,2.23)
  signalColor(color)
  buttonText(hit?'命中':expired?'超时':'错过')
  readout()
  sound(hit?'rank':'drop')
 }
 function press(){
  if(ended||outcome)return
  if(!active){
   active=true
   pressTime=age=0
   startRound();sound('train')
  }else if(age>=lead){
   pressTime=0
   lock(false)
  }
 }
 const touchRay=new T.Ray(),pushed=v(0,0,0)
 const touchPlane=new T.Plane(v(0,0,1),-buttonZ),inverse=new T.Matrix4()
 function pointer(type,ray){
  if(ended||type!=='down'||!ray)return
  root.updateWorldMatrix(true,false)
  touchRay.copy(ray).applyMatrix4(inverse.copy(root.matrixWorld).invert())
  if(touchRay.intersectPlane(touchPlane,pushed)&&Math.hypot(pushed.x-bx,pushed.y-by)<.188)press()
 }
 function key(k){
  if(['e',' ','space','enter'].includes(k))press()
 }
 function tick(t,dt){
  if(ended||!active)return
  // Only the host's focused play time advances the contract.
  pressTime+=dt
  age+=dt
  button.position.z=.15-.041*Math.sin(Math.min(1,pressTime/.29)*Math.PI)
  beads.position.y=(age*.21)%.066
  for(;;){
   if(!outcome&&age>=timeout){
    const current=age
    age=timeout
    sweep();lock(true)
    age=current
   }
   if(!outcome||age<cycle)break
   if(++round===waves.length){
    ended=true
    signalColor(hits>=2?mint:red)
    buttonText(hits>=2?'达标':'失败')
    done(hits)
    return
   }
   age-=cycle
   const carry=age
   age=0
   startRound()
   age=carry
   sound('news')
  }
  if(!outcome)sweep()
  const pulse=outcome?Math.exp(-(age-lockedAt)*3.27):green?.85:.17+.15*Math.cos(age*Math.PI/.24)
  flash.intensity=.1+.72*pulse
  beacon.opacity=.38+.62*pulse
  bloom.opacity=.25+.69*pulse
  tint(fluid,hits>=2?mint:frost,.77+hits*.23+pulse*.31)
 }
 function hint(){
  if(!active)return '按「启用」签约 · 花费 2.4 亿美元'
  if(outcome)return (outcome==='hit'?'压力锁定':outcome==='miss'?'错过绿区':'本轮超时')+' · 命中 '+hits+' / 3'
  return '指针进绿区时按「锁定」 · 命中 '+hits+' / 3'
 }
 function view(aspect){
  const height=Math.max(1.26,1.68/aspect,Math.min(1.6,aspect-.67))
  const d=Math.max(1.54,height*.69)
  return {eye:[-.04,1.57,point[2]+d],look:[0,1.321,point[2]+.116],
   fov:T.MathUtils.radToDeg(2*Math.atan(height/2/Math.hypot(d-.129,.244)))}
 }
 function destroy(){
  if(disposed)return
  disposed=ended=true
  root.removeFromParent()
  const materials=new Set()
  root.traverse(o=>{if(o.isMesh){o.geometry.dispose();materials.add(o.material)}})
  for(const m of materials){m.map?.dispose();m.dispose()}
 }
 scale(dial,0)
 needle.rotation.z=-toAngle(-.04)
 signalColor(amber)
 buttonText('启用')
 readout()
 return {point,approach,view,pointer,key,tick,hint,destroy,get running(){return active&&!ended}}
}
