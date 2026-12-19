import * as T from 'three'
import {box,flat,dispose} from './geo.js'
import {bay} from './bay.js'
export function twilight(scene,camera,renderer){
 const outside=new T.Scene()
 const move=bay(outside)
 if(!renderer){scene.add(outside);return {update:move}}
 // Rectangular studio luminaires supply real specular highlights on metal and glass.
 const lights=new T.Scene()
 lights.background=new T.Color(.046,.036,.032)
 const area=(rgb,w,h,d,x,y,z)=>{
  const m=flat(new T.Color(...rgb))
  box(lights,m,w,h,d,x,y,z)
 }
 for(let j=-2;j<3;j++)area([.72,1.13,2.46],4.17,6,.02,j*4.6,1,-5)
 area([5.1,3.1,1.6],.22,7,.88,6,2,4)
 area([3.72,4.81,6.31],.6,2.8,5,-5,2,.5)
 area([1.82,1.58,1.38],1.45,3.5,.2,-1,2.185,6)
 area([10,6.18,3.36],.16,.134,8,2.7,4,0)
 area([2.77,2.38,1.38],4,.14,1,-1,4,1)
 const bake=new T.PMREMGenerator(renderer)
 const hdr=bake.fromScene(lights,.015,.05,28,{size:128})
 scene.environment=hdr.texture;scene.environmentIntensity=.41
 bake.dispose();dispose(lights)
 const target=new T.WebGLRenderTarget(16,16,{type:T.HalfFloatType})
 const blur=new T.ShaderMaterial({
   uniforms:{map:{value:target.texture},size:{value:new T.Vector2(1,1)}},
   vertexShader:`varying vec2 v;
   void main(){v=uv;gl_Position=vec4(position.xy,1.,1.);}`,
   fragmentShader:`varying vec2 v;uniform sampler2D map;uniform vec2 size;
   void main(){
    vec3 acc=vec3(0.);
    float total=0.;
    vec2 offset=vec2(1.,0.);
    mat2 turn=mat2(-.737369,-.67549,.67549,-.737369);
    for(int j=0;j<16;j++){
      offset=turn*offset;
      vec3 smp=texture2D(map,v+size*offset*sqrt(float(j))).rgb;
      float weight=1.+min(3.,dot(smp,vec3(.9,1.,.45))*2.);
      total+=weight;acc+=smp*weight;
    }
    vec3 c=acc/total;
    gl_FragColor=vec4(c*vec3(.81,.9,1.)+vec3(.003,.004,.006),1.);
    #include <colorspace_fragment>
   }`,
   depthWrite:false,depthTest:false
 })
 const windowView=new T.Mesh(new T.PlaneGeometry(2,2),blur)
 windowView.frustumCulled=false;windowView.renderOrder=-10;windowView.raycast=()=>{}
 scene.add(windowView)
 let last=-30,t=0
 const old=new T.Matrix4(),size=new T.Vector2()
 function before(renderer){
   renderer.getDrawingBufferSize(size)
   const h=Math.min(936,Math.ceil(size.y*.9)),w=Math.ceil(h*camera.aspect)
   camera.updateMatrixWorld()
   if(w===target.width&&h===target.height&&old.equals(camera.matrixWorld)&&t-last<.105)return
   last=t;old.copy(camera.matrixWorld)
   target.setSize(w,h);blur.uniforms.size.value.set(.000753*h/w,.000753)
   renderer.setRenderTarget(target);renderer.render(outside,camera);renderer.setRenderTarget(null)
 }
 return {before,update(dt){t=dt;move(t)},destroy(){
  target.dispose();hdr.dispose();dispose(outside)
 }}
}
