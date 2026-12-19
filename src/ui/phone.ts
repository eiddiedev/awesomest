import { funds, type GameInfo, type PledgeOffer } from '../game/simulation/model'
import type { DeviceApi } from './desktop'

// A local, simulated timeline. No accounts, network, or system clipboard involved.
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
  x >= 10000
    ? Math.round(x / 1000) / 10 + '万'
    : x >= 1000
      ? Math.round(x / 100) / 10 + 'k'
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

const avatars = {
  me: ['#f0f5f8', '<path d="M21 20h43v18H40v29H21Zm25 26h34v17H63v16H46Z" fill="#10171e"/>'],
  lab: [
    '#125ef5',
    '<g fill="none" stroke="white" stroke-width="5"><ellipse cx="50" cy="50" rx="38" ry="16" transform="rotate(-40 50 50)"/><ellipse cx="50" cy="50" rx="38" ry="16" transform="rotate(40 50 50)"/></g><circle cx="50" cy="50" r="8" fill="white"/>',
  ],
  tip: [
    '#ffd269',
    '<path d="M0 92 11 15l24 14a60 90 0 0 1 32 0l20-14 12 77Z" fill="#263645"/><path d="M6 75 29 63l31 7 33-7-3 47H5Z" fill="#fff7da"/><g fill="#faf7db"><ellipse cx="30" cy="49" rx="11" ry="13"/><ellipse cx="70" cy="49" rx="11" ry="13"/></g><g fill="#14181e"><circle cx="35" cy="49" r="6"/><circle cx="75" cy="49" r="6"/></g><path d="M38 65q10-13 25-2L52 74Z" fill="#ff9832"/>',
  ],
  fin: ['#074d41', '<path d="M14 69 34 33h23L37 69Zm31 0 20-36h23L68 69Z" fill="#caffa3"/>'],
  leak: [
    '#fde1c2',
    '<path d="M13 86V17l24 22q17-5 28 0l20-22 4 69Z" fill="#f28329"/><path d="M13 55q20 2 37 17 17-15 39-17v37H13Z" fill="white"/><path d="M39 67h23L51 78Z" fill="#20242b"/><circle cx="30" cy="53" r="5" fill="#20242b"/><circle cx="73" cy="53" r="5" fill="#20242b"/>',
  ],
  dev: [
    '#22252e',
    '<path d="M30 20h40v10h10v10h10v40H10V40h10V30h10Z" fill="#9db1ff"/><path d="M30 50h10v15H30Zm30 0h10v15H60Z" fill="#171c26"/><path d="M10 85h80" stroke="#fff" stroke-width="5"/>',
  ],
  gong: [
    '#f25637',
    '<circle cx="50" cy="50" r="32" fill="#fbefde"/><path d="m35 39 12 12-12 12m16 2h15" stroke="#841c1c" stroke-width="7"/>',
  ],
  cafe: [
    '#323133',
    '<path d="M15 44q-3 40 33 39 29 2 32-39Z" fill="#f5e1be"/><path d="M80 49Q101 51 72 67M43 12Q28 22 45 35M60 19q-8 5 0 12" stroke="#f5e1be" stroke-width="6"/>',
  ],
  news: [
    '#e9e5f6',
    '<path d="M18 21h63v16H49v44H29V37H18Z" fill="#2e225a"/><path d="M59 45h21v36H59Z" fill="#8263ed"/>',
  ],
} as const

type PersonId = keyof typeof avatars
type NavViewId = 'home' | 'search' | 'grok' | 'bell' | 'mail'
type ViewName =
  NavViewId | 'recipients' | 'following' | 'books' | 'profile' | 'chat' | 'detail' | 'compose'
type ListKey = 'likes' | 'reposts' | 'books' | 'hidden' | 'follows'

interface PostPic {
  model: string
  rank: number
  score: string
  intelligence?: string | undefined
  night?: boolean | undefined
}

interface PhonePost {
  id: string
  user: PersonId
  body: string
  date: string
  metrics: [number, number, number, number]
  age?: string | undefined
  pic?: PostPic | null | undefined
  comment?: string | undefined
  pledge?: number | undefined
  reply?: string | undefined
}

interface ChatMessage {
  text: string
  mine?: boolean | undefined
}

interface PhoneSocialDb {
  likes: string[]
  reposts: string[]
  books: string[]
  hidden: string[]
  follows: PersonId[]
  mine: PhonePost[]
  archive: Record<string, PhonePost>
  chats: Record<string, ChatMessage[]>
  read: Record<string, string>
  next: number
}

interface ViewState {
  name: ViewName
  key: string
  tab: number
  query: string
  scroll: number
  draft: string
  pledge: number
  original?: string | undefined
}

const btn = (action: string, label: string, html: string, cls = ''): string =>
  `<button type="button" data-xp="${esc(action)}" aria-label="${esc(label)}" class="${cls}">${html}</button>`
const tool = (action: string, label: string, glyph: PathId, cls = ''): string =>
  btn(action, label, icon(glyph), 'xp-tool ' + cls)
const pill = (action: string, label: string, cls = ''): string =>
  btn(action, label, esc(label), 'xp-pill ' + cls)
const empty = (title: string, text: string): string =>
  `<div class="xp-empty"><b>${esc(title)}</b><div class="xp-quiet">${esc(text)}</div></div>`

let serial = 0

function art(model: string, rank: number, index: string, night = false): string {
  const id = 'xpArt' + ++serial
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
  if (!s.social) s.social = {}
  const raw = s.social as Record<string, unknown>
  if (!Array.isArray(raw.likes)) raw.likes = []
  if (!Array.isArray(raw.reposts)) raw.reposts = []
  if (!Array.isArray(raw.books)) raw.books = []
  if (!Array.isArray(raw.hidden)) raw.hidden = []
  if (!Array.isArray(raw.follows)) raw.follows = ['lab', 'tip', 'fin']
  if (!Array.isArray(raw.mine)) raw.mine = []
  if (!raw.archive || typeof raw.archive !== 'object') raw.archive = {}
  if (!raw.chats || typeof raw.chats !== 'object') raw.chats = {}
  if (!raw.read || typeof raw.read !== 'object') raw.read = {}
  if (typeof raw.next !== 'number') raw.next = 1
  const db = raw as unknown as PhoneSocialDb

  const people: Record<PersonId, readonly [string, string, string, number, number]> = {
    me: [s.company, 'founder_sf', '我们在旧金山训练下一代通用模型。', s.followers, 1],
    lab: [
      'AI Index',
      'ai_index',
      '总榜按瘫坐指数排名，智能指数仅作技术参考。数据来自本局模拟。',
      241900,
      1,
    ],
    tip: ['重置哥', 'tibo_reset', '今天给大家重置了吗？', 68100, 1],
    fin: ['Mission Capital', 'mission_vc', '早期投资。San Francisco, CA', 38050, 1],
    leak: ['湾区小道消息', 'SF_leaks', '公司的保密协议保护不了咖啡馆里的对话。', 98220, 1],
    dev: ['Token 水管工', 'pipe_dev', 'Python / CUDA / 偶尔修一下集群。', 6304, 0],
    gong: ['GPU 倒爷', 'rentgpu', '有卡找我，电费自理。', 7031, 0],
    cafe: ['咖啡续杯中', 'latte_sf', '独立开发者。正在跟凌晨三点的 429 和解。', 1172, 0],
    news: ['模型前线', 'model_wire', '在旧金山跟踪全球 AI 圈的发布动态。', 122600, 1],
  }
  const personIds = Object.keys(people) as PersonId[]
  const isPersonId = (id: string): id is PersonId => Object.hasOwn(people, id)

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
  let events: (readonly [PersonId, string, string])[] = []
  let timeline: PhonePost[] = []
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
 <div class="xp-screen"><div class="xp-status"><span class="xp-time">9:41</span><div class="xp-island"></div>${signals}</div>
 <div class="xp-app"></div>${btn('close', '放下手机', '', 'xp-homebar')}
 <div class="xp-layer" hidden></div><div class="xp-toast" role="status" hidden></div></div></div>`
  root.append(host)

  const find = <T extends HTMLElement = HTMLElement>(q: string): T | null =>
    host.querySelector<T>(q)
  const app = find('.xp-app')!
  const layers = find('.xp-layer')!
  const toast = find('.xp-toast')!
  const scroll = (): HTMLElement | null => find('.xp-scroller')
  const say = (msg: string): void => {
    clearTimeout(wait)
    toast.textContent = msg
    toast.hidden = false
    wait = setTimeout(() => {
      toast.hidden = true
    }, 2400)
  }
  const display = (id: PersonId): string => (id === 'me' ? s.company : people[id][0])
  const name = (id: PersonId): string =>
    `<span class="xp-name"><span>${esc(display(id))}</span>${people[id][4] ? verified : ''}</span>`
  const handle = (id: PersonId): string =>
    `<span class="xp-user xp-ellipsis">@${people[id][1]}</span>`
  const ava = (id: PersonId, cls = ''): string => {
    const [bg, artwork] = avatars[id]
    return btn(
      'profile:' + id,
      display(id),
      `<svg viewBox="0 0 100 100" aria-hidden="true"><rect width="100" height="100" fill="${bg}"/>${artwork}</svg>`,
      'xp-avatar ' + cls,
    )
  }
  const by = (id: PersonId, timeStr: string, moreHtml = ''): string =>
    `<div class="xp-by">${btn('profile:' + id, display(id), name(id), 'xp-author')}${handle(id)}${timeStr ? `<span class="xp-when">· ${esc(timeStr)}</span>` : ''}${moreHtml}</div>`
  const closeBtn = tool('close', '关闭手机', 'close', 'xp-mobileclose')
  const bar = (label: string, end = '', backBtn = true): string =>
    `<div class="xp-top"><div class="xp-bar">${backBtn ? tool('back', '返回', 'back') : ava('me', 'xp-mini')}<span class="xp-ellipsis">${esc(label)}</span></div><div class="xp-utility">${end}${closeBtn}</div></div>`
  const tabs = (labels: readonly string[]): string =>
    `<div class="xp-tabs">${labels.map((l, i) => btn('tab:' + i, l, '<span>' + l + '</span>', current.tab === i ? 'xp-selected' : '')).join('')}</div>`
  const time = (p: PhonePost): string =>
    p.date === s.date ? p.age || '刚刚' : p.date.slice(5).replace('-', '月') + '日'
  const postsBy = (id: string): PhonePost[] => db.mine.filter((p) => p.reply === id)
  const postText = (text: string): string =>
    esc(text).replace(/#[a-zA-Z0-9_\u4e00-\u9fff]+/g, (tag) =>
      btn('tag:' + tag, tag, tag, 'xp-link'),
    )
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
      'follow:' + id,
      exists('follows', id) ? '正在关注' : '关注',
      exists('follows', id) ? 'xp-outline' : '',
    )

  function hash(text: string): number {
    let h = 17
    for (const c of text) h = (31 * h + c.charCodeAt(0)) >>> 0
    return h
  }

  function seed(): void {
    data = api.info()
    const best = data.board[0]!
    const player = data.board.find((i) => i.player) || best
    const fixed = (
      id: string,
      user: PersonId,
      age: string,
      body: string,
      metrics: [number, number, number, number],
      pic: PostPic | null,
      comment = '',
    ): PhonePost => ({ id, user, age, body, metrics, pic, date: s.date, comment })
    const fresh = s.news.find(
      (o) => o.date === s.date && !/董事|财务|融资|推文|训练计划|承诺/.test(o.title),
    )
    const upset = data.board.findIndex((item, i) => {
      const next = data.board[i + 1]
      return Boolean(next && item.index > next.index && item.intelligence < next.intelligence)
    })
    const ahead = upset >= 0 ? data.board[upset] : undefined
    const behind = upset >= 0 ? data.board[upset + 1] : undefined
    const aside =
      !ahead || !behind
        ? `听说 ${s.company} 还有新东西没发？👀`
        : `${ahead.name} 的智能指数比 ${behind.name} 低，瘫坐指数却高了 ${(ahead.index - behind.index).toFixed(1)} 点。`
    const topLine = `${best.name} 以瘫坐指数 ${best.index.toFixed(1)} ${best.tied ? '并列第一' : '领跑'}${player === best ? '。' : `，${s.current} 在总榜${player.tied ? '并列' : ''}第 ${player.rank}。`}`
    const headline = fixed(
      'pulse' + s.day,
      'lab',
      '3分钟',
      fresh ? `${fresh.news}\n\n${topLine} #模型榜` : `${topLine}\n\n${aside} #模型榜`,
      [36, 127, 845, 56880],
      { model: best.name, rank: best.rank, score: best.index.toFixed(1) },
      '卷完跑分，能不能顺手把首字延迟也卷一下？',
    )
    const circle: PhonePost[] = [
      fixed(
        'reset',
        'tip',
        '16分钟',
        '刚给大家重置了额度。\n\n上次重置后没用完的朋友，麻烦解释一下为什么不够努力。 #重置',
        [381, 832, 7602, 315600],
        null,
        '我刚睡醒，怎么又重置了？',
      ),
      fixed(
        'gpu',
        'gong',
        '31分钟',
        `刚接了个${s.gpu} 张卡的询价。客户说预算不够，能不能买一张，然后多开。 #算力`,
        [88, 149, 1261, 98230],
        null,
        '不装驱动，大家就都有卡用了。',
      ),
      fixed(
        'turn',
        'dev',
        '52分钟',
        '老板问我们离 AGI 还有多远。\n我说还差一个能把机房空调修好的人。',
        [21, 67, 719, 43592],
        null,
        '我司已经实现了。AI 自动给我发加班通知。',
      ),
      fixed(
        'seat',
        'leak',
        '1小时',
        `在 SoMa 看到 ${s.company} 一口气订了 20 把人体工学椅。\n\n到底是谁准备瘫坐？ #震惊瘫坐`,
        [61, 180, 2325, 172340],
        null,
        '我作证，椅背能直接放平。',
      ),
      fixed(
        'cheap',
        'cafe',
        '2小时',
        `今天的 API 账单。${s.current} 每百万 token ${s.price} 美元。\n\n我只想改个按钮颜色，它重写了整个项目。 #价格战`,
        [89, 376, 3201, 203489],
        null,
        '它还顺手给我改了公司名称。',
      ),
      fixed(
        'cash',
        'fin',
        '3小时',
        '我们看了 42 个 AI 项目。每一个都号称比上一个便宜 90%。\n\n现在轮到电力公司说话了。 #算力',
        [17, 83, 597, 49432],
        null,
        '变压器才是真正的护城河。',
      ),
      fixed(
        'blind',
        'dev',
        '4小时',
        '北美豆包今天表现很好，花了五分钟精心思考，然后问我有没有试过刷新页面。',
        [62, 110, 1826, 70679],
        null,
        '刷新后它让我清缓存。',
      ),
      fixed(
        'reply',
        'leak',
        '6小时',
        '昨晚有个 CEO 连发十条长帖，建议同行暂停训练。今天早上，他的公司开放了新品候补名单。',
        [101, 515, 4902, 288050],
        null,
        '暂停一下，我先发。',
      ),
    ]
    const start = (s.day - 1) % circle.length
    const newsPosts: PhonePost[] = s.news
      .filter((n) => n !== fresh && !/董事|财务|融资|承诺|公司注册/.test(n.title))
      .slice(0, 8)
      .map((n, i) => ({
        id: 'event' + n.date.replaceAll('-', '') + hash(n.title + n.news),
        user: 'news',
        date: n.date,
        age: 12 + i * 14 + '分钟',
        body: n.title + '\n' + n.news,
        metrics: [31, 66, 307, 32056],
      }))
    const feed = circle.slice(start).concat(circle.slice(0, start))
    if (s.day > 1) {
      feed.splice(
        2,
        0,
        fixed(
          'update' + s.day,
          'news',
          '40分钟',
          `${s.company} 的 ${player.name} 今天瘫坐指数 ${player.index.toFixed(1)}，智能指数 ${player.intelligence.toFixed(1)}。\n\nAPI 每百万 token ${player.price} 美元，舆论好评率 ${player.sentiment}%。你愿意换模型吗？ #模型榜`,
          [14, 27, 140, 10592],
          { model: player.name, rank: player.rank, score: player.index.toFixed(1), night: true },
        ),
      )
    }
    feed.splice(3, 0, ...newsPosts)
    const pinned = orderedMine().filter((p) => p.date === s.date)
    timeline = [...pinned, headline, ...feed, ...orderedMine().filter((p) => p.date !== s.date)]
    cached = Object.create(null) as Record<string, PhonePost>
    for (const p of [...Object.values(db.archive), ...db.mine, ...timeline]) cached[p.id] = p
    events = [
      [
        'lab',
        `${s.current} 瘫坐指数 ${player.index.toFixed(1)}，总榜${player.tied ? '并列' : ''}第 ${player.rank}。`,
        'detail:' + headline.id,
      ],
      ['leak', `在帖子中提到了 ${s.company}。`, 'detail:seat'],
      [
        'fin',
        s.pledge ? `正关注你承诺的智能指数目标 ${s.pledge}。` : '邀请你讨论新一轮融资。',
        'chat:fin',
      ],
    ]
  }

  function nav(): string {
    const section = [...stack, current].reverse().find((v) => v.name in views)?.name || 'home'
    return `<div class="xp-nav">${(Object.entries(views) as [NavViewId, string][])
      .map(([k, title]) => {
        const active = k === section
        const dot =
          (k === 'bell' && db.read.bell !== s.date) ||
          (k === 'mail' && (['fin', 'dev'] as const).some((id) => db.read[id] !== s.date))
        const onKey = (k + 'On') as PathId
        const iconKey: PathId = active && onKey in paths ? onKey : k
        return btn(
          'nav:' + k,
          title,
          icon(iconKey) + (dot ? '<i class="xp-dot"></i>' : ''),
          active ? 'xp-active' : '',
        )
      })
      .join('')}</div>`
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
          : (p.metrics[metric] ?? 0) + (chosen ? 1 : 0) + (metric === 0 ? postsBy(id).length : 0)
      const shown = typeof count === 'number' && count && !isDetail ? compact(count) : ''
      return btn(
        key + ':' + id,
        (chosen ? '取消' : '') + label + (count ? ' ' + count : ''),
        icon(k, chosen && k !== 'repeat') + shown,
        chosen ? className : '',
      )
    }
    return `<div class="xp-interactions">${action('reply', 'reply', '回复', 0)}${action('reposts', 'repeat', '转帖', 1, 'xp-shared')}${action('likes', 'heart', '喜欢', 2, 'xp-hot')}${action('stats', 'stats', '查看浏览量', 3)}<div class="xp-pair">${action('books', 'book', '收藏', -1, 'xp-saved')}${action('share', 'share', '分享', -1)}</div></div>`
  }

  const picture = (p: PhonePost): string =>
    p.pic
      ? btn(
          'image:' + p.id,
          '查看图片',
          art(p.pic.model, p.pic.rank, p.pic.score, p.pic.night),
          'xp-picture',
        )
      : ''
  const more = (p: PhonePost): string => btn('more:' + p.id, '帖子选项', icon('more'), 'xp-more')

  function row(p: PhonePost): string {
    const context = p.pledge ? `<div class="xp-context">${icon('pin')} 置顶</div>` : ''
    const parentPost = p.reply ? cached[p.reply] : undefined
    const replying = parentPost
      ? `<div class="xp-quiet">回复 ${btn('detail:' + p.reply, '查看原帖', '@' + people[parentPost.user][1], 'xp-link')}</div>`
      : ''
    return `${context}<div role="button" tabindex="0" data-xp="detail:${esc(p.id)}" class="xp-post">${ava(p.user)}<div class="xp-main">${by(p.user, time(p), more(p))}${replying}<div class="xp-copy">${postText(p.body)}</div>${picture(p)}${actions(p)}</div></div>`
  }

  function rows(
    list: readonly (PhonePost | undefined)[],
    emptyText = '暂时没有帖子',
    hint = '有新内容时会显示在这里。',
  ): string {
    const lines = list.filter((p): p is PhonePost => Boolean(p) && !exists('hidden', p!.id))
    return lines.length ? lines.map(row).join('') : empty(emptyText, hint)
  }

  function detail(p: PhonePost | undefined): string {
    if (!p) return empty('这条帖子已不可见', '返回查看其他内容。')
    const out = `<div class="xp-detail"><div class="xp-bar">${ava(p.user)}<div class="xp-main">${name(p.user)}${handle(p.user)}</div>${more(p)}</div>
  <div class="xp-copy">${postText(p.body)}</div>${picture(p)}
  <div class="xp-quiet">${esc(p.date.replaceAll('-', ' / '))}　·　<b>${compact(p.metrics[3])}</b> 次查看</div>
  <div>${compact(p.metrics[1] + Number(exists('reposts', p.id)))} <span class="xp-quiet">转帖</span>　${compact(p.metrics[2] + Number(exists('likes', p.id)))} <span class="xp-quiet">喜欢</span></div>${actions(p, true)}</div>`
    const replies = postsBy(p.id)
    if (p.comment) {
      const c: PhonePost = {
        id: p.id + 'c',
        user: p.user === 'cafe' ? 'dev' : 'cafe',
        body: p.comment,
        date: p.date,
        age: '2分钟',
        metrics: [0, 2, 24, 1600],
        reply: p.id,
      }
      cached[c.id] = c
      replies.push(c)
    }
    return out + (replies.length ? rows(replies) : empty('还没有回复', '说点什么，开启对话。'))
  }

  function profile(id: PersonId): string {
    const tabsList = id === 'me' ? ['帖子', '回复', '转帖', '喜欢'] : ['帖子', '媒体']
    const meLists: (PhonePost | undefined)[][] = [
      orderedMine(),
      db.mine.filter((p) => Boolean(p.reply)),
      db.reposts.map((pid) => cached[pid]),
      db.likes.map((pid) => cached[pid]),
    ]
    const list =
      id === 'me'
        ? (meLists[current.tab] ?? [])
        : timeline.filter((p) => p.user === id && (!current.tab || Boolean(p.pic)))
    const tools =
      id === 'me'
        ? pill('books', '书签', 'xp-outline')
        : tool('chat:' + id, '发送私信', 'mail') + follow(id)
    return `<div class="xp-banner">${art('', 0, '', id === 'fin')}</div>
   <div class="xp-profile"><div class="xp-bar">${ava(id, 'xp-big')}<div class="xp-utility">${tools}</div></div>
   ${name(id)}${handle(id)}<div class="xp-bio">${esc(people[id][2])}</div>
   <div class="xp-quiet">San Francisco, CA</div>
   <div style="margin-top:8px">${id === 'me' ? btn('following', '查看正在关注', '<b>' + db.follows.length + '</b> <span class="xp-quiet">正在关注</span>', 'xp-link') : ''}<b>${compact(id === 'me' ? s.followers : people[id][3])}</b> <span class="xp-quiet">关注者</span></div></div>
   ${tabs(tabsList)}${rows(list, id === 'me' ? '这里等着你的第一条动态' : '暂无内容', '发布或互动之后，会显示在这里。')}`
  }

  const userRow = (id: PersonId, action = 'profile', subtitle = ''): string =>
    `<div class="xp-cell" role="button" tabindex="0" data-xp="${action}:${id}">${ava(id)}<div class="xp-main">${name(id)}${handle(id)}${subtitle}</div>${action === 'profile' && id !== 'me' ? follow(id) : ''}</div>`

  function results(): string {
    const q = current.query.trim().toLowerCase()
    if (!q) {
      const trends = ['#模型榜', '#重置', '#震惊瘫坐', '#价格战', '#算力'] as const
      const categories = ['科技', '科技', '娱乐', '商业', '科技'] as const
      const counts = [118800, 68300, 36500, 21170, 10800] as const
      return `<div class="xp-title">美国趋势</div>${trends
        .map((tag, i) =>
          btn(
            'tag:' + tag,
            tag,
            `<div class="xp-main"><span class="xp-quiet">${i + 1} · ${categories[i]!} · 趋势</span><b>${tag}</b><span class="xp-quiet">${compact(counts[i]! + s.day * 82)} 帖子</span></div>${icon('chart')}`,
            'xp-cell',
          ),
        )
        .join('')}
    <div class="xp-title">推荐关注</div>${personIds
      .filter((id) => id !== 'me' && !exists('follows', id))
      .slice(0, 3)
      .map((id) => userRow(id))
      .join('')}`
    }
    const ids = personIds.filter((id) =>
      [display(id), '@' + people[id][1]].join(' ').toLowerCase().includes(q),
    )
    const list = timeline.filter((p) => p.body.toLowerCase().includes(q) || ids.includes(p.user))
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
   <div class="xp-quiet">${reply ? '回复 @' + people[reply.user][1] : '所有人均可查看'}</div>
   <textarea aria-label="${prompt}" maxlength="280" placeholder="${prompt}" ${locked ? 'readonly' : ''}>${esc(current.draft)}</textarea>
   <div class="xp-quiet" style="text-align:right"><span class="xp-length">${current.draft.length}</span> / 280</div>
   </div></div>`
    if (reply) return form
    return (
      form +
      `<div class="xp-options"><b>发布融资预告</b>
   <div class="xp-quiet">${s.pledge ? '已承诺智能指数至少达到 ' + esc(s.pledge) + ' 分。本轮无法更改。' : '发帖后资金立即到账。承诺会置顶，智能指数未达标将损失信用。'}</div>
   ${
     !s.pledge
       ? data.offers
           .map((o) =>
             btn(
               'offer:' + o.target,
               `承诺智能指数 ${o.target} 分，融资 ${funds(o.amount)}`,
               `${icon(current.pledge === o.target ? 'check' : 'cash')}<div class="xp-main"><b>承诺智能指数 ${o.target} 分</b><span class="xp-quiet">融资 ${funds(o.amount)}</span></div>`,
               'xp-cell ' + (current.pledge === o.target ? 'xp-chosen' : ''),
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
    return [{ text: greet[id] || '嗨，最近在忙什么？' }, ...(db.chats[id] || [])]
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
      .map((m) => `<div class="xp-bubble ${m.mine ? 'xp-mine' : ''}">${esc(m.text)}</div>`)
      .join('')}
    ${id === 'fin' && !s.pledge ? pill('compose', '撰写融资预告', 'xp-primary') : ''}
    ${id === 'dev' ? pill('open:lab', '查看训练中心', 'xp-outline') : ''}</div>`
    )
  }

  function draw(): void {
    if (destroyed) return
    seed()
    const v = current
    const k = v.key
    let top = ''
    let body = ''
    let bottom = nav()
    let fab = true
    switch (v.name) {
      case 'home':
        top =
          `<div class="xp-top">${ava('me', 'xp-mini')}${btn('refresh', '回到顶部', icon('x'), 'xp-logo')}<div class="xp-utility">${tool('menu', '时间线选项', 'filter')}${closeBtn}</div></div>` +
          tabs(['为你推荐', '正在关注'])
        body = rows(
          timeline.filter((p) => !v.tab || p.user === 'me' || exists('follows', p.user)),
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
    ${data.burn > 0 ? '按目前开销估算，现金还能维持约 ' + Math.max(0, Math.floor(s.cash / data.burn)) + ' 天。' : '按目前价格，运营收入已能覆盖每日支出。'}
    ${s.pledge ? '你已承诺智能指数至少达到 ' + esc(s.pledge) + ' 分。' : '可以通过置顶预告争取新一轮融资。'}</div>
    ${(
      [
        ['open:rank', '比较竞品排名'],
        ['open:finance', '查看公司财务'],
        ['compose', '起草新帖'],
      ] as const
    )
      .map(([a, label]) => btn(a, label, icon('star') + label, 'xp-cell'))
      .join('')}`
        fab = false
        break
      case 'bell':
        top = bar('通知', '', false) + tabs(['全部', '提及'])
        body = events
          .filter((_, i) => !v.tab || i === 1)
          .map(
            ([id, text, a]) =>
              `<div class="xp-cell" role="button" tabindex="0" data-xp="${a}">${ava(id)}<div class="xp-main">${name(id)}<div class="xp-copy">${esc(text)}</div></div></div>`,
          )
          .join('')
        break
      case 'mail':
        top = bar('私信', tool('recipients', '新私信', 'plus'), false)
        body = messages()
        fab = false
        break
      case 'recipients':
        top = bar('新私信')
        body = personIds
          .filter((id) => id !== 'me')
          .map((id) => userRow(id, 'chat'))
          .join('')
        fab = false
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
        fab = false
        break
      }
      case 'detail':
        top = bar('帖子')
        body = detail(cached[k])
        bottom = `<div class="xp-inputbar">${ava('me', 'xp-mini')}${btn('reply:' + k, '发布你的回复', '发布你的回复', 'xp-quiet')}</div>`
        fab = false
        break
      case 'compose':
        top = `<div class="xp-top">${btn('back', '取消', '取消', 'xp-cancel-post')}<div class="xp-utility">${pill('publish', k ? '回复' : '发帖', 'xp-primary')}${closeBtn}</div></div>`
        body = editor()
        bottom = ''
        fab = false
        break
    }
    app.innerHTML =
      top +
      `<div class="xp-scroller">${body}</div>` +
      bottom +
      (fab ? btn('compose', '发布新帖或融资预告', icon('plus'), 'xp-fab') : '')
    if (v.name === 'compose') {
      const pubBtn = find<HTMLButtonElement>('[data-xp=publish]')
      if (pubBtn) pubBtn.disabled = !v.draft.trim()
    }
    const sc = scroll()
    if (sc) sc.scrollTop = v.scroll < 0 ? sc.scrollHeight : v.scroll
  }

  function dismiss(): void {
    layer = false
    layers.hidden = true
    layers.replaceChildren()
    app.inert = false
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
  }

  const pick = (action: string, label: string, i: PathId): string =>
    btn(action, label, icon(i) + esc(label), 'xp-cell')
  const itemFollow = (id: PersonId): string =>
    id === 'me'
      ? ''
      : pick(
          'follow:' + id,
          (exists('follows', id) ? '取消关注 ' : '关注 ') + '@' + people[id][1],
          'user',
        )

  function jump(next: ViewState): void {
    current.scroll = scroll()?.scrollTop || 0
    stack.push(current)
    if (stack.length > 32) stack.shift()
    current = next
    draw()
  }

  function back(): void {
    if (layer) {
      dismiss()
      return
    }
    const prev = stack.pop()
    if (prev) {
      current = prev
      draw()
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
    draw()
  }

  function archive(p: PhonePost | undefined): void {
    if (p) db.archive[p.id] = p
  }

  function savePost(): void {
    const body = current.draft.trim()
    const target = current.pledge
    const reply = current.key
    if (!body) return
    const result = reply
      ? { ok: true, message: '回复已发送' }
      : api.act(target ? 'pledge' : 'post', target || body)
    if (!result.ok) {
      say(result.message)
      return
    }
    const p: PhonePost = {
      id: 'me' + db.next++,
      user: 'me',
      body,
      pledge: target,
      reply,
      date: s.date,
      metrics: [0, 0, 0, Math.max(1, Math.round(s.followers * 0.06))],
    }
    if (reply) archive(cached[reply])
    db.mine.unshift(p)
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
    draw()
    say(result.message || '帖子已发送')
  }

  function send(to: PersonId, text: string, post = ''): void {
    const responses: Partial<Record<PersonId, string>> = {
      fin: s.pledge ? '收到。等你的发布会。' : '把智能指数目标公开，我们就可以继续谈融资。',
      dev: '收到。我会盯着训练进度和线上负载。',
      tip: '刚给大家重置了，刷新看看？',
      cafe: '说得好，我再点一杯。',
      lab: '收到。发布后我们会跟踪评测。',
    }
    if (!db.chats[to]) db.chats[to] = []
    const thread = db.chats[to]
    thread.push(
      { text, mine: true },
      { text: post ? '看到了，这条我先收藏。' : responses[to] || '谢谢消息，我们保持联系。' },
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
    const [a = '', id = ''] = (hit.dataset.xp ?? '').split(':')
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
    if (a === 'nav' && a in { nav: 1 } && id in views) {
      onNav(id as NavViewId)
      return
    }
    if (a === 'refresh') {
      const sc = scroll()
      if (sc) sc.scrollTop = 0
      return
    }
    if (a === 'tab') {
      v.tab = Number(id)
      v.scroll = 0
      draw()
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
        pick('profile:me', '个人资料', 'user') +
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
        send(id, '分享 @' + people[shared.user][1] + ' 的帖子\n' + shared.body, actionPost)
      }
      return
    }
    if (a === 'publish') {
      savePost()
      return
    }
    if (a === 'reply') {
      archive(p)
      jump(state('compose', id))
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
      return
    }
    if (a === 'more') {
      if (!p) return
      sheet(
        itemFollow(p.user) +
          pick('profile:' + p.user, '个人资料', 'user') +
          pick('books:' + id, exists('books', id) ? '移除书签' : '加入书签', 'book') +
          (p.user !== 'me' ? pick('hidden:' + id, '隐藏这条帖子', 'close') : '') +
          pick('stats:' + id, '帖子数据', 'stats'),
      )
      return
    }
    if (a === 'share') {
      actionPost = id
      const shareTargets = [...new Set<PersonId>(['fin', 'dev', ...db.follows.filter(isPersonId)])]
      sheet(
        '<div class="xp-title">通过私信分享</div>' +
          shareTargets
            .map((k) => btn('dmshare:' + k, display(k), name(k) + handle(k), 'xp-cell'))
            .join('') +
          pick('books:' + id, exists('books', id) ? '取消收藏' : '收藏到书签', 'book'),
      )
      return
    }
    if (a === 'image') {
      if (!p?.pic) return
      layer = true
      layers.hidden = false
      app.inert = true
      layers.innerHTML = `<div class="xp-preview">${tool('dismiss', '关闭图片', 'close')}${art(p.pic.model, p.pic.rank, p.pic.score, p.pic.night)}</div>`
      return
    }
    if (a === 'stats') {
      if (!p) return
      sheet(
        `<div class="xp-title">帖子数据</div><div class="xp-cell">${icon('stats')} ${p.metrics[3].toLocaleString('en-US')} 次查看</div><div class="xp-cell">${p.metrics[0] + postsBy(id).length} 条回复　${p.metrics[1] + Number(exists('reposts', id))} 次转帖　${p.metrics[2] + Number(exists('likes', id))} 次喜欢</div>`,
      )
      return
    }
    if (
      a === 'likes' ||
      a === 'reposts' ||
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
          say(exists('follows', id) ? '已关注 @' + people[id][1] : '已取消关注')
        }
      } else {
        archive(p)
        toggle(a, id)
        if (a === 'books') say(exists(a, id) ? '帖子已加入书签' : '已移除书签')
        if (a === 'reposts') say(exists(a, id) ? '已转帖到个人资料' : '已取消转帖')
        if (a === 'hidden') {
          if (v.name === 'detail') back()
          say('帖子已隐藏，可从主页菜单恢复')
        }
      }
      api.save()
      draw()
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
    clearTimeout(wait)
    host.remove()
  }
}
