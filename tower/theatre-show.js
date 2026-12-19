// Fixed viewpoint show. All cue times are absolute, so scrubbing / leaving
// early never writes to the operating simulation, even for a single frame.
import * as T from 'three'
import {panel,group,tex,seed} from '../hq/geo.js'
import {audience,vertex,screenGLSL,floorGLSL} from '../hq/auditorium.js'
import {cue,peak,run,margin,goldMargin,verdict,decisiveFactor,points} from './cues.js'

const ease=(a,b,t)=>T.MathUtils.smoothstep(t,a,b)
const choice=(data,key,def)=>String(data?.[key]||def)
const channels={hall:'现场发布会',social:'X 直播发布',quiet:'官网静默上线'}
const rival=s=>s.board?.find(v=>!v.player)?.name||''
const opponent=s=>'原榜首 '+rival(s)+'  ·  '+points(s.leader)+' 分'
const reason=s=>s.parts&&s.board?.some(v=>!v.player&&v.parts)
  ?decisiveFactor(s).replace(/^彩排完成　·　/,'')
  :'智能 '+points(s.intelligence)+'　/　定价 $'+s.price+'　/　正面舆情 '+s.sentiment+'%'

function type(map,state,[phase,num,word],fit,summary){
  const quick=summary?.quick,channel=quick?channels[summary.channel]||channels.hall:''
  const model=quick?choice(summary,'name','CHAIR-2'):choice(state,'model','CHAIR-2')
  const company=quick?choice(summary,'company',summary.org||'折叠智能'):choice(state,'company','折叠智能')
  const accent=!quick?'#bddaff':summary.channel==='social'?'#ffd1f7':summary.channel==='quiet'?'#b2ffee':'#cce1ff'
  map.draw((p,w,h)=>{
    p.clearRect(0,0,w,h)
    // Undo the LED shader's horizontal fit for type, keeping portrait
    // letters square while restricting the layout to the visible width.
    p.translate(w/2,0);p.scale(1/fit,1);p.translate(-w/2,0)
    p.textAlign='center';p.textBaseline='middle'
    p.shadowColor=phase==='burst'?'#ffbf5b':'#457aff'
    const gold=phase==='burst'
    const frost=p.createLinearGradient(0,130,0,414)
    frost.addColorStop(0,'#fff');frost.addColorStop(.55,gold?'#fff8e0':'#ecf3ff');frost.addColorStop(1,gold?'#ffc57e':'#94bcff')
    const span=w*fit*.87
    const label=(str,y,size,weight,color,max=1300,glow=16,x=w/2)=>{
      const font=n=>weight+' '+n+'px "Helvetica Neue", Arial, "PingFang SC", "Microsoft YaHei", sans-serif'
      p.fillStyle=color;p.font=font(size)
      const available=Math.min(max,span)
      const width=p.measureText(str).width
      if(width>available)p.font=font(size*available/width)
      p.shadowBlur=glow;p.fillText(str,x,y)
    }
    const band=(y,height,width=span)=>{
      p.shadowBlur=0;p.fillStyle='#060f2ba8'
      p.fillRect((w-width)/2,y,width,height)
    }
    switch(phase){
      case 'standby':
      case 'premiere':
        if(quick){
          label(company+'    /    '+channel,108,56,630,accent,1130)
          label(model,297,224,720,frost,1210,25)
          band(448,96,Math.min(span,1080))
          label(opponent(summary),500,58,640,'#f1f5ff',Math.min(span*.96,1020),8)
        }else{
          label(company,117,50,610,'#bdd8ff',920)
          label(model,306,218,710,frost,1210,23)
          label(phase==='standby'?'S A N    F R A N C I S C O     /     0 8':'W O R L D    P R E M I E R E',527,31,540,'#e5f0ff',1100,9)
        }
        break
      case 'promo':
        label('S A N    F R A N C I S C O',121,39,620,'#c5dbff',930,15)
        label('CHAIR-2',310,247,750,frost,1240,30)
        label('W O R L D    P R E M I E R E',517,32,620,'#e5edff',900,11)
        break
      case 'factors':{
        label(model+'    /    '+(channel||'发布评测'),88,54,660,'#f0f5ff',1140)
        const col=span/3
        const values=[['智能指数',points(summary.intelligence)],['API 定价','$'+summary.price],['正面舆情',summary.sentiment+'%']]
        for(let i=0;i<3;i++){
          const x=w/2+col*(i-1)
          label(values[i][0],207,55,620,accent,col*.9,9,x)
          label(values[i][1],333,145,710,frost,col*.89,20,x)
        }
        band(447,99)
        label('满意度 '+summary.users+'   /   信用 '+summary.trust+'   /   热度 '+summary.heat,500,50,590,'#e4f1ff',span*.95,6)
        break
      }
      case 'count':
        label('瘫坐指数即将揭晓',109,57,620,'#dbeaff')
        label(num,341,337,700,frost,900,35)
        if(quick)label(opponent(summary),532,51,610,'#edf5ff',1120,10)
        break
      case 'score':case 'burst':case 'result':
        label('瘫坐指数    /    '+(quick?opponent(summary):'原榜首 '+points(summary.leader)),85,55,620,'#f8f9ff',quick?1280:1050,12)
        label(points(num),292,gold?334:297,730,frost,1230,31)
        if(word){
          p.shadowColor='#101628'
          const width=Math.min(span,gold?1050:word.length>5?692:530)
          band(436,126,width)
          label(word,506,gold?77:96,860,quick&&phase==='result'&&num<summary.leader?'#ffc5c5':'#ffffee',width-50,19)
        }else label(model,511,50,640,'#dfeaff',880)
        break
      case 'end':
        label((quick?model+'    /    ':'')+'瘫坐指数    /    '+(summary.tied?'并列':'')+'第 '+summary.rank+' 名',80,57,640,quick?accent:'#cbddff')
        label(points(num),231,224,720,frost)
        label(word,389,78,670,'#fff')
        band(456,102)
        label(quick?reason(summary):'智能 '+points(summary.intelligence)+'   /   定价 $'+summary.price+'   /   正面舆情 '+summary.sentiment+'%',511,52,610,'#eff5ff',span*.95,8)
        break
    }
  })
}

// Instanced beam cones: each beam is an oriented sheet with feathered
// edges. The y coordinate interpolates between the fixture and its target.
function beams(root,uniforms){
  const geo=new T.PlaneGeometry(1,1)
  geo.translate(0,.5,0)
  const specs=[]
  for(const side of [-1,1]){
    for(let j=0;j<6;j++){
      const x=side*(2.72+1.375*j)
      specs.push([x,8.10,-4.68,side*(7.54+.57*j),1.04,-5.62,3.56,j+.41,[0x92abff,0x829aff,0xd3b5ff,0x93beff,0xf4d8af,0xb6adff][j]])
    }
    for(let j=0;j<5;j++){
      const x=side*(7.96+.574*j)
      specs.push([x,1.38,-4.49,side*(7.18+.89*j),8.32,-6.23,2.48,j+9,[0x88a7ff,0x6c97ff,0x829bff,0xc6a2ff,0xffd291][j]])
    }
    for(let j=0;j<3;j++){
      specs.push([side*9.56,8.66,-.88+j*3.69,side*7.77,.36,j*3.73,3.8,j+15,0x7d96e5])
    }
  }
  const attr=(key,n,data)=>geo.setAttribute(key,new T.InstancedBufferAttribute(new Float32Array(data),n))
  attr('source',3,specs.flatMap(s=>s.slice(0,3)));attr('target',3,specs.flatMap(s=>s.slice(3,6)))
  attr('meta',2,specs.flatMap(s=>s.slice(6,8)))
  const mat=new T.ShaderMaterial({
    uniforms,transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,
    vertexShader:`
    uniform float now,sweep;
    attribute vec3 source,target;
    attribute vec2 meta;
    varying vec2 st;
    varying vec3 tint;
    varying float weight;
    void main(){
      float phase=meta.y, s=position.y;
      vec3 aim=target;
      float shape=sin(now*1.38+phase*.63);
      aim.x+=sign(aim.x)*sweep*(shape*2.8-2.);
      aim.z+=sweep*1.05*cos(now*1.22+phase*.78);
      vec3 p=mix(source,aim,s);
      vec3 side=normalize(cross(aim-source,cameraPosition-modelMatrix[3].xyz-p));
      p+=side*position.x*meta.x*(.063+.937*s);
      st=uv;tint=instanceColor;
      weight=(phase>14.? .18 : .72+.28*shape);
      gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
    }`,
    fragmentShader:`
    uniform float fire,sweep,flash;
    uniform vec3 wash;
    varying vec2 st;
    varying vec3 tint;
    varying float weight;
    void main(){
      float d=2.*abs(st.x-.5);
      float cone=pow(1.-st.y,1.34)*(1.-smoothstep(.08,1.,d));
      vec3 col=mix(tint+wash*tint.b,vec3(1.,.51,.16),fire);
      float density=(.12+.33*sweep+.31*flash)*weight*cone*(.63+exp(-13.*d*d));
      gl_FragColor=vec4(col,density);
      #include <colorspace_fragment>
    }`
  })
  mat.forceSinglePass=true
  const o=new T.InstancedMesh(geo,mat,specs.length)
  specs.forEach((s,i)=>o.setColorAt(i,new T.Color(s[8])))
  o.frustumCulled=false;o.raycast=()=>{};root.add(o)
  return specs
}

// Short camera flashes among the seats. In the title view these are sparse,
// in the live show a new score prompts a wave of cameras across the room.
function cameras(root,layout,uniforms){
  const geo=new T.PlaneGeometry(.6,.6)
  const mat=new T.ShaderMaterial({
    uniforms,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`
      uniform float now,shutters;
      varying vec2 p;
      varying float power;
      void main(){
        vec3 loc=instanceMatrix[3].xyz;
        float phase=loc.x*26.61+loc.z*49.17;
        float period=3.4+2.7*(.5+.5*cos(phase));
        float elapsed=mod(now+phase,period);
        power=exp(-elapsed*21.)*shutters;
        vec4 lamp=modelViewMatrix*vec4(loc,1.);
        lamp.xy+=position.xy*vec2(1.52,.69);
        gl_Position=projectionMatrix*lamp;
        p=uv*2.-1.;
      }`,
    fragmentShader:`
      varying vec2 p;
      varying float power;
      void main(){
        float r=length(p*vec2(2.23,1.));
        float spark=2.*exp(-r*13.)+.31*exp(-r*4.);
        spark+=exp(-abs(p.y)*47.)*max(0.,1.-abs(p.x))*.42;
        gl_FragColor=vec4(.71,.88,1.,power*spark);
        #include <colorspace_fragment>
      }`
  })
  const rng=seed(872),count=6
  const o=new T.InstancedMesh(geo,mat,count*10)
  const matrix=new T.Matrix4()
  for(let row=0;row<10;row++){
    for(let i=0;i<count;i++){
      const col=Math.floor((i%3+rng())*layout.count/3)
      matrix.makeTranslation((i<3?-1:1)*(layout.x(col)+.24),layout.height(row)+1.26+.17*rng(),layout.z(row)+.09)
      o.setMatrixAt(row*count+i,matrix)
    }
  }
  o.visible=false;o.frustumCulled=false;root.add(o)
  return (enabled,social)=>{o.visible=enabled;o.count=count*(social?5:10)}
}

// Golden stage fountains. A single draw call distributes sparks over two
// decks, then applies gravity and projects each streak along its velocity.
function fountain(root,uniforms){
  const rng=seed(5235)
  const count=2432
  const geo=new T.PlaneGeometry(1,1)
  const jets=[],motion=[]
  for(let i=0;i<count;i++){
    const side=i%2?-1:1
    const c=i%6
    jets.push(side*[5.22,5.22,7.72,7.72,9.6,9.6][c],1.085,-3.31-rng()*.83,rng()**2*2.74+.03*(i%8))
    motion.push((rng()-.5)*2.6-side*.74,5.1+rng()*7.1,(rng()-.6)*1.93,rng())
  }
  geo.setAttribute('start',new T.InstancedBufferAttribute(new Float32Array(jets),4))
  geo.setAttribute('velocity',new T.InstancedBufferAttribute(new Float32Array(motion),4))
  const mat=new T.ShaderMaterial({
    uniforms,transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,
    vertexShader:`
      attribute vec4 start,velocity;
      uniform float burstTime;
      varying float alpha;
      varying vec3 colorJet;
      void main(){
        float t=burstTime-start.w;
        vec3 pos=start.xyz+velocity.xyz*t-vec3(0.,5.8*t*t,0.);
        vec3 dir=velocity.xyz-vec3(0.,11.6*t,0.);
        float r=velocity.w;
        vec3 across=normalize(cross(dir,vec3(0.,0.,1.)));
        pos+=dir*position.y*(.01+.012*r)+across*position.x*(.012+.022*r);
        alpha=step(0.,t)*(1.-smoothstep(.61,1.02,t/(.75+.87*r)))*step(1.06,pos.y);
        colorJet=mix(vec3(1.,.34,.024),vec3(1.,1.,.59),r);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(pos,1.);
      }`,
    fragmentShader:`
      varying float alpha;
      varying vec3 colorJet;
      void main(){
        gl_FragColor=vec4(colorJet,alpha);
        #include <colorspace_fragment>
      }`
  })
  mat.forceSinglePass=true
  const o=new T.InstancedMesh(geo,mat,count)
  o.visible=false;o.frustumCulled=false;root.add(o)
  return o
}

// A single expanding light front washes over the audience. Using its
// actual 3D origin keeps the effect centred on the LED even in portrait.
function impact(root,uniforms){
  const wave=new T.Mesh(new T.PlaneGeometry(48,30),new T.ShaderMaterial({
    uniforms,transparent:true,blending:T.AdditiveBlending,depthWrite:false,
    vertexShader:`
      varying vec2 radial;
      uniform float burstTime;
      void main(){
        radial=position.xy;
        vec3 p=position;
        p.z+=3.3*burstTime;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,
    fragmentShader:`
      varying vec2 radial;
      uniform float burstTime;
      void main(){
        float x=length(radial),t=max(0.,burstTime);
        float theta=atan(radial.y,radial.x);
        float streaks=pow(.5+.5*cos(176.*theta+4.2*sin(theta*81.)),6.);
        float radius=18.1*(1.-exp(-2.23*t));
        float d=abs(x-radius);
        float flare=exp(-x*.208-t*7.1);
        float ring=exp(-d*1.95)*.7+exp(-d*15.)*1.9;
        ring+=.47*exp(-abs(x-radius*.84)*6.);
        float rays=streaks*smoothstep(1.7,3.4,x)*exp(-d*.21);
        vec3 col=mix(vec3(1.,.41,.067),vec3(1.,.95,.8),min(1.,ring*.61+flare*5.));
        float alpha=2.1*flare+(.89*ring+.31*rays)*(1.-smoothstep(.21,.99,t));
        gl_FragColor=vec4(col,alpha);
        #include <colorspace_fragment>
      }`
  }))
  wave.position.set(0,4.5,-5.36);root.add(wave)
  const rng=seed(80),count=1520,g=new T.PlaneGeometry(1,1),origins=[],randoms=[]
  for(let i=0;i<count;i++){
    const side=i%2?1:-1
    origins.push(side*(1.7+7.34*rng()),7.97+rng()*1.22,-3.7+rng()*14.4,rng()*.95)
    randoms.push(rng(),rng(),rng(),rng())
  }
  g.setAttribute('begin',new T.InstancedBufferAttribute(new Float32Array(origins),4))
  g.setAttribute('randoms',new T.InstancedBufferAttribute(new Float32Array(randoms),4))
  const foil=new T.ShaderMaterial({
    transparent:true,side:T.DoubleSide,depthWrite:false,uniforms,
    vertexShader:`
      uniform float burstTime;
      attribute vec4 begin,randoms;
      varying vec3 tint;
      varying float alpha;
      void main(){
        float t=burstTime-begin.w;
        float phase=randoms.y*62.8;
        vec3 p=begin.xyz;
        // Initial acceleration followed by drag-limited terminal velocity.
        p.y-=max(0.,t-.18*(1.-exp(-5.55*t)))*(1.7+1.1*randoms.z);
        p.x+=.42*sin(phase+3.7*t)-sign(p.x)*(.08+randoms.w*.62)*t;
        p.z+=.27*cos(phase+1.87*t)+.31*t;
        float spin=phase+t*(3.6+randoms.w*7.);
        vec2 axis=vec2(cos(spin),sin(spin));
        float r=.026+.082*randoms.x;
        p.xy+=(axis*position.x*r+vec2(-axis.y,axis.x)*position.y*r*.46*cos(spin*1.7));
        vec3 warm=mix(vec3(.45,.16,.008),vec3(1.,.71,.24),randoms.y);
        tint=mix(warm,vec3(.97,.91,.81),pow(abs(cos(spin*1.3)),6.));
        alpha=step(0.,t)*smoothstep(1.,2.,p.y)*(1.-smoothstep(3.04,3.88,burstTime));
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,
    fragmentShader:`
      varying vec3 tint;
      varying float alpha;
      void main(){
        gl_FragColor=vec4(tint,alpha);
        #include <colorspace_fragment>
      }`
  })
  foil.forceSinglePass=true
  const foilMesh=new T.InstancedMesh(g,foil,count)
  foilMesh.frustumCulled=false;root.add(foilMesh)
  return t=>{
    wave.visible=t>=0&&t<1.1
    foilMesh.visible=t>=0&&t<3.89
  }
}

export function makeShow(root,layout,state){
  const map=tex(1536,608)
  map.minFilter=T.LinearFilter;map.generateMipmaps=false
  const uniforms={title:{value:map},wash:{value:new T.Vector3()},shutters:{value:0}}
  for(const key of ['now','fire','awe','collapse','flash','sweep','burstTime','fit'])uniforms[key]={value:key==='fit'?1:0}
  // Apply the same colour treatment to the back wall, floor and phone
  // reflections. Zero wash leaves the rehearsal shader unchanged.
  const ledShader=src=>'uniform vec3 wash;\n'+src.replace('return color;','return color+wash*color.b*(1.-fire);')
  const panelMaterial=new T.ShaderMaterial({uniforms,vertexShader:vertex,fragmentShader:ledShader(screenGLSL)})
  panelMaterial.addEventListener('dispose',()=>map.dispose())
  const led=panel(root,panelMaterial,15.6,6.15,0,4.695,-7.968)
  led.name='08 • LED panorama'
  // Convert the stage floor's reflected ray to the local optical frame.
  const floorShader=ledShader(floorGLSL)
    .replace('void main(){','void main(){ vec3 stagePos=pos-vec3(0.,-1.70,-16.);')
    .replace('vec3 hit=pos+r*((-8.-pos.z)','vec3 hit=stagePos+r*((-8.-stagePos.z)')
    .replaceAll('pos.z+7.','stagePos.z+7.').replaceAll('-pos.z-2.8','-stagePos.z-2.8')
  const floor=panel(root,new T.ShaderMaterial({uniforms,vertexShader:vertex,fragmentShader:floorShader}),21.7,5.52,0,.997,-5.54)
  floor.rotation.x=-Math.PI/2
  const crowd=group(root,0,0,0)
  audience(crowd,uniforms,panelMaterial,layout)
  crowd.visible=false
  // Audience instances are packed front to back. A live stream admits just
  // the first five rows of press. Keep bodies, heads, hands and phones together.
  const cut=(layout.z(4)+layout.z(5))/2
  const sections=crowd.children.map(mesh=>{
    let front=0
    const data=mesh.instanceMatrix.array
    while(front<mesh.count&&data[16*front+14]<cut)front++
    return {mesh,front,all:mesh.count}
  })
  const shutters=cameras(root,layout,uniforms)
  const sparks=fountain(root,uniforms)
  const impactFrame=impact(root,uniforms)
  const lamps=beams(root,uniforms)
  let last='',playing=false,caption=''
  function tick(t,realTime=0,summary,poster=false,company=state.company){
    const live=t>=0||poster,quick=summary?.quick
    const style=poster?'promo':quick?summary.channel||'hall':''
    const social=style==='social',quiet=style==='quiet'
    const fit=live?T.MathUtils.clamp((globalThis.innerWidth||1920)/(globalThis.innerHeight||1080)*(poster?1.37:1.25),.395,1):1
    const frame=poster?['promo']:cue(t,summary),key=frame.join('/')+'|'+state.model+'|'+company+'|'+fit+'|'+style
    if(last!==key){
      type(map,{...state,company},frame,fit,summary);last=key
      switch(frame[0]){
        case 'promo':caption='';break
        case 'factors':caption='API 定价　·　美元 / 百万 Token';break
        case 'count':case 'score':caption=quick?channels[style]+'　·　瘫坐指数':'彩排演示　·　瘫坐指数';break
        case 'burst':case 'result':caption='瘫坐指数 '+points(frame[1])+'　·　'+verdict(summary);break
        case 'end':caption=quick?reason(summary):decisiveFactor(summary);break
        default:caption=quick?channels[style]+'　·　'+opponent(summary):'现场彩排　·　旧金山'
      }
      floor.position.y=style?1.009:.997
      for(const {mesh,front,all} of sections)mesh.count=social?front:all
    }
    playing=live
    crowd.visible=live&&!quiet
    uniforms.fit.value=fit
    const d=summary?margin(summary):-Infinity
    const gold=d>=goldMargin,blast=gold?t-peak:-1
    uniforms.now.value=poster?realTime*.81:live?t:realTime*.55
    uniforms.awe.value=d>-1?ease(7.61,7.93,t)*(1-ease(8.49,8.8,t)):0
    const sink=d===0?peak:8.51
    uniforms.collapse.value=d>=0?ease(sink,sink+1.12,t)*(1-ease(13.22,14.8,t)):0
    let sweep=live?.23+.22*ease(.1,2,t)+.29*ease(4.21,8.9,t)+.26*ease(0,.27,blast):0
    const wash=uniforms.wash.value.set(0,0,0)
    if(poster){
      sweep=.94+.13*Math.sin(realTime*.74)
      wash.set(.047,.054,.08)
    }else if(quick){
      const beat=q=>Math.exp(-Math.abs(t-q)*8)
      const reveal=beat(peak)
      sweep*=quiet?.4:social?1.14:1.32
      sweep+=.4*(beat(2.58)+beat(3.75)+reveal)+(d>-1?.44*beat(7.71):0)+(d>0?.4*beat(8.51):0)
      if(social)wash.set(.37,-.041,.04)
      if(quiet)wash.set(0,.42,-.45)
      if(d<0){
        const halt=ease(peak,peak+.16,t)*(1-ease(13.91,14.48,t))
        sweep*=1-.94*halt
        wash.set(wash.x+.75*halt,wash.y*(1-halt),wash.z*(1-halt)-.68*halt)
      }
    }
    uniforms.sweep.value=sweep
    shutters(poster||!!(quick&&!quiet),social)
    uniforms.shutters.value=poster?.98:d<0&&t>=peak?0:1.24+2.71*ease(7.68,9,t)*(1-ease(12.81,14.2,t))
    uniforms.fire.value=ease(0,.22,blast)*(1-ease(13.54,14.78,t))
    uniforms.flash.value=gold?Math.exp(-Math.abs(blast)*5):0
    uniforms.burstTime.value=blast
    impactFrame(blast)
    sparks.visible=blast>0&&t<14.65
    return {fire:uniforms.fire.value,flash:uniforms.flash.value,live,caption,style}
  }
  return {tick,promo:t=>tick(-1,t,null,true),lamps,get playing(){return playing},duration:run}
}
