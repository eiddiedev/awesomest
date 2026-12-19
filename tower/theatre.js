import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {batch,flat,group,panel,tex,seed,halo,gradient} from '../hq/geo.js'
import {rehearsal} from '../hq/impact.js'
import {makeShow} from './theatre-show.js'

// The stage shares its optical coordinate system with the original LED effects.
// The origin of the building remains the elevator threshold at floor height.
const PI=Math.PI, H=PI/2
const REAR=16, RISE=.17, HEIGHT=10*RISE, PITCH=1.06, START=-.33
const rampEnd=START+PITCH*10
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v))
const level=z=>clamp((z-START)/PITCH,0,10)*RISE
const layout={count:12,z:i=>START+(i+.5)*PITCH,height:i=>(i+.5)*RISE,x:i=>1.28+i*.66,yaw:x=>x*.012}
const gold=0xffca82,ice=0xb4cbff, blue=0x618cff
const floorHeight=(x,z)=>level(z+REAR)-HEIGHT
const tint=(color,roughness=.62,metalness=.13)=>new T.MeshStandardMaterial({color,roughness,metalness})

function install(root,materials,show){
  const glow=halo(),rng=seed(819)
  const batches=[]
  function collect(geo,mat,cast=false){
    const b=batch(root,geo,mat)
    batches.push({b,cast})
    return b.put
  }
  const cube=(mat,cast)=>collect(new T.BoxGeometry(),mat,cast)
  const surface=(name,x,y,color=0xffffff)=>materials?.[name]?.(x,y,color)||tint(color)
  const steel=cube(tint(0xffffff,.37,.39))
  const shell=cube(tint(0xffffff,.74,.08))
  const wall=cube(surface('walnut',.5,4))
  const stone=cube(surface('stone',3,3))
  const cloth=cube(surface('fabric',3,5))
  const lit=cube(flat(0xffffff))
  const cylinder=collect(new T.CylinderGeometry(1,1,1,10),tint(0xffffff,.37,.51))
  const lens=collect(new T.CylinderGeometry(1,1,1,18),flat(0xffffff))
  const soft=collect(new T.PlaneGeometry(),flat(0xffffff,{map:glow,transparent:true,blending:T.AdditiveBlending,opacity:.31,depthWrite:false}))
  const contact=collect(new T.PlaneGeometry(),flat(0x010104,{map:glow,transparent:true,depthWrite:false,opacity:.86}))
  const bloom=collect(new T.PlaneGeometry(),flat(0xffffff,{map:glow,transparent:true,blending:T.AdditiveBlending,opacity:.8,depthWrite:false}))
  const rounded=collect(new RoundedBoxGeometry(1,1,1,1,.126),tint(0xffffff,.5,.22))
  const bronze=0xbb8a54,black=0x191d25,carbon=0x282a34
  function rod(a,b,r,c,fn=cylinder){
    const u=new T.Vector3(...a),v=new T.Vector3(...b)
    const q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),v.clone().sub(u).normalize())
    const e=new T.Euler().setFromQuaternion(q),m=u.clone().lerp(v,.5)
    fn(m.x,m.y,m.z,r,u.distanceTo(v),r,c,e.x,e.y,e.z)
  }
  function screen(map,w,h,x,y,z,rx=0,ry=0){
    const o=panel(root,flat(0xffffff,{map}),w,h,x,y,z)
    o.rotation.set(rx,ry,0,'YXZ')
    return o
  }
  function legend(top,bottom,accent='#f1bd85'){
    return tex(640,232,(p,w,h)=>{
      p.fillStyle=gradient(p,0,0,w,h,'#151820','#07090e');p.fillRect(0,0,w,h)
      p.textBaseline='middle';p.textAlign='center'
      p.fillStyle=accent;p.font='600 42px Arial';p.fillText(top,w/2,58,w-46)
      p.fillStyle='#faf3e7';p.font='600 76px "PingFang SC",Arial,sans-serif';p.fillText(bottom,w/2,148,w-44)
    })
  }
  // Entrance. Only the central 1.96 × 2.55 m is left open at the rear.
  const back=12.44
  shell(0,HEIGHT+2.945,14.22,4.82,.21,3.8,0x211f24)
  shell(0,HEIGHT+2.735,16.078,4.91,.37,.16,black)
  for(const s of [-1,1]){
    stone(s*1.704,HEIGHT+1.3,16.12,1.448,2.60,.24,0x747179)
    wall(s*2.385,HEIGHT+1.52,14.26,.17,3.14,3.94,0xc3a891)
    steel(s*2.275,HEIGHT+.077,14.18,.056,.153,3.89,0x64564b)
    for(let i=0;i<22;i++){
      const z=12.52+i*.158
      steel(s*2.27,HEIGHT+1.506,z,.062,2.73,.034,0x68503d)
    }
    lit(s*2.189,HEIGHT+1.46,15.62,.033,2.79,.04,gold)
    soft(s*2.153,HEIGHT+1.46,15.62,.76,4.55,1,gold,0,-s*H)
    lit(s*1.78,HEIGHT+2.833,14.27,.045,.02,3.55,gold)
    // Full-height return wall behind each wing of the entry.
    shell(s*6.927,5.42,back,9.3,10.1,.276,0x201c23)
    for(let i=0;i<10;i++){
      const x=s*(2.66+.883*i)
      wall(x,4.927,12.25,.842,7.16,.137,0x977f6e)
      for(let k=0;k<5;k++)steel(x+.162*(k-2),4.885,12.143,.05,7.1,.092,0x634b39)
    }
    steel(s*2.24,HEIGHT+1.48,12.27,.18,2.96,.32,0x54463c)
    lit(s*2.138,HEIGHT+1.48,12.405,.024,2.92,.044,gold)
    soft(s*2.125,HEIGHT+1.48,12.267,.38,4.2,1,gold,0,-s*H)
    soft(s*2.18,HEIGHT+1.48,12.082,.51,4,1,gold,0,PI)
    shell(s*2.645,HEIGHT+1.38,11.976,.8,2.76,.19,0x1c1e26)
    steel(s*2.671,HEIGHT+1.172,11.859,.528,.044,.052,bronze)
  }
  // Over-door transoms and rear sound booth.
  shell(0,7.48,back,4.635,5.9,.35,0x1b1e2b)
  steel(0,HEIGHT+2.902,12.32,4.662,.186,.3,0x54463c)
  lit(0,HEIGHT+2.8,12.4,4.376,.025,.046,gold)
  screen(legend('08    /    EXIT','返回电梯'),1.64,.595,0,HEIGHT+2.463,12.129,0,PI)
  for(let i=-2;i<=2;i++){
    const x=i*1.91
    shell(x,6.78,11.895,1.938,2.846,.41,black)
    steel(x,6.806,11.652,1.825,2.316,.094,0x243040)
    shell(x,6.83,11.591,1.727,2.15,.04,0x0a111e)
    for(let k=0;k<6;k++)lit(x-.724+k*.139,5.856,11.561,.064,.026,.021,rng()>.3?0xff9b4f:ice)
  }
  // Continuous, traversable raked centre aisle and side aisles.
  const incline=-Math.atan(RISE/PITCH),length=Math.hypot(10*PITCH,HEIGHT)
  const carpet=surface('fabric',2,11,0x594e5a)
  carpet.roughness=.95
  const floorStrip=(x,w)=>{
    const o=panel(root,carpet,w,length,x,HEIGHT/2,(START+rampEnd)/2)
    o.rotation.x=-H+incline;o.receiveShadow=true
    for(const side of [-1,1]){
      steel(x+side*(w/2-.061),HEIGHT/2-.007,(START+rampEnd)/2,.026,.021,length,bronze,incline)
    }
  }
  floorStrip(0,1.93)
  for(const s of [-1,1])floorStrip(s*10.083,2.46)
  const rearFloor=panel(root,surface('fabric',15,6,0x564d54),22.8,16.025-rampEnd,0,HEIGHT,(16.025+rampEnd)/2)
  rearFloor.rotation.x=-H;rearFloor.receiveShadow=true
  const foreFloor=panel(root,surface('fabric',15,3,0x403c47),22.8,3.17,0,0,(START-3.50)/2)
  foreFloor.rotation.x=-H;foreFloor.receiveShadow=true
  shell(0,-.189,3.5,23,.295,25.25,0x10131d)
  // Seats use individual scrolled timbers, upholstered pads, footings,
  // a curved back panel and reading lights, all instanced by material.
  const upholstery=surface('fabric',1,1)
  upholstery.roughness=.92
  const cushion=collect(new RoundedBoxGeometry(1,1,1,1,.17),upholstery,true)
  const frame=collect(new RoundedBoxGeometry(1,1,1,1,.115),tint(0xffffff,.38,.18))
  const widths=[0x635561,0x605465,0x6e5a62,0x645c6b,0x686171]
  const atlas=tex(640,256,(p,w,h)=>{
    p.fillStyle='#1a1618';p.fillRect(0,0,w,h)
    p.textAlign='center';p.textBaseline='middle';p.fillStyle='#efc386';p.font='600 78px Arial'
    for(let i=0;i<10;i++)p.fillText(String.fromCharCode(65+i),64+128*(i%5),64+128*Math.floor(i/5))
  })
  const letters=[],indices=[],uv=[]
  for(let row=0;row<10;row++){
    const z=layout.z(row),base=layout.height(row)
    for(const s of [-1,1]){
      shell(s*4.91,base/2-.08,z,7.922,base+.16,PITCH,0x2a2631)
      // Bronze row marker recessed in each aisle edge; map a single atlas.
      const x0=s*.892,depth=.195
      const idx=letters.length/3,u=(row%5)/5,v=.5-.5*Math.floor(row/5)
      letters.push(x0,base+.252,z-s*depth/2,x0,base+.252,z+s*depth/2,x0,base+.421,z+s*depth/2,x0,base+.421,z-s*depth/2)
      indices.push(idx,idx+1,idx+2,idx,idx+2,idx+3);uv.push(u,v,u+.2,v,u+.2,v+.5,u,v+.5)
      for(let j=0;j<layout.count;j++){
        const x=s*layout.x(j),yaw=layout.yaw(x),color=widths[rng()*widths.length|0]
        // The first four centimetres of each insert sit inside the rigid shell.
        frame(x,base+.659,z+.236,.567,.676,.104,0x1e222c,.124,yaw)
        cushion(x,base+.697,z+.171,.55,.648,.139,color,.118,yaw)
        cushion(x,base+.955,z+.19,.503,.132,.149,color,.11,yaw)
        cushion(x,base+.448,z-.079,.539,.145,.495,color,-.057,yaw)
        steel(x,base+.355,z-.06,.522,.08,.424,carbon,0,yaw)
        steel(x,base+.204,z+.04,.146,.382,.112,black,0,yaw)
        steel(x,base+.025,z+.034,.377,.045,.31,carbon)
        contact(x,base+.006,z,.976,1,1,0xffffff,-H)
        // A short brushed accent delineates each seat in low light.
        steel(x+.036*yaw,base+.837,z+.316,.286,.014,.012,0x867461,.121,yaw)
        for(const d of [-1,1]){
          if(j>0&&d===-1)continue
          const ax=x+s*d*.33,edge=j===0&&d===-1||j===layout.count-1&&d===1
          steel(ax,base+.334,z+.042,.081,.582,.288,0x25222b)
          rounded(ax,base+.615,z-.007,.104,.071,.506,0x2d2a33)
          if(edge){
            steel(ax,base+.305,z,.109,.502,.385,0x38323a)
            lit(ax,base+.483,z+.201,.078,.017,.017,gold)
            soft(ax,base+.48,z+.213,.32,.35,1,gold)
          }
        }
      }
      for(let k=0;k<2;k++){
        const tz=z+(k-.5)*PITCH/2
        const y=level(tz)
        lit(s*.83,y+.009,tz,.15,.008,.037,0xffcc87,incline)
        soft(s*.82,y+.014,tz,.71,.55,1,0xffaa56,-H+incline)
        lit(s*9.13,y+.007,tz,.18,.004,.039,0xffcc87,incline)
      }
      contact(s*4.914,base+.002,z+.213,9.37,.525,1,0xffffff,-H)
    }
  }
  const signs=new T.BufferGeometry()
  signs.setAttribute('position',new T.Float32BufferAttribute(letters,3))
  signs.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  signs.setIndex(indices)
  root.add(new T.Mesh(signs,flat(0xffffff,{map:atlas,side:T.DoubleSide})))
  // Stage deck, public-address stack, acoustic back wall and lit risers.
  shell(0,4.793,-8.335,23.8,10.99,.563,0x11121c)
  shell(0,4.69,-8.036,15.85,6.37,.075,0x282734)
  shell(0,.462,-5.544,21.701,1.062,5.518,0x15171f)
  steel(0,.897,-2.768,21.735,.09,.052,carbon)
  lit(0,.929,-2.734,21.67,.023,.028,ice)
  soft(0,.883,-2.699,28,.379,1,blue)
  for(let k=0;k<4;k++){
    const z=-1.699-k*.313,h=(k+1)*.199
    shell(0,h*.5,z,2.88,h,.316,0x292935)
    steel(0,h-.025,z+.157,2.89,.05,.027,0x66534c)
    lit(0,h-.026,z+.174,2.739,.013,.009,gold)
  }
  for(const s of [-1,1]){
    for(let i=0;i<20;i++){
      const x=s*(7.996+i*.174)
      steel(x,4.86,-7.886,.098,7.676,.257,0x302e40,0,s*.268)
    }
    for(let j=0;j<5;j++){
      const x=s*(8.233+.55*j),c=j===1?0xffbd72:0x98b9ff
      lit(x,4.44,-7.71,.032,6.63,.021,c)
      soft(x,4.45,-7.691,.758,9.11,1,c)
    }
    for(let i=0;i<9;i++){
      const y=8.11-i*.302,x=s*9.795,z=-5.634-Math.pow(i/8,3)*.22
      rounded(x,y,z,.859,.296,.58,0x20212a,-.038*i,-s*.24)
      steel(x,y,z+.234,.783,.214,.221,0x070812,-.038*i,-s*.24)
    }
    for(let i=0;i<3;i++)rod([s*(9.54+i*.23),8.1,-5.68],[s*9.74,9.8,-5.86],.011,black)
    for(let i=0;i<2;i++){
      rounded(s*(3.83+i*3.2),1.138,-3.111,.744,.253,.357,black,-.179)
      steel(s*(3.83+i*3.2),1.245,-3.231,.629,.046,.148,0x2d3441,-.179)
    }
  }
  // Real lectern on the front-left of the stage. The speaker channel is
  // deliberately clear of the large central number during the countdown.
  const lectern=-4.94
  steel(lectern,1.042,-4.188,.769,.087,.602,carbon)
  steel(lectern,1.521,-4.188,.533,1.04,.318,0x1a2130)
  lit(lectern-.266,1.49,-4.016,.018,.846,.019,blue)
  steel(lectern,2.08,-4.188,.796,.093,.554,0x3e455a,-.175)
  for(const s of [-1,1]){
    rod([lectern+.283*s,2.113,-4.053],[lectern+.209*s,2.367,-4.129],.009,black)
    rod([lectern+.209*s,2.367,-4.129],[lectern+.118*s,2.407,-4.228],.013,black)
    rod([lectern+.159*s,2.391,-4.186],[lectern+.109*s,2.412,-4.239],.021,carbon)
  }
  const logo=tex(192,192,p=>{
    p.fillStyle='#151d30';p.fillRect(0,0,192,192);p.fillStyle='#e3eeff';p.scale(8,8)
    p.fill(new Path2D('M2 3h12v5H7v9H2zM9 10h13v5h-8v6H9Z'))
  })
  screen(logo,.322,.322,lectern,1.784,-4.024)
  // Wraparound acoustic gallery. The upper rail and light cove continue
  // along both sides of the hall and behind the projection booth.
  for(const s of [-1,1]){
    shell(11.507*s,4.96,2.02,.364,10.47,21.33,0x252332)
    for(let i=0;i<15;i++){
      const z=-7.455+1.373*i,x=s*11.164
      const a=s*(i%2?.127:-.127)
      cloth(x,4.81,z,.145,9.75,1.46,i%2?0x5b4f56:0x5a505e,0,a)
      if(i%3===0){
        for(let j=0;j<7;j++)wall(x-.197*s,4.91,z-.54+j*.174,.214,9.59,.078,0xac8e7c,0,s*.26)
        lit(s*10.796,4.83,z-.044,.032,8.42,.046,0xedaf70)
        soft(s*10.758,4.85,z-.044,.88,10.71,1,0xffa65e,0,-s*H)
      }
      const height=level(z)+.225
      shell(s*10.964,height,z,.207,.354,1.386,black,incline)
      lit(s*10.825,height+.05,z,.032,.032,1.35,0xc4875a,incline)
    }
    shell(10.46*s,5.071,3.007,1.66,.485,18.527,black)
    steel(9.58*s,5.167,3.007,.2,.325,18.576,0x6e5a4a)
    lit(9.478*s,5.204,3.007,.022,.05,18.49,0xffcc83)
    soft(s*9.458,5.203,2.91,27.5,.577,1,0xffbc70,0,-s*H)
    for(let k=0;k<38;k++){
      const z=-6.033+k*.49
      steel(9.652*s,5.787,z,.047,.951,.047,carbon)
    }
    for(let j=0;j<3;j++)rod([s*9.631,5.535+j*.336,-6.108],[s*9.631,5.535+j*.336,12.34],.026,bronze)
    for(let i=0;i<6;i++){
      const z=-4.41+i*2.925
      lens(10.282*s,4.82,z,.098,.021,.098,gold)
      soft(10.273*s,4.791,z,1.135,1.135,1,0xfbb275,-H)
      soft(10.128*s,level(z)+.012,z,2.373,2.74,1,0xea994f,-H+incline)
    }
  }
  shell(0,5.122,11.967,21.774,.45,.467,black)
  lit(0,5.19,11.721,19.116,.052,.033,gold)
  shell(0,10.128,1.911,24.03,.31,21.741,0x171829)
  for(let i=0;i<35;i++){
    const z=-7.79+i*.587
    steel(0,9.836,z,22.87,.236,.104,0x282a36)
    if(i%3===2){
      for(const s of [-1,1]){
        const x=(i*.056+4.91)*s
        lit(x,9.707,z,7.065,.024,.042,0x958577)
      }
    }
  }
  for(const [y,z] of [[8.972,-7.088],[8.616,-4.921],[9.115,2.174],[9.115,8.468]]){
    for(const a of [0,.292])for(const b of [-.14,.14])rod([-11.257,y+a,z+b],[11.257,y+a,z+b],.032,0x383b4e)
    for(let i=0;i<68;i++){
      const x=-11.246+i*.329
      rod([x,y+.29*(i%2),z+.14],[x+.329,y+.29*((i+1)%2),z+.14],.017,0x414655)
      if(i%4===0)rod([x,y,z-.147],[x,y,z+.147],.019,carbon)
      if(i%11===0)rod([x,y+.271,z],[x,10,z],.03,carbon)
    }
  }
  for(let i=0;i<29;i++){
    const x=(i-14)*.694,c=i%3?0xf1b977:0xa1c5ff
    steel(x,8.748,-7.006,.454,.249,.247,black)
    lit(x,8.686,-6.874,.275,.079,.028,c)
    soft(x,8.692,-6.851,1.027,.752,1,c)
    bloom(x,8.677,-6.842,.52,.19,1,c)
  }
  for(const [x,y,z,X,Y,Z,,,color] of show.lamps){
    const dir=new T.Vector3(X-x,Y-y,Z-z).normalize()
    const at=d=>[x+dir.x*d,y+dir.y*d,z+dir.z*d]
    const side=y<2?-1:1
    steel(x,y+side*.324,z,.354,.22,.286,black)
    rod(at(-.383),at(-.062),.174,0x262839)
    rod(at(-.061),at(-.01),.186,0x414455)
    rod(at(-.01),at(.007),.136,color,lens)
    soft(x,y,z+.174,2.52,2.5,1,color)
    bloom(x,y,z+.188,.727,.638,1,color)
    bloom(x,y,z+.198,2.33,.028,1,color)
    lit(x,y,z+.15,.104,.072,.048,0xf8fcff)
  }

  // Back-of-house show controller. The only illuminated touch surface
  // in the entry cross-aisle, placed away from the centre sight line.
  const x=1.51,z=11.659
  steel(x,HEIGHT+.035,z,.64,.07,.536,black)
  steel(x,HEIGHT+.514,z,.338,.978,.285,0x383740)
  wall(x,HEIGHT+.56,z+.155,.295,.92,.036,0x9a7963)
  rounded(x,HEIGHT+1.057,z,.695,.094,.492,0x242936,.378)
  const consoleMap=tex(672,432,(p,w,h)=>{
    p.fillStyle='#071526';p.fillRect(0,0,w,h)
    p.fillStyle='#87ffe2';p.font='bold 29px Arial';p.fillText('08    /    SHOW CONTROL',34,55)
    p.fillStyle='#eef4fe';p.font='600 79px "PingFang SC", Arial, sans-serif';p.fillText('开发布会',34,181)
    p.fillStyle='#829eb1';p.font='500 31px Arial';p.fillText('彩排模式',36,241)
    p.fillStyle='#81efd4';p.beginPath();p.roundRect(36,298,600,98,15);p.fill()
    p.fillStyle='#102534';p.font='600 40px Arial';p.textAlign='center';p.fillText('▶     开 始',336,363)
  })
  screen(consoleMap,.626,.42,x,HEIGHT+1.107,z+.019,-H+.378)
  lit(x,HEIGHT+.926,z+.249,.432,.013,.015,0x8ff5dc)
  contact(x,HEIGHT+.005,z,1.14,.94,1,0xffffff,-H)
  for(const {b,cast} of batches){
    const o=b.end();if(!o)continue
    o.castShadow=cast;o.receiveShadow=cast
  }
}

export function theatre({state,materials}={}){
  const scene=new T.Scene()
  scene.background=new T.Color(0x080b13)
  scene.environmentIntensity=.14
  scene.fog=new T.FogExp2(0x101827,.014)
  const root=group(scene,0,-HEIGHT,-REAR)
  const show=makeShow(root,layout,state||{})
  install(root,materials,show)
  const hemi=new T.HemisphereLight(0xd3e1ff,0x624235,1.05)
  const key=new T.DirectionalLight(0xf5d9c0,1.38)
  key.position.set(4,10,-3.1);key.target.position.set(0,.3,1)
  key.castShadow=true
  key.shadow.mapSize.set(1024,1024)
  Object.assign(key.shadow.camera,{left:-11,right:11,top:11,bottom:-11,near:.1,far:32})
  key.shadow.bias=-.00024;key.shadow.normalBias=.024
  root.add(hemi,key,key.target)
  const spill=new T.PointLight(0x638bff,173,23,2)
  spill.position.set(0,4.22,-6.37);root.add(spill)
  const rim=new T.PointLight(0xffbe80,12.7,7.4,2)
  rim.position.set(.1,4.124,13.836);root.add(rim)
  const brush=new T.PointLight(0xecd2a4,9,7.5,2)
  brush.position.set(-4.905,4.794,-2.42);root.add(brush)
  let time=0,summary=null
  function lights({fire,flash,live,style}){
    const quiet=style==='quiet',social=style==='social',opening=style==='promo'
    hemi.intensity=opening?.38:quiet?.34:live?.599:1.05
    key.intensity=opening?.47:quiet?.41:live?.71:1.38
    spill.intensity=(opening?247:quiet?115:live?198:151)+fire*117+flash*569
    const cold=1-fire
    spill.color.setRGB(.12+.87*fire+(social?.26:0)*cold,.235+.064*fire+(quiet?.47:0)*cold,1.-.928*fire)
    rim.intensity=live?3.16:12.7
  }
  function update(t,dt,company){
    time=t
    if(!show.playing)lights(show.tick(-1,t,undefined,false,company))
  }
  // The title camera is not a rehearsal. It can run indefinitely without
  // either computing the result or consuming the first frame of a launch.
  function promo(t){
    summary=null
    lights(show.promo(t))
    const aspect=(globalThis.innerWidth||1920)/(globalThis.innerHeight||1080)
    const wide=T.MathUtils.smoothstep(aspect,.72,1.57)
    const x=-.48-7.32*wide+.34*Math.sin(t*.17)
    const z=11.04+.22*Math.cos(t*.19)
    const fov=2*Math.atan(.79/clamp(aspect,1.39,2.15))*180/PI
    // Aim to the left of screen centre. The LED sits at 73% of landscape
    // width, recentering in portrait so the name stays entirely visible.
    const turn=Math.atan2(-x,z+8)-Math.atan(.46*wide*Math.tan(fov*PI/360)*aspect)
    return {
      eye:[x,5.48-HEIGHT+.09*Math.sin(t*.23),z-REAR],
      look:[x+(z+8)*Math.tan(turn),3.01-HEIGHT+.07*Math.sin(.25*t),-8-REAR],
      fov
    }
  }
  function cinematic(t,overrideSummary){
    if(t<0||t>=show.duration){
      summary=null;lights(show.tick(-1,time));return null
    }
    // Share one launch snapshot with audio. In particular a slider change
    // or another supplied result mid-show must not alter the final score.
    summary??=overrideSummary?structuredClone(overrideSummary):rehearsal(state)
    const frame=show.tick(t,time,summary)
    lights(frame)
    const aspect=(globalThis.innerWidth||1920)/(globalThis.innerHeight||1080)
    return {
      eye:[0,4.32-HEIGHT,12.02-REAR],
      look:[0,3.39-HEIGHT,-8-REAR],
      fov:38+15*(1-T.MathUtils.smoothstep(aspect,.64,1.51)),
      caption:frame.caption,summary
    }
  }
  update(0)
  return {
    scene,update,cinematic,promo,
    bounds:[-10.46,10.46,-18.394,-.30],
    obstacles:[
      [-11,-1.837,-4.227,-.29],[1.837,11,-4.227,-.29],
      [-9.225,-.621,-16.473,-5.433],[.621,9.225,-16.473,-5.433],
      [.872,2.148,-4.894,-3.814],[-1.752,1.752,-18.74,-17.232]
    ],
    action:{name:'开发布会',point:[1.51,1.127,-4.294],range:2.16},
    height:floorHeight
  }
}
