import * as T from 'three'
import {batch,mesh,flat,seed,group,box,cyl,half} from './geo.js'

// All geometry, including the coast, is in office space. The chosen colours
// below are display RGB. Convert once before writing to the linear city pass.
const vertex=`
varying vec3 world, face, axis, dimen, local;
void main() {
 vec4 p=vec4(position,1.);
 dimen=vec3(1.);
 face=normal;
 axis=normal;
 #ifdef USE_INSTANCING
  p=instanceMatrix*p;
  dimen=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
  axis=normalize(mat3(instanceMatrix)*normal);
 #endif
 local=position*dimen;
 world=(modelMatrix*p).xyz;
 gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
}`
const common=`
varying vec3 world, face, axis, dimen, local;
uniform float tick;
float hash(vec2 p){
 vec3 p3=fract(vec3(p.xyx)*.1031);
 p3+=dot(p3,p3.yzx+33.33);
 return fract((p3.x+p3.y)*p3.z);
}
float noise(vec2 p){
 vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
}
float fbm(vec2 p){
 return noise(p)*.54+noise(p*2.11)*.247+noise(p*4.53)*.136+noise(p*9.2)*.077;
}
float gauss(float x){return exp(-x*x);}
vec3 encode(vec3 c) {
 return pow(max(c+.055,vec3(0.))/1.055,vec3(2.4));
}
`

// Small three-dimensional beacons and vehicle lamps with a soft diffraction
// shoulder. All emitters share a single draw call, including moving traffic.
function lightField(root,tick){
 const pos=[],rgb=[],lens=[]
 function lamp(x,y,z,color,diameter=.16,power=1,speed=0){
   const c=new T.Color(color)
   pos.push(x,y,z);rgb.push(c.r,c.g,c.b);lens.push(diameter,power,speed)
 }
 function finish(){
   const size={value:756}
   const g=new T.BufferGeometry()
   for(const [key,data] of [['position',pos],['tint',rgb],['lens',lens]])g.setAttribute(key,new T.Float32BufferAttribute(data,3))
   const mat=new T.ShaderMaterial({
    transparent:true,blending:T.AdditiveBlending,depthWrite:false,
    uniforms:{tick,screenH:size},
    vertexShader:`
    attribute vec3 tint,lens;
    uniform float tick,screenH;
    varying vec3 colour;
    varying float strength;
    void main(){
      vec3 p=position;
      if(abs(lens.z)>.001) p.x=mod(p.x+tick*lens.z+26.,65.)-26.;
      vec4 v=modelViewMatrix*vec4(p,1.);
      float px=lens.x*screenH*projectionMatrix[1][1]*.5/max(-v.z,.01);
      strength=lens.y*min(1.,px*.29);
      gl_PointSize=clamp(px,2.,48.);
      colour=tint;
      v.z+=min(.045,-v.z*.001);
      gl_Position=projectionMatrix*v;
    }`,
    fragmentShader:`
    varying vec3 colour;
    varying float strength;
    void main(){
      vec2 d=gl_PointCoord*2.-1.;
      float rr=dot(d,d);
      float core=exp(-rr*28.)*1.42;
      float aura=exp(-rr*4.4)*.235;
      gl_FragColor=vec4(colour,clamp((core+aura)*strength,0.,1.));
      #include <colorspace_fragment>
    }`
   })
   const lights=new T.Points(g,mat),vp=new T.Vector4()
   lights.onBeforeRender=renderer=>{renderer.getCurrentViewport(vp);size.value=vp.w}
   root.add(lights)
 }
 return {lamp,finish}
}

export function bay(scene){
 const time={value:0},rng=seed(5644)
 const city=lightField(scene,time)
 const lamp=city.lamp
 const amber=0xffad56,ivory=0xffe4b6,ice=0x9edaff,red=0xff3a18
 function shader(code,opts={}){
  return new T.ShaderMaterial({uniforms:{tick:time},vertexShader:vertex,fragmentShader:common+`
  void main(){
   ${code}
   gl_FragColor=vec4(encode(c),1.);
   #include <colorspace_fragment>
  }`,...opts})
 }
 const sky=shader(`
 vec3 ray=normalize(world-cameraPosition);
 float alt=max(0.,ray.y);
 float west=gauss((ray.x-.36)*2.24);
 vec3 zenith=vec3(.022,.093,.197);
 vec3 c=mix(zenith,vec3(.129,.289,.542),exp(-alt*6.4));
 c=mix(c,vec3(.473,.391,.618),exp(-alt*20.));
 c+=vec3(.142,.033,.047)*gauss((alt-.042)*20.);
 c=mix(c,mix(vec3(.774,.441,.553),vec3(1.21,.67,.398),west),exp(-alt*31.));
 c+=vec3(.12,.036,.018)*gauss((alt-.015)*67.)*west;
 // High, wind-sheared cirrus catches the last light.
 vec2 uv=vec2(ray.x*5.4+tick*.0008,ray.y*59.+ray.x*.72);
 uv.y+=noise(uv*.37)*1.2;
 float cloud=fbm(uv+fbm(uv*.73)*.35);
 float edge=fbm(uv+vec2(.018,-.17));
 c*=1.-.243*smoothstep(.5,.84,cloud)*smoothstep(.009,.076,alt);
 c+=max(edge-cloud,0.)*vec3(.65,.345,.27)*gauss((alt-.047)*13.);
 c+=.008*(hash(gl_FragCoord.xy)-.5);
 `,{side:T.BackSide,depthWrite:false})
 mesh(scene,new T.SphereGeometry(164,44,22),sky,0,0,0).renderOrder=-5

 const ocean=shader(`
 vec3 d=world-cameraPosition;
 float slope=-d.x/d.z;
 float depth=clamp((-d.z-7.)/72.,0.,1.);
 vec2 uv=world.xz;
 float swell=noise(uv*vec2(.63,3.97)+vec2(tick*.13,tick*.28));
 float chop=noise(uv*vec2(2.7,19.)-vec2(tick*.21,tick*.56));
 float wave=(swell*.58+chop*.42)-.5;
 vec3 c=mix(vec3(.016,.073,.145),vec3(.188,.256,.378),depth*.82+.04);
 c+=vec3(.11,.046,.03)*gauss((slope-.43)*5.2)*depth;
 c+=vec3(.038,.084,.163)*wave;
 float x=slope+wave*.081;
 float pillars=gauss((x-.314)*74.)+gauss((x-.56)*80.);
 float row=pow(noise(vec2(x*218.,1.18)),6.);
 float reflection=smoothstep(.23,.69,chop*.66+swell*.34);
 c+=vec3(1.18,.57,.174)*reflection*(row*1.03+.71*pillars)*(.34+depth);
 c+=vec3(.52,.71,.92)*reflection*pow(noise(vec2(x*134.,7.7)),10.);
 c+=vec3(.047,.115,.179)*noise(uv*vec2(.5,15.))*depth;
 `)
 mesh(scene,new T.PlaneGeometry(260,180),ocean,0,-4,-58).rotation.x=-half

 // Softly layered, inhabited East Bay hills and the lights at the piers.
 const hills=shader(`
  float layer=clamp((-world.z-77.)/36.,0.,1.);
  vec3 c=mix(vec3(.071,.111,.198),vec3(.331,.248,.388),layer);
  float t=fbm(world.xy*vec2(.36,.72));
  c+=vec3(.035,.043,.082)*(t-.35);
  c+=vec3(.245,.146,.069)*gauss((world.y+3.8)*.534)*(.35+t);
  c+=vec3(.095,.043,.039)*gauss((world.x-32.)*.048);
  c+=vec3(.098,.049,.039)*gauss((world.y+1.)*.49)*(.5+t*.5);
 `)
 for(let i=0;i<3;i++){
   const g=new T.PlaneGeometry(244,1,380,1),p=g.attributes.position,z=-112+i*16
   for(let j=0;j<381;j++){
    const x=p.getX(j),y=1.3-i*1.27+Math.sin(x*.18+i*18)*.95+Math.cos(x*.43+i*.26)*.36+Math.sin(x*.91)*.139+rng()*.156
    p.setY(j,y);p.setY(j+381,-4.5)
    const density=.5+.48*Math.sin(x*.74)+.31*Math.cos(x*.21)
    for(let k=0;k<7*density;k++)lamp(x+rng()*.66,-3.81+rng()**2*(y+3.74),z+.15,rng()>.24?amber:ice,.22+rng()*.49,.105+rng()*.44)
   }
   mesh(scene,g,hills,0,0,z)
 }
 for(let j=0;j<800;j++){
   const x=(rng()-.5)*137
   lamp(x,-3.94+rng()*.18,-75+rng()*2,rng()>.19?amber:ice,.39+rng()*.76,.36+rng()*.88)
 }
 // Vary bay spacing and floor height per building. Bright rooms sit inside
 // contiguous suites, interspersed with dark lift shafts and reflected sky.
 const glazing=shader(`
 float depth=length(world-cameraPosition);
 float id=hash(floor((dimen.xz+dimen.y)*117.));
 float glass=step(.42,id);
 float u=abs(face.z)>.7?local.x:local.z;
 float width=abs(face.z)>.7?dimen.x:dimen.z;
 vec2 grid=vec2(u*(14.+6.35*id),(world.y+4.)*(8.55+id*1.55));
 vec2 cell=floor(grid),f=fract(grid),aa=min(vec2(.25),fwidth(grid)*.42);
 float suite=hash(floor(cell*vec2(.147,1.))+id*19.);
 float b=hash(cell+id*7.);
 float floorID=hash(vec2(cell.y,id));
 float panel=hash(vec2(cell.x,id));
 vec2 border=mix(vec2(.074,.146),vec2(.128,.214),1.-glass);
 vec2 coverage=1.-smoothstep(.5-border-aa,.5-border+aa,abs(f-.5));
 float openGlass=coverage.x*coverage.y;
 vec3 view=normalize(cameraPosition-world);
 float side=clamp(axis.x*.56+axis.z*.28+.26,0.,1.);
 float edge=smoothstep(.018,.09,width*.5-abs(u));
 float floorShade=clamp((world.y+4.)/5.,0.,1.);
 vec3 frame=mix(vec3(.041,.063,.11),vec3(.113,.167,.232),id);
 vec3 c=frame*(.49+.51*side);
 if(abs(face.y)<.7){
   float reflectivity=gauss((reflect(-view,axis).y+.11)*6.6);
   vec3 tint=mix(vec3(.02,.055,.119),vec3(.044,.116,.196),id);
   tint+=vec3(.14,.069,.051)*reflectivity*max(0.,axis.x);
   c=mix(c,tint*(.39+.35*floorID+.42*panel+.23*suite),openGlass);
   float tenancy=suite*.455+floorID*.325+b*.22;
   float lit=smoothstep(.51+.1*id,.62+.08*id,tenancy);
   float lampHue=hash(floor(cell*vec2(.184,.31))+15.*id);
   vec3 cool=mix(vec3(.167,.405,.721),vec3(.776,.924,1.),b);
   vec3 warm=mix(vec3(1.,.431,.097),vec3(1.,.896,.668),panel);
   vec3 light=mix(cool,warm,step(.33,lampHue));
   float blind=mix(.66,1.,smoothstep(.21,.72,f.y));
   blind*=.52+.48*smoothstep(.02,.1,panel);
   c+=openGlass*light*lit*(.22+.89*b)*blind*edge;
   c+=light*(.036+lit*.048)*lit;
   c+=vec3(.073,.12,.17)*smoothstep(.975,1.,f.y)*glass;
   c+=vec3(.11,.165,.24)*(1.-edge)*(1.-edge)*(.38+glass*.5);
   c*=.7+.3*floorShade;
 }else{c+=vec3(.043,.061,.086);}
 float distanceHaze=min(.56,max(depth-14.,0.)*.009);
 c=mix(c,vec3(.185,.228,.338),distanceHaze);
 c+=vec3(.086,.041,.02)*gauss((world.y+3.7)*.8);
 c+=vec3(.029,.046,.092)*gauss((world.y-1.6)*.55)*side;
 `)
 const blocks=batch(scene,new T.BoxGeometry(),glazing)
 const roof=batch(scene,new T.BoxGeometry(),flat(0xffffff))
 function tower(x,z,w,h,d,angle=0,cap=false){
  const top=h-4,paint=rng()>.42?0x202b41:0x182539
  const slab=(y,a,b,c,col)=>roof.put(x,y,z,a,b,c,col,0,angle)
  blocks.put(x,h*.5-4,z,w,h,d,null,0,angle)
  slab(top,w+.015,.039,d+.016,paint)
  if(h<2.3)return
  if(cap){
   slab(top+.034,w,.019,d,rng()>.43?0xffce83:0x94d8ff)
   slab(top+.07,w,.052,d,paint)
   const ht=.14+rng()*.36
   blocks.put(x,top+.095+ht/2,z,w*.76,ht,d*.71,null,0,angle)
   slab(top+.096+ht,w*.79,.044,d*.74,paint)
  }else{
   slab(top+.056,w*.74,.09,d*.64,paint)
  }
  const post=.14+rng()*.66
  slab(top+.134+post*.5,.019,post,.02,0x23253a)
  if(rng()>.59||cap){
    const yy=top+.14+post
    slab(yy,.038,.051,.038,red)
    lamp(x,yy,z,red,.26,.93)
  }
  for(let j=0;j<3;j++){
    const dx=(rng()-.5)*w*.55,dz=(rng()-.5)*d*.43
    roof.put(x+dx,top+(cap ? .384 : .148),z+dz,w*.19,.143*rng()+.089,d*.24,paint,0,angle)
  }
  if(cap)for(let j=0;j<4;j++){
   const dx=(j<2?-1:1)*w*.49,dz=(j%2?-1:1)*d*.49
   lamp(x+dx*Math.cos(angle)+dz*Math.sin(angle),top+.057,z+dz*Math.cos(angle)-dx*Math.sin(angle),ivory,.2,.51)
  }
 }
 for(let i=0;i<215;i++)tower((rng()-.5)*133,-76-rng()*4,.39+rng(),.15+rng()**2*1.67,.8)
 for(let i=0;i<170;i++){
   const z=-23-rng()*27,x=(-.92+rng()*.97)*(-z+6.)
   tower(x,z,.51+rng()*1.19,1.18+rng()**1.5*6.96,.77+rng()*.82,(rng()-.5)*.89,i%7===0)
 }
 for(let i=0;i<97;i++){
   const z=-9-rng()*11,x=-16+rng()*31
   tower(x,z,.74+rng()*1.17,.35+rng()*1.77,.65+rng()*.78,.24)
 }
 // Camera-facing skyline with several setbacks and space around the spire.
 const near=[
   [-11.91,-12.21,1.48,7.5,1.77,.57,true],[-10.98,-12.9,1.35,7.73,1.36,.46,true],
   [-8.16,-11.19,1.11,5.62,1.44,-.23,true],[-6.19,-10.92,1.32,6.27,1.5,.17],
   [-9.01,-21,1.86,7.37,1.34,.29,true],[-7.37,-23,1.73,6.89,1.49,-.38],
   [-6.16,-20,1.14,7.7,1.44,.24,true],[-2.10,-20.58,1.17,7.15,1.57,.19],
   [1.52,-21.2,1.1,6.78,1.17,-.32,true],[.27,-23.45,.99,7.67,1.16,-.32,true],
   [-.91,-22.22,.9,6.98,1.21,-.32],[-11.12,-17.79,1.59,6.05,1.7,.57,true],[11.54,-11.74,1.53,5.6,1.53,-.19,true],
   [13.44,-14.16,1.69,6.67,1.39,.47,true],[9.32,-10.42,1.17,3.27,1.51,.31]
 ]
 near.forEach(t=>tower(...t))
 blocks.end();roof.end()
 const pyramid=group(scene,-3.86,-4,-23.5)
 const spire=cyl(pyramid,glazing,.089,9.54,0,4.77,0,1.55,4);spire.rotation.y=.785
 for(const side of [-1,1])box(pyramid,glazing,.31,6.66,.48,side*.51,3.33,0)
 cyl(pyramid,flat(0xe6cba4),.023,.46,0,9.75,0,.092,4).rotation.y=.785
 cyl(pyramid,flat(0x253b5a),.016,.32,0,10.065,0)
 lamp(-3.86,6.24,-23.5,red,.29,1.12)
 lamp(-3.86,5.84,-23.4,ivory,.56,.46)
 city.finish()

 // West span of the Bay Bridge. The light string actually follows each cable,
 // with two lanes advancing in opposite directions along the upper deck.
 const bridge=group(scene,11.15,-.62,-29.02)
 bridge.rotation.y=.162
 const iron=batch(bridge,new T.BoxGeometry(),flat(0xffffff))
 const road=lightField(bridge,time)
 const steel=0x152341,edge=0x425372,span=9.49,top=3.79,width=.59
 for(let k=-2;k<=2;k++){
  const x=k*span
  for(const b of [-1,1]){
   const z=b*width
   iron.put(x,-2.07,z,.405,2.63,.42,steel)
   iron.put(x,1.18,z,.15,5.55,.158,steel)
   iron.put(x+.045,1.24,z+.054,.045,5.36,.081,edge)
   iron.put(x,top+.125,z,.166,.086,.156,red)
   road.lamp(x,top+.14,z+.02,red,.595,.95)
   road.lamp(x,top+.14,z+.02,ivory,.177,1.2)
   for(let j=0;j<6;j++){
    const y=(j+.26)*.603
    iron.put(x,y,z+.09,.078,.033,.018,0xffc97a)
    road.lamp(x,y,z+.132,amber,.228,.87)
   }
  }
  for(let j=0;j<5;j++){
   const y=.055+j*.71
   iron.put(x,y,0,.166,.11,1.32,steel)
   for(const b of [-1,1])iron.put(x,y+.352,0,.072,1.312,.035,edge,b*1.014)
  }
  iron.put(x,-1.03,0,.57,.32,1.65,edge)
  iron.put(x,-3.274,0,.76,.413,1.82,steel)
 }
 for(const b of [-1,1]){
  const z=b*width
  for(let k=-3;k<=2;k++){
   const pitch=span/44
   for(let i=0;i<44;i++){
    const a=i/44,x=k*span+pitch*i,y=top-3.12*4*a*(1-a)
    const dy=3.12*4*(2*a+1/44-1)/44
    iron.put(x,y/2,z,.012,y,.014,edge)
    iron.put(x+pitch*.5,y+dy*.5,z,Math.hypot(pitch,dy)+.009,.042,.036,steel,0,0,Math.atan2(dy,pitch))
    iron.put(x,-.131,z,.018,.335,.028,steel,0,0,Math.PI*.242*(i%2?1:-1))
    if(i%2===0){
      iron.put(x,y+.037,z,.041,.045,.041,0xffde91)
      road.lamp(x,y+.052,z,ivory,i%4 ? .226 : .333,1.12)
    }
    if(i%3===0){
      iron.put(x,.133,z,.024,.205,.024,steel)
      road.lamp(x,.239,z,i%4?amber:ivory,.385,.94)
    }
   }
  }
 }
 iron.put(0,0,0,61,.085,1.21,steel)
 iron.put(0,-.26,0,61,.056,1.21,steel)
 iron.put(0,-.069,.602,61,.013,.026,0x835334)
 iron.end()
 for(let i=0;i<244;i++)road.lamp(-26+rng()*65,.083,(i%2 ? .45 : .03)+rng()*.084,i%2?red:ivory,.139+rng()*.088,.54+rng()*.58,i%2 ? .365 : -.41)
 road.finish()
 return t=>{time.value=t}
}

