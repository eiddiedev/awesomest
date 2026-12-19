// Physical 8F playout desk. Local XY is the inclined face, +Z points out
// of the controls. Only a completed take is committed to the rush timeline.
import * as T from 'three'
import {group,box,panel,solid,flat,tex,dispose,batch,seed} from '../hq/geo.js'
import {advanceRush,modelBoard,rate} from './rush-model.js'

const clamp=T.MathUtils.clamp
const HOLD=.8,railY=.116,reach=.331,keysY=-.143,takeY=-.263,takeX=.197
const labels=['官网静默','X 直播','现场发布会']
const extras=['信用 +5','好评 +5','好评 +10']
const positions=[-.25,0,.25]
const priceX=n=>(n-1)*reach*2/15-reach
const green='#88ffe1',white='#f4f9ff',amber='#ffca78',blue='#a5cce6'
const money=n=>(n<0?'−':'')+(Math.abs(n)/10).toFixed(1)
// Keep close finishes deliberately ambiguous. No score, rank, or outcome is
// displayed or committed before the release. An unselected channel leaves
// the outlook open whenever the three launch methods disagree.
function outlook(launch){
 const {gap}=modelBoard(launch)
 if(gap>2)return 1
 return gap< -2?-1:0
}
const forecasts=['机会渺茫','胜负难料','有望登顶']
const forecastInk=['#ff9c92',amber,green]
const text=(p,str,x,y,px,color=white,align='left',weight=600)=>{
 p.font=weight+' '+px+'px "Helvetica Neue",Arial,"PingFang SC","Microsoft YaHei",sans-serif'
 p.textAlign=align;p.textBaseline='middle';p.fillStyle=color;p.fillText(str,x,y)
}
function glass(p,w,h){
 const g=p.createLinearGradient(0,0,0,h)
 g.addColorStop(0,'#142735');g.addColorStop(.48,'#0c1c28');g.addColorStop(1,'#05101a')
 p.fillStyle=g;p.fillRect(0,0,w,h)
 p.fillStyle='#bbecff08'
 for(let y=0;y<h;y+=4)p.fillRect(0,y,w,1)
}
function engraving(p,w,h){
 // Screen-printed price scale, certification marks, and grain in the anodised deck.
 const rng=seed(8632)
 p.fillStyle='#f3f6fb'
 for(let i=0;i<2600;i++){
   p.globalAlpha=rng()*.046
   p.fillRect(rng()*w,rng()*h,rng()*142+5,.85)
 }
 p.globalAlpha=1
 const u=x=>(x/.84+.5)*w,v=y=>(.5-y/.65)*h
 for(let n=1;n<=16;n++){
   const x=u(priceX(n)),major=[1,4,8,12,16].includes(n)
   p.fillStyle=major?'#f0f7ff':'#91a3b7'
   p.fillRect(x-2,v(.097),4,major?21:13)
   text(p,String(n),x,v(.070),major?34:29,major?'#f1f5fe':'#a9b9cc','center')
 }
 for(const x of [-.388,.388])for(const y of [-.288,.288]){
   p.fillStyle='#141923';p.beginPath();p.arc(u(x),v(y),18,0,Math.PI*2);p.fill()
   p.fillStyle='#6c7682';p.beginPath();p.arc(u(x)-1,v(y)-1,14,0,Math.PI*2);p.fill()
   p.save();p.translate(u(x),v(y));p.rotate(rng()*2.6);p.fillStyle='#1c252e'
   p.fillRect(-12,-2,24,4);p.restore()
 }
 p.fillStyle='#8599af77';p.fillRect(u(-.366),v(-.205),u(.366)-u(-.366),2)
 text(p,'08   /   SHOW CONTROL',u(-.354),v(-.232),24,'#bac7d7')
}
function face(parent,material,width,height,x,y,z){
 const o=panel(parent,material,width,height,x,y,z)
 o.receiveShadow=true
 return o
}

export function createConsole({space,state,sound=()=>{},done}){
 const point=[1.51,1.158,-4.3],approach=[1.51,-3.43]
 const root=group(space.scene,...point)
 root.name='08 • Playout'
 root.rotation.x=-Math.PI/2+.455
 let price=clamp(Math.round(state.price||8),1,16),channel=-1
 let drag=null,holding=false,hold=0,armed=false,closed=false,started=false,hover=''
 let levels=[],notice='',alertTime=0,forecast=0
 const standardCost=rate({...state,cooling:undefined}).cost
 const black=solid(0x0e1520,.42,.21),aluminium=solid(0xb2bfcb,.35,.5)
 const graphite=solid(0x394555,.52,.26),rim=solid(0x758494,.33,.46)
 const deck=solid(0x475261,.67,.18),rubber=solid(0x171f2a,.76,.04)
 deck.emissive.setHex(0x061831);rim.emissive.setHex(0x111e36)
 aluminium.emissive.setHex(0x34424e);graphite.emissive.setHex(0x091328)
 // The underside sleeves over the old controller. Its cast pedestal stays in place.
 box(root,rubber,.892,.692,.105,0,0,-.064,.035)
 box(root,rim,.88,.681,.058,0,0,-.023,.026)
 box(root,black,.86,.662,.034,0,0,-.007,.018)
 box(root,deck,.843,.651,.019,0,0,.004,.009)
 for(const sign of [-1,1]){
   box(root,black,.021,.568,.034,sign*.433,0,-.012,.009)
   box(root,aluminium,.009,.474,.023,sign*.437,0,-.002,.004)
 }
 face(root,flat(0xffffff,{map:tex(1680,1300,engraving),transparent:true,depthWrite:false}),.84,.65,0,0,.0138)
 const targets=[]
 function target(obj,id){
   obj.userData.control=id
   targets.push(obj)
   return obj
 }
 // Full-width screens are separate, inset glass panes. Prices and all three
 // post-launch balances refresh together for each integer detent.
 function lcd(x,y,w,h,px,py){
   box(root,black,w+.017,h+.017,.015,x,y,.016,.007)
   const map=tex(px,py)
   face(root,flat(0xffffff,{map}),w,h,x,y,.024)
   return map
 }
 const meter=lcd(0,.238,.742,.119,1484,238)
 const balance=lcd(0,-.019,.752,.111,1504,222)
 function paint(){
   const step=advanceRush(state,price)
   levels=positions.map((_,i)=>{
     const launch=advanceRush(step,i)
     return {...rate(launch),expense:step.cash-launch.cash,outlook:outlook(launch)}
   })
   forecast=channel>=0?levels[channel].outlook:
     levels.every(q=>q.outlook===levels[0].outlook)?levels[0].outlook:0
   const {cost,refund}=levels[0]
   meter.draw((p,w,h)=>{
     glass(p,w,h)
     text(p,'API 定价',38,55,57,blue)
     text(p,'$ / 百万 token',38,161,54,white)
     p.fillStyle='#507487';p.fillRect(456,28,2,182);p.fillRect(899,28,2,182)
     p.shadowColor='#2dffcf77';p.shadowBlur=18
     text(p,'$'+price,675,127,173,green,'center',700)
     p.shadowBlur=0
     text(p,'推理成本  $'+cost,949,66,58,cost<standardCost?green:white)
     const msg=state.contract==='presale'?(refund?'已扣预售退款 '+refund/10+' 亿':'预售限价 $8'):
       state.contract==='bet'?'未登顶另退 16 亿':cost<standardCost?'液冷已生效':'低价更易冲榜'
     text(p,msg,949,165,53,refund||state.contract==='bet'?amber:blue)
   })
   balance.draw((p,w,h)=>{
     glass(p,w,h)
     text(p,'首夜预计余额  /  亿美元',w/2,47,52,blue,'center')
     levels.forEach(({net},i)=>{
       const x=w/2+positions[i]*2000
       if(channel===i){p.fillStyle='#2e82784a';p.fillRect(x-239,85,478,125)}
       if(i){p.fillStyle='#527283';p.fillRect(x-251,87,2,108)}
       text(p,money(net),x,148,106,net<0?'#ff908a':green,'center',670)
     })
   })
 }

 // A carriage on two runners. Pointer picking is done on the actual grip,
 // end stops and track. A drag can continue beyond the edge of the housing.
 const bed=target(box(root,black,.753,.038,.011,0,railY,.019,.005),'rail')
 bed.name='API • fader rail'
 box(root,rim,.718,.006,.006,0,railY,.024,.002)
 target(face(root,flat(0,{transparent:true,opacity:0,depthWrite:false}),.778,.114,0,.104,.026),'rail')
 const line=box(root,flat(0x66f6cd),1,.005,.002,0,railY,.028)
 const knob=group(root,priceX(price),railY,0)
 knob.name='API • carriage'
 box(knob,black,.069,.089,.024,0,0,.032,.009)
 target(box(knob,aluminium,.065,.086,.029,0,0,.049,.008),'grip')
 target(box(knob,graphite,.054,.074,.014,0,0,.062,.005),'grip')
 const ribs=batch(knob,new T.BoxGeometry(),rim)
 for(const x of [-1,1])for(let j=0;j<3;j++)ribs.put((.009+.006*j)*x,0,.070,.0023,.058,.003)
 ribs.end()
 const needle=flat(0xffbf6b)
 target(box(knob,needle,.0065,.084,.003,0,0,.0715),'grip')
 const keys=positions.map((x,i)=>{
   const cap=group(root,x,keysY,0)
   cap.name='Channel • '+labels[i]
   box(root,black,.241,.109,.017,x,keysY,.020,.008)
   const shell=solid(0x617283,.43,.16)
   target(box(cap,shell,.226,.095,.032,0,0,.039,.011),i)
   const top=tex(446,178,(p,w,h)=>{
     text(p,labels[i],w/2,52,66,'#ffffff','center',650)
     text(p,extras[i],w/2,128,49,'#d4e9ff','center',540)
   })
   target(face(cap,flat(0xffffff,{map:top,transparent:true}),.218,.088,0,0,.0555),i)
   const led=flat(0x52657b)
   box(cap,led,.144,.004,.002,0,-.039,.056,.001)
   return {cap,shell,led,pressed:0}
 })
 // Recessed red playout switch with guard rails and a segmented hold lamp.
 box(root,black,.369,.106,.018,takeX,takeY,.019,.008)
 for(const s of [-1,1])box(root,rim,.015,.108,.062,takeX+s*.185,takeY,.04,.007)
 const take=group(root,takeX,takeY,0),red=solid(0xbc2d31,.33,.1)
 take.name='ON AIR'
 target(box(take,red,.334,.088,.04,0,0,.042,.012),'take')
 const legend=tex(644,144,(p,w,h)=>{
   p.beginPath();p.arc(112,73,24,0,2*Math.PI);p.fillStyle='#fff6ee';p.fill()
   text(p,'ON AIR',364,75,94,'#fff','center',750)
 })
 target(face(take,flat(0xffffff,{map:legend,transparent:true}),.318,.072,0,0,.063),'take')
 const status=tex(680,88)
 face(root,flat(0xffffff,{map:status,transparent:true}),.34,.044,-.186,-.267,.0145)
 const lights=batch(root,new T.BoxGeometry(),flat(0xffffff))
 const lightCount=16
 for(let i=0;i<lightCount;i++)lights.put(-.342+i*.0205,-.300,.017,.017,.008,.004,0x1d303d)
 const strip=lights.end(),color=new T.Color()
 let display='',lit=-1,ready=false
 function indicators(){
   const preview='冲榜预估  ·  '+forecasts[forecast+1]
   const msg=started?'正在发布':alertTime>0?notice:holding?'保持按住':armed?'再按 E 发布':preview
   if(msg!==display){
     display=msg
     status.draw((p,w,h)=>{
       p.clearRect(0,0,w,h)
       text(p,msg,0,48,58,msg===preview?forecastInk[forecast+1]:channel<0?amber:green)
     })
   }
   const n=started?lightCount:Math.floor(hold/HOLD*lightCount)
   const enabled=channel>=0&&!holding
   if(n!==lit||enabled!==ready){
     lit=n;ready=enabled
     for(let i=0;i<lightCount;i++)strip.setColorAt(i,color.setHex(i<n?0xff6654:i===0&&ready?0x65fbd1:0x1b2d36))
     strip.instanceColor.needsUpdate=true
   }
 }
 const pick=new T.Raycaster(),inverse=new T.Matrix4(),local=new T.Ray()
 const plane=new T.Plane(new T.Vector3(0,0,1),-.052),v=new T.Vector3()
 function position(ray){
   local.copy(ray).applyMatrix4(inverse)
   return local.intersectPlane(plane,v)?v.x:null
 }
 function reset(){
   holding=false;hold=0;armed=false;drag=null
 }
 function setPrice(n){
   n=clamp(Math.round(n),1,16)
   if(n===price)return
   price=n;armed=false;alertTime=0
   sound('tick');paint()
 }
 function choose(i){
   reset()
   channel=i;keys[i].pressed=.14;alertTime=0
   sound('tap');paint();indicators()
 }
 function prompt(msg){
   notice=msg;alertTime=1.05;sound('tick');indicators()
 }
 function complete(){
   if(started||closed||channel<0)return
   started=true;hold=HOLD;indicators()
   done({price,channel})
 }
 function pointer(type,ray){
   if(closed||started)return false
   if(type==='cancel'||type==='up'){
     const took=holding||drag!==null
     if(holding||drag!==null)reset()
     if(type==='cancel')hover=''
     indicators()
     return took
   }
   if(!ray)return false
   if(type==='move'&&drag!==null){
     const x=position(ray)
     if(x!==null)setPrice(1+15*((x-drag)/reach+1)/2)
     return true
   }
   pick.ray.copy(ray)
   const id=pick.intersectObjects(targets,false)[0]?.object.userData.control
   hover=id??''
   if(type==='move'){
     if(holding&&id!=='take'){reset();indicators()}
     return id!==undefined
   }
   if(type!=='down')return false
   reset();alertTime=0
   if(typeof id==='number')choose(id)
   else if(id==='grip'||id==='rail'){
     const x=position(ray)
     if(x===null)return false
     drag=id==='grip'?x-priceX(price):0
     if(id==='rail')setPrice(1+15*(x/reach+1)/2)
   }else if(id==='take'){
     if(channel<0)prompt('先选上方按键')
     else{holding=true;sound('tap')}
   }
   indicators()
   return id!==undefined
 }
 function key(k){
   if(closed||started||holding||drag!==null)return false
   if(k==='arrowleft'||k==='arrowright')setPrice(price+(k==='arrowleft'?-1:1))
   else if(['1','2','3'].includes(k))choose(Number(k)-1)
   else if(k==='arrowdown'||k==='arrowup')choose(channel<0?(k==='arrowdown'?0:2):(channel+(k==='arrowdown'?1:2))%3)
   else if(k==='e'||k==='enter'){
     if(channel<0)prompt('按 1 / 2 / 3 选择')
     else if(armed)complete()
     else{armed=true;alertTime=0;sound('tap');indicators()}
   }else return false
   return true
 }
 function tick(t,dt){
   if(closed||started)return
   const damp=(a,b,s=28)=>T.MathUtils.damp(a,b,s,dt)
   alertTime=Math.max(0,alertTime-dt)
   knob.position.x=damp(knob.position.x,priceX(price),drag===null?33:64)
   knob.position.z=damp(knob.position.z,drag===null?0:-.005)
   const left=-reach-.014
   line.scale.x=knob.position.x-left;line.position.x=left+line.scale.x/2
   needle.color.setHex(drag!==null||hover==='grip'||hover==='rail'?0x89ffdb:0xffc081)
   keys.forEach(({cap,shell,led,pressed},i)=>{
     keys[i].pressed=Math.max(0,pressed-dt)
     cap.position.z=damp(cap.position.z,pressed>0?-.015:channel===i?-.008:hover===i?.004:0)
     shell.color.setHex(i===channel?0x146753:hover===i?0x8198a8:0x657989)
     shell.emissive.setHex(i===channel?0x074437:hover===i?0x132432:0x0d1620)
     led.color.setHex(channel===i?0x8dffdc:hover===i?0xd9efff:0x384554)
   })
   if(holding)hold=Math.min(HOLD,hold+dt)
   take.position.z=damp(take.position.z,holding?-.019:hover==='take'?.003:0)
   const pulse=channel<0?.055:holding?.95:armed||hover==='take'?.78:.49+.15*Math.sin(t*4)
   red.emissive.setRGB(pulse,.016*pulse,.013*pulse)
   red.color.setHex(channel<0?0x692d33:0xc12c2b)
   indicators()
   root.updateMatrixWorld(true)
   if(hold>=HOLD-1e-6)complete()
 }
 function hint(){
   if(started)return '正在接通发布现场'
   if(holding)return '继续按住 ON AIR　'+Math.floor(100*hold/HOLD)+'%'
   if(armed)return '再按 E 确认发布，调价或切换方式可取消'
   if(drag!==null)return '每百万 Token $'+price+'　·　价格越低，越容易冲榜'
   if(channel<0)return '拖动推杆定价，再按下发布方式键'
   const cost=channel===0?'官网静默，公信力 +5':(channel===1?'全网推送 ':'首发补贴 ')+money(levels[channel].expense)+' 亿美元'
   return cost+'　·　长按 ON AIR'
 }
 function view(aspect){
   const h=globalThis.innerHeight||800
   const safe=clamp(1-166/h,.42,.84)
   const eye=new T.Vector3(0,-.245,.94)
   const look=new T.Vector3(0,-.023,.021)
   const fov=2*Math.atan(Math.max(.394/safe,.541/Math.max(.25,aspect)))*180/Math.PI
   return {eye:root.localToWorld(eye).toArray(),look:root.localToWorld(look).toArray(),fov}
 }
 function destroy(){
   if(closed)return
   closed=true;reset();root.removeFromParent();dispose(root)
 }
 paint();tick(0,0)
 inverse.copy(root.matrixWorld).invert()
 return {point,approach,view,pointer,key,tick,hint,destroy}
}
