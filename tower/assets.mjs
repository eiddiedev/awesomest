import {readFileSync as read,writeFileSync as write,mkdirSync,existsSync} from 'node:fs'
import {execFile} from 'node:child_process'
import {promisify} from 'node:util'
import {createHash} from 'node:crypto'
import {tmpdir} from 'node:os'
const run=promisify(execFile)
const dir='tower/assets/'
const scratch=tmpdir()+'/bay-tower/'
mkdirSync(dir,{recursive:true});mkdirSync(scratch,{recursive:true})
const queue=[]
async function get(file,{url,md5}){
 if(existsSync(file)&&md5&&createHash('md5').update(read(file)).digest('hex')===md5)return
 await run('curl',['--fail','--retry','2','-sSL','--max-time','60',url,'-o',file])
 if(md5&&createHash('md5').update(read(file)).digest('hex')!==md5)throw Error('Incomplete asset '+file)
}
const models={chair:'mid_century_lounge_chair',plant:'potted_plant_02',sofa:'sofa_02',whale:'bronze_whale_statue',table:'modern_coffee_table_01'}
const textures={stone:'concrete_wall_007',oak:'oak_wood_planks',walnut:'black_walnut_veneer_01',marble:'marble_01',metal:'metal_plate_02',fabric:'fabric_leather_01',leather:'brown_leather',plaster:'plaster_grey_04'}
const entries={...models,...textures,env:'unfinished_office'}
await Promise.all(Object.entries(entries).map(async ([key,id])=>{
 const path=scratch+id+'.json'
 if(!existsSync(path))await get(path,{url:'https://api.polyhaven.com/files/'+id})
 const f=JSON.parse(read(path))
 function enqueue(name,v){queue.push([dir+name,v])}
 if(key==='env')enqueue('room.hdr',f.hdri['1k'].hdr)
 else if(key in models){
   const g=f.gltf['1k'].gltf
   mkdirSync(dir+key+'/textures',{recursive:true})
   enqueue(key+'/model.gltf',g)
   for(const [sub,item] of Object.entries(g.include))enqueue(key+'/'+sub,item)
 }else{
   for(const [map,name] of Object.entries({Diffuse:'color',nor_gl:'normal',Rough:'rough'})){
    const res=['oak','walnut','stone','marble'].includes(key)&&map==='Diffuse'?'2k':'1k'
    enqueue(key+'-'+name+'.jpg',f[map][res].jpg)
   }
 }
}))
write(dir+'credits.json',JSON.stringify(entries,null,2))
await Promise.all(Array.from({length:6},async()=>{
 while(queue.length){
  const [path,item]=queue.shift()
  try{await get(path,item);console.log('Ready',path)}
  catch(e){console.log('Failed',path,e.message);process.exitCode=1}
 }
}))
