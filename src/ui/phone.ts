import './styles/phone.css'
import type { Startup } from '../game/simulation/startup'
import type { DeviceApi } from './desktop'
import { buildFeedSnapshot, buildPeople, formatOfferText, getAutoReply } from './phone/data'
import { art, icon, type PersonId, signals } from './phone/icons'
import {
  createViewState,
  ensureSocialDb,
  type ListKey,
  type NavViewId,
  navViews,
  type PhoneEvent,
  type PhonePost,
  type PhoneSession,
  type PhoneSocialDb,
  type ViewState,
} from './phone/types'
import {
  btn,
  type PhoneRenderContext,
  pick,
  pill,
  renderNameHandle,
  renderScreen,
  renderSearchResults,
  tool,
} from './phone/views'

interface StartupPhone extends Pick<DeviceApi, 'open' | 'close' | 'sound'> {
  s: Startup
  db: PhoneSocialDb
}

// A local, simulated timeline. No accounts, network, or system clipboard involved.
export function mountPhone(
  root: HTMLElement,
  api: DeviceApi | StartupPhone,
  startView = 'home',
): () => void {
  const s = api.s
  const db = 'db' in api ? api.db : ensureSocialDb(api.s)
  const save = () => {
    if ('save' in api) api.save()
  }
  const people = buildPeople(s)
  const personIds = Object.keys(people) as PersonId[]
  const isPersonId = (id: string): id is PersonId => Object.hasOwn(people, id)

  let current: ViewState = createViewState(startView === 'compose' ? 'compose' : 'home')
  let stack: ViewState[] = []
  let session: PhoneSession
  let events: PhoneEvent[] = []
  let timeline: PhonePost[] = []
  let cached: Record<string, PhonePost> = Object.create(null) as Record<string, PhonePost>
  let wait: ReturnType<typeof setTimeout> | undefined
  let layer = false
  let actionPost = ''
  let destroyed = false

  if (startView === 'compose') stack.push(createViewState('home'))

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
  const postsBy = (id: string): PhonePost[] => db.mine.filter((p) => p.reply === id)
  const orderedMine = (): PhonePost[] => db.mine.filter((p) => !p.reply)
  const exists = (k: ListKey, id: string): boolean => (db[k] as string[]).includes(id)
  const toggle = (k: ListKey, id: string): void => {
    const list = db[k] as string[]
    const idx = list.indexOf(id)
    if (idx >= 0) list.splice(idx, 1)
    else list.unshift(id)
  }

  function makeContext(): PhoneRenderContext {
    return {
      ...session,
      db,
      people,
      personIds,
      isPersonId,
      current,
      stack,
      timeline,
      cached,
      events,
      exists,
      postsBy,
      orderedMine,
      display,
    }
  }

  function seed(): void {
    session = 'info' in api ? { s: api.s, data: api.info() } : { s: api.s, data: null }
    const snapshot = buildFeedSnapshot(session, db, orderedMine())
    timeline = snapshot.timeline
    cached = snapshot.cached
    events = snapshot.events
  }

  function draw(): void {
    if (destroyed) return
    seed()
    const { top, body, bottom, fab } = renderScreen(makeContext())
    app.innerHTML =
      top +
      `<div class="xp-scroller">${body}</div>` +
      bottom +
      (fab
        ? btn('compose', session.data ? '发布新帖或融资预告' : '发布新帖', icon('plus'), 'xp-fab')
        : '')
    if (current.name === 'compose') {
      const pubBtn = find<HTMLButtonElement>('[data-xp=publish]')
      if (pubBtn) pubBtn.disabled = !current.draft.trim()
    }
    const sc = scroll()
    if (sc) sc.scrollTop = current.scroll < 0 ? sc.scrollHeight : current.scroll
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
      save()
    }
    if (id === current.name) {
      const sc = scroll()
      if (sc) sc.scrollTop = 0
      return
    }
    stack = []
    current = createViewState(id)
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
      : 'act' in api
        ? api.act(target ? 'pledge' : 'post', target || body)
        : { ok: true, message: '帖子已发送' }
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
      metrics: [0, 0, 0, Math.max(1, Math.round(people.me[3] * 0.06))],
    }
    if (reply) archive(cached[reply])
    db.mine.unshift(p)
    save()
    api.sound?.('news')
    if (reply) {
      const prev = stack.at(-1)
      if (prev?.name === 'detail' && prev.key === reply) stack.pop()
      current = createViewState('detail', reply)
    } else {
      stack = []
      current = createViewState('home')
    }
    draw()
    say(result.message || '帖子已发送')
  }

  function send(to: PersonId, text: string, post = ''): void {
    if (!db.chats[to]) db.chats[to] = []
    db.chats[to].push({ text, mine: true }, { text: getAutoReply(to, s, Boolean(post)) })
    db.read[to] = s.date
    save()
    if (current.name !== 'chat' || current.key !== to) {
      jump({ ...createViewState('chat', to), scroll: -1 })
    } else {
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
    if (a === 'nav' && id in navViews) {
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
      jump({ ...createViewState('search', 'back'), query: id })
      return
    }
    if (a === 'menu') {
      sheet(
        pick('profile:me', '个人资料', 'user') +
          pick('books', '书签', 'book') +
          pick('following', '正在关注', 'check') +
          (session.data
            ? pick('compose', '发布融资预告', 'cash') + pick('open:rank', '瘫坐指数总榜', 'stats')
            : pick('open:finance', '公司财务', 'cash')) +
          (db.hidden.length ? pick('unhide', '恢复已隐藏的帖子', 'reply') : ''),
      )
      return
    }
    if (a === 'chat' && isPersonId(id)) {
      db.read[id] = s.date
      save()
      jump({ ...createViewState('chat', id), scroll: -1 })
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
      jump(createViewState('compose', id))
      find<HTMLTextAreaElement>('textarea')?.focus()
      return
    }
    if (a === 'offer' && session.data) {
      const target = Number(id)
      if (!v.pledge) v.original = v.draft
      v.pledge = v.pledge === target ? 0 : target
      const matched = session.data.offers.find((o) => o.target === target)
      v.draft = v.pledge && matched ? formatOfferText(session.s.model, matched) : (v.original ?? '')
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
      jump(createViewState(a, id))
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
            .map((k) =>
              btn('dmshare:' + k, display(k), renderNameHandle(k, display, people), 'xp-cell'),
            )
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
      save()
      draw()
    }
  }

  function keydown(e: KeyboardEvent): void {
    e.stopPropagation()
    if (e.isComposing || e.defaultPrevented) return
    if (
      e.key.toLowerCase() === 'f' &&
      !e.ctrlKey &&
      !e.metaKey &&
      !e.altKey &&
      !(e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement)
    ) {
      if (!e.repeat) api.close()
      return
    }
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
        sc.innerHTML = renderSearchResults(makeContext())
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
  document.addEventListener('keydown', keydown)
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
    document.removeEventListener('keydown', keydown)
    clearTimeout(wait)
    host.remove()
  }
}
