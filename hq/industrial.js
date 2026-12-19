import * as T from 'three'
import { Reflector } from 'three/addons/objects/Reflector.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

const H = Math.PI / 2, fronts = ['36F','32F','8F','B3']
const names = ['总裁办公室','董事会议室','发布中心','算力中心']
const wayfinding=['EXECUTIVE','BOARDROOM','AUDITORIUM','COMPUTE']

function seed(n) {
  return () => ((n = Math.imul(n,1664525)+1013904223 >>> 0) / 4294967296)
}
function paint(w,h,painter) {
  const c = document.createElement('canvas')
  c.width=w; c.height=h
  painter(c.getContext('2d'),w,h)
  const map=new T.CanvasTexture(c)
  map.colorSpace=T.SRGBColorSpace
  map.anisotropy=4
  return map
}
function grade(p,x,y,stops) {
  const g=p.createLinearGradient(0,0,x,y)
  stops.forEach((s,i)=>Array.isArray(s)?g.addColorStop(...s):g.addColorStop(i/(stops.length-1),s))
  return g
}
function light(p,x,y,w,h,c,a=1) {
  p.save();p.translate(x,y);p.scale(w,h);p.globalAlpha=a
  const g=p.createRadialGradient(0,0,0,0,0,1)
  g.addColorStop(0,c);g.addColorStop(.29,c+'66');g.addColorStop(1,c+'00')
  p.fillStyle=g;p.fillRect(-1,-1,2,2);p.restore()
}
function grain(p,w,h,amount,brush=0,n=19) {
  const rng=seed(n), img=p.getImageData(0,0,w,h), d=img.data
  for(let y=0,i=0;y<h;y++){
    let stripe=(rng()-.5)*brush
    for(let x=0;x<w;x++,i+=4){
      if(rng()<.016)stripe=(rng()-.5)*brush
      const v=(rng()-.5)*amount+stripe
      d[i]+=v;d[i+1]+=v;d[i+2]+=v
    }
  }
  p.putImageData(img,0,0)
}
function kit(){
  const scene=new T.Scene(), camera=new T.PerspectiveCamera(55,16/9,.036,48)
  const mats=new Set(),geos=new Set(),maps=new Set(),batches=new Map(),cache=new Map()
  const boxGeo=new T.BoxGeometry(), flatGeo=new T.PlaneGeometry()
  function basic(c,extra={}){
    let m=new T.MeshBasicMaterial({...c?.isTexture?{map:c}:{color:c},...extra})
    mats.add(m)
    if(m.map)maps.add(m.map)
    return m
  }
  function mat(c){
    if(c.isMaterial)return c
    if(!cache.has(c))cache.set(c,basic(c))
    return cache.get(c)
  }
  function mesh(g,c,x,y,z,rx=0,ry=0,rz=0){
    const m=mat(c),o=new T.Mesh(g,m)
    geos.add(g);mats.add(m)
    o.position.set(x,y,z);o.rotation.set(rx,ry,rz);scene.add(o)
    return o
  }
  function face(x,y,z,w,h,c,ry=0,rx=0) {
    const o=mesh(flatGeo,c,x,y,z,rx,ry)
    o.scale.set(w,h,1)
    return o
  }
  const dummy=new T.Object3D()
  function batch(g,c,x,y,z,w,h,d,rx=0,ry=0,rz=0,action=''){
    const m=mat(c), id=g.id+'_'+m.id+action
    if(!batches.has(id))batches.set(id,{g,m,action,parts:[]})
    dummy.position.set(x,y,z);dummy.scale.set(w,h,d);dummy.rotation.set(rx,ry,rz)
    dummy.updateMatrix();batches.get(id).parts.push(dummy.matrix.clone())
  }
  const box=(x,y,z,w,h,d,c,action)=>batch(boxGeo,c,x,y,z,w,h,d,0,0,0,action)
  function finish(){
    for(const {g,m,parts,action} of batches.values()){
      const o=new T.InstancedMesh(g,m,parts.length)
      if(action)o.userData.action=action
      parts.forEach((v,i)=>o.setMatrixAt(i,v))
      geos.add(g);mats.add(m);scene.add(o)
    }
    batches.clear()
  }
  function dispose(){
    scene.traverse(o=>{if(o.isInstancedMesh || o.isReflector)o.dispose()})
    for(const item of [...geos,...mats,...maps])item.dispose()
    scene.clear()
  }
  return {scene,camera,mesh,face,box,batch,basic,finish,dispose,flatGeo,boxGeo,maps}
}

function rackFront(index) {
  return paint(384,1280,(p,w,h)=>{
    const rand=seed(120+index), cool='#69e8ff',warm='#ffb658'
    p.fillStyle='#050a0d';p.fillRect(0,0,w,h)
    const dot=(x,y,c,r=3)=>{
      p.fillStyle=c;p.fillRect(x-r,y-r,r*2,2*r)
      light(p,x,y,19,19,c,.45);light(p,x,y,8,8,'#ffffff',.45)
    }
    for(let i=0;i<12;i++){
      const y=i*104+14
      p.save();p.translate(0,y)
      p.fillStyle=grade(p,0,98,['#526370','#1c303b','#142029','#101619','#0a1013']);p.fillRect(4,0,376,95)
      p.fillStyle='#0a1015';p.fillRect(17,8,350,73)
      for(let j=0;j<6;j++){
        const x=24+j*46
        p.fillStyle=grade(p,0,59,['#2c3d47','#16232b','#0c141b']);p.fillRect(x,12,43,65)
        p.fillStyle='#080e11'
        for(let s=0;s<8;s++)p.fillRect(x+4,17+s*5,33,3)
        p.fillStyle='#41525c';p.fillRect(x+3,63,34,3)
        if(rand()<.65)dot(x+32,70,rand()<.27?warm:cool,1.65)
      }
      p.fillStyle='#19242c';p.fillRect(302,11,52,66)
      p.fillStyle='#899598';p.fillRect(309,19,37,8)
      for(let j=0;j<3;j++)if(rand()<.8)dot(316+j*13,50,j===0?warm:cool,3.4)
      if(i%4===index%4){
        p.fillStyle='#05657a';p.fillRect(88,24,135,27)
        p.fillStyle='#63d3dd';p.fillRect(90,24,128,3)
        p.font='bold 14px monospace';p.fillText('NV  •  ARRAY',103,44)
      }
      p.fillStyle='#4c5f67';p.fillRect(0,0,384,2)
      p.restore()
    }
    p.fillStyle='#05090aaa'
    for(let y=0;y<h;y+=7)for(let x=(y%2)*3;x<w;x+=7)p.fillRect(x,y,3,3)
    p.fillStyle=grade(p,w,0,['#010307e0','#4d778219','#08151a22','#13182200','#071319ce'])
    p.fillRect(0,0,w,h)
    p.fillStyle=grade(p,0,h,['#81a3ac38','#5f777910','#0e191c22','#03050892'])
    p.fillRect(0,0,w,h)
    grain(p,w,h,8)
  })
}

function deckTexture(){
  return paint(512,3072,(p,w,h)=>{
    const tile=128
    p.fillStyle=grade(p,w,0,['#040709','#12222b','#384852','#506470','#394c59','#13222a','#040709'])
    p.fillRect(0,0,w,h)
    for(let i=0;i<=h;i+=tile){
      if(i%512===0)light(p,w/2,i,210,230,'#7c98aa',.25)
      for(let j=0;j<w;j+=tile){
        p.strokeStyle='#0c1319';p.strokeRect(j+.5,i+.5,tile-1,tile-1)
        p.strokeStyle='#9cb0bd55';p.strokeRect(j+2,i+2,tile-4,tile-4)
        if(j===0||j===384){
          p.fillStyle='#03060999'
          for(let u=0;u<12;u++)for(let v=0;v<3;v++)p.fillRect(j+9+v*38,i+12+u*9,31,4)
        }
      }
    }
    for(const x of [107,401]){
      p.fillStyle='#96713d';p.fillRect(x,0,5,h)
      for(let i=0;i<h;i+=256){
        p.fillStyle='#d4ab60';p.fillRect(x-.5,i,6,38)
      }
    }
    grain(p,w,h,20)
  })
}

function reflection(world, deck, w,d,z){
  // Blur in reflected screen space to suggest a rough, waxed floor.
  const shared=Reflector.ReflectorShader
  const shader={
    uniforms:{...shared.uniforms,baseMap:{value:null}},
    vertexShader:'varying vec2 tiles;\n'+shared.vertexShader.replace('vUv = textureMatrix','tiles=uv; vUv = textureMatrix'),
    fragmentShader:`
      uniform sampler2D tDiffuse;
      uniform sampler2D baseMap;
      varying vec4 vUv;
      varying vec2 tiles;
      void main(){
        vec2 st=vUv.xy/vUv.w;
        vec3 base=texture2D(baseMap,tiles).rgb;
        vec3 bounce=vec3(0.);
        for(int i=0;i<13;i++){
          float a=float(i)*2.399963;
          vec2 dp=vec2(cos(a)*.0035,sin(a)*.006)*sqrt(float(i));
          bounce+=texture2D(tDiffuse,st+dp).rgb;
        }
        float reflectance=.032+.22*pow(max(0.,1.-abs(tiles.x-.5)*2.),.42);
        gl_FragColor=vec4(base*.53+bounce*(reflectance/7.3),1.);
        #include <colorspace_fragment>
      }`
  }
  const floor=new Reflector(new T.PlaneGeometry(w,d),{textureWidth:448, textureHeight:280,multisample:0,clipBias:.001,shader})
  floor.material.uniforms.baseMap.value=deck
  floor.position.set(0,0,z);floor.rotation.x=-H;world.scene.add(floor);world.maps.add(deck)
  const dispose=floor.dispose
  floor.dispose=()=>{floor.geometry.dispose();dispose()}
}

function serverRoom(state){
  const K=kit(), {scene,camera,batch,box,face,basic,flatGeo}=K
  scene.background=new T.Color(0x1e3647)
  scene.fog=new T.FogExp2(0x355569,.060)
  const click='computePanel', end=-10.3
  const tube=new T.CylinderGeometry(1,1,1,20)
  scene.add(new T.HemisphereLight(0xdcefff,0x354756,1.25))
  const key=new T.DirectionalLight(0xc9edff,2.0)
  key.position.set(-1,-2,2);scene.add(key)
  function metal(c){return new T.MeshPhongMaterial({color:c,specular:0x8b9ba7,shininess:32})}
  const steel=metal(0x566d79), dark=metal(0x26313b), copper=metal(0x925029)
  const led=paint(128,128,p=>light(p,64,64,64,64,'#ffffff'))
  const bloom=(c,a)=>basic(led,{color:c,transparent:true,depthWrite:false,opacity:a,blending:T.AdditiveBlending})
  const mist=bloom(0x7acbff,.18), white=bloom(0xc2e8ff,.33)
  const lights=[bloom(0x55eaff,.56),bloom(0xffa755,.55),bloom(0x69ccff,.55),bloom(0xffc277,.47)]
  const fronts=[0,1,2,3].map(rackFront)
  const strips=paint(256,64,p=>{
    p.fillStyle='#0a1016';p.fillRect(0,0,256,64)
    for(let i=0;i<29;i++){
      p.fillStyle='#344a58';p.fillRect(7+i*8.5,9,2,48)
    }
  })
  const random=seed(138)
  for(const s of [-1,1]){
    const tilt=-s*H
    const tint=bloom(0x92c7ec,.10)
    for(let i=0;i<15;i++){
      const z=1.86-i*.79
      box(s*1.526,1.225,z,.80,2.45,.784,0x101d25,click)
      box(s*1.117,1.206,z,.034,2.295,.763,0x05090e,click)
      batch(flatGeo,fronts[(i+(s>0?1:0))%4],s*1.088,1.213,z,.666,2.02,1,0,tilt,0,click)
      for(const k of [-1,1]){
        box(s*1.086,1.211,z+k*.353,.072,2.236,.037,dark,click)
        box(s*1.046,1.211,z+k*.368,.008,2.214,.005,0x394951,click)
      }
      box(s*1.041,1.291,z+s*.311,.052,.351,.037,0x070b0c,click)
      box(s*1.011,1.303,z+s*.311,.014,.241,.024,steel,click)
      box(s*1.073,2.342,z,.062,.144,.73,dark,click)
      batch(flatGeo,strips,s*1.037,2.342,z,.483,.104,1,0,tilt,0,click)
      box(s*1.035,2.34,z+s*.307,.013,.073,.035,i%4===1?0xffb463:0x80b7bd,click)
      box(s*1.083,.103,z,.128,.147,.78,0x080d10,click)
      box(s*1.01,.165,z,.026,.015,.761,0x213039,click)
      box(s*1.072,2.45,z,.109,.054,.758,steel,click)
      box(s*1.15,2.569,z,.122,.191,.658,0x16252d,click)
      for(let k=0;k<12;k++){
        const y=2.127-k*.164
        if(random()<.24)continue
        const color=Math.floor(random()*4), dz=z+s*(color%2?.209:-.209)
        box(s*1.080,y,dz,.006,.009,.022,color%2?0xffcd83:0x79ecff,click)
        batch(flatGeo,lights[color],s*1.052,y,dz,.235,.087,1,0,tilt)
      }
      if(i<7){
        batch(flatGeo,tint,s*1.076,1.825,z,.802,1.57,1,0,tilt)
        batch(flatGeo,tint,s*1.076,.537,z,.61,.944,1,0,tilt)
      }
      if(i<10){
        const tag=paint(128,64,(p,w,h)=>{
          p.fillStyle='#97a9aa';p.fillRect(0,0,w,h)
          p.fillStyle='#24353d';p.font='bold 33px monospace';p.textAlign='center'
          p.fillText((s<0?'A':'B')+'-'+('0'+i).slice(-2),64,45)
        })
        face(s*1.034,2.345,z-s*.275,.135,.069,tag,tilt).userData.action=click
      }
    }
    box(s*1.063,2.719,-4,.085,.095,13.0,dark)
    box(s*.93,2.735,-4,.051,.025,13.0,0x65808b)
    for(let j=0;j<4;j++){
      const x=s*(.43+.158*j), y=2.895-.045*j, r=[.045,.073,.049,.036][j]
      batch(tube,[steel,dark,steel,copper][j],x,y,-4,r,13,r,H)
      for(let i=0;i<8;i++)batch(tube,dark,x,y,1.3-i*1.58,r+.009,.066,r+.009,H)
    }
    for(let i=0;i<18;i++){
      const z=2.010-i*.727
      box(s*.753,2.679,z,.679,.031,.052,dark)
      box(s*.952,2.931,z,.029,.547,.028,dark)
    }
  }
  box(0,3.125,-4,4,.12,13.0,0x14232b)
  for(let i=0;i<8;i++){
    const z=2.00-i*1.59
    box(0,3.018,z,2.413,.067,.084,steel)
    box(0,2.843,z,.559,.165,1.461,0x08131b)
    box(0,2.755,z,.513,.032,1.351,0x738993)
    box(0,2.72,z,.409,.040,1.293,0xeaf9ff)
    batch(flatGeo,white,0,2.692,z,1.85,3.17,1,H)
    if(i>1)face(0,2.70,z,1.83,.821,mist)
  }
  const wall=paint(768,1024,(p,w,h)=>{
    p.fillStyle=grade(p,0,h,['#83a1af','#466071','#142530']);p.fillRect(0,0,w,h)
    light(p,w/2,64,480,642,'#cff1ff',.65)
    p.fillStyle='#0c1e29';p.textAlign='center';p.font='bold 354px Arial';p.fillText('B3',w/2,525)
    p.font='bold 37px Arial';p.fillText('COMPUTE    /    01',w/2,614)
    p.fillStyle='#fbb263';p.fillRect(0,686,w,27)
    p.fillStyle='#152a38';p.fillRect(0,983,w,41)
    grain(p,w,h,15)
  })
  face(0,1.5,end,2.36,3.10,wall)
  face(0,2.2,end+.1,4.25,3.65,mist)
  reflection(K,deckTexture(),2.54,15,-3.2)
  K.finish()
  function resize(aspect){
    camera.aspect=aspect;camera.fov=aspect<1?69:55;camera.position.set(0,1.32,2.13)
    camera.lookAt(0,1.325,-5);camera.updateProjectionMatrix()
  }
  resize(16/9)
  return {scene,camera,resize,dispose:K.dispose,update(t){
    const activity=.46+Math.min(1,state.gpu/4096)*.26 + state.plan*.07
    lights.forEach((m,i)=>m.opacity=activity*(.72+.26*Math.sin(t*(6+i*2.5)+i*5)))
  }}
}

export function industrial(which,{floor='36F',state={gpu:1024,plan:0}}={}){
  return which==='compute' ? serverRoom(state) : lift(floor)
}

function satin(stops,seedId,wide=512,high=1536){
  return paint(wide,high,(p,w,h)=>{
    const rng=seed(seedId)
    p.fillStyle=grade(p,w,.055*w,stops);p.fillRect(0,0,w,h)
    p.fillStyle=grade(p,0,h,['#fff0b241','#ffeccc03','#0203032a','#0407099a'])
    p.fillRect(0,0,w,h)
    light(p,w*(.1+rng()*.78),h*.041,w*.78,h*.46,'#ffebbd',.19)
    p.fillStyle=grade(p,w,0,['#060709a6',[.025,'#05050516'],[.08,'#02030500'],[.93,'#00000000'],[.983,'#0506082d'],'#030508a0'])
    p.fillRect(0,0,w,h)
    grain(p,w,h,10,17,seedId)
    for(let i=0;i<89;i++){
      p.fillStyle=i%3?'#ffffff0b':'#0000000d';p.fillRect(w*rng(),h*rng(),rng()*w*.3,.5)
    }
    p.fillStyle='#fff4cf63';p.fillRect(1.4,0,1.5,h)
  })
}
function walnut(n){
  return paint(768,1536,(p,w,h)=>{
    const random=seed(n)
    p.fillStyle=grade(p,w,0,['#221915','#51352a','#42271c','#241815','#4c3024','#291b17'])
    p.fillRect(0,0,w,h)
    for(let j=0;j<2400;j++){
      const x=random()*w
      p.strokeStyle=j%3?'#0a050534':'#d5905720'
      p.lineWidth=random()*2.25
      p.beginPath()
      for(let i=0;i<=40;i++){
        const y=h*i/40
        const u=(i-21)*.19
        const dx=7*Math.sin(x*.014+i*.111)+2*Math.sin(i*.45+x*.02)+21*Math.sin(.022*x)*Math.exp(-u*u)
        p.lineTo(x+dx+random(),y)
      }
      p.stroke()
    }
    light(p,w*.46,0,w*.73,h*.299,'#ffbe79',.49)
    p.fillStyle=grade(p,0,h,['#331e0400','#160a052e','#0b0806bb'])
    p.fillRect(0,0,w,h)
    p.fillStyle=grade(p,w,0,['#010201cc',[.13,'#03030318'],[.88,'#02020200'],'#010101b8'])
    p.fillRect(0,0,w,h)
    grain(p,w,h,12)
  })
}
function keyLegend(number,title,lit){
  return paint(640,208,(p,w,h)=>{
    p.fillStyle=grade(p,w,w*.26,lit?['#483424','#28201a','#312117']:['#262829','#171a1c','#121415'])
    p.fillRect(0,0,w,h)
    p.fillStyle=grade(p,0,h,['#ffffff17','#ffffff00','#00000050'])
    p.fillRect(0,0,w,h)
    grain(p,w,h,9,7)
    const ink=lit?'#ffe4b5':'#e4ddcf'
    if(lit){
      light(p,131,94,180,160,'#ff9942',.23)
      p.strokeStyle='#ffb35d';p.lineWidth=5;p.strokeRect(2.5,2.5,w-5,h-5)
      p.shadowColor='#ff9c3c';p.shadowBlur=17
    }
    p.font='500 92px Arial, sans-serif';p.textAlign='center';p.textBaseline='middle'
    p.fillStyle=ink;p.fillText(number,120,108)
    p.fillStyle=lit?'#d99e68':'#726e65';p.fillRect(222,48,2,112)
    p.textAlign='left'
    p.fillStyle=ink;p.font='600 39px Arial';p.fillText(wayfinding[fronts.indexOf(number)],251,79,273)
    p.font='500 39px "PingFang SC","Microsoft YaHei",sans-serif';p.fillText(title,251,137)
    p.fillStyle=lit?'#ffcb7f':'#6f706d'
    p.beginPath();p.arc(572,104,9,0,Math.PI*2);p.fill()
    p.shadowBlur=0
    p.fillStyle='#ffffff13';p.fillRect(6,5,w-12,2)
  })
}
function floorReader(current){
  return paint(640,280,(p,w,h)=>{
    p.fillStyle=grade(p,w,.30*w,['#1a2021','#091012','#131719'])
    p.fillRect(0,0,w,h)
    light(p,259,132,391,216,'#ee8e32',.17)
    p.fillStyle='#ffbd69';p.textAlign='center';p.textBaseline='middle'
    p.shadowColor='#ff9900';p.shadowBlur=17
    p.font='500 148px monospace';p.fillText(current,290,148)
    p.lineWidth=10;p.strokeStyle='#fec374';p.beginPath()
    p.moveTo(473,130);p.lineTo(510,89);p.lineTo(547,130);p.stroke()
    p.beginPath();p.moveTo(473,183);p.lineTo(510,142);p.lineTo(547,183);p.stroke()
    p.shadowBlur=0;p.fillStyle='#080a095d'
    for(let i=0;i<h;i+=6)p.fillRect(0,i,w,1)
    p.fillStyle='#fffaf809';p.beginPath();p.moveTo(0,0);p.lineTo(w,0);p.lineTo(0,154);p.fill()
  })
}
function lift(initial){
  const K=kit(),{scene,camera,mesh,box,face,basic,batch,flatGeo}=K
  const steel=satin(['#6c6459','#f9e1ba','#807764','#463d32','#ab9d8a'],3,192,1024)
  const trim=satin(['#272727','#c3b395','#6f675b','#242322'],2,128,1024)
  const charcoal=satin(['#363332','#494947','#2a2b2b','#393837','#202122'],11,384,1152)
  const panelX=.782, doorX=-.398
  const glow=paint(256,128,p=>light(p,128,64,128,64,'#ffffff'))
  const halo=basic(glow,{color:0xffbd6c,blending:T.AdditiveBlending,depthWrite:false,transparent:true,opacity:.34})
  const wood=walnut(61)
  scene.background=new T.Color(0x141311)
  const ambient=new T.HemisphereLight(0xffe9d2,0x433c35,1.28);scene.add(ambient)
  const spot=new T.PointLight(0xffedcf,4.7,5,2);spot.position.set(.44,2.188,.75);scene.add(spot)
  const nickel=new T.MeshPhongMaterial({color:0x8d867e,specular:0xead8b9,shininess:61})
  const brass=new T.MeshPhongMaterial({color:0x927656,specular:0xffbc70,shininess:48})
  const round=(x,y,z,w,h,d,r,m)=>mesh(new RoundedBoxGeometry(w,h,d,3,r),m,x,y,z)
  // The pockets hide both door leaves physically while they are open.
  box(.861,1.185,-.027,1.002,2.37,.144,0x130e09)
  face(.861,1.176,.047,1.00,2.352,wood)
  box(-1.265,1.18,-.04,.233,2.36,.161,0x1c1410)
  face(-1.27,1.176,.044,.241,2.354,wood)
  for(const x of [-1.144,.348]){
    box(x,1.116,.061,.084,2.231,.105,0x3f3933)
    face(x,1.113,.115,.075,2.225,steel)
    box(x+(x<0?.038:-.038),1.11,.068,.009,2.222,.093,brass)
    face(x+(x<0?.063:-.063),1.10,.024,.044,2.209,0x0b0c0b)
  }
  const rear=paint(768,1024,(p,w,h)=>{
    p.fillStyle=grade(p,w,0,['#18191a','#686054','#807460','#686054','#18191a']);p.fillRect(0,0,w,h)
    light(p,w*.47,20,520,1024,'#fff1bf',.56)
    for(let i=0;i<7;i++){p.fillStyle='#08070542';p.fillRect(i*128,0,2,h)}
    p.fillStyle='#191c1f';p.fillRect(0,931,768,93);grain(p,w,h,16)
  })
  face(doorX,1.3,-1.51,3.06,2.60,rear)
  face(doorX,0,-.7,4,2,0x454139,0,-H)
  box(doorX,2.339,-.76,3.441,.08,1.53,0x736958)
  for(const x of [-1.266,.465])box(x,1.29,-1.48,.018,2.58,.017,0xffe1ad)
  const doors=[]
  for(const s of [-1,1]){
    const plate=satin(s<0?
      ['#3d3c37','#847b68','#65645f','#484b4b','#4f5251','#696b64','#736e62','#a89d87','#59564f']:
      ['#58544d','#a19582','#7b776d','#555a5b','#74756d','#aea896','#80796b','#635d51','#363733'],s+38,640,1920)
    const leaf=new T.Group()
    const f=face(0,1.086,-.053,.733,2.172,plate)
    leaf.add(f)
    leaf.add(face(-s*.365,1.086,-.051,.006,2.172,s>0?0x090907:0xb3a283))
    leaf.add(face(-s*.353,1.086,-.050,.002,2.17,0x706960))
    leaf.position.x=doorX+s*.368
    scene.add(leaf);doors.push({leaf,s})
  }
  box(doorX,2.229,.009,1.578,.238,.204,0x211e1a)
  face(doorX,2.222,.117,1.57,.193,satin(['#554d41','#a49479','#564e43','#88785f','#3e3830'],82,1024,128))
  box(doorX,2.11,.056,1.393,.025,.115,0x100e0c)
  box(doorX,2.093,.053,1.36,.011,.015,0xffe0ac)
  face(doorX,2.08,.082,2.21,.27,halo)
  face(doorX,1.945,.071,1.613,.628,basic(glow,{transparent:true,depthWrite:false,color:0xffd597,opacity:.1,blending:T.AdditiveBlending}))
  // Recessed stainless control station and smoked glass annunciator.
  const pw=.623
  box(panelX,1.23,.052,pw+.052,1.994,.011,0x181512)
  round(panelX,1.23,.066,pw+.017,1.976,.046,.017,nickel)
  face(panelX,1.23,.090,pw,1.959,charcoal)
  const gold=basic(0xc7af83)
  for(const s of [-1,1]){
    face(panelX+s*.296,1.228,.092,.002,1.942,gold)
    face(panelX+s*.274,1.228,.092,.001,1.942,0x171511)
  }
  round(panelX,1.899,.104,.527,.257,.028,.012,0x101010)
  const displays=fronts.map(v=>basic(floorReader(v)))
  const viewer=face(panelX,1.899,.120,.506,.224,displays[0])
  const grille=paint(512,128,(p,w,h)=>{
    for(let i=0;i<5;i++)for(let j=0;j<26;j++){
      p.fillStyle='#858076';p.beginPath();p.arc(37+j*17.4,34+i*16,5.8,0,Math.PI*2);p.fill()
      p.fillStyle='#0b0d0e';p.beginPath();p.arc(37+j*17.4,32+i*16,5.8,0,Math.PI*2);p.fill()
    }
  })
  const perforation=basic(grille,{transparent:true,alphaTest:.2})
  face(panelX,1.706,.093,.285,.069,perforation)
  const keys=[]
  for(let i=0;i<4;i++){
    const y=1.532-i*.226,v=fronts[i]
    const slot=round(panelX,y,.099,.524,.198,.024,.012,0x090a09)
    const key=round(panelX,y,.117,.506,.181,.043,.015,nickel)
    const unlit=basic(keyLegend(v,names[i],false)),lit=basic(keyLegend(v,names[i],true))
    const front=face(panelX,y,.140,.478,.154,unlit)
    for(const o of [slot,key,front])o.userData.action=v
    keys.push({v,front,key,lit,unlit})
  }
  const detail=paint(512,160,(p,w,h)=>{
    p.fillStyle='#c0b395';p.textAlign='center';p.font='31px sans-serif'
    p.fillText('CAPACITY   3,500 LB',w/2,61)
    p.font='23px Arial';p.fillStyle='#9b9282';p.fillText('21 PERSONS    /    CAR 01',w/2,107)
  })
  face(panelX,.635,.094,.348,.109,basic(detail,{transparent:true}))
  face(panelX,.52,.095,.46,.003,0x131616)
  face(panelX,.514,.095,.46,.002,0x645f55)
  for(const x of [panelX-.228,panelX+.228]){
    for(const y of [2.113,.339]){
      const bolt=mesh(new T.CylinderGeometry(.010,.010,.008,20),nickel,x,y,.097,H)
      bolt.name='Recessed fastener'
      face(x,y,.102,.012,.002,0x201e1c)
    }
  }
  for(const s of [-1,1]){
    const x=s*1.366
    box(x,1.172,1.151,.036,2.345,2.378,0x1e1712)
    for(let i=0;i<3;i++){
      face(x-s*.024,1.166,.428+i*.764,.746,2.306,i===0?wood:trim,-s*H)
      box(x-s*.038,1.165,.041+i*.765,.054,2.33,.015,brass)
    }
    box(x-s*.062,1.159,.084,.045,2.318,.051,0x18130e)
    box(x-s*.058,1.157,.114,.021,2.312,.008,0xffda98)
    face(x-s*.065,1.164,.131,.225,2.834,halo)
    const rail=new T.CylinderGeometry(.029,.029,2.137,48)
    const band=paint(256,64,(p,w,h)=>{
      p.fillStyle=grade(p,w,0,['#6b5747','#302822','#847361','#5d544c','#1a1613','#8c7c6b','#e4cb9e','#514639','#6b5747'])
      p.fillRect(0,0,w,h);grain(p,w,h,13)
    })
    mesh(rail,band,x-s*.124,.898,1.214,H,0,s*.09)
    mesh(new T.CylinderGeometry(.041,.041,.032,32),nickel,x-s*.124,.898,.164,H)
    for(const z of [.258,1.8])mesh(new T.CylinderGeometry(.016,.016,.112,20),brass,x-s*.065,.898,z,0,0,H)
    box(x-s*.054,.088,1.189,.084,.176,2.37,trim)
  }
  // A smoked side mirror reflects the opposite jamb, rails and door movement.
  const mirror=new Reflector(new T.PlaneGeometry(1.427,1.995),{
    textureWidth:396,textureHeight:268,multisample:0,color:0x625f57,clipBias:.001
  })
  mirror.rotation.y=-H
  mirror.position.set(1.323,1.192,.892)
  const removeMirror=mirror.dispose
  mirror.dispose=()=>{mirror.geometry.dispose();removeMirror()}
  scene.add(mirror)
  box(1.316,1.196,.178,.018,1.993,.011,brass)
  // Black fluted stone sill, suspended ceiling, and indirect perimeter lamps.
  box(0,2.367,1.23,2.748,.055,2.515,0x322d27)
  box(0,2.325,1.226,2.48,.056,2.155,0x151512)
  box(0,2.312,.174,2.57,.013,.047,0xffd498)
  face(0,2.301,.191,3.652,.308,halo)
  for(let i=0;i<3;i++)box(-.795+i*.795,2.290,1.22,.72,.016,1.92,0xffe5ba)
  const stone=paint(512,512,(p,w,h)=>{
    p.fillStyle=grade(p,w,0,['#191919','#645947','#39312b','#60513d','#101213']);p.fillRect(0,0,w,h);grain(p,w,h,22)
  })
  face(0,.005,1.262,2.751,2.54,stone,0,-H)
  for(let i=0;i<4;i++)box(doorX,.012,.034+i*.014,1.445,.011,.009,0x827765)
  K.finish()
  let target=0,progress=0
  function place(){
    const x=.747*(progress*progress*(3-2*progress))
    for(const {leaf,s} of doors)leaf.position.x=doorX+s*(.368+x)
  }
  function setDoor(open,instant=false){
    target=open?1:0
    if(instant){progress=target;place()}
  }
  function setFloor(v){
    const i=fronts.indexOf(v)
    if(i<0)return
    viewer.material=displays[i]
    for(const b of keys){
      const active=b.v===v
      b.front.material=active?b.lit:b.unlit
      b.front.position.z=active?.133:.140
      b.key.position.z=active?.110:.117
    }
  }
  function resize(aspect){
    const focus=T.MathUtils.smoothstep(aspect,.55,1.48)
    camera.aspect=aspect
    mirror.visible=aspect>1.34
    camera.fov=52.4+Math.max(0,.43-aspect)*32
    camera.position.set(.782*(1-focus)+.025,1.264+.018*focus,2.12)
    camera.lookAt(.782*(1-focus),1.29,0)
    camera.updateProjectionMatrix()
  }
  resize(16/9);setFloor(initial)
  return {scene,camera,setDoor,setFloor,resize,dispose:K.dispose,
    update(t,dt){
      if(progress===target)return
      progress=T.MathUtils.clamp(progress+Math.sign(target-progress)*dt/1.03,0,1)
      place()
    }}
}
