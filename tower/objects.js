import * as T from 'three'
import {add,box,mesh,panel,cyl,solid,flat,half,group,ball,rod,tex,seed,gradient,contact,halo,shine,batch} from '../hq/geo.js'
import {metal,chrome,ink,warm,label} from './studio.js'
import {info} from '../hq/model.js'
import {weights} from '../hq/impact.js'
import {rankingRows} from '../hq/displays.js'
const PI=Math.PI
export function boards(scene,materials,state){
 const dark='#212932',blue='#1850a0',red='#a73523',green='#00604f'
 const timber=materials.walnut(1.3,.73,0xb3a593)
 function writing(p){
  const put=(s,x,y,n,c=dark,bold=500,a=-.016,max=2048)=>{
   p.save();p.translate(x,y);p.rotate(a);p.fillStyle=c
   p.font=bold+' '+n+'px "Chalkboard SE", "Kaiti SC", "PingFang SC", sans-serif'
   p.fillText(s,0,0,max);p.restore()
  }
  const line=(x,y,u,v,c=dark,r=4)=>{
   p.lineWidth=r;p.strokeStyle=c;p.beginPath();p.moveTo(x,y);p.quadraticCurveTo((x+u)*.5,(v+y)*.5+2.5,u,v);p.stroke()
  }
  const ellipse=(x,y,w,h,c=blue)=>{p.strokeStyle=c;p.lineWidth=5;p.beginPath();p.ellipse(x,y,w,h,-.05,0,2*PI);p.stroke()}
  return {put,line,ellipse}
 }
 const summary=tex(1400,1024)
 let lastBoard=''
 function refreshBoard(){
   const quick=scene.userData.rushBoard
   const rows=rankingRows(quick||info(state))
   const date=quick?.date||state.date
   const key=[date,!!quick,...rows.map(i=>[i.rank,i.name,i.player,i.index,i.intelligence].join('='))].join('|')
   if(lastBoard===key)return
   lastBoard=key
   summary.draw((p,w,h)=>{
     const {put,line,ellipse}=writing(p)
     p.fillStyle='#e4e6df';p.fillRect(0,0,w,h)
     put('瘫坐指数总榜',84,119,81,dark,720)
     put('SLUMP   INDEX',856,78,43,blue,700)
     put(date.split('-').join(' . '),853,125,38,blue)
     line(83,148,1312,132,dark,5)
     put('排名',96,227,43,dark,600)
     put('模型',228,225,46,dark,600)
     put('智能指数',767,222,44,'#526166',600)
     put('瘫坐指数',1036,224,61,blue,720)
     rows.forEach((item,j)=>{
       const y=335+j*106,c=item.player?red:dark
       if(item.player){p.fillStyle='#c6daca';p.fillRect(76,y-74,1227,92)}
       put(String(item.rank).padStart(2,'0'),104,y,53,c,600)
       put(item.name,225,y,62,c,600,-.016,item.player?341:505)
       put(item.intelligence.toFixed(1),798,y-5,49,'#526166',530)
       put(item.index.toFixed(1),1081,y,72,item.player?red:blue,700,-.016,188)
       if(item.player){ellipse(1167,y-26,119,50,red);put('← 我司',584,y-5,44,red)}
       line(87,y+24,1302,y+16,'#858e8b',1)
     })
     put('CHAIR-2   目标',127,978,59,red,650)
     put('→   瘫坐指数   '+(quick?rows[0].index.toFixed(1):'68.0'),663,971,63,red,650)
     line(1082,986,1243,976,red)
   })
 }
 refreshBoard()
 const road=tex(2048,1024,(p,w,h)=>{
  const {put,line,ellipse}=writing(p)
  p.fillStyle='#e8e8dc';p.fillRect(0,0,w,h)
  put('Q4   /   STRATEGY',102,150,86,dark,680)
  put('战略推演   ·   模型路线',1185,134,58,dark,600)
  line(108,181,1945,165,blue,5)
  put('01   COMPUTE',107,287,50,blue,700)
  put('02   瘫坐指数',786,286,50,blue,700)
  put('03   LAUNCH',1455,285,50,blue,700)
  for(let i=1;i<3;i++)line(680*i,237,680*i+3,939,'#7d8980',2)
  put('1,024   GPU',160,408,65)
  put('640   +   384',150,518,60,green)
  put('训练         推理',138,605,48);put('Power   +512',135,785,63,red)
  ellipse(339,765,251,82,red)
  const factors=[['智能指数',weights.intelligence],['价格优势',weights.affordability],['舆论口碑',weights.opinion],['用户满意度',weights.users],['公司信用',weights.trust]]
  factors.forEach(([name,weight],i)=>{
    put(name,778,396+i*95,55)
    put(weight+'%',1131,395+i*95,59,green,620)
  })
  put('承诺落空要扣分',777,889,55,red,650)
  line(775,909,1167,896,red)
  put('CHAIR-2   ·   12/15',1443,411,58,red,720,-.015,525)
  put('瘫坐指数目标',1454,518,56,green,650)
  put('68.0',1663,619,91,green,720)
  line(1480,653,1480,887);line(1480,887,1920,887)
  let Y=850
  for(let i=0;i<10;i++){const y=845-i*19-Math.sin(i*4)*18;line(1492+i*40,Y,1532+i*40,y,blue,6);Y=y}
  ellipse(1902,690,47,48,red)
 })
 function board(x,y,z,r,w,h,map,id){
  const g=group(scene,x,y,z,id);g.rotation.y=r
  box(g,timber,w+.111,h+.111,.071,0,0,0,.014)
  box(g,chrome,w+.037,h+.037,.03,0,0,.041,.006)
  const surface=panel(g,flat(0xbac5c6,{map}),w,h,0,0,.059)
  if(id==='rank')surface.onBeforeRender=refreshBoard
  box(g,chrome,w*.58,.017,.104,0,-h/2,.099)
  for(let i=0;i<3;i++){
    const m=solid([0x1f3745,0xa32a1b,0x00488b][i])
    cyl(g,m,.014,.149,-.35+.196*i,-h/2+.018,.102).rotation.z=half
    cyl(g,m,.02,.013,w/2-.042-i*.064,h/2-.046,.061).rotation.x=half
  }
  return g
 }
 const b=board(-3.974,1.618,-9.69,.716,1.891,1.384,summary,'rank')
 for(const side of [-1,1]){
  box(b,ink,.041,1.523,.044,.792*side,-.811,-.026)
  box(b,ink,.093,.051,.69,.792*side,-1.546,-.041,.019)
  for(const f of [-1,1])cyl(b,ink,.049,.033,.792*side,-1.571,.23*f).rotation.z=half
 }
 const g=board(-6.51,1.6,-7.021,half,2.966,1.55,road,'strategy')
 for(let i=0;i<4;i++){
   const o=box(g,solid([0xf1b84e,0xf4e68a,0xe3a67c,0x73bbac][i]),.135,.124,.003,-1.225+.168*i,-.607,.064)
   o.rotation.z=(i-1)*.081
 }
}
export function coffee(scene,materials,lights){
 const bar=group(scene,-6.73,0,-2.67);bar.rotation.y=half
 const wood=materials.walnut(2,1,0xbbaa98),marble=materials.marble(2,.7,0x626971)
 box(bar,wood,3.32,.927,.705,0,.488,.354,.012)
 box(bar,ink,3.24,.086,.62,0,.048,.318)
 for(let j=-2;j<=2;j++){
  box(bar,wood,.638,.792,.037,j*.659,.508,.714,.012)
  box(bar,metal,.37,.015,.02,j*.659,.851,.738)
 }
 box(bar,marble,3.417,.079,.821,0,.967,.389,.012)
 box(bar,marble,3.337,1.155,.036,0,1.547,.079)
 box(bar,wood,3.351,.092,.399,0,2.145,.209,.008)
 box(bar,warm,3.28,.012,.027,0,2.094,.358)
 box(bar,metal,3.29,.025,.028,0,2.118,.398)
 for(const s of [-1,1]){
  const c=group(bar,s*.946,1.495,.108)
  label(c,s>0?'ESPRESSO':'SINGLE ORIGIN',.684,.09,0,.29,0)
 }
 const g=group(bar,0,1.011,.36,'espresso')
 box(g,ink,.813,.078,.582,0,.046,0,.024)
 box(g,chrome,.774,.019,.47,0,.093,.042,.008)
 box(g,ink,.817,.616,.23,0,.34,-.194,.04)
 box(g,ink,.866,.224,.591,0,.558,-.015,.044)
 box(g,chrome,.824,.177,.014,0,.554,.277,.006)
 label(g,'S T R A D A    /   0 2',.292,.047,0,.551,.287,'#251f1d',720)
 for(const s of [-1,1]){
   const x=s*.188
   cyl(g,metal,.062,.061,x,.43,.127)
   cyl(g,chrome,.048,.033,x,.392,.127)
   rod(g,ink,.018,[x,.408,.152],[s*.27,.409,.352])
   rod(g,chrome,.009,[s*.34,.46,.196],[s*.322,.21,.237])
   cyl(g,ink,.049,.026,s*.304,.559,.295).rotation.x=half
   cyl(g,flat(0xc1b99b),.043,.003,s*.304,.559,.311).rotation.x=half
   rod(g,ink,.003,[s*.304,.55,.315],[s*.316,.588,.315])
   for(let j=0;j<4;j++)box(g,j===1?warm:ink,.025,.016,.009,x+j*.036*s,.497,.29)
 }
 const bars=batch(g,new T.BoxGeometry(),ink)
 for(let i=-22;i<=22;i++)bars.put(i*.016,.107,.154,.006,.003,.198)
 bars.end()
 function mug(root,x,y,z){
   const ceramic=solid(0xe1d9c5,.23)
   cyl(root,ceramic,.064,.102,x,y+.051,z,.043)
   cyl(root,solid(0x3b2416,.27),.058,.003,x,y+.103,z)
   mesh(root,new T.TorusGeometry(.032,.009,9,30),ceramic,x+.066,y+.054,z)
 }
 mug(g,-.188,.107,.126)
 for(let s=0;s<9;s++)mug(bar,-1.364+s*.313,2.197,.245)
 for(let i=0;i<3;i++){
   const x=.72+.263*i
   cyl(bar,solid([0x38312a,0x17191d,0x6d4c35][i]),.093,.217,x,1.121,.382)
   cyl(bar,metal,.096,.022,x,1.247,.382)
 }
 // Grinder with a translucent hopper and visible beans.
 box(bar,ink,.29,.362,.32,-.856,1.19,.339,.033,'espresso')
 cyl(bar,solid(0x452315),.167,.235,-.856,1.497,.345,.096)
 const clear=solid(0x8fadaf,.167,.22);clear.transparent=true;clear.opacity=.33
 cyl(bar,clear,.193,.277,-.856,1.51,.345,.11)
 cyl(bar,ink,.188,.021,-.856,1.656,.345)
 const stream=cyl(g,solid(0x692109,.14),.004,.17,-.188,.297,.128)
 stream.visible=false
 const glow=shine(bar,lights,0xffc47f,.32,4,.71,0,2.047,.33)
 return t=>{stream.visible=t>0&&t<3.2;glow.material.opacity=.33+.009*Math.sin(13*t)}
}
