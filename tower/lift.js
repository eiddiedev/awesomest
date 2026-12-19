import * as T from 'three'
import {add,box,panel,rod,solid,flat,group,tex,seed,gradient,halo,shine,half,batch} from '../hq/geo.js'
export const floors={'36F':'CEO 办公室','32F':'董事会议室','8F':'发布会场','B3':'算力中心'}
const legend=['EXECUTIVE OFFICE','BOARDROOM','AUDITORIUM','COMPUTE HALL']
const keys=Object.keys(floors)
const pi=Math.PI
export function elevator(materials){
 const root=group(new T.Group())
 const brass=solid(0xc19c66,.328,.71),dark=solid(0x212225,.3,.42),bronze=solid(0x86654e,.296,.65)
 const wall=materials.walnut(.95,1.8,0x9a816e),stone=materials.marble(1.2,1.64,0x645c58)
 const lamp=flat(new T.Color(2.97,1.83,.842))
 const haloMap=halo(),blades=[],pads=[]
 const steel=tex(512,1024,(p,w,h)=>{
   const r=seed(936)
   p.fillStyle=gradient(p,0,0,w,0,'#44392e','#958272','#635a52','#5d5144','#857665','#504639','#302b28')
   p.fillRect(0,0,w,h)
   p.fillStyle=gradient(p,0,0,0,h,'#f1cc974e','#1c202700','#00000057','#ffddb534')
   p.fillRect(0,0,w,h)
   for(let j=0;j<18000;j++){p.fillStyle=r()>.47?'#fff3d109':'#15161610';p.fillRect(r()*w,r()*h,.564,r()*150)}
 })
 const doors=new T.MeshStandardMaterial({map:steel,metalness:.37,roughness:.379,emissiveMap:steel,emissive:0x968c81})
 const display=tex(1080,208)
 const show=flat(0xffffff,{map:display})
 const plate=(parent,m,w,h,x,y,z)=>{const o=panel(parent,m,w,h,x,y,z);o.rotation.y=pi;return o}
 // Each jamb exists in the hall and also inside the car. No transition mask.
 box(root,stone,3.26,.087,2.87,0,-.043,.5*2.87)
 box(root,wall,3.22,2.817,.121,0,1.396,2.823)
 box(root,dark,3.28,.166,2.9,0,2.745,1.372)
 box(root,lamp,2.9,.017,2.095,0,2.657,1.461)
 box(root,dark,1.413,.044,1.957,0,2.644,1.461)
 for(const s of [-1,1]){
   box(root,brass,.062,2.619,.186,s*1.01,1.307,-.04)
   box(root,dark,.139,2.685,.092,s*1.08,1.34,-.051)
   box(root,bronze,.118,2.68,.121,s*1.08,1.34,-.07)
   box(root,lamp,.009,2.53,.011,s*1.139,1.328,-.137)
   box(root,dark,.654,2.651,.11,s*1.294,1.326,.246)
   box(root,brass,.053,2.63,.061,s*.992,1.316,.307)
   box(root,wall,.127,2.759,2.75,s*1.593,1.366,1.462)
   for(const z of [.346,.975,1.615,2.273,2.715]){
     box(root,brass,.049,2.641,.025,s*1.515,1.327,z)
   }
   box(root,lamp,.02,2.585,.024,s*1.516,1.337,.397)
   box(root,lamp,.023,2.58,.039,s*1.49,1.334,2.682)
   rod(root,brass,.026,[s*1.428,.935,.533],[s*1.428,.935,2.679],20)
   for(const z of [.621,2.47])rod(root,brass,.017,[s*1.422,.937,z],[s*1.548,.937,z])
   box(root,brass,.119,.17,2.71,s*1.487,.087,1.372)
   box(root,brass,.015,.008,2.152,s*1.273,.006,1.45)
   box(root,dark,.321,2.644,.106,s*1.193,1.322,2.713)
   const leaf=group(root,s*.487,0,.1)
   box(leaf,doors,.996,2.59,.064,0,1.287,0)
   box(leaf,brass,.016,2.59,.073,-s*.49,1.292,0)
   blades.push({s,leaf})
 }
 box(root,dark,2.281,.16,.305,0,2.625,-.031)
 box(root,brass,2.292,.026,.317,0,2.556,-.035)
 box(root,bronze,2.383,.194,.103,0,2.521,.241)
 box(root,dark,1.9,.314,.028,0,2.173,2.749)
 plate(root,show,1.49,.288,0,2.173,2.731)
 panel(root,show,1.233,.236,0,2.341,.317)
 const outer=group(root,0,0,-.153,'lift')
 box(outer,dark,.316,.59,.055,-1.397,1.37,.025,.018)
 plate(outer,show,.281,.063,-1.397,1.559,-.01)
 const btn=tex(260,355,(p,w,h)=>{
   p.fillStyle='#171717';p.fillRect(0,0,w,h);p.strokeStyle='#ffcf8d';p.lineWidth=12
   for(const s of [-1,1]){p.beginPath();p.moveTo(59,175+s*42);p.lineTo(130,175+s*112);p.lineTo(201,175+s*42);p.stroke()}
 })
 plate(outer,flat(0xffffff,{map:btn}),.195,.27,-1.393,1.348,-.009)
 for(let n=0;n<4;n++){
   const y=1.864-n*.273,x=1.273
   const pad=group(root,x,y,.321,'floor-'+keys[n])
   box(pad,brass,.376,.194,.042,0,0,0,.027)
   const variants=[0,1].map(j=>flat(0xffffff,{map:tex(448,219,(p,w,h)=>{
    p.fillStyle=j?'#e1bf8b':'#201f20';p.fillRect(0,0,w,h)
    p.fillStyle=j?'#19171a':'#ffe3ab';p.textAlign='center';p.font='600 115px Arial';p.fillText(keys[n],224,121)
    p.font='600 28px Arial';p.fillText(legend[n],224,178)
   })}))
   const o=panel(pad,variants[0],.343,.165,0,0,.022)
   pads.push({o,variants})
 }
 const ribs=batch(root,new T.BoxGeometry(),bronze)
 for(let i=0;i<53;i++)ribs.put((i-26)*.039,1.32,2.751,.017,2.603,.035)
 ribs.end()
 box(root,brass,2.232,.132,.018,0,.087,2.702)
 rod(root,brass,.028,[-1.435,.938,2.688],[1.435,.938,2.688])
 for(let i=0;i<6;i++)box(root,i%2?brass:dark,1.968,.008,.052,0,.004,.038*i-.003)
 add(root,new T.PointLight(0xffdeb2,3.485,3.55,1.83),0,2.416,1.451)
 function open(progress){
   const eased=T.MathUtils.smoothstep(progress,0,1)
   for(const b of blades)b.leaf.position.x=b.s*(.498+.982*eased)
 }
 let cached=''
 function set(level,travel=''){
   if(cached===level+travel)return
   cached=level+travel
   display.draw((p,w,h)=>{
     p.fillStyle='#121215';p.fillRect(0,0,w,h);p.fillStyle='#ffe1ab'
     p.font='560 116px Arial';p.fillText(level,56,144)
     p.fillStyle='#f1dfbd';p.font='500 54px Arial';p.fillText(travel||legend[keys.indexOf(level)]||'',360,128)
   })
   pads.forEach(({o,variants},i)=>o.material=variants[+(level===keys[i])])
 }
 set('36F');open(0)
 return {root,open,set}
}
// Both game modes board the same cab. Transfer the mesh to the new floor
// only while both leaves are shut, and keep the camera inside the car.
export function elevatorTrip(me,level,dest,lift,dock,sound){
 me.stop();me.zoom=1
 const number=id=>id==='B3'?-3:parseInt(id)
 const from=number(level),to=number(dest)
 const duration=1.46+Math.abs(to-from)*.018
 const {x,z,pitch,yaw}=me
 const {smoothstep,lerp,clamp}=T.MathUtils
 let elapsed=0,closing=false,docked=false,opening=false
 return dt=>{
  elapsed+=dt
  const blend=smoothstep(elapsed,0,.54)
  me.x=x*(1-blend);me.z=lerp(z,1.973,blend)
  me.pitch=lerp(pitch,-.057,blend)
  me.yaw=(1-blend)*Math.atan2(Math.sin(yaw),Math.cos(yaw))
  const t=elapsed-.49
  if(t<0)return {door:1}
  if(!closing){sound('slide');closing=true}
  if(t<.83)return {door:clamp(1-t/.83,0,1)}
  if(!docked){sound('cabin');dock(dest);docked=true}
  const f=(t-.83)/duration
  me.y=1.64+.014*Math.sin(6.28*smoothstep(f,0,1))
  if(f<1){
   const n=Math.round(lerp(from,to,smoothstep(f,0,1)))
   lift.set(n<0?'B'+(-n):n?n+'F':'L',to>from?'▲   UP':'▼   DOWN')
   return {door:0}
  }
  if(!opening){sound('news');sound('slide');lift.set(dest);opening=true}
  const door=clamp((f-1)*duration/.93,0,1)
  return {door,arrived:door>=1}
 }
}
