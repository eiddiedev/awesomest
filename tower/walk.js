import * as T from 'three'
const PI=Math.PI
const norm=n=>Math.atan2(Math.sin(n),Math.cos(n))
const length=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])
export function walkable(room,x,z){
 if(z>-.31&&Math.abs(x)<.691&&z<.69)return true
 if(z>=.584&&z<=2.331&&Math.abs(x)<=1.171)return true
 const [left,right,back,front]=room.bounds
 if(x<left||x>right||z<back||z>front)return false
 return !room.obstacles.some(([a,b,c,d])=>x>=a&&x<=b&&z>=c&&z<=d)
}
function clear(room,a,b){
 const N=Math.ceil(length(a,b)/.016)
 for(let i=1;i<=N;i++)if(!walkable(room,a[0]+(b[0]-a[0])*i/N,a[1]+(b[1]-a[1])*i/N))return false
 return true
}
// Route clicks around furniture and through a real 1.96 m cab opening.
export function route(room,from,to){
 if(clear(room,from,to))return [to]
 const step=.195
 const seen=new Map(),queue=[{p:from,prev:null,cost:0}],code=(a,b)=>a*1024+b
 seen.set(0,queue[0])
 let best=queue[0],near=length(from,to)
 for(let q=0;q<queue.length&&q<38000;q++){
   const current=queue[q],p=current.p
   const ix=Math.round((p[0]-from[0])/step),iz=Math.round((p[1]-from[1])/step)
   const dist=length(p,to)
   if(dist<near){near=dist;best=current}
   if(dist<=step*1.15&&clear(room,p,to)){best={p:to,prev:current};break}
   for(const [u,v] of [[-1,0],[1,0],[0,1],[0,-1]]){
    const key=code(ix+u,iz+v)
    if(seen.has(key))continue
    const x=from[0]+(ix+u)*step,z=from[1]+(iz+v)*step
    if(!walkable(room,x,z))continue
    const entry={p:[x,z],prev:current}
    queue.push(entry);seen.set(key,entry)
   }
 }
 const path=[]
 for(let node=best;node.prev;){
   path.unshift(node.p)
   let n=node.prev
   while(n.prev&&clear(room,n.prev.p,node.p))n=n.prev
   node=n
 }
 return path
}
export function player(camera){
 const me={x:-1.99,z:-4.594,y:1.64,yaw:-.347,pitch:-.033,zoom:1,speed:0,
   keys:new Set(),forward:0,strafe:0,mode:'walk',door:0,path:[]}
 let complete=null,lookAtEnd,feet=0,travel=0
 const vector=new T.Vector3()
 me.go=(room,dest,target,callback)=>{
  me.path=route(room,[me.x,me.z],dest)
  if(!me.path.length)return
  lookAtEnd=target;complete=callback
 }
 me.stop=()=>{me.path=[];complete=null;lookAtEnd=null;me.forward=me.strafe=0;me.keys.clear()}
 me.look=(point,f=1)=>{
  const dx=point[0]-me.x,dz=point[2]-me.z
  me.yaw+=f*norm(Math.atan2(-dx,-dz)-me.yaw)
  me.pitch+=(Math.atan2(point[1]-me.y,Math.hypot(dx,dz))-me.pitch)*f
 }
 me.turn=(dx,dy)=>{
  me.yaw-=dx
  me.pitch=T.MathUtils.clamp(me.pitch-dy,-1.37,1.38)
 }
 me.positionCamera=(fov,seated=false)=>{
  const bob=seated?0:Math.min(me.speed,1.)
  camera.position.set(me.x,me.y+Math.sin(feet)*.018*bob,me.z)
  camera.rotation.set(me.pitch,me.yaw,.0055*Math.cos(feet*.5)*bob,'YXZ')
  camera.fov=fov*me.zoom;camera.updateProjectionMatrix()
 }
 me.tick=(room,dt,door,footstep)=>{
   const key=k=>Number(me.keys.has(k))
   const forward=me.forward+key('w')-key('s')+key('arrowup')-key('arrowdown')
   const strafe=me.strafe+key('d')-key('a')
   me.turn((key('arrowright')-key('arrowleft'))*dt*1.82,0)
   const manual=Math.hypot(forward,strafe)
   let dx=0,dz=0,limit=dt*(key('shift')?4.9:me.path.length?3.66:2.857)
   if(manual>.03||key('arrowleft')||key('arrowright')){
    me.path=[];complete=null
    const normal=Math.max(1,manual)
    dx=(Math.cos(me.yaw)*strafe-Math.sin(me.yaw)*forward)*limit/normal
    dz=(-Math.sin(me.yaw)*strafe-Math.cos(me.yaw)*forward)*limit/normal
   }else if(me.path.length){
     const dest=me.path[0],a=dest[0]-me.x,b=dest[1]-me.z,d=Math.hypot(a,b)
     // A floor click defines a heading. Looking at the vanishing segment
     // itself would tilt the head down and flip yaw at the final step.
     let target=d>.0001?[me.x+a/d,me.y-.064,me.z+b/d]:null
     if(me.path.length===1&&lookAtEnd&&d<(dest[1]>0?1.95:1.36))target=lookAtEnd
     if(target)me.look(target,1-Math.exp(-dt*6.58))
     if(d<.0001){
       me.path.shift()
       if(!me.path.length){const done=complete;complete=null;if(done){done();return}}
     }else{dx=a*Math.min(1,limit/d);dz=b*Math.min(1,limit/d)}
   }
   const can=(x,z)=>walkable(room,x,z)&&!(door<.802&&Math.abs(z-.086)<.19)
   const x0=me.x,z0=me.z
   const steps=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.059))
   for(let i=0;i<steps;i++){
     if(can(me.x+dx/steps,me.z))me.x+=dx/steps
     if(can(me.x,me.z+dz/steps))me.z+=dz/steps
   }
   const moved=Math.hypot(me.x-x0,me.z-z0)
   me.speed=T.MathUtils.damp(me.speed,moved/Math.max(.001,dt),15,dt)
   if(moved>0){
    feet+=moved*8.5;travel+=moved
    if(travel>.763){travel=0;footstep()}
   }
   const y=1.64+(me.z<-.28&&room.height?room.height(me.x,me.z):0)
   me.y=T.MathUtils.damp(me.y,y,16,dt)
 }
 return me
}
