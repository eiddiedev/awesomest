import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {createGPU,createTrain} from '../tower/rush-cluster.js'

// Keep the real geometry, projection, timers and controls. Only the LCD's
// canvas drawing operations need a stand-in when running under Node.
function station(t,factory,state={},aspect=16/9){
 const scene=new T.Scene(),results=[],camera=new T.PerspectiveCamera(60,aspect,.034,850)
 const gradient=()=>({addColorStop(){}})
 const context={fillRect(){},fillText(){},createRadialGradient:gradient,createLinearGradient:gradient}
 const previous=globalThis.document
 let unit
 try{
  globalThis.document={createElement:()=>({getContext:()=>context})}
  unit=factory({space:{scene},state:Object.freeze(state),done:value=>results.push(value)})
 }finally{
  if(previous===undefined)delete globalThis.document
  else globalThis.document=previous
 }
 t.after(()=>unit.destroy())
 const {eye,look,fov}=unit.view(aspect)
 camera.position.set(...eye)
 camera.lookAt(...look)
 camera.fov=fov;camera.updateProjectionMatrix();camera.updateMatrixWorld()
 const ray=new T.Raycaster()
 function pointer(type,x,y){
  ray.setFromCamera({x:x*2-1,y:1-y*2},camera)
  unit.pointer(type,ray.ray)
 }
 let now=0
 return {unit,scene,results,pointer,step:dt=>unit.tick(now+=dt,dt)}
}

test('B3 三组开关可由横竖屏射线接通，连续按下只结算一次',t=>{
 for(const [rival,order] of [[0,[1,0,2]],[1,[2,1,0]],[2,[0,2,1]]]){
  const portrait=rival===1
  const {pointer,results,step}=station(t,createGPU,{rival},portrait?390/844:16/9)
  for(const i of order){
   const x=.5+(i-1)*(portrait?.25:.22),y=portrait?.56:.68
   pointer('down',x,y)
   pointer('down',x,y)
   step(1.2)
  }
  step(10)
  assert.deepEqual(results,[3])
 }
})

test('按错只损失本组，仍可接通后续组；完全超时返回零',t=>{
 const manual=station(t,createGPU)
 for(const key of ['1','1','3']){manual.unit.key(key);manual.step(1.2)}
 assert.deepEqual(manual.results,[2])
 const idle=station(t,createGPU)
 for(let i=0;i<180;i++)idle.step(.1)
 assert.deepEqual(idle.results,[0])
})

test('喝过咖啡后三组分别允许 7.5、6.6、5.7 秒，销毁时取消待结算动作',t=>{
 const {unit,step,results,scene}=station(t,createGPU,{coffee:true})
 for(const limit of [7.5,6.6,5.7]){
  step(limit-.01)
  assert.doesNotMatch(unit.hint(),/超时/)
  step(.02)
  assert.match(unit.hint(),/超时/)
  if(limit!==5.7)step(.9)
 }
 unit.destroy()
 step(5)
 assert.deepEqual(results,[])
 assert.equal(scene.children.length,0)
})

test('调度推杆可在执行前反复调整，执行后锁定所选档位',t=>{
 for(const [index,x] of [[0,.24],[1,.42],[2,.59]]){
  const portrait=index===2
  const {unit,step,pointer,results}=station(t,createTrain,{},portrait?390/844:16/9)
  const y=portrait?.53:.61
  pointer('down',.42,y);pointer('move',.59,y);pointer('move',x,y);pointer('up',x,y)
  step(.45)
  assert.deepEqual(results,[])
  pointer('down',portrait?.8:.75,y)
  unit.key('arrowleft');unit.key('e')
  step(1);step(1)
  assert.deepEqual(results,[index])
 }
})
