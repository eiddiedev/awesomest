import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {add,box,mesh,panel,cyl,solid,flat,half,group,ball,rod,tex,seed,gradient,contact,halo,shine,batch} from '../hq/geo.js'
import {keyboard,handset,cup,notepad,base,deskLamp} from '../hq/office.js'
import {monitors,silk,glyph} from '../hq/displays.js'
import {info} from '../hq/model.js'

export const metal=solid(0xbc925f,.28,.84),ink=solid(0x22272c,.42,.57),chrome=solid(0xbfc7cd,.21,.89)
export const warm=flat(new T.Color(3.35,1.86,.73))
const type=' "Helvetica Neue", "PingFang SC", sans-serif'
export function label(root,txt,w,h,x,y,z,color='#ffe6be',weight=500){
 const map=tex(Math.round(256*w/h),256,(p,W,H)=>{
   p.font=weight+' 187px '+type;p.textAlign='center';p.textBaseline='middle';p.fillStyle=color;p.fillText(txt,W/2,H*.525,W*.974)
 })
 return panel(root,flat(0xffffff,{map,transparent:true,depthWrite:false}),w,h,x,y,z)
}
function terminal(state){
 const backdrop=silk()
 const screen=tex(2432,932,(p,w,h)=>{
   p.drawImage(backdrop,0,0,w,h)
   function text(s,x,y,size,bold=500,color='#edf8fc'){
    p.font=bold+' '+size+'px'+type;p.fillStyle=color;p.fillText(s,x,y)
   }
   p.fillStyle='#0c1521b0';p.fillRect(0,0,w,61)
   text('◩   FOLD   /   Studio',47,42,28,650)
   text('文件         编辑         窗口         视图',395,42,25)
   text('SAN FRANCISCO       17:42     ◔',1980,42,25,600)
   text('●    LIVE TRAINING     /     02',172,228,32,600,'#83e8c9')
   text(state.model,160,418,159,660)
   text('Transformer    ·    640 GPU    ·    40.0%',173,514,40,470,'#adbfcc')
   p.fillStyle='#ffffff31';p.fillRect(172,591,850,5)
   p.fillStyle='#98f5cd';p.fillRect(172,591,340,5)
   p.fillStyle='#061019cf';p.beginPath();p.roundRect(1300,153,961,532,28);p.fill()
   text('Loss',1360,234,46,560);text('1.632',2014,234,42,600,'#b4f8e0')
   for(let j=0;j<5;j++){
    p.fillStyle='#afc8ff24';p.fillRect(1370,316+66*j,799,1.4)
    text(['2.6','2.3','2.0','1.7','1.4'][j],2182,323+66*j,20,500,'#99aabc')
   }
   let rand=seed(235)
   p.beginPath()
   for(let j=0;j<600;j++){
     const x=1370+j*1.33,y=309+226*(1-Math.exp(-j/191))+Math.sin(j*.054)*5+(rand()-.5)*32
     if(j===0)p.moveTo(x,y);else p.lineTo(x,y)
   }
   p.lineWidth=3;p.strokeStyle='#97f2d2';p.stroke()
   p.lineTo(2169,581);p.lineTo(1370,581);p.fillStyle=gradient(p,0,300,0,583,'#64ead577','#64ead505');p.fill()
   text('0         2k           4k           6k            8k           10k           12k           14k           16k',1371,623,21,500,'#a3b2c4')
   p.beginPath();p.roundRect(700,761,1032,139,35);p.fillStyle='#425564b0';p.fill()
   for(let i=0;i<8;i++)glyph(p,i,726+i*125,781,99,1)
 })
 screen.anisotropy=8
 return screen
}
function curved(g,mat,w,h,r,x,y,z){
 const geo=new T.PlaneGeometry(w,h,72,1),p=geo.attributes.position
 for(let i=0;i<p.count;i++){
  const a=p.getX(i)/r
  p.setXYZ(i,Math.sin(a)*r,p.getY(i),(1-Math.cos(a))*r)
 }
 geo.computeVertexNormals()
 return mesh(g,geo,mat,x,y,z)
}
function screen(root,state){
 const g=group(root,0,0,-.274,'desktop')
 const casing=solid(0x303337,.36,.7)
 box(g,casing,.438,.018,.236,0,.014,.078,.009)
 box(g,chrome,.394,.005,.225,0,.006,.074,.001)
 box(g,casing,.102,.394,.068,0,.21,-.065,.025)
 cyl(g,ink,.049,.109,0,.34,-.049,.049,30).rotation.z=half
 const b=batch(g,new T.BoxGeometry(),casing)
 const width=1.497,H=.584,R=1.71
 for(let i=0;i<72;i++){
   const a=(i-35.5)*width/(72*R)
   b.put(Math.sin(a)*R,.4,(1-Math.cos(a))*R,width/72+.00062,H,.035,null,0,-a)
 }
 b.end()
 curved(g,flat(0x090a0c),width-.004,H-.006,R,0,.4,.019)
 const o=curved(g,flat(0xffffff,{map:terminal(state)}),width-.024,H-.024,R,0,.402,.022)
 o.userData.wide=true
 box(g,ink,.231,.038,.059,0,.691,.01,.016)
 ball(g,solid(0x102038,.15,.77),.011,.011,.007,0,.692,.039)
 ball(g,flat(0x6fe7c5),.003,.003,.002,.034,.692,.04)
 // Woven power and USB-C lines disappear into the desk grommets.
 for(const k of [-1,1]){
  const path=new T.CatmullRomCurve3([[.042*k,.311,-.055],[.117*k,.245,-.139],[.12*k,.065,-.162],[.094*k,0,-.14]].map(q=>new T.Vector3(...q)))
  mesh(g,new T.TubeGeometry(path,25,.004,7,false),ink)
  cyl(g,ink,.032,.003,.096*k,.002,-.141)
 }
 for(const k of [-1,1]){
   const sp=group(root,k<0?-1.253:.947,.014,k<0?.106:-.244)
   sp.rotation.y=-k*.25
   box(sp,ink,.159,.267,.151,0,.134,0,.018)
   box(sp,metal,.14,.006,.136,0,.004,0,.002)
   for(const [y,r] of [[.095,.062],[.21,.028]]){
    cyl(sp,solid(0x171a1c),r,.014,0,y,.082).rotation.x=half
    mesh(sp,new T.TorusGeometry(r,.0033,8,42),chrome,0,y,.091)
    ball(sp,ink,r*.56,r*.56,r*.237,0,y,.09)
   }
 }
}
function executiveChair(room,materials,x,z){
 const g=group(room,x,0,z,'sit')
 const hide=materials.leather(1,1,0x6c625b);hide.roughness=.87
 const arm=solid(0x524438,.29,.65)
 cyl(g,chrome,.034,.365,0,.252,0)
 cyl(g,ink,.055,.15,0,.148,0)
 for(let j=0;j<5;j++){
   const a=j*1.25664,l=group(g);l.rotation.y=a
   rod(l,chrome,.025,[0,.144,0],[.331,.079,0])
   cyl(l,ink,.043,.067,.33,.045,0).rotation.x=half
 }
 box(g,ink,.462,.079,.432,0,.394,0,.035)
 box(g,hide,.581,.121,.543,0,.486,.013,.058)
 const back=group(g,0,.873,.276);back.rotation.x=.162
 box(back,arm,.571,.876,.102,0,0,0,.051)
 box(back,hide,.562,.865,.127,0,.001,-.025,.06)
 for(let i=0;i<9;i++)box(back,hide,.55,.079,.103,0,i*.08-.318,-.062,.039)
 box(back,hide,.55,.16,.149,0,.365,-.067,.066)
 for(const k of [-1,1]){
  const x=k*.309
  for(const f of [-1,1])rod(g,arm,.018,[x,.429,f*.156],[x,.704,f*.21])
  box(g,hide,.068,.052,.459,x,.704,0,.025)
 }
 return g
}
export function desk(scene,materials,state,map){
 const area=group(scene,-1.05,0,-9.25)
 const {phone}=monitors(state)
 const surface=group(area,0,.795,0)
 const walnut=materials.walnut(1.25,.76,0xcfb9a4)
 walnut.roughness=.925
 box(area,walnut,3.51,.084,1.371,0,.752,0,.031,'sit')
 box(area,metal,3.477,.011,1.338,0,.708,0,.005)
 box(area,ink,3.352,.047,1.223,0,.685,0,.014)
 const front=materials.walnut(1.1,1,0x9b918b)
 box(area,front,2.971,.52,.089,0,.406,-.478,.021)
 for(const d of [-1,1]){
  box(area,ink,.54,.101,.98,d*1.33,.053,-.014,.028)
  box(area,front,.629,.592,1.06,d*1.33,.364,-.014,.034)
  for(let j=0;j<3;j++){
    box(area,walnut,.576,.178,.03,d*1.33,.178+j*.188,.526,.011)
    box(area,metal,.225,.009,.021,d*1.33,.239+j*.188,.55,.004)
  }
  box(area,metal,.628,.011,1.058,d*1.33,.086,-.014,.005)
  base(area,1.33*d,.006,0,.643,1.068,.02)
 }
 const flutes=batch(area,new T.BoxGeometry(),front)
 for(let i=0;i<122;i++)flutes.put(-1.511+i*.025,.39,-.554,.014,.56,.022)
 flutes.end()
 const leather=materials.leather(1.4,1,0x433833)
 box(surface,leather,1.49,.012,.614,0,.007,.291,.006)
 screen(surface,state)
 const set=group(surface,0,.008,-.021);set.scale.setScalar(.241)
 keyboard(set);base(set,-.145,.03,1.41,2,.718,.03)
 base(set,1.22,.025,1.457,.38,.58,1)
 const book=group(surface,-.52,.003,.036);book.scale.setScalar(.268)
 notepad(book,map)
 const mug=group(surface,.291,0,.046);mug.scale.setScalar(.254);cup(mug,map)
 const tel=group(surface,.353,0,-.08);tel.scale.setScalar(.237)
 const handsetScreen=handset(tel,map,phone)
 base(surface,.77,.014,.123,.162,.163,1)
 base(surface,0,.01,-.21,.470,.241,.016)
 // A pair of engraved pen rests and the desk nameplate facing visitors.
 const plaque=group(surface,0,.069,-.59);plaque.rotation.y=Math.PI
 box(plaque,ink,.536,.129,.041,0,0,0,.009)
 box(plaque,metal,.55,.012,.082,0,-.061,0,.004)
 label(plaque,'CHIEF EXECUTIVE',.425,.039,0,.002,.022)
 for(let i=0;i<3;i++)box(surface,[ink,walnut,metal][i],.288,.035,.386,1.349,i*.037+.021,.173,.012).rotation.y=-.194+i*.024
 const lamp=group(surface,-2.497,0,-.216,'lamp')
 lamp.scale.setScalar(.317)
 const toggle=deskLamp(lamp,map)
 lamp.traverse(l=>{if(l.isLight){l.intensity*=.24;l.distance*=.55}})
 const chair=executiveChair(area,materials,0,1.132)
 contact(area,map,0,1.124,1.6,1.41,.86)
 return {chair,toggle,handsetScreen,meter:telemetry(surface)}
}
// Second panel on a pivot mount. The model index lives on the physical dry-erase board.
function telemetry(root){
 const g=group(root,-1.027,.012,-.137,'desktop')
 g.rotation.y=.449
 const body=solid(0x202021,.41,.65)
 box(g,body,.291,.019,.193,0,.005,-.029,.009)
 box(g,chrome,.071,.46,.039,0,.241,-.061,.014)
 cyl(g,body,.081,.086,0,.394,-.036).rotation.x=half
 box(g,body,.407,.704,.038,0,.415,0,.014)
 const vents=batch(g,new T.BoxGeometry(),ink)
 for(let i=-14;i<15;i++)vents.put(.012*i,.64,-.021,.006,.105,.004)
 vents.end()
 const data=tex(780,1376,(p,w,h)=>{
  p.fillStyle=gradient(p,0,0,w,h,'#0c141c','#101921','#081722');p.fillRect(0,0,w,h)
  function put(value,x,y,n,color='#f8fff9',weight=530){
   p.font=weight+' '+n+'px '+type;p.fillStyle=color;p.fillText(value,x,y)
  }
  const light='#71f4ce',dim='#8da2b8',gold='#efbf70',rand=seed(82)
  put('◩   FOLD   /   Compute',42,66,31);put('●    B3',619,65,27,light)
  put('GPU CLUSTER',43,174,28,dim)
  put('1,024',38,289,110);put('ONLINE',347,284,30,light)
  for(let j=0;j<32;j++)for(let i=0;i<32;i++){
   p.fillStyle=j<20?light:'#6a98dc'
   p.globalAlpha=.24+.7*rand()
   p.fillRect(44+i*21.6,349+j*14.88,17,10.6)
  }
  p.globalAlpha=1
  put('■    TRAINING    640',42,895,28,light)
  put('■    INFERENCE    384',409,895,28,'#7aa9fa')
  put('LOAD   /   60 SEC',42,1022,25,dim)
  put('92.4 %',567,1022,43,gold,620)
  for(let i=0;i<110;i++){
   const v=82+33*Math.sin(i/7)+rand()*57
   p.fillStyle=i>92?'#a16a36':gold;p.fillRect(46+6.24*i,1229-v,4.2,v)
  }
  put('FOLD   /   WEST - 01',42,1322,25,dim)
  put('RUNNING',574,1322,24,light)
 })
 panel(g,flat(0xffffff,{map:data}),.39,.688,0,.415,.0202)
 const band=panel(g,flat(0xbcfff2,{transparent:true,opacity:.27,depthWrite:false}),.35,.005,0,.41,.0209)
 return t=>band.position.y=.585-(t*.104% .233)
}
