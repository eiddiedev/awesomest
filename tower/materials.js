import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {HDRLoader} from 'three/addons/loaders/HDRLoader.js'
const keys=['oak','walnut','stone','marble','metal','fabric','leather','plaster']
const models=['chair','sofa','plant','table','whale']
const imageLoader=new T.TextureLoader()
const factors={
  oak:[.72,.04,.42],walnut:[.77,.03,.29],metal:[.72,.81,.36],marble:[.53,.07,.21],
  stone:[.96,.02,.64],fabric:[1,.01,.72],leather:[.84,.02,.49],plaster:[.99,0,.38]
}
export async function library(renderer,progress=()=>{}){
 const data=JSON.parse(document.querySelector('#resources').textContent)
 document.querySelector('#resources').remove()
 const materials={},refs={},units={}
 let done=0
 const tasks=keys.map(async k=>{
  const [map,norm,rough]=await Promise.all(['color','normal','rough'].map(s=>imageLoader.loadAsync(data[k+'-'+s+'.jpg'])))
  for(const t of [map,norm,rough]){t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4}
  map.colorSpace=T.SRGBColorSpace
  const tiled=(m,x,y)=>{
    const key=m.uuid+','+x+','+y
    if(!refs[key]){const t=m.clone();t.repeat.set(x,y);refs[key]=t}
    return refs[key]
  }
  const [roughness,metalness,bump]=factors[k]
  materials[k]=(x=1,y=1,color=0xffffff)=>new T.MeshStandardMaterial({
    color,roughness,metalness,map:tiled(map,x,y),normalMap:tiled(norm,x,y),
    normalScale:new T.Vector2(bump,bump),roughnessMap:tiled(rough,x,y)
  })
 })
 for(const key of models)tasks.push((async()=>{
   const source=data[key+'/model.gltf']
   for(const v of [...source.images,...source.buffers])v.uri=data[key+'/'+v.uri]
   const {scene}=await new GLTFLoader().parseAsync(source,'')
   scene.traverse(o=>{
     if(!o.isMesh)return
     o.castShadow=o.receiveShadow=true
     if(o.material.map)o.material.map.anisotropy=4
     o.material.envMapIntensity=.57
   })
   units[key]=scene
 })())
 const sky=new HDRLoader().loadAsync(data['room.hdr']).then(map=>{
   map.mapping=T.EquirectangularReflectionMapping
   const gen=new T.PMREMGenerator(renderer)
   const env=gen.fromEquirectangular(map).texture
   map.dispose();gen.dispose()
   return env
 })
 await Promise.all(tasks.map(job=>job.then(()=>progress(++done/tasks.length))))
 return {materials,units,environment:await sky}
}
