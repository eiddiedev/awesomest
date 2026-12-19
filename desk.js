import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {makeSkyline} from './skyline.js';
import {makeProps} from './props.js';
import {mainScreen,ranking,calendar,phone} from './screens.js';

const vec=(...a)=>new T.Vector3(...a),pi=Math.PI;
function texture(w,h){
  const c=document.createElement('canvas');c.width=w;c.height=h;
  const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
  return {c:c.getContext('2d'),tex};
}
const mat=(color,roughness=.65,metalness=.1)=>new T.MeshStandardMaterial({color,roughness,metalness});
const fixed=color=>new T.MeshBasicMaterial({color});
function put(parent,obj,x,y,z){parent.add(obj);obj.position.set(x,y,z);return obj}
function model(parent,g,m,x,y,z){
  const mesh=new T.Mesh(g,m);mesh.castShadow=mesh.receiveShadow=!m.isMeshBasicMaterial;return put(parent,mesh,x,y,z)
}
const group=(p,x=0,y=0,z=0)=>put(p,new T.Group(),x,y,z);
const box=(p,w,h,d,m,x,y,z,r=0)=>model(p,r?new RoundedBoxGeometry(w,h,d,2,r):new T.BoxGeometry(w,h,d),m,x,y,z);
const cyl=(p,r,h,m,x,y,z,r2=r)=>model(p,new T.CylinderGeometry(r,r2,h,48),m,x,y,z);
function oak(){
  const {c,tex}=texture(1024,512);let seed=123456;
  const rnd=()=>((seed=seed*16807%2147483647)/2147483647);
  c.fillStyle='#be8056';c.fillRect(0,0,1024,512);
  for(let i=0;i<1100;i++){
    const y=rnd()*512;c.lineWidth=.25+rnd()*2;c.strokeStyle=rnd()>.48?'#723c2818':'#efb57821';
    c.beginPath();c.moveTo(0,y);c.bezierCurveTo(320,y+rnd()*11,730,y-rnd()*9,1024,y);c.stroke();
  }
  tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.repeat.set(2,2);
  return new T.MeshStandardMaterial({map:tex,roughness:.72});
}
export function makeDesk(canvas,onClick,onHover){
  const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'});
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(39,1,.05,60);
  const screens=[];
  function panel(p,w,h,x,y,z,a,b,paint){
    const {tex,c}=texture(a,b);
    const face=model(p,new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:tex}),x,y,z);
    screens.push(s=>{paint(c,s);tex.needsUpdate=true});return face;
  }
  const sky=makeSkyline(scene);
  const hemi=new T.HemisphereLight(0xfff4ff,0xd18d67,1.58);scene.add(hemi);
  const key=put(scene,new T.DirectionalLight(0xffdfb8,1.8),4,7,3);
  key.castShadow=true;key.shadow.mapSize.set(1536,1536);renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true;
  Object.assign(key.shadow.camera,{top:4,bottom:-3,left:-5,right:5,near:.1,far:16});key.shadow.normalBias=.007;key.shadow.bias=-.0002;key.shadow.radius=4;
  put(scene,new T.DirectionalLight(0xff9767,1.6),-3,3,-4);
  put(scene,new T.PointLight(0x74ffef,1.6,3),0,1.12,.66);
  const cream=mat(0xe4dec8),black=mat(0x191c20),rubber=mat(0x0d1116,.84,0),silver=mat(0xbdb7a5,.43,.48),dark=mat(0x303636),red=mat(0xe24b2c,.35),teal=fixed(0x87ffd0);
  box(scene,17,.22,4.6,oak(),0,-.11,1.22,.04);
  box(scene,4.02,.024,1.46,mat(0x253537,.92,0),.24,.006,1.44,.012);
  const prop=makeProps(scene);prop.keyboard.position.y+=.018;prop.mouse.position.y+=.018;
  const shade=texture(128,128);const radial=shade.c.createRadialGradient(64,64,0,64,64,64);radial.addColorStop(0,'#1b0803f0');radial.addColorStop(.58,'#240f0c77');radial.addColorStop(1,'#23141c00');shade.c.fillStyle=radial;shade.c.fillRect(0,0,128,128);
  const ao=(p,x,z,w,d)=>{const a=model(p,new T.PlaneGeometry(w,d),new T.MeshBasicMaterial({map:shade.tex,transparent:true,opacity:.71,depthWrite:false}),x,.003,z);a.rotation.x=-pi/2;return a};
  function monitor(x,z,w,h,y,angle,isLeft=false){
    const root=group(scene,x,0,z);root.rotation.y=angle;root.userData.action=isLeft?'rank':'lab';
    const base=isLeft?.88:1.28;
    ao(root,0,0,base*1.65,1.2);
    box(root,base,.084,.67,silver,0,.048,0,.04);box(root,base*.22,.95,.18,dark,0,.5,-.096,.04);
    box(root,base*.2,.36,.15,silver,0,.22,-.058,.02);
    const screen=group(root,0,y,0);screen.rotation.x=-.096;
    box(screen,w+.19,h+.24,.172,cream,0,-.025,0,.07);
    box(screen,w+.09,h+.10,.065,rubber,0,0,.072,.032);
    if(isLeft)panel(screen,w,h,0,0,.105,680,756,ranking);
    else panel(screen,w,h,0,0,.105,1200,675,mainScreen);
    box(screen,.06,.012,.023,teal,w*.45,-h/2-.095,.086);
    for(let i=0;i<7;i++)box(screen,.013,.028,.012,dark,-w*.46+i*.032,-h/2-.093,.088,.005);
    box(screen,.165,.027,.02,silver,0,-h/2-.091,.092,.008);
    model(root,new T.TubeGeometry(new T.CatmullRomCurve3([vec(0,.63,-.21),vec(.22,.15,-.28),vec(.46,.018,-.42),vec(.72,.02,-.88)]),18,.017,7),black,0,0,0);
    return root;
  }
  monitor(0,-.08,3.22,1.81,1.4,0);
  monitor(-2.635,.13,1.54,1.712,1.28,.39,true);
  // Fold-out paper calendar and binding rings.
  const day=group(scene,2.64,0,.045);day.rotation.y=-.29;day.userData.action='calendar';
  ao(day,0,0,1.78,1.3);
  box(day,1.27,.052,.77,red,0,.034,0,.025);
  const flap=group(day,0,.634,.106);flap.rotation.x=-.29;
  box(flap,1.25,1.22,.11,red,0,0,-.045,.04);box(flap,1.175,1.16,.09,cream,0,0,.035,.025);
  panel(flap,1.16,1.099,0,.015,.082,560,530,calendar);
  const back=box(day,1.25,1.22,.05,red,0,.62,-.205,.02);back.rotation.x=.25;
  for(let i=-3;i<=3;i++)model(flap,new T.TorusGeometry(.098,.015,8,24),black,i*.158,.55,0).rotation.y=pi/2;
  const mobile=group(scene,1.692,0,.83);mobile.rotation.y=-.34;mobile.userData.action='phone';ao(mobile,0,0,.85,.66);
  box(mobile,.47,.06,.42,dark,0,.034,0,.025);
  const device=group(mobile,0,.506,.053);device.rotation.x=-.36;
  box(device,.458,.895,.076,black,0,0,0,.037);panel(device,.41,.822,0,0,.04,360,726,phone);
  box(device,.117,.023,.013,rubber,0,.397,.042,.006);
  const button=group(scene,2.59,0,1.17);button.rotation.y=-.22;button.userData.action='release';
  ao(button,0,0,1.2,1.12);
  box(button,.81,.16,.76,black,0,.092,0,.052);
  box(button,.77,.154,.72,cream,0,.17,0,.06);
  cyl(button,.305,.068,rubber,0,.263,-.029);
  cyl(button,.252,.071,silver,0,.305,-.029);
  const keycap=cyl(button,.229,.124,mat(0xe32a11,.23,.08),0,.366,-.029,.251);
  model(keycap,new T.SphereGeometry(.227,48,20,0,pi*2,0,pi/2),keycap.material,0,.061,0).scale.y=.25;
  const launchLabel=panel(button,.57,.119,0,.177,.379,480,100,c=>{c.fillStyle='#26272b';c.fillRect(0,0,480,100);c.fillStyle='#fff9db';c.font='900 76px Arial, sans-serif';c.textAlign='center';c.fillText('LAUNCH',240,78)});
  launchLabel.rotation.x=-.07;
  // Enamel dome lamp with a warm diffuser.
  const lamp=group(scene,3.59,0,-.23);ao(lamp,0,0,1.3,1.0);cyl(lamp,.33,.083,black,0,.045,0,.39);
  cyl(lamp,.042,1.99,dark,0,1,0);cyl(lamp,.085,.17,red,0,2.04,0);
  const hood=group(lamp,-.02,1.71,0);hood.rotation.z=-.22;
  model(hood,new T.SphereGeometry(.515,48,24,0,pi*2,0,pi/2),mat(0xe0542a,.29,.26),0,0,0).scale.y=.81;
  cyl(hood,.516,.097,red,0,-.045,0);cyl(hood,.485,.024,fixed(0xffecb2),0,-.099,0);
  put(lamp,new T.PointLight(0xffb450,2.8,3.7),-.21,1.49,.18);
  const ray=new T.Raycaster(), point=new T.Vector2();
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  let touchStart=null,side=0,skipTap=false;
  let focus='',mobileView=false,ratio,frame,busy=false,goalX=0,goalY=0,lastSky=0,newSky=0;
  let roll=0,tilt=0;
  let pos=vec(0,2.70,6),look=vec(0,.87,.35),desired,aim,desiredFov;
  const targets={lab:[0,1.4,0,3.58],rank:[-2.63,1.28,.16,2.38],calendar:[2.64,.61,.09,2.3],phone:[1.692,.51,.85,1.55],release:[2.55,.29,1.2,1.56]};
  function desiredView(){
    const a=ratio;desiredFov=2*Math.atan(Math.max(.373,.693/a))*180/pi;
    desired=vec(goalX,2.70+goalY,6);aim=vec(0,.87,.35);
    if(mobileView){
      const fw=side===0?3.78:3.26;
      desiredFov=2*Math.atan(fw/(a*11.85))*180/pi;
      desired=vec(goalX+.82*side,2.47+goalY,6.12);
      aim=vec(2.42*side,side===1?.59:.72,.36);
    }
    if(focus==='fall'){desired=vec(-.28,.6,3.8);aim=vec(1,1.49,0);desiredFov=mobileView?72:43;return}
    const p=targets[focus];
    if(p){aim=vec(p[0],p[1],p[2]);const d=p[3]*Math.max(1,a*.54)/1.16;
      const yaw=focus==='rank'?.39:(focus==='lab'?0:-.3);
      desired=vec(p[0]+d*Math.sin(yaw),p[1]+d*(focus==='release'?.8:focus==='lab'?.12:.29),p[2]+d*Math.cos(yaw));
      desiredFov=2*Math.atan(.63/a)*180/pi;
      if(focus==='lab')desiredFov=2*Math.atan(Math.max(.34,.59/a))*180/pi;
    }
  }
  function draw(){
    frame=null;const frac=reduced?1:.155;
    pos.lerp(desired,frac);look.lerp(aim,frac);camera.fov+=(desiredFov-camera.fov)*frac;
    lastSky+=(newSky-lastSky)*frac;sky(lastSky);
    hemi.intensity=1.58-.45*lastSky;key.intensity=1.8-.45*lastSky;
    camera.position.copy(pos);camera.lookAt(look);roll+=(tilt-roll)*frac;camera.rotateZ(roll);camera.updateProjectionMatrix();renderer.render(scene,camera);
    if(pos.distanceTo(desired)>.001||look.distanceTo(aim)>.001||Math.abs(camera.fov-desiredFov)>.02||Math.abs(newSky-lastSky)>.002)wake();
  }
  function wake(){if(!frame)frame=requestAnimationFrame(draw)}
  function resize(){
    const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;
    ratio=w/h;mobileView=ratio<.94;canvas.style.touchAction=mobileView?'pan-y':'manipulation';
    renderer.setPixelRatio(Math.min(2,window.devicePixelRatio||1,2250/Math.max(w,h)));renderer.setSize(w,h,false);camera.aspect=ratio;
    desiredView();pos.copy(desired);look.copy(aim);camera.fov=desiredFov;wake()
  }
  function hit(e){
    const r=canvas.getBoundingClientRect();point.set(2*(e.clientX-r.left)/r.width-1,1-2*(e.clientY-r.top)/r.height);
    ray.setFromCamera(point,camera);let o=ray.intersectObjects(scene.children,true)[0]?.object;
    while(o){if(o.userData.action)return o.userData.action;o=o.parent}
    return '';
  }
  canvas.addEventListener('pointermove',ev=>{
    if(ev.pointerType==='touch'||busy)return;
    const k=hit(ev);canvas.style.cursor=k?'pointer':'default';onHover(k,ev);
    if(!focus&&!reduced){goalX=point.x*.118;goalY=point.y*.059;desiredView();wake()}
  });
  const clean=()=>{onHover('');goalX=goalY=0;desiredView();wake()};
  canvas.addEventListener('pointerleave',clean);
  canvas.addEventListener('pointerdown',e=>{
    skipTap=false;
    if(!mobileView||busy||!e.isPrimary)return;
    canvas.setPointerCapture(e.pointerId);
    touchStart={x:e.clientX,y:e.clientY,side};
  });
  canvas.addEventListener('pointerup',e=>{
    if(!touchStart||!e.isPrimary)return;
    const dx=e.clientX-touchStart.x, dy=e.clientY-touchStart.y;
    if(Math.abs(dx)>30&&Math.abs(dx)>Math.abs(dy)){
      skipTap=true;
      side=T.MathUtils.clamp(touchStart.side-Math.sign(dx),-1,1);
      desiredView();wake();
    }
    touchStart=null;
  });
  canvas.addEventListener('pointercancel',()=>{touchStart=null});
  canvas.addEventListener('click',ev=>{if(skipTap)return;const val=hit(ev);clean();if(val&&!busy)onClick(val)});
  new ResizeObserver(resize).observe(canvas);resize();
  return {center(){side=0;desiredView();wake()},refresh(s){screens.forEach(fn=>fn(s));newSky=(s.day-1)/14;wake()},
    focus(v=''){focus=v;tilt=v==='fall'?.29:0;desiredView();wake()},lock(v){busy=v;if(v)clean()}};
}
