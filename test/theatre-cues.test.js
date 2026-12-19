import test from 'node:test'
import assert from 'node:assert/strict'
import {cue,decisiveFactor,margin,scoreSound} from '../tower/cues.js'
import {rehearsal} from '../hq/impact.js'

const trial=Object.freeze(rehearsal())

test('8F 先展示构成，再依次揭晓震惊、瘫坐和金色爆发',()=>{
  assert.deepEqual(cue(-1),['standby'])
  assert.equal(cue(1.2,trial)[0],'factors')
  assert.deepEqual(cue(2.58,trial),['count','3'])
  assert.deepEqual(cue(7.71,trial),['score',64,'震 惊'])
  assert.deepEqual(cue(8.51,trial),['score',65,'瘫 坐'])
  assert.equal(cue(10.26,trial)[1],67)
  assert.deepEqual(cue(10.27,trial),['burst',68,'仿佛 1 万颗原子弹爆炸'])
  assert.deepEqual(cue(15,trial),['end',68,'超越榜首 3.0 分'])
  assert.match(decisiveFactor(trial),/舆情项.*多得 2\.4 分/)
})

test('保持智能指数不变，只调整定价也能落后、追平或超越',()=>{
  for(const [price,index,label] of [[15.2,64.9,'瘫坐的竟是我'],[15,65,'追平榜首'],[14.5,65.1,'超越榜首']]){
    const s=rehearsal({trial:{price}})
    assert.equal(s.intelligence,trial.intelligence)
    assert.deepEqual(cue(11,s),['result',index,label])
    assert.equal(margin(s),Math.round((index-65)*10)/10)
    if(price===15.2)assert.match(decisiveFactor(s),/定价项.*少得 2\.0 分/)
    if(price===15)assert.match(decisiveFactor(s),/舆情 .*定价/)
  }
})

test('原榜首及结局随瘫坐指数移动，小数差距不提前兑现',()=>{
  for(const [index,phase,verdict] of [
    [50.2,'result','落后榜首 14.6 分'],
    [64.7,'result','落后榜首 0.1 分'],
    [64.8,'result','追平榜首'],
    [64.9,'result','超越榜首 0.1 分'],
    [67.7,'result','超越榜首 2.9 分'],
    [67.8,'burst','超越榜首 3.0 分'],
    [87.3,'burst','超越榜首 22.5 分']
  ]){
    const s=Object.freeze({...trial,leader:64.8,index,tied:index===64.8,rank:index<64.8?2:1})
    let prev=0
    for(let tick=375;tick<1027;tick+=1){
      const [stage,n,word]=cue(tick/100,s)
      assert.equal(stage,'score')
      assert.ok(n>=prev&&n<index)
      if(index<64.8)assert.notEqual(word,'瘫 坐')
      prev=n
    }
    assert.deepEqual(cue(10.27,s).slice(0,2),[phase,index])
    assert.deepEqual(cue(15,s),['end',index,verdict])
    if(index>64.8)assert.deepEqual(cue(8.51,s),['score',64.8,'瘫 坐'])
  }
})

test('高智能输给定价时反转，差 0.1 也不能提前播放瘫坐音效',()=>{
  const expensive=rehearsal({trial:{price:16}})
  assert.equal(cue(11,expensive)[2],'瘫坐的竟是我')
  assert.equal(cue(11,rehearsal({trial:{intelligence:50}}))[2],'冲榜落败')
  assert.deepEqual(scoreSound(64.9,trial,64.6),['tick'])
  assert.deepEqual(scoreSound(64.9,trial,63.9),['count',64])
  assert.deepEqual(scoreSound(65,trial,64.9),['count',65])
  assert.deepEqual(scoreSound(65.1,trial,65),['tick'])
})
