// Shared by the 8F LED, the audio controller and the standalone preview.
export const peak=10.27,recap=14.2,run=17.1
export const goldMargin=3
const tenths=n=>Math.round(10*n)
export const points=n=>n.toFixed(1)
export const margin=s=>(tenths(s.index)-tenths(s.leader))/10
export const verdict=s=>{
  const d=margin(s)
  return d>0?'超越榜首 '+points(d)+' 分':d<0?'落后榜首 '+points(-d)+' 分':'追平榜首'
}
// The sound at pitch 65 is the chair collapse. Never round a near miss up to that beat.
export function scoreSound(n,summary,previous){
  const pitch=v=>Math.min(68,65+Math.floor((tenths(v)-tenths(summary.leader))/10))
  if(Number.isFinite(previous)&&pitch(n)===pitch(previous))return ['tick']
  return ['count',pitch(n)]
}
function miss(s){
  const lead=s.board?.find(v=>!v.player)
  if(lead&&s.intelligence>lead.intelligence)return '瘫坐的竟是我'
  return '冲榜落败'
}
// Explain the result on the same weighted scale as the leaderboard.
export function decisiveFactor(s){
  const other=s.board?.find(v=>!v.player)
  if(!other?.parts||!s.parts)return '彩排完成　·　经营数据保持不变'
  const keys={intelligence:'智能',affordability:'定价',opinion:'舆情',users:'满意度',trust:'信用'}
  const gaps=Object.entries(keys).map(([key,label])=>[label,s.parts[key]-other.parts[key]])
  gaps.push(['承诺',(other.penalty??0)-(s.penalty??0)])
  gaps.sort((a,b)=>b[1]-a[1])
  const delta=margin(s),best=gaps[0],worst=gaps.at(-1)
  if(delta===0&&best[1]>=.05&&worst[1]<=-.05){
    return '对比原榜首　·　'+best[0]+' +'+points(best[1])+'　'+worst[0]+' −'+points(-worst[1])
  }
  const [label,diff]=delta<0?worst:best
  const amount=points(Math.abs(diff))
  if(amount==='0.0')return '彩排完成　·　各项加权后几乎持平'
  if(label==='承诺')return '彩排完成　·　承诺扣分比原榜首'+(diff<0?'多':'少')+' '+amount+' 分'
  return '彩排完成　·　'+label+'项比原榜首'+(diff<0?'少':'多')+'得 '+amount+' 分'
}

// Count in integer tenths. Reserve the final tenth for the reveal, even
// when a challenger misses or beats the leader by only 0.1.
export function cue(t,summary) {
  if(t<0)return ['standby']
  if(t<.76)return ['premiere']
  if(t<2.58)return ['factors']
  if(t<3.75)return ['count',String(Math.min(3,Math.ceil((3.75-t)/.39)))]
  const end=tenths(summary.index),top=tenths(summary.leader),delta=margin(summary)
  if(t>=recap)return ['end',end/10,verdict(summary)]
  if(t>=peak){
    if(delta>=goldMargin)return ['burst',end/10,'仿佛 1 万颗原子弹爆炸']
    return ['result',end/10,delta<0?miss(summary):delta===0?'追平榜首':'超越榜首']
  }
  const close=delta>-1
  const near=Math.max(0,close?top-10:end-40)
  const base=Math.max(0,near-40)
  if(t<6.27)return ['score',Math.floor((1-(1-(t-3.75)/2.52)**2.18)*base/10)]
  if(t<7.71){
    const beat=t<6.62?0:t<6.94?1:t<7.26?2:3
    return ['score',(base+Math.floor((near-base)*beat/4))/10]
  }
  if(t<8.51)return ['score',near/10,close?'震 惊':'']
  const beat=t<9.48?0:t<9.74?1:2
  if(delta>0){
    const n=top+Math.floor((end-top)*beat/3)
    return ['score',n/10,n===top?'瘫 坐':'']
  }
  return ['score',(near+Math.floor((end-near)*(beat+1)/4))/10]
}
