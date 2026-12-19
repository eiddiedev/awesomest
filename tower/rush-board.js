import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {desktopY} from './boardRoom.js'
import {signingHand} from './boardHands.js'

// Local coordinates on the blotter are in millimetres. +Y points across
// the conference table, +Z is up. This also matches the cinematic hand.
const width=246,height=331,origin=-6.67
const dark='#17232c',red='#a52c1f',teal='#005d56',slate='#535960'
const sans='Arial, "PingFang SC", "Microsoft YaHei", sans-serif'
const serif='Georgia, "Songti SC", "Noto Serif CJK SC", serif'
const clamp=T.MathUtils.clamp,lerp=T.MathUtils.lerp
function texture(w,h,draw){
 const canvas=document.createElement('canvas')
 canvas.width=w;canvas.height=h
 draw(canvas.getContext('2d'),w,h)
 const map=new T.CanvasTexture(canvas)
 map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
 return map
}
function text(p,str,x,y,size,ink=dark,weight=700,font=sans,limit=900,align='left'){
 p.fillStyle=ink;p.textAlign=align;p.font=`${weight} ${size}px ${font}`
 p.fillText(str,x,y,limit)
}
function rect(p,x,y,w,h,c){p.fillStyle=c;p.fillRect(x,y,w,h)}
function stationery(p,w,h,bg){
 const wash=p.createLinearGradient(0,0,w,0)
 for(const [t,c] of [[0,'#d4c9b4'],[.033,bg],[.52,'#fffdf4'],[.97,bg],[1,'#e8dfcc']])wash.addColorStop(t,c)
 rect(p,0,0,w,h,wash)
 // Deterministic straw fibres, visible on the close view.
 let n=641
 for(let i=0;i<12000;i++){
  n=(Math.imul(n,1664525)+1013904223)>>>0
  rect(p,n%w,(n>>>14)%h,1+n%12,1,'#75513210')
 }
}

function documentMap(i,company){
 const a=i?teal:red
 return texture(width*4,height*4,(p,w,h)=>{
  stationery(p,w,h,i?'#eef3ee':'#f9f3e5')
  // The two counterparts use distinct letterheads and ledger rules.
  if(i){
   p.strokeStyle=a;p.lineWidth=12
   for(let j=0;j<2;j++){
    p.beginPath();p.arc(93+j*26,95,22,0,Math.PI*2);p.stroke()
   }
  }else{
   p.save();p.translate(74,65);p.transform(1,0,-.35,1,21,0)
   for(let j=0;j<3;j++)rect(p,j*24,16*j,17,57-16*j,a)
   p.restore()
  }
  text(p,i?'BAY CLOUD':'RIDGE CAPITAL',173,109,38,a,700,serif)
  text(p,i?'B   /   02':'A   /   01',914,110,37,a,700,sans,208,'right')
  rect(p,64,149,856,6,a)
  text(p,i?'企业额度预售':'榜首对赌',62,285,111,dark,900,serif,854)
  text(p,i?'API   /   CAPACITY RESERVATION':'EQUITY   /   RANK COVENANT',66,344,33,slate,600)
  text(p,i?'4.5':'10',57,545,222,a,700,serif,382)
  text(p,'亿美元',i?418:331,535,81,a)
  text(p,'到账',913,535,61,dark,600,sans,174,'right')
  rect(p,65,597,852,3,'#948a77')
  text(p,i?'每百万 Token ≤ $8':'瘫坐总榜第一',65,702,83,dark,700,sans,i?852:523)
  if(!i){
   text(p,'含并列',762,698,68,red,700,sans,279,'center')
   p.strokeStyle=red;p.lineWidth=6
   p.beginPath();p.ellipse(763,674,149,54,-.073,.23,Math.PI*2+.43);p.stroke()
  }
  text(p,i?'超价退 7 亿美元':'未登顶退 16 亿美元',65,822,83,red,700,sans,854)
  rect(p,65,880,852,3,'#948a77')
  text(p,company,65,960,53,dark,600,sans,591)
  text(p,'授权签字',914,961,46,slate,500,sans,254,'right')
  rect(p,66,1002,852,223,i?'#dce9e3':'#efe4d3')
  rect(p,65,1224,854,4,a)
  text(p,'SAN  FRANCISCO    •    BOARD  COPY',65,1282,28,slate,600)
  text(p,'01 / 01',915,1282,28,slate,600,sans,155,'right')
 })
}

function dispatchMap(mode){
 return texture(1336,312,(p,w,h)=>{
  stationery(p,w,h,'#f0e2c6')
  rect(p,0,0,18,h,'#9d3021')
  rect(p,36,25,w-67,4,'#82664b')
  rect(p,36,h-29,w-67,4,'#82664b')
  if(mode===0){
   text(p,'不签约',62,192,111,red,900,serif,356)
   rect(p,455,56,3,204,'#967f62')
   text(p,'保留控制权',510,139,84)
   text(p,'公信力 +9   ·   满意度 +5',510,235,66,slate,600,sans,776)
  }else if(mode===1){
   text(p,'‹  放回合同',w/2,193,102,dark,800,serif,885,'center')
  }else if(mode===2){
   text(p,'‹ 重选',207,184,80,dark,700,sans,312,'center')
   rect(p,410,54,3,204,'#967f62')
   text(p,'确认不签约',864,197,111,red,900,serif,780,'center')
  }else if(mode===3){
   text(p,'已拒签',286,194,110,red,900,serif,454,'center')
   text(p,'保留控制权',902,189,91,dark,700,sans,715,'center')
  }else{
   text(p,mode===4?'到账 10 亿美元':'到账 4.5 亿美元',w/2,192,106,teal,800,serif,1194,'center')
  }
 })
}

function sealMap(){
 return texture(512,302,(p,w,h)=>{
  p.strokeStyle=red;p.lineWidth=11;p.strokeRect(13,13,w-26,h-26)
  p.lineWidth=3;p.strokeRect(27,27,w-54,h-54)
  text(p,'已签署',w/2,176,136,red,900,serif,411,'center')
  text(p,'◆    E X E C U T E D    ◆',w/2,239,35,red,800,sans,420,'center')
  p.globalCompositeOperation='destination-out'
  for(let i=0;i<3900;i++)rect(p,(i*71)%w,Math.abs(Math.sin(i*63.9))*h,1+i%5,1+(i%3),'#0008')
 })
}

function leatherMap(){
 return texture(1536,1152,(p,w,h)=>{
  rect(p,0,0,w,h,'#202d30')
  for(let i=0,n=78;i<80000;i++){
   n=(Math.imul(n,1664525)+1013904223)>>>0
   rect(p,n%w,(n>>>13)%h,2,3,i%2?'#ffffff0a':'#0002')
  }
  p.lineWidth=2;p.strokeStyle='#745b3e';p.strokeRect(16,16,w-32,h-32)
  p.setLineDash([8,5]);p.strokeStyle='#bea577';p.strokeRect(23,23,w-46,h-46)
 })
}

export function createBoard({space,state,sound=()=>{},done}){
 const root=new T.Group()
 root.name='32F · Board documents'
 root.position.set(0,desktopY,origin)
 root.rotation.x=-Math.PI/2;root.scale.setScalar(.001)
 space.scene.add(root)
 const hitTargets=[],assets=new Set()
 function group(parent=root){
  const g=new T.Group();parent.add(g);return g
 }
 function mesh(parent,g,m,x=0,y=0,z=0){
  const o=new T.Mesh(g,m)
  o.position.set(x,y,z);parent.add(o)
  o.castShadow=!m.transparent;o.receiveShadow=!m.transparent
  return o
 }
 const box=(parent,w,h,d,r,m,x,y,z)=>mesh(parent,new RoundedBoxGeometry(w,h,d,2,r),m,x,y,z)
 const material=(color,roughness=.65,metalness=0)=>new T.MeshStandardMaterial({color,roughness,metalness})
 const gold=material(0xd9ac64,.27,.77),penBody=material(0x0a151f,.2,.23)
 const graphite=material(0x202632),edge=material(0xf4e7c7),leather=material(0x182528)
 const plane=(owner,w,h,z,m,x=0,y=0)=>mesh(owner,new T.PlaneGeometry(w,h),m,x,y,z)
 function print(parent,w,h,z,map,alpha=false,x=0,y=0){
  assets.add(map)
  const m=new T.MeshStandardMaterial({map,roughness:.94,metalness:0,transparent:alpha,depthWrite:!alpha,
   emissiveMap:map,emissive:0xffffff,emissiveIntensity:alpha?.13:.29,envMapIntensity:.15})
  const o=plane(parent,w,h,z,m,x,y);o.castShadow=false;o.receiveShadow=false
  return o
 }
 const soft=texture(256,256,p=>{
  p.filter='blur(7px)';rect(p,21,21,214,214,'#090604')
 })
 function shadow(parent,w,h,z,opacity=.72){
  return plane(parent,w*1.19,h*1.19,z,new T.MeshBasicMaterial({map:soft,opacity,depthWrite:false,transparent:true}),4,-5)
 }
 const mat=group()
 shadow(mat,665,486,.4)
 box(mat,664,484,6,3,leather,0,0,3.5)
 const pad=plane(mat,660,480,6.6,new T.MeshStandardMaterial({map:leatherMap(),roughness:.86}))
 pad.castShadow=false
 // Gold-capped pen resting on the right until the player picks it up.
 const resting=group()
 for(const [y,h,r,m,r2=r] of [[7,14,.35,gold,4.2],[15,2.5,5,gold],[27,23,5,penBody,5.2],
   [40,3,5.3,gold],[85,88,5.46,penBody,5.75],[96,2,5.7,gold],[100,1,5.76,gold],[129,4,5.9,gold],[133,5,5.6,penBody,4.25]]){
  mesh(resting,new T.CylinderGeometry(r2,r,h,24),m,0,y,0)
 }
 box(resting,2.5,26,2,1,gold,0,114,5.7)
 const penShade=shadow(resting,12,138,-5.7,.72)
 penShade.position.set(2,66,-5.7)
 const writer=signingHand(root)
 writer.visible=false
 const forms=[0,1].map(i=>{
  const pack=group(),folder=material(i?0x14464a:0x77301d,.58)
  const shade=shadow(root,262,351,7)
  box(pack,260,349,4,1.9,folder,0,0,2)
  box(pack,251,334,2,.8,edge,1,-.5,5)
  box(pack,249,332,.8,.36,edge,-.9,.3,6.45)
  const page=print(pack,width,height,7,documentMap(i,state.company||'折叠智能'))
  page.userData.index=i;hitTargets.push(page)
  box(pack,79,12,4,1.8,graphite,0,168,8)
  box(pack,75,6,2.4,1.1,gold,0,164,10)
  for(const side of [-1,1]){
   const pin=mesh(pack,new T.CylinderGeometry(2.3,2.3,1,14),gold,31*side,169,10.5)
   pin.rotation.x=Math.PI/2
  }
  const instruction=print(pack,213,56,7.28,texture(852,224,p=>{
   text(p,'×',26,182,82,i?teal:red,400)
   text(p,'拖动签字',419,141,79,i?teal:red,600,serif,516,'center')
  }),true,0,-113)
  const inkMap=texture(852,224,()=>{})
  inkMap.generateMipmaps=false;inkMap.minFilter=T.LinearFilter
  const ink=print(pack,213,56,7.37,inkMap,true,0,-113)
  const seal=print(pack,97,57,7.6,sealMap(),true,64,-122)
  seal.rotation.z=.124;seal.visible=false;seal.renderOrder=6
  const film=plane(pack,width,height,7.88,new T.MeshBasicMaterial({color:0x141414,transparent:true,depthWrite:false}),0,0)
  film.renderOrder=7
  return {pack,page,instruction,ink,seal,shade,film}
 })
 const slip=group()
 shadow(slip,334,78,0,.83)
 box(slip,335,79,1.4,.6,edge,0,0,1)
 const slips=[0,1,2,3,4,5].map(dispatchMap)
 for(const map of slips)assets.add(map)
 const ticket=print(slip,334,78,2,slips[0])
 ticket.userData.index=2;hitTargets.push(ticket)
 const tracer=new T.Raycaster()
 let portrait=false,selected=-1,focus=-1,elapsed=0,drag=null,ended=false,destroyed=false
 let pending=-1,replay=-1,invalid=false,stroke=null
 const lifts=[0,0],splines=new T.CatmullRomCurve3([
  [-83,-120],[-70,-99],[-55,-95],[-63,-118],[-76,-126],[-42,-96],[-54,-123],[-34,-109],
  [-34,-121],[-12,-106],[-19,-123],[-3,-115],[7,-121],[26,-111],[34,-116],[54,-108],
  [23,-119],[-15,-127],[-62,-131],[-18,-129],[73,-123]
 ].map(([x,y])=>new T.Vector3(x,y,0))).getSpacedPoints(128)
 function pose(dt){
  const signing=selected===0||selected===1
  const mode=signing?(pending>=0?4+selected:1):selected===2?(pending>=0?3:2):0
  ticket.material.map=ticket.material.emissiveMap=slips[mode]
  mat.scale.set(portrait?.63:1,portrait?1.35:1,1)
  const penX=portrait?149:298
  resting.position.set(penX,-73,13)
  resting.rotation.z=-.058
  resting.visible=!writer.visible
  slip.position.set(0,portrait?-252:-181,portrait?34:9)
  slip.rotation.z=selected===2?0:-.013
  slip.scale.set(portrait?.86:1,1,1)
  for(let i=0;i<2;i++)lifts[i]=clamp(lifts[i]+(selected===i?1:-1)*dt*4.8,0,1)
  for(const [i,f] of forms.entries()){
   const active=selected===i
   const s=T.MathUtils.smoothstep(lifts[i],0,1)
   const tuck=T.MathUtils.smoothstep(lifts[1-i],0,1)
   const hover=selected<0&&focus===i?2.8:0
   const x=lerp(portrait?0:(i?138:-138),0,s+.91*tuck)
   const y=lerp(portrait?(i?-142:118):45,portrait?0:45,s+tuck)
   const z=lerp(7.5+(portrait?i*12:0),portrait?49:21,s)+hover+Math.sin(s*Math.PI)*10
   f.pack.position.set(x,y,z)
   f.pack.scale.setScalar(1+s*(portrait?.182:.044))
   f.pack.rotation.z=(1-s)*(i?-.021:.02)*(1+tuck*3.5)
   f.shade.position.set(x+4,y-5,portrait&&i===1?15:7)
   f.shade.rotation.z=f.pack.rotation.z
   f.film.material.opacity=selected<0?(focus>=0&&focus!==i?.11:0):active?0:.39
   f.instruction.visible=!active||!stroke
   if(f.instruction.visible)f.instruction.material.opacity=active?.8+.2*Math.sin(elapsed*6):.69
  }
 }
 function view(aspect){
  portrait=aspect<.85
  const h=typeof innerHeight==='number'?innerHeight:768
  const usable=clamp(1-166/h,.49,.84)
  const span=Math.max((portrait?.602:.442)/usable,(portrait?.345:.619)/aspect)
  const distance=.875,angle=portrait?.177:.247
  const targetZ=origin+(portrait?.012:.009)
  pose(0)
  return {
   eye:[0,desktopY+.025+Math.cos(angle)*distance,targetZ+Math.sin(angle)*distance],
   look:[0,desktopY+.025,targetZ],
   fov:2*Math.atan(span/(2*distance))*180/Math.PI
  }
 }
 pose(0)

 const planeWorld=new T.Plane(),position=new T.Vector3(),normal=new T.Vector3(0,0,1)
 function locate(ray){
  if(!ray)return null
  root.updateMatrixWorld(true)
  tracer.ray.copy(ray)
  const hit=tracer.intersectObjects(hitTargets,false)[0]
  return hit?{index:hit.object.userData.index,u:hit.uv.x,v:hit.uv.y}:null
 }
 function writeAt(ray){
  if(!ray)return
  const f=forms[selected]
  root.updateMatrixWorld(true)
  planeWorld.set(normal,0).applyMatrix4(f.page.matrixWorld)
  if(!ray.intersectPlane(planeWorld,position))return
  f.page.worldToLocal(position)
  draw(position.x,position.y)
 }
 function clearInk(){
  if(stroke){
   const map=stroke.map
   map.image.getContext('2d').clearRect(0,0,852,224)
   map.needsUpdate=true
  }
  stroke=null;drag=null;writer.visible=false
 }
 function draw(x,y){
  x=clamp(x,-104,104);y=clamp(y,-138,-88)
  const f=forms[selected],map=f.ink.material.map
  const p=map.image.getContext('2d')
  if(!stroke)stroke={map,x,y,length:0}
  const d=Math.hypot(x-stroke.x,y-stroke.y)
  p.strokeStyle='#052961';p.lineWidth=7.4-clamp(d*.11,0,2.8)
  p.lineCap='round';p.lineJoin='round'
  p.beginPath();p.moveTo(426+stroke.x*4,112-(stroke.y+113)*4)
  p.lineTo(426+x*4,112-(y+113)*4);p.stroke()
  stroke.length+=d;stroke.x=x;stroke.y=y
  map.needsUpdate=true
  writer.position.set(x,y,7.6).applyMatrix4(f.pack.matrix)
  writer.rotation.z=.03*Math.sin(stroke.length*.048)-.19
  writer.visible=true
  f.instruction.visible=false
  resting.visible=false
 }
 function choose(i){
  clearInk()
  selected=i;focus=i
  invalid=false
  sound('tap')
  pose(0)
 }
 function accept(){
  pending=0;drag=null
  if(selected<2)forms[selected].seal.visible=true
  sound('rank')
  pose(0)
 }
 function pointer(type,ray){
  if(ended||destroyed||pending>=0||replay>=0)return
  if(type==='cancel'){
   if(drag){clearInk();pose(0)}
   return
  }
  if(drag){
   if(type==='move'||type==='up')writeAt(ray)
   if(type==='up'){
    if(stroke.length>=31)accept()
    else{clearInk();invalid=true;pose(0)}
   }
   return
  }
  if(type==='up')return
  const hit=locate(ray)
  if(type==='move'){
   if(selected<0)focus=hit?.index??-1
   return
  }
  if(type!=='down')return
  if(selected<0){
   if(hit)choose(hit.index)
   return
  }
  if(selected===2){
   if(hit?.index===2){
    if(hit.u<.31)choose(-1)
    else accept()
   }else choose(hit?.index??-1)
   return
  }
  if(hit?.index!==selected){choose(-1);return}
  // A tap only selects. Submission takes a separate, intentional stroke
  // starting on the signature line, with extra space for a fingertip.
  if(lifts[selected]<1)return
  if(hit.v>.288){invalid=true;return}
  invalid=false;drag=true
  writeAt(ray)
  sound('tick')
 }
 function key(k){
  if(ended||destroyed||pending>=0||replay>=0||drag)return
  if(k==='arrowleft'||k==='arrowright'||k==='arrowup'||k==='arrowdown'){
   const d=k==='arrowleft'||k==='arrowup'?-1:1
   const from=focus
   if(selected>=0)choose(-1)
   focus=from<0?(d===1?0:2):(from+d+3)%3
   sound('tick')
  }else if(k==='escape'||k==='backspace')choose(-1)
  else if(k==='e'||k==='enter'||k===' '){
   if(selected<0)choose(Math.max(0,focus))
   else if(selected===2)accept()
   else{replay=0;sound('tick')}
  }
 }
 function tick(t,dt){
  if(ended||destroyed)return
  elapsed+=dt
  pose(dt)
  if(replay>=0&&lifts[selected]===1){
   root.updateMatrixWorld(true)
   const end=Math.min(splines.length,Math.floor(replay+dt*163))
   for(let j=Math.floor(replay);j<end;j++)draw(splines[j].x,splines[j].y)
   replay+=dt*163
   if(end===splines.length){replay=-1;accept()}
  }
  if(pending>=0){
   pending+=dt
   const u=T.MathUtils.smoothstep(pending,0,.25)
   if(selected===2)slip.position.z+=12*Math.sin(Math.PI*u)
   else{
    if(writer.visible){
     writer.position.x+=dt*740;writer.position.z+=dt*352
     if(u===1)writer.visible=false
    }
    const stamp=forms[selected].seal
    stamp.scale.setScalar(1.5-.5*T.MathUtils.smoothstep(u,0,.77))
    stamp.material.opacity=T.MathUtils.smoothstep(u,.11,.79)
   }
   if(pending>.94){
    ended=true
    done(selected)
   }
  }
 }
 function hint(){
  if(pending>=0)return ['已签署 · 到账 10 亿美元','已签署 · 到账 4.5 亿美元','已拒签 · 保留控制权'][selected]
  if(drag||replay>=0)return drag?'写好签名后松开，即刻生效':'正在签署合同…'
  if(selected===2)return '再点「确认不签约」或按 E 确认'
  if(selected>=0)return invalid?'请在签名栏拖动一笔，或按 E 签名':'在签名栏拖动签字 · 松开生效 · E 代签'
  return focus<0?'点选合同或不签约 · 方向键选择 · E 查看':
   ['榜首对赌','企业额度预售','不签约，保留控制权'][focus]+' · 点选或按 E 查看'
 }
 function destroy(){
  if(destroyed)return
  destroyed=true
  root.removeFromParent()
  root.traverse(o=>{
   if(o.geometry)assets.add(o.geometry)
   if(o.material){
    assets.add(o.material)
    if(o.material.map)assets.add(o.material.map)
   }
  })
  for(const a of assets)a.dispose()
  assets.clear()
 }
 return {point:[0,desktopY+.024,origin],approach:[0,-5.60],view,pointer,key,tick,hint,destroy}
}
