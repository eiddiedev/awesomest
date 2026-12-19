import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { seed, flat, panel, batch, tex, halo, shine, dispose as drop } from './geo.js'

const PI=Math.PI, half=PI/2, W=15.60, H=6.15, WALL=-8.0, BASE=1.62
// The same seat transform drives head, shoulders, hands and phone. The
// stepped reaction travels from the front row to the back of the house.
const reaction=`
uniform float now, awe, collapse;
vec3 gesture(vec3 p){
  float row=floor((p.z+.008*p.x*p.x+1.60)/1.044);
  float col=floor((abs(p.x)-.544)/.625);
  float phase=col*3.72+row*1.64+sign(p.x)*1.23;
  float amp=.88+.13*cos(phase);
  float settle=smoothstep(.020*row,.79+.020*row,collapse);
  float lift=awe*(1.-settle);
  return vec3(.008*sin(phase+now*.68)+.059*sin(phase)*settle,
              .004*sin(phase+now*1.7)+amp*(.076*lift-.178*settle),
              .013*sin(phase+now*.57)+.109*settle-.074*lift);
}
`
const vertex=`
${reaction}
varying vec2 vUv;
varying vec3 pos;
void main(){
  vUv=uv;
  vec4 local=vec4(position,1.);
  #ifdef USE_INSTANCING
    local=instanceMatrix*local;
    local.xyz+=gesture(instanceMatrix[3].xyz);
  #endif
  vec4 world=modelMatrix*local;
  pos=world.xyz;
  gl_Position=projectionMatrix*viewMatrix*world;
}`

const ledGLSL=`
uniform float now,fire,fit;
uniform sampler2D title;
varying vec2 vUv;
varying vec3 pos;
float hash(vec2 p){
  vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
  q+=dot(q,q.yzx+33.33);
  return fract((q.x+q.y)*q.z);
}
vec3 lightField(vec2 st){
  vec2 q=(st-.5)*vec2(2.53,1.);
  float t=now*.26,x=q.x,y=q.y;
  float radial=length(q);
  float f=sin(x*3.5+t);
  vec3 blue=vec3(.018,.117,1.);
  vec3 violet=vec3(.46,.075,1.);
  vec3 frost=vec3(.06,.72,1.);
  vec3 color=vec3(.001,.002,.012)+.009*blue*exp(-abs(y)*3.);
  float curve=-.266+.19*x*x+.052*f;
  float e=y-curve;

  vec3 tint=mix(blue,violet,smoothstep(-.24,.94,x));
  float strength=.6+.35*cos(3.54*x+t+.6);
  color+=tint*(.056+.16*strength)*exp(-abs(e)*7.);
  for(int i=0;i<3;i++){
    float layer=float(i);
    float wave=curve+.076*layer*sin(4.7*x-layer*1.8-t*.7)+.032*layer;
    float h=y-wave;
    float width=.039+.046*(.5+.5*cos(x*4.75+t+layer));
    float k=abs(h)/width;
    float strokes=pow(.5+.5*cos(338.*h+layer*1.4+x*16.),10.);
    float fringe=smoothstep(-.02,.01,h);
    vec3 sheet=mix(tint,frost,layer*.16+.17*sin(4.*x-layer));
    color+=sheet*(.013+.128*strokes)*exp(-k*1.32);
    color+=sheet*exp(-k*2.45)*(.4-.069*layer)*fringe;
    color+=mix(sheet,vec3(1.),.48)*exp(-abs(h)*338.)*(.67-.18*layer);
  }
  // The upper edge is a dimmer reflected fold, leaving quiet space for type.
  float top=y-.521+.13*x*x-.06*sin(2.6*x-t);
  float edge=min(1.,x*x*.61+.039);
  color+=mix(violet,blue,smoothstep(-1.,1.,x))*edge*(.117*exp(-abs(top)*10.)+.18*exp(-abs(top)*69.));
  vec2 dust=(q+vec2(.036*t,-.016*t))*vec2(106.,102.);
  float grain=hash(floor(dust));
  vec2 scatter=.20+.6*vec2(hash(floor(dust)+.21),hash(floor(dust)+.37));
  float particle=pow(grain,13.)*max(0.,1.-length(fract(dust)-scatter)*4.);
  color+=particle*(.24+.7*edge)*mix(vec3(.52,.66,1.),tint,.5);
  if(fire>.0){
    float theta=atan(y,x);
    float rays=pow(.5+.5*sin(theta*149.+sin(theta*79.)*3.4),6.);
    float core=max(.0,radial-.10);
    float spread=.65+.24*sin(now*1.75-radial*5.);
    float halo=exp(-abs(radial-spread)*8.);
    vec3 amber=vec3(1.,.36,.054);
    color=mix(color,color.bgr*vec3(.88,.67,.15),fire);
    color+=amber*fire*(halo*.44+.17*rays+.2*exp(-core*2.));
    color+=vec3(1.,.72,.29)*fire*pow(grain,11.)*smoothstep(.6,1.,rays);
  }
  return color;
}
vec4 letters(vec2 uv){
  vec2 p=(uv-.5)/vec2(fit,1.)+.5;
  if(p.x<0.||p.x>1.)return vec4(0.);
  return texture2D(title,p);
}`
const screenGLSL=ledGLSL+`
void main(){
  #ifdef USE_INSTANCING
    vec2 lens=vec2(vUv.x,.5+(vUv.y-.56)*2.73);
    vec4 lab=letters(lens);
    vec3 capture=vec3(.016,.039,.089);
    if(lens.y>0.&&lens.y<1.)capture+=lightField(lens)+lab.rgb*lab.a;
    if(length((vUv-vec2(.5,.13))*vec2(1.,1.8))<.088)capture=vec3(.9,.94,1.);
    gl_FragColor=vec4(capture,1.);
  #else
  vec3 col=lightField(vUv);
  vec4 ink=letters(vUv);
  col=mix(col,ink.rgb,ink.a);
  gl_FragColor=vec4(col,1.);
  #endif
  #include <colorspace_fragment>
}`
const floorGLSL=ledGLSL+`
void main(){
  vec3 r=reflect(normalize(pos-cameraPosition),vec3(0,1,0));
  vec3 hit=pos+r*((-8.-pos.z)/min(r.z,-.001));
  vec2 st=(hit.xy-vec2(0.,1.62))/vec2(15.6,6.15)+vec2(.5,.0);
  float g=hash(floor(pos.xz*vec2(170.,300.)));
  st.y+=.022*(g-.5);
  float mask=smoothstep(-.16,.04,st.y)*(1.-smoothstep(.471,.527,abs(st.x-.5)));
  vec4 ink=letters(st);
  vec3 col=vec3(.003,.004,.010)+.00094*g;
  vec2 offset=vec2(st.x,st.y*1.5+.045);
  col+=(lightField(offset)+ink.rgb*ink.a*.38)*mask*.36;
  col+=vec3(.031,.055,.125)*exp(-abs(pos.z+7.)*.95);
  col*=.97+.03*step(.013,fract(pos.x*1.2));
  float f=abs(pos.x);
  float shine=exp(-abs(f-8.76)*1.32)+exp(-abs(f-9.7)*1.66);
  col+=mix(vec3(.02,.06,.27),vec3(.38,.15,.03),fire)*shine*.55;
  col+=vec3(.077,.029,.008)*exp(-abs(f-9.156)*7.);
  col*=.53+.47*smoothstep(.0,4.8,-pos.z-2.8);
  gl_FragColor=vec4(col,1.);
  #include <colorspace_fragment>
}`

function typography(map,data,state){
  const title=String(data?.model||state.model||'CHAIR-2')
  map.draw((p,w,h)=>{
    p.clearRect(0,0,w,h)
    p.textAlign='center';p.textBaseline='middle'
    function line(s,y,size,weight,c,width=w*.86,glow=0){
      p.fillStyle=c;p.font=weight+' '+size+'px Arial, "PingFang SC", "Microsoft YaHei", sans-serif'
      p.shadowColor=data?.burst?'#ffbe5f':'#6592ff'
      p.shadowBlur=glow
      p.fillText(s,w/2,y,width)
    }
    const ice=p.createLinearGradient(0,h*.22,0,h*.62)
    ice.addColorStop(0,'#ffffff');ice.addColorStop(.63,'#f2f5ff')
    ice.addColorStop(1,data?.burst?'#ffcd87':'#bbd6ff')
    if(data?.score!=null){
      line(title,87,48,600,'#f5f6ff',w*.68,15)
      const n=Number(data.score)
      line(Number.isInteger(n)?String(n):n.toFixed(1),h*.473,309,700,ice,w*.77,28)
      if(data.word){
        p.shadowBlur=15;p.shadowColor='#080818';p.fillStyle='#03071868'
        const l=Math.min(w*.784,128+data.word.length*90)
        p.fillRect((w-l)/2,h*.706,l,129)
        line(data.word,h*.809,data.word.length>5?72:96,800,'#fffff6',w*.76,13)
      }
    }else{
      line(String(state.company||'').slice(0,32),h*.202,43,500,'#c3d9ff',w*.67,15)
      line(title,h*.477,203,700,ice,w*.755,20)
      line('W O R L D     P R E M I E R E',h*.852,26,600,'#ecf2ff',w*.81,8)
    }
  })
}

// Surface lighting on the audience is dominated by the screen behind them.
// Work in world space so the silhouette remains lit as the camera moves.
function audienceMaterial(uniforms, fabric=false,fixed=false){
  return new T.ShaderMaterial({
    uniforms,
    vertexShader:`
      ${reaction}
      varying vec3 N,V,world,albedo;
      void main(){
        mat3 m=mat3(instanceMatrix);
        N=normalize(m*(normal/vec3(dot(m[0],m[0]),dot(m[1],m[1]),dot(m[2],m[2]))));
        vec4 pt=modelMatrix*instanceMatrix*vec4(position,1.);
        ${fixed?'':'pt.xyz+=gesture(instanceMatrix[3].xyz);'}
        V=cameraPosition-pt.xyz;
        world=pt.xyz-modelMatrix[3].xyz;
        albedo=instanceColor;
        gl_Position=projectionMatrix*viewMatrix*pt;
      }`,
    fragmentShader:`
      uniform float now,fire;
      varying vec3 N,V,world,albedo;
      void main(){
        vec3 n=normalize(N),v=normalize(V);
        vec3 screen=normalize(vec3(-world.x,5.2-world.y,-8.-world.z));
        float edge=pow(1.-max(.0,dot(v,n)),2.3);
        float k=max(0.,dot(screen,n));
        float up=max(0.,n.y);
        float side=pow(abs(n.x),3.);
        float light=.93+.07*sin(now*1.21);
        vec3 key=mix(vec3(.247,.413,1.),vec3(1.,.45,.10),fire)*light;
        vec3 c=albedo*(vec3(.067,.076,.105)+key*(.69*k+.27*up)+vec3(.22,.15,.096)*side);
        c+=key*(edge*(.066+.14*k)*smoothstep(-.54,.37,n.y)+.009*up*up);
        c+=vec3(.67,.39,.24)*side*edge*.031;
        c*=.74+.26*up;
        c+=vec3(.026,.044,.126)*clamp(.009*(7.-world.z),0.,.18);
        ${fabric?'c*=.65;':''}
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }`
  })
}

function profile(rings,sides=13,hair=false){
  const positions=[],indices=[]
  for(let k=0;k<rings.length;k++){
    const [y,w,d,z]=rings[k]
    for(let j=0;j<sides;j++){
      const a=2*PI*j/sides,c=Math.cos(a),s=Math.sin(a)
      const grain=hair?.0028*Math.sin(3.7*j+.28*k):0
      positions.push((w+grain)*c,y+grain,z+(d+grain)*s)
      if(k){
        const prev=(k-1)*sides,cur=k*sides,l=(j+1)%sides
        indices.push(prev+j,cur+j,prev+l,prev+l,cur+j,cur+l)
      }
    }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  geo.setIndex(indices);geo.computeVertexNormals()
  return geo
}

function audience(scene,uniforms,screenMaterial,layout=null){
  const rng=seed(92194)
  const skin=audienceMaterial(uniforms),fabric=audienceMaterial(uniforms,true)
  const jacket=profile([
    [-.34,.17,.11,0],[-.19,.211,.138,.006],[-.064,.244,.138,.019],[-.018,.239,.127,.023],
    [.024,.204,.104,.019],[.063,.111,.085,.012],[.078,.083,.071,.008],[.082,.012,.01,.008]
  ])
  const head=profile([
    [-.113,.039,.062,-.021],[-.085,.068,.080,-.012],[-.034,.083,.091,.0],
    [.022,.086,.104,.006],[.060,.081,.098,.012],[.097,.057,.069,.011],[.112,.0001,.0001,.006]
  ])
  const short=profile([
    [-.065,.049,.036,.054],[-.043,.073,.060,.042],[-.011,.083,.083,.024],[.051,.091,.107,.008],
    [.086,.082,.098,.005],[.116,.055,.072,.0],[.13,.027,.042,-.013],[.135,.001,.002,-.019]
  ],15,true)
  const long=profile([
    [-.251,.102,.048,.106],[-.197,.12,.057,.089],[-.124,.104,.067,.069],[-.043,.095,.080,.046],
    [.032,.094,.100,.017],[.083,.086,.104,.012],[.119,.058,.067,.004],[.136,.002,.002,0]
  ],15,true)
  const jacketBatch=batch(scene,jacket,fabric), faces=batch(scene,head,skin)
  const hair=[batch(scene,short,skin),batch(scene,long,skin)]
  const small=batch(scene,new T.SphereGeometry(1,7,5),skin)
  const stationary=audienceMaterial(uniforms,true,true)
  const seat=batch(scene,profile([
    [-.291,.231,.04,0],[-.27,.261,.074,0],[.184,.261,.065,.005],[.26,.247,.064,.004],[.278,.219,.057,.003],[.295,.148,.045,.002],[.298,.004,.001,0]
  ],10),stationary)
  const band=batch(scene,new T.CylinderGeometry(1,.96,1,10,1,true),fabric)
  const sleeve=batch(scene,new T.CylinderGeometry(.84,1,1,10),fabric)
  const parts=batch(scene,new T.BoxGeometry(),stationary)
  const rgbs=batch(scene,new T.BoxGeometry(),flat(0xffffff))
  const caps=batch(scene,new T.BoxGeometry(),fabric)
  const phoneBody=batch(scene,new RoundedBoxGeometry(.099,.171,.013,2,.006),fabric)
  const phoneScreen=batch(scene,new T.PlaneGeometry(),screenMaterial)
  function reach(a,b,r,color){
    const u=new T.Vector3(...a),v=new T.Vector3(...b),p=u.clone().lerp(v,.5)
    const rot=new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),v.clone().sub(u).normalize()))
    sleeve.put(p.x,p.y,p.z,r,v.distanceTo(u),r,color,rot.x,rot.y,rot.z)
  }
  const pick=a=>a[Math.floor(a.length*rng())]
  for(let row=0;row<10;row++){
    const base=layout?layout.height(row):row*.181+.041
    for(const sign of [-1,1]){
      const n=layout?layout.count:Math.min(16,Math.ceil((12.588-row*1.044)*.726/.628))
      for(let j=0;j<n;j++){
        const x=sign*(layout?layout.x(j):.859+j*.625), z=layout?layout.z(row):-1.08+row*1.044-x*x*.008
        const yaw=layout?layout.yaw(x):.041*x, tilt=rng()*.10-.053
        const fabricColor=pick([0x252438,0x211f36,0x231e2b])
        if(!layout){
          seat.put(x,base+.674,z+.214,1,1,1,fabricColor,.084,yaw)
          parts.put(x-sign*.27,base+.535,z,.048,.066,.509,0x11151e,0,yaw)
          if(j===0)rgbs.put(x-sign*.276,base+.482,z+.242,.015,.028,.015,0xf7b562)
          if(rng()<.06 && row<7)continue
        }
        const shirt=pick([0x20242d,0x3d4144,0x131621,0x171e29,0x27272c,0x16222b,0x594e41])
        const tone=pick([0xa57757,0x6d432d,0xc79579,0x946047,0xb78367,0x865a44])
        const hairColor=pick([0x100e0e,0x201611,0x171415,0x302620,0x1e1d1e,0x38291d,0x4e473d])
        const height=.9+rng()*.21, ox=x+rng()*.117-.058
        const y=base+1.024+(height-1)*.69
        const hx=ox+tilt*.67, hy=y+.193+(height-1)*.12, hz=z-.017-rng()*.082
        const rot=yaw+(rng()-.5)*.54, lean=(rng()-.38)*.225
        jacketBatch.put(ox,y,z,.86+rng()*.22,height,1,shirt,0,yaw,-tilt)
        small.put(ox,y+.098,z-.03,.059,.11,.061,tone)
        const collar=rng()
        band.put(ox,y+.081,z-.022,.079,.060,.081,collar<.27?0x9a9389:shirt,-.072,yaw,-tilt)
        faces.put(hx,hy,hz,height,height,height,tone,lean,rot,-tilt)
        for(const s of [-1,1])small.put(hx+s*.083*height,hy-.007,hz-s*.081*rot,.012,.026,.016,tone,0,rot)
        const style=rng()
        if(style>.047)hair[style<.24?1:0].put(hx,hy,hz,height*(1+rng()*.084),height*(.928+rng()*.23),height,hairColor,lean,rot,-tilt)
        if(style>.945){
          small.put(hx,hy+.063,hz+.006,.11,.091,.111,shirt)
          caps.put(hx+rot*.08,hy+.042,hz-.095,.18,.009,.081,shirt,lean,rot)
        }else if(style>.88){
          small.put(hx+.025*rot,hy+.098,hz+.085,.061,.056,.066,hairColor)
        }else if(style>.80){
          for(let i=0;i<9;i++){
            const a=i*.69
            small.put(hx+.060*Math.cos(a),hy+.078+.032*rng(),hz+.067*Math.sin(a),.047,.044,.047,hairColor)
          }
        }
        const phone=(row===9&&j===2&&sign>0)||(row===8&&j===1&&sign<0)||(row===7&&j===2&&sign>0)||(row===5&&j===0&&sign>0)||
          (row===4&&j===3&&sign<0)||(row===2&&j===6&&sign>0)||(row===3&&j===9&&sign<0)
        if(phone){
          const px=hx-sign*.217, py=hy+.162+rng()*.096, pz=hz-.072
          reach([ox-sign*.201,y-.057,z],[ox-sign*.254,y+.078,z-.226],.061,shirt)
          reach([ox-sign*.254,y+.078,z-.226],[px-sign*.047,py-.071,pz-.032],.043,shirt)
          small.put(px-sign*.038,py-.043,pz-.016,.038,.071,.027,tone,-.21)
          phoneBody.put(px,py,pz,1,1,1,0x101217,.107,0,0)
          phoneScreen.put(px,py,pz+.009,.087,.150,1,null,.107)

          for(let k=0;k<4;k++)small.put(px-sign*.045,py-.043+k*.014,pz+.009,.009,.006,.008,tone)
        }
      }
    }
  }
  for(const set of [jacketBatch,faces,...hair,small,seat,band,sleeve,parts,caps,rgbs,phoneBody,phoneScreen])set.end()
}

// Shared optical effects and crowd generator for the walkable 8F stage.
export { audience, profile, vertex, screenGLSL, floorGLSL }

function luminaire(rgba,beam){
  return new T.ShaderMaterial({
    transparent:true,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide,
    uniforms:{tone:{value:new T.Color(rgba)},power:{value:beam}},
    vertexShader:`
      varying vec2 st;
      void main(){
        st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec2 st;
      uniform vec3 tone;
      uniform float power;
      void main(){
        float s=st.y;
        float width=.056+.939*s;
        float d=abs(st.x-.5)*2./width;
        float fringe=1.-smoothstep(.09,1.,d);
        float k=pow(1.-s,1.11);
        float f=power*(fringe*fringe+.87*exp(-10.*d*d))*k;
        gl_FragColor=vec4(tone,f);
        #include <colorspace_fragment>
      }`
  })
}

function architecture(scene,uniforms,glow){
  const dark=new T.MeshPhongMaterial({color:0xffffff,specular:0x3b4058,shininess:43})
  const carpet=batch(scene,new T.BoxGeometry(),flat(0x1b1921))
  const matte=batch(scene,new T.BoxGeometry(),dark)
  const lamp=batch(scene,new T.BoxGeometry(),flat(0xffffff))
  const truss=batch(scene,new T.CylinderGeometry(1,1,1,10),dark)
  const moving=batch(scene,new T.CylinderGeometry(1,.9,1,18),dark)
  const lenses=batch(scene,new T.CylinderGeometry(1,1,1,20),flat(0xffffff))
  const soft=batch(scene,new T.PlaneGeometry(),flat(0xffffff,{map:glow,transparent:true,depthWrite:false,blending:T.AdditiveBlending,opacity:.24}))
  const strips=batch(scene,new T.PlaneGeometry(),flat(0xffffff,{map:glow,transparent:true,depthWrite:false,blending:T.AdditiveBlending,opacity:.57}))
  const flash=batch(scene,new T.PlaneGeometry(),flat(0xffffff,{map:glow,transparent:true,depthWrite:false,blending:T.AdditiveBlending,opacity:.72}))
  const rng=seed(73467)
  const beams=[]
  function pipe(a,b,r,c=0x343744,collection=truss){
    const u=new T.Vector3(...a),v=new T.Vector3(...b),center=u.clone().lerp(v,.5)
    const q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),v.clone().sub(u).normalize())
    const angles=new T.Euler().setFromQuaternion(q)
    collection.put(center.x,center.y,center.z,r,v.distanceTo(u),r,c,angles.x,angles.y,angles.z)
  }
  function shaft(x,y,z,X,Y,Z,size,c,power){
    const geo=new T.PlaneGeometry(size*2,1,1,1)
    const source=new T.Vector3(x,y,z),end=new T.Vector3(X,Y,Z)
    const dir=end.clone().sub(source)
    const mid=source.clone().lerp(end,.5)
    const left=new T.Vector3(0,0,1).cross(dir).normalize()
    const matrix=new T.Matrix4().makeBasis(left,dir.clone().normalize(),new T.Vector3().crossVectors(left,dir.clone().normalize()))
    const volume=new T.Mesh(geo,luminaire(c,power))
    volume.quaternion.setFromRotationMatrix(matrix);volume.scale.y=dir.length()
    volume.position.copy(mid)
    volume.material.forceSinglePass=true;volume.raycast=()=>{}
    scene.add(volume);beams.push({volume,power})
    return volume
  }
  function spot(x,y,z,aimX,aimY,aimZ,c,size=1){
    const base=new T.Vector3(x,y,z),dir=new T.Vector3(aimX-x,aimY-y,aimZ-z).normalize()
    const from=d=>base.clone().addScaledVector(dir,d).toArray()
    pipe(from(-.026),from(.329),.157,0x1c1f28,moving)
    pipe(from(.312),from(.355),.168,0x323543,moving)
    pipe(from(.354),from(.361),.134,c,lenses)
    const [u,v,w]=from(.37)
    shaft(u,v,w,aimX,aimY,aimZ,1.98*size,c,.212*size)
    soft.put(u,v,w+.12,2.35,2.35,1,c)
    flash.put(u,v,w+.15,.61,.58,1,c)
    strips.put(u,v,w+.166,2.38,.016,1,c)
    lamp.put(u,v,w+.166,.099,.056,.047,0xf8fcff)
    matte.put(x,y+.163,z,.25,.315,.24,0x171827)
  }
  // One continuous rake, with small recessed amber risers in the center aisle.
  for(let r=0;r<11;r++){
    const z=-1.124+r*1.044,h=r*.181+.04
    carpet.put(0,h/2-.1,z,23.1,h,1.046)
    for(let k=0;k<2;k++){
      const h2=h+k*.09,z2=z-.26+k*.522
      carpet.put(0,h2-.054,z2,1.121,.102,.518)
      lamp.put(0,h2-.008,z2-.244,1.13,.019,.015,0x47404b)
      for(const s of [-1,1]){
        lamp.put(s*.455,h2+.002,z2-.242,.164,.006,.019,0xffbb76)
        soft.put(s*.456,h2+.01,z2-.242,.45,.48,1,0xf8a247,-half)
      }
    }
  }
  matte.put(0,-.03,-4.94,24,.05,8,0x141925)
  matte.put(0,.49,-5.545,21.68,.993,5.491,0x14161d)
  matte.put(0,.863,-2.805,21.671,.073,.087,0x242936)
  lamp.put(0,.935,-2.775,21.565,.019,.031,0xb1d7ff)
  soft.put(0,.913,-2.725,30,.278,1,0x6a8fff)
  for(let i=0;i<4;i++){
    const h=.185*(i+1),z=-1.824-i*.269
    matte.put(0,h/2,z,2.70,h,.272,0x161520)
    lamp.put(0,h-.027,z+.135,2.628,.009,.005,0xd39c60)
    for(const s of [-1,1])matte.put(s*1.326,h,z,.032,.029,.273,0x342f2d)
  }
  const floor=panel(scene,new T.ShaderMaterial({uniforms,vertexShader:vertex,fragmentShader:floorGLSL}),21.706,5.51,0,.993,-5.554)
  floor.rotation.x=-half;floor.userData.action='release'
  matte.put(0,4.856,-8.472,24.3,9.8,.68,0x070912)
  matte.put(0,BASE+H*.5,WALL-.075,W+.217,H+.209,.146,0x272b37)
  for(const y of [BASE-.022,BASE+H+.022])matte.put(0,y,WALL+.003,W+.082,.047,.030,0x090c12)
  // Side acoustic fins and the amber perimeter lighting.
  for(const s of [-1,1]){
    for(let i=0;i<21;i++){
      const x=s*(7.99+.168*i)
      matte.put(x,4.86,-7.885,.097,7.71,.282,0x26232a,0,s*.24)
    }
    for(let j=0;j<4;j++){
      const x=s*(8.40+.527*j)
      const c=j===1?0xf2bd77:0x8ea9ff
      lamp.put(x,4.311,-7.714,.022,6.13,.017,c)
      soft.put(x,4.35,-7.687,.61,8.9,1,c)
    }
    for(let i=0;i<19;i++){
      const z=-7.40+i*1.02
      matte.put(s*11.31,4.41,z,.25,9.48,.998,0x352d29)
      for(let k=0;k<6;k++){
        matte.put(s*11.099,4.55,z-.416+k*.157,.093,9.06,.071,0x51423b)
      }
      if(!(i%2))lamp.put(s*11.014,4.36,z+.43,.059,7.81,.034,0xc39158)
      matte.put(s*11.05,3.35,z,.678,.247,1.06,0x171824)
      lamp.put(s*10.70,3.38,z,.018,.022,1.03,0xffd098)
    }
    for(let i=0;i<5;i++){
      const x=s*(8.50+.438*i)
      matte.put(x,1.177,-4.79,.31,.381,.464,0x121624)
      pipe([x,1.245,-4.732],[x,1.438,-4.668],.125,0x21283c,moving)
      lamp.put(x,1.436,-4.651,.174,.048,.049,0x91b5ff)
      flash.put(x,1.461,-4.59,.865,.745,1,0x628dff)
      if(i%2===0)shaft(x,1.448,-4.63,s*(7.81+i*.951),6.9,-5.095,1.24,0x5e7fff,.14)
    }
    // Suspended line-array speakers, articulated at the bottom of the stack.
    for(let k=0;k<8;k++){
      const y=7.935-.294*k,x=s*10.08,z=-5.974-Math.pow(k/7,3)*.173
      matte.put(x,y,z,.855,.264,.51,0x16171e,-.042*k,-s*.298)
      matte.put(x,y,z+.183,.769,.235,.175,0x06060b,-.042*k,-s*.298)
    }
  }
  matte.put(0,10.09,.46,24,.24,21.80,0x0f1017)
  for(let i=0;i<18;i++){
    const z=-7.713+i*1.107
    matte.put(0,9.829,z,22.77,.14,.047,0x30313f)
  }
  for(const [y,z] of [[8.96,-7.11],[8.45,-4.985]]){
    for(const h of [0,.286])for(const d of [-.156,.156]){
      pipe([-11.4,y+h,z+d],[11.4,y+h,z+d],.034)
    }
    for(let i=0;i<74;i++){
      const x=-11.4+i*.308
      pipe([x,y+(i%2)*.28,z+.14],[x+.308,y+((i+1)%2)*.28,z+.14],.015)
      if(i%4===0)pipe([x,y,z-.144],[x,y,z+.14],.025)
      if(i%12===0)pipe([x,y,z],[x,10,z],.029)
    }
  }
  for(const s of [-1,1]){
    for(let i=0;i<4;i++){
      const x=s*(3.30+i*1.90)
      spot(x,8.025,-4.874,s*(8.29+i*.58),.94,-5.891,[0xa2c4ff,0x878aff,0xcddcff,0xfce0b0][i],i===0?.84:1)
    }
    for(let i=0;i<14;i++){
      const x=s*(.30+i*.726)
      matte.put(x,8.637,-7.003,.406,.204,.239,0x1f2128)
      lamp.put(x,8.598,-6.871,.203,.058,.034,i%3?0xffc98f:0x95aeff)
      soft.put(x,8.56,-6.813,.92,.58,1,i%3?0xffbe89:0x869fff)
    }
  }
  for(const b of [carpet,matte,lamp,truss,moving,lenses,soft,strips,flash])b.end()
  return t=>{
    for(let i=0;i<beams.length;i++){
      const {volume,power}=beams[i]
      volume.material.uniforms.power.value=power*(.94+.09*Math.sin(t*.851+i*3.13)+uniforms.fire.value*.42)
    }
  }
}

export function auditorium({state}){
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(39,16/9,.05,65)
  scene.background=new T.Color(0x060712)
  scene.fog=new T.FogExp2(0x121731,.015)
  const textMap=tex(1536,608);textMap.generateMipmaps=false;textMap.minFilter=T.LinearFilter
  const uniforms={now:{value:0},awe:{value:0},collapse:{value:0},fire:{value:0},fit:{value:1},title:{value:textMap}}
  const screenMaterial=new T.ShaderMaterial({uniforms,vertexShader:vertex,fragmentShader:screenGLSL})
  const wall=panel(scene,screenMaterial,W,H,0,BASE+H/2,WALL+.006,'release')
  wall.name='Main LED wall'
  const glow=halo()
  const sweep=architecture(scene,uniforms,glow)
  audience(scene,uniforms,screenMaterial)
  const haze=[]
  for(const sign of [-1,1]){
    haze.push(shine(scene,glow,0x325dea,.16,8.8,5.5,sign*7.06,2.0,-7.373))
    haze.push(shine(scene,glow,0x5c68c3,.08,10,5.1,sign*5.42,6.12,-7.759))
  }
  for(const o of haze)o.raycast=()=>{}
  scene.add(new T.HemisphereLight(0x9cb8ff,0x44302c,1.03))
  const top=new T.DirectionalLight(0xfce0bf,1.2);top.position.set(-5,7,4);scene.add(top)
  const spill=new T.PointLight(0x5d7eff,127,21,2);spill.position.set(0,4.6,-6.626);scene.add(spill)
  let stamp='',fire=false,awe=false,collapse=false
  function setShow(data=null){
    const next=JSON.stringify([data?.model||state.model,data?.score,data?.word,!!data?.burst,state.company])
    if(next===stamp)return
    stamp=next;fire=!!data?.burst
    awe=data?.word==='震惊'
    collapse=fire||data?.word==='瘫坐'
    if(!data){uniforms.fire.value=uniforms.awe.value=uniforms.collapse.value=0}
    typography(textMap,data,state)
  }
  function resize(aspect){
    camera.aspect=aspect
    const fit=T.MathUtils.smoothstep(aspect,.64,1.71)
    camera.fov=48-9*fit
    camera.position.set(0,4.36,11.70)
    camera.lookAt(0,3.34,-8)
    camera.updateProjectionMatrix()
    uniforms.fit.value=T.MathUtils.clamp(aspect*1.44,.398,1)
  }
  function update(t,dt=.016){
    uniforms.now.value=t
    uniforms.awe.value=T.MathUtils.damp(uniforms.awe.value,awe?1:0,15,dt)
    uniforms.collapse.value=T.MathUtils.damp(uniforms.collapse.value,collapse?1:0,4.2,dt)
    uniforms.fire.value=T.MathUtils.damp(uniforms.fire.value,fire?1:0,fire?15:7,dt)
    sweep(t)
    spill.color.setRGB(.109+.88*uniforms.fire.value,.20,.97-.83*uniforms.fire.value)
    for(const o of haze)o.material.color.copy(spill.color)
  }
  resize(16/9);setShow()
  return {scene,camera,resize,update,setShow,dispose(){
    textMap.dispose();drop(scene)
  }}
}
