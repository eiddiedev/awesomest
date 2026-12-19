import test from 'node:test'
import assert from 'node:assert/strict'
import {impact,rehearsal,originalTrial,weights} from '../hq/impact.js'
import {initial,act,info,publish} from '../hq/model.js'

test('技术参考与瘫坐指数分开，提价、降价和舆论翻车分别结算',()=>{
 const s=initial(),before=structuredClone(s)
 const scenarios=[ [{},68,1], [{price:4},71.3,1], [{price:16},64.7,2], [{sentiment:24,heat:98},57,6] ]
 for(const [trial,index,rank] of scenarios){
  const t=rehearsal({...s,trial})
  assert.equal(t.intelligence,66)
  assert.equal(t.index,index)
  assert.equal(t.rank,rank)
  assert.equal(t.leader,65)
  assert.ok(!t.board.some(v=>v.name===s.current))
 }
 assert.deepEqual(s,before)
 const q=info(s)
 assert.equal(q.board.find(v=>v.player).index,64.1)
 assert.equal(q.peak,64.8)
 assert.equal(q.leader,65)
 assert.ok(q.board.some((v,i)=>i>0&&v.intelligence>q.board[i-1].intelligence))
})
test('热度放大两极评价，中性舆情不受宣发影响',()=>{
 for(const sentiment of [0,12,50,88,100]){
  const measure=heat=>impact({...originalTrial,sentiment,heat}).index
  assert.equal(Math.sign(measure(100)-measure(0)),Math.sign(sentiment-50))
 }
})
test('承诺落空单独扣分，扣分有上限，免费定价与极端参数有界',()=>{
 assert.equal(Object.values(weights).reduce((a,b)=>a+b),100)
 assert.equal(impact({...originalTrial,pledge:65}).penalty,0)
 assert.equal(impact({...originalTrial,pledge:68}).index,64)
 assert.equal(impact({...originalTrial,pledge:100}).penalty,12)
 assert.equal(impact({intelligence:100,price:0,sentiment:100,heat:100,trust:100,users:100}).index,100)
 assert.equal(impact({intelligence:0,price:30,sentiment:0,heat:100,trust:0,users:0,pledge:95}).index,0)
 assert.equal(impact({price:0}).affordability,100)
 assert.equal(impact({price:8}).affordability,50)
})
test('一位小数相同即并列，智能更高不破同分，后续名次跳过并列项',()=>{
 const s=rehearsal({trial:{price:15}})
 assert.equal(s.index,s.leader)
 assert.equal(s.rank,1)
 assert.equal(s.tied,true)
 assert.deepEqual(s.board.slice(0,3).map(v=>v.rank),[1,1,3])
})
test('在售模型随价格重排，技术预测保持，试算不改经营发布结果',()=>{
 const s=initial(),before=info(s)
 assert.equal(act(s,'price',4).ok,true)
 assert.equal(info(s).rank,1)
 assert.equal(info(s).peak,before.peak)
 assert.equal(info(s).range,before.range)
 assert.equal(info(s).board[0].intelligence,s.base)
 assert.equal(act(s,'pledge',68).ok,true)
 s.progress=100
 const copy=structuredClone(s)
 s.trial={price:29,trust:0,heat:100,sentiment:0}
 const r=publish(s,'social')
 assert.deepEqual(r,publish(copy,'social'))
 const me=info(s).board.find(v=>v.player)
 assert.equal(r.index,me.index)
 assert.equal(r.rank,me.rank)
 assert.equal(me.penalty,4)
 assert.equal(s.pledge,0)
 assert.equal(s.social.mine[0].pic.score,r.index.toFixed(1))
 assert.match(s.news[0].news,new RegExp('瘫坐指数 '+r.index.toFixed(1)))
})
