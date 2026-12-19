import * as T from 'three'

function surface(w,h=w){
 const el=document.createElement('canvas');el.width=w;el.height=h
 const c=el.getContext('2d')
 function rect(fill,x,y,b,d){c.fillStyle=fill;c.fillRect(x,y,b,d)}
 function txt(value,x,y,size,color='#d7e4e7',width=w){
   c.fillStyle=color;c.font='bold '+size+'px Arial, sans-serif';c.fillText(value,x,y,width)
 }
 function texture(){
   const m=new T.CanvasTexture(el)
   m.colorSpace=T.SRGBColorSpace;m.anisotropy=4
   return m
 }
 return {c,rect,txt,texture}
}

function randomizer(seed=1883){return ()=>((seed=Math.imul(seed,16807)>>>0)/4294967296)}

export function signage(value,sub='',style='white',ratio=2){
 const h=style==='hazard'?64:style==='bay'||style==='wall'?512:256,w=Math.round(h*ratio)
 const {c,rect,txt,texture}=surface(w,h),random=randomizer()
 if(style==='deck'){
   txt(value,0,h*.863,h*.868,'#e2e4da',w*.271)
   txt('SFO     /     SECTOR   03',w*.318,h*.411,h*.231,'#dcb177',w*.551)
   txt(sub,w*.311,h*.817,h*.361,'#e2e4da',w*.619)
   rect('#dde5e8',w*.31,h*.129,w*.608,h*.022)
   c.globalCompositeOperation='destination-out'
   for(let i=0;i<6731;i++)rect('rgba(0,0,0,.49)',random()*w,random()*h,random()*9,random()*4.9)
 }else if(style==='hazard'){
   rect('#db9828',0,0,w,h)
   c.transform(1,0,-.65,1,0,0)
   for(let x=0;x<w+h;x+=h*1.025)rect('#0c161e',x,0,h*.525,h)
 }else if(style==='vent'){
   rect('#151b1f',0,0,w,h)
   for(let i=0;i<24;i++){
     const y=i*10+8
     rect('#334149',6,y,w-12,6)
     rect('#596972',6,y,w-12,2)
   }
   for(const x of [13,w-19,w*.5])rect('#263138',x,0,5,h)
 }else if(style==='scope'){
   rect('#081522',0,0,w,h)
   txt(value,14,34,27,'#f5fcff')
   txt(sub,194,34,22,'#85adbd')
   for(let j=0;j<4;j++){
     const y=55+j*46
     txt('GPU 0'+j,16,y+25,16,'#9fb9ca')
     rect('#0e263a',84,y,266,38)
     for(let i=0;i<52;i++)rect(i>43&&j===2?'#f4a425':'#51bedb',86+i*5,y+8+8*random()+6*Math.sin(i*.367+j*4),4,2+random()*7)
     txt((62+j*3+Math.floor(random()*13))+'°C',371,y+27,22,j===2?'#fea621':'#acebed')
   }
 }else if(style==='meter'){
   rect('#071722',0,0,w,h)
   for(let i=0;i<31;i++)rect('#266076',18+i*12,213,8,8)
   for(let i=0;i<24;i++)rect('#6df1f7',18+i*12,213,8,8)
   txt(value,15,122,128,'#bdf3ff',w-30)
   txt(sub,18,181,32,'#62cce8',w-36)
 }else if(style==='bay'){
   rect('#101b22',0,0,w,h)
   rect('#364753',0,0,w,4)
   rect('#273541',w*.058,h*.717,w*.881,4)
   rect('#ef9833',w*.071,h*.071,w*.172,h*.027)
   txt('SFO   /   B3',w*.575,h*.101,h*.044,'#8aa0aa',w*.35)
   txt(value,w*.042,h*.659,h*.746,'#dce5df',w*.862)
   txt(sub,w*.077,h*.849,h*.089,'#bfd1d5',w*.8)
   for(let i=0;i<4;i++)rect('#6b8189',w*(i%2?.96:.031),h*(i>1?.961:.03),4,4)
   for(let i=0;i<78;i++)rect('#9eacb0',w*(.076+i*.004),h*.9,w*.0015,h*.021)
   for(let i=0;i<6700;i++)rect('rgba(5,14,19,.12)',random()*w,random()*h,random()*5,random()*2)
 }else if(style==='wall'){
   txt(value,0,h*.69,h*.935,'#e9eae5',w*.984)
   txt(sub,21,h*.915,h*.147,'#e4ebea',w*.929)
   c.globalCompositeOperation='destination-out'
   for(let i=0;i<16440;i++)rect('rgba(0,0,0,.45)',random()*w,random()*h,random()*6,random()*2.9)
 }else{
   const danger=style==='warning'||style==='orange'
   rect(style==='exit'?'#007c51':danger?'#f1a427':'#ae3e2c',0,0,w,h)
   c.textAlign='center'
   txt(value,w*.5,h*(sub&&style!=='exit'?.493:.808),h*(sub&&style!=='exit'?.534:.824),danger?'#12171c':'#ffffeb',w*.879)
   if(sub&&style!=='exit')txt(sub,w*.5,h*.864,h*.224,danger?'#15171a':'#e8e8df',w*.889)
 }
 const map=texture()
 if(style==='meter'||style==='scope'||style==='exit')return new T.MeshBasicMaterial({map})
 return new T.MeshStandardMaterial({map,roughness:.68,metalness:.1,emissiveMap:map,emissive:0xffffff,emissiveIntensity:style==='bay'?.275:.078,alphaTest:style==='deck'?.357:style==='wall'?.69:0})
}

export function rackSkin(i,time){
 const w=384,h=1104
 const {c,rect,txt,texture}=surface(w,h)
 const random=randomizer(505+i*144)
 const back=i===3
 rect('#0d141a',0,0,w,h)
 const count=back?12:16
 for(let n=0;n<count;n++){
   const y=14+n*1072/count,dy=1072/count-3
   const ramp=c.createLinearGradient(0,y,0,y+dy)
   ramp.addColorStop(0,'#6c7a80');ramp.addColorStop(.091,'#26323a');ramp.addColorStop(1,'#131b21')
   rect(ramp,7,y,369,dy)
   for(let s=0;s<2;s++){
    const x=12+340*s
    rect('#070e13',x,y+5,18,dy-11)
    rect('#74818b',x+7,y+8,4,dy-18)
    for(const a of [9,dy-12])rect('#d3d9db',x+4,y+a,5,4)
   }
   for(let j=0;j<3;j++){
     const x=39+j*103
     rect('#070e13',x,y+6,99,dy-12)
     if(!back){
       for(let k=0;k<6;k++){
         const X=x+k*16
         for(let row=0;row<7;row++){
           rect('#30404c',X+1+(row%2)*3,y+9+row*7,9,3)
           rect('#394450',X+11,y+9+row*7,3,4)
         }
       }
     }else{
       for(let k=0;k<3;k++){
         rect('#2e404b',x+4+k*31,y+8,27,dy-16)
         rect('#03080a',x+8+k*31,y+16,19,14)
         rect('#03080a',x+8+k*31,y+34,19,13)
         rect('#6f8291',x+8+k*31,y+57,18,10)
       }
     }
   }
   rect('#152129',55,y+8,75,dy-16)
   txt('U'+String(2*n+1).padStart(2,'0'),61,y+23,13,'#a1becd',48)
   for(let j=0;j<4;j++){
     const on=random()<.61,amber=back||random()<.062
     rect(on?(amber?'#ffbd59':'#54eeff'):'#153541',64+j*15,y+31,9,5)
     rect(random()>.489?'#6ef9ad':'#21554f',64+j*15,y+43,7,4)
   }
   if(!back){
     rect('#172329',278,y+10,41,dy-19)
     for(let j=0;j<4;j++)rect(random()>.403?'#89d7ff':'#254258',284,y+15+j*10,26,6)
     if(n%4===0){
       rect('#a99366',149,y+17,61,25)
       txt('PCIe  /  x16',153,y+33,10,'#15232e',54)
     }
   }
 }
 const map=texture()
 const m=new T.MeshStandardMaterial({map,metalness:.32,roughness:.37})
 m.onBeforeCompile=s=>{
   s.uniforms.dcTime=time
   s.vertexShader='varying float phase;\n'+s.vertexShader.replace('#include <begin_vertex>',`
     #include <begin_vertex>
     phase=0.;
     #ifdef USE_INSTANCING
       phase=dot(instanceMatrix[3].xz,vec2(3.585,7.954));
     #endif
   `)
   s.fragmentShader='varying float phase;uniform float dcTime;\n'+s.fragmentShader.replace('#include <emissivemap_fragment>',`
     vec3 led=diffuseColor.rgb;
     float g=max(max(led.r,led.g),led.b);
     float state=sin(phase+floor(vMapUv.y*64.)*12.71+floor(vMapUv.x*11.)*16.54+floor(dcTime*5.)*.99);
     totalEmissiveRadiance+=led*(.037+smoothstep(.096,.69,g)*(1.91+1.39*state));
   `)
 }
 return m
}

export function patina(metal){
 const {rect,texture}=surface(256),random=randomizer()
 rect(metal?'#e5dfd5':'#797e7e',0,0,256,256)
 for(let i=0;i<12063;i++)rect('rgba(0,0,0,.072)',random()*256,random()*256,metal?13:3,1)
 for(let i=0;i<562;i++){
   const x=random()*256,y=random()*256
   rect('rgba(48,43,30,.37)',x,y,random()*7,random()*2.65)
   rect('rgba(242,212,181,.58)',x+.654,y+1.646,random()*4,1.3)
 }
 const map=texture()
 return new T.MeshStandardMaterial({map,bumpMap:map,bumpScale:.0038,roughness:metal?.341:.71,metalness:metal?.392:.03})
}

export function halo(){
 const {c,rect,texture}=surface(128)
 const g=c.createRadialGradient(64,64,0,64,64,64)
 for(const [x,a] of [[0,.654],[.087,.286],[.263,.095],[.625,.019],[1,0]])g.addColorStop(x,'rgba(255,255,255,'+a+')')
 rect(g,0,0,128,128)
 return new T.MeshBasicMaterial({map:texture(),transparent:true,depthWrite:false,blending:T.AdditiveBlending,fog:false,side:T.DoubleSide,forceSinglePass:true})
}

export function cooling(time){
 const m=new T.MeshBasicMaterial()
 m.onBeforeCompile=s=>{
   s.uniforms.dcTime=time
   s.vertexShader='varying vec2 dcFluid;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ndcFluid=uv;')
   s.fragmentShader='varying vec2 dcFluid;uniform float dcTime;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
     float u=dcFluid.x*29.;
     float h=fract(sin(floor(u)*71.)*864.);
     float b=fract(dcFluid.y*6.-dcTime*(.21+.27*h)+h);
     float bubble=1.-smoothstep(.16,.48,length(vec2(fract(u)-.5,19.*(b-.5))));
     float streak=abs(sin(dcFluid.x*6.283185));
     outgoingLight*=.12+.99*streak*streak+step(.71,h)*bubble*.93;
     outgoingLight+=vec3(.5,.7,.86)*pow(streak,11.);
     #include <opaque_fragment>
   `)
 }
 return m
}


// Inset service tiles. The reflected light bars are evaluated analytically
// at their actual fixture height, without a second scene render.
export function floorSurface(time,rand){
 const {c,rect,texture}=surface(768)
 rect('#73818a',0,0,768,768)
 for(let k=0;k<480;k++){
   const x=rand()*768,y=rand()*768,r=2+rand()*105
   const g=c.createRadialGradient(x,y,0,x,y,r)
   const col=rand()>.35?'20,23,24':'181,192,193'
   g.addColorStop(0,'rgba('+col+',.12)');g.addColorStop(1,'rgba('+col+',0)')
   rect(g,x-r,y-r,r*2,r*2)
 }
 for(let i=0;i<14000;i++)rect('rgba(0,0,0,.084)',rand()*768,rand()*768,rand()*8,rand()*2)
 for(let i=0;i<540;i++){
   c.save();c.translate(rand()*768,rand()*768);c.rotate(rand()*.6-.32)
   rect('rgba(187,214,223,.24)',0,0,4+rand()*55,.847);c.restore()
 }
 for(let i=0;i<4;i++)for(let j=0;j<4;j++){
   const x=i*192,y=j*192
   rect('#232c31',x,y,192,2);rect('#232c31',x,y,2,192)
   rect('#92a1a4',x+2,y+2,189,1.49);rect('#889598',x+2,y+2,1.41,189)
   for(const a of [8,184])for(const b of [8,184]){
     rect('#242e35',x+a,y+b,3.6,3.6);rect('#a6b3b6',x+a,y+b+3,3.6,1.1)
   }
 }
 const map=texture()
 map.wrapS=map.wrapT=T.RepeatWrapping
 const m=new T.MeshStandardMaterial({map,metalness:.51,roughness:.284,bumpMap:map,bumpScale:.0027})
 m.onBeforeCompile=s=>{
   s.vertexShader='varying vec3 dcPos;\n'+s.vertexShader.replace('#include <begin_vertex>',`
     #include <begin_vertex>
     vec4 wp=vec4(position,1.);
     #ifdef USE_INSTANCING
       wp=instanceMatrix*wp;
     #endif
     dcPos=(modelMatrix*wp).xyz;
     vMapUv=dcPos.xz/2.4;
     vBumpMapUv=vMapUv;
   `)
   s.fragmentShader='varying vec3 dcPos;\n'+s.fragmentShader
   .replace('#include <map_fragment>',`
     #include <map_fragment>
     float noiseF=diffuseColor.g;
     float x=abs(dcPos.x);
     float z=-dcPos.z;
     float bayDist=abs(mod(z-2.48,10.4)-5.2);
     float side=min(abs(x-2.956),abs(x-6.926));
     float occ=smoothstep(-.08,.88,max(bayDist-3.4,side-.60));
     float stripe=abs(x-(dcPos.y>.43?1.285:1.974));
     stripe=min(stripe,abs(x-5.94));
     stripe=min(stripe,abs(bayDist-3.8));
     float caution=1.-smoothstep(.022,.029+fwidth(stripe),stripe);
     diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.95,.446,.066),caution*smoothstep(.056,.171,noiseF));
     diffuseColor.rgb*=mix(.162,.796,occ);
   `)
   .replace('#include <opaque_fragment>',`
     vec3 dir=reflect(normalize(dcPos-cameraPosition),vec3(0.,1.,0.));
     vec2 proj=dcPos.xz+dir.xz/max(.08,dir.y)*(3.33-dcPos.y);
     proj+=(noiseF-.18)*1.684;
     float lx=abs(proj.x);
     float slots=abs(mod(-proj.y-2.48,10.4)-5.2);
     float activeBars=(1.-smoothstep(2.94,4.,slots))*step(-32.,proj.y)*step(proj.y,-4.);
     vec3 reflected=vec3(.33,.683,1.)*.41*exp(-abs(lx-2.437)*3.41)*activeBars;
     reflected+=vec3(1.,.332,.057)*.387*exp(-abs(lx-8.52)*2.83)*activeBars;
     float led=abs(x-2.363);
     reflected+=vec3(.051,.139,.256)*exp(-led*2.26)*(1.-smoothstep(2.922,3.789,bayDist));
     reflected+=vec3(.84,.175,.033)*exp(-abs(proj.x)*.592-abs(proj.y+33.35)*.404);
     float slatCoord=z+.473*dcPos.x;
     float distanceToLamp=abs(mod(slatCoord-.397,10.4)-5.2);
     float slats=smoothstep(.05,.28,abs(fract(slatCoord*1.673)-.5));
     float shaft=(.27+.73*slats)*exp(-2.54*distanceToLamp*distanceToLamp);
     outgoingLight+=vec3(.56,.218,.042)*shaft*exp(-abs(dcPos.x-1.72)*.92)*noiseF*3.66;
     outgoingLight+=reflected*(1.-dir.y*.896)*smoothstep(.045,.198,noiseF)*(.22+.662*occ);
     #include <opaque_fragment>
   `)
 }
 return m
}

// Slatted banks of lamps cast angled volumes with tapered edges. Each volume
// has a single closed shell; world-space dust motes follow the same cone.
export function atmosphere(slices,time,rand){
 const group=new T.Group()
 const p=[],norms=[],col=[],uv=[],indices=[],grains=[],tints=[]
 for(const [x,y,z,dx,dy,dz,tone,power] of slices){
   const c=new T.Color(tone).multiplyScalar(power)
   const start=p.length/3,N=24
   for(let i=0;i<=N;i++){
     const a=i/N*Math.PI*2
     for(const t of [0,1]){
       const r=1.16+t*.719
       p.push(x+dx*t+Math.cos(a)*r,y+dy*t,z+dz*t+Math.sin(a)*r*1.39)
       norms.push(Math.cos(a),-(Math.cos(a)*dx+Math.sin(a)*dz/1.39+.719)/dy,Math.sin(a)/1.39)
       col.push(c.r,c.g,c.b)
       uv.push(i/N,t)
     }
     const n=start+i*2
     if(i<N)indices.push(n,n+1,n+2,n+1,n+3,n+2)
   }
   for(let i=0;i<473;i++){
     const t=rand(),a=rand()*Math.PI*2,r=Math.sqrt(rand())*(1.17+.82*t)
     grains.push(x+dx*t+r*Math.cos(a),y+dy*t,z+dz*t+r*Math.sin(a)*1.41)
     const k=(1-t)*rand()*1.56
     tints.push(c.r*k,c.g*k,c.b*k)
   }
 }
 function geometry(p,col){
   const g=new T.BufferGeometry()
   g.setAttribute('position',new T.Float32BufferAttribute(p,3))
   g.setAttribute('color',new T.Float32BufferAttribute(col,3))
   return g
 }
 const g=geometry(p,col)
 g.setAttribute("normal",new T.Float32BufferAttribute(norms,3));g.setIndex(indices);g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 const beam=new T.ShaderMaterial({
   vertexColors:true,depthWrite:false,transparent:true,side:T.DoubleSide,forceSinglePass:true,blending:T.AdditiveBlending,
   vertexShader:`varying vec3 dcRay,dcN,dcP;varying vec2 dcUV;
   void main(){dcRay=color;dcUV=uv;dcN=normal;dcP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
   fragmentShader:`varying vec3 dcRay,dcN,dcP;varying vec2 dcUV;
   void main(){
      float a=dcUV.x*6.283185;
      float ribs=pow(.5+.5*cos(sin(a)*19.25),4.);
      float rim=abs(dot(normalize(dcN),normalize(cameraPosition-dcP)));
      float falloff=pow(max(0.,1.-dcUV.y),1.39);
      float density=(.147+.418*ribs)*falloff*rim*rim;
      gl_FragColor=vec4(dcRay*density,1.);
      #include <colorspace_fragment>
   }`
 })
 group.add(new T.Mesh(g,beam))
 const dust=new T.ShaderMaterial({
   uniforms:{t:{value:0}},vertexColors:true,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
   vertexShader:`varying vec3 c;uniform float t;void main(){
     vec3 p=position;
     p.x+=sin(t*.51+p.y*1.4+p.z)*.151;
     p.y+=sin(t*.64+p.x*8.)*.211;
     vec4 f=modelViewMatrix*vec4(p,1.);
     gl_Position=projectionMatrix*f;gl_PointSize=clamp(11./max(.31,-f.z),.68,2.52);
     c=color*(.38+.324*sin(p.z*2.+t*.633));
   }`,
   fragmentShader:`varying vec3 c;void main(){gl_FragColor=vec4(c,1.-smoothstep(.20,.5,length(gl_PointCoord-.5)));}`
 })
 dust.uniforms.t=time
 group.add(new T.Points(geometry(grains,tints),dust))
 return group
}

