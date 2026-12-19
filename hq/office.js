import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {add,box,mesh,panel,cyl,solid,flat,half,group,ball,rod,tex,seed,gradient,contact,halo,shine,batch,dispose} from './geo.js'
import {twilight} from './lighting.js'
import {monitors} from './displays.js'

function stitch(w,d,leather=false){
 return tex(w,d,(p,w,h)=>{
 const rng=seed(399)
 const img=p.createImageData(w,h)
 let j=0
 for(let y=0;y<h;y++){
  let streak=0
  for(let x=0;x<w;x++){
   const dy=y+Math.sin(x*.004+Math.sin(.013*y))*3.3+Math.sin(x*.002-y*.003)*6
   const a=Math.sin(dy*1.24+.4*Math.sin(dy*.33))*.25+.51*Math.sin(dy*.14)+.4*Math.cos(dy*.38)+.31*Math.sin(dy*2.352)
   streak=streak*.955+(rng()-.5)*.22
   const v=leather?(rng()+rng()-1)*.28:streak*.55+a*.182+(rng()-.5)*.128
   for(const c of (leather?[37,36,32]:[111,68,46]))img.data[j++]=c*(1+v)
   img.data[j++]=255
  }
 }
 p.putImageData(img,0,0)
 if(leather){
  p.strokeStyle='#6d5b4d';p.lineWidth=1.65
  p.beginPath();p.roundRect(9,9,w-18,h-18,15);p.stroke()
  p.strokeStyle='#ae957777';p.lineWidth=2.2;p.setLineDash([6,6])
  p.beginPath();p.roundRect(15,15,w-30,h-30,15);p.stroke()
 }else for(let i=1;i<7;i++){p.fillStyle='#2414109c';p.fillRect(0,i*h/7,w,1.5)}
 })
}
// Local occlusion for small grounding details. Three falloff widths emulate the penumbra near the base.
function base(group,x,y,z,w,d,corner=0,angle=0){
 const long=Math.max(w,d),a=long*2.2
 const map=tex(256,256,(p,size)=>{
   p.translate(128,128);const k=size/a
   for(const [sigma,alpha,f] of [[18,.68,1.12],[6,.78,1],[2,.94,.995]]){
    p.filter='blur('+sigma+'px)';p.fillStyle='rgba(0,0,0,'+alpha+')'
    p.beginPath()
    if(corner===1)p.ellipse(0,0,w*k*.5*f,d*k*.5*f,0,0,Math.PI*2)
    else p.roundRect(-w*k*.5*f,-d*k*.5*f,w*k*f,d*k*f,k*corner)
    p.fill()
   }
 })
 const o=panel(group,flat(0x080506,{map,transparent:true,depthWrite:false}),a,a,x,y,z)
 o.rotation.order='YXZ';o.rotation.set(-half,angle,0);o.raycast=()=>{}
}
function rounded(g,w,h,d,r,z,m){
 const a=-w*.5,b=-h*.5
 const v=new T.Shape()
 v.moveTo(a+r,b)
 v.lineTo(-a-r,b);v.absarc(-a-r,b+r,r,-half,0,false)
 v.lineTo(-a,-b-r);v.absarc(-a-r,-b-r,r,0,half,false)
 v.lineTo(a+r,-b);v.absarc(a+r,-b-r,r,half,2*half,false)
 v.lineTo(a,b+r);v.absarc(a+r,b+r,r,2*half,3*half,false)
 const shape=new T.ExtrudeGeometry(v,{depth:d,bevelSize:.005,bevelThickness:.005,bevelSegments:3,curveSegments:8})
 return mesh(g,shape,m,0,0,z)
}
function keyboard(scene){
 const kb=group(scene,-.15,.019,1.41,'desktop')
 kb.rotation.x=.045
 const aluminum=solid(0x71787b,.38,.74)
 box(kb,aluminum,2.014,.066,.732,0,.036,0,.033)
 box(kb,0x27272a,1.963,.016,.686,0,.07,0,.014)
 const mat=solid(0x303034,.41,.16)
 const key=batch(kb,new RoundedBoxGeometry(1,1,1,2,.094),mat)
 const map=tex(1536,540,(p,w,h)=>{
   const rows=[
   ['esc','☀','☼','▣','⌕','◖','☾','◂◂','Ⅱ','▸▸','◁','◀','◀))','●'],
   ['~','1','2','3','4','5','6','7','8','9','0','–','+','⌫'],
   ['Tab','Q','W','E','R','T','Y','U','I','O','P','[',']','\\'],
   ['caps','A','S','D','F','G','H','J','K','L',';','“','return'],
   ['shift','Z','X','C','V','B','N','M',',','.','/','shift'],
   ['fn','⌃','⌥','⌘','','⌘','⌥','◂','▴','▸']]
   rows.forEach((row,j)=>{
    let x=-.976
    const widths=row.map((_,i)=>j===5&&i===4?5.9:i===0||i===row.length-1?[1,1.45,1.45,1.91,2.4,1][j]:1)
    const total=widths.reduce((a,b)=>a+b)
    row.forEach((c,i)=>{
      const size=1.952*widths[i]/total
      const cx=x+size/2
      key.put(cx,.092,-.28+j*.112,size-.011,.05,.101)
      p.font=(c.length>1?18:26)+'px Arial';p.textAlign='center';p.fillStyle='#e1e1df'
      p.fillText(c,(cx/1.952+.5)*w,(j+.59)*h/6)
      x+=size
    })
   })
 })
 key.end()
 panel(kb,flat(0xffffff,{map,transparent:true,depthWrite:false}),1.952,.672,0,.118,0).rotation.x=-half
 const mouse=group(scene,1.217,.024,1.457,'desktop');mouse.rotation.y=-.135
 // Individual left/right shells, thumb relief and a knurled wheel.
 const shell=solid(0x323637,.385,.36),trim=solid(0x18191c,.49,.15)
 function skin(u,v){
  const a=v*2*Math.PI-Math.PI
  const z=.306*Math.sin(a)
  const k=Math.sign(Math.cos(a))*Math.pow(Math.abs(Math.cos(a)),.59)
  const w=.169*(1+.094*Math.sin(a*2)-.024*Math.cos(3*a))
  const h=.058*(1+.175*Math.sin(a*1.78))
  const c=Math.cos(u),s=Math.sin(u)
  const x=w*k*Math.sign(c)*Math.pow(Math.abs(c),.637)
  const y=(.072+.015*Math.sin(a)+.015*Math.cos(a))+.087*Math.sign(s)*Math.pow(Math.abs(s),.78)*Math.abs(k)*(h/.058)
  return [x,y,z]
 }
 function segment(v1,v2,u1,u2,m,dy){
   const pts=[],indices=[],N=36
   for(let j=0;j<=N;j++)for(let i=0;i<=N;i++){
    const v=v1+(v2-v1)*j/N,u=u1+(u2-u1)*i/N
    const p=skin(u,v);p[1]+=dy
    pts.push(...p)
    if(i*j>0){
     const a=i+j*(N+1);indices.push(a-N-2,a-N-1,a,a-N-2,a,a-1)
    }
   }
   const geo=new T.BufferGeometry();geo.setIndex(indices)
   geo.setAttribute('position',new T.Float32BufferAttribute(pts,3));geo.computeVertexNormals()
   mesh(mouse,geo,m)
 }
 segment(.25,.75,0,Math.PI*2,trim,0)
 segment(.252,.518,.12,half-.019,shell,.008)
 segment(.252,.518,half+.019,Math.PI-.12,shell,.008)
 segment(.52,.748,.12,Math.PI-.12,shell,.008)
 const wheel=cyl(mouse,solid(0x101115,.47,.38),.047,.045,0,.145,-.129,.047,44);wheel.rotation.z=half
 for(const i of [-1,1])cyl(mouse,solid(0x9d9688,.34,.86),.045,.004,i*.019,.145,-.129).rotation.z=half
 box(mouse,trim,.033,.012,.047,0,.186,-.036,.005)

}
function lathe(g,m,points,x=0,y=0,z=0){
 const shape=new T.LatheGeometry(points.map(([a,b])=>new T.Vector2(a,b)),80)
 return mesh(g,shape,m,x,y,z)
}
function deskLamp(scene,map){
 const g=group(scene,3.156,0,-.048,'lamp')
 const metal=solid(0xd0a76d,.235,.92)
 const obsidian=solid(0x292624,.275,.82)
 lathe(g,obsidian,[[0,.006],[.404,.006],[.418,.019],[.418,.044],[.415,.049],[.388,.06],[.33,.076],[.26,.084],[.16,.095],[.11,.107],[.079,.134],[.053,.159],[.048,.233],[.045,1.264],[.08,1.335],[0,1.335]])
 cyl(g,metal,.419,.008,0,.047,0)
 cyl(g,metal,.058,.999,0,.661,0,.06)
 for(const y of [.158,.187,1.088,1.106])cyl(g,obsidian,.066,.021,0,y,0)
 cyl(g,obsidian,.084,.195,0,1.197,0,.066)
 const curve=[[.697,1.212],[.703,1.238]]
 for(let i=0;i<=36;i++)curve.push([.703*Math.cos(i/36*half),1.249+.507*Math.sin(i/36*half)])
 const shade=solid(0x302e2b,.315,.71)
 shade.side=T.DoubleSide
 lathe(g,shade,curve)
 cyl(g,metal,.707,.016,0,1.226,0,.707,128)
 cyl(g,obsidian,.062,.041,0,1.766,0)
 cyl(g,metal,.041,.01,0,1.789,0)
 const light=flat(0xffefcf)
 lathe(g,light,[[0,1.141],[.09,1.135],[.41,1.147],[.612,1.163],[.692,1.178],[.702,1.187],[.702,1.218],[.592,1.233],[0,1.238]])
 const bloom=shine(g,map,0xffa14e,.55,2.47,1.74,0,1.039,0)
 const flare=shine(g,map,0xffb350,.39,2.34,.432,0,1.16,.46)
 const lamp=add(g,new T.PointLight(0xffac59,3.29,3.97,2),0,.964,.045)
 const cone=add(g,new T.SpotLight(0xffa34f,3.128,4.31,1.15,.88,1.93),0,1.084,.139)
 cone.target=add(g,new T.Object3D(),-.37,0,.834)
 cone.castShadow=true;cone.shadow.mapSize.set(1024,1024)
 cone.shadow.camera.near=.111;cone.shadow.normalBias=.005;cone.shadow.bias=-.0001
 cone.shadow.autoUpdate=false;cone.shadow.needsUpdate=true
 const cable=new T.CatmullRomCurve3([new T.Vector3(.29,.038,-.23),new T.Vector3(.7,.026,-.42),new T.Vector3(.59,.021,-.96),new T.Vector3(.55,-.22,-1.72)])
 mesh(g,new T.TubeGeometry(cable,40,.018,8,false),solid(0x19191c))
 contact(scene,map,3.16,-.025,1.94,1.66,1)
 contact(scene,map,3.15,-.032,1.26,1.24,1)
 return ()=>{cone.visible=lamp.visible=!lamp.visible;flare.visible=bloom.visible=lamp.visible;light.color.set(lamp.visible?0xffefcf:0x767066)}
}
function cup(scene,map){
 const g=group(scene,2.511,.004,1.491)
 g.rotation.y=-.43
 const ceramic=solid(0xa99478,.362,.014)
 lathe(g,ceramic,[[.01,.024],[.147,.024],[.212,.032],[.351,.062],[.411,.082],[.423,.092],[.422,.101],[.402,.105],[.311,.085],[.206,.065],[.141,.054],[.01,.05]])
 lathe(g,ceramic,[[.01,.053],[.127,.054],[.159,.072],[.163,.092],[.181,.104],[.212,.137],[.235,.188],[.243,.232],[.255,.381],[.253,.389],[.248,.393],[.234,.393],[.23,.388],[.22,.241],[.195,.173],[.16,.142],[.01,.124]])
 const espresso=tex(512,512,(p,w,h)=>{
  const rnd=seed(42),c=p.createRadialGradient(232,247,20,248,250,257)
  ;['#210f0a','#24130a','#2b1508','#37200d','#572e13','#844623','#dcad62','#edd494'].forEach((v,i)=>c.addColorStop([0,.36,.68,.76,.82,.91,.976,1][i],v))
  p.fillStyle=c;p.fillRect(0,0,w,h)
  for(let i=0;i<1500;i++){
    const a=rnd()*6.283,r=250-rnd()**2*58
    p.fillStyle=rnd()<.5?'#491d0a8a':'#eec49b7c'
    p.beginPath();p.arc(256+r*Math.sin(a),256+r*Math.cos(a),rnd()*4.9,0,6.3);p.fill()
  }
 })
 mesh(g,new T.CircleGeometry(.233,72),flat(0xc89869,{map:espresso}),0,.369,0).rotation.x=-half
 const points=[[.238,.322],[.345,.335],[.388,.295],[.374,.217],[.255,.135],[.208,.145]]
 const path=new T.CatmullRomCurve3(points.map(([x,y])=>new T.Vector3(x,y,0)))
 mesh(g,new T.TubeGeometry(path,36,.027,16,false),ceramic)
 contact(scene,map,2.5,1.485,2.01,1.929,1)
 contact(scene,map,2.495,1.512,1.236,1.336,.91)
 contact(scene,map,2.228,1.746,1.37,.897,.91)
}
function notepad(scene,map){
 const g=group(scene,-1.942,.049,1.435,'calendar');g.rotation.y=.225
 const leather=solid(0x553329,.67,.11)
 box(g,leather,.821,.094,1.021,0,.002,0,.039)
 box(g,0xe8d6b5,.811,.06,1.019,.007,.01,.004,.021)
 box(g,leather,.832,.026,1.034,0,.052,0,.022)
 box(g,0x291c19,.041,.124,1.05,.316,.009,0,.009)
 const binding=tex(512,640,(p,w,h)=>{
  p.beginPath();p.roundRect(12,12,w-24,h-24,14);p.setLineDash([5,5]);p.strokeStyle='#b48c6644';p.lineWidth=2.5;p.stroke()
  p.fillStyle='#1f0d08a1';p.fillRect(35,5,4,h-10);p.fillStyle='#fff4c144';p.fillRect(39,5,2,h-10)
 })
 panel(g,flat(0xffffff,{map:binding,transparent:true}),.827,1.027,0,.066,0).rotation.x=-half
 base(g,.005,.067,.035,.048,.859,.021,-.274)
 const c=tex(512,256,(p,w,h)=>{p.fillStyle='#e5bd74';p.font='bold 35px Georgia';p.fillText('FIELD NOTES',12,83);p.font='24px Georgia';p.fillText('San Francisco, CA',12,129)})
 panel(g,flat(0xffd2a1,{map:c,transparent:true}),.681,.319,0,.066,-.224).rotation.x=-half
 const b=solid(0xb58d59,.28,.81)
 const pen=group(g,.012,.088,.032);pen.rotation.y=-.274
 cyl(pen,b,.024,.809,0,0,0).rotation.x=half
 cyl(pen,0x16171a,.025,.471,0,0,-.076).rotation.x=half
 cyl(pen,b,.024,.081,0,0,.441,.002).rotation.x=-half
 contact(scene,map,-1.942,1.445,1.75,1.71,.93)
}
function monitor(scene,map,x,y,z,w,h,angle,display,action){
 const g=group(scene,x,0,z,action);g.rotation.y=angle
 const metal=solid(0x49494b,.375,.83),mw=Math.max(w*.266,.587)
 box(g,metal,mw,.039,.62,0,.024,.022,.021)
 box(g,metal,mw*.397,.856,.104,0,.448,-.123,.033)
 box(g,metal,w+.108,h+.115,.119,0,y,0,.05)
 box(g,0x090a0d,w+.104,h+.115,.034,0,y,.063,.017)
 panel(g,flat(0xffffff,{map:display}),w,h,0,y,.081)
 ball(g,flat(0x93c5cf),.006,.006,.005,w*.44,y-h/2-.027,.083)
 ball(g,0x0c1620,.019,.016,.006,0,y+h/2+.028,.082)
 base(g,0,.004,.022,mw,.627,.03)
 base(g,0,.046,-.128,mw*.409,.115,.01)
 const glass=tex(512,512,(p)=>{
  p.fillStyle=gradient(p,0,512,487,0,'#17202859','#2745630b','#b7d3ed08','#ffe8ba09','#d8b58421')
  p.fillRect(0,0,512,512)
 })
 panel(g,flat(0xffffff,{map:glass,transparent:true}),w,h,0,y,.082)
 contact(g,map,0,0,w*.8,1.42,.86)
 contact(g,map,0,.068,w*1.38,1.9,.72)
}
function handset(scene,map,display){
 const dock=group(scene,1.753,0,.853,'phone');dock.rotation.y=-.257
 const titanium=solid(0xbcb3a7,.27,.79)
 cyl(dock,titanium,.328,.049,0,.049,0)
 cyl(dock,0x1d1f21,.317,.019,0,.077,0)
 box(dock,titanium,.174,.443,.07,0,.27,-.163,.031)
 const g=group(dock,0,.628,0)
 g.rotation.x=-.23
 rounded(g,.538,1.1,.065,.081,-.034,titanium)
 rounded(g,.523,1.086,.009,.078,.029,0x060508)
 const o=panel(g,flat(0xffffff,{map:display,transparent:true}),.499,1.061,0,0,.046)
 for(const y of [.193,.032])box(g,titanium,.014,.125,.03,-.271,y,0,.006)
 contact(scene,map,1.74,.76,1.44,1.113,.96)
 return o
}
export function office({state,renderer}){
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(42,1,.05,210),map=halo()
 const atmosphere=twilight(scene,camera,renderer)
 const {main,rank,phone,refresh}=monitors(state)
 add(scene,new T.HemisphereLight(0xa3bcff,0x8f5429,.21))
 add(scene,new T.DirectionalLight(0x85b6ff,.31),-6,8,-4)
 add(scene,new T.DirectionalLight(0xffdcc0,.19),1,6,4)
 add(scene,new T.PointLight(0xb2dbff,1.06,3.65,2),-.7,1.093,.38)
 const mullion=solid(0x191c21,.36,.49)
 for(const x of [-10.92,-6.42,-1.89,2.67,7.28,11.72]){
  box(scene,mullion,.096,12,.226,x,0,-3.95)
  box(scene,0x343037,.033,12,.049,x-.044,0,-3.841)
  box(scene,0x0c0d10,.031,12,.032,x+.041,0,-3.824)
 }
 box(scene,0x212123,25,.066,.47,0,-.235,-3.861)
 box(scene,mullion,25,.094,.245,0,-.305,-3.96)
 box(scene,0x141614,27,8,.51,0,-4.348,-3.94)
 const wood=stitch(2048,1024),grain=stitch(1536,528,true)
 const leather=new T.MeshStandardMaterial({map:grain,roughness:.58,metalness:.24,envMapIntensity:.12,bumpMap:grain,bumpScale:.019})
 const desk=box(scene,new T.MeshStandardMaterial({map:wood,roughness:.434,metalness:.07,envMapIntensity:.115,bumpMap:wood,bumpScale:.029}),10.36,.187,4.04,0,-.094,.571,.043)
 box(scene,solid(0x202229,.6,.03),4.226,.022,1.461,.155,.009,1.421,.014)
 box(scene,leather,4.15,.026,1.392,.158,.011,1.414,.012)
 monitor(scene,map,0,1.305,-.054,3.17,1.783,0,main,'desktop')
 monitor(scene,map,-2.419,1.527,.287,1.335,2.373,.41,rank,'rank')
 keyboard(scene)
 contact(scene,map,-.16,1.42,3.14,1.58,.97,.028)
 contact(scene,map,1.212,1.456,.91,1.096,1,.029)
 notepad(scene,map);cup(scene,map)
 const toggle=deskLamp(scene,map);handset(scene,map,phone)
 
 base(scene,.156,.003,1.419,4.239,1.459,.018)
 base(scene,-.152,.029,1.417,2.024,.734,.03)
 base(scene,1.217,.029,1.456,.339,.554,1,-.15)
 base(scene,3.157,.005,-.047,.826,.827,1)
 base(scene,2.513,.005,1.488,.643,.635,1)
 base(scene,1.753,.028,.853,.662,.663,1)
 base(scene,-1.942,.028,1.435,.84,1.059,.026,.225)
 // Desk lamps and city spill illuminate opposite sides of the scene.
 add(scene,new T.PointLight(0xa5d3ff,.74,2.39,2),-2.111,.83,.64)
 const key=add(scene,new T.SpotLight(0xffc386,8,9,1.05,.91,1.64),-3.19,3.18,1.91)
 key.target=add(scene,new T.Object3D(),-1.777,0,1.2)
 key.shadow.autoUpdate=false;key.shadow.needsUpdate=true;key.castShadow=true;key.shadow.bias=-.00017;key.shadow.normalBias=.009;key.shadow.mapSize.set(1024,1024)
 key.shadow.camera.near=.3;key.shadow.camera.far=9;key.shadow.radius=3
 scene.traverse(o=>{
   if(o.material?.isMeshStandardMaterial){
     o.receiveShadow=true;o.castShadow=o!==desk
   }
 })
 function resize(aspect){
   camera.aspect=aspect
   camera.fov=40+Math.max(0,1.81-aspect)*10.5
   camera.position.set(.035,2.265,6.435+Math.max(0,.586-aspect)*15)
   camera.lookAt(.02,.952,.034)
   camera.updateProjectionMatrix()
 }
 resize(1.778)
 return {scene,camera,resize,toggle,refresh,...atmosphere,dispose(){scene.traverse(o=>o.shadow?.dispose());atmosphere.destroy?.();dispose(scene)}}
}

// Scale-independent physical props shared with the walkable office.
export {keyboard,handset,cup,notepad,base,deskLamp}
