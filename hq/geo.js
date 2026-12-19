import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
export const half=Math.PI/2
export const seed=n=>()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296)
export const solid=(color,roughness=.46,metalness=.08)=>new T.MeshStandardMaterial({color,roughness,metalness})
export const flat=(color,extra)=>new T.MeshBasicMaterial({color,...extra})
export function add(root,o,x=0,y=0,z=0,action){
 o.position.set(x,y,z);root.add(o);if(action)o.userData.action=action;return o
}
export const group=(root,...p)=>add(root,new T.Group(),...p)
export const mesh=(root,g,m,...p)=>add(root,new T.Mesh(g,m.isMaterial?m:solid(m)),...p)
export function box(root,m,w,h,d,x,y,z,r=0,action){
 return mesh(root,r?new RoundedBoxGeometry(w,h,d,2,r):new T.BoxGeometry(w,h,d),m,x,y,z,action)
}
export const cyl=(root,m,r,h,x,y,z,rr=r,n=48)=>mesh(root,new T.CylinderGeometry(r,rr,h,n),m,x,y,z)
export const panel=(root,m,w,h,...p)=>mesh(root,new T.PlaneGeometry(w,h),m,...p)
export const ball=(root,m,w,h,d,...p)=>{
 const o=mesh(root,new T.SphereGeometry(1,28,16),m,...p);o.scale.set(w,h,d);return o
}
export function rod(root,m,r,p,q,n=10){
 const a=new T.Vector3(...p),b=new T.Vector3(...q)
 const o=cyl(root,m,r,a.distanceTo(b),0,0,0,r,n)
 o.position.lerpVectors(a,b,.5);o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),b.sub(a).normalize())
 return o
}
export function tex(w,h,draw){
 const c=document.createElement('canvas');c.width=w;c.height=h
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4
 const p=c.getContext('2d');t.draw=fn=>{p.save();fn(p,w,h);p.restore();t.needsUpdate=true}
 if(draw)t.draw(draw);return t
}
export function gradient(p,x0,y0,x,y,...colors){
 const g=p.createLinearGradient(x0,y0,x,y);colors.forEach((c,i)=>g.addColorStop(i/(colors.length-1),c));return g
}
export function radial(p,x,y,r,...colors){
 const g=p.createRadialGradient(x,y,0,x,y,r);colors.forEach((c,i)=>g.addColorStop(i/(colors.length-1),c));return g
}
export function halo(){
 return tex(128,128,(p,w,h)=>{p.fillStyle=radial(p,64,64,64,'#ffffff','#ffffff77','#ffffff25','#ffffff09','#ffffff00');p.fillRect(0,0,w,h)})
}
export function shine(root,map,color,opacity,w,h,...pos){
 const o=add(root,new T.Sprite(new T.SpriteMaterial({map,color,opacity,transparent:true,depthWrite:false,blending:T.AdditiveBlending})),...pos)
 o.scale.set(w,h,1);return o
}
export function contact(root,map,x,z,w,d,opacity=1,y=.002){
 const o=panel(root,flat(0x000001,{map,transparent:true,opacity,depthWrite:false}),w,d,x,y,z);o.rotation.x=-half
 return o
}
export function batch(root,geo,material){
 const obj=new T.Object3D(),pieces=[],colors=[]
 return {put(x,y,z,w,h,d,c=null,rx=0,ry=0,rz=0){
  obj.position.set(x,y,z);obj.scale.set(w,h,d);obj.rotation.set(rx,ry,rz)
  obj.updateMatrix();pieces.push(obj.matrix.clone());colors.push(c!=null?new T.Color(c):null)
 },end(){
  if(!pieces.length)return
  const o=new T.InstancedMesh(geo,material,pieces.length)
  pieces.forEach((m,i)=>{o.setMatrixAt(i,m);if(colors[i])o.setColorAt(i,colors[i])})
  root.add(o);return o
 }}
}
export function dispose(scene){
 const used=new Set()
 const drop=m=>{if(m&&!used.has(m)){used.add(m);m.dispose?.()}}
 scene.traverse(o=>{if(o.isInstancedMesh)drop(o);drop(o.geometry);if(o.material)for(const m of [o.material].flat()){
   for(const map of Object.values(m))if(map?.isTexture)drop(map)
   drop(m)
 }})
}
