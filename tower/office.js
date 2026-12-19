import {floorGloss} from "./lens.js"
import * as T from 'three'
import {add,box,mesh,panel,cyl,solid,flat,half,group,ball,rod,tex,seed,gradient,contact,halo,shine,batch} from '../hq/geo.js'
import {bay} from '../hq/bay.js'
import {desk,metal,ink,chrome,warm,label} from './studio.js'
import {boards,coffee} from './objects.js'
const PI=Math.PI
function landscape(scene){
 const surf=group(scene,0,-2.25,-13.6)
 surf.scale.setScalar(3.8)
 const move=bay(surf)
 // Extend the sunset above the city. Match the direction to the shadow-casting solar key.
 const sky=surf.children.find(o=>o.geometry?.type==='SphereGeometry')
 sky.material.fragmentShader=sky.material.fragmentShader.replace('vec3 zenith=vec3(.022,.093,.197);','vec3 zenith=vec3(.062,.159,.293);').replace('gl_FragColor=vec4(encode(c),1.);',`
    float theta=length(ray-normalize(vec3(.52,.209,-1.)));
    float gold=exp(-theta*2.92);
    c=mix(c,vec3(1.17,.751,.417),gold*.95);
    c+=vec3(1.,.613,.311)*(.58*exp(-theta*6.)+.55*exp(-theta*18.)+1.7*(1.-smoothstep(.015,.018,theta)));
    c+=vec3(.183,.128,.092)*exp(-abs(ray.y)*6.4);
    gl_FragColor=vec4(encode(c),1.);
 `)
 const shore=group(surf,8,-.7,4)
 shore.rotation.y=-Math.PI/2
 shore.scale.set(.92,.86,.91)
 for(const item of [...surf.children]){
   const shape=item.geometry
   if(item.material?.fragmentShader?.includes('float slope=-d.x/d.z;')){
     item.material.fragmentShader=item.material.fragmentShader
       .replace('float slope=-d.x/d.z;', 'float slope=d.x/max(abs(d.z),.5);')
       .replace('vec2 uv=world.xz;', 'vec2 uv=world.xz*.31;')
   }
   if(item.isInstancedMesh||shape?.parameters?.widthSegments===380)shore.add(item.clone())
 }
 surf.traverse(o=>{o.userData.outside=true})
 return move
}
export function office({state,materials:m,units}){
 const scene=new T.Scene()
 scene.environmentIntensity=.155
 const move=landscape(scene),glow=halo(),rnd=seed(23482)
 const timber=m.walnut(2,1,0xbba99a),chalk=m.plaster(3.2,2,0xac9b88),slate=m.stone(2,2,0x483f3a),brass=solid(0xad844d,.314,.77)
 const floor=m.oak(4.25,4.25,0x967462)
 floor.roughness=.54;floor.normalScale.setScalar(.32)
 const H=4.37;floorGloss(scene,floor)
 box(scene,floor,13.6,.12,13.61,0,-.06,-6.8)
 box(scene,chalk,13.7,.18,13.76,0,H+.09,-6.8)
 box(scene,timber,.155,H,13.72,-6.878,H*.5,-6.8)
 box(scene,slate,.18,H,5.1,6.89,H*.5,-2.55)
 box(scene,slate,13.72,H-2.55,.21,0,(H+2.55)/2,.107)
 for(const s of [-1,1]){
  box(scene,slate,5.82,2.55,.216,s*3.89,1.275,.109)
  // Canopy over the elevator reveal and hallway.
  box(scene,timber,4.76,H,.024,s*4.29,H/2,-.024)
  box(scene,brass,.021,H,.032,s*1.926,H/2,-.041)
 }
 const ribs=batch(scene,new T.BoxGeometry(),timber)
 const solids=batch(scene,new T.BoxGeometry(),ink)
 for(let i=0;i<78;i++){
  ribs.put(-6.725,H*.5,-4.376-i*.116,.095,H,.054)
  ribs.put(6.717,H*.5,-.176-i*.063,.092,H,.032)
 }
 for(let i=0;i<52;i++){
   ribs.put(0,H-.04,-.084-i*.073,13.65,.084,.031)
 }
 ribs.end()
 for(let s of [-1,1]){
  for(const z of [-1.21,-2.57]){
    box(scene,ink,4.72,.098,.25,3.74*s,H-.112,z)
    box(scene,warm,4.67,.021,.052,3.74*s,H-.17,z)
  }
 }
 // Outer glazing, recessed tracks and a sharp return around the corner.
 function windows(root,len,count){
  for(let j=0;j<=count;j++){
    const x=(j/count-.5)*len
    box(root,ink,.083,H,.167,x,H/2,0)
    box(root,brass,.018,H,.011,x-.027,H/2,.086)
    box(root,ink,.032,H,.034,x+.03,H/2,.097)
  }
  for(const [y,h] of [[.153,.274],[3.682,.061],[4.27,.211]])box(root,ink,len,h,.174,0,y,0)
  box(root,timber,len,.133,.39,0,.308,0)
  const slats=batch(root,new T.BoxGeometry(),ink)
  for(let j=0;j<8;j++)slats.put(0,H-.23-j*.074,.041,len,.018,.117,null,-.21)
  slats.end()
  for(const y of [.216,.367])box(root,brass,len,.017,.226,0,y,0)
  for(let j=0;j<10;j++){
    const x=-len/2+.077+j*.069
    box(root,m.fabric(1,3,0x91847a),.085,4.014,.127,x,2.174,.234+Math.sin(j*1.96)*.06,.031)
  }
 }
 windows(group(scene,0,0,-13.58),13.6,7)
 const right=group(scene,6.761,0,-9.342);right.rotation.y=-half;windows(right,8.476,4)
 for(let i=0;i<4;i++){
  const z=-5.63-i*2.36
  solids.put(0,H-.053,z,13.5,.103,.071)
 }
 for(const x of [-5.35,-3.45,1.04,5.27]){
  solids.put(x,H-.121,-8.35,.046,.121,9.44)
  for(let j=0;j<6;j++){
   const z=-4.57-j*1.412
   cyl(scene,ink,.079,.171,x,H-.24,z)
   cyl(scene,warm,.067,.012,x,H-.332,z)
   shine(scene,glow,0xffca85,.25,.49,.46,x,H-.351,z)
  }
 }
 solids.end()
 const columns=batch(scene,new T.BoxGeometry(),slate)
 for(const x of [-6.452,6.452])for(const z of [-5.16,-13.15]){
  columns.put(x,H*.5,z,.623,H,.662)
  for(const y of [.198,H-.166])box(scene,brass,.649,.028,.686,x,y,z)
  box(scene,warm,.028,3.96,.018,x+.195,H*.5,z+.345)
 }
 columns.end()
 const ac=desk(scene,m,state,glow)
 boards(scene,m,state)
 const coffeeRun=coffee(scene,m,glow)
 function prop(id,x,y,z,r,scale=1){
   const object=add(scene,units[id].clone(true),x,y,z)
   object.rotation.y=r;object.scale.setScalar(scale)
   if(y<.05)contact(scene,glow,x,z,scale*(id==='sofa'?4.2:2.2),scale*1.96,.99,y+.007)
   return object
 }
 // Conversation pit with wool rug, leather seating and a suspended orbital mobile.
 const rug=m.fabric(2,2,0x5c6967)
 box(scene,rug,4.16,.027,5.14,3.68,.013,-8.536,.012)
 for(let i=0;i<3;i++){
  const f=.117+.037*i,c=solid(i===1?0x54524a:0xada58c)
  for(const s of [-1,1]){
   box(scene,c,.011,.002,5.14-2*f,3.68+s*(2.08-f),.028,-8.536)
   box(scene,c,4.16-2*f,.002,.011,3.68,.028,-8.536+s*(2.57-f))
  }
 }
 prop('sofa',5.015,.035,-8.619,-half,1.289)
 prop('chair',2.644,.035,-7.156,2.51,.962)
 prop('chair',2.692,.035,-9.904,.683,.962)
 prop('table',3.765,.031,-8.517,0,1.146)
 prop('plant',3.751,.481,-8.872,.216,.28)
 for(let j=0;j<3;j++)box(scene,[ink,timber,metal][j],.346,.035,.243,3.73,.501+.036*j,-8.214,.004).rotation.y=.079*j
 for(const [x,z,r,k] of [[5.732,-12.246,.4,1.63],[-5.8,-12.071,1.72,1.34],[-5.449,-11.385,.47,.872],[5.873,-5.976,1.11,1.12],[-3.191,-1.111,.83,1.255],[1.991,-1.299,2.34,1.16]]){
  prop('plant',x,0,z,r,k)
 }
 for(let i=0;i<3;i++){
  const y=3.451-i*.232,R=1.408-i*.244
  const loop=group(scene,3.626,y,-8.58);loop.rotation.set(.051+i*.075,-.258+i*.33,.171-i*.185)
  for(let j=0;j<3;j++){
   const a=j*2.094+i*.471,k=Math.sin(a)*R,l=Math.cos(a)*R
   rod(loop,brass,.004,[k,0,l],[k,2.33,l])
  }
  mesh(loop,new T.TorusGeometry(R,.042,10,112),brass).rotation.x=half
  mesh(loop,new T.TorusGeometry(R,.021,10,112),warm,0,-.032,0).rotation.x=half
 }
 // A stone gallery plinth, bronze sculpture and lit bookcases behind the desk.
 const exhibition=group(scene,4.47,0,-1.561)
 box(exhibition,m.marble(.83,.6,0x48454a),1.4,.854,1.15,0,.445,0,.041)
 box(exhibition,brass,1.394,.024,1.146,0,.063,0)
 prop('whale',4.457,.878,-1.571,-.862,1.085)
 box(exhibition,brass,.538,.133,.014,0,.61,-.58)
 const text=label(exhibition,'01   /   LEVIATHAN',.452,.059,0,.61,-.591,'#17120d',710);text.rotation.y=PI
 const word=group(scene,4.29,2.727,-.105);word.rotation.y=PI
 label(word,'F O L D     /     A I',2.92,.41,0,0,.043,'#e3c899',680)
 label(word,'SAN FRANCISCO     •     RESEARCH    &    DEVELOPMENT',2.58,.096,0,-.355,.044,'#b7b7ac')
 const shelves=group(scene,-6.62,0,-10.843);shelves.rotation.y=half
 const cabinet=m.walnut(2,2,0x82634d)
 box(shelves,cabinet,3.91,3.29,.226,0,1.755,.002)
 const books=batch(shelves,new T.BoxGeometry(),solid(0xffffff,.66)),foils=batch(shelves,new T.BoxGeometry(),brass)
 for(let j=0;j<=3;j++){
  box(shelves,timber,.077,3.262,.479,-1.92+1.28*j,1.763,.237)
  if(j===3)break
  for(let l=0;l<5;l++){
   const x=-1.272+1.28*j,y=.77+l*.641
   box(shelves,timber,1.231,.054,.475,x,y,.238)
   box(shelves,warm,1.14,.016,.013,x,y-.028,.346)
   if(l===4)continue
   if((j*3+l)%4===1){
     cyl(shelves,ink,.132,.33,x,y+.202,.256,.101)
     mesh(shelves,new T.TorusGeometry(.136,.024,12,42),metal,x+.328,y+.195,.309)
   }else{
     let a=x-.556
     for(let i=0;i<10+rnd()*7;i++){
       const w=.035+.047*rnd(),h=.245+.217*rnd()
       if(a+w>x+.554)break
       const c=[0x886241,0x2a2e2a,0x735142,0xd7b98c,0x593029,0x455969,0x908472,0x928870][~~(rnd()*8)]
       books.put(a+w*.5,y+.025+h*.5,.291,w,h,.283,c)
       for(const dy of [.08,.24])foils.put(a+w*.5,y+dy,.436,w*.87,.006,.004)
       a+=w+.005
     }
   }
  }
 }
 books.end();foils.end()
 box(shelves,timber,3.927,.697,.558,0,.392,.168,.016)
 for(const x of [-1.279,0,1.279])box(shelves,metal,.29,.018,.054,x,.684,.46)
 // Recessed ceiling return and practical light sources.
 for(const x of [-6.527,6.527])box(scene,warm,.054,.046,13.42,x,4.268,-6.8)
 for(const z of [-13.44,-.149])box(scene,warm,13.46,.038,.052,0,4.286,z)
 for(const [x,y,z,intensity,range] of [[-5.29,2.02,-2.56,3.25,4.2],[-5.3,2.24,-10.3,4.56,4.5],[3.76,2.97,-8.57,3.26,6.31],[4.23,3.27,-1.96,4.09,5.2],[0,2.94,-1.38,2.18,5]])add(scene,new T.PointLight(0xffc687,intensity,range,1.79),x,y,z)
 add(scene,new T.HemisphereLight(0xadc9e7,0xffc388,.47))
 add(scene,new T.DirectionalLight(0x9ecbfd,.256),-2,5,3)
 const key=add(scene,new T.DirectionalLight(0xffc076,6.42),8.32,4.19,-23.2)
 key.target=add(scene,new T.Object3D(),0,.36,-7.2)
 key.castShadow=true
 const shadow=key.shadow
 Object.assign(shadow.camera,{left:-10.6,right:10.6,bottom:-6.39,top:6.39,near:1,far:37})
 shadow.camera.updateProjectionMatrix()
 shadow.bias=-.000065;shadow.normalBias=.011;shadow.mapSize.set(3072,2048)
 shadow.autoUpdate=false;shadow.needsUpdate=true
 scene.traverse(o=>{
   if(o.userData.outside||!o.isMesh||!o.material?.isMeshStandardMaterial)return
   o.receiveShadow=true
   if(o.geometry.type!=='PlaneGeometry')o.castShadow=true
 })
 // Fine particles in the western light are distributed in space, never fixed to the viewport.
 const dust=new T.BufferGeometry(),cloud=[]
 for(let i=0;i<1650;i++)cloud.push(rnd()*12-6,rnd()*4,-13+rnd()*11)
 dust.setAttribute('position',new T.Float32BufferAttribute(cloud,3))
 const motes=new T.Points(dust,new T.PointsMaterial({color:0xffdb94,map:glow,size:.027,opacity:.29,blending:T.AdditiveBlending,depthWrite:false,transparent:true}))
 scene.add(motes)
 const obstacles=[
  [-3.06,.973,-10.227,-8.302],[-1.648,-.436,-8.38,-7.522],
  [-5.17,-2.936,-10.742,-8.666],[-6.83,-5.744,-4.605,-.736],
  [-6.81,-5.82,-13.35,-8.593],[1.81,3.479,-7.97,-6.419],[1.87,3.54,-10.84,-9.073],[3.151,4.42,-9.48,-7.514],[4.195,5.889,-10.123,-7.094],
  [3.489,5.45,-2.444,-.719],[1.393,2.595,-1.9,-.69],[-3.78,-2.627,-1.731,-.52],
  [5.087,6.52,-12.938,-11.51],[-6.742,-4.894,-12.656,-10.919],[5.31,6.6,-6.612,-4.881]
 ]
 const actions=[
  {id:'sit',name:'坐到工位',point:[-1.05,1.05,-8.36],range:2.32,approach:[-.18,-7.81]},
  {id:'espresso',name:'冲一杯咖啡',point:[-6.22,1.48,-2.67],range:2.54,approach:[-4.96,-2.61]},
  {id:'strategy',name:'查看战略白板',point:[-6.51,1.6,-7.021],range:2.87,approach:[-4.25,-7.021]},
  {id:'rank',name:'查看模型榜',point:[-3.97,1.62,-9.69],range:2.78,approach:[-3.324,-8.21]}
 ]
 let start=-50
 return {scene,bounds:[-6.438,6.35,-13.066,-.296],obstacles,actions,handsetScreen:ac.handsetScreen,chair:ac.chair,toggle:ac.toggle,
  coffee(t){start=t},
  update(t){
   move(t);ac.meter(t);motes.position.set(.13*Math.sin(.26*t),.15*Math.cos(.32*t),.095*Math.sin(.411*t));coffeeRun(t-start)
  }}
}
