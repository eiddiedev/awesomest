import type { StandingEntry } from '../game/simulation/impact'
import { type GameInfo, type GameState, info } from '../game/simulation/model'
import { accounts } from '../game/social/accounts'
import { type DrawableCanvasTexture, gradient, radial, seed, tex } from '../game/world/geo'

const ice = '#f4f9fb'
const mint = '#8ef5d8'
const muted = '#a8bdd4'
const arcs = Math.PI * 2

const dateLabel = (iso: string): string => {
  const d = new Date(iso)
  return `${d.getUTCMonth() + 1}月${d.getUTCDate()}日  周${'日一二三四五六'[d.getUTCDay()] ?? '日'}`
}

function label(
  p: CanvasRenderingContext2D,
  text: string | number,
  x: number,
  y: number,
  size: number,
  weight = 500,
  color = ice,
  maxWidth = 1500,
  align: CanvasTextAlign = 'left',
): void {
  p.fillStyle = color
  p.font =
    weight +
    ' ' +
    size +
    'px -apple-system, BlinkMacSystemFont, "PingFang SC", "Microsoft YaHei", Arial, sans-serif'
  p.textAlign = align
  p.textBaseline = 'middle'
  p.fillText(String(text), x, y, maxWidth)
}

function fill(
  p: CanvasRenderingContext2D,
  color: string | CanvasGradient,
  x: number,
  y: number,
  w: number,
  h: number,
  r = 0,
  edge: string | null = null,
): void {
  p.beginPath()
  if (r > 0) p.roundRect(x, y, w, h, r)
  else p.rect(x, y, w, h)
  p.fillStyle = color
  p.fill()
  if (edge) {
    p.strokeStyle = edge
    p.lineWidth = 1.6
    p.stroke()
  }
}

function dot(
  p: CanvasRenderingContext2D,
  color: string | CanvasGradient,
  x: number,
  y: number,
  r: number,
): void {
  p.beginPath()
  p.arc(x, y, r, 0, arcs)
  p.fillStyle = color
  p.fill()
}

function line(
  p: CanvasRenderingContext2D,
  color: string,
  width: number,
  ...coords: number[]
): void {
  if (coords.length < 2) return
  p.strokeStyle = color
  p.lineWidth = width
  p.beginPath()
  p.moveTo(coords[0]!, coords[1]!)
  for (let i = 2; i < coords.length; i += 2) p.lineTo(coords[i]!, coords[i + 1]!)
  p.stroke()
}

const icons: readonly (readonly [string, string, string | null])[] = [
  ['#66e4cd', '#147b82', 'M12 1.8 22 7.3 12 13 2 7.3Z M2 12l10 5.7L22 12M2 16.5 12 22l10-5.5'],
  ['#a7df7a', '#2c8f62', 'M3 20h18 M4 15l5-6 4 3 7-8m-6 0h6v6M5 19v-1m5 1v-5m5 5v-3m5 3v-6'],
  ['#84aeff', '#4252bc', 'm7 6-5 6 5 6M17 6l5 6-5 6M14 3l-4 18'],
  ['#ffc772', '#d86f28', 'M3 20V10h6v10m0 0V4h6v16m0 0v-7h6v7M2 20h20'],
  [
    '#df9fff',
    '#794bc7',
    'M4 20 20 4M5 13 2 10l6-2 4-4c3-2 8-2 10-2 0 2 0 7-2 10l-4 4-2 6-3-3M5 16l-3 3m6 0-3 3M15 7.5a1.6 1.6 0 1 0 3.2 0 1.6 1.6 0 1 0-3.2 0',
  ],
  [
    '#77c5ff',
    '#1373d4',
    'M4 4.5h16q2 0 2 2v11q0 2-2 2H4q-2 0-2-2v-11q0-2 2-2M3 6l9 7L21 6M3 18l6-7m12 7-6-7',
  ],
  ['#fbfdff', '#d4deed', null],
  ['#35383e', '#07080a', 'M3 3l13.7 18H21L7.5 3ZM20.4 3l-7 8M10 13.7 3.6 21'],
]

export function glyph(
  p: CanvasRenderingContext2D,
  i: number,
  x: number,
  y: number,
  size: number,
  day = 1,
): void {
  const entry = icons[i]
  if (!entry) return
  const [high, low, path] = entry
  p.save()
  p.translate(x, y)
  p.scale(size / 72, size / 72)
  fill(p, gradient(p, 10, 0, 62, 72, high, low), 0, 0, 72, 72, 18, '#ffffff42')
  if (path) {
    p.translate(11, 11)
    p.scale(50 / 24, 50 / 24)
    p.strokeStyle = ice
    p.lineJoin = 'round'
    p.lineCap = 'round'
    p.lineWidth = i === 7 ? 1.55 : 1.94
    p.stroke(new Path2D(path))
  } else {
    p.save()
    p.clip()
    fill(p, '#f96656', 0, 0, 72, 18)
    p.restore()
    label(p, day, 36, 46, 39, 650, '#12213c', 60, 'center')
  }
  p.restore()
}

function brand(p: CanvasRenderingContext2D, x: number, y: number, size: number): void {
  p.save()
  p.translate(x, y)
  p.scale(size / 24, size / 24)
  p.fillStyle = ice
  p.fill(new Path2D('M2 3h12v5H7v9H2zM9 10h13v5h-8v6H9Z'))
  p.restore()
}

function signal(p: CanvasRenderingContext2D, x: number, y: number, w: number): void {
  p.save()
  p.translate(x, y)
  p.scale(w / 24, w / 24)
  p.strokeStyle = ice
  p.lineWidth = 2.25
  p.lineCap = 'round'
  p.stroke(
    new Path2D('M2 8a16 16 0 0 1 20 0M5 12a11 11 0 0 1 14 0M8.5 16a5.5 5.5 0 0 1 7 0M12 19h.1'),
  )
  p.restore()
}

type FoldCurve = readonly [number, number, number, number, number, number, number, number]
type FoldStop = readonly [number, number, number, number, number]

// Render the stationary silk folds once. Every thread follows the same
// cubic, with its control points interpolated across the sheet.
export function silk(): HTMLCanvasElement {
  const c = document.createElement('canvas')
  const w = 1440
  const h = 810
  c.width = w
  c.height = h
  const g = c.getContext('2d')!
  const rand = seed(1741)
  fill(g, gradient(g, 0, 170, w, h, '#070d16', '#101e2d', '#060b15'), 0, 0, w, h)
  dot(g, radial(g, 1180, 430, 570, '#4165787f', '#1f3f5330', '#060b1500'), 1180, 430, 570)
  function fold(
    start: FoldCurve,
    end: FoldCurve,
    colors: readonly FoldStop[],
    count: number,
  ): void {
    const coords = new Float64Array(8)
    g.lineWidth = 1.5
    for (let i = 0; i < count; i++) {
      const t = i / (count - 1)
      const v = t + (rand() - 0.5) / count
      for (let j = 0; j < 8; j++) coords[j] = start[j]! * (1 - v) + end[j]! * v
      const section = colors.findIndex((k) => k[0] >= t)
      const a = colors[Math.max(0, section - 1)]!
      const b = colors[section]!
      const blend = (t - a[0]) / (b[0] - a[0] || 1)
      const alpha = (a[1] * (1 - blend) + b[1] * blend) * (0.82 + 0.32 * rand())
      const red = a[2] + (b[2] - a[2]) * blend
      const green = a[3] + (b[3] - a[3]) * blend
      const blue = a[4] + (b[4] - a[4]) * blend
      g.strokeStyle = 'rgba(' + red + ',' + green + ',' + blue + ',' + alpha + ')'
      g.beginPath()
      g.moveTo(coords[0]!, coords[1]!)
      g.bezierCurveTo(coords[2]!, coords[3]!, coords[4]!, coords[5]!, coords[6]!, coords[7]!)
      g.stroke()
    }
  }
  fold(
    [580, 928, 1080, 655, 643, 272, 1355, -190],
    [1610, 951, 991, 540, 1008, 82, 1726, -92],
    [
      [0, 0, 15, 24, 40],
      [0.26, 0.08, 43, 70, 96],
      [0.52, 0.3, 80, 109, 136],
      [0.64, 0.46, 141, 173, 194],
      [0.72, 0.14, 53, 80, 104],
      [0.84, 0.51, 13, 27, 44],
      [1, 0.12, 9, 15, 26],
    ],
    1300,
  )
  fold(
    [180, 984, 1210, 615, 1144, 618, 1510, -126],
    [820, 918, 428, 103, 978, 788, 1590, 193],
    [
      [0, 0.13, 11, 21, 33],
      [0.23, 0.23, 32, 61, 76],
      [0.49, 0.34, 31, 80, 96],
      [0.7, 0.38, 87, 136, 145],
      [0.813, 0.46, 167, 202, 193],
      [0.86, 0.3, 76, 124, 145],
      [0.92, 0.52, 25, 59, 78],
      [1, 0.56, 10, 24, 38],
    ],
    1400,
  )
  fold(
    [398, 916, 830, 568, 1024, 832, 1566, 241],
    [310, 1304, 876, 642, 1500, 1118, 1592, 373],
    [
      [0, 0.56, 16, 34, 47],
      [0.035, 0.67, 50, 78, 99],
      [0.093, 0.38, 78, 101, 117],
      [0.24, 0.22, 43, 53, 73],
      [0.53, 0.39, 13, 23, 40],
      [1, 0.55, 10, 18, 30],
    ],
    900,
  )
  const shade = g.createLinearGradient(0, 0, w, 0)
  shade.addColorStop(0, '#070d16ba')
  shade.addColorStop(0.38, '#08101ef2')
  shade.addColorStop(0.66, '#111d2d22')
  shade.addColorStop(1, '#0e18280a')
  fill(g, shade, 0, 0, w, h)
  fill(g, gradient(g, 0, 0, 0, h, '#0512243a', '#040c1900', '#0409167d'), 0, 0, w, h)
  return c
}

function primary(
  p: CanvasRenderingContext2D,
  s: GameState,
  n: GameInfo,
  wall: HTMLCanvasElement,
): void {
  p.drawImage(wall, 0, 0)
  fill(p, '#071128ba', 0, 0, 1440, 65)
  brand(p, 34, 13, 40)
  label(p, s.company, 90, 35, 30, 620, ice, 448)
  signal(p, 970, 13, 39)
  label(p, dateLabel(s.date), 1262, 35, 29, 560, ice, 222, 'right')
  label(p, '9:41', 1398, 35, 31, 600, ice, 115, 'right')
  const done = s.progress >= 100
  dot(p, '#74f9d924', 101, 211, 20)
  dot(p, mint, 101, 211, 10)
  label(p, done ? '训练完成' : n.ready ? '已可发布' : '训练中', 134, 214, 38, 600, mint)
  label(p, s.model, 80, 321, 113, 710, ice, 668)
  label(p, `${s.progress}%`, 88, 427, 62, 650, ice, 220)
  label(
    p,
    done ? `智能指数 +${s.tuning}` : '+' + n.pace + '% / 天',
    682,
    432,
    34,
    520,
    '#c8ddef',
    325,
    'right',
  )
  fill(p, '#a5d2ff38', 90, 485, 594, 18, 9)
  fill(
    p,
    gradient(p, 90, 0, 684, 0, '#43c2ae', '#98ffdc'),
    90,
    485,
    (594 * s.progress) / 100,
    18,
    9,
  )
  const plan = n.plans[s.plan]!
  label(p, plan.name + '   ·   ' + plan.gpu + ' 张 GPU', 88, 557, 34, 540, '#c3d6e6', 648)
  fill(
    p,
    gradient(p, 0, 664, 0, 782, '#53688485', '#2d4057b9'),
    301,
    662,
    838,
    117,
    36,
    '#dbeeff52',
  )
  for (let i = 0; i < 8; i++) glyph(p, i, 329 + 100 * i, 678, 80, Number(s.date.slice(-2)))
  dot(p, mint, 369, 769, 4.5)
}

// Project the actual evaluation ranges at each training checkpoint. This
// also works on day one, before the first daily snapshot has been recorded.
function estimatePlot(p: CanvasRenderingContext2D, s: GameState, n: GameInfo): void {
  const pts: { progress: number; low: number; high: number }[] = []
  for (let i = 0; i <= 20; i++) {
    const progress = i * 5
    const forecast = info({ ...s, progress, tuning: progress === 100 ? s.tuning : 0 })
    const [lowStr, highStr] = forecast.range.split('–')
    pts.push({ progress, low: Number(lowStr), high: Number(highStr) })
  }
  const [lowStr, highStr] = n.range.split('–')
  const low = Number(lowStr)
  const high = Number(highStr)
  const upper = Math.ceil(Math.max(n.peak, ...pts.map((v) => v.high)) + 1)
  const lower = Math.floor(Math.min(n.peak, ...pts.map((v) => v.low)) - 1)
  const x = (t: number): number => 56 + t * 7.8
  const y = (v: number): number => 1440 - ((v - lower) * 223) / (upper - lower)
  const now = x(s.progress)
  const midpoint = y((low + high) * 0.5)
  label(p, s.model + ' 智能指数预估', 48, 1112, 43, 640, ice, 481)
  label(p, n.range, 849, 1112, 52, 660, mint, 396, 'right')
  const baseline = y(n.peak)
  for (let i = 0; i <= 4; i++) {
    line(p, '#92acbb22', 2, x(i * 25), 1208, x(i * 25), 1440)
    line(p, '#92acbb22', 2, 56, 1440 - i * 56, 836, 1440 - i * 56)
  }
  p.beginPath()
  for (const pt of pts) p.lineTo(x(pt.progress), y(pt.high))
  for (let i = pts.length - 1; i >= 0; i--) p.lineTo(x(pts[i]!.progress), y(pts[i]!.low))
  p.closePath()
  p.fillStyle = gradient(p, 0, 1208, 0, 1440, '#64dfc049', '#64dfc01a')
  p.fill()
  const center = pts.flatMap((pt) => [x(pt.progress), y((pt.low + pt.high) / 2)])
  p.save()
  p.setLineDash([15, 11])
  line(p, '#72b6b5', 6, ...center)
  line(p, '#e9b677', 4, 56, baseline, 836, baseline)
  p.restore()
  p.save()
  p.beginPath()
  p.rect(50, 1190, now - 50, 260)
  p.clip()
  line(p, mint, 7, ...center)
  p.restore()
  line(p, '#9df4e3aa', 3, now, midpoint, now, 1440)
  dot(p, '#a2fff228', now, midpoint, 27)
  dot(p, mint, now, midpoint, 13)
  label(
    p,
    '最高智能指数 ' + n.peak.toFixed(1),
    56,
    Math.min(baseline - 30, 1185),
    33,
    600,
    '#f0b77a',
    407,
  )
  label(p, '0%', 52, 1486, 33, 500, muted)
  label(p, '100%', 843, 1486, 33, 500, muted, 156, 'right')
  label(p, '训练进度 ' + s.progress + '%', 445, 1486, 36, 560, ice, 390, 'center')
}

// Both office boards have six rows. Always reserve a row for the player's model.
export function rankingRows(n: { board: readonly StandingEntry[] }): StandingEntry[] {
  const rows = n.board.slice(0, 6)
  // A tie can put the sixth-ranked model in the seventh slot.
  if (!rows.some((item) => item.player)) {
    const player = n.board.find((item) => item.player)
    if (player) rows[5] = player
  }
  return rows
}

function ranking(
  p: CanvasRenderingContext2D,
  s: GameState,
  n: GameInfo,
  rows: readonly StandingEntry[],
): void {
  const gold = '#ffc687'
  const thin = '#adc9d42f'
  fill(p, gradient(p, 0, 80, 730, 1600, '#132331', '#0b131d', '#101c27'), 0, 0, 900, 1600)
  const player = rows.find((item) => item.player)!
  label(p, '瘫坐指数总榜', 46, 86, 63, 675, ice)
  dot(p, '#5effda26', 640, 83, 19)
  dot(p, mint, 640, 83, 9)
  label(p, '本局模拟', 849, 86, 40, 590, mint, 177, 'right')
  line(p, thin, 3, 44, 155, 854, 155)
  label(p, '排名', 45, 202, 34, 520, muted)
  label(p, '模型', 143, 202, 34, 520, muted)
  label(p, '智能指数', 607, 202, 31, 520, muted, 148, 'right')
  label(p, '瘫坐指数', 849, 202, 38, 650, mint, 200, 'right')
  rows.forEach((item, i) => {
    const top = 244 + i * 114
    const y = top + 54
    const me = item.player
    const rank = item.rank
    if (me) {
      fill(
        p,
        gradient(p, 0, 0, 900, 0, '#18504d', '#163f40', '#143337'),
        21,
        top,
        858,
        108,
        13,
        '#64e4c153',
      )
      fill(p, mint, 22, top + 15, 8, 78, 4)
    } else if (i !== 0 && !rows[i - 1]!.player) {
      line(p, thin, 1.6, 44, top - 4, 852, top - 4)
    }
    const color = me ? mint : rank === 1 ? gold : ice
    label(
      p,
      String(rank).padStart(2, '0'),
      79,
      y + 2,
      44,
      610,
      me || rank === 1 ? color : '#8da6ba',
      71,
      'center',
    )
    label(p, item.name, 143, y + 2, 46, me ? 700 : 580, color, me ? 235 : 332)
    if (me) label(p, '我司', 398, y + 3, 32, 580, mint, 80)
    label(p, item.intelligence.toFixed(1), 607, y + 2, 39, 530, muted, 133, 'right')
    label(p, item.index.toFixed(1), 848, y + 2, 61, 690, color, 198, 'right')
  })
  line(p, thin, 3, 44, 932, 852, 932)
  label(p, s.company, 47, 987, 40, 570, muted, 362)
  const gap = n.leader - player.index
  label(
    p,
    n.rank === 1 ? (player.tied ? '并列第一' : '总榜第一') : '距榜首 ' + gap.toFixed(1) + ' 点',
    849,
    987,
    47,
    650,
    mint,
    413,
    'right',
  )
  line(p, thin, 3, 44, 1042, 852, 1042)
  estimatePlot(p, s, n)
  fill(p, '#08111c', 0, 1535, 900, 65)
  label(p, 'AI INDEX   /   SF', 44, 1570, 30, 620, muted)
  label(p, s.date, 849, 1570, 32, 600, muted, 343, 'right')
}

function lockScreen(p: CanvasRenderingContext2D, s: GameState, n: GameInfo): void {
  fill(p, gradient(p, 70, 0, 340, 880, '#141f3e', '#425b9a', '#926c8d', '#24213b'), 0, 0, 410, 880)
  p.save()
  p.translate(197, 475)
  p.rotate(-0.6)
  const blobs: readonly (readonly [number, number, string])[] = [
    [184, -30, '#f19583'],
    [-104, 143, '#849cf9'],
    [105, 91, '#4cb2c4'],
  ]
  for (const [x, y, color] of blobs) {
    p.save()
    p.translate(x, y)
    p.scale(0.93, 1.36)
    dot(p, radial(p, 0, 0, 252, color + '00', color + '27', color + '88', color + '00'), 0, 0, 252)
    p.restore()
  }
  p.restore()
  fill(p, '#02040a', 137, 16, 136, 36, 18)
  dot(p, '#17243e', 254, 34, 7)
  signal(p, 306, 19, 28)
  fill(p, '#dfe9ff', 341, 24, 35, 17, 5)
  fill(p, '#dfe9ff9e', 378, 29, 3, 7, 1)
  label(p, dateLabel(s.date), 205, 129, 31, 550, ice, 320, 'center')
  label(p, '9:41', 205, 220, 126, 620, ice, 354, 'center')
  glyph(p, 7, 143, 338, 124)
  const read = s.social.read?.bell === s.date
  const reply = s.social.responses?.find((p) => !s.social.hidden?.includes(p.id))
  const notices: readonly (readonly [string, string])[] = [
    reply
      ? [accounts[reply.user].name, `回复了你 · ${(reply.zh || reply.body).slice(0, 12)}`]
      : ['AI Index', `${s.current} 瘫坐指数榜第 ${n.rank}`],
    ['Mission Capital', s.pledge ? `关注智能指数 ${s.pledge} 的承诺` : '邀请你讨论新一轮融资'],
  ]
  notices.forEach(([name, body], i) => {
    const y = 522 + i * 125
    fill(p, '#e1e9ffcc', 17, y, 376, 110, 23, '#ffffff54')
    glyph(p, 7, 34, y + 29, 53)
    label(p, name, 101, y + 35, 26, 675, '#0c1a2d', 270)
    label(p, body, 101, y + 75, 24, 525, '#253149', 271)
    if (!read) dot(p, '#2484ed', 369, y + 28, 6)
  })
  fill(p, '#f3f4ffda', 132, 849, 146, 7, 4)
}

// The desk only needs its lock screen. Keep the large monitor canvases out of its lifetime.
export function handsetDisplay(s: GameState) {
  const phone = tex(410, 880)
  const refreshPhone = () => phone.draw((p) => lockScreen(p, s, info(s)))
  refreshPhone()
  return { phone, refreshPhone }
}

export interface OfficeMonitors {
  main: DrawableCanvasTexture
  rank: DrawableCanvasTexture
  phone: DrawableCanvasTexture
  refresh: () => void
}

export function monitors(state: GameState | (() => GameState)): OfficeMonitors {
  const main = tex(1440, 810)
  const rank = tex(900, 1600)
  const phone = tex(410, 880)
  const wallpaper = silk()
  const screenKeys: { a?: string; b?: string; c?: string; rank?: number } = {}
  function refresh(): void {
    const s = typeof state === 'function' ? state() : state
    const a = [s.company, s.date, s.model, s.plan, s.progress, s.gpu, s.arch, s.tuning].join('|')
    const n = info(s)
    const rows = rankingRows(n)
    const b = [
      s.company,
      s.model,
      s.date,
      s.progress,
      s.data,
      s.arch,
      s.tuning,
      n.peak,
      n.range,
      ...rows.map((row) =>
        [row.rank, row.name, row.index, row.intelligence, row.player, row.tied].join('='),
      ),
    ].join('|')
    const c = [
      s.current,
      s.date,
      s.pledge,
      s.social.read?.bell,
      s.social.responses?.[0]?.id,
      s.social.hidden?.length,
    ].join('|')
    const rankingsChanged = screenKeys.b !== b
    if (a === screenKeys.a && !rankingsChanged && c === screenKeys.c) return
    if (a !== screenKeys.a) main.draw((p) => primary(p, s, n, wallpaper))
    if (rankingsChanged) rank.draw((p) => ranking(p, s, n, rows))
    if (c !== screenKeys.c || screenKeys.rank !== n.rank) phone.draw((p) => lockScreen(p, s, n))
    Object.assign(screenKeys, { a, b, c, rank: n.rank })
  }
  refresh()
  return { main, rank, phone, refresh }
}
