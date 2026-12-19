import {
  after,
  funds as cash,
  deal,
  expectation,
  fmt,
  type GameState,
  info,
  modes,
  type UpgradeKey,
} from '../game/simulation/model'
import type { FloorId } from '../game/world/lift'

const paths = {
  lift: 'M5 9V3h14v18H5V9zm7-6v18M2 8l-1 2m21 6 1-2',
  volume: 'M3 9v6h4l5 4V5L7 9H3m13 0q3 3 0 6m3-9q6 6 0 12',
  silent: 'M3 9v6h4l5 4V5L7 9H3m13 0 6 6m-6 0 6-6',
  menu: 'M4 7h16M4 12h16M4 17h16',
  desktop: 'M3 4h18v13H3V4m9 13v3m-5 0h10',
  phone: 'M9 2h6q3 0 3 3v14q0 3-3 3H9q-3 0-3-3V5q0-3 3-3zm2 17h2M10 5h4',
  release: 'M3 19l4-4m-3 1v-4l4-2q5-8 13-7-1 10-8 13l-2 5H7m1-11 5 6m1-8 2 2',
  calendar: 'M4 5h16v15H4V5zm0 5h16M8 3v4m8-4v4M8 14h2m4 0h2m-8 3h2',
  advance: 'M4 6v12l8-6-8-6zm9 0v12l8-6-8-6z',
  pause: 'M6 5h3v14H6zm9 0h3v14h-3z',
  close: 'M6 6l12 12m0-12L6 18',
  arrow: 'M4 12h16m-6-6 6 6-6 6',
  money: 'M3 5h18v14H3zM7 9h.1M17 15h.1M15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  expand: 'M3 8V3h5m8 0h5v5m0 8v5h-5m-8 0H3v-5',
  book: 'M12 6Q6 3 2 5v14q4-2 10 0 6-2 10 0V5q-4-2-10 1v13',
  pen: 'M4 20h4L21 7l-4-4L4 16v4zm10-14 4 4m-5 10h8',
  chip: 'M5 5h14v14H5zM8 2v3m8-3v3M8 19v3m8-3v3M2 8h3M2 16h3m14-8h3m-3 8h3M9 9h6v6H9z',
  x: 'M3 3l13 18h5L8 3H3zm17 0-7 8m-3 3-7 7',
} as const

export type IconId = keyof typeof paths

export const icon = (id: IconId): string =>
  `<svg width="20" height="20" viewBox="0 0 24 24" fill="${id === 'advance' || id === 'pause' ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[id]}"/></svg>`

export const floors: Record<FloorId, string> = {
  '36F': 'CEO 办公室',
  '32F': '董事会议室',
  '8F': '发布会场',
  B3: '算力中心',
}

const ESC_MAP: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  "'": '&#39;',
  '"': '&quot;',
}

export const esc = (v: unknown): string => String(v).replace(/[&<>'"]/g, (c) => ESC_MAP[c] ?? c)

const button = (key: string, label: string, style = '', tip = '', disabled = false): string =>
  `<button data-do="${key}" class="${style}" ${tip ? `title="${tip}" aria-label="${tip}"` : ''} ${disabled ? 'disabled' : ''}>${label}</button>`

const md = (s: string): string => s.slice(5).replace('-', ' / ')
const dayname = (d: string): string => `周${'日一二三四五六'[new Date(d).getUTCDay()] ?? '日'}`

export function hud(
  s: GameState,
  opts: { floor: FloorId; lift: boolean; muted: boolean; running: boolean; has3D: boolean },
): string {
  const { floor, lift, muted, running, has3D } = opts
  const q = info(s)
  const tasks: Partial<Record<FloorId, readonly [string, IconId, string]>> = {
    '32F': ['deal', 'pen', s.funded ? '投资协议' : '审阅协议'],
    B3: ['computePanel', 'chip', '集群扩容'],
    '8F': ['release', 'release', '筹备发布会'],
  }
  const task = tasks[floor]
  const header = `<header>
 ${button(lift ? 'leave' : 'lift', `${icon('lift')}<strong>${floor}</strong><span>${lift ? '电梯' : floors[floor]}</span>`, 'place', lift ? '离开电梯' : '乘坐电梯 · E')}
 ${s.day === 1 && !s.started && !lift ? button('origin', `${icon('book')}2017 创业序章`, 'chapter') : ''}
 <div class="right">${button('finance', icon('money') + cash(s.cash, 'compact'), `funds${q.burn * 3 >= s.cash ? ' low' : ''}`, `现金 ${cash(s.cash)}`)}
 ${button('mute', icon(muted ? 'silent' : 'volume'), 'circle', muted ? '开启声音' : '静音')}${button('menu', icon('menu'), 'circle', '游戏菜单')}</div></header>`

  if (lift) {
    return `${header}<div class="foot floor-nav">${(Object.entries(floors) as [FloorId, string][]).map(([id, label]) => button(id, `<b>${id}</b>${label}`, floor === id ? 'here' : '')).join('')}</div>`
  }
  const news = s.event || (!has3D ? '浏览器未开启 WebGPU / WebGL 2，仍可使用经营面板' : '')
  const action = (key: string, id: IconId, txt: string, style = '') =>
    button(key, `${icon(id)}<span>${txt}</span>`, `tool ${style}`, txt)

  return `${header}${news ? `<div class="bulletin">${button('news', esc(news))}${button('clear', icon('close'), '', '关闭提醒')}</div>` : ''}
 <div class="foot">
 <nav>${action('desktop', 'desktop', '电脑')}${action('phone', 'phone', '手机')}${task ? action(task[0], task[1], task[2], 'special') : action('release', 'release', '发布', q.ready ? 'special' : '')}</nav>
 <div class="time">${button('calendar', `<span class="yy">${s.date.slice(0, 4)}</span><strong>${md(s.date)}</strong><span class="dow">${dayname(s.date)}</span>`, 'date', '日程安排')}
 ${s.over ? button('origin', '重新创业', 'next') : button('advance', icon(running ? 'pause' : 'advance') + (running ? '暂停' : '推进日程'), 'next', '推进到下一事件 · 空格')}</div>
 </div>`
}

function sheet(sub: string, title: string, body: string): string {
  return `<section class="sheet" role="dialog" aria-label="${esc(title)}">${button('close', icon('close'), 'circle dismiss', '关闭')}<small>${sub}</small><h2>${title}</h2>${body}</section>`
}

const line = (label: string, value: string): string =>
  `<div class="line"><span>${label}</span><strong>${value}</strong></div>`

const option = (
  key: string,
  label: string,
  caption: string,
  value: string,
  disabled = false,
): string =>
  button(
    key,
    `<div><b>${label}</b><p>${caption}</p></div><strong>${value}</strong>`,
    'choice',
    '',
    disabled,
  )

export function modal(key: string, s: GameState, mode?: string | number, saving = false): string {
  const q = info(s)
  if (key === 'menu') {
    return sheet(
      'SAN FRANCISCO　/　CA',
      '震惊瘫坐模拟器',
      `<p>${esc(s.company)}　·　${s.day} 天　·　${saving ? '本机自动存档' : '仅本次会话'}</p>
  ${option('origin', '2017 创业序章', '命名公司，重选技术、算力或资金路线', icon('arrow'))}
  ${option('history', '发布记录', '查看历次瘫坐指数和市场反响', `${s.results.length} 次`)}
  ${option('help', '玩法和操作', '训练、舆论、融资与发布规则', icon('arrow'))}
  ${option('clean', '隐藏界面', '按 H 或轻点右上角恢复操作', 'H')}
  ${option('center', '复位视角', '拖动环顾 · 滚轮变焦 · 双击复位', icon('expand'))}`,
    )
  }
  if (key === 'help') {
    return sheet(
      'FIELD NOTES　/　01',
      '经营你的模型公司',
      `<p>点击主屏进入训练中心，左边竖屏打开全球榜。用手机登录游戏内的 X，发预告能换来融资，兑现不了会消耗信用。</p>
  <p>点击左上角的电梯换楼。32 楼可以用股份换现金，地下三层扩容机柜。训练会持续消耗现金，涨价能提高短期收入，也会流失用户。</p>
  <p>训练满 80% 可提前发布。满进度后用冲刺训练再调优两天，每天多 1 分。要在 ${md(s.goal)} 之前发榜，延期扣信用。点「推进日程」逐日结算，发生大事会暂停。</p>
  <p>日历沿用部分公开事件。排名、社交帖子和经营数据为游戏模拟。2026 年 12 月 14 日以后为架空推演。</p>
  ${line('电梯 / 电脑 / 手机 / 推进', 'E　C　X　空格')}${button('close', '回到总部', 'primary')}`,
    )
  }
  if (key === 'history') {
    return sheet(
      'ARCHIVE　/　RELEASES',
      '发布记录',
      s.results
        .map((r, i) =>
          option(
            `replay:${i}`,
            `${esc(r.model)}　${r.index == null ? '旧版跑分 ' : '瘫坐指数 '}${(r.index ?? r.score).toFixed(1)}`,
            `${r.date}　${modes.find((m) => m.id === r.id)?.name ?? ''}`,
            `回看 ${icon('arrow')}`,
          ),
        )
        .join('') || '<p>这里会保留最近 40 次发布结果。</p>',
    )
  }
  if (key === 'calendar') {
    const events: [string, string][] = [1, 3, 7, 14].map((n) => [after(s.date, n), `推进 ${n} 天`])
    events.push([s.goal, '董事会验收'])
    if (s.progress < 100) events.push([q.due, '预计训练完成'])
    if (!q.ready) events.push([after(s.date, Math.ceil((80 - s.progress) / q.pace)), '可提前发布'])
    return sheet(
      `SCHEDULE　/　${s.date}`,
      '日程安排',
      `<p>${s.model}　${fmt(s.progress)}%　·　每天 +${fmt(q.pace)}%　·　大事自动暂停</p>${events
        .sort((a, b) => a[0].localeCompare(b[0]))
        .map(([d, v]) => option(`advance:${d}`, v, `${d}　${dayname(d)}`, icon('advance')))
        .join('')}${button('desktop:calendar', '打开完整日历', 'secondary')}`,
    )
  }
  if (key === 'deal') {
    const { amount, share } = deal(s)
    return sheet(
      '32F　/　BOARD OF DIRECTORS',
      s.funded ? '本轮融资已完成' : '董事会投资协议',
      `${line('当前现金', cash(s.cash))}${line('创始人持股', `${s.shares}%`)}${line('公司估值', cash(s.valuation))}
   ${
     s.funded || s.shares <= 15
       ? '<p>本轮暂无可签署的投资提案。</p>'
       : `<p>董事会愿意增资 ${cash(amount)}，换取 ${share}% 股份。本轮仅可签署一次，融资额随热度、估值和信用变动。</p>
    ${line('签署后持股', `${s.shares - share}%`)}${button('sign', `签署协议　+${cash(amount)}`, 'primary')}`
   }
   ${button('finance', '查看收支明细', 'secondary')}`,
    )
  }
  if (key === 'computePanel') {
    const upgKeys: readonly UpgradeKey[] = ['gpu', 'power', 'arch', 'data']
    const labels = ['采购显卡', '扩建供电', '架构研发', '购买语料'] as const
    const descs = [
      '新增 256 张，提升速度与成本',
      '新增 512 张显卡的供电容量',
      `Lv. ${s.arch}　提升速度和智能指数`,
      `Lv. ${s.data}　提升模型智能指数`,
    ] as const
    return sheet(
      'B3　/　INFRASTRUCTURE',
      '算力中心',
      `${line('可用现金', cash(s.cash))}${line('显卡 / 供电上限', `${fmt(s.gpu)} / ${fmt(s.power)}`)}
   ${line('训练配置', `${q.plans[s.plan]!.name}　${fmt(q.plans[s.plan]!.gpu)} 张`)}
   ${upgKeys
     .map((id, i) => {
       const cost = q.upgrades[id]
       const max = i > 1 && s[id] >= 5
       const disabled = max || s.cash <= cost || (!i && s.gpu + 256 > s.power)
       return option(
         `upgrade:${id}`,
         labels[i]!,
         max
           ? '已达上限'
           : s.cash <= cost
             ? '现金不足'
             : !i && disabled
               ? '请先扩建供电'
               : descs[i]!,
         max ? 'MAX' : cash(cost),
         disabled,
       )
     })
     .join('')}${button('desktop:lab', '分配训练资源', 'secondary')}`,
    )
  }
  if (key === 'release') {
    return sheet(
      `RELEASE　/　${s.model}`,
      '选择发布方式',
      `${line('训练进度', `${fmt(s.progress)}%`)}${line('预计智能指数', q.range)}
   ${s.pledge ? line('已承诺智能指数', `${s.pledge} 分`) : ''}
   ${!q.ready ? '<p>训练满 80% 即可发布。可以先参观会场或在 X 预热。</p>' : ''}
   ${modes
     .map((m) =>
       option(
         `confirm:${m.id}`,
         m.name,
         `预期 ${expectation(s, m)} 分　·　曝光 ×${m.reach}`,
         s.cash <= m.cost ? '现金不足' : m.cost ? cash(m.cost) : '免费',
         !q.ready || s.cash <= m.cost,
       ),
     )
     .join('')}
   <div class="row">${button('phone:compose', '去 X 预热', 'secondary')}${button('8F', '进入会场', 'secondary')}${button('desktop:lab', '调整训练', 'secondary')}</div>`,
    )
  }
  if (key === 'confirm') {
    const m = modes.find((v) => v.id === mode)
    if (!m) return ''
    return sheet(
      `ON AIR　/　${s.model}`,
      m.name,
      `<p>${m.note}</p>
    ${line('本次费用', cash(m.cost))}${line('预计智能指数', q.range)}${line('预期智能指数', `${expectation(s, m)} 分`)}
    <p>低于预期将损失 ${m.loss} 点信用。未兑现 X 上的承诺将额外损失 6 点。发布后开启下一轮研发。</p>
    ${button(`launch:${m.id}`, `发布 ${s.model}　${icon('release')}`, 'primary')}${button('release', '更换方案', 'secondary')}`,
    )
  }
  if (key === 'result') {
    const r = s.results[Number(mode ?? 0)]
    if (!r) return ''
    return sheet(
      `${esc(r.model)}　/　${r.date}`,
      esc(r.title),
      `<div class="bigscore">${(r.index ?? r.score).toFixed(1)} <em>${r.index == null ? '旧版跑分' : '瘫坐指数'} · 全球第 ${r.rank}</em></div>
    ${line('预期智能指数', `${r.target.toFixed(1)} 分`)}${line('公司信用', `${r.trust >= 0 ? '+' : ''}${r.trust}`)}
    ${line('发布触达', `${fmt(r.audience)} 人`)}${line('智能指数', r.score.toFixed(1))}
    ${button('36F', '回到办公室', 'primary')}${button('desktop:rank', '打开排行榜', 'secondary')}`,
    )
  }
  if (key === 'over') {
    return sheet(
      `BOARD NOTICE　/　${s.date}`,
      '现金已耗尽',
      `<p>董事会终止运营。你经营了 ${s.day} 天，共发布 ${s.results.length} 款新模型。</p>${button('origin', '重新创业', 'primary')}${button('history', '查看发布记录', 'secondary')}`,
    )
  }
  if (key === 'replace') {
    return sheet(
      'NEW GAME　/　2017',
      '重新创业？',
      `<p>进入新公司后会覆盖「${esc(s.company)}」第 ${s.day} 天的进度。序章中可以随时返回。</p>${button('start', '进入创业序章', 'primary')}${button('close', '保留当前进度', 'secondary')}`,
    )
  }
  return ''
}
