import { funds, type GameInfo, type PledgeOffer } from '../game/simulation/model'
import {
  accounts,
  fromHandle,
  gameMentions,
  isPersonId,
  type PersonId,
  personIds,
} from '../game/social/accounts'
import { localReply, respond, writerRequest } from '../game/social/replies'
import {
  extraPost,
  homeFeed,
  nextWave,
  openSocial,
  threadLinks,
  writingSlot,
} from '../game/social/timeline'
import type { ChatMessage, SocialPost as PhonePost } from '../game/social/types'
import { writeCopy } from '../game/social/writer'
import type { DeviceApi } from './desktop'
import deskPhoto from './media/hq-desk.jpg'
import officePhoto from './media/hq-office.jpg'
import { avatars, boardArt } from './phoneArt'

// Posts and interactions stay in the game. Only the optional writer can supply new copy.
const ESC_MAP: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
}
const esc = (text: unknown): string =>
  String(text ?? '').replace(/[&<>"']/g, (ch) => ESC_MAP[ch] ?? ch)
const compact = (x: number): string =>
  x >= 100000000
    ? `${(x / 100000000).toFixed(1)}亿`
    : x >= 1000000
      ? `${Math.round(x / 10000)}万`
      : x >= 10000
        ? `${Math.round(x / 1000) / 10}万`
        : x >= 1000
          ? `${Math.round(x / 100) / 10}k`
          : String(Math.round(x))

const paths = {
  x: 'M2 2h6.6l5.04 6.72L19.57 2H22l-7.24 8.2L22.75 22h-6.61l-5.42-7.54L4.05 22H1.59l8.01-9.04ZM5.3 3.65l11.69 16.72h2.57L7.71 3.65Z',
  plus: 'M3 12h18M12 3v18',
  close: 'M5 5l14 14m0-14L5 19',
  back: 'M4 12h16M11 5l-7 7 7 7',
  more: 'M5 10.4a1.6 1.6 0 1 1 0 3.2 1.6 1.6 0 1 1 0-3.2m7 0a1.6 1.6 0 1 1 0 3.2 1.6 1.6 0 1 1 0-3.2m7 0a1.6 1.6 0 1 1 0 3.2 1.6 1.6 0 1 1 0-3.2',
  home: 'M2.9 9.2 12 2l9.1 7.2V21h-6.4v-5.8a2.7 2.7 0 1 0-5.4 0V21H2.9Z',
  homeOn: 'M2 8.8 12 1l10 7.8v13h-7.5v-6a2.5 2.5 0 1 0-5 0v6H2Z',
  search: 'M17 17l4.5 4.5M19.2 10.9a8.3 8.3 0 1 1-16.6 0 8.3 8.3 0 1 1 16.6 0Z',
  grok: 'M19.3 2.1 21.9.9l-1.5 2.9L4.6 21.8l-2.8 1.4 1.6-3.1ZM16.7 3.3l-1.62 1.84A7.55 7.55 0 0 0 5 14.98l-1.7 1.91A9.94 9.94 0 0 1 16.7 3.3M7.4 20.8l1.56-1.9a7.55 7.55 0 0 0 10.07-9.86l1.63-1.91A9.94 9.94 0 0 1 7.4 20.8',
  bell: 'M3.2 18.1c1.6-2.3 2-3.4 2-7.5 0-3.9 2.7-7.8 6.8-7.8s6.8 3.9 6.8 7.8c0 4.1.4 5.2 2 7.5ZM9.7 20.6a2.7 2.7 0 0 0 4.6 0',
  bellOn:
    'M2 19c1.6-2.4 2.3-4.3 2.3-8.9C4.3 5.5 7.6 2 12 2s7.7 3.5 7.7 8.1c0 4.6.7 6.5 2.3 8.9ZM9 20.3h6c-.8 3.3-5.2 3.3-6 0',
  mail: 'M5 4.5h14q2.4 0 2.4 2.5v10q0 2.5-2.4 2.5H5q-2.4 0-2.4-2.5V7q0-2.5 2.4-2.5ZM3 7l9 6 9-6',
  mailOn:
    'M4 4h16a2.3 2.3 0 0 1 2.2 1.6L12 12 1.8 5.6A2.3 2.3 0 0 1 4 4M1.5 7.7 12 14.4 22.5 7.7V18a2 2 0 0 1-2 2h-17a2 2 0 0 1-2-2Z',
  reply: 'M11 3h2.3a8 8 0 0 1 8 8c0 4.3-3.7 8-11.8 11l.32-3.08A8 8 0 0 1 11 3Z',
  repeat: 'M2 9l4-4 4 4M6 5v10q0 3 3 3h4M22 15l-4 4-4-4m4 4V9q0-3-3-3h-4',
  heart: 'M12 21S2 15.1 2 9.2c0-6.1 6.5-7.6 10-3.1 3.5-4.5 10-3 10 3.1C22 15.1 12 21 12 21Z',
  book: 'M5 3.7q0-1 1-1h12q1 0 1 1V22l-7-4.8L5 22Z',
  share: 'M4 15v4a1.5 1.5 0 0 0 1.5 1.5h13A1.5 1.5 0 0 0 20 19v-4M12 15V3M7 8l5-5 5 5',
  stats: 'M4 20V10M9.4 20V3M14.6 20V12M20 20V7',
  edit: 'M4 16 16 4l4 4L8 20l-5 1ZM13 7l4 4',
  refresh: 'M21 4v6h-6M3 20v-6h6M4 9a8.5 8.5 0 0 1 16-1l1 2M3 14l1 2a8.5 8.5 0 0 0 16-1',
  filter:
    'M3 7h9m5 0h4M3 17h3m5 0h10M17 7a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0ZM11 17a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0Z',
  check: 'M4 12l5 5L20 6',
  send: 'M3 3l19 9-19 9 2-9Zm2 9h16',
  user: 'M16.6 7a4.6 4.6 0 1 1-9.2 0 4.6 4.6 0 1 1 9.2 0ZM3 21a9 7 0 0 1 18 0Z',
  chart: 'M3 20h18M5 15l5-6 4 3 6-8m-6 0h6v6',
  star: 'M12 1Q13 11 23 12 13 13 12 23 11 13 1 12 11 11 12 1',
  pin: 'M7 3h10l-1 7 3 4H5l3-4ZM12 14v8',
  cash: 'M2 5h20v14H2ZM15.3 12a3.3 3.3 0 1 1-6.6 0 3.3 3.3 0 1 1 6.6 0ZM5 12h.2m13.6 0h.2',
} as const

type PathId = keyof typeof paths

function icon(k: PathId, fill = false): string {
  const solid = fill || k.endsWith('On') || ['x', 'more', 'grok', 'star'].includes(k)
  return `<span class="xp-glyph" aria-hidden="true"><svg viewBox="0 0 24 24" class="${solid ? 'xp-fill' : ''}"><path d="${paths[k]}" fill-rule="evenodd"/></svg></span>`
}

const verified =
  '<span class="xp-verified" aria-label="已认证"><svg viewBox="0 0 24 24" style="stroke:none;fill:currentColor"><path d="M12 1a4 4 0 0 1 3.3 1.8 4 4 0 0 1 5 4.7 4.9 4.9 0 0 1 .1 9 4.2 4.2 0 0 1-5.1 4.7 4.1 4.1 0 0 1-6.6 0 4.2 4.2 0 0 1-5.1-4.7 4.9 4.9 0 0 1 .1-9 4 4 0 0 1 5-4.7A4 4 0 0 1 12 1"/><path d="m7 12 3.2 3.1 6.6-6.7" fill="none" stroke="#000" stroke-width="2.3"/></svg></span>'
const signals =
  '<svg viewBox="0 0 74 16" aria-hidden="true"><rect x="0" y="9" width="3.5" height="5" rx=".9"/><rect x="5" y="7" width="3.5" height="7" rx=".9"/><rect x="10" y="4" width="3.5" height="10" rx=".9"/><rect x="15" y="2" width="3.5" height="12" rx=".9"/><path d="M23 5a13.5 13.5 0 0 1 18 0l-2.1 2.1a10.5 10.5 0 0 0-13.8 0Zm3.4 3.4a8.4 8.4 0 0 1 11.2 0l-2 2.1a5.5 5.5 0 0 0-7.2 0ZM30 12a3.3 3.3 0 0 1 4.3 0L32 14.5Z"/><rect x="45.8" y="1.8" width="24.4" height="12.4" rx="3.4" stroke="currentColor" opacity=".5" stroke-width="1" fill="none"/><path d="M72 6v4a2.4 2.4 0 0 0 0-4" opacity=".55"/><rect x="47.5" y="3.5" width="20.5" height="9" rx="2"/></svg>'

type NavViewId = 'home' | 'search' | 'grok' | 'bell' | 'mail'
type ViewName =
  NavViewId | 'recipients' | 'following' | 'books' | 'profile' | 'chat' | 'detail' | 'compose'
type ListKey = 'likes' | 'reposts' | 'books' | 'hidden' | 'follows'

interface ViewState {
  name: ViewName
  key: string
  tab: number
  query: string
  scroll: number
  draft: string
  pledge: number
  quote?: string
  original?: string | undefined
}

const btn = (action: string, label: string, html: string, cls = ''): string =>
  `<button type="button" data-xp="${esc(action)}" aria-label="${esc(label)}" class="${cls}">${html}</button>`
const tool = (action: string, label: string, glyph: PathId, cls = ''): string =>
  btn(action, label, icon(glyph), `xp-tool ${cls}`)
const pill = (action: string, label: string, cls = ''): string =>
  btn(action, label, esc(label), `xp-pill ${cls}`)
const empty = (title: string, text: string): string =>
  `<div class="xp-empty"><b>${esc(title)}</b><div class="xp-quiet">${esc(text)}</div></div>`

let serial = 0

function art(model: string, rank: number, index: string, night = false): string {
  const id = `xpArt${++serial}`
  const stars = Array.from(
    { length: 100 },
    (_, i) =>
      `<circle cx="${(i * i * 19 + 47 * i) % 768}" cy="${(i * 179 + 41) % 359}" r="${0.3 + (i % 7) * 0.16}" fill="white" opacity="${0.1 + (i % 5) * 0.15}"/>`,
  ).join('')
  const rings = Array.from({ length: 52 }, (_, i) => {
    const t = i / 51
    const a = Math.sin(t * 3.14)
    return `<ellipse cx="540" cy="204" rx="${130 + 52 * a}" ry="${109 - 82 * a}" transform="rotate(${-63 + 126 * t} 540 204)" stroke="url(#${id}a)" opacity="${0.4 + a * 0.58}" stroke-width="1.8"/>`
  }).join('')
  const colors: readonly [string, string, string] = night
    ? ['#602c08', '#ff7820', '#ffeb9e']
    : ['#082372', '#296cff', '#81f3ff']
  const description = model ? `${model} 瘫坐指数 ${index}，总榜第 ${rank}` : '个人页封面'
  return `<svg viewBox="0 0 760 390" role="img" aria-label="${esc(description)}"><defs><radialGradient id="${id}b" cx="73%" cy="49%" r="64%"><stop stop-color="${colors[1]}"/><stop offset=".34" stop-color="${colors[0]}"/><stop offset=".95" stop-color="#030817"/></radialGradient><linearGradient id="${id}a" x1="0" y1="0" x2=".88" y2="1"><stop stop-color="#fff"/><stop offset=".23" stop-color="${colors[2]}"/><stop offset=".51" stop-color="${colors[1]}"/><stop offset=".78" stop-color="#fff"/><stop offset="1" stop-color="${colors[1]}"/></linearGradient></defs>
 <rect width="760" height="390" fill="url(#${id}b)"/>${stars}${rings}
 <g fill="white" font-family="Arial,sans-serif" visibility="${model ? 'visible' : 'hidden'}"><text x="41" y="59" font-size="22" letter-spacing="4" font-weight="700">AI INDEX</text>
 <text x="37" y="176" font-size="${Math.min(53, 570 / Math.max(1, model.length))}" font-weight="700" letter-spacing="-2">${esc(model.slice(0, 22))}</text>
 <text x="39" y="258" font-size="72" font-weight="700" fill="${colors[2]}">${esc(index)}</text><text x="40" y="344" font-size="30" font-weight="600">瘫坐指数总榜　/　NO. ${esc(rank)}</text></g></svg>`
}

export function mountPhone(root: HTMLElement, api: DeviceApi, startView = 'home'): () => void {
  const s = api.s
  const db = openSocial(s, api.info())
  const controller = new AbortController()
  const aiEnabled = !!import.meta.env.VITE_SOCIAL_ENDPOINT
  let syncing = false
  let freshTimer: ReturnType<typeof setTimeout> | undefined
  const pending = new Map<string, { post: PhonePost; timer: ReturnType<typeof setTimeout> }>()

  const views: Record<NavViewId, string> = {
    home: '主页',
    search: '搜索',
    grok: 'Grok',
    bell: '通知',
    mail: '私信',
  }
  const state = (name: ViewName, key = ''): ViewState => ({
    name,
    key,
    tab: 0,
    query: '',
    scroll: 0,
    draft: '',
    pledge: 0,
  })

  let current: ViewState = state(startView === 'compose' ? 'compose' : 'home')
  let stack: ViewState[] = []
  let data: GameInfo = api.info()
  let events: (readonly [PersonId, string, string, boolean?])[] = []
  let timeline: PhonePost[] = []
  let all: PhonePost[] = []
  let cached: Record<string, PhonePost> = Object.create(null) as Record<string, PhonePost>
  let wait: ReturnType<typeof setTimeout> | undefined
  let layer = false
  let actionPost = ''
  let destroyed = false

  if (startView === 'compose') stack.push(state('home'))

  const host = document.createElement('div')
  host.className = 'xp-wrap'
  host.innerHTML = `<div class="xp-phone" role="dialog" aria-modal="true" aria-label="手机 · X">
 ${btn('close', '关闭手机', icon('close'), 'xp-close')}
 <div class="xp-screen"><div class="xp-status"><span class="xp-time">9:41</span><div class="xp-island"><span>游戏模拟</span></div>${signals}</div>
 <div class="xp-app" tabindex="-1"></div>${btn('close', '放下手机', '', 'xp-homebar')}
 <div class="xp-layer" hidden></div><div class="xp-toast" role="status" hidden></div></div></div>`
  root.append(host)

  const find = <T extends HTMLElement = HTMLElement>(q: string): T | null =>
    host.querySelector<T>(q)
  const app = find('.xp-app')!
  const layers = find('.xp-layer')!
  const toast = find('.xp-toast')!
  const scroll = (): HTMLElement | null => find('.xp-scroller')
  const say = (msg: string, postId = ''): void => {
    clearTimeout(wait)
    toast.classList.toggle('xp-notice', !!postId)
    if (postId) toast.innerHTML = btn(`detail:${postId}`, msg, `${esc(msg)}<b>查看</b>`)
    else toast.textContent = msg
    toast.hidden = false
    wait = setTimeout(
      () => {
        toast.hidden = true
      },
      postId ? 3700 : 2100,
    )
  }
  const display = (id: PersonId): string => (id === 'me' ? s.company : accounts[id].name)
  const name = (id: PersonId): string =>
    `<span class="xp-name xp-${accounts[id].badge}"><span>${esc(display(id))}</span>${accounts[id].badge === 'none' ? '' : verified}</span>`
  const handle = (id: PersonId): string =>
    `<span class="xp-user xp-ellipsis">@${accounts[id].handle}</span>`
  const avatarArt = (id: PersonId): string =>
    `<img src="${esc(avatars[id])}" alt="" width="256" height="256" draggable="false">`
  const ava = (id: PersonId, cls = ''): string =>
    btn(
      cls === 'xp-big' ? `portrait:${id}` : `profile:${id}`,
      cls === 'xp-big' ? `查看 ${display(id)} 的头像` : display(id),
      avatarArt(id),
      `xp-avatar ${accounts[id].badge === 'gold' ? 'xp-brand ' : ''}${cls}`,
    )
  const by = (id: PersonId, timeStr: string, moreHtml = ''): string =>
    `<div class="xp-by">${btn(`profile:${id}`, display(id), name(id), 'xp-author')}${handle(id)}${timeStr ? `<span class="xp-when">· ${esc(timeStr)}</span>` : ''}${moreHtml}</div>`
  const closeBtn = tool('close', '关闭手机', 'close', 'xp-mobileclose')
  const bar = (label: string, end = '', backBtn = true): string =>
    `<div class="xp-top"><div class="xp-bar">${backBtn ? tool('back', '返回', 'back') : ava('me', 'xp-mini')}<span class="xp-ellipsis">${esc(label)}</span></div><div class="xp-utility">${end}${closeBtn}</div></div>`
  const tabs = (labels: readonly string[]): string =>
    `<div class="xp-tabs">${labels.map((l, i) => btn(`tab:${i}`, l, `<span>${l}</span>`, current.tab === i ? 'xp-selected' : '')).join('')}</div>`
  const time = (p: PhonePost): string =>
    p.date === s.date ? p.age || '刚刚' : `${p.date.slice(5).replace('-', '月')}日`
  const postsBy = (id: string): PhonePost[] =>
    all.filter((p) => p.reply === id && !exists('hidden', p.id))
  function postText(text: string): string {
    return esc(text).replace(
      /(?<!&)#[a-zA-Z0-9_\u4e00-\u9fff]+|(?<![\w@])@[a-zA-Z0-9_]+/g,
      (token) => {
        if (token.startsWith('#')) return btn(`tag:${token}`, token, token, 'xp-link')
        const user = fromHandle(token.slice(1))
        return user ? btn(`profile:${user}`, token, token, 'xp-link') : token
      },
    )
  }
  function content(p: PhonePost): string {
    const generated = p.generated ? '<span class="xp-ai">AI 生成</span>' : ''
    const translation = p.zh ? `<div class="xp-zh" lang="zh-CN">${postText(p.zh)}</div>` : ''
    return `${generated}<div class="xp-copy" lang="${accounts[p.user].lang}">${postText(p.body)}${translation}</div>`
  }

  function poll(p: PhonePost): string {
    if (!p.poll) return ''
    const vote = db.votes[p.id]
    const total = p.poll.reduce((n, [, count]) => n + count, 0) + Number(vote !== undefined)
    const options = p.poll
      .map(([label, count], i) => {
        if (vote === undefined) return btn(`vote:${p.id}:${i}`, label, esc(label), 'xp-choice')
        const pct = Math.round(((count + Number(vote === i)) * 1000) / total) / 10
        return `<div class="xp-result ${vote === i ? 'xp-voted' : ''}"><div style="width:${pct}%"></div><span>${esc(label)} ${vote === i ? icon('check') : ''}</span><b>${pct}%</b></div>`
      })
      .join('')
    return `<div class="xp-poll">${options}<span class="xp-quiet">${total.toLocaleString('en-US')} 票 · ${vote === undefined ? '单选' : '已投票'}</span></div>`
  }

  function quote(id?: string): string {
    if (!id) return ''
    const p = cached[id]
    if (!p || exists('hidden', id)) return '<div class="xp-quote xp-quiet">原帖已隐藏</div>'
    return `<div class="xp-quote" role="button" tabindex="0" data-xp="detail:${esc(id)}"><div class="xp-quoted-by">${ava(p.user, 'xp-tiny')}${by(p.user, time(p))}</div>${content(p)}${picture(p)}</div>`
  }
  const exists = (k: ListKey, id: string): boolean => (db[k] as string[]).includes(id)
  const toggle = (k: ListKey, id: string): void => {
    const list = db[k] as string[]
    const idx = list.indexOf(id)
    if (idx >= 0) list.splice(idx, 1)
    else list.unshift(id)
  }
  const orderedMine = (): PhonePost[] => db.mine.filter((p) => !p.reply)
  const follow = (id: PersonId): string =>
    pill(
      `follow:${id}`,
      exists('follows', id) ? '正在关注' : '关注',
      exists('follows', id) ? 'xp-outline' : '',
    )

  function seed(): void {
    data = api.info()
    const player = data.board.find((i) => i.player)!
    timeline = homeFeed(db, s.pledge)
    all = [...db.responses, ...db.mine, ...db.feed]
    cached = Object.create(null) as Record<string, PhonePost>
    for (const p of [...Object.values(db.archive), ...all]) cached[p.id] = p
    events = [
      ...db.responses
        .filter((p) => !exists('hidden', p.id))
        .map((p) => [p.user, `回复了你 · ${p.zh || p.body}`, `detail:${p.id}`, true] as const),
      [
        'lab',
        `${s.current} 瘫坐指数 ${player.index.toFixed(1)}，总榜${player.tied ? '并列' : ''}第 ${player.rank}。`,
        `detail:pulse-${s.day}`,
      ],
      ['leak', `在帖子中提到了 ${s.company}。`, `detail:seats-${s.day}`, true],
      [
        'fin',
        s.pledge ? `正关注你承诺的智能指数目标 ${s.pledge}。` : '邀请你讨论新一轮融资。',
        'chat:fin',
      ],
    ]
  }

  function nav(): string {
    const section = [...stack, current].reverse().find((v) => v.name in views)?.name || 'home'
    const items = ['home', 'search', 'compose', 'bell', 'mail'] as const
    return `<div class="xp-nav">${items
      .map((k) => {
        if (k === 'compose') return btn('compose', '发布新帖或融资预告', icon('plus'), 'xp-fab')
        const active = k === section
        const dot =
          (k === 'bell' && db.read.bell !== s.date) ||
          (k === 'mail' && (['fin', 'dev'] as const).some((id) => db.read[id] !== s.date))
        const onKey = `${k}On` as PathId
        const iconKey: PathId = active && onKey in paths ? onKey : k
        return btn(
          `nav:${k}`,
          views[k],
          icon(iconKey) + (dot ? '<i class="xp-dot"></i>' : ''),
          active ? 'xp-active' : '',
        )
      })
      .join('')}</div>`
  }

  function repostCount(p: PhonePost): number {
    return (
      p.metrics[1] +
      Number(exists('reposts', p.id)) +
      db.mine.filter((post) => post.quote === p.id).length
    )
  }
  function totals(p: PhonePost): string {
    return `<div class="xp-totals"><b>${compact(repostCount(p))}</b> 转帖　<b>${compact(p.metrics[2] + Number(exists('likes', p.id)))}</b> 喜欢</div>`
  }

  function actions(p: PhonePost, isDetail = false): string {
    const id = p.id
    const action = (
      key: string,
      k: PathId,
      label: string,
      metric: -1 | 0 | 1 | 2 | 3,
      className = '',
    ): string => {
      const chosen = Boolean(className && exists(key as ListKey, id))
      const count =
        metric === -1
          ? ''
          : metric === 1
            ? repostCount(p)
            : p.metrics[metric] + Number(chosen) + (metric === 0 ? postsBy(id).length : 0)
      const shown = typeof count === 'number' && count && !isDetail ? compact(count) : ''
      return btn(
        `${key}:${id}`,
        (chosen ? '取消' : '') + label + (count ? ` ${count}` : ''),
        icon(k, chosen && k !== 'repeat') + (shown ? `<span class="xp-count">${shown}</span>` : ''),
        chosen ? className : '',
      )
    }
    return `<div class="xp-interactions" data-actions="${esc(id)}">${action('reply', 'reply', '回复', 0)}${action('reposts', 'repeat', '转帖', 1, 'xp-shared')}${action('likes', 'heart', '喜欢', 2, 'xp-hot')}${action('stats', 'stats', '查看浏览量', 3)}<div class="xp-pair">${action('books', 'book', '收藏', -1, 'xp-saved')}${action('share', 'share', '分享', -1)}</div></div>`
  }

  const galleries = {
    hq: [
      [officePhoto, '36F 办公室全景'],
      [deskPhoto, '工位与桌面手机'],
    ] as const,
  }
  function media(p: PhonePost, i = 0): string {
    if (p.gallery) {
      const photo = galleries[p.gallery][i]
      return photo
        ? `<img src="${photo[0]}" alt="${photo[1]}" width="1000" height="560" loading="lazy">`
        : ''
    }
    if (!p.pic) return ''
    return p.pic.board
      ? boardArt(p.pic.board, esc)
      : art(p.pic.model, p.pic.rank, p.pic.score, p.pic.night)
  }
  function picture(p: PhonePost): string {
    if (p.gallery)
      return `<div class="xp-gallery">${galleries[p.gallery]
        .map(([, alt], i) => btn(`image:${p.id}:${i}`, alt, media(p, i)))
        .join('')}</div>`
    return p.pic ? btn(`image:${p.id}`, '查看图片', media(p), 'xp-picture') : ''
  }
  const more = (p: PhonePost): string => btn(`more:${p.id}`, '帖子选项', icon('more'), 'xp-more')

  function row(p: PhonePost, linked = false, continuation = false): string {
    const context =
      p.pledge && p.pledge === s.pledge ? `<div class="xp-context">${icon('pin')} 置顶</div>` : ''
    const parent = p.reply && !continuation ? cached[p.reply] : undefined
    const replying = parent
      ? `<div class="xp-quiet">回复 ${btn(`detail:${parent.id}`, '查看原帖', `@${accounts[parent.user].handle}`, 'xp-link')}</div>`
      : ''
    return `${context}<div role="button" tabindex="0" data-xp="detail:${esc(p.id)}" class="xp-post${linked ? ' xp-linked' : ''}${continuation ? ' xp-continuation' : ''}">${ava(p.user)}<div class="xp-main">${by(p.user, time(p), more(p))}${replying}${content(p)}${quote(p.quote)}${picture(p)}${poll(p)}${actions(p)}</div></div>`
  }

  function rows(
    list: readonly (PhonePost | undefined)[],
    emptyText = '暂时没有帖子',
    hint = '有新内容时会显示在这里。',
  ): string {
    const lines = list.filter((p): p is PhonePost => Boolean(p) && !exists('hidden', p!.id))
    return lines.length
      ? lines
          .map((p) => {
            // Surface conversations without leaking unfollowed replies into Following.
            const reply =
              current.name === 'home' && current.tab === 0
                ? postsBy(p.id).find((r) => r.user !== 'me')
                : undefined
            return row(p, !!reply) + (reply ? row(reply, false, true) : '')
          })
          .join('')
      : empty(emptyText, hint)
  }

  function detail(p: PhonePost | undefined): string {
    if (!p || exists('hidden', p.id)) return empty('这条帖子已不可见', '返回查看其他内容。')
    const parents = threadLinks(p, cached).filter((r) => !exists('hidden', r.id))
    const out = `<div class="xp-detail"><div class="xp-bar">${ava(p.user)}<div class="xp-main">${btn(`profile:${p.user}`, display(p.user), name(p.user), 'xp-author')}${handle(p.user)}</div>${more(p)}</div>
      ${content(p)}${quote(p.quote)}${picture(p)}${poll(p)}
      <div class="xp-quiet">${esc(p.date.replaceAll('-', ' / '))}　·　<b>${compact(p.metrics[3])}</b> 次查看</div>
      ${totals(p)}${actions(p, true)}</div>`
    const replies = postsBy(p.id)
    const thread = replies
      .map((r) => {
        const next = postsBy(r.id)[0]
        return row(r, !!next, true) + (next ? row(next, false, true) : '')
      })
      .join('')
    return (
      parents.map((r, i) => row(r, true, i > 0)).join('') +
      out +
      (thread || empty('还没有回复', '说点什么，开启对话。'))
    )
  }

  function profile(id: PersonId): string {
    const tabsList = id === 'me' ? ['帖子', '回复', '转帖', '喜欢'] : ['帖子', '回复', '媒体']
    const meLists: (PhonePost | undefined)[][] = [
      orderedMine(),
      db.mine.filter((p) => Boolean(p.reply)),
      db.reposts.map((pid) => cached[pid]),
      db.likes.map((pid) => cached[pid]),
    ]
    const list =
      id === 'me'
        ? (meLists[current.tab] ?? [])
        : all.filter(
            (p) =>
              p.user === id &&
              (current.tab === 2
                ? !!(p.pic || p.gallery)
                : current.tab === 1
                  ? !!p.reply
                  : !p.reply),
          )
    const tools =
      id === 'me'
        ? pill('books', '书签', 'xp-outline')
        : tool(`chat:${id}`, '发送私信', 'mail') + follow(id)
    return `<div class="xp-banner">${art('', 0, '', id === 'fin')}</div>
   <div class="xp-profile"><div class="xp-bar">${ava(id, 'xp-big')}<div class="xp-utility">${tools}</div></div>
   ${name(id)}${handle(id)}<div class="xp-bio">${esc(accounts[id].bio)}</div>
   <div class="xp-quiet">${id === 'me' ? '旧金山 · 本局公司' : '游戏模拟账号 · 内容为虚构创作'}</div>
   <div style="margin-top:8px">${id === 'me' ? btn('following', '查看正在关注', `<b>${db.follows.length}</b> <span class="xp-quiet">正在关注</span>`, 'xp-link') : ''}<b>${compact(id === 'me' ? s.followers : accounts[id].followers)}</b> <span class="xp-quiet">关注者</span></div></div>
   ${tabs(tabsList)}${rows(list, id === 'me' ? '这里等着你的第一条动态' : '暂无内容', '发布或互动之后，会显示在这里。')}`
  }

  const userRow = (id: PersonId, action = 'profile', subtitle = ''): string =>
    `<div class="xp-cell" role="button" tabindex="0" data-xp="${action}:${id}">${ava(id)}<div class="xp-main">${name(id)}${handle(id)}${subtitle}</div>${action === 'profile' && id !== 'me' ? follow(id) : ''}</div>`

  function results(): string {
    const q = gameMentions(current.query.trim()).toLowerCase()
    if (!q) {
      const menu = tabs(['趋势', '英文区', '中文区', '模型官号'])
      if (current.tab) {
        return (
          menu +
          personIds
            .filter((id) => {
              const person = accounts[id]
              if (current.tab === 3) return person.badge === 'gold'
              return (
                id !== 'me' &&
                person.badge !== 'gold' &&
                person.lang === (current.tab === 1 ? 'en' : 'zh')
              )
            })
            .map((id) =>
              userRow(
                id,
                'profile',
                `<span class="xp-quiet xp-ellipsis">${esc(accounts[id].bio)}</span>`,
              ),
            )
            .join('')
        )
      }
      const trends = ['#模型榜', '#重置', '#震惊瘫坐', '#价格战', '#算力'] as const
      const categories = ['科技', '科技', '娱乐', '商业', '科技'] as const
      const counts = [118800, 68300, 36500, 21170, 10800] as const
      return (
        menu +
        `<div class="xp-title">AI 圈趋势</div>${trends
          .map((tag, i) =>
            btn(
              `tag:${tag}`,
              tag,
              `<div class="xp-main"><span class="xp-quiet">${i + 1} · ${categories[i]!} · 趋势</span><b>${tag}</b><span class="xp-quiet">${compact(counts[i]! + s.day * 82)} 帖子</span></div>${icon('chart')}`,
              'xp-cell',
            ),
          )
          .join('')}
    <div class="xp-title">推荐关注</div>${personIds
      .filter((id) => id !== 'me' && !exists('follows', id))
      .slice(0, 4)
      .map((id) => userRow(id))
      .join('')}`
      )
    }
    const aliases: Partial<Record<PersonId, string>> = {
      tip: '提宝 重置哥',
      chubby: '胖哥',
      elon: '马斯克',
      sam: '奥特曼',
      dario: '达里奥',
      dzy: '嘉豪',
      poteto: '土豆姐',
      karpathy: '卡帕西',
    }
    const ids = personIds.filter((id) =>
      [
        display(id),
        `@${accounts[id].handle}`,
        `@${accounts[id].original}`,
        accounts[id].bio,
        aliases[id],
      ]
        .join(' ')
        .toLowerCase()
        .includes(q),
    )
    const list = all.filter(
      (p) =>
        p.body.toLowerCase().includes(q) ||
        p.zh?.toLowerCase().includes(q) ||
        ids.includes(p.user) ||
        (q === '#重置' && p.zh?.includes('重置')),
    )
    return (
      ids.map((id) => userRow(id)).join('') +
      (list.length
        ? rows(list)
        : ids.length
          ? ''
          : empty('没有找到结果', '尝试搜索模型、话题或用户名。'))
    )
  }

  const offerText = (o: PledgeOffer): string =>
    `我们承诺，下一代 ${s.model} 的智能指数至少达到 ${o.target} 分。发布会见！ #模型榜`

  function editor(): string {
    const reply = current.key ? cached[current.key] : undefined
    const locked = !!current.pledge
    const prompt = reply ? '发布你的回复' : '有什么新鲜事？'
    const form = `<div class="xp-compose">${ava('me')}<div class="xp-main">
   <div class="xp-quiet">${reply ? `回复 @${accounts[reply.user].handle}` : '所有人均可查看'}</div>
   <textarea aria-label="${prompt}" maxlength="280" placeholder="${prompt}" ${locked ? 'readonly' : ''}>${esc(current.draft)}</textarea>
   <div class="xp-quiet" style="text-align:right"><span class="xp-length">${current.draft.length}</span> / 280</div>
   </div></div>`
    if (reply) return `<div class="xp-parent">${row(reply, true)}</div>${form}`
    if (current.quote) return `${form}<div class="xp-embed">${quote(current.quote)}</div>`
    return (
      form +
      `<div class="xp-options"><b>发布融资预告</b>
   <div class="xp-quiet">${s.pledge ? `已承诺智能指数至少达到 ${esc(s.pledge)} 分。本轮无法更改。` : '发帖后资金立即到账。承诺会置顶，智能指数未达标将损失信用。'}</div>
   ${
     !s.pledge
       ? data.offers
           .map((o) =>
             btn(
               `offer:${o.target}`,
               `承诺智能指数 ${o.target} 分，融资 ${funds(o.amount)}`,
               `${icon(current.pledge === o.target ? 'check' : 'cash')}<div class="xp-main"><b>承诺智能指数 ${o.target} 分</b><span class="xp-quiet">融资 ${funds(o.amount)}</span></div>`,
               `xp-cell ${current.pledge === o.target ? 'xp-chosen' : ''}`,
             ),
           )
           .join('')
       : ''
   }</div>`
    )
  }

  function chats(id: PersonId): ChatMessage[] {
    const greet: Partial<Record<PersonId, string>> = {
      fin: s.pledge
        ? `董事会记下了，智能指数至少 ${s.pledge} 分。发布会见。`
        : `我们有两档融资方案。公开承诺智能指数达到 ${data.offers.map((o) => o.target).join(' 或 ')} 分，发布预告就能打款。`,
      dev: `训练到 ${Math.floor(s.progress)}% 了。按现在的速度，${data.due} 就能跑完。`,
    }
    return [...(greet[id] ? [{ text: greet[id] }] : []), ...(db.chats[id] || [])]
  }

  function messages(): string {
    const ids = [...new Set([...Object.keys(db.chats).reverse(), 'fin', 'dev'])].filter(isPersonId)
    return ids
      .map(
        (id) =>
          `<div class="xp-cell ${db.read[id] !== s.date ? 'xp-unread' : ''}" role="button" tabindex="0" data-xp="chat:${id}">${ava(id)}<div class="xp-main">${by(id, '')}<span class="xp-quiet xp-ellipsis">${esc(chats(id).slice(-1)[0]?.text ?? '')}</span></div></div>`,
      )
      .join('')
  }

  function dm(id: PersonId): string {
    return (
      userRow(id) +
      `<div class="xp-thread"><div class="xp-quiet" style="text-align:center">${esc(s.date)} · 旧金山</div>
    ${chats(id)
      .map(
        (m) =>
          `<div class="xp-bubble ${m.mine ? 'xp-mine' : ''}">${esc(m.text)}${m.zh ? `<div class="xp-dm-zh" lang="zh-CN">${esc(m.zh)}</div>` : ''}${quote(m.post)}</div>`,
      )
      .join('')}
    ${id === 'fin' && !s.pledge ? pill('compose', '撰写融资预告', 'xp-primary') : ''}
    ${id === 'dev' ? pill('open:lab', '查看训练中心', 'xp-outline') : ''}</div>`
    )
  }

  function draw(motion = ''): void {
    if (destroyed) return
    seed()
    const v = current
    const k = v.key
    let top = ''
    let body = ''
    let bottom = nav()
    switch (v.name) {
      case 'home':
        top =
          `<div class="xp-top">${ava('me', 'xp-mini')}${btn('refresh', '刷新时间线', icon('x'), 'xp-logo')}<div class="xp-utility">${tool('nav:grok', 'Grok', 'grok')}${tool('menu', '时间线选项', 'filter')}${closeBtn}</div></div>` +
          tabs(['为你推荐', '正在关注', '模型官号'])
        body = rows(
          timeline.filter((p) =>
            v.tab === 2
              ? accounts[p.user].badge === 'gold'
              : !v.tab || p.user === 'me' || exists('follows', p.user),
          ),
          '还没关注任何人',
          '从搜索页面找些感兴趣的账号。',
        )
        break
      case 'search':
        top = `<div class="xp-top">${k ? tool('back', '返回', 'back') : ava('me', 'xp-mini')}<label class="xp-search">${icon('search')}<input type="search" placeholder="搜索 X" aria-label="搜索 X" value="${esc(v.query)}"></label>${closeBtn}</div>`
        body = results()
        break
      case 'grok':
        top = bar('Grok', tool('books', '书签', 'book'), false)
        body = `<div class="xp-title">${esc(s.date)} · 你的公司简报</div><div style="padding:12px var(--side) 22px;font-size:16px;line-height:1.6">
    ${esc(s.current)} 在瘫坐指数总榜排第 ${data.rank}。${esc(s.model)} 训练进度 ${Math.floor(s.progress)}%，预计智能指数 ${esc(data.range)}。<br><br>
    ${data.burn > 0 ? `按目前开销估算，现金还能维持约 ${Math.max(0, Math.floor(s.cash / data.burn))} 天。` : '按目前价格，运营收入已能覆盖每日支出。'}
    ${s.pledge ? `你已承诺智能指数至少达到 ${esc(s.pledge)} 分。` : '可以通过置顶预告争取新一轮融资。'}</div>
    ${(
      [
        ['open:rank', '比较竞品排名'],
        ['open:finance', '查看公司财务'],
        ['compose', '起草新帖'],
      ] as const
    )
      .map(([a, label]) => btn(a, label, icon('star') + label, 'xp-cell'))
      .join('')}`
        break
      case 'bell':
        top = bar('通知', '', false) + tabs(['全部', '提及'])
        body = events
          .filter((event) => !v.tab || event[3])
          .map(
            ([id, text, a]) =>
              `<div class="xp-cell" role="button" tabindex="0" data-xp="${a}">${ava(id)}<div class="xp-main">${name(id)}<div class="xp-copy">${esc(text)}</div></div></div>`,
          )
          .join('')
        break
      case 'mail':
        top = bar('私信', tool('recipients', '新私信', 'edit'), false)
        body = messages()
        break
      case 'recipients':
        top = bar('新私信')
        body = personIds
          .filter((id) => id !== 'me')
          .map((id) => userRow(id, 'chat'))
          .join('')
        break
      case 'following':
        top = bar('正在关注')
        body =
          db.follows
            .filter(isPersonId)
            .map((id) => userRow(id))
            .join('') || empty('正在关注 0 人', '可在搜索页关注新账号。')
        break
      case 'books':
        top = bar('书签')
        body = rows(
          db.books.map((id) => cached[id]),
          '收藏帖子，稍后阅读',
          '点帖子下方的书签图标即可保存。',
        )
        break
      case 'profile': {
        const pid: PersonId = isPersonId(k) ? k : 'me'
        top = bar(display(pid), pid === 'me' ? tool('books', '书签', 'book') : '')
        body = profile(pid)
        break
      }
      case 'chat': {
        const pid: PersonId = isPersonId(k) ? k : 'fin'
        top = bar(display(pid))
        body = dm(pid)
        bottom = `<form class="xp-inputbar"><input aria-label="私信内容" placeholder="开始一条私信" maxlength="400" value="${esc(v.draft)}">${tool('send', '发送', 'send')}</form>`
        break
      }
      case 'detail':
        top = bar('帖子')
        body = detail(cached[k])
        bottom = `<div class="xp-inputbar">${ava('me', 'xp-mini')}${btn(`reply:${k}`, '发布你的回复', '发布你的回复', 'xp-quiet')}</div>`
        break
      case 'compose':
        top = `<div class="xp-top">${btn('back', '取消', '取消', 'xp-cancel-post')}<div class="xp-utility">${pill('publish', k ? '回复' : '发帖', 'xp-primary')}${closeBtn}</div></div>`
        body = editor()
        bottom = ''
        break
    }
    app.dataset.view = v.name
    app.innerHTML = `${top}<div class="xp-scroller ${motion}">${body}</div>${bottom}`
    if (!layer) app.focus({ preventScroll: true })
    if (v.name === 'compose') {
      const pubBtn = find<HTMLButtonElement>('[data-xp=publish]')
      if (pubBtn) pubBtn.disabled = !v.draft.trim()
    }
    const sc = scroll()
    if (sc) {
      sc.scrollTop = v.scroll < 0 ? sc.scrollHeight : v.scroll
      if (v.name === 'detail' && motion === 'xp-enter' && cached[k]?.reply) {
        sc.scrollTop = Math.max(0, (find('.xp-detail')?.offsetTop ?? 0) - 90)
      }
    }
    if (v.name === 'home') {
      find('.xp-logo')?.classList.toggle('xp-sync', syncing)
      showFreshLink()
    }
  }

  function dismiss(): void {
    layer = false
    layers.hidden = true
    layers.replaceChildren()
    app.inert = false
    app.focus({ preventScroll: true })
  }

  function sheet(body: string): void {
    layer = true
    layers.hidden = false
    app.inert = true
    layers.innerHTML =
      btn('dismiss', '收起菜单', '', 'xp-shade') +
      '<div class="xp-sheet">' +
      body +
      pill('dismiss', '取消', 'xp-cancel xp-outline') +
      '</div>'
    find('.xp-sheet button')?.focus({ preventScroll: true })
  }

  const pick = (action: string, label: string, i: PathId): string =>
    btn(action, label, icon(i) + esc(label), 'xp-cell')
  const itemFollow = (id: PersonId): string =>
    id === 'me'
      ? ''
      : pick(
          `follow:${id}`,
          `${exists('follows', id) ? '取消关注 ' : '关注 '}@${accounts[id].handle}`,
          'user',
        )

  function preview(body: string): void {
    layer = true
    layers.hidden = false
    app.inert = true
    layers.innerHTML = `<div class="xp-preview" role="dialog" aria-label="图片预览">${tool('dismiss', '关闭图片', 'close')}${body}</div>`
    find('.xp-preview button')?.focus({ preventScroll: true })
  }

  function jump(next: ViewState): void {
    current.scroll = scroll()?.scrollTop || 0
    stack.push(current)
    if (stack.length > 32) stack.shift()
    current = next
    draw('xp-enter')
  }

  function back(): void {
    if (layer) {
      dismiss()
      return
    }
    const prev = stack.pop()
    if (prev) {
      current = prev
      draw('xp-return')
    } else {
      api.close()
    }
  }

  function onNav(id: NavViewId): void {
    if (id === 'bell') {
      db.read.bell = s.date
      api.save()
    }
    if (id === current.name) {
      const sc = scroll()
      if (sc) sc.scrollTop = 0
      return
    }
    stack = []
    current = state(id)
    draw('xp-fade')
  }

  function archive(p: PhonePost | undefined): void {
    if (!p) return
    for (const item of [...threadLinks(p, cached), p]) {
      db.archive[item.id] = item
      if (item.quote && cached[item.quote]) db.archive[item.quote] = cached[item.quote]!
    }
  }

  function deliver(post: PhonePost): void {
    pending.delete(post.id)
    db.responses.unshift(post)
    if (current.name !== 'bell' || destroyed) delete db.read.bell
    api.save()
    if (destroyed) return
    seed()
    // Don't disturb a draft, search cursor, or an open action sheet.
    if (!layer && ['home', 'detail', 'bell', 'profile'].includes(current.name)) {
      current.scroll = scroll()?.scrollTop ?? 0
      draw()
    } else {
      const bell = find('[data-xp="nav:bell"]')
      if (bell && !bell.querySelector('.xp-dot'))
        bell.insertAdjacentHTML('beforeend', '<i class="xp-dot"></i>')
    }
    api.sound?.('news')
    if (!layer && current.name !== 'compose' && current.name !== 'chat') {
      say(`${display(post.user)} 回复了你`, post.id)
    }
  }

  function queueReply(post: PhonePost): void {
    const context = cached[post.reply || post.quote || '']
    const info = api.info()
    const reply = localReply(s, info, post, context)
    const copy = writeCopy(writerRequest(s, info, reply, post, context), controller.signal)
    const timer = setTimeout(async () => {
      const result = await copy
      if (destroyed) return
      if (result) Object.assign(reply, result, { generated: true })
      deliver(reply)
    }, 1800)
    pending.set(reply.id, { post: reply, timer })
  }

  let fresh: 'waiting' | 'show' | 'dot' = 'waiting'
  function showFreshLink(): void {
    if (current.name !== 'home' || current.tab || syncing || find('.xp-fresh')) return
    if (fresh === 'dot') {
      find('.xp-logo')?.classList.add('xp-has-news')
    } else if (fresh === 'show') {
      app.insertAdjacentHTML(
        'beforeend',
        btn('refresh', '查看新帖', `${icon('back')}查看新帖`, 'xp-fresh'),
      )
    } else if (!freshTimer && nextWave(s, data, db.wave).length) {
      freshTimer = setTimeout(() => {
        freshTimer = undefined
        fresh = 'show'
        showFreshLink()
        freshTimer = setTimeout(() => {
          freshTimer = undefined
          fresh = 'dot'
          find('.xp-fresh')?.remove()
          showFreshLink()
        }, 4500)
      }, 23000)
    }
  }

  async function refresh(): Promise<void> {
    if (syncing || current.name !== 'home') return
    const page = current
    const batch = nextWave(s, data, db.wave)
    const extra = !batch.length && aiEnabled ? extraPost(db) : undefined
    const draft = extra ?? writingSlot(batch, db.wave)
    if (!draft) {
      scroll()?.scrollTo({ top: 0, behavior: 'smooth' })
      say('已是最新动态')
      return
    }
    syncing = true
    clearTimeout(freshTimer)
    freshTimer = undefined
    fresh = 'waiting'
    find('.xp-logo')?.classList.remove('xp-has-news')
    find('.xp-fresh')?.remove()
    find('.xp-logo')?.classList.add('xp-sync')
    const [written] = await Promise.all([
      writeCopy(writerRequest(s, data, draft), controller.signal),
      new Promise((resolve) => setTimeout(resolve, 380)),
    ])
    if (destroyed) return
    syncing = false
    find('.xp-logo')?.classList.remove('xp-sync')
    if (written) Object.assign(draft, written, { generated: true })
    if (extra) {
      if (!written || db.feed.some((p) => p.body === extra.body)) {
        if (page === current) say('暂无更多新帖')
        return
      }
      batch.push(extra)
    }
    db.feed.unshift(...batch)
    db.wave++
    api.save()
    if (page !== current || layer) {
      showFreshLink()
      return
    }
    page.scroll = 0
    draw('xp-refreshed')
    api.sound?.('tick')
    const count = batch.filter(
      (p) =>
        !p.reply &&
        (!page.tab ||
          (page.tab === 1 ? exists('follows', p.user) : accounts[p.user].badge === 'gold')),
    ).length
    say(count ? `已更新 ${count} 条帖子` : '这个分栏暂时没有新帖')
  }

  function savePost(): void {
    const body = gameMentions(current.draft.trim())
    if (body.length > 280) {
      say('替换为游戏内账号后超出 280 字，请缩短帖子')
      return
    }
    const target = current.pledge
    const reply = current.key
    if (!body || current.name !== 'compose') return
    const result = reply
      ? { ok: true, message: '回复已发送' }
      : api.act(target ? 'pledge' : 'post', target || body)
    if (!result.ok) {
      say(result.message)
      return
    }
    const p: PhonePost = {
      id: `me${db.next++}`,
      user: 'me',
      body,
      pledge: target,
      wave: db.wave,
      reply,
      date: s.date,
      metrics: [0, 0, 0, Math.max(1, Math.round(s.followers * 0.06))],
    }
    if (current.quote) p.quote = current.quote
    if (reply) archive(cached[reply])
    db.mine.unshift(p)
    queueReply(p)
    api.save()
    api.sound?.('news')
    if (reply) {
      const prev = stack.at(-1)
      if (prev?.name === 'detail' && prev.key === reply) stack.pop()
      current = state('detail', reply)
    } else {
      stack = []
      current = state('home')
    }
    draw('xp-fade')
    say(result.message || '帖子已发送')
  }

  function send(to: PersonId, text: string, post = ''): void {
    db.chats[to] ??= []
    const thread = db.chats[to]
    const message = respond(to, s, data, text, Math.floor(thread.length / 2))
    if (post) archive(cached[post])
    thread.push(
      { text, mine: true, ...(post ? { post } : {}) },
      { text: message.body, ...(message.zh ? { zh: message.zh } : {}) },
    )
    db.read[to] = s.date
    api.save()
    if (current.name !== 'chat' || current.key !== to) jump({ ...state('chat', to), scroll: -1 })
    else {
      current.draft = ''
      current.scroll = -1
      draw()
      find<HTMLInputElement>('.xp-inputbar input')?.focus()
    }
  }

  function click(e: MouseEvent): void {
    toast.hidden = true
    const hit = e.target instanceof Element ? e.target.closest<HTMLElement>('[data-xp]') : null
    if (!hit || !host.contains(hit) || (hit instanceof HTMLButtonElement && hit.disabled)) return
    const [a = '', id = '', option = ''] = (hit.dataset.xp ?? '').split(':')
    const p = cached[id]
    const v = current
    if (a === 'close') {
      api.close()
      return
    }
    if (a === 'dismiss') {
      dismiss()
      return
    }
    if (layer) dismiss()
    api.sound?.('tap')
    if (a === 'back') {
      back()
      return
    }
    if (a === 'nav' && Object.hasOwn(views, id)) {
      onNav(id as NavViewId)
      return
    }
    if (a === 'refresh') {
      void refresh()
      return
    }
    if (a === 'vote' && p?.poll?.[Number(option)] && db.votes[id] === undefined) {
      db.votes[id] = Number(option)
      const panel = hit.closest('.xp-poll')
      if (panel) panel.outerHTML = poll(p)
      api.save()
      api.sound?.('tick')
      return
    }
    if (a === 'tab') {
      const tab = Number(id)
      const motion = tab > v.tab ? 'xp-next' : 'xp-prev'
      if (tab === v.tab) {
        scroll()?.scrollTo({ top: 0, behavior: 'smooth' })
        return
      }
      v.tab = tab
      v.scroll = 0
      draw(motion)
      return
    }
    if (a === 'open') {
      api.open('desktop', id)
      return
    }
    if (a === 'tag') {
      jump({ ...state('search', 'back'), query: id })
      return
    }
    if (a === 'menu') {
      sheet(
        `<div class="xp-mode">${aiEnabled ? 'AI 辅助已开启 · 私信仅留在本局' : '离线模拟 · 所有互动仅留在本局'}</div>` +
          pick('profile:me', '个人资料', 'user') +
          pick('refresh', '刷新时间线', 'refresh') +
          pick('books', '书签', 'book') +
          pick('following', '正在关注', 'check') +
          pick('compose', '发布融资预告', 'cash') +
          pick('open:rank', '瘫坐指数总榜', 'stats') +
          (db.hidden.length ? pick('unhide', '恢复已隐藏的帖子', 'reply') : ''),
      )
      return
    }
    if (a === 'chat' && isPersonId(id)) {
      db.read[id] = s.date
      api.save()
      jump({ ...state('chat', id), scroll: -1 })
      return
    }
    if (a === 'send') {
      const msg = v.draft.trim()
      if (msg && isPersonId(v.key)) send(v.key, msg)
      return
    }
    if (a === 'dmshare') {
      const shared = cached[actionPost]
      if (shared && isPersonId(id)) {
        send(id, '分享了一条帖子', actionPost)
      }
      return
    }
    if (a === 'publish') {
      savePost()
      return
    }
    if (a === 'reposts' && p) {
      sheet(
        pick(`repost:${id}`, exists('reposts', id) ? '取消转帖' : '转帖', 'repeat') +
          pick(`quote:${id}`, '引用帖子', 'edit'),
      )
      return
    }
    if ((a === 'reply' || a === 'quote') && p) {
      archive(p)
      jump(a === 'quote' ? { ...state('compose'), quote: id } : state('compose', id))
      find<HTMLTextAreaElement>('textarea')?.focus()
      return
    }
    if (a === 'offer') {
      const target = Number(id)
      if (!v.pledge) v.original = v.draft
      v.pledge = v.pledge === target ? 0 : target
      const matched = data.offers.find((o) => o.target === target)
      v.draft = v.pledge && matched ? offerText(matched) : (v.original ?? '')
      v.scroll = scroll()?.scrollTop ?? 0
      draw()
      return
    }
    if (
      (a === 'profile' ||
        a === 'detail' ||
        a === 'books' ||
        a === 'compose' ||
        a === 'following' ||
        a === 'recipients') &&
      !(a === 'books' && id)
    ) {
      if (a === 'profile' && id === v.key && v.name === 'profile') {
        const sc = scroll()
        if (sc) sc.scrollTop = 0
        return
      }
      if (a === 'detail') archive(p)
      jump(state(a, id))
      if (a === 'compose') find<HTMLTextAreaElement>('textarea')?.focus()
      return
    }
    if (a === 'more') {
      if (!p) return
      sheet(
        itemFollow(p.user) +
          pick(`profile:${p.user}`, '个人资料', 'user') +
          pick(`books:${id}`, exists('books', id) ? '移除书签' : '加入书签', 'book') +
          (p.user !== 'me' ? pick(`hidden:${id}`, '隐藏这条帖子', 'close') : '') +
          pick(`stats:${id}`, '帖子数据', 'stats'),
      )
      return
    }
    if (a === 'share') {
      actionPost = id
      const shareTargets = [...new Set<PersonId>(['fin', 'dev', ...db.follows.filter(isPersonId)])]
      sheet(
        '<div class="xp-title">通过私信分享</div>' +
          shareTargets
            .map((k) => btn(`dmshare:${k}`, display(k), name(k) + handle(k), 'xp-cell'))
            .join('') +
          pick(`books:${id}`, exists('books', id) ? '取消收藏' : '收藏到书签', 'book'),
      )
      return
    }
    if (a === 'portrait' && isPersonId(id)) {
      preview(`<div class="xp-portrait" data-xp="dismiss">
        <div class="xp-portrait-art">${avatarArt(id)}</div>${name(id)}${handle(id)}
        </div>`)
      return
    }
    if (a === 'image') {
      if (!p?.pic && !p?.gallery) return
      const next = p.gallery
        ? btn(
            `image:${id}:${option === '1' ? 0 : 1}`,
            '切换图片',
            option === '1' ? '上一张  ·  2 / 2' : '下一张  ·  1 / 2',
            'xp-gallery-next',
          )
        : ''
      preview(media(p, Number(option)) + next)
      return
    }
    if (a === 'stats') {
      if (!p) return
      sheet(
        `<div class="xp-title">帖子数据</div><div class="xp-cell">${icon('stats')} ${p.metrics[3].toLocaleString('en-US')} 次查看</div><div class="xp-cell">${p.metrics[0] + postsBy(id).length} 条回复　${repostCount(p)} 次转帖　${p.metrics[2] + Number(exists('likes', id))} 次喜欢</div>`,
      )
      return
    }
    if (
      a === 'likes' ||
      a === 'repost' ||
      a === 'books' ||
      a === 'follow' ||
      a === 'hidden' ||
      a === 'unhide'
    ) {
      v.scroll = scroll()?.scrollTop ?? 0
      if (a === 'unhide') {
        db.hidden = []
      } else if (a === 'follow') {
        if (isPersonId(id)) {
          toggle('follows', id)
          say(exists('follows', id) ? `已关注 @${accounts[id].handle}` : '已取消关注')
        }
      } else {
        archive(p)
        const key = a === 'repost' ? 'reposts' : a
        toggle(key, id)
        if (a === 'books') say(exists(a, id) ? '帖子已加入书签' : '已移除书签')
        if (a === 'repost') say(exists(key, id) ? '已转帖到个人资料' : '已取消转帖')
        if (a === 'hidden') {
          if (v.name === 'detail') back()
          say('帖子已隐藏，可从主页菜单恢复')
        }
      }
      api.save()
      const key = a === 'repost' ? 'reposts' : a
      const changesList =
        (v.name === 'books' && key === 'books') ||
        (v.name === 'profile' &&
          v.key === 'me' &&
          ((v.tab === 2 && key === 'reposts') || (v.tab === 3 && key === 'likes')))
      if (p && !changesList && (key === 'likes' || key === 'books' || key === 'reposts')) {
        for (const el of app.querySelectorAll<HTMLElement>('[data-actions]')) {
          if (el.dataset.actions !== id) continue
          const detail = el.closest('.xp-detail')
          const stats = detail?.querySelector('.xp-totals')
          if (stats) stats.outerHTML = totals(p)
          el.outerHTML = actions(p, !!detail)
        }
      } else draw()
      if (key === 'likes' || key === 'books' || key === 'reposts' || key === 'follow') {
        const active = exists(key === 'follow' ? 'follows' : key, id)
        const updated = find(`[data-xp="${key}:${id}"]`)
        if (active) updated?.classList.add('xp-pop')
        if (e.detail === 0) updated?.focus({ preventScroll: true })
      }
    }
  }

  function keydown(e: KeyboardEvent): void {
    e.stopPropagation()
    if (e.isComposing) return
    if (e.key === 'Escape') {
      e.preventDefault()
      back()
    } else if (
      (e.key === 'Enter' || e.key === ' ') &&
      e.target instanceof HTMLElement &&
      e.target.matches('[role=button]')
    ) {
      e.preventDefault()
      e.target.click()
    } else if (e.key === 'Enter' && current.name === 'compose' && (e.metaKey || e.ctrlKey)) {
      e.preventDefault()
      savePost()
    }
  }

  function input(e: Event): void {
    const target = e.target
    if (!(target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement)) return
    if (current.name === 'search') {
      current.query = target.value
      const sc = scroll()
      if (sc) {
        sc.innerHTML = results()
        sc.scrollTop = 0
      }
    } else {
      current.draft = target.value
      if (current.name === 'compose') {
        const lenEl = find('.xp-length')
        if (lenEl) lenEl.textContent = String(current.draft.length)
        const pubBtn = find<HTMLButtonElement>('[data-xp=publish]')
        if (pubBtn) pubBtn.disabled = !current.draft.trim()
      }
    }
  }

  // Swipe between home tabs or pull down at the top. Leave vertical scrolling to the browser.
  let touchStart: { x: number; y: number; top: boolean } | undefined
  host.addEventListener(
    'touchstart',
    (e) => {
      const finger = e.touches[0]
      touchStart =
        finger &&
        e.touches.length === 1 &&
        current.name === 'home' &&
        !layer &&
        e.target instanceof Element &&
        e.target.closest('.xp-scroller')
          ? { x: finger.clientX, y: finger.clientY, top: (scroll()?.scrollTop ?? 0) <= 0 }
          : undefined
    },
    { passive: true },
  )
  host.addEventListener(
    'touchend',
    (e) => {
      const finger = e.changedTouches[0]
      const start = touchStart
      touchStart = undefined
      if (!start || !finger || layer || current.name !== 'home') return
      const dx = finger.clientX - start.x
      const dy = finger.clientY - start.y
      if (Math.abs(dx) > 68 && Math.abs(dx) > 2 * Math.abs(dy)) {
        find(`[data-xp="tab:${current.tab - Math.sign(dx)}"]`)?.click()
      } else if (start.top && dy > 72 && dy > 2 * Math.abs(dx)) void refresh()
    },
    { passive: true },
  )

  host.addEventListener('click', click)
  host.addEventListener('keydown', keydown)
  host.addEventListener('input', input)
  host.addEventListener('submit', (e) => {
    e.preventDefault()
    if (current.name === 'chat' && current.draft.trim() && isPersonId(current.key)) {
      send(current.key, current.draft.trim())
    }
  })

  draw()
  return () => {
    destroyed = true
    controller.abort()
    clearTimeout(wait)
    clearTimeout(freshTimer)
    for (const { post, timer } of pending.values()) {
      clearTimeout(timer)
      deliver(post)
    }
    host.remove()
  }
}
