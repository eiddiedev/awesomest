// B3 / compute hall. All textures are generated in memory. The grating, cable
// looms, blade housings, heat exchangers and service stairs are actual geometry.
import * as T from 'three'
import {rackSkin, signage, floorSurface, atmosphere, patina, cooling, halo} from './datacenter-mats.js'

const H=Math.PI*.5
const v=(x,y,z)=>new T.Vector3(x,y,z)
const geometry=(width,height,depth)=>new T.BoxGeometry(width,height,depth)
const black=0x11171c, dark=0x27313a, iron=0x485765, silver=0x9ba7a8, zinc=0x869495
const copper=0xb66031, orange=0xea8c25, petrol=0x156777, signal=0xce4125
const frost=0x9edefa

export function datacenter({state={},materials={}}={}){
 const scene=new T.Scene(),obstacles=[]
 scene.name='B3 · Exchange hall'
 scene.background=new T.Color(0x0b151f)
 scene.fog=new T.FogExp2(0x2b4053,.0269)
 scene.environmentIntensity=.084
 const time={value:0},updates=[]
 let serial=5453
 const rand=()=>((serial=Math.imul(serial,1664525)+1013904223>>>0)/4294967296)
 const batches=new Map(), obj=new T.Object3D()
 const cube=geometry(1,1,1),tube=new T.CylinderGeometry(1,1,1,12), ring=new T.TorusGeometry(1,.034,6,46), face=new T.PlaneGeometry()
 const steel=new T.MeshStandardMaterial({metalness:.54,roughness:.37})
 const satin=new T.MeshStandardMaterial({metalness:.32,roughness:.51})
 const enamel=new T.MeshStandardMaterial({metalness:.38,roughness:.29})
 const flat=new T.MeshBasicMaterial()
 const concrete=materials.stone?.(6,2,0x858680)||patina(false)
 const grate=materials.metal?.(2,1,0x6b7377)||patina(true)
 const posts=materials.metal?.(1,3,0x90979a)||grate
 const aged=materials.metal?.(1,1,0xffffff)||patina(true)
 const aprons=materials.stone?.(1,1,0x919694)||patina(false)
 const cast=new Set([satin,grate,posts,aprons,aged])
 const skins=[0,1,2,3].map(i=>rackSkin(i,time))
 const glass=cooling(time)
 const abrasion=patina(true)
 const stencilled=signage('B3','COMPUTE HALL','deck',3.48)
 const flares=halo()
 const paint=(hex,intensity=1)=>new T.Color(hex).multiplyScalar(intensity)
 const white=paint(0xe0f4ff,2.47),yellow=paint(0xffb959,3.1)
 function put(g,m,c,x,y,z,w=1,h=1,d=1,rx=0,ry=0,rz=0,q=null){
   const key=g.id+'-'+m.id
   if(!batches.has(key))batches.set(key,{g,m,instances:[]})
   obj.position.set(x,y,z)
   obj.scale.set(w,h,d)
   if(q)obj.quaternion.copy(q)
   else obj.rotation.set(rx,ry,rz)
   obj.updateMatrix()
   batches.get(key).instances.push([obj.matrix.clone(),c])
 }
 function finish(){
   const tint=new T.Color()
   for (const {m,g,instances} of batches.values()){
     const b=new T.InstancedMesh(g,m,instances.length)
     b.name='B3 / '+(m.name||g.type)
     for(let i=0;i<instances.length;i++){
       const [matrix,c]=instances[i]
       b.setMatrixAt(i,matrix)
       b.setColorAt(i,tint.set(c))
     }
     b.castShadow=cast.has(m)
     b.receiveShadow=m.isMeshStandardMaterial
     scene.add(b)
   }
   batches.clear()
 }
 const box=(x,y,z,w,h,d,c,m=steel,rx=0,ry=0,rz=0)=>put(cube,m,c,x,y,z,w,h,d,rx,ry,rz)
 const light=(x,y,z,w,h,d,c)=>box(x,y,z,w,h,d,c,flat)
 const pipe=(x,y,z,r,h,c,rx=0,rz=0,m=steel)=>put(tube,m,c,x,y,z,r,h,r,rx,0,rz)
 const panel=(x,y,z,w,h,m,ry=0,rx=0,c=0xffffff)=>put(face,m,c,x,y,z,w,h,1,rx,ry)
 const flare=(x,y,z,w,h,c,ry=0)=>panel(x,y,z,w,h,flares,ry,0,c)
 const block=(x,z,w,d,p=.28)=>obstacles.push([x-w*.5-p,x+w*.5+p,z-d*.5-p,z+d*.5+p])
 const up=v(0,1,0)
 function strut(a,b,w,d,c,m=steel,round=false){
   const p=v(...a),q=v(...b),center=p.clone().lerp(q,.5)
   const length=p.distanceTo(q),orientation=new T.Quaternion().setFromUnitVectors(up,q.sub(p).normalize())
   put(round?tube:cube,m,c,center.x,center.y,center.z,w,length,d,0,0,0,orientation)
 }
 const curve=(pts,r,n=13,sides=6)=>new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p=>v(...p))),n,r,sides,false)
 const label=(txt,sub='',style='white',ratio=2)=>signage(txt,sub,style,ratio)
 const hazard=label('','','hazard',7), ventilation=label('','','vent',1)
 const tag=label('CAUTION','HIGH VOLTAGE','warning',1.37)
 const valve=label('16.8°C','RETURN   /   LOOP 02','meter',1.65)
 const seal=label('FIRE DOOR','KEEP CLOSED','red',2)
 const exit=label('EXIT','↑','exit',2.8)
 const signs=['A1','B1','C1','D1','A2','B2','C2','D2','A3','B3','C3','D3'].map((id,i)=>label(id,i%4<2?'TRAINING':'INFERENCE','bay',1.03))
 const station=label('B3','COMPUTE HALL','wall',1.28)
 const noStep=label('WATCH YOUR STEP','','orange',8)
 const north=label('03','CHILLED WATER','wall',1.3)
 const watt=label('04','SWITCHGEAR','wall',1.3)
 const floors=floorSurface(time,rand)
 const full=0xffffff
 // The elevator jamb is added by the tower. The top and cheek walls meet it
 // at z=0 with an exact clear opening of 1.96 m by 2.55 m.
 const half=12.4,roofY=8.9
 box(0,-.139,-17,24.8,.27,34,0x1d252a,satin)
 panel(0,0,-17,24.8,34,floors,0,-H)
 box(0,roofY+.11,-17,24.8,.22,34,0x262f34,steel)
 box(0,roofY*.5,-34.11,24.8,roofY,.22,full,concrete)
 box(0,(roofY+2.55)*.5,.12,1.96,roofY-2.55,.24,full,aprons)
 for(const s of [-1,1]){
   box(s*(half+.98)*.5,roofY*.5,.12,half-.98,roofY,.24,full,concrete)
   box(s*(half+.11),roofY*.5,-17,.22,roofY,34,full,concrete)
   box(s*half,.29,-17,.12,.58,34,0x374953,satin)
   box(s*half,1.85,-17,.057,.14,34,0x9d6427,aged)
   box(s*(half+.98)*.5,.21,-.04,half-.98,.42,.08,dark,satin)
   for(let i=0;i<5;i++){
     const x=s*(1.937+i*2.45)
     box(x,4.633,-.064,.158,8.63,.159,0xa2acae,posts)
     for(const y of [3.876,6.099])box(x,y,-.119,.292,.184,.148,dark,satin)
     for(let i=0;i<3;i++)pipe(x+s*(.153+.155*i),4.737,-.141,.042,8.299,i===0?copper:silver)
   }
   for(const y of [3.671,3.836,6.233]){
     pipe(s*6.2,y,-.283,.069,12.4,y<3.8?petrol:zinc,0,H)
     for(let i=0;i<5;i++)pipe(s*(1.962+i*2.453),y,-.283,.093,.163,iron,0,H)
   }
   box(s*3.502,3.363,-.235,1.784,.178,.37,dark)
   light(s*3.502,3.257,-.301,1.386,.044,.141,frost)
   flare(s*3.502,3.246,-.411,2.083,1.091,0x72bde8,Math.PI)
   for(let i=0;i<4;i++){
     const x=s*(2.061+2.832*i)
     box(x,5.048,-.162,2.22,1.411,.212,iron,satin)
     panel(x,5.048,-.273,2.089,1.321,ventilation,Math.PI)
   }
   panel(s*3.6,1.94,-.012,2.2,1.72,station,Math.PI)
   for(let j=0;j<8;j++)box(s*half,3.94,-1.24-j*4.3,.055,7.88,.043,iron)
 }
 panel(0,2.93,-.022,.91,.327,exit,Math.PI)
 box(0,.24,-33.96,24.8,.48,.08,dark,satin)

 // Raised service walk with dual access stairs, slatted nosings and
 // independent collision strips at the base of the handrails.
 const top=.896, rise=top/7,run=.34,first=2.76,last=12.94,mid=-(first+last)/2
 const span=last-first-14*run
 function height(x,z){
   if(Math.abs(x)>1.54)return 0
   const d=Math.min(-z-first,last+z)
   return Math.max(0,Math.min(top,Math.ceil(d/run)*rise))
 }
 box(0,top-.151,mid,3.04,.294,span,0x445463,grate)
 panel(0,top,mid,3.04,span,floors,0,-H)
 panel(0,top+.003,mid-.635,1.832,.527,stencilled,0,-H)
 for(const z of [-15.341,-25.735])panel(0,.003,z,2.109,.606,stencilled,0,-H)
 for(const end of [1,-1]){
   const start=end>0?-first:-last
   for(let step=0;step<7;step++){
    const z=start-end*(step+.5)*run,y=(step+1)*rise
    box(0,y-.035,z,3.08,.07,.336,0x95a3af,aged)
    box(0,y-.042,z+end*.158,3.04,.075,.023,silver)
    for(let i=0;i<3;i++)box(0,y+.003,z+end*(.124-i*.042),2.97,.005,.015,i?dark:0xe7a82a)
    for(const s of [-1,1]){
      box(s*1.241,y+.001,z,.243,.004,.238,0xd49231,aged)
      light(s*.995,y-.044,z+end*.171,.306,.013,.014,frost)
    }
   }
   for(const s of [-1,1]){
     const a=-end*7*run, x=s*1.485
     strut([x,.04,start],[x,top-.06,start+a],.115,.203,dark,satin)
     for(const u of [.07,.54,1])pipe(x,top*u+.502,start+a*u,.036,1.045,silver)
     for(const y of [.51,1.02])strut([x,y,start],[x,top+y,start+a],.039,.039,y===.51?zinc:orange,y>.51?abrasion:steel,true)
     for(const u of [0,.538,1]){
       pipe(x,top*u+.506,start+a*u,.051,.108,iron,H+.342*end)
       pipe(x,top*u+.967,start+a*u,.053,.066,zinc)
       box(x,top*u+.073,start+a*u,.122,.126,.135,dark)
     }
     for(const u of [.209,.249,.289,.671,.711,.751])pipe(x,top*u+1.02,start+a*u,.041,.046,0x303338,H+.362*end)
     for(const u of [.192,.772])pipe(x,top*u+1.02,start+a*u,.042,.026,0xecd7a2,H+.362*end)
     for(const u of [.169,.581])strut([x,top*u+.062,start+a*u],[x,top*(u+.34)+.467,start+a*(u+.34)],.021,.021,iron,steel,true)
     for(const u of [0,.54,1])pipe(x,top*u+1.017,start+a*u,.05,.102,dark,H+.342*end)
     pipe(x,.531,start,.039,.98,orange,0,0,abrasion)
   }
   panel(0,.089,start+end*.006,.515,.064,noStep,end===1?0:Math.PI)
 }
 for(const s of [-1,1]){
  const x=s*1.485
  block(x+.099*s,mid,.328,last-first+.05)
  box(x,top-.105,mid,.11,.24,span+.06,dark,satin)
  for(let i=0;i<=5;i++){
   const z=mid+span*(i*.2-.5)
   pipe(x,top+.519,z,.033,1.036,silver)
   box(x,top+.062,z,.109,.133,.125,iron)
   pipe(x,top+1.017,z,.052,.084,iron,H)
   pipe(x,top+.519,z,.045,.082,dark,H)
   pipe(x,top+.961,z,.047,.046,zinc)
   box(x,top-.47,z,.139,.873,.139,iron,satin)
  }
  pipe(x,top+1.02,mid,.039,span,orange,H,0,abrasion)
  pipe(x,top+.51,mid,.029,span,zinc,H)
  light(x,top-.135,mid,.125,.031,span-.067,frost)
  for(const y of [.21,.36,.51])pipe(x,y,mid,.053,span,y<.42?dark:copper,H)
  for(let i=0;i<2;i++)strut([x,.092,mid-span/2+i*span/2],[x,top-.16,mid+i*span/2],.059,.062,dark)
 }
 // GPU rows. The frames, opening mechanisms, heat sinks and cable drops
 // sit proud of the perforated rack doors. The two sides use distinct skins.
 const pitch=.85,count=8,length=count*pitch
 const loom=curve([[0,2.44,0],[.122,2.88,.02],[.378,3.17,.1],[.611,3.18,.22],[.901,3.66,.24]],.025,9,5)
 const tail=curve([[0,2.34,0],[.082,2.122,-.066],[.143,1.221,.039],[.134,.46,.095],[0,.342,.18]],.014,8,5)
 const endCaps=label('SFO','CLUSTER   /   07','bay',1.91)
 const bayZ=[-7.68,-18.08,-28.48]
 for(let k=0;k<3;k++)for(const s of [-1,1])for(let outer=0;outer<2;outer++){
   const z0=bayZ[k],x=s*(2.956+outer*3.97),front=x-s*.601,back=x+s*.601,angle=-s*H
   const index=k*4+outer*2+(s+1)/2
   block(x,z0,1.375,length+.2)
   box(x,.112,z0,1.23,.224,length+.065,black,satin)
   box(x,2.587,z0,1.231,.123,length+.05,0x323e45,satin)
   box(x,2.716,z0,1.08,.135,length-.089,dark)
   for(const d of [-1,1]){
    box(x+d*.577,2.776,z0,.033,.079,length,silver)
    box(x+d*.587,.18,z0,.068,.037,length,zinc)
    if(!outer)light(x+d*.597,.162,z0,.038,.017,length-.081,0x74b5d8)
   }
   for(let j=0;j<count;j++){
     const z=z0+pitch*(j-(count-1)*.5)
     box(x,1.391,z,1.19,2.338,pitch-.011,0x1b272e,satin)
     panel(front,1.389,z,.785,2.28,skins[(j+k+outer)%3],angle)
     panel(back,1.389,z,.782,2.281,skins[3],-angle)
     const latch=front-.038*s
     box(front-s*.014,1.397,z-.396,.07,2.366,.045,dark)
     box(latch,1.369,z+.351,.048,.306,.039,black)
     box(latch-s*.027,1.395,z+.351,.035,.143,.036,silver)
     box(front-s*.027,2.49,z,.025,.068,.722,iron)
     for(let u=0;u<4;u++)box(front-s*.016,.37+.523*u,z,.043,.018,.729,0x415562)
     if(j%2===0){
       for(let b=0;b<3;b++){
         put(loom,enamel,[copper,petrol,0x253943][b],x-s*.37,0,z+b*.078,1,1,1,0,s<0?Math.PI:0)
         put(tail,enamel,[dark,copper,petrol][b],back,0,z-.24+b*.041,1,1,1,0,s<0?Math.PI:0)
       }
     }
   }
   for(const end of [-1,1]){
    const z=z0+end*length*.5,ry=end===1?0:Math.PI
    box(x,1.392,z,1.19,2.351,.047,0xc2d7e4,aged)
    for(const d of [-1,1])box(x+d*.546,1.387,z+end*.029,.052,2.351,.086,iron)
    box(x,1.996,z+end*.042,.906,.899,.05,black,satin)
    for(const d of [-1,1])for(const y of [.317,1.214,1.544,2.464])pipe(x+d*.482,y,z+end*.051,.015,.049,silver,H)
    for(let n=0;n<3;n++)box(x-.317+n*.317,.318,z+end*.031,.244,.031,.02,black)
    panel(x,.236,z+end*.049,.761,.078,hazard,ry)
    panel(x,1.993,z+end*.07,.866,.846,signs[index],ry)
    panel(x,.774,z+end*.032,.835,.7,ventilation,ry)
    panel(x+s*.26,1.34,z+end*.033,.219,.16,tag,ry)
    panel(x-s*.216,1.343,z+end*.033,.282,.147,endCaps,ry)
    box(x,2.538,z+end*.095,1.066,.068,.152,dark,satin)
    light(x,2.508,z+end*.151,.836,.022,.075,outer?yellow:white)
    flare(x,2.491,z+end*.19,1.51,.352,outer?0xf99129:0x9ed5f2,ry)
    for(const d of [-1,1]){
     const xx=x+d*.497
     box(xx,.228,z+end*.065,.108,.42,.109,0xdb8628,aged)
     for(let k=0;k<2;k++)box(xx,.17+.129*k,z+end*.065,.11,.062,.111,black)
    }
   }
 }


 // Overhead ladder trays, feeder pipes, couplings, splice boxes and hangers.
 for(const s of [-1,1])for(const [row,x] of [[0,3.49*s],[1,7.466*s]]){
   const side=row===0?s:-s
   for(const d of [-1,1]){
     box(x+d*.307,3.699,-17,.046,.171,33,iron)
     box(x+d*.305,3.639,-17,.071,.049,33.01,silver)
   }
   for(let i=0;i<81;i++)box(x,3.641,-.58-i*.409,.583,.026,.056,zinc)
   for(let i=0;i<5;i++)pipe(x+(.106*i-.213),3.718,-17,.052,33,[dark,copper,iron,petrol,black][i],H)
   for(let i=0;i<8;i++){
     const z=-2.17-i*4.225
     box(x,3.599,z,.799,.061,.108,dark)
     for(const d of [-1,1])pipe(x+d*.367,5.295,z,.014,3.377,zinc)
   }
   for(let k=0;k<3;k++){
     const z=bayZ[k], X=x-side*1.053
     for(let i=0;i<3;i++){
       const zz=z-2.36+2.36*i
       box(X,3.382,zz,.231,.092,2.089,dark,satin)
       box(X,3.424,zz,.103,.081,2.01,zinc)
       light(X,3.328,zz,.128,.016,1.96,row?yellow:white)
       for(const d of [-1,1])box(X+side*.538,3.51,zz+d*.766,1.268,.109,.039,iron)
     }
   }
   for(let i=0;i<2;i++){
     const X=x+side*(.691+.345*i),Y=4.196+row*.532
     pipe(X,Y,-17,.147,33.96,i?(s>0?petrol:copper):silver,H,0,enamel)
     for(let j=0;j<7;j++){
       const z=-1.132-j*5.109
       pipe(X,Y,z,.162,.234,iron,H)
       for(const a of [-1,1])pipe(X,Y,z+.096*a,.182,.049,silver,H)
     }
   }
 }
 // I-section columns, corner guards and trusses. Space for forklift traffic
 // across each end aisle is preserved in the obstacle map.
 const columns=[-3.302,-13.026,-23.31,-31.567]
 for(const z of columns){
   box(0,7.928,z,24.7,.679,.198,0x435762,posts)
   for(const y of [7.59,8.252])box(0,y,z,24.719,.077,.522,silver,satin)
   box(0,6.392,z,24.6,.171,.256,zinc,satin)
   for(let i=0;i<16;i++)strut([-12.24+i*1.53,i%2?7.583:6.438,z],[-12.24+(i+1)*1.53,i%2?6.438:7.583,z],.148,.175,iron)
   for(const s of [-1,1])for(const n of [0,1]){
     const x=s*(4.812+n*5.765)
     block(x,z,.682,.634)
     box(x,.286,z,.682,.576,.632,0xbcc1bc,aprons)
     box(x,3.883,z,.15,7.766,.41,0xc4d7e2,aged)
     for(const a of [-1,1]){
       box(x,3.848,z+a*.224,.433,7.696,.078,0xc9d7e1,aged)
       box(x,.91,z+a*.274,.447,.742,.044,orange,aged)
       panel(x,.962,z+a*.301,.421,.133,hazard,a===1?0:Math.PI)
       box(x,1.884,z+a*.27,.391,.485,.017,dark)
       panel(x,1.885,z+a*.283,.34,.261,tag,a===1?0:Math.PI)
       strut([x,5.111,z],[x+a*1.886,6.383,z],.18,.229,iron,satin)
       for(const b of [-1,1])box(x+a*.161,.391,z+b*.229,.098,.61,.096,orange,enamel)
     }
     for(const y of [.594,1.298,4.923,6.278])box(x,y,z,.505,.079,.572,dark)
     const X=x-s*.245
     box(X,2.69,z,.189,.623,.196,black)
     light(X-s*.103,2.729,z,.075,.392,.166,n?frost:yellow)
     for(const a of [-1,1])flare(X-s*.152,2.731,z+a*.07,1.667,1.96,n?0x93c1eb:0xf77919,a<0?Math.PI-.666*s:.666*-s)
   }
 }
 for(let i=0;i<21;i++){
   const x=i*1.18-11.8
   box(x,8.622,-17,.125,.377,34,iron)
   box(x,8.449,-17,.274,.068,34,0x586a73)
   if(i%3===0){
     pipe(x+.319,8.521,-17,.094,34,silver,H)
     pipe(x+.552,8.529,-17,.111,34,copper,H)
   }
 }
 // Upper level service bridge. Ribbed deck with toe boards and guard rail.
 for(const z of [-13.026,-23.31]){
   box(0,4.523,z,24.78,.177,1.381,dark,satin)
   for(const a of [-1,1]){
    const Z=z+a*.661
    box(0,4.611,Z,24.77,.221,.072,silver,grate)
    box(0,4.733,Z,24.77,.093,.061,orange,enamel)
    for(let i=0;i<19;i++)box(-11.73+1.30*i,5.148,Z,.042,1.064,.053,zinc)
    for(const y of [5.14,5.684])pipe(0,y,Z,.039,24.77,y===5.14?zinc:orange,0,H,abrasion)
    for(let i=0;i<3;i++){
      const x=(i-1)*8.09
      box(x,4.415,Z,.409,.142,.196,dark,satin)
      light(x,4.354,Z,.282,.067,.091,yellow)
      flare(x,4.337,Z+a*.101,1.489,1.202,0xff8327,a<0?Math.PI:0)
    }
   }
   for(const x of [-3.98,-1.99,0,1.99,3.98])box(x,4.398,z,.077,.111,1.388,zinc)
   for(const a of [-1,1])pipe(0,4.201,z+a*.26,.119,24.8,a===1?copper:iron,0,H)
 }
 // Secondary return plenums, three independently plumbed volume buffers,
 // service valves and gauge faces along the west side.
 const barrel=new T.CylinderGeometry(1,1,1,28)
 const elbow=curve([[0,0,0],[0,.607,0],[-.119,.929,0],[-.439,1.063,0],[-1.239,1.063,0]],.176,17,12)
 for(let k=0;k<3;k++){
   const z0=bayZ[k]
   panel(-12.367,5.398,z0,3.94,3.032,north,H)
   panel(12.367,2.46,z0+2.652,1.534,1.18,watt,-H)
   for(const a of [-1,1]){
     const z=z0+a*1.722,x=-11.077
     block(x,z,2.638,2.127)
     box(x,.155,z,2.187,.307,2.136,iron,satin)
     put(barrel,abrasion,0xc0cdd6,x,1.61,z,.873,2.667,.873)
     for(let i=0;i<16;i++){
       const a=Math.PI*i/8
       box(x+Math.sin(a)*.874,1.581,z+Math.cos(a)*.874,.017,2.173,.019,iron)
       pipe(x+Math.sin(a)*.851,2.928,z+Math.cos(a)*.851,.026,.092,silver)
     }
     for(const y of [.903,2.126])put(barrel,steel,zinc,x,y,z,.886,.036,.886)
     for(let i=0;i<18;i++)box(x+1.053,.836+i*.087,z+.141,.037,.013,i%5===0?.116:.055,silver)
     flare(x+1.133,1.619,z,.629,2.718,0x3dc9f5,H)
     panel(x+.771,1.534,z+.437,.241,.186,tag,H+.54)
     for(const [y,h,r,c] of [[.466,.126,.901,black],[.58,.102,.913,silver],[2.455,.086,.885,petrol],[2.79,.211,.925,silver],[2.973,.12,.781,zinc],[3.081,.151,.312,iron]]){
       put(barrel,steel,c,x,y,z,r,h,r)
     }
     put(elbow,enamel,a<0?petrol:signal,x,3.1,z)
     pipe(x+.919,1.601,z,.11,2.042,black)
     pipe(x+1.035,1.603,z,.064,1.722,frost,0,0,glass)
     for(const y of [.721,2.448]){
       pipe(x+1.035,y,z,.119,.142,silver)
       pipe(x+.908,y,z,.093,.337,iron,0,H)
     }
     box(x+.932,1.595,z-.365,.212,.367,.557,dark)
     panel(x+1.049,1.594,z-.365,.495,.295,valve,H)
     for(let i=0;i<3;i++)pipe(x+.803+(i&1)*.077,1.745,z+.612+i*.182,.065,3.417,i?iron:copper)
     put(ring,enamel,signal,x+1.013,1.368,z+.832,.189,.189,.369,0,H)
     for(const angle of [0,Math.PI/3,Math.PI*2/3])box(x+1.013,1.368,z+.832,.029,.37,.025,signal,enamel,angle)
     pipe(x+.968,1.368,z+.832,.047,.216,zinc,0,H)
   }
   // East gallery. Backlit service glazing with framing and sparse blinds.
   box(12.103,5.413,z0,.562,2.734,8.68,0x344554,satin)
   for(let i=0;i<7;i++){
     const z=z0+(i-3)*1.172
     const tone=paint(k===1?0x71b4de:0xffbd71,(i%4===0?.36:1)*(i%3===0?1.58:1))
     light(11.815,5.479,z,.049,2.021,1.108,tone)
     box(11.736,5.432,z-.569,.118,2.242,.086,black)
     for(let j=0;j<(i%4+1)*2;j++)box(11.682,6.489-j*.113,z,.162,.057,1.141,iron,steel,0,0,-.362)
     for(const y of [4.469,5.793,6.511])box(11.699,y,z,.224,.073,1.174,zinc)
   }
   box(11.622,4.287,z0,.673,.16,8.805,iron,satin)
   const x=11.748
   block(x,z0-.931,1.284,5.04)
   for(let i=0;i<5;i++){
     const z=z0+.998-i*.98
     box(x,1.497,z,1.249,2.994,.978,0x939c9c,satin)
     box(x-.655,1.54,z,.079,2.675,.913,0x99aeb1,posts)
     panel(x-.697,.655,z,.695,.719,ventilation,-H)
     panel(x-.698,2.446,z,.337,.245,tag,-H)
     box(x-.72,1.626,z-.287,.063,.376,.049,black)
     for(let b=0;b<3;b++)light(x-.699,1.934,z+.082*b,.02,.043,.043,b?0x7ac768:0xff9729)
   }
 }
 for(const s of [-1,1])for(let i=0;i<3;i++)pipe(s*11.864,3.369+i*.235,-17,.096,34,[iron,signal,zinc][i],H)


 // Air handler on the far wall. Tapered vanes turn behind a stationary
 // protective grille; each spoke is projected over the glowing plenum.
 const fan=v(0,3.697,-33.575)
 const wheel=new T.Group()
 scene.add(wheel)
 wheel.position.copy(fan)
 const circle=new T.CircleGeometry(1,64)
 const perimeter=new T.TorusGeometry(2.429,.164,14,76)
 put(perimeter,abrasion,0x9ca7aa,0,fan.y,-33.389)
 box(0,fan.y,-33.781,5.625,5.527,.132,0x7c9198,posts)
 for(const s of [-1,1]){
   const x=2.753*s
   box(x,3.268,-33.542,.217,6.497,.294,0x757e81,satin)
   box(x,.487,-33.47,.631,.972,.831,0xb6c2c2,aprons)
   box(x,.986,-33.47,.724,.108,.857,dark)
   block(x,-33.533,.729,.869)
   for(const d of [-1,1]){
     box(x,fan.y+1.597*d,-33.372,.116,1.488,.067,orange,abrasion)
     strut([x,fan.y+d*.866,-33.486],[s*.931,fan.y+d*2.712,-33.486],.134,.111,iron)
     panel(s*2.333,fan.y+d*2.292,-33.535,.349,.257,tag)
   }
   box(s*1.454,.692,-33.426,2.573,.627,.548,0x728088,posts)
   panel(s*1.454,.691,-33.142,1.924,.521,ventilation)
   for(const a of [-1,1]){
    box(s*1.456+a*.869,1.148,-33.353,.221,.162,.196,iron)
    light(s*1.456+a*.869,1.148,-33.236,.176,.079,.048,yellow)
    flare(s*1.456+a*.869,1.148,-33.177,.895,1.377,0xff5c1b)
   }
 }
 box(0,6.453,-33.45,5.804,.192,.277,zinc)
 box(0,1.036,-33.45,5.804,.126,.277,orange,abrasion)
 for(let i=0;i<44;i++){
   const a=i*Math.PI/22
   pipe(2.423*Math.sin(a),fan.y+2.423*Math.cos(a),-33.219,.048,.101,iron,H)
 }
 for(let i=0;i<3;i++)put(ring,steel,dark,0,fan.y,-33.237,.873+.566*i,.873+.566*i,.347)
 for(let i=0;i<9;i++)pipe(0,fan.y-1.783+i*.444,-33.691,.052,Math.sqrt(4.905-(i-4)*(i-4)*.197)*2,dark,0,H)
 put(circle,flat,paint(0xffa04b,3.74),0,fan.y,-33.699,2.231,2.231)
 for(let i=0;i<5;i++){
   const r=[2.282,2.178,1.776,1.252,.677][i]
   put(ring,steel,i===1?orange:silver,0,fan.y,-33.315,r,r,i<2?4.3:.597)
 }
 for(let i=0;i<12;i++){
   const a=i*Math.PI/6
   box(0,fan.y,-33.353,.025,4.398,.033,dark,steel,0,0,a)
 }
 pipe(0,fan.y,-33.422,.453,.462,dark,H)
 pipe(0,fan.y,-33.166,.299,.118,orange,H)
 pipe(0,fan.y,-33.103,.177,.037,zinc,H)
 block(0,-33.573,4.721,.993)
 const vane=new T.Shape()
 vane.moveTo(-.17,.26);vane.quadraticCurveTo(-.35,1.241,-.756,1.945)
 vane.lineTo(.259,2.105);vane.quadraticCurveTo(.113,1.388,.074,.267);vane.closePath()
 const blades=new T.InstancedMesh(new T.ShapeGeometry(vane,6),new T.MeshStandardMaterial({color:0x192226,metalness:.4,side:T.DoubleSide}),10)
 for(let i=0;i<10;i++)blades.setMatrixAt(i,new T.Matrix4().makeRotationZ(i*Math.PI*.2))
 wheel.add(blades)
 updates.push(t=>wheel.rotation.z=-.533*t)
 for(const s of [-1,1]){
   const x=s*5.305
   box(x,1.755,-33.928,2.592,3.511,.135,black,satin)
   for(const a of [-1,1]){
     box(x+a*.559,1.612,-33.821,1.093,3.221,.102,0x627384,posts)
     box(x+a*.548,2.124,-33.754,.414,.421,.05,black)
     light(x+a*.548,2.132,-33.722,.344,.363,.029,frost)
     box(x+a*.552,1.062,-33.749,.83,.088,.098,iron)
   }
   panel(x,3.705,-33.8,.913,.326,exit)
   panel(x-.549,1.528,-33.745,.405,.203,seal)
   for(const X of [3.521,7.126,9.239,10.982]){ 
     pipe(s*X,4.434,-33.578,.264,8.784,X<4?petrol:iron)
     for(const y of [.581,3.421,6.545])pipe(s*X,y,-33.578,.292,.176,zinc)
     block(s*X,-33.582,.571,.835)
   }
   const signX=s*8.013
   panel(signX,1.638,-.037,1.462,.423,seal,Math.PI)
   for(let i=0;i<3;i++){
    const xx=s*(5.49+.472*i)
    box(xx,1.216,-.248,.457,2.446,.489,0x8d989d,satin)
    panel(xx,1.879,-.496,.246,.18,tag,Math.PI)
    box(xx,1.017,-.519,.147,.277,.103,signal)
    pipe(xx,3.721,-.126,.033,2.537,zinc)
   }
   block(s*5.96,-.273,1.475,.573)
 }
 // A rolled-up commissioning station beside A2. Keep both lines of sight open.
 const cx=-3.101,cz=-14.18
 block(cx,cz,1.261,.676)
 for(const z of [cz-.269,cz+.269])for(const x of [cx-.502,cx+.502]){
   pipe(x,.101,z,.077,.05,black,H)
   box(x,.53,z,.045,.794,.045,silver)
 }
 for(const y of [.222,.863])box(cx,y,cz,1.219,.086,.688,signal,enamel)
 for(let i=0;i<4;i++){
   box(cx,.317+i*.145,cz,.998,.126,.534,0x91371d)
   box(cx,.328+i*.145,cz+.294,.804,.019,.063,silver)
 }
 box(cx,.931,cz,.578,.035,.371,dark)
 box(cx,1.095,cz-.176,.571,.335,.027,black,steel,-.178)
 panel(cx,1.095,cz-.155,.542,.3,label('RACK A2','THERMAL LOAD','scope',1.807),0,-.178)
 for(let i=0;i<6;i++)for(let j=0;j<13;j++)box(cx+(j-6)*.037,.953,cz+i*.032-.121,.03,.009,.026,black)
 box(cx,.95,cz+.121,.164,.006,.09,0x67737b)
 for(let i=0;i<3;i++)box(cx-.394,.914+i*.011,cz+.066,.176,.009,.257,i===0?orange:0xb8b298,satin,0,.16-i*.055)
 box(cx-.392,.953,cz+.037,.012,.012,.156,black,steel,0,.312)
 const diagnostic=curve([[0,0,0],[.241,-.187,.076],[.26,-.658,.095],[.414,-.892,.123],[.544,-.978,-.116],[.441,-.904,-.289],[.279,-.781,-.151],[.396,-.311,-.179],[.511,.154,-.193]],.012,27,6)
 put(diagnostic,enamel,black,cx+.248,.925,cz-.135)
 pipe(cx+.442,1.005,cz+.025,.055,.202,0xd48326)
 pipe(cx+.442,1.11,cz+.025,.046,.02,black)
 // Broad banks of high-output work lights and gridded warm inspection shafts.
 const slices=[]
 for(const z of [-7.332,-17.744,-28.22]){
   if(z>-27){
     slices.push([11.571,5.885,z+1.254,-9.98,-6.16,4.793,0xffab57,.512])
     slices.push([-10.639,6.039,z+.792,6.123,-5.86,1.591,0x44a4ff,.326])
   }
   for(const s of [-1,1]){
     const X=s*2.361
     box(X,7.475,z,2.608,.199,3.612,iron)
     for(let i=0;i<5;i++){
       const Z=z+(i-2)*.691
       light(X,7.365,Z,2.367,.044,.567,s<0?yellow:white)
       box(X,7.298,Z-.316,2.603,.132,.069,dark)
     }
     for(const dx of [-1,0,1])box(X+dx*1.205,7.294,z,.068,.151,3.572,dark)
     if(s<0||z<-12)slices.push([X,7.289,z,5.28,-7.1,2.586,s===-1?0xffac55:0x83c9f5,s===-1?1.028:.329])
   }
 }
 const mist=atmosphere(slices,time,rand)
 scene.add(mist)
 scene.add(new T.HemisphereLight(0x78bdea,0x556986,.332))
 const key=new T.DirectionalLight(0xffb975,1.737)
 key.target.position.set(.193,.172,-15.971)
 key.position.copy(key.target.position).add(v(-12,17.5,-6.32))
 key.castShadow=true
 Object.assign(key.shadow.camera,{left:-21,right:21,bottom:-15,top:15,near:.5,far:46})
 key.shadow.camera.updateProjectionMatrix()
 key.shadow.mapSize.set(2048,2048)
 key.shadow.bias=-.0003
 key.shadow.normalBias=.012
 key.shadow.autoUpdate=false
 key.shadow.needsUpdate=true
 scene.add(key,key.target)
 function bulb(c,x,y,z,power,reach=13){
   const l=new T.PointLight(c,power,reach,2)
   l.position.set(x,y,z);scene.add(l)
 }
 bulb(0x389cf1,-1.517,2.683,-3.146,8.66)
 bulb(0xff8433,4.511,2.724,-3.211,10.9)
 bulb(0x4ea7ef,.276,2.923,-10.973,12.8)
 bulb(0x4991ce,-2.291,3.494,-21.694,15.4,21)
 bulb(0xff932e,1.34,3.504,-6.523,9.07,6.913)
 bulb(0x389fe4,-8.702,3.583,-12.87,14,17)
 bulb(0xff6925,-.22,2.734,-32.974,14.89)
 finish()
 return {
   scene,obstacles,height,bounds:[-12.028,12.028,-33.606,-.3],
   update(t,dt){time.value=t;for(const cb of updates)cb(t,dt)}
 }
}

