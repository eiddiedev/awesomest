import test from 'node:test';
import assert from 'node:assert/strict';
import { due, initial, post, publish, rank, ready, step } from '../simulation.js';

function advanceTo(s, day) {
  for (let d = s.day; d < day; d++) step(s);
  assert.equal(s.day, day);
}

test('默认快进经过 2 日新闻，在掉榜、训练完成、对手提速和验收时暂停', () => {
  const s = initial();
  assert.equal(rank(s), 2);
  const stops = [];
  for (let day = 2; day <= 15; day++) {
    const users = s.users;
    step(s);
    assert.equal(s.day, day);
    if (s.event) stops.push(day);
    if (day === 2) {
      assert.equal(s.news[0].day, day);
      assert.match(s.news[0].title, /Gemini/);
    }
    if (day === 10) assert.equal(rank(s), 2);
    if (day === 11) assert.equal(rank(s), 3);
    if (day === 12) assert.ok(s.progress < 100);
    if (day === 13) assert.equal(s.progress, 100);
    if (day === 14) {
      assert.match(s.event, /提速/);
      assert.ok(s.users < users);
    }
  }
  assert.deepEqual(stops, [11, 13, 14, 15]);
  assert.match(s.event, /发布/);
  assert.equal(s.over, false);
  const lastDay = structuredClone(s);
  step(s);
  assert.deepEqual(s, lastDay);
  assert.ok(publish(s));
});

test('预告只能融一次，不能换承诺再拿一笔', () => {
  const s = initial();
  const cash = s.cash;
  post(s, 65);
  assert.ok(s.cash > cash);
  const funded = structuredClone(s);
  post(s, 65);
  post(s, 68);
  assert.deepEqual(s, funded);
});

test('分配算力会改变完工时间，优先服务能扛住对手提速', () => {
  const s = initial();
  const balanced = due(s);
  s.plan = 0;
  assert.ok(due(s) > balanced);
  s.plan = 2;
  const sprint = due(s);
  assert.ok(sprint < balanced);
  advanceTo(s, sprint - 1);
  assert.ok(s.progress < 100);
  step(s);
  assert.equal(s.progress, 100);

  const service = initial();
  service.plan = 0;
  advanceTo(service, 13);
  const users = service.users;
  step(service);
  assert.ok(service.users >= users);
});

test('发布门槛前不能开榜，登顶也可能因承诺过高损失信任', () => {
  for (const pledge of [65, 68]) {
    const s = initial();
    post(s, pledge);
    const trust = s.trust;
    assert.equal(ready(s), false);
    assert.equal(publish(s), undefined);
    advanceTo(s, due(s));
    const result = publish(s);
    assert.equal(result.rank, 1);
    assert.equal(result.score, s.published);
    assert.equal(result.loss, pledge === 68);
    assert.ok(result.loss ? s.trust < trust : s.trust > trust);
    assert.equal(s.over, true);
    const finished = structuredClone(s);
    assert.equal(publish(s), undefined);
    step(s);
    assert.deepEqual(s, finished);
  }
});

test('持续冲刺会在验收前破产，完成训练也不能再发榜或融资', () => {
  const s = initial();
  s.plan = 2;
  for (let i = 0; i < 14 && !s.over; i++) step(s);
  assert.ok(s.day < 15 && s.cash <= 0);
  assert.equal(s.over, true);
  assert.match(s.event, /清算/);
  assert.equal(ready(s), true);
  const liquidated = structuredClone(s);
  assert.equal(publish(s), undefined);
  post(s, 68);
  step(s);
  assert.deepEqual(s, liquidated);
});

test('早完工并持续冲刺两天能兑现 68 分，保持优先服务则只能提前交付', () => {
  const s = initial();
  post(s, 68);
  s.plan = 2;
  advanceTo(s, 9);
  assert.equal(s.progress, 100);
  assert.equal(s.tuning, 0);
  advanceTo(s, 11);
  assert.equal(s.tuning, 2);
  assert.deepEqual(publish(s), {score:68, rank:1, delta:0, loss:false});
  const t = initial();
  t.plan = 0;
  advanceTo(t, 15);
  assert.ok(ready(t));
  assert.ok(publish(t).rank > 1);
});
