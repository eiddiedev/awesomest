import {test} from 'node:test'
import assert from 'node:assert/strict'
import {millennium,additions,ten} from '../tower/challenges.js'
import {projects,news} from '../tower/frontier-data.js'
import {etching} from '../tower/etchings.js'

test('七道千禧年难题与三个特别挑战各自归类，不重复',()=>{
 assert.deepEqual(new Set(millennium),new Set(['hodge','riemann','pnp','navier','poincare','yangMills','birchSwinnertonDyer']))
 assert.deepEqual(new Set(additions),new Set(['abc','kakeya','fermatLast']))
 assert.equal(new Set(ten).size,10)
 for(const k of ten)assert.equal(projects[k].options.length,4)
})
test('数学题库包含可查的题目、背景、题图和一百条独立分支',()=>{
 const math=Object.values(projects).filter(p=>p.field==='数学')
 assert.equal(math.length,30)
 assert.equal(new Set(math.map(x=>x.branch)).size,7)
 assert.equal(new Set(math.map(x=>x.code)).size,30)
 const endings=new Set()
 for(const p of math){
  assert.ok(p.question&&p.note&&p.source[0]&&p.art)
  assert.match(etching(p.art),/^<svg/)
  assert.equal(new URL(p.source[1]).protocol,'https:')
  assert.ok(p.stamp.startsWith('架空'))
  for(const option of p.options){
   assert.equal(option.length,6)
   assert.ok(option.every(line=>typeof line==='string'&&line.trim().length>0))
   endings.add(option[2])
  }
 }
 assert.equal(endings.size,100)
})
test('新闻日期倒序，十篇报道都可转入对应课题，开局只展示七篇',()=>{
 assert.equal(news.length,10)
 assert.equal(news.filter(n=>n.date<='2026-12-01').length,7)
 for(const [i,n] of news.entries()){
  assert.ok(!i||news[i-1].date>=n.date)
  assert.ok(n.links.length&&projects[n.topic])
  for(const [,url] of n.links)assert.equal(new URL(url).protocol,'https:')
 }
})
