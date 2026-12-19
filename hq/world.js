import * as T from 'three'
import {office} from './office.js'
import {meeting} from './meeting.js'
import {industrial} from './industrial.js'
import {auditorium} from './auditorium.js'
import {dispose} from './geo.js'

const rooms={'36F':office,'32F':meeting,'8F':auditorium,B3:opts=>industrial('compute',opts),lift:opts=>industrial('lift',opts)}
const dock=['lab','finance','price','rank','release','news','calendar','x']
const clamp=T.MathUtils.clamp
export function world(canvas,activate,tip){
 const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'})
 renderer.shadowMap.enabled=true
 renderer.shadowMap.type=T.PCFSoftShadowMap
 const ray=new T.Raycaster(),mouse=new T.Vector2(),home=new T.Vector3(),facing=new T.Quaternion()
 const hits=[]
 let place,room,drag,scale=1,zoom=1,x=0,y=0,px=0,py=0,dx=0,dy=0,last=0,lastTime=0
 let frozen=false,shock=0,focus=false
 function resize(){
   const a=innerWidth/innerHeight
   renderer.setPixelRatio(Math.min(1.8,Math.max(1,devicePixelRatio),Math.sqrt(3300000/(innerWidth*innerHeight))))
   renderer.setSize(innerWidth,innerHeight,false)
   if(!room)return
   room.resize(a)
   home.copy(room.camera.position);facing.copy(room.camera.quaternion)
 }
 function show(name,state,floor){
   if(room){
     if(room.dispose)room.dispose()
     else dispose(room.scene)
   }
   x=y=dx=dy=px=py=0;shock=0;zoom=scale=1;drag=null;focus=false
   place=name;room=rooms[name]({state,floor,renderer})
   resize()
   hits.length=0
   room.scene.traverse(o=>{if(!o.isMesh)return;let b=o
     while(b&&!b.userData.action)b=b.parent
     if(b){o.userData.hit=b.userData.action;hits.push(o)}
   })
   room.scene.updateMatrixWorld()
   render(performance.now(),true)
 }
 function render(now,force=false){
   if(!room||frozen||document.hidden)return
   const lively=drag||Math.abs(x-px)+Math.abs(y-py)>.003||Math.abs(scale-zoom)>.002||focus||shock>.02||place==='lift'
   const fps=lively?60:place==='8F'?30:place==='32F'?3:place==='36F'?15:19
   if(!force&&now-last<1000/fps-1)return
   const dt=Math.min(.3,(now-last)*.001);last=now
   const t=now*.001
   room.update(t,dt)
   const k=1-Math.exp(-dt*11)
   px+=(x-px)*k;py+=(y-py)*k;scale+=(zoom-scale)*k
   const c=room.camera
   const a=innerWidth/innerHeight,s=place==='32F'?312:place==='8F'?1.02:place==='B3'?.42:place==='lift'?.095:.78
   c.position.copy(home)
   c.quaternion.copy(facing)
   c.position.x+=px*s
   c.position.y+=py*s*.43
   if(place==='32F'){
     c.rotateY(px*.207);c.rotateX(-py*.067)
   }else{
     c.rotateY(-px*(place==='lift'?.061:place==='36F'?(a<1?.42:.139):.121))
     c.rotateX(py*(place==='lift'?.045:.101))
   }
   if(shock>.001){
    c.position.x+=shock*(Math.random()-.5)*.214;c.position.y+=shock*(Math.random()-.5)*.132
    shock*=Math.exp(-dt*5)
   }
   c.zoom=scale
   c.updateProjectionMatrix()
   c.updateMatrixWorld()
   room.before?.(renderer)
   renderer.render(room.scene,c)
 }
 function frame(t){requestAnimationFrame(frame);render(t)}
 function hit(e){
   if(!room)return ''
   mouse.set(e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2)
   ray.setFromCamera(mouse,room.camera)
   const res=ray.intersectObjects(hits,false)[0]
   if(!res)return ''
   if(res.object.userData.hit==='desktop'&&res.object.material?.map?.image?.width===1440){
     const i=Math.floor((res.uv.x*1440-319)/100)
     if(res.uv.y<.18&&res.uv.y>.037&&dock[i])return 'dock-'+dock[i]
   }
   return res.object.userData.hit
 }
 function clear(){tip('',0,0);canvas.style.cursor='grab'}
 canvas.addEventListener('pointerdown',e=>{
  if(!room||e.button!==0)return
  canvas.setPointerCapture(e.pointerId);clear()
  drag={x:e.clientX,y:e.clientY,dx,dy,moved:false,id:e.pointerId}
 })
 canvas.addEventListener('pointermove',e=>{
   if(!room)return
   if(drag){
     const mx=e.clientX-drag.x,my=e.clientY-drag.y
     if(Math.hypot(mx,my)>5)drag.moved=true
     if(!drag.moved)return
     const dir=1
     x=dx=clamp(drag.dx-dir*mx/innerWidth*2.14,-1.16,1.16)
     y=dy=clamp(drag.dy+dir*my/innerHeight*2.18,-1,1)
     canvas.style.cursor='grabbing'
   }else if(e.pointerType!=='touch'){
     x=dx+(e.clientX/innerWidth-.5)*.083
     y=dy-(e.clientY/innerHeight-.5)*.097
     if(e.timeStamp-lastTime<38)return
     lastTime=e.timeStamp
     const key=hit(e)
     tip(key,e.clientX,e.clientY)
     canvas.style.cursor=key?'pointer':'grab'
   }
 })
 canvas.addEventListener('pointerup',e=>{
   const click=drag&&!drag.moved&&e.pointerId===drag.id
   drag=null;clear()
   if(click){const key=hit(e);if(key)activate(key)}
 })
 canvas.addEventListener('pointerleave',()=>{if(!drag){clear();x=dx;y=dy}})
 canvas.addEventListener('pointercancel',()=>{drag=null;clear()})
 canvas.addEventListener('wheel',e=>{
   e.preventDefault();zoom=clamp(zoom*Math.exp(-e.deltaY*.00128),.923,1.58)
 },{passive:false})
 function center(){x=dx=y=dy=0;zoom=1}
 canvas.addEventListener('dblclick',center)
 window.addEventListener('resize',resize)
 requestAnimationFrame(frame)
 return {show,center,inspect(key){if(zoom>1.19){center();return}center();zoom=key==="deal"?1.52:key==="computePanel"?1.41:1.23;if(key==="deal"){dx=x=.96}},get room(){return room},set frozen(v){frozen=v;drag=null},
   set showtime(v){focus=v;zoom=v&&place==='8F'?1.115:1}, shake(v){shock=v}}
}
