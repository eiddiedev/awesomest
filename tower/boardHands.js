import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { MarchingCubes } from 'three/addons/objects/MarchingCubes.js'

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
// Dimensions in millimetres. One smooth implicit surface blends the carpus,
// metacarpals, knuckles and individual phalanges. The normals follow the skin.
function palmShape(variant){
  const size=94,scale=123,cY=66,cZ=19,step=2*scale/size
  const mc=new MarchingCubes(size,{flatShading:false},false,false,52000)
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
    const bend=variant&&i>0?22+i*5.5:6*(i/3)
    const curve=t=>[x+l*t*Math.sin(a)-t*t*bend*.18,y+l*t*Math.cos(a)-t*t*bend,21-11*t+Math.sin(t*pi)*(variant&&i>0?16:4)+Math.sin(i*1.55)]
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


export function actors(root){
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
    o.castShadow=!mat.transparent;o.receiveShadow=!mat.transparent;root.add(o);o.position.set(x,y,z);o.rotation.set(rx,ry,rz)
    return o
  }
  function group(root,x,y,z,rot=0){
    const g=new T.Group()
    g.position.set(x,y,z);g.rotation.z=rot;root.add(g);return g
  }
  const plane=new T.PlaneGeometry(),circle=new T.CircleGeometry(1,64)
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
  const boxShadow=print(640,640,p=>{
    p.filter='blur(19px)';p.fillStyle='#090605'
    p.fillRect(49,47,542,543)
  })
  function shadow(root,x,y,z,w,h,opacity=.85){
    return card(root,x,y,z,w*1.18,h*1.18,fade(boxShadow,opacity))
  }
  const nickel=phong(0xb9bcc0,90,0xffffff)
  const gold=phong(0xc49658,72,0xffefd8)
  const bronze=phong(0x9b6435,75,0xaa9064)
  const black=phong(0x14161b,42,0x484544)
  function visitor(x,y,angle,other){
    const forearm=group(root,x,y,0,angle)
    if(other)forearm.scale.x=-1
    const {g,nails,strokes}=palmShape(other)
    card(forearm,4,73,.51,200,320,fade(handShadow(strokes)))
    shadow(forearm,2,-184,.3,101,332,.82)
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
  return {visitor}
}

function fist(){
  const size=106,scale=92,cY=-15,cZ=32,step=2*scale/size
  const mc=new MarchingCubes(size,{flatShading:false},false,false,52000)
  mc.isolation=0;mc.field.fill(-40)
  const field=mc.field
  function join(x,y,z,rx,ry,rz,rotate=0,mix=4){
    const c=Math.cos(rotate),s=Math.sin(rotate)
    const bounds=(center,r)=>[Math.max(1,Math.floor((center-r)/step+size*.5)),Math.min(size-2,Math.ceil((center+r)/step+size*.5))]
    const [x0,x1]=bounds(x-70,Math.abs(rx*c)+Math.abs(ry*s)+10)
    const [y0,y1]=bounds(y-cY,Math.abs(ry*c)+Math.abs(rx*s)+10)
    const [z0,z1]=bounds(z-cZ,rz+10)
    for(let k=z0;k<=z1;k++)for(let j=y0;j<=y1;j++){
      const dy=j*step-scale+cY-y,dz=(k*step-scale+cZ-z)/rz
      for(let i=x0;i<=x1;i++){
        const dx=i*step-scale+70-x
        const d=(1-Math.sqrt(((dx*c+dy*s)/rx)**2+((dy*c-dx*s)/ry)**2+dz*dz))*Math.min(rx,ry,rz)
        const id=i+j*size+k*size*size
        const a=field[id],v=Math.max(0,mix-Math.abs(d-a))
        field[id]=Math.max(d,a)+v*v/(4*mix)
      }
    }
  }
  // Tripod grip. Flex the fingers independently around the inclined pen.
  function segment(nodes){
    for(let j=1;j<nodes.length;j++){
      const a=nodes[j-1],b=nodes[j],count=Math.ceil(Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])/4)
      for(let i=0;i<=count;i++){
        const [x,y,z,r]=a.map((v,k)=>T.MathUtils.lerp(v,b[k],i/count))
        join(x,y,z,r,r,r,0,1.36)
      }
    }
  }
  join(86,-17,31,48,29,29,-.37,10)
  join(116,-36,25,34,29,21,-.32,11)
  join(58,-4,34,32,25,29,-.23,9)
  join(70,-30,24,33,19,20,-.13,9)
  // Index, middle, ring, little finger, then the opposable thumb.
  segment([[68,4,49,13],[49,11,53,11],[32,14,51,10.7],[17,11,38,9.5],[11,6,26,8.2]])
  segment([[64,14,34,12.1],[44,16,30,10.8],[27,10,16,9.5],[21,3,10.1,8.8]])
  segment([[73,6,18,11],[56,7,12,10.4],[43,1,9,9],[35,-6,8.6,8]])
  segment([[81,-9,11,9.5],[67,-8,9,9],[54,-13,8,7.6],[48,-19,8,7.1]])
  segment([[73,-30,30,17],[52,-27,34,14],[37,-22,31,12],[24,-17,25,11],[14.6,-12.1,22,10.3]])
  mc.update()
  const v=mc.positionArray.slice(0,mc.count*3),normals=mc.normalArray.slice(0,mc.count*3)
  const colors=new Float32Array(v.length),rng=random(80122)
  for(let i=0;i<v.length;i+=3){
    const x=(v[i]=v[i]*scale+70),y=(v[i+1]=v[i+1]*scale+cY),z=(v[i+2]=v[i+2]*scale+cZ)
    const red=Math.exp(-((x-23)**2+(y+18)**2+(z-26)**2)/357)*.19
    const light=.62+.37*T.MathUtils.smoothstep(z,2,38)+rng()*.025
    colors[i]=light;colors[i+1]=light*(1-red);colors[i+2]=light*(1-red*.82)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.BufferAttribute(v,3))
  g.setAttribute('normal',new T.BufferAttribute(normals,3))
  g.setAttribute('color',new T.BufferAttribute(colors,3))
  g.normalizeNormals();mc.geometry.dispose()
  return g
}

export function signingHand(root){
  const grip=new T.Group();root.add(grip)
  const finish=(color,roughness=.44,metalness=.02)=>new T.MeshStandardMaterial({color,roughness,metalness})
  const skin=finish(0xcd9b7b,.63);skin.vertexColors=true
  skin.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec3 palm;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n palm=position;')
    shader.fragmentShader='varying vec3 palm;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec3 a=palm-vec3(15.32,-19.79,28.86);
      vec3 b=palm-vec3(4.92,5.98,27.59);
      vec2 thumb=vec2(dot(a,vec3(.86,-.29,.411)),dot(a,vec3(.02,.69,.724)));
      vec2 index=vec2(dot(b,vec3(.06,-.921,.382)),dot(b,vec3(.459,.359,.813)));
      float u=length(thumb/vec2(8.51,6.23))+max(.0,7.-dot(a,vec3(-.56,-.608,.53))-10.);
      float v=length(index/vec2(5.05,7.12))+max(.0,b.x-3.);
      float r=min(u,v);
      float crease=exp(-pow(abs(r-1.)*16.,2.));
      float cuticle=1.-smoothstep(.89,1.,r);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.718,.408,.330),cuticle*.76);
      diffuseColor.rgb*=1.-.225*crease;
      diffuseColor.rgb+=.0335*cuticle*smoothstep(.66,.8,-thumb.x/8.);
      vec2 xy=palm.xy*7.+palm.z;
      float freckles=fract(sin(dot(floor(xy),vec2(12.9898,78.233)))*43758.54)-.5;
      diffuseColor.rgb*=1.+freckles*.05;
      float wrinkles=pow(.5+.5*cos(4.*a.x+sin(a.y*.32)-a.y*.38-a.z*.22),12.);
      diffuseColor.rgb*=1.-.135*wrinkles*exp(-pow(abs(a.x-16.)*.175,2.))*(1.-smoothstep(0.,4.,a.y));
    `)
  }
  
  const bone=finish(0xf2ede0,.64),cloth=finish(0x1c2632,.84)
  const metal=finish(0xc68f47,.22,.71)
  const jet=finish(0x13171b,.21,.32)
  function add(parent,g,m,x,y,z){
    const o=new T.Mesh(g,m)
    o.position.set(x,y,z);o.castShadow=o.receiveShadow=true
    parent.add(o)
    return o
  }
  add(grip,fist(),skin,0,0,0)
  const axis=new T.Vector3(1,-.48,.109).normalize(),up=new T.Vector3(0,1,0)
  for(const [len,radius,off,mat] of [[64,33.5,11,bone],[321,47,177,cloth]]){
    const g=new T.CylinderGeometry(radius*1.1,radius,len,36)
    const pos=axis.clone().multiplyScalar(off).add(new T.Vector3(132,-43,32))
    const o=add(grip,g,mat,...pos.toArray())
    o.quaternion.setFromUnitVectors(up,axis)
  }
  const pen=new T.Group();grip.add(pen)
  pen.quaternion.setFromUnitVectors(up,new T.Vector3(.525,-.113,.844).normalize())
  function barrel(y,h,r,mat,r2=r){
    add(pen,new T.CylinderGeometry(r2,r,h,36),mat,0,y,0)
  }
  barrel(7.1,14,.28,metal,4.16)
  barrel(14.5,2.18,4.9,metal)
  barrel(27,24,4.95,jet,5.21)
  barrel(40,2.0,5.43,metal)
  barrel(85,89,5.44,jet,5.89)
  barrel(97,2.3,5.83,metal)
  barrel(100,1,5.9,metal)
  barrel(129,4.8,5.9,metal)
  barrel(133,5,5.57,jet,4.21)
  add(pen,new RoundedBoxGeometry(2.13,25,1.88,2,.7),metal,-5.7,114,1.74)
  return grip
}
