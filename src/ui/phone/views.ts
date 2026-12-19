import { funds } from '../../game/simulation/model'
import { dollars, monthLabel, runway } from '../../game/simulation/startup'
import { buildChats } from './data'
import {
  art,
  avatars,
  compact,
  esc,
  icon,
  type PathId,
  type PersonId,
  paths,
  verified,
} from './icons'
import {
  type ListKey,
  type NavViewId,
  navViews,
  type PersonTuple,
  type PhoneEvent,
  type PhonePost,
  type PhoneSession,
  type PhoneSocialDb,
  type ViewState,
} from './types'

export const btn = (action: string, label: string, html: string, cls = ''): string =>
  `<button type="button" data-xp="${esc(action)}" aria-label="${esc(label)}" class="${cls}">${html}</button>`

export const tool = (action: string, label: string, glyph: PathId, cls = ''): string =>
  btn(action, label, icon(glyph), 'xp-tool ' + cls)

export const pill = (action: string, label: string, cls = ''): string =>
  btn(action, label, esc(label), 'xp-pill ' + cls)

export const empty = (title: string, text: string): string =>
  `<div class="xp-empty"><b>${esc(title)}</b><div class="xp-quiet">${esc(text)}</div></div>`

export const pick = (action: string, label: string, i: PathId): string =>
  btn(action, label, icon(i) + esc(label), 'xp-cell')

export type PhoneRenderContext = PhoneSession & {
  db: PhoneSocialDb
  people: Record<PersonId, PersonTuple>
  personIds: PersonId[]
  isPersonId: (id: string) => id is PersonId
  current: ViewState
  stack: ViewState[]
  timeline: PhonePost[]
  cached: Record<string, PhonePost>
  events: PhoneEvent[]
  exists: (k: ListKey, id: string) => boolean
  postsBy: (id: string) => PhonePost[]
  orderedMine: () => PhonePost[]
  display: (id: PersonId) => string
}

const closeBtn = tool('close', '关闭手机', 'close', 'xp-mobileclose')

export interface RenderedScreen {
  top: string
  body: string
  bottom: string
  fab: boolean
}

function helpers(ctx: PhoneRenderContext) {
  const { s, db, people, current, cached, exists, postsBy, display } = ctx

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

  const bar = (label: string, end = '', backBtn = true): string =>
    `<div class="xp-top"><div class="xp-bar">${backBtn ? tool('back', '返回', 'back') : ava('me', 'xp-mini')}<span class="xp-ellipsis">${esc(label)}</span></div><div class="xp-utility">${end}${closeBtn}</div></div>`

  const tabs = (labels: readonly string[]): string =>
    `<div class="xp-tabs">${labels.map((l, i) => btn('tab:' + i, l, '<span>' + l + '</span>', current.tab === i ? 'xp-selected' : '')).join('')}</div>`

  const time = (p: PhonePost): string =>
    p.date === s.date ? p.age || '刚刚' : p.date.slice(5).replace('-', '月') + '日'

  const postText = (text: string): string =>
    esc(text).replace(/#[a-zA-Z0-9_\u4e00-\u9fff]+/g, (tag) =>
      btn('tag:' + tag, tag, tag, 'xp-link'),
    )

  const follow = (id: PersonId): string =>
    pill(
      'follow:' + id,
      exists('follows', id) ? '正在关注' : '关注',
      exists('follows', id) ? 'xp-outline' : '',
    )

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

  const userRow = (id: PersonId, action = 'profile', subtitle = ''): string =>
    `<div class="xp-cell" role="button" tabindex="0" data-xp="${action}:${id}">${ava(id)}<div class="xp-main">${name(id)}${handle(id)}${subtitle}</div>${action === 'profile' && id !== 'me' ? follow(id) : ''}</div>`

  const actions = (p: PhonePost, isDetail = false): string => {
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

  const row = (p: PhonePost): string => {
    const context = p.pledge ? `<div class="xp-context">${icon('pin')} 置顶</div>` : ''
    const parentPost = p.reply ? cached[p.reply] : undefined
    const replying = parentPost
      ? `<div class="xp-quiet">回复 ${btn('detail:' + p.reply, '查看原帖', '@' + people[parentPost.user][1], 'xp-link')}</div>`
      : ''
    return `${context}<div role="button" tabindex="0" data-xp="detail:${esc(p.id)}" class="xp-post">${ava(p.user)}<div class="xp-main">${by(p.user, time(p), more(p))}${replying}<div class="xp-copy">${postText(p.body)}</div>${picture(p)}${actions(p)}</div></div>`
  }

  const rows = (
    list: readonly (PhonePost | undefined)[],
    emptyText = '暂时没有帖子',
    hint = '有新内容时会显示在这里。',
  ): string => {
    const lines = list.filter((p): p is PhonePost => Boolean(p) && !exists('hidden', p!.id))
    return lines.length ? lines.map(row).join('') : empty(emptyText, hint)
  }

  const nav = (): string => {
    const section =
      [...ctx.stack, current].reverse().find((v) => v.name in navViews)?.name || 'home'
    return `<div class="xp-nav">${(Object.entries(navViews) as [NavViewId, string][])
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

  return { name, handle, ava, by, bar, tabs, follow, picture, more, userRow, actions, rows, nav }
}

export function renderNameHandle(
  id: PersonId,
  display: (id: PersonId) => string,
  people: Record<PersonId, PersonTuple>,
): string {
  const nameHtml = `<span class="xp-name"><span>${esc(display(id))}</span>${people[id][4] ? verified : ''}</span>`
  const handleHtml = `<span class="xp-user xp-ellipsis">@${people[id][1]}</span>`
  return nameHtml + handleHtml
}

export function renderSearchResults(ctx: PhoneRenderContext): string {
  const { s, people, personIds, current, timeline, exists, display } = ctx
  const { userRow, rows } = helpers(ctx)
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
          `<div class="xp-main"><span class="xp-quiet">${i + 1} · ${categories[i]!} · 趋势</span><b>${tag}</b><span class="xp-quiet">${compact(counts[i]! + ('day' in s ? s.day : Number(s.date.slice(5, 7))) * 82)} 帖子</span></div>${icon('chart')}`,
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

export function renderScreen(ctx: PhoneRenderContext): RenderedScreen {
  const { s, db, data, people, personIds, isPersonId, current, timeline, cached, events } = ctx
  const { exists, postsBy, orderedMine, display } = ctx
  const h = helpers(ctx)
  const v = current
  const k = v.key

  let top = ''
  let body = ''
  let bottom = h.nav()
  let fab = true

  const renderDetail = (p: PhonePost | undefined): string => {
    if (!p) return empty('这条帖子已不可见', '返回查看其他内容。')
    const out = `<div class="xp-detail"><div class="xp-bar">${h.ava(p.user)}<div class="xp-main">${h.name(p.user)}${h.handle(p.user)}</div>${h.more(p)}</div>
  <div class="xp-copy">${esc(p.body).replace(/#[a-zA-Z0-9_\u4e00-\u9fff]+/g, (tag) => btn('tag:' + tag, tag, tag, 'xp-link'))}</div>${h.picture(p)}
  <div class="xp-quiet">${esc(p.date.replaceAll('-', ' / '))}　·　<b>${compact(p.metrics[3])}</b> 次查看</div>
  <div>${compact(p.metrics[1] + Number(exists('reposts', p.id)))} <span class="xp-quiet">转帖</span>　${compact(p.metrics[2] + Number(exists('likes', p.id)))} <span class="xp-quiet">喜欢</span></div>${h.actions(p, true)}</div>`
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
    return out + (replies.length ? h.rows(replies) : empty('还没有回复', '说点什么，开启对话。'))
  }

  const renderProfile = (id: PersonId): string => {
    const tabsList = id === 'me' ? ['帖子', '回复', '转帖', '喜欢'] : ['帖子', '媒体']
    const meLists: (PhonePost | undefined)[][] = [
      orderedMine(),
      db.mine.filter((p) => Boolean(p.reply)),
      db.reposts.map((pid) => cached[pid]),
      db.likes.map((pid) => cached[pid]),
    ]
    const list =
      id === 'me'
        ? (meLists[v.tab] ?? [])
        : timeline.filter((p) => p.user === id && (!v.tab || Boolean(p.pic)))
    const tools =
      id === 'me'
        ? pill('books', '书签', 'xp-outline')
        : tool('chat:' + id, '发送私信', 'mail') + h.follow(id)
    return `<div class="xp-banner">${art('', 0, '', id === 'fin')}</div>
   <div class="xp-profile"><div class="xp-bar">${h.ava(id, 'xp-big')}<div class="xp-utility">${tools}</div></div>
   ${h.name(id)}${h.handle(id)}<div class="xp-bio">${esc(people[id][2])}</div>
   <div class="xp-quiet">${id === 'me' ? '中关谷' : 'San Francisco, CA'}</div>
   <div style="margin-top:8px">${id === 'me' ? btn('following', '查看正在关注', '<b>' + db.follows.length + '</b> <span class="xp-quiet">正在关注</span>', 'xp-link') : ''}<b>${compact(people[id][3])}</b> <span class="xp-quiet">关注者</span></div></div>
   ${h.tabs(tabsList)}${h.rows(list, id === 'me' ? '这里等着你的第一条动态' : '暂无内容', '发布或互动之后，会显示在这里。')}`
  }

  const renderEditor = (): string => {
    const reply = v.key ? cached[v.key] : undefined
    const locked = !!v.pledge
    const prompt = reply ? '发布你的回复' : '有什么新鲜事？'
    const form = `<div class="xp-compose">${h.ava('me')}<div class="xp-main">
   <div class="xp-quiet">${reply ? '回复 @' + people[reply.user][1] : '所有人均可查看'}</div>
   <textarea aria-label="${prompt}" maxlength="280" placeholder="${prompt}" ${locked ? 'readonly' : ''}>${esc(v.draft)}</textarea>
   <div class="xp-quiet" style="text-align:right"><span class="xp-length">${v.draft.length}</span> / 280</div>
   </div></div>`
    if (reply || !data) return form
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
               `${icon(v.pledge === o.target ? 'check' : 'cash')}<div class="xp-main"><b>承诺智能指数 ${o.target} 分</b><span class="xp-quiet">融资 ${funds(o.amount)}</span></div>`,
               'xp-cell ' + (v.pledge === o.target ? 'xp-chosen' : ''),
             ),
           )
           .join('')
       : ''
   }</div>`
    )
  }

  const renderMessages = (): string => {
    const ids = [...new Set([...Object.keys(db.chats).reverse(), 'fin', 'dev'])].filter(isPersonId)
    return ids
      .map(
        (id) =>
          `<div class="xp-cell ${db.read[id] !== s.date ? 'xp-unread' : ''}" role="button" tabindex="0" data-xp="chat:${id}">${h.ava(id)}<div class="xp-main">${h.by(id, '')}<span class="xp-quiet xp-ellipsis">${esc(buildChats(id, ctx, db).slice(-1)[0]?.text ?? '')}</span></div></div>`,
      )
      .join('')
  }

  const renderDm = (id: PersonId): string =>
    h.userRow(id) +
    `<div class="xp-thread"><div class="xp-quiet" style="text-align:center">${esc(s.date)} · 中关谷</div>
    ${buildChats(id, ctx, db)
      .map((m) => `<div class="xp-bubble ${m.mine ? 'xp-mine' : ''}">${esc(m.text)}</div>`)
      .join('')}
    ${id === 'fin' && data && !s.pledge ? pill('compose', '撰写融资预告', 'xp-primary') : ''}
    ${id === 'dev' ? (data ? pill('open:lab', '查看训练中心', 'xp-outline') : pill('open:research', '查看科研', 'xp-outline')) : ''}</div>`

  switch (v.name) {
    case 'home':
      top =
        `<div class="xp-top">${h.ava('me', 'xp-mini')}${btn('refresh', '回到顶部', icon('x'), 'xp-logo')}<div class="xp-utility">${tool('menu', '时间线选项', 'filter')}${closeBtn}</div></div>` +
        h.tabs(['为你推荐', '正在关注'])
      body = h.rows(
        timeline.filter((p) => !v.tab || p.user === 'me' || exists('follows', p.user)),
        '还没关注任何人',
        '从搜索页面找些感兴趣的账号。',
      )
      break
    case 'search':
      top = `<div class="xp-top">${k ? tool('back', '返回', 'back') : h.ava('me', 'xp-mini')}<label class="xp-search">${icon('search')}<input type="search" placeholder="搜索 X" aria-label="搜索 X" value="${esc(v.query)}"></label>${closeBtn}</div>`
      body = renderSearchResults(ctx)
      break
    case 'grok':
      top = h.bar('Grok', tool('books', '书签', 'book'), false)
      if (!data) {
        body = `<div class="xp-title">${monthLabel(s.date)} · 公司简报</div>
        <div class="xp-cell"><div class="xp-main"><b>${esc(s.company)}</b>
        <p>账上还有 ${dollars(s.cash)}，按固定开支可维持 ${runway(s)} 个月。</p>
        已点亮 ${s.researched.length} 项技术。本月算力${s.compute === 'none' ? '尚未租用' : s.compute === 'used' ? '已用完' : '可用'}。</div></div>
        ${pick('open:research', '查看科研', 'star')}${pick('open:finance', '查看公司财务', 'cash')}${pick('compose', '起草新帖', 'plus')}`
        fab = false
        break
      }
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
      top = h.bar('通知', '', false) + h.tabs(['全部', '提及'])
      body = events
        .filter((_, i) => !v.tab || i === 1)
        .map(
          ([id, text, a]) =>
            `<div class="xp-cell" role="button" tabindex="0" data-xp="${a}">${h.ava(id)}<div class="xp-main">${h.name(id)}<div class="xp-copy">${esc(text)}</div></div></div>`,
        )
        .join('')
      break
    case 'mail':
      top = h.bar('私信', tool('recipients', '新私信', 'plus'), false)
      body = renderMessages()
      fab = false
      break
    case 'recipients':
      top = h.bar('新私信')
      body = personIds
        .filter((id) => id !== 'me')
        .map((id) => h.userRow(id, 'chat'))
        .join('')
      fab = false
      break
    case 'following':
      top = h.bar('正在关注')
      body =
        db.follows
          .filter(isPersonId)
          .map((id) => h.userRow(id))
          .join('') || empty('正在关注 0 人', '可在搜索页关注新账号。')
      break
    case 'books':
      top = h.bar('书签')
      body = h.rows(
        db.books.map((id) => cached[id]),
        '收藏帖子，稍后阅读',
        '点帖子下方的书签图标即可保存。',
      )
      break
    case 'profile': {
      const pid: PersonId = isPersonId(k) ? k : 'me'
      top = h.bar(display(pid), pid === 'me' ? tool('books', '书签', 'book') : '')
      body = renderProfile(pid)
      break
    }
    case 'chat': {
      const pid: PersonId = isPersonId(k) ? k : 'fin'
      top = h.bar(display(pid))
      body = renderDm(pid)
      bottom = `<form class="xp-inputbar"><input aria-label="私信内容" placeholder="开始一条私信" maxlength="400" value="${esc(v.draft)}">${tool('send', '发送', 'send')}</form>`
      fab = false
      break
    }
    case 'detail':
      top = h.bar('帖子')
      body = renderDetail(cached[k])
      bottom = `<div class="xp-inputbar">${h.ava('me', 'xp-mini')}${btn('reply:' + k, '发布你的回复', '发布你的回复', 'xp-quiet')}</div>`
      fab = false
      break
    case 'compose':
      top = `<div class="xp-top">${btn('back', '取消', '取消', 'xp-cancel-post')}<div class="xp-utility">${pill('publish', k ? '回复' : '发帖', 'xp-primary')}${closeBtn}</div></div>`
      body = renderEditor()
      bottom = ''
      fab = false
      break
  }

  return { top, body, bottom, fab }
}
