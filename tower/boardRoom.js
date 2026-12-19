import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {bay} from '../hq/bay.js'
import {floorGloss} from './lens.js'
import {tex,seed,halo,flat} from '../hq/geo.js'

const pi=Math.PI,half=pi/2
export const desktopY=.762, centerZ=-8.92

// The sun projects the actual side-window lattice diagonally through the room.
// Integrate the fraction of each viewing ray that crosses a sunlit pocket.
const shafts=`
varying vec3 roomPos;
float sunlight(vec3 p){
  float dx=p.x+4.51;
  float top=p.y+dx*.344;
  float left=p.z-dx*.492;
  float edge=min(min(top-.22,3.40-top),min(left+14.306,-3.624-left));
  float pane=abs(fract((left+14.306)/1.7803)-.5);
  float mask=smoothstep(.018,.169,edge)*smoothstep(.052,.145,abs(top-2.813));
  return mask*(1.-smoothstep(.421,.497,pane));
}
vec3 atmosphere(vec3 base,vec3 hit){
  vec3 ray=hit-cameraPosition;
  float d=min(length(ray),16.);
  if(d<.12)return base;
  vec3 dir=normalize(ray);
  float scatter=pow(max(0.,dot(normalize(vec3(-1.,.344,-.492)),dir)),6.);
  float sum=0.;
  for(int j=0;j<14;j++){
    vec3 pt=cameraPosition+dir*((float(j)+.5)*d/14.);
    sum+=sunlight(pt);
  }
  float density=sum*(d/14.)*(.00215+.024*scatter+.082*pow(scatter,6.));
  if(hit.y<.772 && hit.y>.754 && abs(hit.x)<.937 && hit.z < -6.15 && hit.z > -11.72){
    vec3 reflected=dir*vec3(1.,-1.,1.);
    vec3 front=hit+reflected*min((hit.z+14.2)/max(.0001,-reflected.z),22.);
    float pane=smoothstep(.14,.9,front.y)*(1.-smoothstep(3.,3.48,front.y));
    pane*=1.-smoothstep(4.32,4.56,abs(front.x));
    float bay=abs(fract((front.x+4.58)/1.831)-.5);
    pane*=1.-smoothstep(.39,.52,bay);
    base+=vec3(.079,.081,.105)*pane*pow(1.-clamp(abs(reflected.y),0.,1.),2.);
  }
  return base*exp(-.008*d)+vec3(1.,.56,.23)*density+vec3(.00053,.00071,.0011)*d;
}
`
function haze(m){
  if(m.isMeshBasicMaterial||m.userData.hasHaze)return m
  m.userData.hasHaze=true
  const original=m.onBeforeCompile,oldKey=m.customProgramCacheKey()
  m.customProgramCacheKey=()=>oldKey+'-board-window-scattering-1'
  m.onBeforeCompile=function(shader,renderer){
    original.call(this,shader,renderer)
    shader.vertexShader='varying vec3 roomPos;\n'+shader.vertexShader.replace('#include <project_vertex>',`
      vec4 g=vec4(transformed,1.);
      #ifdef USE_INSTANCING
        g=instanceMatrix*g;
      #endif
      roomPos=(modelMatrix*g).xyz;
      #include <project_vertex>
    `)
    shader.fragmentShader=shafts+shader.fragmentShader.replace('#include <opaque_fragment>',`
      outgoingLight=atmosphere(outgoingLight,roomPos);
      #include <opaque_fragment>
    `)
  }
  return m
}

// The office and boardroom share a skyline. This room looks diagonally across
// the waterfront and catches the last clear sunlight before the marine layer.
function outside(scene){
  const view=new T.Group()
  view.position.set(1,-.14,-7.95)
  view.rotation.y=.473
  const run=bay(view)
  let glazing
  view.traverse(o=>{
    if(o.isInstancedMesh&&o.material.isShaderMaterial)glazing=o.material
    if(o.isMesh&&o.geometry.type==='PlaneGeometry'&&o.geometry.parameters.width===260){
      o.material.fragmentShader=o.material.fragmentShader.replace('gl_FragColor=vec4(encode(c),1.);',`
        float sunCol=exp(-abs(normalize(d).z+.413)*6.);
        float haze=smoothstep(9.,77.,length(d));
        c=mix(c*.71,vec3(.48,.48,.57),.21+haze*.38);
        c+=sunCol*vec3(.39,.237,.15)*(.84+.41*wave);
        gl_FragColor=vec4(encode(c),1.);
      `)
    }
    if(!o.material?.isShaderMaterial||o.material.side!==T.BackSide)return
    o.material.fragmentShader=o.material.fragmentShader.replace('gl_FragColor=vec4(encode(c),1.);',`
      vec3 sun=normalize(vec3(-1.,.344,-.492));
      float disc=length(ray-sun);
      float facing=pow(max(dot(ray,sun),0.),3.);
      float veil=exp(-max(alt-.016,0.)*6.1);
      c=mix(c,vec3(.47,.565,.705)+vec3(.395,.175,.032)*veil,.67);
      c+=vec3(.28,.174,.087)*veil;
      c+=vec3(.40,.209,.062)*facing+.14*facing*cloud;
      c+=vec3(.58,.41,.206)*exp(-disc*7.3);
      c+=vec3(1.62,1.44,.83)*(1.-smoothstep(.019,.023,disc));
      gl_FragColor=vec4(encode(c),1.);
    `)
  })
  scene.add(view)
  const rand=seed(859)
  const city=new T.InstancedMesh(new T.BoxGeometry(),glazing,35),unit=new T.Object3D()
  for(let i=0;i<35;i++){
    const h=1.1+rand()*5.9
    unit.position.set(-12-rand()*26,-4+h*.5,-10+rand()*43)
    unit.rotation.y=rand()*.5
    unit.scale.set(1+rand()*1.3,h,1+rand()*1.6)
    unit.updateMatrix();city.setMatrixAt(i,unit.matrix)
  }
  scene.add(city)
  // Enclose the western horizon so the water does not terminate abruptly
  // when looking straight through the side glazing.
  for(let j=0;j<3;j++){
    const line=new T.PlaneGeometry(245,1,268,1)
    const p=line.attributes.position
    for(let i=0;i<=268;i++){
      const x=p.getX(i),height=1.48*Math.sin(x*.191+j*.83)+.70*Math.cos(x*.398)+.27*Math.cos(x*.84)+rand()*.36
      p.setY(i,1.9-j*1.33+height)
      p.setY(i+269,-6.31)
    }
    const hills=tex(512,128,(ctx,w,h)=>{
      ctx.fillStyle=['#bc9285','#a4827b','#796c7d'][j]
      ctx.fillRect(0,0,w,h)
      for(let i=0;i<5800;i++){
        const x=rand()*w,y=rand()*h
        ctx.fillStyle=i%3?'#49353d1a':'#ffc18f12'
        ctx.fillRect(x,y,1.42,2.8)
      }
      for(let i=0;i<245;i++){
        ctx.fillStyle=i%2?'#fcd08ecc':'#e6e5b497'
        ctx.fillRect(rand()*w,h*(.28+rand()*.48),1.52,1.41)
      }
    })
    hills.wrapS=T.RepeatWrapping;hills.repeat.x=4
    const o=new T.Mesh(line,new T.MeshBasicMaterial({map:hills}))
    o.rotation.y=half
    o.position.set(-95+j*9,0,0);scene.add(o)
  }
  return t=>run(t)
}

function form(rows,count=28,exp=.62){
  const verts=[],uv=[],index=[]
  const bow=t=>Math.sign(t)*Math.pow(Math.abs(t),exp)
  for(let k=0;k<rows.length;k++){
    const [y,w,d,z=0,curve=0]=rows[k]
    for(let j=0;j<=count;j++){
      const a=pi*2*j/count,c=bow(Math.cos(a)),s=bow(Math.sin(a))
      verts.push(c*w,y,z+s*d+curve*c*c);uv.push(j/count,k/(rows.length-1))
      if(k&&j){
        const n=k*(count+1)+j,a=n-count-1
        index.push(a-1,n-1,a,a,n-1,n)
      }
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(verts,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(index)
  g.computeVertexNormals()
  return g
}

function tabletop(){
  const w=.927,d=2.716,r=.274
  const path=new T.Shape()
  path.moveTo(w-r,-d)
  path.absarc(w-r,-d+r,r,-half,0,false);path.absarc(w-r,d-r,r,0,half,false)
  path.absarc(-w+r,d-r,r,half,pi,false);path.absarc(-w+r,-d+r,r,pi,pi+half,false)
  const g=new T.ExtrudeGeometry(path,{depth:.044,bevelEnabled:true,bevelSegments:3,bevelThickness:.009,bevelSize:.009,curveSegments:7})
  const pos=g.attributes.position,uv=g.attributes.uv
  for(let i=0;i<pos.count;i++){
    const x=pos.getX(i),z=pos.getY(i)
    pos.setX(i,x*(1-.104*(z/d)**2))
    uv.setXY(i,z/(2*d)+.5,x/(2*w)+.5)
  }
  g.rotateX(-half);g.computeVertexNormals()
  return g
}

function rig(scene){
  const pending=new Map(),unit=new T.Object3D()
  const cube=new T.BoxGeometry(),plate=new T.PlaneGeometry(),shaft=new T.CylinderGeometry(1,1,1,12)
  const q=new T.Quaternion(),up=new T.Vector3(0,1,0)
  const parent=new T.Matrix4(),temp=new T.Matrix4()
  function frame(x=0,y=0,z=0,a=0){
    parent.makeRotationY(a);parent.setPosition(x,y,z)
  }
  function place(g,m,x,y,z,w=1,h=1,d=1,rx=0,ry=0,rz=0,cast=true){
    const key=[g.id,m.id,cast].join('/')
    if(!pending.has(key))pending.set(key,{g,m,cast,instances:[]})
    unit.position.set(x,y,z);unit.rotation.set(rx,ry,rz,'YXZ');unit.scale.set(w,h,d)
    unit.updateMatrix();temp.multiplyMatrices(parent,unit.matrix)
    pending.get(key).instances.push(temp.clone())
  }
  function box(m,x,y,z,w,h,d,angle=0,cast=true){place(cube,m,x,y,z,w,h,d,0,angle,0,cast)}
  function panel(m,x,y,z,w,h,angle=0,rx=0){place(plate,m,x,y,z,w,h,1,rx,angle,0,false)}
  function rod(m,a,b,r,cast=true){
    const u=new T.Vector3(...a),v=new T.Vector3(...b),p=u.clone().lerp(v,.5)
    q.setFromUnitVectors(up,v.clone().sub(u).normalize())
    const rot=new T.Euler().setFromQuaternion(q,'YXZ')
    place(shaft,m,p.x,p.y,p.z,r,u.distanceTo(v),r,rot.x,rot.y,rot.z,cast)
  }
  function finish(){
    for(const {g,m,cast,instances} of pending.values()){
      const item=new T.InstancedMesh(g,m,instances.length)
      instances.forEach((matrix,i)=>item.setMatrixAt(i,matrix))
      item.castShadow=cast&&!m.isMeshBasicMaterial
      item.receiveShadow=!m.isMeshBasicMaterial
      scene.add(item)
    }
    pending.clear()
  }
  return {place,box,panel,rod,frame,finish}
}

function seating(rig,palette){
  const {place,box,rod,panel,frame}=rig
  const {hide,ink,bronze,black,shade,seam}=palette
  const back=form([
    [.402,.19,.032,.202,-.023],[.438,.247,.049,.202,-.054],[.523,.267,.058,.202,-.060],
    [.610,.268,.056,.207,-.059],[.795,.273,.050,.245,-.057],[.92,.264,.048,.262,-.061],
    [1.037,.246,.041,.272,-.045],[1.068,.227,.035,.274,-.044],[1.084,.171,.018,.273,-.033],[1.087,.001,.001,.271]
  ],32,.56)
  const seat=form([
    [.369,.158,.142,-.025],[.382,.239,.204,-.025],[.398,.271,.24,-.026],
    [.435,.277,.249,-.022],[.471,.258,.229,-.022],[.485,.214,.184,-.022],[.48,.001,.001,-.022]
  ],32,.52)
  const strap=form([
    [.657,.268,.055,.215,-.057],[.661,.269,.056,.216,-.057],
    [.673,.268,.056,.219,-.057],[.676,.267,.055,.219,-.057]
  ],26,.54)
  const cushion=new RoundedBoxGeometry(.042,.037,.312,2,.013)
  const rail=new RoundedBoxGeometry(.024,.032,.324,1,.009)
  const wheels=new T.CylinderGeometry(.028,.028,.04,12)
  const hand=new T.CylinderGeometry(.021,.018,.223,14)
  const rng=seed(941)
  function chair(x,z,angle){
    frame(x,0,z,angle)
    panel(shade,0,.007,0,1.57,1.54,0,-half)
    place(seat,hide,0,0,0)
    place(back,hide,0,0,0)
    place(strap,seam,0,0,0,1.017,1,1.014)
    for(const s of [-1,1]){
      place(rail,bronze,s*.283,.648,-.026)
      place(cushion,hide,s*.283,.671,-.026)
      place(hand,bronze,s*.278,.535,-.155,1,1,1,.156,0,s*.088)
      rod(bronze,[s*.267,.427,.136],[s*.281,.65,.110],.016)
    }
    box(black,0,.352,0,.274,.075,.314)
    rod(bronze,[0,.087,0],[0,.337,0],.031)
    rod(black,[0,.077,0],[0,.207,0],.047,false)
    for(let j=0;j<5;j++){
      const a=j*2*pi/5+angle*.214,dx=.279*Math.cos(a),dz=.279*Math.sin(a)
      rod(ink,[0,.117,0],[dx,.068,dz],.016,false)
      place(wheels,black,dx,.034,dz,1,1,1,half,-a,0,false)
    }
  }
  for(const side of [-1,1]){
    for(let i=0;i<5;i++){
      const z=centerZ+(i-2)*1.029
      chair(side*(1.238+rng()*.071-(i===0?.036:0)),z,side*half+(rng()-.5)*.154)
    }
  }
  chair(.008,centerZ-2.986,pi-.058)
  frame()
}

function windowLight(scene){
  const sky=new T.HemisphereLight(0xd5e2ff,0xb78c72,.86)
  scene.add(sky)
  const sun=new T.DirectionalLight(0xffe4b4,5.12)
  sun.position.set(-11,4.169,-14.142)
  sun.target.position.set(0,.385,-8.73)
  sun.castShadow=true
  const mobile=typeof innerWidth!=='undefined'&&innerWidth<800
  sun.shadow.mapSize.setScalar(mobile?1024:2048)
  Object.assign(sun.shadow.camera,{left:-6.8,right:6.8,top:5.38,bottom:-5.38,near:.15,far:26})
  sun.shadow.camera.updateProjectionMatrix()
  sun.shadow.bias=-.000046
  sun.shadow.normalBias=.0046
  scene.add(sun,sun.target)
  const key=new T.PointLight(0xffd29a,4.77,6.4,2)
  key.position.set(.17,2.687,-7.06);scene.add(key)
  const foyer=new T.PointLight(0xffca86,5.5,4.87,2)
  foyer.position.set(.0,2.44,-1.73);scene.add(foyer)
  const edge=new T.SpotLight(0xffd199,20,5,.815,.74,2)
  edge.position.set(3.66,3.17,-8.88)
  edge.target.position.set(4.445,.967,-8.91)
  scene.add(edge,edge.target)
}

function motes(scene){
  const rng=seed(23),g=new T.BufferGeometry(),v=[]
  for(let i=0;i<590;i++)v.push(-4.47+rng()*8.83,.16+rng()*2.89,-4.27-rng()*9.32)
  g.setAttribute('position',new T.Float32BufferAttribute(v,3))
  const uniforms={tick:{value:0}}
  const material=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms,
    vertexShader:`
      uniform float tick;varying float strength;
      void main(){
        vec3 p=position+.035*vec3(sin(tick*.7+position.z),cos(tick*.37+position.x),sin(tick*.44));
        float height=p.y+(p.x+4.51)*.41;
        vec4 v=modelViewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*v;
        float z=p.z-(p.x+4.51)*.492;
        gl_PointSize=clamp(2.8/max(-v.z,.18),.6,3.);
        strength=(1.-smoothstep(3.05,3.39,height))*smoothstep(-14.17,-14.0,z)*(.19+.13*sin(tick*.37+position.x*4.));
      }`,
    fragmentShader:`
      varying float strength;
      void main(){
        float r=length(gl_PointCoord-.5);
        gl_FragColor=vec4(1.,.79,.42,strength*(1.-smoothstep(.05,.49,r)));
        #include <colorspace_fragment>
      }`
  })
  scene.add(new T.Points(g,material))
  return t=>uniforms.tick.value=t
}

function table(rig,p){
  const {place,panel,box,frame}=rig
  const {walnut,bronze,black,shade,ink,pad}=p
  frame(0,0,centerZ)
  const cap=tabletop()
  place(cap,walnut,0,desktopY-.053,0)
  place(cap,bronze,0,.697,0,.993,.235,.998)
  place(cap,black,0,.673,0,.961,.394,.983)
  panel(shade,0,.006,0,3.19,7.72,0,-half)
  const foot=form([[0,.441,.206],[.024,.442,.208],[.07,.399,.19],[.591,.344,.141],[.648,.408,.187]],32,.62)
  for(const s of [-1,1]){
    place(foot,ink,0,.014,s*1.57)
    place(foot,bronze,0,.053,s*1.57,1.017,.046,1.017)
    panel(shade,0,.008,s*1.57,1.57,1.02,0,-half)
    panel(shade,0,.009,s*1.57,1.21,.64,0,-half)
    for(let j=-9;j<=9;j++){
      const x=j*.034
      box(walnut,x,.346,s*1.57+.186,.026,.525,.019)
      box(walnut,x,.346,s*1.57-.186,.026,.525,.019)
    }
    box(ink,0,desktopY+.0003,s*1.073,.122,.002,.731)
    box(bronze,.009,desktopY+.0014,s*1.073,.088,.001,.716)
    box(black,-.045,desktopY+.0014,s*1.073,.014,.001,.718)
  }
  frame()
}

function brassArt(rig,p){
  const {box,place,panel,frame}=rig
  const {ink,walnut,bronze,brass,black,marble,shade,strip}=p
  // Credenza and a cast-metal orbital sculpture in the wall niche.
  frame(4.274,0,-8.95,-half)
  box(black,0,.101,0,4.02,.18,.377)
  box(walnut,0,.464,0,4.218,.646,.518)
  box(marble,0,.809,0,4.277,.057,.561)
  box(bronze,0,.772,.261,4.193,.008,.01)
  box(strip,0,.139,.243,4.056,.009,.007,0,false)
  for(let i=-58;i<=58;i++)box(walnut,i*.0355,.458,.266,.027,.586,.018,0,false)
  for(let i=-1;i<=1;i++)box(black,i*1.05,.464,.278,.004,.602,.01)
  panel(shade,.068,.840,.043,1.42,.611,0,-half)
  box(ink,.067,.885,.043,.829,.085,.308)
  box(bronze,.067,.926,.043,.801,.014,.292)
  const orbit=new T.TorusGeometry(.35,.027,12,76)
  for(let i=0;i<4;i++){
    place(orbit,i===1?brass:bronze,.018+i*.03,1.305,.017,1.19-i*.124,1.08,.78,.245,-.782+i*.51,.618-i*.38)
  }
  place(new T.SphereGeometry(.117,32,16),black,.08,1.295,.036)
  frame()
}

function wallMark(rig,p){
  const map=tex(1024,448,(ctx,w,h)=>{
    ctx.fillStyle='#f8d19d';ctx.textAlign='center';ctx.textBaseline='middle'
    ctx.font='300 188px Georgia, "Times New Roman"';ctx.fillText('32',w/2,148)
    ctx.font='500 42px Arial';ctx.fillText('B O A R D R O O M',w/2,328)
    ctx.fillRect(w/2-16,251,32,2.2)
  })
  const sign=new T.MeshStandardMaterial({map,transparent:true,roughness:.36,metalness:.23})
  rig.panel(sign,1.806,1.52,-1.686,1.91,.834,-half)
  rig.panel(sign,3.337,1.77,-3.662,1.66,.726)
}

export function room(scene,materials,units){
  scene.environmentIntensity=.34
  const cities=outside(scene),air=motes(scene)
  windowLight(scene)
  const raw=(color,roughness=.45,metalness=.03)=>new T.MeshStandardMaterial({color,roughness,metalness})
  const lit=color=>new T.MeshBasicMaterial({color})
  const metal=materials.metal(1,1,0xdeb284)
  metal.roughness=.64;metal.metalness=.54
  const glow=halo()
  const shade=flat(0x060604,{map:glow,transparent:true,opacity:.90,depthWrite:false})
  const strip=lit(0xffd69a)
  const p={
    stone:materials.stone(1.4,1.4,0xd0c4b6),marble:materials.marble(1.4,.91,0xdbd1c4),
    wall:materials.walnut(.86,1.13,0x926952),walnut:materials.walnut(2.04,.86,0x835b4b),
    fabric:materials.fabric(5.1,7.81,0x818991),bronze:metal,black:raw(0x161516,.38,.22),ink:raw(0x302721,.40,.23),
    hide:materials.leather(1.92,1.14,0x514c4a),seam:raw(0x281c15,.52),brass:raw(0xc8a06c,.25,.72),
    ceiling:materials.plaster(3,4,0xb0a8a0),shade,strip
  }
  for(const m of Object.values(p))haze(m)
  const {stone,marble,wall,walnut,fabric,bronze,ink,black,brass,ceiling}=p
  p.walnut.roughness=.92
  p.walnut.normalScale.setScalar(.22)
  p.hide.normalScale.setScalar(.22)
  p.stone.normalScale.setScalar(.21)
  p.marble.normalScale.setScalar(.10)
  p.marble.roughness=.35
  p.fabric.roughness=1
  const R=rig(scene),{box,panel,place,rod,frame}=R
  const bright=lit(new T.Color(2.97,2.23,1.42)),rib=raw(0x281609)
  const cove=flat(0xfdb370,{map:glow,transparent:true,opacity:.50,depthWrite:false,blending:T.AdditiveBlending})
  const gallery=materials.marble(1.2,1.96,0x938e7b)
  haze(gallery)
  // A closed vestibule. The only opening faces the elevator at z = 0.
  box(black,0,-.105,-7.25,9.35,.166,14.61,0,false)
  for(let i=0;i<8;i++)for(let j=0;j<12;j++){
    box(marble,(i-3.5)*1.15,-.018,-.60-j*1.20,1.148,.036,1.198,(i+j)%2*pi,false)
  }
  box(fabric,0,.0025,centerZ,5.648,.005,8.117,0,false)
  for(const s of [-1,1]){
    box(ink,2.774*s,.005,centerZ,.013,.001,8.041,0,false)
    box(ink,0,.005,centerZ+4.004*s,5.564,.001,.012,0,false)
    box(wall,s*1.452,1.7,.066,.944,3.40,.14)
    box(black,s*1.456,.063,-.006,.938,.125,.059)
    box(bronze,s*1.456,.132,-.027,.938,.013,.019)
    box(wall,s*2.008,1.75,-1.795,.184,3.50,3.616)
    box(ink,s*1.900,.052,-1.795,.047,.11,3.62)
    for(let j=0;j<3;j++){
      box(s>0?gallery:wall,s*1.867,1.562,-.609-j*1.171,.101,2.76,1.163)
      box(bronze,s*1.812,1.569,-1.193-j*1.171,.013,2.77,.009)
    }
    box(bronze,s*1.832,2.992,-1.779,.077,.051,3.49)
    box(strip,s*1.808,2.975,-1.779,.025,.017,3.49,0,false)
    panel(cove,s*1.79,2.84,-1.779,5.83,.71,-s*half)
    box(strip,s*1.835,.151,-1.779,.033,.009,3.48,0,false)
    box(gallery,s*3.221,1.78,-3.677,2.779,3.56,.131)
    box(ink,s*3.227,.076,-3.775,2.773,.15,.067)
    box(bronze,s*1.832,1.604,-3.657,.129,3.185,.172)
    box(black,s*1.833,1.603,-3.556,.061,3.191,.051)
    box(brass,s*1.854,1.604,-3.759,.012,3.18,.027)
    for(let k=0;k<11;k++)box(wall,s*(4.481-.091*k),1.779,-3.77,.057,3.55,.091)
    box(wall,s*1.53,3.049,-1.75,.78,.223,3.53)
    box(bronze,1.114*s,2.953,-1.76,.039,.037,3.552)
    box(strip,s*1.164,3.011,-1.766,.059,.014,3.45,0,false)
  }
  box(wall,0,2.987,.064,1.967,.874,.135)
  box(bronze,0,3.192,-3.679,3.769,.082,.174)
  box(ceiling,0,3.159,-1.75,4.17,.163,3.812)
  box(ceiling,0,3.451,-3.684,4.179,.516,.166)
  for(let j=0;j<3;j++){
    box(black,0,3.052,-.712-1.095*j,.832,.084,.148)
    for(let s=0;s<3;s++){
      rod(bright,[s*.26-.26,3.002,-.712-1.095*j],[s*.26-.26,3.026,-.712-1.095*j],.036,false)
    }
  }
  wallMark(R,p)
  // Lacquered panels, bronze shadow lines and an inlaid stone recess.
  box(ink,4.688,1.864,-8.995,.245,3.728,10.89)
  for(let i=0;i<11;i++){
    const z=-4.145-i*.932
    box(i>=3&&i<=7?gallery:wall,4.559,1.813,z,.082,3.621,.925)
    box(bronze,4.515,1.815,z-.466,.014,3.610,.008)
  }
  for(let i=0;i<2;i++){
    const z=-6.450-4.65*i
    box(bronze,4.469,1.774,z,.126,3.54,.053)
    box(strip,4.395,1.752,z,.013,3.14,.013,0,false)
    panel(cove,4.377,1.796,z,.464,4.091,-half)
  }
  box(ink,4.469,.088,-9.023,.115,.175,10.77)
  box(brass,4.412,.168,-9.01,.022,.019,10.696)
  brassArt(R,p)
  // Full-height insulated corner glazing. The mullions cast real sun shadows.
  const glass=raw(0x7e99aa,.135,.15)
  glass.opacity=.062;glass.transparent=true;glass.depthWrite=false;glass.side=T.DoubleSide
  const windowSpan=(width,count)=>{
    const span=width/count
    box(ink,0,.112,0,width,.222,.215)
    box(stone,0,.215,.013,width,.047,.264)
    box(black,0,3.531,0,width,.238,.225)
    for(let i=0;i<=count;i++){
      const x=-width/2+span*i
      box(ink,x,1.805,0,.094,3.58,.155)
      box(bronze,x,1.806,.083,.058,3.562,.021)
      box(black,x,1.786,.096,.021,3.477,.009)
      if(i<count)panel(glass,x+.5*span,1.825,-.033,span-.066,3.174)
    }
    box(black,0,2.817,.007,width,.054,.112)
    box(bronze,0,2.81,.062,width,.037,.018)
  }
  frame(0,0,-14.284);windowSpan(9.156,5)
  frame(-4.516,0,-8.965,half);windowSpan(10.682,6);frame()
  // Recessed coffer and suspended bronze lighting fixture.
  box(ceiling,0,3.706,-8.999,9.37,.169,10.946)
  for(const s of [-1,1]){
    box(wall,3.975*s,3.49,-8.993,1.32,.231,10.843)
    box(bronze,3.338*s,3.374,-8.996,.072,.052,10.758)
    box(strip,3.266*s,3.479,-8.967,.031,.021,10.693,0,false)
    box(wall,0,3.484,-8.986+4.978*s,6.679,.229,.918)
    box(strip,0,3.485,-8.986+4.480*s,6.557,.018,.029,0,false)
    for(let i=0;i<8;i++){
      const z=-4.423-1.304*i,x=s*3.79
      rod(ink,[x,3.349,z],[x,3.379,z],.077,false)
      rod(bright,[x,3.342,z],[x,3.351,z],.047,false)
      panel(cove,x,3.334,z,.497,.497,0,-half)
    }
  }
  for(let i=-26;i<=26;i++){
    box(wall,i*.122,3.598,-8.962,.099,.052,8.942,0,false)
  }
  const ring=new T.TorusGeometry(1,.013,8,96)
  for(let i=0;i<3;i++){
    const z=centerZ+(i-1)*1.31,r=i===1?.861:.671,y=i===1?2.647:2.516
    place(ring,brass,0,y,z,r,r,r,half)
    place(ring,bright,0,y-.024,z,r,r,.74,half,0,0,false)
    place(ring,bronze,0,y+.026,z,r,r,.84,half)
    for(let k=0;k<3;k++){
      const a=k*pi*2/3+.8
      const x=Math.cos(a)*r,d=z+Math.sin(a)*r
      rod(ink,[x,y,d],[x,3.594,d],.0045,false)
    }
  }
  table(R,p);seating(R,p)
  R.finish()
  if(typeof innerWidth==='undefined'||innerWidth>=840){
    floorGloss(scene,marble)
    const glassFloor=scene.children.find(o=>o.isReflector)
    if(glassFloor){
      glassFloor.scale.set(.675,1.068,1)
      glassFloor.position.z=-7.216
      glassFloor.name='Boardroom stone reflection'
    }
  }
  if(units?.plant){
    const plant=units.plant.clone()
    const b=new T.Box3().setFromObject(plant),size=b.getSize(new T.Vector3()),center=b.getCenter(new T.Vector3())
    const f=1.465/size.y
    plant.scale.multiplyScalar(f)
    plant.position.set(3.73-f*center.x,-b.min.y*f,-12.87-f*center.z)
    scene.add(plant)
  }
  return t=>{cities(t);air(t)}
}
