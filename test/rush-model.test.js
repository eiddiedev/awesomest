import test from 'node:test'
import assert from 'node:assert/strict'
import {
 advanceRush,beats,bill,endingTitles,finishRush,launchTarget,modelBoard,
 money,newRush,rate,rivals,rushBoard,settleCooling,coolingFee
} from '../tower/rush-model.js'

const limits=[[0,2],[0,3],[0,2],[0,2],[1,16],[0,2]]
const play=(moves,rival=0)=>moves.reduce(advanceRush,newRush('测试智能',rival))

function enumerate(s,visit){
 if(s.step===limits.length)return visit(s,finishRush(s))
 const [lo,hi]=limits[s.step]
 for(let i=lo;i<=hi;i++)enumerate(advanceRush(s,i),visit)
}

test('每位对手的全部 5,184 种操作都能结算，九种结局各自可达',()=>{
 assert.equal(rivals.length,3)
 assert.equal(new Set(endingTitles).size,9)
 assert.deepEqual(beats.map(b=>b[0]),['pledge','gpu','train','board','price','channel'])
 for(const [i,rival] of rivals.entries()){
  const counts=Array(9).fill(0)
  const bets=new Set()
  enumerate(newRush('全路线',i),(s,r)=>{
   const q=r.summary
   const rivalEntry=q.board.find(v=>!v.player)
   assert.equal(rivalEntry.name,rival.name)
   assert.equal(q.leader,rivalEntry.index)
   assert.equal(q.rank,1+q.board.filter(v=>v.index>q.index).length)
   assert.equal(q.tied,q.board.some(v=>!v.player&&v.index===q.index))
   assert.equal(q.gap,Math.round((q.index-q.leader)*10)/10)
   assert.equal(q.penalty,Math.min(12,2*Math.max(0,s.pledge-s.intelligence)))
   assert.equal(q.price,s.price)
   assert.equal(q.channel,s.channel)
   assert.equal(q.quick,true)
   assert.equal(r.bank,s.cash)
   assert.equal(r.charge,s.contract==='bet'&&q.rank>1?160:0)
   assert.equal(r.refund,s.contract==='presale'&&s.price>8?70:0)
   assert.equal(r.cash,r.bank+r.gross-bill-r.charge-r.refund)
   assert.equal(r.cash,rate(s).net-r.charge)
   assert.ok(Number.isInteger(r.cash))
   assert.equal(r.title,endingTitles[r.id])
   assert.ok(r.story.length>0)
   assert.equal(r.cash<0,r.id===3||r.id===4)
   assert.equal(q.rank===1,[0,1,2,3].includes(r.id))
   if(s.contract==='bet')bets.add(Math.sign(q.gap))
   switch(r.id){
    case 0:assert.ok(q.gap>=3);break
    case 1:assert.ok(q.gap>0&&q.gap<3);break
    case 2:assert.ok(q.tied&&q.gap===0);break
    case 3:case 4:break
    case 5:assert.ok(q.penalty>0);break
    case 6:assert.ok(!q.penalty&&r.cash<100&&q.intelligence>rivalEntry.intelligence);break
    case 7:assert.ok(!q.penalty&&r.cash>=100);break
    case 8:assert.ok(!q.penalty&&r.cash<100&&q.intelligence<=rivalEntry.intelligence);break
    default:assert.fail('未知结局 '+r.id)
   }
   counts[r.id]++
  })
  assert.equal(counts.reduce((a,b)=>a+b,0),5184)
  counts.forEach((n,id)=>assert.ok(n>0,rival.name+' 未覆盖 '+endingTitles[id]))
  assert.deepEqual(bets,new Set([-1,0,1]),rival.name+' 对赌缺少落后、追平或超越')
 }
})

test('三家竞品在训练后更新，白板仍只显示已经发布的自家模型',()=>{
 for(const [rival,{name}] of rivals.entries()){
  const before=play([0,2],rival),after=advanceRush(before,1)
  assert.equal(launchTarget(before).index,65)
  assert.equal(launchTarget(after).name,name)
  const listed=rushBoard(after).board
  assert.equal(listed.filter(v=>v.name===name).length,1)
  assert.equal(listed.find(v=>v.player).name,'CHAIR-1')
  assert.equal(listed.some(v=>v.name==='CHAIR-2'),false)
  const preview=modelBoard(after).board
  assert.equal(preview.find(v=>v.player).name,'CHAIR-2')
  assert.equal(preview.find(v=>v.name===name).index,listed.find(v=>v.name===name).index)
 }
})

test('按每单位 0.1 亿美元结算，三种渠道的推送、补贴及预售退款只扣一次',()=>{
 assert.equal(bill,100)
 assert.equal(money(160),'16 亿美元')
 assert.equal(money(12),'1.2 亿美元')
 const checkpoint=play([1,3,1,1])
 assert.equal(checkpoint.cash,108+45-22+45)
 for(const [channel,loads] of [6,11,18].entries()){
  let previous=Infinity
  for(let p=1;p<=16;p++){
   const s=advanceRush(advanceRush(checkpoint,p),channel)
   const r=finishRush(s)
   assert.equal(r.bank,checkpoint.cash-[0,12,36][channel])
   assert.equal(r.cost,5)
   assert.equal(r.gross,(p-5)*loads)
   assert.equal(r.refund,p>8?70:0)
   assert.equal(r.cash,r.bank+(p-5)*loads-(p>8?70:0)-100)
   assert.ok(r.summary.index<previous)
   previous=r.summary.index
  }
 }
})

test('失约按智能指数扣分，兑现无罚，扣分上限为 12',()=>{
 for(const [pledge,gpu,train,penalty] of [[0,0,2,0],[1,0,1,4],[1,1,1,0],[2,0,2,12]]){
  const s=play([pledge,gpu,train,2,8,2])
  const q=finishRush(s).summary
  assert.equal(q.penalty,penalty)
  assert.equal(Math.round((modelBoard({...s,pledge:0}).index-q.index)*10),10*penalty)
 }
})

test('承诺刚好兑现和超额兑现都在训练后加 8 点好评，无承诺或未达标不加',()=>{
 for(const [pledge,gpu,train,bonus] of [[0,3,0,0],[1,0,1,0],[1,1,1,8],[1,2,1,8],[2,2,0,0],[2,3,0,8]]){
  const before=play([pledge,gpu])
  const trained=advanceRush(before,train)
  assert.equal(trained.sentiment,before.sentiment+bonus)
  assert.equal(trained.history.at(-1).diff.sentiment??0,bonus)
  const published=[2,8,1].reduce(advanceRush,trained)
  assert.equal(finishRush(published).summary.sentiment,before.sentiment+bonus+5)
 }
 const capped=advanceRush({...play([1,1]),sentiment:97},1)
 assert.equal(capped.sentiment,100)
 assert.equal(capped.history.at(-1).diff.sentiment,3)
})

test('所有步骤拒绝越界和非整数输入，未完成不能发布，结算后不能追加操作',()=>{
 let s=newRush()
 for(const [min,max] of limits){
  const before=structuredClone(s)
  assert.throws(()=>finishRush(s),/Unfinished release/)
  for(const value of [min-1,max+1,1.5,'1',null,undefined,NaN,Infinity]){
   assert.throws(()=>advanceRush(s,value),/Invalid release action/)
  }
  assert.deepEqual(s,before)
  s=advanceRush(s,min)
 }
 assert.throws(()=>advanceRush(s,0),/Invalid release action/)
})

test('从定价回档与整局重玩互相独立，试算、重放都不写回第一局',()=>{
 const base=play([2,3,1,0]),snapshot=structuredClone(base)
 const first=advanceRush(advanceRush(base,3),1)
 const saved=structuredClone(first),report=finishRush(first)
 const replay=advanceRush(advanceRush(base,16),2)
 assert.notEqual(finishRush(replay).summary.index,report.summary.index)
 assert.deepEqual(replay.history.map(h=>h.value),[2,3,1,0,16,2])
 const next=newRush('下一局',2)
 assert.equal(next.rival,2)
 assert.equal(next.price,8)
 assert.equal(next.channel,'')
 assert.equal(next.pledge,0)
 assert.equal(next.hits,0)
 assert.equal(next.contract,undefined)
 assert.deepEqual(next.history,[])
 finishRush(play([0,0,2,1,9,0],2))
 assert.deepEqual(base,snapshot)
 assert.deepEqual(first,saved)
 assert.deepEqual(finishRush(first),report)
 assert.deepEqual(play(report.history.map(h=>h.value)),first)
})
test('液冷需单独启用，三局中两局才降本，回档不会重复扣款',()=>{
 const old=play([1,3,1])
 assert.throws(()=>settleCooling(play([1,3]),2))
 assert.throws(()=>settleCooling(play([1,3,1,1]),2))
 for(const n of [-1,4,.5])assert.throws(()=>settleCooling(old,n))
 assert.equal(money(coolingFee),'2.4 亿美元')
 for(const n of [0,1,2,3]){
  const s=settleCooling(old,n)
  assert.throws(()=>settleCooling(s,n))
  assert.equal(s.step,3);assert.equal(s.cash,old.cash-24)
  assert.equal(rate(s).cost,n>=2?3:5)
  for(const [channel,loads] of [6,11,18].entries()){
   const release=x=>finishRush([1,5,channel].reduce(advanceRush,x))
   const normal=release(old),chilled=release(s)
   assert.equal(chilled.summary.index,normal.summary.index)
   assert.equal(chilled.cash-normal.cash,(n>=2?2*loads:0)-24)
   assert.equal(chilled.cooling.hits,n)
  }
 }
 assert.equal(old.cash,131);assert.equal(old.cooling,undefined)
})

test('同一份预售协议在现场发布，降价带来第一名和资金缺口',()=>{
 const base=play([1,3,1,1])
 const a=finishRush([5,2].reduce(advanceRush,base))
 const b=finishRush([1,2].reduce(advanceRush,base))
 assert.deepEqual([a.summary.index,a.cash,a.summary.rank],[71.4,40,1])
 assert.deepEqual([b.summary.index,b.cash,b.summary.rank],[76.9,-32,1])
 assert.equal(b.title,'登顶即破产')
})
