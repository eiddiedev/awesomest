import * as T from 'three'
import {Reflector} from 'three/addons/objects/Reflector.js'
export function floorGloss(scene,material){
 const reflection=new Reflector(new T.PlaneGeometry(13.56,13.55),{
   textureWidth:496,textureHeight:288,multisample:0,
   shader:{
    uniforms:{...Reflector.ReflectorShader.uniforms,grain:{value:null}},
    vertexShader:`uniform mat4 textureMatrix; varying vec4 projected; varying vec2 coord;
     void main(){
       projected=textureMatrix*vec4(position,1.);coord=uv;
       gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
     }`,
    fragmentShader:`varying vec4 projected;varying vec2 coord;
     uniform sampler2D tDiffuse, grain;
     void main(){
       vec2 uv=projected.xy/projected.w;
       vec3 surface=texture2D(grain,coord*4.25).rgb;
       float f=surface.g;
       uv+=(surface.rg-.5)*vec2(.019,.092);
       vec3 c=vec3(0.);
       for(int i=-4;i<=4;i++){
          c+=texture2D(tDiffuse,uv+vec2(sin(float(i)*2.2)*.004,.01*float(i))).rgb;
       }
       gl_FragColor=vec4(c/9.,.112*(.87+1.08*abs(f-.5)));
       #include <colorspace_fragment>
     }`
   }
 })
 reflection.material.uniforms.grain.value=material.normalMap
 reflection.material.transparent=true;reflection.material.depthWrite=false
 reflection.renderOrder=-2;reflection.rotation.x=-Math.PI/2
 reflection.position.set(0,.001,-6.8)
 reflection.raycast=()=>{}
 scene.add(reflection)
 const render=reflection.onBeforeRender, prev=new T.Matrix4()
 reflection.onBeforeRender=function(r,s,c){
   if(prev.equals(c.matrixWorld))return
   prev.copy(c.matrixWorld);render.call(this,r,s,c)
 }
}
const vertex=`varying vec2 tc;void main(){tc=uv;gl_Position=vec4(position.xy,0.,1.);}`
const film=`
varying vec2 tc;
uniform sampler2D image, depths, lightMap;
uniform vec2 pixel,clip;
uniform float daylight, grade;
uniform mat4 projInv,eye;
float linearZ(vec2 uv){
 float z=texture2D(depths,uv).x;
 return clip.x*clip.y/(clip.y-(clip.y-clip.x)*z);
}
float random(vec2 v){return fract(52.982*fract(dot(v,vec2(.06711056,.00583715))));}
float ao(vec2 uv,float d,float seed){
 if(d>22.)return 1.;
 vec2 v=vec2(cos(seed*6.28),sin(seed*6.28));
 float depthScale=min(1.,1./(d*.56));
 float acc=0.;
 for(int i=0;i<6;i++){
   v=mat2(.43,.903,-.903,.43)*v;
   vec2 dxy=v*pixel*mix(2.,55.,(float(i)+.5)/6.)*depthScale;
   vec2 delta=d-vec2(linearZ(uv+dxy),linearZ(uv-dxy));
   vec2 edge=smoothstep(.004,.08,delta)*(1.-smoothstep(.11,.46,delta));
   float planar=1.-smoothstep(.001,.017,abs(delta.x+delta.y));
   acc+=(edge.x+edge.y)*(1.-planar);
 }
 return clamp(1.-acc*.098,.48,1.);
}
float exposed(vec3 p){
 float dz=p.z+13.58,dx=(6.77-p.x)/.52;
 float t=min(dx,dz);
 vec3 hit=p+vec3(.52,.239,-1.)*t;
 bool rear=dz<dx;
 float coord=rear?(hit.x+6.8)/1.943:(hit.z+13.58)/2.119;
 float edge=abs(fract(coord)-.5);
 float power=(1.-smoothstep(.424,.495,edge))*smoothstep(.029,.12,abs(hit.y-3.68));
 return power*smoothstep(.15,.42,hit.y)*(1.-smoothstep(3.27,4.1,hit.y))*
   smoothstep(.01,.15,t)*(1.-smoothstep(-5.92,-5.11,hit.z));
}
vec3 scatter(vec3 col,float depth,float j){
 vec4 v=projInv*vec4(tc*2.-1.,1.,1.);
 vec3 dir=(eye*vec4(normalize(v.xyz),0.)).xyz;
 vec3 pos=eye[3].xyz;
 vec3 sun=normalize(vec3(.52,.239,-1.));
 float aspect=max(0.,dot(dir,sun));
 float finish=clamp(depth*length(v.xyz)/(-v.z),0.,16.);
 float lit=0.;
 for(int i=0;i<18;i++){
   vec3 point=pos+dir*(finish*(float(i)+j)/18.);
   lit+=exposed(point);
 }
 float k=finish/18.*lit;
 float shaft=(.0016+.009*pow(aspect,6.)+.057*pow(aspect,38.));
 vec3 light=vec3(1.,.566,.219);
 return col*exp(-.008*finish)+light*k*shaft+vec3(.0011,.0015,.0029)*finish;
}
void main(){
 vec3 c=texture2D(image,tc).rgb;
 float z=linearZ(tc);
 float j=random(gl_FragCoord.xy);
 if(z>20.&&daylight>.5){
   vec2 o=pixel*min(1.42,(z-20.)*.045);
   vec3 blur=(texture2D(image,tc+o).rgb+texture2D(image,tc-o).rgb+
    texture2D(image,tc+o*vec2(1,-1)).rgb+texture2D(image,tc-o*vec2(1,-1)).rgb)*.25;
   c=mix(c,blur,.74);
 }
 c*=ao(tc,z,j);
 if(daylight>.5)c=scatter(c,z,j);
 vec3 glow=texture2D(lightMap,tc).rgb;
 c+=glow*mix(.134,.22,daylight);
 c*=grade;
 c=max(vec3(0.),c);
 // Filmic shoulder, neutral mid-tones and cool lifted shadows.
 c=(c*(1.38*c+.58))/(c*(1.33*c+.94)+.369);
 c=pow(c,vec3(1.128+.079*daylight));
 c=mix(vec3(dot(c,vec3(.2126,.7152,.0722))),c,1.+.069*daylight);
 c+=vec3(.003,.005,.009)*(1.-smoothstep(.0,.12,c.b));
 c*=1.026-.465*dot(tc-.5,tc-.5);
 gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
 gl_FragColor.rgb+=(j-.5)*.016;
}`
export function lens(renderer){
 const hdr=!!renderer.extensions.has('EXT_color_buffer_float')
 const type=hdr?T.HalfFloatType:T.UnsignedByteType
 const sensor=new T.WebGLRenderTarget(1,1,{type,depthTexture:new T.DepthTexture(1,1,T.UnsignedIntType),samples:0})
 const ping=new T.WebGLRenderTarget(1,1,{type,depthBuffer:false}),pong=ping.clone()
 const flat=new T.Scene(),ortho=new T.OrthographicCamera(-1,1,1,-1,0,2)
 const compose=(fragmentShader,uniforms)=>new T.ShaderMaterial({depthWrite:false,depthTest:false,vertexShader:vertex,fragmentShader,uniforms})
 const filter=compose(`varying vec2 tc;uniform vec2 axis;uniform float cut;uniform sampler2D src;
 void main(){
   vec3 c=vec3(0.);float total=0.;
   for(int i=-5;i<=5;i++){
     float x=float(i);
     vec3 a=texture2D(src,tc+axis*x).rgb;
     float w=exp(-.098*x*x);
     c+=min(vec3(6.),max(vec3(0.),a-cut))*w;total+=w;
   }
   gl_FragColor=vec4(c/total,1.);
 }`,{axis:{value:new T.Vector2()},cut:{value:0},src:{value:null}})
 const filmMat=compose(film,{image:{value:sensor.texture},depths:{value:sensor.depthTexture},lightMap:{value:pong.texture},
   pixel:{value:new T.Vector2()},clip:{value:new T.Vector2()},daylight:{value:1},grade:{value:1},projInv:{value:null},eye:{value:null}})
 const quad=new T.Mesh(new T.PlaneGeometry(2,2),filter);quad.frustumCulled=false;flat.add(quad)
 function resize(w,h){
  sensor.setSize(w,h)
  for(const fb of [ping,pong])fb.setSize(Math.ceil(w/4),Math.ceil(h/4))
  filmMat.uniforms.pixel.value.set(1/w,1/h)
 }
 function render(scene,camera,id){
  renderer.setRenderTarget(sensor);renderer.render(scene,camera)
  const u=filter.uniforms
  u.axis.value.set(1.2/ping.width,0);u.cut.value=.65;u.src.value=sensor.texture
  quad.material=filter;renderer.setRenderTarget(ping);renderer.render(flat,ortho)
  u.axis.value.set(0,1.2/ping.height);u.cut.value=0;u.src.value=ping.texture
  renderer.setRenderTarget(pong);renderer.render(flat,ortho)
  const f=filmMat.uniforms
  f.daylight.value=id==='36F'?1:0
  f.grade.value=({'36F':.793,'32F':.918,'B3':1.04,'8F':1})[id]||1
  f.projInv.value=camera.projectionMatrixInverse;f.eye.value=camera.matrixWorld
  f.clip.value.set(camera.near,camera.far)
  quad.material=filmMat;renderer.setRenderTarget(null);renderer.render(flat,ortho)
 }
 return {resize,render}
}
