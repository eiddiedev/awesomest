import {esc,icon} from './interface.js'

export function ceremony(root,r,game,sound,company){
 const hall=r.id==='hall'&&game
 root.hidden=false
 root.className=hall?'audience':r.id==='social'?'social':'website'
 root.innerHTML=`
 <div class="showline"><i></i>${hall?'SAN FRANCISCO　/　LIVE':r.id==='social'?'X　/　实时热搜':'OFFICIAL　/　官网发布'}</div>
 ${hall?'':`<div class="reading">
   <div>${r.id==='social'?icon('x'):''}${esc(company)}　/　${esc(r.model)}</div>
   <strong>0</strong><p></p></div>`}
 <div class="compare">${r.index==null?'旧版跑分':'瘫坐指数'} · 榜首 ${(r.leader??r.peak).toFixed(1)}　　·　　智能指数 ${r.score.toFixed(1)}</div>
 <canvas></canvas><button class="skip">跳过演出</button>`
 if(game)game.showtime=true
 const canvas=root.querySelector('canvas'),p=canvas.getContext('2d')
 const num=root.querySelector('strong'),words=root.querySelector('p')
 const skip=root.querySelector('button')
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
 const goal=r.index??r.score,leader=r.leader??r.peak,ceiling=Math.ceil(leader),jump=Math.max(0,Math.min(ceiling-3,Math.floor(goal)-3))
 const frames=[[0,0,'']]
 for(let i=1;i<=28;i++)frames.push([220+i*46,Math.round(jump*i/28),''])
 let instant=1650
 for(let i=jump+1;i<goal;i++){
   const tag=i===ceiling-1?'震惊':i===ceiling?'瘫坐':''
   frames.push([instant,i,tag]);instant+=i>=ceiling-1?675:370
 }
 const triumph=Math.round((goal-leader)*10)>=30
 const last=triumph?'仿佛 1 万颗原子弹爆炸':goal>leader?'瘫坐':goal===leader?'并列第一':'全场沉默'
 frames.push([instant+380,goal,last])
 const finish=frames.at(-1)[0]
 const particles=Array.from({length:445},()=>[Math.random()*6.283,.2+Math.random()*1.44,Math.random()**3*14,Math.random()])
 function flash(t){
  const w=innerWidth,h=innerHeight
  if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
  p.clearRect(0,0,w,h)
  if(t<0||t>1||reduced)return
  const x=w/2,y=h*.426
  p.save()
  p.translate(x,y)
  p.globalCompositeOperation='lighter'
  const g=p.createRadialGradient(0,0,0,0,0,w*.86)
  g.addColorStop(0,'#fffee8');g.addColorStop(.23,'#ffab41');g.addColorStop(1,'#ff3c0400')
  p.fillStyle=g;p.globalAlpha=Math.exp(-12*t)
  p.fillRect(-w,-h,w*2,h*2)
  p.strokeStyle='#ffd890'
  const fade=(1-t)**2
  for(let i=0;i<3;i++){
    p.lineWidth=24-9*i;p.globalAlpha=fade*.54
    p.beginPath();p.arc(0,0,w*(1-Math.exp(-5*t))*(.72-i*.08),0,Math.PI*2);p.stroke()
  }
  for(const [a,v,size,c] of particles){
   const d=(.048+1-Math.exp(-4*t))*v*Math.max(w,h)*.59,l=size*(1+7*Math.exp(-7*t))
   p.globalAlpha=fade*(.4+c*.6);p.lineWidth=.77+size*.19;p.strokeStyle=c>.5?'#ffad47':'#fff8b7'
   p.beginPath();p.moveTo(d*Math.sin(a),d*Math.cos(a)+t*t*h*.43)
   p.lineTo((d+l)*Math.sin(a),(d+l)*Math.cos(a)+t*t*h*.43);p.stroke()
  }
  p.restore()
 }
 sound.play('launch')
 return new Promise(resolve=>{
  let start,previous=-1,done=false
  function end(){
    if(done)return
    done=true;root.hidden=true;root.replaceChildren()
    if(game)game.showtime=false
    resolve()
  }
  skip.onclick=end
  function tick(now){
    if(done)return
    if(start===undefined)start=now
    const t=now-start
    let at=previous
    while(at<frames.length-1&&frames[at+1][0]<=t)at++
    if(at!==previous){
     const [,score,word]=frames[at],final=at===frames.length-1
     if(hall)game.room.setShow({model:r.model,score,word,burst:final&&triumph})
     else{
       num.textContent=score.toFixed(Number.isInteger(score)?0:1)
       words.textContent=word
       if(!reduced&&score>=jump)num.animate([{transform:'scale(1.14)'},{transform:'scale(1)'}],{duration:350,easing:'ease-out'})
     }
     if(final)sound.play(triumph?'boom':r.rank===1?'rank':'flop')
     else if(at>0)sound.play('count',Math.min(68,score-ceiling+65))
     if(game&&!reduced&&word)game.shake(triumph&&final?2:.43)
     previous=at
    }
    if(triumph)flash((t-finish)/1530)
    if(t>=finish+2240){end();return}
    requestAnimationFrame(tick)
  }
  requestAnimationFrame(tick)
 })
}
