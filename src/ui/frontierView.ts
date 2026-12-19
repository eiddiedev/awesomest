import type { SoundPlayer } from '../engine/core/AudioEngine'
import { etching } from '../game/frontier/etchings'
import {
  type FrontierNewsItem,
  type FrontierSource,
  news,
  projects,
} from '../game/frontier/frontierData'
import { aliases, clayIndex, millennium, ten } from '../game/simulation/challenges'

export interface FrontierViewOptions {
  day?: string | undefined
  close?: (() => void) | undefined
  sound?: SoundPlayer | undefined
  startLab?: boolean | undefined
}

export const edition = '2026-12-15'

const byDate = (day: string): FrontierNewsItem[] => news.filter((n) => n.date <= day)
export const headline = (day: string): string => byDate(day)[0]?.short || '前沿日报'

const stamp = (date: string): string => date.replaceAll('-', '.')
const ids = Object.keys(projects)
const go = '<span aria-hidden="true">→</span>'
const option = (k: string, name: string, style = '', attrs = ''): string =>
  `<button type="button" data-press="${k}" class="${style}" ${attrs}>${name}</button>`
const artCache = new Map<string, string>()

function titleLines(title: string): string {
  return title
    .split(/(?<=，)/)
    .map((part) => `<span class="fr-phrase">${part}</span>`)
    .join('')
}

function art(id: string): string {
  let svg = artCache.get(id)
  if (svg === undefined) {
    svg = etching(id)
    artCache.set(id, svg)
  }
  return `<div class="fr-print" aria-hidden="true">${svg}</div>`
}

const millenniumList: readonly string[] = millennium
const tenList: readonly string[] = ten
const math = ids.filter((k) => projects[k]?.field === '数学')
const branches = [
  ...new Set(math.map((k) => projects[k]?.branch).filter((b): b is string => Boolean(b))),
]
const topics: Record<string, readonly string[]> = Object.fromEntries(
  branches.map((field) => [field, math.filter((k) => projects[k]?.branch === field)]),
)
const groups: Record<string, readonly string[]> = {
  十大挑战: ten,
  千禧年难题: millennium,
  全部数学: math,
  ...topics,
  物理与具身智能: ids.filter((k) => !math.includes(k)),
  全部课题: ids,
}

const norm = (s: string): string =>
  s
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[\s?？=\-–./]/g, '')
const searchText: Record<string, string> = Object.fromEntries(
  ids.map((k) => {
    const p = projects[k]!
    return [
      k,
      norm(
        [
          p.title,
          p.code,
          p.branch,
          p.field,
          p.focus,
          p.question,
          aliases[k],
          millenniumList.includes(k) ? '千禧年难题 克雷' : '',
        ].join(' '),
      ),
    ]
  }),
)
const digits = (n: number): string => String(n).padStart(2, '0')
const sources = ([title, url]: FrontierSource): string =>
  `<a href="${url}" rel="noopener noreferrer" target="_blank">${title} ↗</a>`
const groupFor = (k: string): string =>
  tenList.includes(k) ? '十大挑战' : projects[k]?.branch || '物理与具身智能'

export function mountFrontier(
  host: HTMLElement,
  { day = edition, close, sound, startLab = false }: FrontierViewOptions = {},
): () => void {
  const stories = byDate(day)
  const past = new Map<string, Set<number>>()
  const hashId = location.hash.slice(1)
  const initial: string = startLab && Object.hasOwn(projects, hashId) ? hashId : ten[0]
  let item = 0
  let topic = initial
  let lab = startLab || !stories.length
  let choice = -1
  let group = groupFor(topic)
  let query = ''
  const issue = stamp(day)

  const results = (): readonly string[] =>
    query ? ids.filter((k) => (searchText[k] ?? '').includes(norm(query))) : (groups[group] ?? ids)

  function list(): string {
    const current = lab ? results().indexOf(topic) : item
    const entries: (readonly [string, string, string, string?])[] = lab
      ? results().map((k) => {
          const p = projects[k]!
          return [p.code, p.branch || p.field, p.title, k] as const
        })
      : stories.map((n) => [stamp(n.date).slice(5), n.field, n.short] as const)
    const mobile = `<select aria-label="${lab ? '选择课题' : '新闻目录'}" data-index>${entries.map(([num, , title], i) => `<option ${current === i ? 'selected' : ''} value="${i}">${lab ? '' : num + '　'}${title}</option>`).join('')}</select>`
    const body = entries
      .map(([num, category, title, key], i) => {
        const selected = `aria-current="${current === i}"`
        if (!lab)
          return option(
            'item-' + i,
            `<small>${num}　${category}</small><b>${title}</b>`,
            '',
            selected,
          )
        const topicKey = key ?? ''
        const header =
          group === '十大挑战' && !query && (i === 0 || i === 7)
            ? `<div class="fr-sublist">${i === 0 ? '千禧年难题　/　07' : '特别挑战　/　03'}</div>`
            : ''
        const done = past.get(topicKey)?.size
        const totalOptions = projects[topicKey]?.options.length ?? 0
        return (
          header +
          option(
            'item-' + i,
            `<small>${group === '十大挑战' && !query ? digits(i + 1) : num}</small><b>${title}</b>${done ? `<i aria-label="已体验 ${done} 项">${done}/${totalOptions}</i>` : ''}`,
            '',
            `${selected} data-topic="${topicKey}"`,
          )
        )
      })
      .join('')
    const count = lab ? results().filter((id) => past.has(id)).length : 0
    if (!lab) {
      return `<aside><div class="fr-list-label"><b>新闻目录</b><span>${digits(entries.length)}</span></div>
   <nav>${body}</nav><label>新闻目录${mobile}</label>
   <div class="fr-aside-foot">报道采用公开资料，舆情为游戏推演</div></aside>`
    }
    return `<aside class="fr-catalog">
    <div class="fr-filters"><select data-group aria-label="研究方向">${Object.entries(groups)
      .map(
        ([name, keys]) =>
          `<option ${group === name ? 'selected' : ''} value="${name}">${name} · ${keys.length}</option>`,
      )
      .join('')}</select>
    <label class="fr-search"><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="10" cy="10" r="7"/><path d="M15 15l6 6"/></svg><input aria-label="搜索全部课题" type="search" placeholder="搜索全部 ${ids.length} 项" autocomplete="off" maxlength="55"></label></div>
    <label class="fr-mobile">${query ? '搜索结果' : '当前课题'}${entries.length ? mobile : '没有找到课题'}</label>
    ${query ? `<div class="fr-sublist fr-found">全库搜索　/　${digits(entries.length)}</div>` : ''}
    <nav>${body}</nav><div class="fr-aside-foot"><b>已体验 ${count} / ${entries.length}</b><span>本次推演</span></div>
    </aside>`
  }

  function report(): string {
    const n = stories[item]
    if (!n) return ''
    return `<div class="fr-meta"><b>${n.field}　/　${n.kind}</b><span>${n.org}　·　${stamp(n.date)}</span></div>
   <h2>${titleLines(n.title)}</h2>${art(projects[n.topic]?.art || n.topic)}
   <p>${n.report}</p><div class="fr-links">原文　${n.links.map(sources).join('')}</div>
   <section class="fr-outlook"><h3>舆情推演</h3><p>${n.impact}</p></section>
   ${option('replay', n.prompt + go, 'fr-next')}`
  }

  function experiment(): string {
    if (!results().length) {
      return `<div class="fr-empty"><h2>没找到这个课题</h2><p>可以试试「挂谷」「P=NP」或「数论」。</p>${option('clear', '清除搜索', 'fr-next')}</div>`
    }
    const p = projects[topic]
    if (!p) return ''
    const result = choice >= 0 ? p.options[choice] : undefined
    const rank = millenniumList.includes(topic)
      ? '千禧年难题'
      : tenList.includes(topic)
        ? '特别挑战'
        : ''
    const tag = [p.branch || p.field, rank].filter(Boolean).join('　/　')
    const title = `<div class="fr-meta"><b>${tag}</b><span>${p.stamp}</span></div>`
    if (result) {
      return `${title}<div class="fr-decision">本局推演　·　${p.title}</div><h2>${titleLines(result[2])}</h2>${art(p.art || topic)}
   <div class="fr-fallout">模拟后续　 /　${result[3]}</div>
   <p>你选择了「${result[0]}」。${result[4]}</p>
   <blockquote><small>𝕏　虚构热评</small>${result[5]}</blockquote>
   <div class="fr-actions">${option('retry', '↺　换个决定', 'fr-next')}${results().length > 1 ? option('more', '下一项研究 ' + go, 'fr-other') : option('clear', '返回课题列表 ' + go, 'fr-other')}</div>`
    }
    const noteSource = p.update && day >= p.update.date ? p.update : p
    const facts =
      p.question && noteSource.note && noteSource.source
        ? `<div class="fr-info"><div>${p.question}</div>
   <details><summary>题目背景与出处</summary><p>${noteSource.note}</p><div class="fr-links">${sources(noteSource.source)}${millenniumList.includes(topic) ? sources(['克雷研究所 · 七题名录', clayIndex]) : ''}</div></details></div>`
        : ''
    return `${title}<h2>${p.title}<em>${p.focus}</em></h2>
   <div class="fr-briefing">${facts}${art(p.art || topic)}</div><p>${p.brief}</p>
   <section class="fr-choices">${p.options.map(([name, cost], i) => option('choose-' + i, `<i>${past.get(topic)?.has(i) ? '✓' : digits(i + 1)}</i><div><b>${name}</b>${i === 3 ? '<em>高投入</em>' : ''}<small>${cost}</small></div>${go}`)).join('')}</section>`
  }

  function render(refocus = false): void {
    const oldScroll = host.querySelector<HTMLElement>('.fr-grid nav')?.scrollTop ?? 0
    const cursor = host.querySelector<HTMLInputElement>('.fr-search input')?.selectionStart ?? null
    host.innerHTML = `<div class="frontier"><div class="fr-sheet">
   <header><div class="fr-mast"><strong>前沿日报</strong><div><b>The Frontier</b><small>SAN FRANCISCO</small></div></div>
    <div class="fr-tabs">${option('read', '新闻', '', `aria-pressed="${!lab}" ${stories.length ? '' : 'disabled'}`)}${option('lab', '研究院', '', `aria-pressed="${lab}"`)}</div>
    <time>${issue}<small>${close ? '总部内参' : '独立样刊'}</small></time>
    ${close ? option('close', '×', 'fr-x', 'aria-label="关闭前沿日报"') : ''}</header>
   <div class="fr-grid${lab ? ' fr-lab' : ''}">${list()}<article aria-live="polite" tabindex="0">${lab ? experiment() : report()}</article></div>
  </div></div>`
    const field = host.querySelector<HTMLInputElement>('.fr-search input')
    if (field) {
      field.value = query
      if (refocus) {
        field.focus({ preventScroll: true })
        if (cursor !== null) field.setSelectionRange(cursor, cursor)
      }
    }
    const nav = host.querySelector<HTMLElement>('.fr-grid nav')
    if (nav) {
      nav.scrollTop = oldScroll
      const active = nav.querySelector<HTMLElement>('[aria-current=true]')
      if (active) {
        if (active.offsetTop < oldScroll) nav.scrollTop = active.offsetTop
        if (active.offsetTop + active.offsetHeight > nav.scrollTop + nav.clientHeight) {
          nav.scrollTop = active.offsetTop + active.offsetHeight - nav.clientHeight
        }
      }
    }
  }

  function respond(key: string | undefined): void {
    if (!key) return
    sound?.('tick')
    if (key === 'close') {
      close?.()
      return
    }
    if (key === 'read') lab = false
    else if (key === 'replay') {
      const story = stories[item]
      if (story) {
        topic = story.topic
        lab = true
        query = ''
        group = groupFor(topic)
      }
    } else if (key === 'lab') lab = true
    else if (key === 'clear') {
      query = ''
      if (!(groups[group] ?? []).includes(topic)) group = groupFor(topic)
    } else if (key === 'more') {
      const targets = results()
      if (targets.length) topic = targets[(targets.indexOf(topic) + 1) % targets.length] ?? topic
    } else if (key.startsWith('item-')) {
      const i = Number(key.slice(5))
      if (lab) {
        const nextTopic = results()[i]
        if (nextTopic) topic = nextTopic
      } else {
        item = i
      }
    }
    choice = key.startsWith('choose-') ? Number(key.slice(7)) : -1
    if (choice >= 0) {
      let seen = past.get(topic)
      if (!seen) {
        seen = new Set()
        past.set(topic, seen)
      }
      seen.add(choice)
    }
    render()
  }

  const onClick = (e: MouseEvent): void => {
    const target =
      e.target instanceof Element ? e.target.closest<HTMLElement>('[data-press]') : null
    respond(target?.dataset.press)
  }
  const onChange = (e: Event): void => {
    const target = e.target
    if (!(target instanceof HTMLSelectElement)) return
    if (target.matches('[data-index]')) respond('item-' + target.value)
    if (target.matches('[data-group]')) {
      query = ''
      group = target.value
      topic = groups[group]?.[0] ?? ten[0]
      choice = -1
      render()
    }
  }
  const onInput = (e: Event): void => {
    const target = e.target
    if (!(target instanceof HTMLInputElement)) return
    if ('isComposing' in e && (e as InputEvent).isComposing) return
    if (query === target.value) return
    query = target.value
    topic = results()[0] ?? groups[group]?.[0] ?? ten[0]
    choice = -1
    render(true)
  }
  const onKeydown = (e: KeyboardEvent): void => {
    const target = e.target
    if (target instanceof HTMLInputElement && e.key === 'Escape' && (query || e.isComposing)) {
      e.stopPropagation()
      if (!e.isComposing) {
        e.preventDefault()
        respond('clear')
      }
    }
  }

  const controller = new AbortController()
  host.addEventListener('click', onClick, { signal: controller.signal })
  host.addEventListener('change', onChange, { signal: controller.signal })
  host.addEventListener('input', onInput, { signal: controller.signal })
  host.addEventListener('compositionend', onInput, { signal: controller.signal })
  host.addEventListener('keydown', onKeydown, { signal: controller.signal })
  render()
  return () => controller.abort()
}
