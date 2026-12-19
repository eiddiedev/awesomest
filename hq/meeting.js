import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { MarchingCubes } from 'three/addons/objects/MarchingCubes.js'
import { deal, ledgerDollars } from './model.js'

const pi=Math.PI
function random(seed){
  return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
}
function print(w,h,draw){
  const sheet=document.createElement('canvas');sheet.width=w;sheet.height=h
  draw(sheet.getContext('2d'),w,h)
  const map=new T.CanvasTexture(sheet)
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
  return map
}
function gradient(p,w,h,colors){
  const g=p.createLinearGradient(0,0,w,h)
  for(let i=0;i<colors.length;i++)g.addColorStop(i/(colors.length-1),colors[i])
  return g
}
function texture(p,w,h,amount){
  const a=p.getImageData(0,0,w,h),r=random(6723)
  for(let i=0;i<a.data.length;i+=4){
    const v=(r()-.5)*amount
    for(let j=0;j<3;j++)a.data[i+j]+=v
  }
  p.putImageData(a,0,0)
}
function grain(){
  return print(2048,1536,(p,w,h)=>{
    const rng=random(92)
    p.fillStyle=gradient(p,w,h*.28,['#38221b','#694537','#7f5743','#624336','#4c3127','#2e1a15'])
    p.fillRect(0,0,w,h)
    for(let i=0;i<3500;i++){
      const y=rng()*h,thick=.4+rng()*3
      p.lineWidth=thick
      p.strokeStyle=i%3===0?'#e0a27124':'#1208052b'
      p.beginPath()
      for(let x=0;x<w+20;x+=16){
        const dx=x+60*Math.sin(y*.015),wobble=7*Math.sin(x*.007+y*.012)+4*Math.cos(y*.024+x*.004)
        const knot=26*Math.cos(y*.04)*Math.exp(-((dx%840-420)**2)/76000)
        p.lineTo(x,y+wobble+knot+rng()*.68)
      }
      p.stroke()
    }
    const shine=p.createRadialGradient(640,381,0,640,381,790)
    shine.addColorStop(0,'#b7bec435');shine.addColorStop(1,'#a3c6dc00')
    p.fillStyle=shine;p.fillRect(0,0,w,h);texture(p,w,h,13)
  })
}

function report(state,terms){
  return print(864,1184,(p,w,h)=>{
    const amount=ledgerDollars(terms.amount).toLocaleString('en-US')
    p.fillStyle=gradient(p,w,h*.1,['#968e7e','#eee8d8','#fff9ea','#fffdf4','#f0ebdc'])
    p.fillRect(0,0,w,h)
    const word=(v,x,y,font,c='#18242d')=>{p.fillStyle=c;p.font=font;p.fillText(v,x,y,714)}
    const rule=(y,c='#242b30',t=2)=>{p.fillStyle=c;p.fillRect(74,y,716,t)}
    word('P R I V A T E    &    C O N F I D E N T I A L',76,78,'bold 17px Arial')
    word(state.date||'',628,78,'20px monospace')
    rule(105)
    word('TERM SHEET',69,242,'bold 102px "Times New Roman",serif')
    word(state.company,76,321,'600 42px "PingFang SC",Arial,sans-serif')
    rule(370,'#a99775',3)
    word('PROPOSED INVESTMENT',76,446,'600 24px Arial','#806040')
    word('$'+amount,69,552,'600 96px "Times New Roman"')
    rule(604,'#8f846e')
    const termsRows=[['Security','Preferred stock'],['Equity stake',terms.share+'%'],['Use of proceeds','Research & infrastructure']]
    termsRows.forEach(([a,b],i)=>{
      const y=664+i*73
      word(a,76,y,'bold 24px Arial');word(b,367,y,'26px Georgia')
      rule(y+24,'#b9ae96',1.6)
    })
    word('Subject to final approval by the board of directors.',76,902,'italic 25px Georgia')
    word('Authorized signature',76,1059,'bold 21px Arial')
    p.fillStyle='#29313a';p.fillRect(77,1028,419,2)
    p.save();p.translate(674,994);p.rotate(-.132)
    p.strokeStyle='#934930';p.lineWidth=4;p.strokeRect(-112,-41,223,80)
    word(state.funded?'CLOSED':'DRAFT',-91,16,'bold 48px Georgia','#934930');p.restore()
    rule(1116)
    word('BOARD DOCUMENTS',76,1151,'bold 17px Arial');word('01   /   01',680,1151,'18px monospace')
    texture(p,w,h,10)
  })
}
function dataSheet(){
  return print(640,864,(p,w,h)=>{
    p.fillStyle='#f5f1e5';p.fillRect(0,0,w,h)
    p.fillStyle='#344657';p.font='bold 20px Arial';p.fillText('BOARD BRIEFING    /    OPERATIONS',42,84)
    p.font='bold 50px Georgia';p.fillText('Growth outlook',42,166)
    p.fillRect(42,199,w-84,3)
    const rng=random(744)
    p.fillStyle='#a9b3b0'
    for(let j=0;j<7;j++)p.fillRect(42,282+j*44,556,1.6)
    for(let i=0;i<13;i++){
      const height=41+174*Math.pow(i/12,2)+rng()*47
      p.fillStyle=i<9?'#324961':'#b57840'
      p.fillRect(47+i*42,547-height,29,height)
    }
    p.fillStyle='#1b3244';p.font='bold 18px Arial';p.fillText('QUARTERLY RUN RATE',43,597)
    const rows=[['Service usage','+ 18.9%'],['GPU allocation','+ 37.4%'],['Enterprise contracts','+ 9.1%'],['Inference cost','− 13.8%']]
    rows.forEach(([label,value],i)=>{
      p.fillStyle='#25373f';p.font='22px Georgia';p.textAlign='left';p.fillText(label,42,653+i*48)
      p.font='21px monospace';p.textAlign='right';p.fillText(value,593,653+i*48)
      p.fillStyle='#727a7b';p.fillRect(42,669+i*48,551,1)
    })
    texture(p,w,h,17)
  })
}

// Dimensions in millimetres. One smooth implicit surface blends the carpus,
// metacarpals, knuckles and individual phalanges. The normals follow the skin.
function palmShape(variant){
  const size=82,scale=123,cY=66,cZ=19,step=2*scale/size
  const mc=new MarchingCubes(size,{flatShading:false},false,false,36000)
  mc.isolation=0;mc.field.fill(-40)
  const field=mc.field
  function join(x,y,z,rx,ry,rz,rotate=0,mix=4){
    const c=Math.cos(rotate),s=Math.sin(rotate)
    const bounds=(center,r)=>[Math.max(1,Math.floor((center-r)/step+size*.5)),Math.min(size-2,Math.ceil((center+r)/step+size*.5))]
    const [x0,x1]=bounds(x,Math.abs(rx*c)+Math.abs(ry*s)+10)
    const [y0,y1]=bounds(y-cY,Math.abs(ry*c)+Math.abs(rx*s)+10)
    const [z0,z1]=bounds(z-cZ,rz+10)
    for(let k=z0;k<=z1;k++)for(let j=y0;j<=y1;j++){
      const dy=j*step-scale+cY-y,dz=(k*step-scale+cZ-z)/rz
      for(let i=x0;i<=x1;i++){
        const dx=i*step-scale-x
        const d=(1-Math.sqrt(((dx*c+dy*s)/rx)**2+((dy*c-dx*s)/ry)**2+dz*dz))*Math.min(rx,ry,rz)
        const id=i+j*size+k*size*size
        const a=field[id],v=Math.max(0,mix-Math.abs(d-a))
        field[id]=Math.max(d,a)+v*v/(4*mix)
      }
    }
  }
  join(0,8,21,30,51,19,0,8)
  join(0,51,21,39,47,18,-.04,8)
  join(-16,43,18,21,42,15,.24,7)
  join(2,69,19,39,27,15,-.06,7)
  const fingers=[
    [-26,78,10.2,74,variant?-.13:-.07],
    [-5,83,10.4,81,variant?.012:.048],
    [15,80,9.6,74,variant?.13:.15],
    [32,71,8.2,59,variant?.34:.305]
  ]
  const nails=[],strokes=[]
  for(let i=0;i<4;i++){
    const [x,y,r,l,a]=fingers[i]
    const bend=(i/3)**1.6*(variant?24:8)
    const curve=t=>[x+l*t*Math.sin(a)-t*t*bend*.62,y+l*t*Math.cos(a)-t*t*bend,21-11*t+Math.sin(t*pi)*(variant?10:4)+Math.sin(i*1.55)]
    join(x,y,21,r+.5,16,r+2,-a,5)
    join(x*.81,y-20,28,8,24,6,-a,7)
    const pts=[]
    for(let k=0;k<12;k++){
      const t=k/11,[u,v,z]=curve(t)
      const b=r*(1-.248*t+.071*Math.cos(t*pi*4))
      join(u,v,z,b,b*1.24,b*.94,-a,2.5)
      pts.push([u,v])
    }
    strokes.push(pts)
    nails.push([...curve(.974),r*.69,a-.06])
  }
  join(-31,42,17,13.5,35,13,.48,8)
  const thumb=[]
  for(let i=0;i<11;i++){
    const t=i/10,x=-34-28*t-3*Math.sin(t*pi),y=49+54*t,z=16-5*t
    join(x,y,z,11.9-t*2,15-t*3,11-t,.43-.21*t,4.6)
    thumb.push([x,y])
  }
  strokes.push(thumb)
  nails.push([-63,103,10,6.3,-.26])
  mc.update()
  const g=new T.BufferGeometry()
  const v=mc.positionArray.slice(0,mc.count*3),n=mc.normalArray.slice(0,mc.count*3),colors=new Float32Array(v.length)
  const rng=random(90)
  for(let i=0;i<v.length;i+=3){
    v[i]*=scale;v[i+1]=v[i+1]*scale+cY;v[i+2]=v[i+2]*scale+cZ
    const top=T.MathUtils.smoothstep(v[i+2],2,29),a=.60+.39*top+rng()*.035
    const blush=Math.exp(-(((v[i+1]-79)/14)**2))*.10+Math.max(0,v[i+1]-110)*.001
    colors[i]=a;colors[i+1]=a*(1-blush);colors[i+2]=a*(1-blush)
  }
  const uv=new Float32Array(v.length*2/3)
  for(let i=0,j=0;i<v.length;i+=3,j+=2){uv[j]=(v[i]+80)/160;uv[j+1]=(v[i+1]+42)/220}
  g.setAttribute('uv',new T.BufferAttribute(uv,2))
  g.setAttribute('position',new T.BufferAttribute(v,3));g.setAttribute('normal',new T.BufferAttribute(n,3))
  g.setAttribute('color',new T.BufferAttribute(colors,3));g.normalizeNormals()
  mc.geometry.dispose()
  return {g,nails,strokes}
}
function skinTexture(variant,nails,lines){
  return print(512,704,(p,w,h)=>{
    p.fillStyle=variant?'#c08468':'#e0aa8a';p.fillRect(0,0,w,h)
    const rng=random(583)
    p.save();p.translate(256,569.6);p.scale(3.2,-3.2)
    function blush(x,y,r,c){
      const g=p.createRadialGradient(x,y,0,x,y,r)
      g.addColorStop(0,c);g.addColorStop(1,c.slice(0,7)+'00');p.fillStyle=g;p.fillRect(x-r,y-r,r*2,r*2)
    }
    for(let j=0;j<4;j++){
      const [x,y]=lines[j][0]
      p.beginPath();p.moveTo(x*.53,3);p.quadraticCurveTo(x*.65,50,x,y)
      p.lineWidth=1.4;p.strokeStyle='#ffdeb715';p.stroke()
      p.beginPath();p.moveTo(x*.53+3,14);p.quadraticCurveTo(x*.65+3,50,x+3,y)
      p.lineWidth=1.6;p.strokeStyle='#62312610';p.stroke()
    }
    lines.forEach((line,j)=>{
      for(const idx of [0,5,8]){
        const [x,y]=line[idx],r=idx===0?13:9
        blush(x,y,r,'#aa46334b');blush(x-1,y+1,r*.54,'#ffd3a04d')
        p.save();p.translate(x,y);p.rotate(-nails[j][4])
        for(let k=0;k<5;k++){
          const dy=(k-2)*1.15
          p.beginPath();p.moveTo(-1-rng()*4,dy)
          p.quadraticCurveTo(0,dy+1.6*rng(),1+rng()*4,dy+.3)
          p.strokeStyle='#6a2a1f44';p.lineWidth=.34;p.stroke()
        }
        p.restore()
      }
      let [x,y,,r,ang]=nails[j]
      p.save();p.translate(x,y);p.rotate(-ang)
      if(j===4){p.translate(-2,-1);p.scale(.72,1.11)}
      p.scale(r*.78,r*.91)
      p.beginPath();p.moveTo(-.86,-.57);p.bezierCurveTo(-.62,-1.24,.62,-1.22,.86,-.57)
      p.quadraticCurveTo(1,.35,.78,.85)
      p.quadraticCurveTo(0,1.03,-.78,.85);p.quadraticCurveTo(-1,.3,-.86,-.57);p.closePath()
      p.fillStyle=gradient(p,1.4,.6,variant?['#c6957d','#dfa891','#b3775e']:['#e4b39f','#efc4b0','#ce8c77'])
      p.fill();p.strokeStyle='#933f316a';p.lineWidth=.09;p.stroke()
      p.clip();p.fillStyle='#fff2d762';p.fillRect(-1,.70,2,.5)
      p.fillStyle='#fff0db64';p.beginPath();p.ellipse(-.46,.03,.1,.56,0,0,pi*2);p.fill()
      p.restore()
    })
    p.restore();texture(p,w,h,11)
  })
}
function handShadow(lines){
  return print(400,640,(p,w,h)=>{
    p.translate(192,466);p.scale(2,-2)
    for(const [a,blur,x,y] of [[.65,14,6,-6],[.57,5,1,-2]]){
      p.save();p.translate(x,y)
      p.filter='blur('+blur+'px)'
      p.strokeStyle=p.fillStyle='#090605';p.globalAlpha=a;p.lineCap='round'
      p.beginPath();p.ellipse(0,47,39,58,0,0,pi*2);p.fill()
      p.lineWidth=73;p.beginPath();p.moveTo(0,-90);p.lineTo(0,15);p.stroke()
      lines.forEach((line,j)=>{
        p.lineWidth=[21,21,20,16,21][j];p.beginPath()
        for(const [x,y] of line)p.lineTo(x,y)
        p.stroke()
      });p.restore()
    }
  })
}
function watchDial(){
  return print(384,384,(p,w,h)=>{
    p.fillStyle=gradient(p,w,h,['#384852','#06131c','#273a3f']);p.fillRect(0,0,w,h)
    p.translate(192,192)
    for(let i=0;i<60;i++){
      p.fillStyle=i%5?'#b3a894':'#fff0cb'
      p.fillRect(-2,-173,i%5?3:7,i%5?10:25)
      p.rotate(pi/30)
    }
    p.fillStyle='#f1e6d6';p.textAlign='center';p.font='20px Georgia';p.fillText('AUTOMATIC',0,-71)
    p.rotate(-.92);p.fillRect(-6,-113,12,127);p.rotate(1.86);p.fillRect(-5,-143,10,166)
    p.fillStyle='#9b5133';p.rotate(1.6);p.fillRect(-2,-160,4,203)
  })
}

export function meeting({state}){
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(33,16/9,10,4000)
  camera.position.set(0,0,1120);camera.lookAt(0,0,0)
  scene.background=new T.Color(0x291a15)
  const geos=new Set(),mats=new Set(),maps=new Set(),palette=new Map()
  const basic=(map,extra={})=>new T.MeshBasicMaterial({map,...extra})
  const phong=(c,shine=16,spec=0x333333,extra={})=>new T.MeshPhongMaterial({color:c,shininess:shine,specular:spec,...extra})
  const finish=(c)=>{
    if(c.isMaterial)return c
    if(!palette.has(c))palette.set(c,c.isTexture?basic(c):phong(c,16,0x141414))
    return palette.get(c)
  }
  function add(root,g,m,x,y,z,rx=0,ry=0,rz=0){
    const mat=finish(m),o=new T.Mesh(g,mat)
    geos.add(g);mats.add(mat)
    if(mat.map)maps.add(mat.map)
    root.add(o);o.position.set(x,y,z);o.rotation.set(rx,ry,rz)
    return o
  }
  function group(root,x,y,z,rot=0){
    const g=new T.Group()
    g.position.set(x,y,z);g.rotation.z=rot;root.add(g);return g
  }
  const plane=new T.PlaneGeometry(),circle=new T.CircleGeometry(1,64)
  const sphere=new T.SphereGeometry(1,24,16)
  function card(root,x,y,z,w,h,m){
    const o=add(root,plane,m,x,y,z)
    o.scale.set(w,h,1);return o
  }
  function disk(root,x,y,z,r,m){
    const o=add(root,circle,m,x,y,z);o.scale.set(r,r,1);return o
  }
  function box(root,x,y,z,w,h,d,r,m){
    return add(root,new RoundedBoxGeometry(w,h,d,2,r),m,x,y,z)
  }
  function drum(root,x,y,z,r,h,m,top=r){
    return add(root,new T.CylinderGeometry(top,r,h,56),m,x,y,z,pi/2)
  }
  function hoop(root,x,y,z,r,t,m){
    return add(root,new T.TorusGeometry(r,t,10,56),m,x,y,z)
  }
  function fade(map,opacity=1){
    return basic(map,{transparent:true,opacity,depthWrite:false})
  }
  const soft=print(256,256,p=>{
    const g=p.createRadialGradient(128,128,8,128,128,128)
    g.addColorStop(0,'#0b0604f0');g.addColorStop(.53,'#0b0604d1');g.addColorStop(.72,'#0b060480');g.addColorStop(1,'#0b060400')
    p.fillStyle=g;p.fillRect(0,0,256,256)
  })
  function shade(root,x,y,z,w,h,opacity=.74){
    return card(root,x,y,z,w,h,fade(soft,opacity))
  }
  const boxShadow=print(640,640,p=>{
    p.filter='blur(19px)';p.fillStyle='#090605'
    p.fillRect(49,47,542,543)
  })
  function shadow(root,x,y,z,w,h,opacity=.85){
    return card(root,x,y,z,w*1.18,h*1.18,fade(boxShadow,opacity))
  }
  function leather(tone){
    const surface=print(512,512,(p,w,h)=>{
      p.fillStyle=tone;p.fillRect(0,0,w,h)
      texture(p,w,h,12)
      p.strokeStyle='#ffffff0d';p.strokeRect(3,3,506,506)
      p.setLineDash([3,3]);p.strokeStyle='#d0ad7d66';p.lineWidth=1;p.strokeRect(9,9,494,494)
    })
    return phong(0xffffff,36,0x151515,{map:surface})
  }
  const nickel=phong(0xb9bcc0,90,0xffffff)
  const gold=phong(0xc49658,72,0xffefd8)
  const black=phong(0x14161b,42,0x484544)
  const leatherCover=leather('#1c1e21')
  const paper=phong(0xdcd5c2,8,0x050505)
  const porcelain=phong(0xe6ddd0,85,0xc0c0c0)
  const bronze=phong(0x886542,55,0x928368)
  const desk=card(scene,0,0,0,2360,1770,grain())
  desk.name='Bookmatched walnut'
  const sky=new T.HemisphereLight(0xe8f3ff,0xffbd83,1.05)
  sky.position.set(-1,1,3);scene.add(sky)
  const sun=new T.DirectionalLight(0xffe5c7,2.23);sun.position.set(-1.3,2.1,3.1);scene.add(sun)
  const fill=new T.DirectionalLight(0xabc9e9,.48);fill.position.set(3,1,1.6);scene.add(fill)

  function fountain(root,x,y,z,angle){
    const pen=group(root,x,y,z,angle)
    shadow(pen,3,-4,-5.7,14,147,.7)
    function ring(y,r,len,m,top=r){
      add(pen,new T.CylinderGeometry(top,r,len,28),m,0,y,0)
    }
    ring(0,5.4,130,black,6.6);ring(-61,4.2,16,black,5.7)
    ring(-64,4.7,2,gold);ring(42,7,54,black,6.8)
    ring(17,7.35,4,gold);ring(12,6.3,1.8,gold);ring(68,6.8,3,gold)
    box(pen,0,48,7,3.2,41,2,1,gold)
  }
  const folio=group(scene,-6,-5,0,.023)
  shadow(folio,9,-12,.6,500,345,.93)
  shadow(folio,2,-3,.82,494,341)
  box(folio,0,0,5,490,341,8,4,leatherCover)
  for(const s of [-1,1]){
    box(folio,s*124,0,9,238,337,7,3,leatherCover)
    box(folio,s*9,0,13,2.3,324,1,.5,0x0a0a0b)
    box(folio,s*14,0,13,1,328,1,.5,0x4d4a43)
  }
  // Left pocket and gold-stamped presentation card.
  const cover=print(720,564,(p,w,h)=>{
    p.fillStyle=gradient(p,w,h,['#f7f1df','#cab996'])
    p.fillRect(0,0,w,h);p.strokeStyle='#947950';p.lineWidth=2;p.strokeRect(18,18,w-36,h-36)
    p.textAlign='center';p.fillStyle='#38322a';p.font='bold 26px Georgia'
    p.fillText('BOARD OF DIRECTORS',360,116)
    p.font='italic 26px Georgia';p.fillText('Financing memorandum',360,164)
    p.fillStyle='#9e7544';p.fillRect(132,200,456,2)
    p.font='bold 42px Georgia';p.fillText(state.date?.slice(0,4)||'2026',360,267)
    texture(p,w,h,13)
  })
  card(folio,-140,74,14,175,137,cover)
  box(folio,-140,-63,16,193,193,4.7,2.3,leatherCover)
  box(folio,-140,33,18,188,2.2,2,1,bronze)
  const emboss=print(512,324,(p,w,h)=>{
    p.textAlign='center';p.fillStyle='#c8a875';p.font='500 43px Georgia, "PingFang SC", sans-serif'
    p.fillText(state.company,256,198,440)
    p.font='20px Arial';p.fillText('B O A R D    C O P Y',256,258)
    p.strokeStyle='#c8a875';p.lineWidth=5
    for(let j=0;j<3;j++){
      p.beginPath();p.moveTo(205,111-20*j);p.lineTo(256,82-j*20);p.lineTo(307,111-20*j);p.stroke()
    }
  })
  card(folio,-141,-59,18.6,148,93,fade(emboss))
  fountain(folio,-30,-4,20,.004)
  box(folio,125,-2,16,204,290,6,2,paper)
  box(folio,123,0,20,204,287,2,.7,paper)
  const terms=deal(state)
  const page=card(folio,123,0,21.2,203.9,286.8,report(state,terms))
  page.name='Term sheet'
  box(folio,121,147,21.9,86,10,3,1.4,bronze)
  box(folio,121,143,23.6,81,6,1.8,.7,gold)
  for(let i=0;i<2;i++)drum(folio,89+i*64,147,24,2.3,1,black)
  folio.traverse(o=>{o.userData.action='deal'})

  const brief=group(scene,-412,215,0,.21)
  shadow(brief,5,-5,.31,203,281)
  box(brief,0,0,3,203,282,5,1,paper)
  box(brief,1,-2,6,201,279,1,.4,paper)
  card(brief,1,-2,6.64,201,279,dataSheet())
  const book=group(scene,421,136,0,-.21)
  shadow(book,9,-10,.32,199,274)
  const leatherBrown=leather('#432925')
  box(book,0,0,4,201,276,7,3,leatherBrown)
  box(book,0,0,12,194,265,14,3,paper)
  box(book,0,0,22,201,276,7,3,leatherBrown)
  box(book,-88,0,25,2,271,2,.9,0x271813)
  box(book,75,0,26,9,275,3,1,0x241813)
  const bookMark=print(512,162,(p,w,h)=>{
    p.fillStyle='#d4ae76';p.textAlign='center';p.font='bold 58px Georgia'
    p.fillText('MINUTES',256,93)
  })
  card(book,-4,40,26,97,31,fade(bookMark))
  fountain(book,10,-32,32,-.93)

  function coffee(x,y){
    const cup=group(scene,x,y,0,.56)
    shade(cup,11,-15,.9,188,172)
    drum(cup,0,0,5,58,8,porcelain,69)
    hoop(cup,0,0,9,66,3,porcelain)
    shade(cup,8,-6,10,118,104)
    const handle=hoop(cup,48,0,41,15.5,4.1,porcelain);handle.scale.x=1.29
    drum(cup,0,0,35,28,50,porcelain,44)
    hoop(cup,0,0,60,42.1,2.6,porcelain)
    const drink=print(256,256,(p,w,h)=>{
      const radial=p.createRadialGradient(116,137,4,128,128,128)
      radial.addColorStop(0,'#392216');radial.addColorStop(.7,'#341e0f')
      radial.addColorStop(.9,'#7b411d');radial.addColorStop(.975,'#ba7a42');radial.addColorStop(1,'#281607')
      p.fillStyle=radial;p.fillRect(0,0,w,h)
      const r=random(25)
      for(let i=0;i<340;i++){
        const theta=r()*pi*2,d=114+r()*9
        p.beginPath();p.arc(128+d*Math.sin(theta),128+d*Math.cos(theta),r()*2.8,0,pi*2)
        p.fillStyle='#e8af65a0';p.fill()
      }
      p.fillStyle='#c5d7ea66';p.beginPath();p.ellipse(81,53,46,8,-.51,0,pi*2);p.fill()
      p.fillStyle='#ffffff99';p.beginPath();p.ellipse(70,57,21,3,-.62,0,pi*2);p.fill()
      texture(p,w,h,6)
    })
    disk(cup,0,0,60.4,39.8,drink)
    return cup
  }
  const china=coffee(-407,-194)
  function tumbler(x,y){
    const g=group(scene,x,y,0)
    shade(g,14,-16,1,119,102,.75)
    const glass=phong(0xcee4e5,82,0xf4fafa,{transparent:true,opacity:.12,depthWrite:false})
    const rim=phong(0xdde6e3,68,0xffffff,{transparent:true,opacity:.68})
    const refracted=print(256,256,p=>{
      const a=p.createRadialGradient(143,118,3,128,128,128)
      a.addColorStop(0,'#c9d5c816');a.addColorStop(.62,'#5566671a');a.addColorStop(.81,'#c5d5cb3a')
      a.addColorStop(.89,'#111919ab');a.addColorStop(.95,'#f9fffcc5');a.addColorStop(1,'#0c0d0ec4')
      p.fillStyle=a;p.fillRect(0,0,256,256)
      for(let j=0;j<9;j++){
        p.beginPath();p.arc(127,128,88+j*4,j*.58,j*.58+.57)
        p.strokeStyle=j%3===0?'#fffae3bb':'#e2dcc388'
        p.lineWidth=4;p.stroke()
      }
    })
    disk(g,0,0,4,34,fade(refracted))
    hoop(g,0,0,5,33,1.6,rim)
    const highlights=print(512,128,(p,w,h)=>{
      const grad=gradient(p,w,0,['#0d14177a','#dee7f133','#ffffffae','#080b1035','#11141029','#1615163a','#d9dfdbc1','#3a485136','#0d14177a'])
      p.fillStyle=grad;p.fillRect(0,0,w,h)
      for(const [x,width,alpha] of [[42,7,.57],[51,3,.71],[191,12,.27],[205,5,.64],[304,2,.48],[401,9,.26]]){
        p.fillStyle='#fff8e8';p.globalAlpha=alpha;p.fillRect(x,0,width,h)
      }
    })
    add(g,new T.CylinderGeometry(36,32,76,64,1,true),fade(highlights,.76),0,0,42,pi/2)
    hoop(g,0,0,80,35,1.72,rim)
    hoop(g,0,0,51,33,1,glass)
    disk(g,0,0,50,32,glass)
    for(let i=0;i<8;i++){
      const a=(i/4)*pi
      const line=box(g,34*Math.cos(a),34*Math.sin(a),40,2.1,1.8,71,.7,glass)
      line.rotation.z=a
    }
    const caustic=print(256,256,p=>{
      p.strokeStyle='#ffffead0';p.lineWidth=8
      p.beginPath();p.arc(128,128,118,1.22,2.9);p.stroke()
      p.strokeStyle='#fffce8';p.lineWidth=5
      p.beginPath();p.arc(126,122,122,3.86,4.82);p.stroke()
      p.fillStyle='#c4dccbaa';p.beginPath();p.ellipse(83,50,51,12,-.52,0,pi*2);p.fill()
    })
    disk(g,0,0,78,35,fade(caustic))
    return g
  }
  const water=tumbler(-238,246),water2=tumbler(282,-227)

  function visitor(x,y,angle,other){
    const forearm=group(scene,x,y,0,angle)
    if(other)forearm.scale.x=-1
    const {g,nails,strokes}=palmShape(other)
    card(forearm,4,73,2.0,200,320,fade(handShadow(strokes)))
    shadow(forearm,2,-184,1,101,332,.82)
    const skin=phong(0xffffff,27,0x190c09,{map:skinTexture(other,nails,strokes),vertexColors:true})
    add(forearm,g,skin,0,0,0)
    if(other){
      const band=add(forearm,new T.CylinderGeometry(10.22,10.4,5.7,40),gold,17,96,26,.06,0,-.085)
      band.scale.z=1.0
    }
    const wool=print(256,256,(p,w,h)=>{
      p.fillStyle=other?'#303235':'#192739';p.fillRect(0,0,w,h)
      for(let i=0;i<w;i+=22){p.fillStyle='#a49f8c29';p.fillRect(i,0,1,h)}
      texture(p,w,h,18)
    })
    wool.wrapT=T.RepeatWrapping;wool.repeat.y=3
    const cloth=phong(0xffffff,9,0x0f0e0e,{map:wool})
    function sleeve(c,y0,y1,r0,r1,rz){
      const v=[],uv=[],index=[]
      const segments=56,steps=26
      for(let i=0;i<=steps;i++){
        const f=i/steps,y=y0+(y1-y0)*f
        for(let j=0;j<=segments;j++){
          const a=j/segments*2*pi
          const wrinkle=(c===cloth?1:.25)*(1.25*Math.sin(8*a+2*f)+.56*Math.sin(17*a-f*2)+1.65*Math.cos(5*a+f*19))
          const radius=r0+(r1-r0)*f+wrinkle
          v.push(Math.cos(a)*radius,y,rz+Math.sin(a)*(rz+wrinkle*.65))
          uv.push(j/segments,f)
        }
      }
      for(let i=0;i<steps;i++)for(let j=0;j<segments;j++){
        const k=i*(segments+1)+j,v=k+segments+1
        index.push(k,v,k+1,k+1,v,v+1)
      }
      const geo=new T.BufferGeometry()
      geo.setAttribute('position',new T.Float32BufferAttribute(v,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
      geo.setIndex(index);geo.computeVertexNormals()
      add(forearm,geo,c,0,0,0)
    }
    sleeve(0xc7c7c1,-77,-16,41,36,24)
    sleeve(cloth,-451,-33,70,48,33)
    for(let j=0;j<3;j++){
      drum(forearm,-24,-51-j*17,63,5.6,3,black)
      drum(forearm,-24,-51-j*17,65,2.8,.5,bronze)
    }
    if(!other){
      box(forearm,0,.5,40,68,20,6,2,0x36221c)
      for(let j=-3;j<=3;j++)if(Math.abs(j)>=2){
        box(forearm,j*9,.5,43,8.7,20,4,1,nickel)
        box(forearm,j*9,.5,45,7,8,2,.8,bronze)
      }
      drum(forearm,0,0,47,22.4,9,nickel)
      hoop(forearm,0,0,51.8,20,1.5,bronze)
      disk(forearm,0,0,52.2,18.7,watchDial())
      box(forearm,0,22,47,6,5,6,1,gold)
    }
    return forearm
  }
  const west=visitor(-489,-5,-1.429,false)
  const east=visitor(481,-149,1.258,true)

  // Diffuse daylight through the boardroom blinds, with very soft penumbrae.
  const blinds=print(1024,768,(p,w,h)=>{
    const g=p.createRadialGradient(456,325,110,512,384,482)
    g.addColorStop(0,'#090b0d00');g.addColorStop(.58,'#13162023');g.addColorStop(1,'#0f0d139d')
    p.fillStyle=g;p.fillRect(0,0,w,h)
    p.save();p.translate(410,360);p.rotate(.46)
    const band=(x,width,opacity)=>{
      const a=p.createLinearGradient(x-51,0,x+width+51,0)
      a.addColorStop(0,'#0c0f1600');a.addColorStop(.36,'#101626');a.addColorStop(.64,'#101626');a.addColorStop(1,'#0c0f1600')
      p.fillStyle=a;p.globalAlpha=opacity;p.fillRect(x-51,-860,width+102,1720)
    }
    band(-334,86,.63);band(-151,26,.35);band(221,43,.41);band(367,185,.41)
    p.restore()
  })
  const falloff=card(scene,0,0,99,1350,1012,fade(blinds));falloff.renderOrder=8
  falloff.raycast=()=>{}
  function resize(aspect){
    camera.aspect=aspect
    const width=Math.max(564,Math.min(2200,660*aspect))
    const tall=aspect<1.19
    const pose=(node,x,y,r)=>{node.position.set(x,y,0);node.rotation.z=r}
    if(tall){
      pose(west,-76,-402,-.234);pose(east,52,401,pi-.187)
      pose(brief,-188,376,.162);pose(book,199,-351,-.124)
      pose(china,202,292,.39);pose(water,-202,-274,0);pose(water2,290,429,0)
    }else{
      pose(west,-477,-13,-1.429);pose(east,469,-151,1.278)
      pose(brief,-412,232,.21);pose(book,421,136,-.21)
      pose(china,-407,-194,.56);pose(water,-238,246,0);pose(water2,282,-227,0)
    }
    camera.position.x=0
    desk.scale.y=Math.max(1770,width/aspect*1.13)
    camera.fov=2*Math.atan(width/(2*aspect*1120))*180/pi
    camera.updateProjectionMatrix()
  }
  resize(16/9)
  let stamp=[state.date,state.company,terms.share,terms.amount,state.funded].join('/')
  let refreshAt=0
  return {scene,camera,resize,update(t){
    if(t<refreshAt)return
    refreshAt=t+.4
    const current=deal(state), next=[state.date,state.company,current.share,current.amount,state.funded].join('/')
    if(next===stamp)return
    stamp=next
    const old=page.material.map
    maps.delete(old);old.dispose()
    page.material.map=report(state,current)
    maps.add(page.material.map)
  },dispose(){
    for(const item of [...geos,...maps,...mats])item.dispose()
    scene.clear()
  }}
}
