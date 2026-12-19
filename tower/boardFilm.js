import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {tex,seed,gradient,flat} from '../hq/geo.js'
import {deal,funds,ledgerDollars} from '../hq/model.js'
import {actors,signingHand} from './boardHands.js'
import {desktopY} from './boardRoom.js'

const pi=Math.PI,origin=-6.62
const smooth=(t,a,b)=>T.MathUtils.smoothstep(t,a,b)
const mix=(a,b,t)=>T.MathUtils.lerp(a,b,t)
const lerp=(a,b,t)=>a.map((v,i)=>mix(v,b[i],t))
// Props are authored in millimetres on the tabletop. Convert both camera
// tracks and signing positions through the same rigid table transform.
const world=a=>[a[0]/1000,desktopY+a[2]/1000,origin-a[1]/1000]
function sheet(s,terms){
  return tex(1024,1440,(p,w,h)=>{
    p.fillStyle=gradient(p,0,0,w,20,'#b4aa9b','#f9f6ef','#fffefa','#fcfaf5','#ece6da')
    p.fillRect(0,0,w,h)
    const line=(x,y,d,c='#242624',t=2)=>{p.fillStyle=c;p.fillRect(x,y,d,t)}
    const text=(x,y,str,font,c='#1b2128',max=824)=>{p.fillStyle=c;p.font=font;p.fillText(str,x,y,max)}
    text(90,91,'P R I V A T E     /     C O N F I D E N T I A L','bold 18px Arial')
    text(751,91,s.date||'','22px monospace')
    line(90,118,844)
    text(83,280,'TERM SHEET','bold 124px "Times New Roman", serif')
    text(90,370,s.company,'500 51px Georgia,"PingFang SC"')
    line(90,412,844,'#927441',3)
    text(94,494,'PROPOSED INVESTMENT','bold 29px Arial','#77522d')
    text(83,634,'$'+ledgerDollars(terms.amount).toLocaleString('en-US'),'bold 118px "Times New Roman"')
    line(90,691,844,'#9c8764')
    const details=[['Equity stake',terms.share+'%'],['Use of proceeds','Training & infrastructure'],['Security','Preferred stock']]
    for(const [j,[label,value]] of details.entries()){
      const y=779+j*88
      text(92,y,label,'bold 30px Arial')
      text(459,y,value,j?'32px Georgia':'bold 52px Georgia')
      line(90,y+29,844,'#b2a382')
    }
    text(92,1050,'Subject to final approval by the board of directors.','italic 29px Georgia')
    line(90,1238,516)
    text(93,1280,'Authorized signature','bold 24px Arial')
    p.save();p.translate(799,1189);p.rotate(-.133)
    p.lineWidth=4;p.strokeStyle='#914233';p.strokeRect(-124,-43,249,85)
    text(-108,18,'BOARD','bold 57px Georgia','#914233')
    p.restore()
    line(90,1346,844)
    text(93,1388,'BOARD DOCUMENTS','bold 18px Arial')
    text(822,1388,'01   /   01','19px monospace')
    const img=p.getImageData(0,0,w,h),rand=seed(37)
    for(let i=0;i<img.data.length;i+=4){
      const v=(rand()-.5)*11
      for(let j=0;j<3;j++)img.data[i+j]+=v
    }
    p.putImageData(img,0,0)
  })
}
function props(scene,materials,s){
  const terms=deal(s)
  const root=new T.Group();root.rotation.x=-pi/2;root.scale.setScalar(.001)
  root.position.set(0,desktopY,origin);scene.add(root)
  const folio=new T.Group();root.add(folio)
  const hide=materials.leather(1,1,0x292e33);hide.normalScale.setScalar(.197);hide.roughness=1
  const bronze=new T.MeshStandardMaterial({color:0xab8652,metalness:.66,roughness:.264})
  const paper=new T.MeshStandardMaterial({color:0xe9dfc6,roughness:.86})
  const trim=new T.MeshStandardMaterial({color:0x17151a,roughness:.45})
  function part(g,m,x,y,z,parent=folio){
    const o=new T.Mesh(g,m);o.position.set(x,y,z);parent.add(o)
    o.castShadow=!m.transparent;o.receiveShadow=true
    return o
  }
  const pad=(x,y,z,w,h,d,r,m)=>part(new RoundedBoxGeometry(w,h,d,2,r),m,x,y,z)
  const print=(x,y,z,w,h,map,transparent=false)=>part(new T.PlaneGeometry(w,h),new T.MeshStandardMaterial({
    map,transparent,roughness:.85,depthWrite:!transparent,side:T.DoubleSide
  }),x,y,z)
  const occlusion=tex(512,512,p=>{
    p.filter='blur(13px)';p.fillStyle='#090401';p.fillRect(37,37,438,438)
  })
  part(new T.PlaneGeometry(560,394),flat(0x130800,{map:occlusion,transparent:true,opacity:.77,depthWrite:false}),7,-5,.5)
  pad(0,0,3.8,480,334,7.4,3.6,hide)
  for(const side of [-1,1]){
    pad(side*122,0,9.5,231,331,6,3,hide)
    pad(side*8,0,12,2,326,1,.5,bronze)
  }
  const left=tex(768,512,(p,w,h)=>{
    p.fillStyle=gradient(p,0,0,w,h,'#fff8e3','#caba99');p.fillRect(0,0,w,h)
    p.strokeStyle='#806546';p.lineWidth=2;p.strokeRect(20,20,w-40,h-40)
    p.textAlign='center';p.fillStyle='#20170c';p.font='bold 33px Georgia'
    p.fillText('BOARD OF DIRECTORS',384,104)
    p.font='italic 28px Georgia';p.fillText('Financing memorandum',384,177)
    p.fillStyle='#89602d';p.fillRect(142,227,484,2);p.font='33px Georgia';p.fillText(s.date?.slice(0,4)||'',384,278)
  })
  print(-128,73,13,189,126,left)
  pad(-125,-50,15.6,208,200,6,2.7,hide)
  pad(-125,49,18,204,2.26,1.1,.55,bronze)
  const crest=tex(512,300,p=>{
    p.textAlign='center';p.fillStyle='#f2c28f';p.font='600 44px Georgia, "PingFang SC"'
    p.fillText(s.company,256,182,417)
    p.font='19px Arial';p.fillText('B O A R D    C O P Y',256,239)
    p.strokeStyle='#e9b779';p.lineWidth=5
    for(let i=0;i<3;i++){
      p.beginPath();p.moveTo(205,101-i*20);p.lineTo(256,73-i*20);p.lineTo(307,101-i*20);p.stroke()
    }
  })
  print(-125,-53,19.1,150,88,crest,true)
  pad(121,-2,14.4,204,286,3.5,.64,paper)
  pad(119,-1,16.4,204,286,1.2,.46,paper)
  const page=print(119,0,17.36,204,286,sheet(s,terms))
  page.receiveShadow=false
  const nib={value:new T.Vector3(0,0,1000)}
  page.material.onBeforeCompile=shader=>{
    shader.uniforms.nib=nib
    shader.vertexShader='varying vec2 paper;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n paper=position.xy+vec2(119.,0.);')
    shader.fragmentShader='uniform vec3 nib;varying vec2 paper;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
      #include <map_fragment>
      vec2 uv=paper-nib.xy;
      float distance=length((uv-vec2(56.,-16.))/vec2(54.,27.));
      float contact=.38*exp(-distance*distance);
      vec2 dir=normalize(vec2(2.95,-1.3));
      float k=dot(uv,dir);
      float pen=abs(dot(uv,vec2(-dir.y,dir.x)));
      float blur=1.5+max(k,0.)*.12;
      float shadow=.37*exp(-pen*pen/(blur*blur))*smoothstep(-1.,1.6,k);
      float tip=.51*exp(-length(uv)*.65);
      diffuseColor.rgb*=1.-clamp(contact+shadow+tip,0.,.83)*(1.-smoothstep(.0,29.,nib.z));
    `)
  }
  pad(119,145,17.79,84,9,3,1.4,bronze)
  pad(119,141.5,19.4,78,6,1.4,.68,bronze)
  for(const side of [-1,1]){
    const stud=part(new T.CylinderGeometry(2.8,2.8,1,16),trim,119+side*29,144,20.3)
    stud.rotation.x=pi/2
  }
  const path=new T.CatmullRomCurve3([
    [0,2],[8,16],[17,18],[17,8],[9,0],[6,3],[20,22],[22,0],
    [24,9],[28,5],[34,11],[31,0],[44,14],[37,2],[49,10],[47,3],
    [57,7],[61,3],[69,9],[72,7],[37,-1],[15,-3],[79,1]
  ].map(([x,y])=>new T.Vector3(44+x,-100+y,17.73)))
  const stroke=new T.TubeGeometry(path,360,.43,5,false)
  const mark=part(stroke,new T.MeshBasicMaterial({color:0x1e3551}),0,0,0)
  mark.castShadow=false
  const {visitor}=actors(root)
  const giver=visitor(-340,40,-1.81,false)
  const gesture=visitor(117,-155,.03,true)
  const writer=signingHand(folio)
  function pose(t){
    root.visible=t>=2.28
    const pushed=smooth(t,2.37,4.58),back=smooth(t,4.53,5.19)
    folio.position.set(mix(-384,-48,pushed),mix(86,0,pushed),0)
    folio.rotation.z=.077*(1-pushed)
    giver.visible=t<5.13
    giver.position.set(folio.position.x-301-back*342,folio.position.y+25+back*46,16.7+back*24)
    const offer=smooth(t,5.15,5.99)-smooth(t,7.28,7.98)
    gesture.visible=t>=5.13&&t<7.90
    gesture.position.set(56+offer*16,mix(-321,-170,offer),16.7+(1-offer)*29+11*Math.sin(smooth(t,6.23,6.79)*pi))
    gesture.rotation.z=.014+.042*offer
    const u=smooth(t,9.63,12.93),enter=smooth(t,8.92,9.65),exit=smooth(t,12.92,13.71)
    writer.visible=t>=8.91&&t<13.70
    writer.position.copy(path.getPointAt(u))
    writer.position.z+=.04+32*(1-enter)+44*exit
    writer.position.x+=112*(1-enter)+131*exit
    writer.position.y-=19*(1-enter)+35*exit
    nib.value.copy(writer.position);nib.value.z=writer.visible?writer.position.z-17.7:1000
    writer.rotation.z=.055*Math.sin(18*u)+.16*exit
    stroke.setDrawRange(0,Math.floor(360*u)*5*6)
  }
  return {root,terms,pose}
}

export function film(scene,materials,state){
  const reflection=scene.children.find(o=>o.isReflector)
  let shot
  return function cinematic(t){
    if(reflection)reflection.visible=t<2.28||t>=15.53
    if(t<0||t>=15.53){
      if(shot)shot.root.visible=false
      if(t<0&&shot){
        scene.remove(shot.root);const seen=new Set()
        shot.root.traverse(o=>{
          for(const target of [o.geometry,o.material,o.material?.map]){
            if(target&&!seen.has(target)){
              seen.add(target)
              if(!target.isTexture||target.isCanvasTexture)target.dispose()
            }
          }
        })
        shot=null
      }
      return null
    }
    if(!shot)shot=props(scene,materials,state)
    shot.pose(t)
    const {amount,share}=shot.terms
    function view(t0,t1,a,b,c,d,fov,caption){
      const u=smooth(t,t0,t1)
      const aspect=typeof innerWidth!=='undefined'?innerWidth/Math.max(1,innerHeight):16/9
      const expand=T.MathUtils.clamp(1.15/aspect,1,2.28)
      const angle=2*Math.atan(Math.tan(fov*pi/360)*expand)*180/pi
      return {eye:world(lerp(a,b,u)),look:world(lerp(c,d,u)),fov:angle,caption}
    }
    if(t<2.28)return view(0,2.28,[90,-1390,826],[-119,-929,541],[0,2018,352],[0,823,156],45,
      '董事会主席　下一轮训练，钱从哪儿来？')
    if(t<5.13)return view(2.28,5.13,[163,-377,369],[85,-304,344],[-253,36,10],[-68,0,13],34,
      '投资人　我们出 '+funds(amount)+'。')
    if(t<7.90)return view(5.13,7.9,[-50,-146,328],[-12,-102,314],[65,25,16],[65,4,16],30,
      '你　'+share+'% 的股份。但训练预算不能砍。')
    if(t<9.21)return view(7.90,9.21,[277,-157,99],[236,-155,121],[72,17,15],[66,-53,17],31,
      '投资人　可以。签吧。')
    if(t<13.70)return view(9.21,13.7,[-66,-231,135],[-12,-212,116],[17,-91,28],[54,-91,29],30,'')
    return view(13.70,15.53,[27,-183,304],[-89,-318,445],[58,-37,16],[-6,-4,15],38,
      '你　下次见面，带模型来。')
  }
}
