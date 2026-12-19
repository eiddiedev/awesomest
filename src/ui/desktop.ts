import type { SoundPlayer } from '../engine/core/AudioEngine'
import type { StandingEntry } from '../game/simulation/impact'
import {
  type ActionResult,
  funds,
  type GameInfo,
  type GameState,
  type HistoryPoint,
  type UpgradeKey,
} from '../game/simulation/model'
import { silk } from './displays'

export interface DeviceApi {
  hasPress?: boolean | undefined
  hasImpact?: boolean | undefined
  s: GameState
  info: () => GameInfo
  open: (id: string, view?: string | undefined) => void
  close: () => void
  save: () => void
  act: (key: string, value?: string | number | undefined) => ActionResult
  sound?: SoundPlayer | undefined
}

// Native desktop. Nothing here requires an external image, font or network.
const apps = {
  lab: [
    '训练中心',
    '训练',
    '#66e4cd',
    '#147b82',
    '<path d="M12 1.8 22 7.3 12 13 2 7.3Z M2 12l10 5.7L22 12M2 16.5 12 22l10-5.5"/>',
  ],
  finance: [
    '财务与融资',
    '财务',
    '#a7df7a',
    '#2c8f62',
    '<path d="M3 20h18 M4 15l5-6 4 3 7-8m-6 0h6v6"/><path opacity=".65" d="M5 19v-1m5 1v-5m5 5v-3m5 3v-6"/>',
  ],
  api: [
    'API 控制台',
    '定价',
    '#84aeff',
    '#4252bc',
    '<path d="m7 6-5 6 5 6M17 6l5 6-5 6M14 3l-4 18"/>',
  ],
  board: [
    '模型排行榜',
    '榜单',
    '#ffc772',
    '#d86f28',
    '<path d="M3 20V10h6v10m0 0V4h6v16m0 0v-7h6v7M2 20h20"/>',
  ],
  publish: [
    '官网与发布',
    '发布',
    '#df9fff',
    '#794bc7',
    '<path d="M4 20 20 4M5 13 2 10l6-2 4-4c3-2 8-2 10-2 0 2 0 7-2 10l-4 4-2 6-3-3M5 16l-3 3m6 0-3 3"/><circle cx="16.6" cy="7.5" r="1.7"/>',
  ],
  mail: [
    '邮件与新闻',
    '邮件',
    '#77c5ff',
    '#1373d4',
    '<rect x="2" y="4.5" width="20" height="15" rx="2.5"/><path d="M3 6l9 7L21 6M3 18l6-7m12 7-6-7"/>',
  ],
  calendar: [
    '日历',
    '日历',
    '#fbfdff',
    '#d4deed',
    '<rect x="2" y="4.5" width="20" height="17" rx="3"/><path d="M7 2v5m10-5v5M3 10h18M7 14h2m4 0h2m-8 4h2"/>',
  ],
  map: [
    '海湾地图',
    '地图',
    '#5ce1e6',
    '#0e6c78',
    '<path d="M9 18 2 21V6l7-3 6 3 7-3v15l-7 3-6-3ZM9 3v15M15 6v15"/>',
  ],
  x: [
    'X 动态',
    '动态',
    '#35383e',
    '#07080a',
    '<path d="M3 3l13.7 18H21L7.5 3ZM20.4 3l-7 8M10 13.7 3.6 21"/>',
  ],
} as const

type AppId = keyof typeof apps
type WindowAppId = Exclude<AppId, 'x' | 'map'>

const paths: Record<string, string> = {
  brand: '<path fill="currentColor" stroke="none" d="M2 3h12v5H7v9H2zM9 10h13v5h-8v6H9Z"/>',
  cpu: '<rect x="5" y="5" width="14" height="14" rx="3"/><rect x="9" y="9" width="6" height="6" rx="1"/><path d="M9 2v3m6-3v3m4 4h3m-3 6h3m-7 4v3m-6-3v3M2 9h3m-3 6h3"/>',
  graph: '<path d="M3 4v16h18M7 15l4-6 4 3 6-8"/>',
  db: '<ellipse cx="12" cy="5.5" rx="8" ry="3.5"/><path d="M4 5.5v13c0 4.3 16 4.3 16 0v-13M4 12c0 4.4 16 4.4 16 0"/>',
  globe:
    '<circle cx="12" cy="12" r="9.7"/><ellipse cx="12" cy="12" rx="4.5" ry="9.7"/><path d="M3 12h18"/>',
  cash: '<rect x="2" y="5" width="20" height="14" rx="3"/><circle cx="12" cy="12" r="3.5"/><path d="M5 12h.2m13.6 0h.2"/>',
  people:
    '<circle cx="9" cy="8" r="4"/><path d="M2 20v-2c0-5 14-5 14 0v2m0-16a4 4 0 0 1 0 8m2 2c4 1 4 2 4 6"/>',
  check: '<path d="m4.5 12 5 5L20 6"/>',
  back: '<path d="m15 5-7 7 7 7"/>',
  next: '<path d="m9 5 7 7-7 7"/>',
  more: '<path d="m6 9 6 6 6-6"/>',
  exit: '<path d="M10 4H4v16h6m0-8h11m-5-5 5 5-5 5"/>',
  time: '<circle cx="12" cy="12" r="9.5"/><path d="M12 6v6l4 2"/>',
  arrow: '<path d="M3 12h18m-6-6 6 6-6 6"/>',
  alert: '<circle cx="12" cy="12" r="9.5"/><path d="M12 7v6m0 4v.2"/>',
  bolt: '<path d="M13.5 2 3 14h8L10 22l11-13h-8Z"/>',
  play: '<path fill="currentColor" stroke="none" d="M4 4 14 12 4 20zM13 4 23 12 13 20Z"/>',
  wifi: '<path d="M2 8a16 16 0 0 1 20 0M5 12a11 11 0 0 1 14 0M8.5 16a5.5 5.5 0 0 1 7 0M12 19h.1"/>',
  search: '<circle cx="10.5" cy="10.5" r="7"/><path d="m16 16 5 5"/>',
  hide: '<path d="M5 12h14"/>',
  close: '<path d="m6 6 12 12M6 18 18 6"/>',
  zoom: '<path d="M4 10V4h6m4 16h6v-6M5 5l14 14"/>',
  heart: '<path d="M12 21C-6 10 6-2 12 7c6-9 18 3 0 14Z"/>',
  news: '<path d="M3 3h15v16c0 3 4 3 4 0V7m-2 14H6q-3 0-3-3zM7 8h7m-7 4h7m-7 4h4"/>',
}

const ic = (id: string, size = 18): string =>
  `<svg class="os-icon" style="--is:${size}px" viewBox="0 0 24 24" aria-hidden="true">${paths[id] || (id in apps ? apps[id as AppId][4] : '')}</svg>`

const ESC_MAP: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
}
const esc = (str: unknown): string => String(str ?? '').replace(/[&<>"']/g, (c) => ESC_MAP[c] ?? c)
const keys = Object.keys(apps) as AppId[]
const isWindowApp = (key: string): key is WindowAppId =>
  key !== 'x' && key !== 'map' && Object.hasOwn(apps, key)

const pillIcon = (key: AppId, day: number): string => {
  const [, , hi, lo] = apps[key]
  return `<span class="os-glyph os-g-${key}" style="--hi:${hi};--lo:${lo}">${key === 'calendar' ? `<i></i><b>${day}</b>` : ic(key)}</span>`
}

function dieGraphic(): string {
  // Three stacked substrates with individually etched traces.
  let traces = ''
  let matrix = ''
  for (let i = -4; i <= 4; i++) {
    const x = i * 16
    traces += `<path d="M${x} -76v-38l${x / 3} -18v-65 M${x} 76v34l${x / 2} 24v50"/>`
  }
  for (let i = -2; i <= 2; i++) {
    for (let j = -2; j <= 2; j++) {
      const edge = Math.max(Math.abs(i), Math.abs(j)) === 2
      matrix += `<rect x="${i * 25 - 10}" y="${j * 25 - 10}" width="20" height="20" rx="3" fill="${edge ? '#519a9b' : '#83ffdf'}" opacity="${edge ? 0.38 + (i * j + 4) * 0.053 : 0.99}" stroke="#70e3cf" stroke-width="1"/>`
    }
  }
  return `<svg class="os-die" aria-hidden="true" viewBox="0 0 420 220">
    <defs>
      <linearGradient id="os-io"><stop stop-color="#132c47"/><stop offset=".5" stop-color="#4b9699"/><stop offset=".51" stop-color="#183e51"/><stop offset="1" stop-color="#262f4b"/></linearGradient>
      <linearGradient id="os-pcb" x1="0" y1="0" x2="1" y2=".9"><stop stop-color="#2e676b"/><stop offset=".55" stop-color="#152d40"/><stop offset="1" stop-color="#3e6976"/></linearGradient>
      <radialGradient id="os-glow"><stop stop-color="#4ceac3" stop-opacity=".65"/><stop offset="1" stop-color="#43bfa5" stop-opacity="0"/></radialGradient>
    </defs>
    <g transform="translate(210 129) scale(1 .55) rotate(45)" fill="none" stroke="#74e6d5" stroke-width=".9" opacity=".32">${traces}<g transform="rotate(90)">${traces}</g></g>
    ${[46, 26, 6]
      .map(
        (y, i) => `<g transform="translate(210 ${76 + y})">
    <path fill="url(#os-io)" stroke="#67b1ac" stroke-width=".6" d="M-117 0v11L0 76l117-65V0z"/>
    <path fill="url(#os-pcb)" stroke="${i === 2 ? '#8cded6' : '#5fa3a4'}" stroke-width="1.3" d="m-117 0 117-65 117 65L0 65Z"/>
    <path d="M-98 17 0 71l98-54" fill="none" stroke="#80f5d2" stroke-width="2" stroke-dasharray="2 5"/>
    </g>`,
      )
      .join('')}
    <g transform="translate(210 79) scale(1 .55) rotate(45)">
    <rect x="-73" y="-73" width="146" height="146" fill="#14293b" rx="5" stroke="#76c8c0"/>
    ${matrix}<circle class="os-pulse" r="103" fill="url(#os-glow)"/></g>
  </svg>`
}

const modes: Record<string, AppId> = {
  price: 'api',
  news: 'mail',
  rank: 'board',
  release: 'publish',
}
const fmt = (n: number, d = 1): string =>
  Number(n || 0).toLocaleString('zh-CN', { maximumFractionDigits: d })
const unit = (n: number): string => funds(n, 'compact')
const sign = (n: number): string => (n > 0 ? '+' : n < 0 ? '−' : '') + fmt(Math.abs(n))
const md = (date: string): string =>
  date ? Number(date.slice(5, 7)) + '月' + Number(date.slice(8, 10)) + '日' : '待定'
const dayLabel = (date: string): string =>
  '周' + ('日一二三四五六'[new Date(date).getUTCDay()] ?? '日')
const action = (cmd: string, title: string, style = '', disabled = false): string =>
  `<button type="button" data-do="${cmd}" class="${style}" ${disabled ? 'disabled' : ''}>${title}</button>`
const impactButton = (api: DeviceApi): string =>
  api.hasImpact ? action('open:impact', '试算瘫坐指数', 'os-btn os-sm os-try') : ''
const indexText = (value: number | undefined): string =>
  typeof value === 'number' && Number.isFinite(value) ? value.toFixed(1) : '—'
const apiPrice = (value: number | undefined): string =>
  typeof value === 'number' && Number.isFinite(value)
    ? '$' + value.toLocaleString('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 4 })
    : '—'
const online = (n: GameInfo): StandingEntry | undefined => n.board.find((item) => item.player)
const iconAction = (cmd: string, icon: string, title: string, disabled = false): string =>
  `<button type="button" data-do="${cmd}" class="os-tool" aria-label="${title}" title="${title}" ${disabled ? 'disabled' : ''}>${ic(icon, 17)}</button>`
const note = (str: string, warning = false): string =>
  `<div class="os-note${warning ? ' os-warn' : ''}">${ic('alert', 16)}<span>${str}</span></div>`
const section = (heading: string, extra = ''): string =>
  `<div class="os-section"><h3>${heading}</h3>${extra}</div>`
const stat = (label: string, value: string, extra = ''): string =>
  `<div><div class="os-sub">${label}</div><strong>${value}</strong>${extra ? `<small>${extra}</small>` : ''}</div>`
const pct = (value: number): string =>
  `<div class="os-bar"><span style="width:${Math.max(0, Math.min(100, value))}%"></span></div>`
const link = (app: AppId, label: string, right: string): string =>
  action(
    'app:' + app,
    `${ic(app, 16)}<span>${label}</span><b>${right || ''}</b>${ic('next', 14)}`,
    'os-link',
  )
const line = (key: string, val: string, tone = ''): string =>
  `<div class="os-line"><span>${key}</span><b class="${tone}">${val}</b></div>`
const listing = (icon: string, title: string, detail: string, cta = '', extra = ''): string =>
  `<div class="os-listing"><div class="os-li-icon">${ic(icon, 20)}</div><div class="os-li-body"><b>${title}</b><div class="os-sub">${detail}</div>${extra}</div>${cta}</div>`
const heading = (name: string, extra = ''): string =>
  `<div class="os-heading"><h2>${name}</h2>${extra}</div>`

function chart(
  history: readonly HistoryPoint[],
  key: 'cash' | 'active',
  format: (n: number) => string = fmt,
): string {
  const rows = history.slice(-30)
  if (rows.length < 2) return ''
  const values = rows.map((row) => row[key])
  const top = Math.max(...values)
  const low = Math.min(...values)
  const pts = values.map((v, i) => [
    (1000 * i) / (values.length - 1),
    top === low ? 51 : 91 - (80 * (v - low)) / (top - low),
  ])
  const d = pts.map((p) => p.map((n) => n.toFixed(2)).join(',')).join(' ')
  const delta = values.at(-1)! - values[0]!
  return `<div class="os-chart">
    <div class="os-row"><span>${rows.length} 天变化 <b class="${delta < 0 ? 'os-down' : 'os-up'}">${key === 'cash' ? funds(delta, 'compact', true) : sign(delta)}</b></span><span>最高 ${format(top)} · 最低 ${format(low)}</span></div>
    <svg viewBox="0 0 1000 108" preserveAspectRatio="none" aria-hidden="true">
      <defs><linearGradient id="os-chart" x1="0" x2="0" y1="0" y2="1"><stop stop-color="#65dfbd" stop-opacity=".29"/><stop offset="1" stop-color="#65dfbd" stop-opacity=".02"/></linearGradient></defs>
      <path d="M0 11H1000M0 51H1000M0 91H1000" stroke="#ffffff26" stroke-dasharray="4 5" fill="none"/>
      <polygon points="0,108 ${d} 1000,108" fill="url(#os-chart)"/>
      <polyline points="${d}" stroke="#8cead2" stroke-width="2.2" vector-effect="non-scaling-stroke" stroke-linejoin="round" fill="none"/>
    </svg>
    <div class="os-row"><span>${md(rows[0]!.date)}</span><span>${md(rows.at(-1)!.date)}</span></div>
  </div>`
}

const upgrades: Record<UpgradeKey, readonly [string, string, string]> = {
  gpu: ['cpu', '采购 GPU', '新增 256 张训练与推理用卡'],
  power: ['bolt', '扩建供电', '新增 512 张 GPU 的供电容量'],
  arch: ['lab', '模型架构', '研究下一代网络结构，提升模型能力'],
  data: ['db', '训练语料', '清洗并扩充语料，提升数据质量'],
}

function lab(s: GameState, n: GameInfo, api: DeviceApi): string {
  const done = s.progress >= 100
  const current = n.plans[s.plan]!
  const level = (type: 'arch' | 'data'): string =>
    `<div class="os-level">${Array.from({ length: 5 }, (_, i) => `<i class="${i < s[type] ? 'os-lit' : ''}"></i>`).join('')}</div>`
  return `<div class="os-lab-head">
    ${dieGraphic()}
    <div class="os-status"><i></i>${done ? '已完成训练' : '训练中'}</div>
    <h2>${esc(s.model)}</h2>
    <div class="os-lab-time">${ic('time', 15)} ${done ? '冲刺调优 · ' + s.tuning + ' / 2' : '预计 ' + md(n.due) + ' 完成'}</div>
    <div class="os-progress"><div class="os-row"><b>${fmt(s.progress)}%</b><span>${done ? '已完成' : sign(n.pace) + '% / 天'}</span></div>${pct(s.progress)}</div>
    ${impactButton(api)}
  </div>
  ${section('算力分配', action('open:compute', '查看机房' + ic('next', 14), 'os-text'))}
  <div class="os-plan-set">${n.plans
    .map((p, i) =>
      action(
        'plan:' + i,
        `
    <span class="os-check"></span>
    <b>${esc(p.name)}</b>
    <span class="os-rate">${sign(p.pace)}% <small>/ 天</small></span>
    <span class="os-meta">${fmt(p.gpu)} 张 GPU</span>
    <span class="os-meta">${unit(p.cost)} / 天</span>
    <span class="os-meta">满意度 ${p.good === 0 ? '不变' : sign(p.good)}</span>
  `,
        'os-plan ' + (s.plan === i ? 'os-selected' : ''),
        s.plan === i,
      ),
    )
    .join('')}</div>
  <div class="os-split"><span style="width:${Math.min(100, (current.gpu / s.gpu) * 100)}%"></span></div>
  <div class="os-row os-legend"><span>训练 ${fmt(current.gpu)} 张</span><span>在线推理 ${fmt(s.gpu - current.gpu)} 张</span></div>
  ${done ? note('训练完成后，选择冲刺训练可继续调优，智能指数每天提高 1 分，最多提高 2 分。') : ''}
  ${section('研发与扩容', `<span class="os-sub">可用现金 ${unit(s.cash)}</span>`)}
  ${(['arch', 'data', 'gpu', 'power'] as const)
    .map((k) => {
      const [icon, label, desc] = upgrades[k]
      const tier = k === 'arch' || k === 'data'
      const max = tier && s[k] >= 5
      const overload = k === 'gpu' && s.gpu + 256 > s.power
      const cost = n.upgrades[k]
      const reason = max ? '已达上限' : overload ? '请先扩建供电' : s.cash <= cost ? '现金不足' : ''
      const title = label + ' ' + (tier ? ' · Lv.' + s[k] : ' · ' + fmt(s[k]) + ' 张')
      return listing(
        icon,
        title,
        max ? '本阶段研究完成' : desc,
        action('ask:' + k, max ? '已满级' : unit(cost) + ic('next', 14), 'os-btn os-sm', !!reason),
        (tier ? level(k) : '') +
          (reason && !max ? '<small class="os-down">' + reason + '</small>' : ''),
      )
    })
    .join('')}`
}

function finance(s: GameState, n: GameInfo): string {
  return `${heading('财务概览', action('open:board', '前往董事会' + ic('next', 14), 'os-text'))}
  <div class="os-major"><span>现金余额 · 万美元</span><strong>${funds(s.cash, 'number')}</strong><small class="${n.burn > 0 ? 'os-down' : 'os-up'}">每日净额 ${funds(-n.burn, 'full', true)}</small></div>
  ${chart(s.history, 'cash', unit)}
  <div class="os-stats">${stat('每日收入', unit(n.income))}${stat('每日支出', unit(n.cost))}${stat('现金可维持', n.burn > 0 ? Math.floor(s.cash / n.burn) + ' 天' : '盈余')}</div>
  ${section('预告融资', `<span class="os-sub">创始人持股 ${fmt(s.shares)}%</span>`)}
  ${
    s.pledge
      ? listing(
          'check',
          '已完成融资',
          '你已承诺智能指数至少达到 ' + s.pledge + ' 分。',
          action('app:publish', '查看发布', 'os-btn os-sm'),
        )
      : `
    ${n.offers
      .map((offer, i) =>
        listing(
          i ? 'bolt' : 'graph',
          '融资 ' + funds(offer.amount),
          '承诺智能指数至少达到 ' + offer.target + ' 分',
          action('ask:pledge:' + offer.target, '选择方案', 'os-btn os-sm'),
        ),
      )
      .join('')}
    ${note('本轮只能选择一次。承诺会同步公开，智能指数未达标将损失信用。')}`
  }
  ${section('收支记录', `<span class="os-sub">单位 · 万美元</span>`)}
  ${
    s.ledger.length
      ? s.ledger
          .map(
            (row) =>
              `<div class="os-entry"><time>${md(row.date)}</time><span>${esc(row.label)}</span><b class="${row.amount < 0 ? 'os-down' : 'os-up'}">${funds(row.amount, 'number', true)}</b></div>`,
          )
          .join('')
      : '<div class="os-empty">暂无资金变动</div>'
  }`
}

function pricing(s: GameState, n: GameInfo): string {
  const plan = n.plans[s.plan]!
  return `${heading('API 控制台', `<span class="os-status"><i></i>${esc(s.current)}</span>`)}
  <div class="os-major"><span>日活跃用户</span><strong>${fmt(s.active)}</strong>
  <small>满意度 ${fmt(s.users)} / 100</small></div>
  ${chart(s.history, 'active')}
  <div class="os-stats">${stat('每日收入', unit(n.income))}${stat('推理用卡', fmt(s.gpu - plan.gpu) + ' 张')}${stat('当前单价', '$' + Number(s.price).toFixed(1))}</div>
  ${section('API 定价', '<span class="os-sub">美元 / 百万 token</span>')}
  <div class="os-price">
    ${action('adjust:-1', '−', 'os-btn')}
    <label>$ <input type="number" inputmode="decimal" step="0.1" min="1" max="30" value="${s.price}" aria-label="API 单价" data-price></label>
    ${action('adjust:1', '+', 'os-btn')}
    ${action('price', '应用定价', 'os-btn os-main', true)}
  </div>
  <input class="os-slider" type="range" min="1" max="30" step="0.1" value="${s.price}" data-slider aria-label="调整 API 单价">
  <div class="os-row os-sub"><span>$1</span><span>$30</span></div>
  ${note('价格影响 API 收入和用户选择。降价前记得检查推理卡是否充足。')}
  ${section('在线服务')}${listing('cpu', esc(plan.name), '每日满意度变化 ' + sign(plan.good), action('app:lab', '分配算力', 'os-btn os-sm'))}`
}

function board(n: GameInfo, api: DeviceApi): string {
  const current = online(n)
  const columns = ['智能指数', 'API 价格', '舆论好评'] as const
  return `${heading('瘫坐指数总榜', impactButton(api))}
    <div class="os-stats os-standings">${stat('我的瘫坐指数', indexText(current?.index))}${stat('公司排名', '#' + n.rank)}${stat('距榜首', indexText(current ? n.leader - current.index : Number.NaN))}</div>
    <div class="os-board-tools"><label class="os-search">${ic('search', 17)}<input type="search" data-search placeholder="搜索模型或公司" aria-label="搜索排行榜"></label>
    <span class="os-sub">API 价格按每百万 token 计费</span></div>
    <div class="os-ranks">
    <div class="os-ranking os-r-head"><span>排名</span><span>模型 / 公司</span>
      <div class="os-factors">${columns.map((col) => '<span>' + col + '</span>').join('')}</div><span>瘫坐指数</span></div>
    ${n.board
      .map(
        (item, i) => `<div class="os-ranking ${item.player ? 'os-player' : ''}" data-rank>
      <span>${String(item.rank ?? i + 1).padStart(2, '0')}</span><div class="os-model"><b>${esc(item.name)}</b>
      <div class="os-sub">${esc(item.org)}${item.date ? ' · ' + esc(item.date) : ''}</div></div>
      <div class="os-factors">${[
        indexText(item.intelligence),
        apiPrice(item.price),
        Number.isFinite(item.sentiment) ? fmt(item.sentiment) + '%' : '—',
      ]
        .map((value, j) => `<span><small>${columns[j]!}</small>${value}</span>`)
        .join('')}</div>
      <span class="os-score">${indexText(item.index)}${pct((item.index / Math.max(1, n.leader)) * 100 || 0)}</span></div>`,
      )
      .join('')}
    </div>
    <div class="os-empty" data-none hidden>没有匹配的模型</div>
    ${note('总榜按瘫坐指数排名，智能指数仅反映模型的技术水平。数据均为游戏模拟。')}`
}

function publish(s: GameState, n: GameInfo, api: DeviceApi): string {
  const leader = n.board[0]!
  return `${heading('官网与发布', impactButton(api))}
    <div class="os-website"><div>${ic('brand')}${esc(s.company)}</div>
    <h2>${esc(s.current)}</h2>
    <p><b>瘫坐指数 ${indexText(online(n)?.index)}</b> · API ${apiPrice(s.price)} / 百万 token</p>
    ${action('app:api', '管理 API' + ic('arrow', 16), 'os-text')}</div>
    ${section('下一场发布会', `<span class="os-status"><i></i>${n.ready ? '可以发布' : '准备中'}</span>`)}
    <div class="os-release-name">${esc(s.model)}</div>
    ${line('模型训练', fmt(s.progress) + '%')}${pct(s.progress)}
    ${line('瘫坐指数榜首', esc(leader.name) + ' · ' + indexText(n.leader), 'os-up')}
    ${line('智能指数预估', esc(n.range))}${line('智能指数承诺', s.pledge ? '至少 ' + s.pledge + ' 分' : '尚未承诺')}
    ${!n.ready ? note('模型训练达到 80% 后可提前发布。完整训练预计于 ' + md(n.due) + ' 结束。') : s.progress < 100 ? note('当前可提前发布。继续训练还有机会提高智能指数。') : ''}
    ${n.ready ? action('open:release', '筹备发布会' + ic('arrow'), 'os-btn os-main os-full') : action('app:lab', '返回训练中心' + ic('arrow'), 'os-btn os-main os-full')}`
}

function inbox(s: GameState, tab: string): string {
  const items = tab === 'today' ? s.news.filter((item) => item.date === s.date) : s.news
  return `${heading('邮件与新闻', `<span class="os-sub">${items.length} 条</span>`)}
    <div class="os-tabs">${action('mail:all', '全部消息', tab === 'all' ? 'os-active' : '')}${action('mail:today', '今天', tab === 'today' ? 'os-active' : '')}</div>
    ${items.map((item, i) => `<details class="os-message" ${i < 2 ? 'open' : ''}><summary>${ic('mail')}<b>${esc(item.title)}</b><time>${md(item.date)}</time>${ic('more', 14)}</summary><p>${esc(item.news)}</p></details>`).join('') || '<div class="os-empty">今天还没有收到新消息</div>'}
    ${section('社交媒体')}${listing('x', 'X · ' + fmt(s.followers) + ' 位关注者', '当前热度 ' + fmt(s.hype), action('open:phone:compose', '发帖', 'os-btn os-sm'))}`
}

function calendar(s: GameState, n: GameInfo, selected: string): string {
  const d = new Date(selected)
  const y = d.getUTCFullYear()
  const m = d.getUTCMonth()
  const start = (new Date(Date.UTC(y, m, 1)).getUTCDay() + 6) % 7
  const count = new Date(Date.UTC(y, m + 1, 0)).getUTCDate()
  const events = s.news.filter((item) => item.date === selected)
  const dots = new Set(s.news.map((item) => item.date))
  const training = s.progress < 100 ? n.due : ''
  const days = Array.from({ length: count }, (_, i) => {
    const date = new Date(Date.UTC(y, m, i + 1)).toISOString().slice(0, 10)
    return action(
      'date:' + date,
      i + 1 + (date === training ? '<i></i>' : dots.has(date) ? '<u></u>' : ''),
      'os-date ' + (date === s.date ? 'os-today ' : '') + (date === selected ? 'os-chosen' : ''),
    )
  })
  return `${heading(y + ' 年 ' + (m + 1) + ' 月', `<div class="os-row">${iconAction('month:-1', 'back', '上个月')}${action('date:' + s.date, '今天', 'os-text')}${iconAction('month:1', 'next', '下个月')}</div>`)}
    <div class="os-calendar">${Array.from('一二三四五六日')
      .map((key) => '<span>' + key + '</span>')
      .join('')}${'<span></span>'.repeat(start)}${days.join('')}</div>
    <div class="os-row os-cal-key"><span>消息</span><span>预计完工</span>${action('open:calendar', '详细排期' + ic('next', 15), 'os-text')}</div>
    ${section(md(selected) + ' · ' + dayLabel(selected))}
    ${selected === training ? listing('cpu', '预计训练完成', esc(s.model)) : ''}
    ${events.map((e) => listing('mail', esc(e.title), esc(e.news))).join('')}
    ${!events.length && selected !== training ? '<div class="os-sub">暂无已知日程</div>' : ''}
    ${selected > s.date ? action('open:advance:' + selected, '推进到 ' + md(selected) + ic('play', 16), 'os-btn os-main os-full') : ''}`
}

function standings(s: GameState, n: GameInfo): string {
  return `${section('瘫坐指数 · ' + esc(s.current))}<div class="os-side-big">${indexText(online(n)?.index)}</div>
    ${link('board', '总榜排名', '#' + n.rank)}${line('榜首指数', indexText(n.leader))}`
}

function side(s: GameState, n: GameInfo, app: WindowAppId): string {
  let content = ''
  if (app === 'finance') {
    content = `${section('股权信息')}${line('估值', funds(s.valuation))}${line('持股比例', fmt(s.shares) + '%')}${line('信用', fmt(s.trust) + '/100')}${pct(s.trust)}
      ${section('市场表现')}${link('board', '瘫坐指数排名', '#' + n.rank)}${link('api', '日活', fmt(s.active))}`
  } else if (app === 'api') {
    content = `${section('用户满意度')}<div class="os-side-big">${fmt(s.users)}<small> / 100</small></div>${pct(s.users)}
      ${section('使用情况')}${line('显卡总数', fmt(s.gpu))}${line('推理占比', fmt(100 - (100 * n.plans[s.plan]!.gpu) / s.gpu) + '%')}${link('finance', '现金', unit(s.cash))}`
  } else if (app === 'calendar' || app === 'mail') {
    content = `${section('今日简报')}${line('运营时间', s.day + ' 天')}${line('模型进度', fmt(s.progress) + '%')}${pct(s.progress)}
      ${section('经营情况')}${link('finance', '现金', unit(s.cash))}${link('api', '满意度', fmt(s.users))}${link('board', '瘫坐指数排名', '#' + n.rank)}${link('x', '关注者', fmt(s.followers))}`
  } else {
    content = `${standings(s, n)}
      ${section('技术参考 · ' + esc(s.model))}${line('智能指数预估', esc(n.range))}
      ${line('智能指数承诺', s.pledge ? '至少 ' + s.pledge + ' 分' : '暂无')}
      ${section('经营情况')}${link('finance', '现金', unit(s.cash))}${line('日净额', funds(-n.burn, 'full', true), n.burn > 0 ? 'os-down' : 'os-up')}${link('api', '满意度', fmt(s.users) + '/100')}`
  }
  return `<div class="os-owner"><span>${ic('brand', 22)}</span><div><b>${esc(s.company)}</b><small>CEO · ${esc(s.model)}</small></div></div>
    ${content}
    <div class="os-next">
      ${app === 'publish' ? link('finance', '融资', s.pledge ? '已到账' : '查看') : action('app:publish', '发布中心' + ic('arrow', 16), 'os-btn os-full ' + (n.ready ? 'os-main' : ''))}
      ${action('open:advance', '推进至下一事件' + ic('play', 15), 'os-btn os-full ' + (n.ready ? '' : 'os-main'))}
    </div>`
}

export function mountDesktop(root: HTMLElement, api: DeviceApi, startTab = 'lab'): () => void {
  const host = document.createElement('div')
  host.className = 'fold-os'
  root.replaceChildren(host)
  host.innerHTML = `<canvas class="os-wall" aria-hidden="true"></canvas>
    <div class="os-menu"></div><div class="os-dropdown" hidden></div>
    <div class="os-work">
      <div class="os-home" hidden></div>
      <div class="os-window" role="region">
        <div class="os-title"></div>
        <div class="os-client"><div class="os-content"></div><div class="os-aside"></div></div>
      </div>
    </div>
    <div class="os-dock" aria-label="应用程序"></div>
    <div class="os-toast" role="status" aria-live="polite" hidden></div>
    <div class="os-overlay" hidden></div>`
  const q = <T extends Element = HTMLElement>(selector: string): T =>
    host.querySelector(selector) as T
  const win = q('.os-window')
  const main = q('.os-content')
  const work = q('.os-work')
  const toolbar = q('.os-title')
  const toast = q('.os-toast')
  const drop = q('.os-dropdown')
  const modal = q('.os-overlay')
  const ctl = new AbortController()
  const stack: WindowAppId[] = []
  const positions: Partial<Record<WindowAppId, [number, number]>> = {}
  const zoomed = new Set<WindowAppId>()
  const muted = new Set<WindowAppId>()
  let current: WindowAppId | '' = ''
  let index = -1
  let tab = 'all'
  let selected = api.s.date
  let timeout: ReturnType<typeof setTimeout> | undefined
  let drag: [number, number] | null = null
  let focusEl: HTMLElement | null = null

  const closeMenus = (): void => {
    drop.hidden = true
    modal.hidden = true
  }
  const notify = (message: string, ok = true): void => {
    clearTimeout(timeout)
    toast.textContent = message
    toast.hidden = false
    toast.classList.toggle('os-error', !ok)
    timeout = setTimeout(() => {
      toast.hidden = true
    }, 3000)
  }
  const showMenu = (): void => {
    drop.innerHTML =
      keys
        .map((key) =>
          action(
            'app:' + key,
            pillIcon(key, Number(api.s.date.slice(-2))) +
              apps[key][0] +
              (key === current ? ic('check', 15) : ''),
          ),
        )
        .join('') +
      '<div class="os-divider"></div>' +
      action('exit', ic('exit') + '离开电脑')
    drop.hidden = false
  }
  const move = (x = 0, y = 0): void => {
    const maxX = Math.max(0, (work.clientWidth - win.offsetWidth) / 2 - 4)
    const maxY = Math.max(0, (work.clientHeight - win.offsetHeight) / 2 - 4)
    x = Math.max(-maxX, Math.min(x, maxX))
    y = Math.max(-maxY, Math.min(y, maxY))
    win.style.setProperty('--ox', x + 'px')
    win.style.setProperty('--oy', y + 'px')
    if (current && !zoomed.has(current)) positions[current] = [x, y]
  }
  const render = (enter = false): void => {
    const s = api.s
    const n = api.info()
    const day = Number(s.date.slice(-2))
    q('.os-menu').innerHTML = `
      ${action('menu', ic('brand', 21) + '<b class="os-system-full">' + (current ? apps[current][0] : '桌面') + '</b><b class="os-system-short">' + (current ? apps[current][1] : '桌面') + '</b>' + ic('more', 12), 'os-system')}
      ${action('app:home', '显示桌面', 'os-wide', !current)}
      ${api.hasPress ? action('open:press', '前沿日报', 'os-press') : ''}
      ${action('open:advance', ic('play', 14) + '推进日程', 'os-advance')}
      <span class="os-space"></span><span class="os-wide os-menu-money">${ic('cash', 16)}${unit(s.cash)}</span>
      <span class="os-wide">${ic('wifi', 16)}</span>
      ${action('app:calendar', md(s.date) + '<span class="os-week">' + dayLabel(s.date) + '</span>', 'os-topdate')}
      ${action('exit', ic('exit', 16) + '离开电脑', 'os-exit')}`
    q('.os-dock').innerHTML = keys
      .map((key) => {
        const [name, label] = apps[key]
        const isMuted = key !== 'x' && key !== 'map' && muted.has(key)
        return `<button type="button" class="os-dock-item${key === current ? ' os-active' : ''}${isMuted ? ' os-muted' : ''}" aria-label="${name}" data-do="app:${key}" title="${name}">${pillIcon(key, day)}<span>${label}</span></button>`
      })
      .join('')
    win.hidden = !current
    const home = q('.os-home')
    home.hidden = !!current
    home.innerHTML = current ? '' : standings(s, n) + impactButton(api)
    if (!current) {
      main.replaceChildren()
      q('.os-aside').replaceChildren()
      return
    }
    win.setAttribute('aria-label', apps[current][0])
    win.classList.toggle('os-max', zoomed.has(current))
    toolbar.innerHTML = `
      <div class="os-lights">${iconAction('red', 'close', '关闭窗口')}${iconAction('yellow', 'hide', '最小化窗口')}${iconAction('green', 'zoom', '切换窗口大小')}</div>
      <div class="os-history">${iconAction('back', 'back', '后退', index <= 0)}${iconAction('next', 'next', '前进', index >= stack.length - 1)}</div>
      <div class="os-app-title">${pillIcon(current, day)}${apps[current][0]}</div>
      <div class="os-title-extra">${action('app:calendar', ic('time', 15) + '第 ' + s.day + ' 天', 'os-text')}</div>`
    const views: Record<WindowAppId, () => string> = {
      lab: () => lab(s, n, api),
      finance: () => finance(s, n),
      api: () => pricing(s, n),
      board: () => board(n, api),
      mail: () => inbox(s, tab),
      calendar: () => calendar(s, n, selected),
      publish: () => publish(s, n, api),
    }
    const scroll = enter ? 0 : main.scrollTop
    main.innerHTML = views[current]()
    main.scrollTop = scroll
    q('.os-aside').innerHTML = side(s, n, current)
    if (enter) {
      q('.os-client').scrollTop = 0
      q('.os-aside').scrollTop = 0
      win.classList.remove('os-in')
      void win.offsetWidth
      win.classList.add('os-in')
    }
    const pos = zoomed.has(current) ? ([0, 0] as const) : (positions[current] ?? ([0, 0] as const))
    move(pos[0], pos[1])
  }
  const show = (rawKey: string, push = true): void => {
    const mapped = modes[rawKey] ?? rawKey
    if (mapped === 'x') {
      api.open('phone', 'home')
      return
    }
    if (mapped === 'map') {
      const mapUrl = new URL(location.href)
      mapUrl.searchParams.set('mode', 'city')
      location.assign(mapUrl)
      return
    }
    const nextKey: WindowAppId | '' = isWindowApp(mapped) ? mapped : ''
    if (current === nextKey && current && push) {
      main.scrollTo({ top: 0, behavior: 'smooth' })
      q('.os-client').scrollTo({ top: 0, behavior: 'smooth' })
      return
    }
    current = nextKey
    if (current) muted.delete(current)
    if (push && current) {
      stack.splice(index + 1)
      if (stack.at(-1) !== current) stack.push(current)
      index = stack.length - 1
    }
    render(true)
  }
  const act = (key: string, value?: string | number): void => {
    const result = api.act(key, value)
    if (result.ok) render()
    notify(result.message, result.ok)
  }
  const prompt = (key: string, value?: string): void => {
    const s = api.s
    const n = api.info()
    const pledge = key === 'pledge'
    const offer = pledge ? n.offers.find((x) => x.target === Number(value)) : undefined
    if (pledge && !offer) return
    const upgKey = key as UpgradeKey
    const upg = !pledge ? upgrades[upgKey] : undefined
    const cost = !pledge ? n.upgrades[upgKey] : 0
    if (!pledge && !upg) return
    focusEl = document.activeElement instanceof HTMLElement ? document.activeElement : null
    modal.innerHTML = `<div class="os-confirm" role="dialog" aria-modal="true" aria-labelledby="os-dialog-title">
      ${pillIcon(pledge ? 'finance' : 'lab', 0)}
      <h3 id="os-dialog-title">${pledge ? '确认融资 ' + funds(offer!.amount) + '？' : '确认' + upg![1] + '？'}</h3>
      <p>${pledge ? '将公开承诺智能指数至少达到 ' + offer!.target + ' 分。融资后无法更改承诺，未兑现将影响信用。' : upg![2] + '。支付 ' + funds(cost) + '，余额将变为 ' + funds(s.cash - cost) + '。'}</p>
      <div class="os-row">${action('cancel', '取消', 'os-btn')}${action('confirm:' + (pledge ? 'pledge:' + offer!.target : 'upgrade:' + key), pledge ? '确认并公开' : '确认购买', 'os-btn os-main')}</div></div>`
    modal.hidden = false
    q<HTMLButtonElement>('[data-do="cancel"]').focus()
  }
  function priceInput(v: number, editing = false): void {
    const num = host.querySelector<HTMLInputElement>('[data-price]')
    const slider = host.querySelector<HTMLInputElement>('[data-slider]')
    const submit = host.querySelector<HTMLButtonElement>('[data-do="price"]')
    if (!num || !slider || !submit) return
    const price = Math.max(1, Math.min(30, Math.round(v * 10) / 10))
    if (!editing) num.value = price.toFixed(1)
    slider.value = String(price)
    submit.disabled = !num.validity.valid || !num.value || Math.abs(price - api.s.price) < 0.001
  }

  host.addEventListener(
    'input',
    (e) => {
      const el = e.target
      if (!(el instanceof HTMLInputElement)) return
      if (el.matches('[data-search]')) {
        let count = 0
        for (const row of host.querySelectorAll<HTMLElement>('[data-rank]')) {
          row.hidden = !(row.textContent ?? '')
            .toLowerCase()
            .includes(el.value.trim().toLowerCase())
          if (!row.hidden) count++
        }
        const none = host.querySelector<HTMLElement>('[data-none]')
        if (none) none.hidden = !!count
      }
      if (el.matches('[data-slider],[data-price]')) {
        priceInput(Number(el.value), el.hasAttribute('data-price'))
      }
    },
    { signal: ctl.signal },
  )

  host.addEventListener(
    'click',
    (e) => {
      const target = e.target instanceof Element ? e.target : null
      const btn = target?.closest<HTMLButtonElement>('[data-do]')
      if (!btn && !target?.closest('.os-dropdown')) drop.hidden = true
      if (e.target === modal) {
        modal.hidden = true
        focusEl?.focus()
        return
      }
      if (!btn || btn.disabled) return
      const [cmd = '', key = '', value] = (btn.dataset.do ?? '').split(':')
      if (cmd === 'menu') {
        if (drop.hidden) showMenu()
        else drop.hidden = true
        return
      }
      closeMenus()
      switch (cmd) {
        case 'exit':
          api.close()
          break
        case 'app':
          show(key)
          break
        case 'open':
          api.open(key, value)
          break
        case 'back': {
          const prev = stack[--index]
          if (prev) show(prev, false)
          break
        }
        case 'next': {
          const next = stack[++index]
          if (next) show(next, false)
          break
        }
        case 'red':
          if (current) {
            delete positions[current]
            zoomed.delete(current)
          }
          show('home')
          break
        case 'yellow':
          if (current) muted.add(current)
          show('home')
          break
        case 'green':
          if (current) {
            if (zoomed.has(current)) zoomed.delete(current)
            else zoomed.add(current)
            win.classList.toggle('os-max', zoomed.has(current))
            const pos = zoomed.has(current)
              ? ([0, 0] as const)
              : (positions[current] ?? ([0, 0] as const))
            move(pos[0], pos[1])
          }
          break
        case 'date':
          selected = key
          render()
          break
        case 'month': {
          const date = new Date(selected)
          date.setUTCDate(1)
          date.setUTCMonth(date.getUTCMonth() + Number(key))
          selected = date.toISOString().slice(0, 10)
          render()
          break
        }
        case 'mail':
          tab = key
          render()
          break
        case 'plan':
          act('plan', Number(key))
          break
        case 'adjust': {
          const priceEl = host.querySelector<HTMLInputElement>('[data-price]')
          if (priceEl) priceInput(Number(priceEl.value) + Number(key))
          break
        }
        case 'price': {
          const priceEl = host.querySelector<HTMLInputElement>('[data-price]')
          if (priceEl) act('price', Number(priceEl.value))
          break
        }
        case 'ask':
          prompt(key, value)
          break
        case 'confirm':
          act(key, key === 'pledge' ? Number(value) : value)
          break
        case 'cancel':
          focusEl?.focus()
          break
      }
    },
    { signal: ctl.signal },
  )

  toolbar.addEventListener(
    'pointerdown',
    (e) => {
      if (
        e.button ||
        (e.target instanceof Element && e.target.closest('button')) ||
        !current ||
        zoomed.has(current)
      ) {
        return
      }
      const [x, y] = positions[current] ?? [0, 0]
      drag = [e.clientX - x, e.clientY - y]
      toolbar.setPointerCapture(e.pointerId)
    },
    { signal: ctl.signal },
  )
  toolbar.addEventListener(
    'pointermove',
    (e) => {
      if (drag) move(e.clientX - drag[0], e.clientY - drag[1])
    },
    { signal: ctl.signal },
  )
  toolbar.addEventListener(
    'lostpointercapture',
    () => {
      drag = null
    },
    { signal: ctl.signal },
  )
  toolbar.addEventListener(
    'dblclick',
    (e) => {
      if (!(e.target instanceof Element && e.target.closest('button'))) {
        host.querySelector<HTMLButtonElement>('[data-do="green"]')?.click()
      }
    },
    { signal: ctl.signal },
  )
  window.addEventListener(
    'resize',
    () => {
      if (current) {
        const pos = zoomed.has(current)
          ? ([0, 0] as const)
          : (positions[current] ?? ([0, 0] as const))
        move(pos[0], pos[1])
      }
    },
    { signal: ctl.signal },
  )
  host.addEventListener(
    'keydown',
    (e) => {
      if (e.key === 'Escape' && (!modal.hidden || !drop.hidden)) {
        e.stopPropagation()
        closeMenus()
        focusEl?.focus()
      }
      if (!modal.hidden && e.key === 'Tab') {
        e.preventDefault()
        const buttons = modal.querySelectorAll<HTMLButtonElement>('button')
        buttons[document.activeElement === buttons[0] ? 1 : 0]?.focus()
      }
      if (e.target instanceof Element && e.target.matches('[data-price]') && e.key === 'Enter') {
        host.querySelector<HTMLButtonElement>('[data-do="price"]')?.click()
      }
    },
    { signal: ctl.signal },
  )

  show(startTab)
  const frame = requestAnimationFrame(() => {
    const c = silk()
    c.className = 'os-wall'
    host.querySelector('.os-wall')?.replaceWith(c)
  })
  return () => {
    ctl.abort()
    cancelAnimationFrame(frame)
    clearTimeout(timeout)
    host.remove()
  }
}
